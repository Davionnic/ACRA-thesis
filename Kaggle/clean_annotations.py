"""Remove annotations that demonstrably hurt training. Nothing else.

Every rule below was checked by eye on rendered crops before being written --
see Kaggle/clean/sheet_*.png. Rules that were CONSIDERED and REJECTED are listed
at the bottom, because knowing what not to delete matters more than the deletes.

    python Kaggle/clean_annotations.py            # report only, changes nothing
    python Kaggle/clean_annotations.py --apply    # write Kaggle/clean/ds_clean
"""
from __future__ import annotations

import argparse, collections, shutil
from pathlib import Path

from PIL import Image

SRC = Path("Kaggle/clean/ds")
DST = Path("Kaggle/clean/ds_clean")
NAMES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]

MIN_SIDE_PX = 3.0     # below this a box is sub-pixel at any training size
EDGE_THIN_PX = 8.0    # thin AND touching the border = clipped by rotation
EDGE_TOL = 0.005      # within 0.5% of the canvas edge counts as touching
WHOLE = 0.98          # both sides over this = the box IS the image
DUP_IOU = 0.95        # same class this close = one click recorded twice


def iou(a, b) -> float:
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    ua = (a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - inter
    return inter / ua if ua > 0 else 0.0


def clean_split(split: str, apply: bool, stats: collections.Counter) -> None:
    sd = SRC / split
    if not (sd / "labels").exists():
        return
    if apply:
        (DST / split / "images").mkdir(parents=True, exist_ok=True)
        (DST / split / "labels").mkdir(parents=True, exist_ok=True)

    for lab in sorted((sd / "labels").glob("*.txt")):
        img = sd / "images" / f"{lab.stem}.jpg"
        if not img.exists():
            stats["label file with no image (skipped)"] += 1
            continue
        W, H = Image.open(img).size

        kept: list[tuple] = []
        for line in lab.read_text().splitlines():
            p = line.split()
            if not p:
                continue
            c = int(p[0]); cx, cy, w, h = map(float, p[1:5])
            x1, y1, x2, y2 = cx - w/2, cy - h/2, cx + w/2, cy + h/2
            pw, ph = w * W, h * H
            stats["boxes seen"] += 1

            # 1. whole-image boxes. Verified by eye: the page is not an object,
            #    and the real objects inside it are already boxed separately.
            #    This is the rule most likely to stop the model emitting the
            #    full-image rectangles seen on out-of-domain photos.
            if w > WHOLE and h > WHOLE:
                stats[f"DROP whole-image ({NAMES[c]})"] += 1
                continue

            # 2. sub-pixel slivers.
            if min(pw, ph) < MIN_SIDE_PX:
                stats["DROP sliver under 3px"] += 1
                continue

            # 3. thin AND on the canvas edge = clipped by Roboflow's rotation.
            #    The thin-but-central ones are NOT dropped; those were checked
            #    and are real small labels.
            if min(pw, ph) < EDGE_THIN_PX and (
                x1 < EDGE_TOL or y1 < EDGE_TOL or x2 > 1 - EDGE_TOL or y2 > 1 - EDGE_TOL
            ):
                stats["DROP thin box clipped at edge"] += 1
                continue

            kept.append((c, cx, cy, w, h, (x1, y1, x2, y2)))

        # 4. same-class near-duplicates: keep the first, drop the rest.
        #    Cross-class overlaps are LEFT ALONE -- see the note below.
        final = []
        for b in kept:
            if any(b[0] == o[0] and iou(b[5], o[5]) > DUP_IOU for o in final):
                stats["DROP same-class duplicate"] += 1
                continue
            final.append(b)

        stats["boxes kept"] += len(final)
        if apply:
            (DST / split / "labels" / lab.name).write_text(
                "".join(f"{c} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}\n"
                        for c, cx, cy, w, h, _ in final))
            shutil.copy(img, DST / split / "images" / img.name)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    stats = collections.Counter()
    if args.apply:
        shutil.rmtree(DST, ignore_errors=True)
        DST.mkdir(parents=True)
    for split in ("train", "valid", "test"):
        clean_split(split, args.apply, stats)

    if args.apply:
        shutil.copy(SRC / "data.yaml", DST / "data.yaml")

    seen, keep = stats["boxes seen"], stats["boxes kept"]
    print(f"{seen} boxes -> {keep} kept, {seen - keep} removed "
          f"({100*(seen-keep)/max(seen,1):.2f}%)")
    for k, v in sorted(stats.items()):
        if k.startswith("DROP") or "skipped" in k:
            print(f"   {v:>5}  {k}")
    if args.apply:
        print(f"\nwrote {DST}")
    else:
        print("\n(report only -- pass --apply to write the cleaned copy)")


# --- Rules considered and DELIBERATELY NOT applied ---------------------------
# * Thin boxes away from the edge (428 of them). Zoomed in, these are real:
#   the red word PHIVOLCS under a logo, the small A/B letters on tectonic-plate
#   diagrams, small red captions. Dropping them would delete exactly the small
#   roi-color and roi-text signal the model is already worst at.
# * Cross-class overlapping boxes (6,494 pairs). 6,046 are roi-color paired
#   with roi-text or roi-symbol on the same region. That is the annotation
#   design, not a mistake: roi-color marks "this needs re-encoding", the other
#   marks what the content is. Two layers over one region is correct here.
# * Class rebalancing. roi-symbol has 12,455 boxes and exclude-person 2,992,
#   but that is what the source material contains. Throwing away real boxes to
#   even up a histogram loses information; oversampling is the tool for that
#   and the training script already does it.
if __name__ == "__main__":
    main()
