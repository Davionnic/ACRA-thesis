# How many person boxes does the relabel actually write at each COCO_CONF?
#
# WHY: v65 (0.75) and v66 (0.90) beat everything on the bench, including on
# classes COCO_CONF cannot touch. A stricter cutoff writes FEWER machine person
# boxes, so the obvious worry is that the trend measures "agreeing with the
# hand-drawn answer key" rather than "protecting people better" -- the bench key
# was drawn by the same annotators whose misses the relabel exists to fix.
#
# This counts stock-COCO person detections on the 50 bench images at each
# cutoff and compares them with the 304 boxes the key holds.
#
# CPU only, 50 images. Run capped so the PC stays usable:
#   OMP_NUM_THREADS=4 python Kaggle/bench/coco_conf_sweep.py
import os
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
IMGS = sorted((ROOT / "Kaggle/bench/data/test/images").iterdir())
LBLS = ROOT / "Kaggle/bench/data/test/labels"
CUTS = [0.15, 0.25, 0.35, 0.45, 0.60, 0.75, 0.90]

hand = sum(1 for f in LBLS.glob("*.txt")
           for ln in f.read_text().splitlines() if ln.strip() and ln.split()[0] == "0")
print(f"hand-drawn person boxes in the bench key: {hand} over {len(IMGS)} images\n")

from ultralytics import YOLO
# Keep the 50 MB download beside this script instead of wherever it was run
# from -- the first run dropped it in the repo root.
m = YOLO(str(Path(__file__).parent / "yolov8m.pt"))   # stock COCO; class 0 is `person`

# One pass at the lowest cutoff, then count at each higher one. Running the
# detector seven times would give identical boxes and seven times the CPU.
confs = []
for p in IMGS:
    r = m.predict(str(p), conf=min(CUTS), classes=[0], verbose=False, device="cpu")[0]
    confs.append(r.boxes.conf.cpu().numpy() if r.boxes is not None else np.array([]))
allc = np.concatenate(confs) if confs else np.array([])

print(f"{'COCO_CONF':>10s} {'boxes written':>14s} {'vs hand key':>12s}")
for c in CUTS:
    n = int((allc >= c).sum())
    print(f"{c:10.2f} {n:14d} {n / hand:11.0%}")
