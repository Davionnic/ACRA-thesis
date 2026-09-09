"""Make an existing YOLO dataset consistent, without re-annotating anything.

Two jobs, both chosen because they fix a MEASURED problem in acra-main-v11:

1. PADDING. The newer annotations are drawn tight to the pixel. That costs most
   on the smallest boxes: roi-symbol has a median area of 0.24% of the page, so
   two pixels of slack on a 25px box is an 8% error, while the same two pixels
   on a roi-object (5% of the page) is under 1%. A detector also predicts a box
   from the pixels INSIDE it, and a box hugging a glyph's edge carries almost no
   surrounding context to anchor on. A little slack is padding on a crop.

2. THE TEXT RULE -- MEASURED AND REJECTED, kept behind a flag with the numbers.
   The plan was to apply the newer "only text that is not black or white" rule
   to every image automatically, by deleting roi-text boxes whose ink is grey.
   It does not survive contact with the data. Sampling 400 images from each
   half of acra-main-v11-clean and measuring the saturation of the GLYPH pixels
   (not the whole crop -- these are posters, the panel behind the text is itself
   brightly coloured, which is what made the first attempt read 215/255 for
   everything):

       half            median ink saturation   share below 60
       original 501            126                  23.4%
       new 615                 109                  23.4%

   Identical. Both halves carry the same proportion of black-and-white text, so
   the newer rule is not present in these labels and there is nothing to
   harmonise. `--text-rule` would delete about 2,000 boxes from both halves
   evenly and fix nothing. It stays available for a future export that really
   does follow the rule; do not switch it on for this one without re-running
   that measurement.

   The divergence between the halves that IS real, and is not addressed here
   because it needs annotation or oversampling rather than a filter:

       class            original 501   new 615
       exclude-person       12.9%        3.7%     <- the safety class, thinned
       roi-color            22.8%       34.9%
       roi-symbol size      0.241%      0.342%

    python Kaggle/harmonize_labels.py SRC                     # report only
    python Kaggle/harmonize_labels.py SRC --apply -o DST      # write it
    python Kaggle/harmonize_labels.py SRC --apply --text-rule -o DST

SRC is a YOLO folder (train/valid/test each holding images/ and labels/).

WHICH SPLITS GET TOUCHED, and why it matters more than it looks: by default
train and valid only. Pad the test labels too and you have moved the answer key
-- the score goes up because the target got easier, not because the model got
better. Leaving test alone means a padded-training model is still judged by the
original ground truth, so the before/after comparison is honest. Pass
`--splits train,valid,test` only if you are deliberately restating the rulebook
for everything and will not compare the number to an older run.
"""
from __future__ import annotations

import argparse
import collections
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

NAMES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]
TEXT_CLASS = 4

IMG_EXT = (".jpg", ".jpeg", ".png", ".bmp", ".webp")


def find_image(labels_file: Path) -> Path | None:
    """The image a label file belongs to. Roboflow keeps the stems identical."""
    images_dir = labels_file.parent.parent / "images"
    for ext in IMG_EXT:
        p = images_dir / (labels_file.stem + ext)
        if p.is_file():
            return p
    return None


def pad_box(cx, cy, w, h, frac, min_px, img_w, img_h):
    """Grow a box by `frac` of its own size, but never by less than `min_px`.

    The floor is the point of this. A flat 8% on a 25-pixel symbol is two
    pixels; on a 12-pixel one it is one. Percentage alone keeps the smallest
    boxes -- the ones that need slack most -- almost exactly as tight as before.
    """
    w_px, h_px = w * img_w, h * img_h
    grow_w = max(w_px * frac, min_px) / img_w
    grow_h = max(h_px * frac, min_px) / img_h

    x1 = max(0.0, cx - (w + grow_w) / 2)
    y1 = max(0.0, cy - (h + grow_h) / 2)
    x2 = min(1.0, cx + (w + grow_w) / 2)
    y2 = min(1.0, cy + (h + grow_h) / 2)
    return (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1


def is_monochrome(img: Image.Image, cx, cy, w, h, sat_pct, sat_thresh) -> bool:
    """True when the GLYPHS in this box are black/white/grey rather than coloured.

    Saturation is the "how much colour" axis of HSV: 0 is grey at any
    brightness, 255 is a pure hue.

    The first version of this measured a high percentile of the whole crop, on
    the reasoning that glyph strokes are a minority of pixels and the paper
    would drown them out. That is true for black text on white paper and wrong
    for everything in this dataset -- these are posters, so the panel BEHIND the
    text is itself brightly coloured. Measured across 2,700 real boxes it
    returned 215/255 for almost every one, old and new alike, which is the
    background talking.

    So find the ink first. Ink is whatever sits furthest from the crop's usual
    brightness: dark text on a light panel and light text on a dark one both
    land in the same tail. Then ask how colourful only those pixels are.

    `sat_pct` is kept for the caller's signature but is no longer a percentile
    of the crop -- it selects how much of the brightness tail counts as ink.
    """
    W, H = img.size
    x1 = max(0, int((cx - w / 2) * W)); x2 = min(W, int((cx + w / 2) * W))
    y1 = max(0, int((cy - h / 2) * H)); y2 = min(H, int((cy + h / 2) * H))
    if x2 - x1 < 3 or y2 - y1 < 3:
        return False                      # too small to judge; keep it
    hsv = np.asarray(img.crop((x1, y1, x2, y2)).convert("HSV"))
    sat = hsv[:, :, 1].astype(np.float32)
    val = hsv[:, :, 2].astype(np.float32)
    dist = np.abs(val - np.median(val))
    ink = dist >= np.percentile(dist, sat_pct)
    if not ink.any():
        return False
    return float(np.median(sat[ink])) < sat_thresh


def process(src: Path, dst: Path, splits, frac, min_px, text_rule,
            sat_pct, sat_thresh, apply: bool) -> None:
    before = collections.Counter()
    after = collections.Counter()
    dropped_text = 0
    padded = 0
    files = 0

    for split in splits:
        labels_dir = src / split / "labels"
        if not labels_dir.is_dir():
            print(f"  (no {split}/labels, skipped)")
            continue

        for lf in sorted(labels_dir.glob("*.txt")):
            files += 1
            img_path = find_image(lf)
            if img_path is None:
                continue
            with Image.open(img_path) as im:
                img_w, img_h = im.size
                need_pixels = text_rule and any(
                    line.split() and int(line.split()[0]) == TEXT_CLASS
                    for line in lf.read_text().splitlines()
                )
                rgb = im.convert("RGB") if need_pixels else None

                out_lines = []
                for line in lf.read_text().splitlines():
                    p = line.split()
                    if len(p) < 5:
                        continue
                    cls = int(p[0])
                    cx, cy, w, h = (float(v) for v in p[1:5])
                    before[cls] += 1

                    if text_rule and cls == TEXT_CLASS and rgb is not None:
                        if is_monochrome(rgb, cx, cy, w, h, sat_pct, sat_thresh):
                            dropped_text += 1
                            continue

                    if frac > 0 or min_px > 0:
                        ncx, ncy, nw, nh = pad_box(cx, cy, w, h, frac, min_px, img_w, img_h)
                        if (nw, nh) != (w, h):
                            padded += 1
                        cx, cy, w, h = ncx, ncy, nw, nh

                    after[cls] += 1
                    out_lines.append(f"{cls} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}")

            if apply:
                out = dst / split / "labels" / lf.name
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_text("\n".join(out_lines) + ("\n" if out_lines else ""),
                               encoding="utf-8")

    print(f"\n  label files read : {files}")
    print(f"  boxes padded     : {padded}")
    if text_rule:
        print(f"  roi-text dropped : {dropped_text}  (monochrome, newer rule)")
    print(f"\n  {'class':<16}{'before':>8}{'after':>8}{'change':>9}")
    for i, n in enumerate(NAMES):
        d = after[i] - before[i]
        print(f"  {n:<16}{before[i]:>8}{after[i]:>8}{d:>+9}")
    print(f"  {'TOTAL':<16}{sum(before.values()):>8}{sum(after.values()):>8}"
          f"{sum(after.values()) - sum(before.values()):>+9}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", type=Path, help="YOLO dataset root")
    ap.add_argument("-o", "--out", type=Path, default=None, help="where to write")
    ap.add_argument("--apply", action="store_true", help="write files (default: report only)")
    ap.add_argument("--splits", default="train,valid",
                    help="comma separated; test is left out on purpose, see the docstring")
    ap.add_argument("--pad", type=float, default=0.08,
                    help="grow each box by this fraction of its own size (default 0.08)")
    ap.add_argument("--min-pad-px", type=float, default=2.0,
                    help="never grow by less than this many pixels (default 2)")
    ap.add_argument("--text-rule", action="store_true",
                    help="UNPROVEN on acra-main-v11: both halves measured 23.4%% monochrome, so this deletes ~2000 boxes and harmonises nothing. Re-measure before using.")
    ap.add_argument("--sat-pct", type=float, default=75.0,
                    help="how much of the brightness tail counts as ink (default 75)")
    ap.add_argument("--sat-thresh", type=float, default=60.0,
                    help="below this the box counts as black/white/grey (0-255, default 60)")
    a = ap.parse_args()

    splits = [s.strip() for s in a.splits.split(",") if s.strip()]
    dst = a.out or a.src.parent / (a.src.name + "-harmonized")

    print(f"src   {a.src}")
    print(f"dst   {dst}{'' if a.apply else '   (REPORT ONLY -- pass --apply to write)'}")
    print(f"pad   {a.pad:.0%} of box size, at least {a.min_pad_px:g}px")
    print(f"split {','.join(splits)}")

    if a.apply:
        if dst.exists():
            shutil.rmtree(dst)
        # Everything not rewritten is copied, so the result is a complete
        # dataset rather than a folder of loose labels that silently trains on
        # the wrong images.
        shutil.copytree(a.src, dst)

    process(a.src, dst, splits, a.pad, a.min_pad_px, a.text_rule,
            a.sat_pct, a.sat_thresh, a.apply)

    if not a.apply:
        print("\nNothing was written. Re-run with --apply once the numbers look right.")


if __name__ == "__main__":
    main()
