"""Build a Kaggle notebook that measures PERSON COVERAGE, not bench agreement.

WHY THIS EXISTS: `exclude-person` AP50 on the bench compares a model's person
boxes with the hand-drawn answer key. The relabel exists precisely because the
annotators MISSED people, and the key shares that blind spot -- so the bench
cannot see the thing the relabel is for. Round 9 showed the consequence: v66,
which is the relabel switched off in all but name (one machine box across 50
images), posts the best exclude-person score of any run. Optimising that number
optimises for agreeing with the annotators.

WHAT THIS MEASURES INSTEAD: what ACRA actually needs is that a person's pixels
are covered by SOME exclude-person box, so the re-encoder leaves their skin and
clothing alone. So:

  truth   = every person the HAND KEY marks. Only 10 of the 50 bench images
            carry any, so this is a narrow measure -- see the note below.
  covered = the fraction of those truth PIXELS that fall inside the union of the
            model's predicted exclude-person boxes, at the live 0.45 cutoff.

Pixels, not boxes, because that is the unit the re-encoder protects. A loose box
covering a whole group scores well here and badly on the bench; that is the
point -- the bench penalty is a scoring convention, the coverage is the user's
actual safety.

WHY TRUTH IS NOT THE HAND KEY UNIONED WITH STOCK COCO, which is what the first
version of this script did: measured 23 Sep 2026, 21 of the 50 bench images
carry COCO person detections and NO hand box, and drawing them showed every one
sits on a CARTOON in a comic or an illustrated flashcard. kaggle_train.py had
already warned that stock COCO "starts drawing boxes around illustrated
figures, which on these posters are everywhere"; that turned out to describe
most of the truth set rather than an edge case, and the pooled number it
produced was really measuring "does this model box cartoons". COCO detections
are still counted and reported as a diagnostic of how much illustrated material
a poster holds. They no longer define truth.

So this measure CANNOT see people the annotators missed, which was the original
motivation. Finding those needs a truth source that separates photographs from
drawings, and none is built.

Read coverage alongside the false-area figure, which says how much NON-person
area a model swallowed -- a model that boxes the whole poster would otherwise
score 100% and be useless.

    KAGGLE_OWNER=zeref824 python Kaggle/coverage_notebook.py v63 v66
    cd Kaggle/notebooks/coverage-<...> && kaggle kernels push -p .
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).parent
OWNER = os.environ.get("KAGGLE_OWNER", "zeref824")
RUNS = sys.argv[1:] or ["v63", "v66"]
SLUG = "coverage-" + "-".join(RUNS)
VDIR = HERE / "notebooks" / SLUG
DATASET = os.environ.get("SCORE_DATASET", "acra-drei-v3")
CONF = float(os.environ.get("COVERAGE_CONF", "0.45"))   # the live site's cutoff
COCO_TRUTH_CONF = float(os.environ.get("COCO_TRUTH_CONF", "0.15"))

CODE = '''
# Person coverage on the bench images. CPU only; nothing runs on the local PC.
import json, subprocess, sys
from pathlib import Path

subprocess.run([sys.executable, "-m", "pip", "install", "-q",
                "ultralytics>=8.0,<9"], check=False)

import numpy as np
from PIL import Image
from ultralytics import YOLO

RUNS = __RUNS__
CONF = __CONF__
COCO_TRUTH_CONF = __COCO_TRUTH_CONF__
PERSON_ID = 0                      # exclude-person is class 0 in ACRA's names

cands = [p for p in Path("/kaggle/input").rglob("test/images") if p.is_dir()]
assert cands, "no test/images found under /kaggle/input"
TEST = sorted(cands, key=lambda p: len(list(p.glob("*"))), reverse=True)[0]
LBL = TEST.parent / "labels"
imgs = sorted(p for p in TEST.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
print("test split:", TEST, "-", len(imgs), "images")

def hand_person_boxes(stem, w, h):
    """YOLO label file -> pixel boxes for class 0 only."""
    f = LBL / f"{stem}.txt"
    out = []
    if not f.exists():
        return out
    for ln in f.read_text().splitlines():
        p = ln.split()
        if len(p) >= 5 and int(p[0]) == PERSON_ID:
            cx, cy, bw, bh = (float(x) for x in p[1:5])
            out.append((int((cx - bw / 2) * w), int((cy - bh / 2) * h),
                        int((cx + bw / 2) * w), int((cy + bh / 2) * h)))
    return out

def paint(shape, boxes):
    """Union of boxes as a boolean mask. Overlaps must not be double counted."""
    m = np.zeros(shape, bool)
    for x1, y1, x2, y2 in boxes:
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(shape[1], x2), min(shape[0], y2)
        if x2 > x1 and y2 > y1:
            m[y1:y2, x1:x2] = True
    return m

coco = YOLO("yolov8m.pt")          # stock COCO weights; class 0 is `person`
models = {}
for r in RUNS:
    w = sorted(Path("/kaggle/input").rglob(f"*acra-train-{r}*/**/best.pt"))
    w = [p for p in w if "stage2" in str(p)] or w
    assert w, f"no best.pt found for {r}"
    print(r, "->", w[-1])
    models[r] = YOLO(str(w[-1]))

rows = []
for ip in imgs:
    im = Image.open(ip).convert("RGB")
    W, H = im.size
    arr = np.asarray(im)

    hand = hand_person_boxes(ip.stem, W, H)
    c = coco.predict(str(ip), conf=COCO_TRUTH_CONF, classes=[0],
                     verbose=False, device="cpu")[0]
    cboxes = [tuple(int(v) for v in b) for b in
              (c.boxes.xyxy.cpu().numpy() if c.boxes is not None else [])]

    # TRUTH IS THE HAND KEY ONLY. The first version unioned in stock-COCO
    # detections, on the theory that each source catches people the other
    # misses. Measured 23 Sep: of 50 bench images, 10 carry hand boxes and 21
    # carry COCO boxes with no hand box -- and drawing those showed every one
    # sits on a CARTOON in a comic or flashcard, not a photographed person.
    # So the COCO half was almost entirely wrong, and the pooled number it
    # produced measured "does this model box cartoons".
    #
    # COCO boxes are still counted and reported, as a diagnostic of how much
    # illustrated material a poster holds. They no longer define truth.
    truth = paint((H, W), hand)
    n_truth = int(truth.sum())

    row = {"img": ip.name, "hand_boxes": len(hand), "coco_boxes": len(cboxes),
           "truth_px": n_truth, "frame_px": H * W}
    for r, m in models.items():
        p = m.predict(str(ip), conf=CONF, verbose=False, device="cpu")[0]
        pb = []
        if p.boxes is not None:
            for b, cl in zip(p.boxes.xyxy.cpu().numpy(), p.boxes.cls.cpu().numpy()):
                if int(cl) == PERSON_ID:
                    pb.append(tuple(int(v) for v in b))
        pred = paint((H, W), pb)
        row[f"{r}_boxes"] = len(pb)
        row[f"{r}_pred_px"] = int(pred.sum())
        # how much of a person got protected
        row[f"{r}_cov"] = float((pred & truth).sum() / n_truth) if n_truth else None
        # how much NON-person area got swallowed, as a share of the frame.
        # Without this, "box the whole poster" would look perfect.
        row[f"{r}_false_px_pct"] = float((pred & ~truth).sum() / (H * W) * 100)
    rows.append(row)
    Path("/kaggle/working/coverage_rows.json").write_text(json.dumps(rows, indent=1))
    print(ip.name[:34], {r: (round(row[f"{r}_cov"], 3) if row[f"{r}_cov"] is not None else None)
                         for r in models})

print("\\n=== summary over", len(rows), "images, conf", CONF, "===")
summary = {}
for r in models:
    cov = [x[f"{r}_cov"] for x in rows if x[f"{r}_cov"] is not None]
    # pooled = total protected pixels / total person pixels, so big posters and
    # small ones contribute in proportion to how many people they hold
    pooled_num = sum(int(x[f"{r}_cov"] * x["truth_px"]) for x in rows if x[f"{r}_cov"] is not None)
    pooled_den = sum(x["truth_px"] for x in rows if x[f"{r}_cov"] is not None)
    summary[r] = {
        "images_with_people": len(cov),   # the rest hold no annotated person
        "coco_boxes_on_images_without_people": sum(
            x["coco_boxes"] for x in rows if x["hand_boxes"] == 0),  # mostly cartoons
        "pooled_coverage": round(pooled_num / pooled_den, 4) if pooled_den else None,
        "median_coverage": round(float(np.median(cov)), 4) if cov else None,
        "images_under_50pct": sum(1 for v in cov if v < 0.5),
        "mean_false_area_pct_of_frame": round(float(np.mean([x[f"{r}_false_px_pct"] for x in rows])), 3),
        "total_person_boxes_drawn": sum(x[f"{r}_boxes"] for x in rows),
    }
    print(r, json.dumps(summary[r]))
Path("/kaggle/working/coverage_summary.json").write_text(json.dumps(summary, indent=1))
print("done")
'''

CODE = (CODE.replace("__RUNS__", repr(RUNS))
            .replace("__CONF__", repr(CONF))
            .replace("__COCO_TRUTH_CONF__", repr(COCO_TRUTH_CONF)))

VDIR.mkdir(parents=True, exist_ok=True)
nb = {
    "cells": [{"cell_type": "code", "metadata": {}, "source": CODE.splitlines(keepends=True),
               "execution_count": None, "outputs": []}],
    "metadata": {"kernelspec": {"name": "python3", "language": "python",
                                "display_name": "Python 3"}},
    "nbformat": 4, "nbformat_minor": 5,
}
(VDIR / "coverage.ipynb").write_text(json.dumps(nb, indent=1), encoding="utf-8")
(VDIR / "kernel-metadata.json").write_text(json.dumps({
    "id": f"{OWNER}/{SLUG}",
    "title": SLUG,
    "code_file": "coverage.ipynb",
    "language": "python",
    "kernel_type": "notebook",
    "is_private": True,
    "enable_gpu": False,          # CPU: this does not spend the weekly GPU hours
    "enable_internet": True,      # needed to pip install ultralytics + fetch COCO weights
    "dataset_sources": [f"{OWNER}/{DATASET}"],
    "kernel_sources": [f"{OWNER}/acra-train-{r}" for r in RUNS],
    "competition_sources": [],
    "model_sources": [],
}, indent=2), encoding="utf-8")

print(VDIR)
print("  runs    ", ", ".join(RUNS))
print(f"  data     {OWNER}/{DATASET}")
print(f"  weights  " + ", ".join(f"{OWNER}/acra-train-{r}" for r in RUNS))
print(f"\n  cd {VDIR} && kaggle kernels push -p .")
