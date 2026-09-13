"""Find images that look half-annotated, so a human can check the worst first.

WHY: v42 trained on 501 images from one annotator and scored 0.8260, against
0.8304 for v41's 1116 from two. Doubling the images bought 0.004. That says the
ceiling is label CONSISTENCY, not volume -- so finding bad labels is worth more
than another training run.

THE HEURISTIC, and its limit: "few boxes" alone is a bad signal, because some
pages really are sparse. Instead compare each image against its OWN SERIES.
These files come from multi-page documents -- Vol-23-no1-jun-jul-2012_001,
_002, _003 are pages of one magazine and have similar layout density. An image
holding 2 boxes where its siblings average 20 is far more suspicious than one
holding 2 boxes in a series that averages 3.

A series must have a DESCRIPTIVE prefix, at least MIN_PREFIX characters. The
first version of this script skipped that and immediately produced garbage:
IMG_7496, IMG_8019 and IMG_3570 are separate photographs, not pages of one
document, but stripping the trailing number collapsed all of them into a single
fake series called "IMG" with a median of 9 boxes -- so every sparse photo got
flagged for being unlike unrelated photos. Real document series look like
Broadcasters-Manual-2022_071 or Vol-28-No4-Jul-Aug-2017_000, where the prefix
actually names a document.

    python Kaggle/find_thin_labels.py Kaggle/upload/acra-mary-andrei-raw
"""
from __future__ import annotations

import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

SERIES_RE = re.compile(r"^(.*?)[_-]\d{1,4}(?:[_.].*)?$")
MIN_PREFIX = 8   # "IMG" is 3 and is a camera, not a document


def series_of(stem: str) -> str:
    # Roboflow appends .rf.<hash>; drop it before looking for the page number
    stem = stem.split(".rf.")[0]
    m = SERIES_RE.match(stem)
    if not m:
        return ""                      # no page number -> not part of a series
    prefix = m.group(1)
    return prefix if len(prefix) >= MIN_PREFIX else ""


def main() -> None:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "Kaggle/upload/acra-mary-andrei-raw")
    rows = []
    for split in ("train", "valid", "test"):
        d = root / split / "labels"
        if not d.is_dir():
            continue
        for f in sorted(d.glob("*.txt")):
            n = sum(1 for l in f.read_text().splitlines() if l.strip())
            rows.append((split, f.stem, series_of(f.stem), n))
    if not rows:
        sys.exit(f"no label files under {root}")

    by_series: dict[str, list[int]] = defaultdict(list)
    for _, _, s, n in rows:
        by_series[s].append(n)

    # Flag an image when its series has enough pages to have an opinion AND the
    # image sits far below that series' typical density.
    flagged = []
    for split, stem, s, n in rows:
        if not s:                          # not in a real document series
            continue
        peers = [c for c in by_series[s] if c > 0]
        if len(peers) < 3:
            continue
        med = statistics.median(peers)
        if med >= 5 and n <= max(2, med * 0.25):
            flagged.append((med - n, split, stem, s, n, med))
    flagged.sort(reverse=True)

    print(f"{root.name}: {len(rows)} images in {len(by_series)} series")
    print(f"flagged {len(flagged)} images that are far below their own series' density\n")
    print(f"{'gap':>5}  {'split':6} {'boxes':>5} {'series med':>10}  image")
    for gap, split, stem, s, n, med in flagged[:60]:
        print(f"{gap:5.0f}  {split:6} {n:5} {med:10.0f}  {stem[:64]}")
    if len(flagged) > 60:
        print(f"... and {len(flagged)-60} more")

    out = root.parent / f"thin-labels-{root.name}.csv"
    out.write_text("gap,split,boxes,series_median,series,image\n" + "".join(
        f"{gap:.0f},{split},{n},{med:.0f},{s},{stem}\n" for gap, split, stem, s, n, med in flagged))
    print(f"\nfull list -> {out}")


if __name__ == "__main__":
    main()
