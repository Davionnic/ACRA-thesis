"""Build a Kaggle notebook that scores finished runs, so nothing runs on this PC.

WHY THIS EXISTS: model scoring used to run locally with YOLO.val(). At
imgsz=1536 that pins every thread of the Ryzen 5 5500 for minutes and makes the
machine unusable while John is trying to work on it. Kaggle allows 5 concurrent
sessions - one holds the training run, the rest are free - so scoring belongs
there. Local commands stay limited to git, edits, and Kaggle CLI calls.

WHAT IT SCORES AGAINST: the bench test split IS the test/ folder of the
acra-drei-v3 dataset (see Kaggle/bench/data.yaml, which records that origin), so
the same 50 images and 985 boxes are available on Kaggle by attaching that
dataset. No upload needed.

TWO ANSWER KEYS, because one of them is unfair:
  original        - every roi-text box, including black and white text
  text-filtered   - grey text removed with the SAME ink rule training used
v33 and v34 were trained with DROP_MONO_TEXT, so roi-text means COLOURED text to
them. Scoring against the original key marks them wrong for correctly ignoring
black body copy. Both are printed so the gap is visible rather than assumed.

WEIGHTS COME FROM THE RUNS THEMSELVES: `kernel_sources` in kernel-metadata.json
mounts another kernel's output read-only under /kaggle/input/<slug>/, so best.pt
is read straight from the training run. Nothing is downloaded to this machine.

    python Kaggle/score_notebook.py v33 v34
    cd Kaggle/notebooks/score-<...> && kaggle kernels push -p .
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent

# The augmenter is pasted into the notebook rather than uploaded, so the rough
# split is built on Kaggle by the exact code its tests cover. Everything from
# `def main(` down is dropped: in a notebook __name__ IS "__main__", so its
# argparse entry point would fire and eat the kernel's argv.
_AUG_SRC = (HERE / "augment_offline.py").read_text(encoding="utf-8")
_AUG_SRC = _AUG_SRC[:_AUG_SRC.index("def main(")]
# A __future__ import is only legal as a file's FIRST statement; pasted into the
# middle of a cell it is a SyntaxError, and ast.parse does not catch it.
_AUG_SRC = re.sub(r"(?m)^from __future__ import .*$", "", _AUG_SRC).rstrip()
OWNER = os.environ.get("KAGGLE_OWNER", "johnandreimartinez")
RUNS = sys.argv[1:] or ["v33", "v34"]
SLUG = "score-" + "-".join(RUNS)
VDIR = HERE / "notebooks" / SLUG
# The bench split lives in its own dataset now. acra-drei-v3 was the original
# home, but it only ever existed under the zeref824 account; building
# "johnandreimartinez/acra-drei-v3" gives Kaggle a slug that does not exist and
# it drops the mount with a warning, not an error, so the kernel runs and finds
# no images. acra-bench-test holds the same 50 images / 985 boxes.
DATASET = os.environ.get("SCORE_DATASET", "acra-bench-test")

CODE = '''
# Score finished ACRA runs on Kaggle GPU. Nothing runs on the local machine.
import json, shutil, subprocess, sys
from pathlib import Path

subprocess.run([sys.executable, "-m", "pip", "install", "-q",
                "ultralytics>=8.0,<9"], check=False)

import numpy as np, torch
from PIL import Image
from ultralytics import YOLO

CLASSES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]
TEXT_ID, SAT, INK_PCT, MIN_PX = 4, 60.0, 75.0, 3
RUNS = __RUNS__

# --- find the test split ----------------------------------------------------
# Kaggle does not always mount at a flat /kaggle/input/<slug>/, so search for
# the folder rather than trusting a path. Asserting the count matters: an
# unscoped glob that matches two sources silently scores the wrong data.
cands = [p for p in Path("/kaggle/input").rglob("test/images") if p.is_dir()]
assert cands, "no test/images found under /kaggle/input"
TEST = sorted(cands, key=lambda p: len(list(p.glob("*"))), reverse=True)[0]
ROOT = TEST.parent.parent
print("test split:", TEST, "-", len(list(TEST.glob("*"))), "images")

WORK = Path("/kaggle/working")
def make_yaml(root: Path, name: str) -> Path:
    y = WORK / f"{name}.yaml"
    y.write_text(f"path: {root}\\ntrain: test/images\\nval: test/images\\n"
                 f"test: test/images\\n\\nnc: 5\\nnames: {CLASSES}\\n")
    return y

ORIG = make_yaml(ROOT, "orig")

# --- second key: drop roi-text whose GLYPHS are grey ------------------------
# Find the ink first. Measuring the whole crop reads the panel behind the text,
# which on these posters is itself brightly coloured - an earlier attempt
# returned 215/255 for nearly every box. Ink is whatever sits furthest from the
# crop's usual brightness, which catches dark-on-light and light-on-dark alike.
def ink_is_grey(im, cx, cy, w, h):
    W, H = im.size
    x1, x2 = max(0, int((cx-w/2)*W)), min(W, int((cx+w/2)*W))
    y1, y2 = max(0, int((cy-h/2)*H)), min(H, int((cy+h/2)*H))
    if x2-x1 < MIN_PX or y2-y1 < MIN_PX:
        return False
    hsv = np.asarray(im.crop((x1, y1, x2, y2)).convert("HSV"))
    sat, val = hsv[:,:,1].astype(np.float32), hsv[:,:,2].astype(np.float32)
    ink = np.abs(val - np.median(val)) >= np.percentile(np.abs(val - np.median(val)), INK_PCT)
    return bool(ink.any()) and float(np.median(sat[ink])) < SAT

# /kaggle/temp, NOT /kaggle/working: anything in working becomes the kernel
# output. The first run put a whole copy of the test split there, which
# pushed scores.json past the 500-file cap on the output listing and made
# the results unreachable through the API.
TMP = Path("/kaggle/temp"); TMP.mkdir(exist_ok=True)
FILT = TMP / "filtered"
if FILT.exists():
    shutil.rmtree(FILT)
shutil.copytree(ROOT, FILT, ignore=shutil.ignore_patterns("*.cache"))
kept = dropped = 0
for lf in sorted((FILT/"test"/"labels").glob("*.txt")):
    lines = lf.read_text().splitlines()
    if not any(l.split() and int(l.split()[0]) == TEXT_ID for l in lines):
        continue
    img = next((p for p in (FILT/"test"/"images").glob(lf.stem + ".*")), None)
    if img is None:
        continue
    out = []
    with Image.open(img) as raw:
        rgb = raw.convert("RGB")
        for l in lines:
            f = l.split()
            if len(f) < 5:
                continue
            if int(f[0]) != TEXT_ID:
                out.append(l.strip()); continue
            if ink_is_grey(rgb, *(float(v) for v in f[1:5])):
                dropped += 1
            else:
                kept += 1; out.append(l.strip())
    lf.write_text("\\n".join(out) + ("\\n" if out else ""))
print(f"roi-text in key: kept {kept}, dropped {dropped} "
      f"({dropped/max(kept+dropped,1)*100:.1f}% grey)")
FILTY = make_yaml(FILT, "filtered")

# --- third split: the SAME 50 images as a phone photo -----------------------
# bench/data is clean scans. A model that got better at glare and off-angle
# shots scores no better there, so without this the improvement is invisible
# and gets thrown away as a failed experiment.
#
# Seed 99 and one roll per image is exactly what Kaggle/bench/make_rough_split.py
# does locally, so the two splits are the same pictures, not merely similar.
__AUGMENTER__

import random as _random
ROUGH = TMP / "rough"
if ROUGH.exists():
    shutil.rmtree(ROUGH)
(ROUGH / "test" / "images").mkdir(parents=True)
(ROUGH / "test" / "labels").mkdir(parents=True)
_kept = _in = 0
for _ip in sorted(TEST.iterdir()):
    if _ip.suffix.lower() not in IMG_EXT:
        continue
    _boxes = read_labels(ROOT / "test" / "labels" / (_ip.stem + ".txt"))
    _in += len(_boxes)
    with Image.open(_ip) as _im:
        _aug, _ab = augment_once(_im.convert("RGB"), _boxes, _random.Random(f"99:{_ip.name}"))
    check_boxes(_ab, _ip.name)
    _aug.save(ROUGH / "test" / "images" / (_ip.stem + ".jpg"), quality=92)
    write_labels(ROUGH / "test" / "labels" / (_ip.stem + ".txt"), _ab)
    _kept += len(_ab)
print(f"rough split: {len(list((ROUGH/'test'/'images').iterdir()))} images, "
      f"{_kept} of {_in} boxes survived the warp")
ROUGHY = make_yaml(ROUGH, "rough")

# --- score every stage of every run, both keys ------------------------------
rows = []
for run in RUNS:
    for w in sorted(Path("/kaggle/input").rglob(f"*acra-train-{run}*/**/best.pt")):
        if "probe" in str(w):          # the 2-epoch timing probe, meaningless
            continue
        stage = w.parent.parent.name
        ck = torch.load(w, map_location="cpu", weights_only=False)
        sz = (ck.get("train_args") or {}).get("imgsz") or 1536
        sz = int(sz[0] if isinstance(sz, (list, tuple)) else sz)
        for tag, data in (("clean", ORIG), ("text-filtered", FILTY), ("rough-photo", ROUGHY)):
            r = YOLO(str(w), task="detect").val(data=str(data), imgsz=sz,
                                                split="test", verbose=False,
                                                plots=False)
            rows.append({"run": run, "stage": stage, "key": tag, "imgsz": sz,
                         "mAP50": round(float(r.box.map50), 4),
                         "mAP50_95": round(float(r.box.map), 4),
                         **{c: round(float(r.box.ap50[i]), 4)
                            for i, c in enumerate(CLASSES)}})
            print(f"{run}:{stage:7s} [{tag:13s}] imgsz={sz} "
                  f"mAP50={rows[-1]['mAP50']:.4f}", flush=True)

print("\\n| run | stage | key | mAP50 | " + " | ".join(CLASSES) + " |")
print("|---" * (4 + len(CLASSES)) + "|")
for r in rows:
    print(f"| {r['run']} | {r['stage']} | {r['key']} | {r['mAP50']:.4f} | "
          + " | ".join(f"{r[c]:.4f}" for c in CLASSES) + " |")
(WORK / "scores.json").write_text(json.dumps(rows, indent=2))
print("\\nbaselines on this same split: v17 0.8205, v27 0.8558, v31 0.6896")
'''

VDIR.mkdir(parents=True, exist_ok=True)
nb = {
    "cells": [{"cell_type": "code", "metadata": {}, "execution_count": None,
               "outputs": [], "source": CODE.replace("__RUNS__", repr(RUNS))
                                            .replace("__AUGMENTER__", _AUG_SRC)}],
    "metadata": {"kernelspec": {"language": "python", "display_name": "Python 3",
                                "name": "python3"}},
    "nbformat": 4, "nbformat_minor": 4,
}
# compile(), not ast.parse(): only compile() rejects a misplaced __future__.
compile("".join(nb["cells"][0]["source"]), "score.ipynb", "exec")
(VDIR / "score.ipynb").write_text(json.dumps(nb, indent=1), encoding="utf-8")
(VDIR / "kernel-metadata.json").write_text(json.dumps({
    "id": f"{OWNER}/{SLUG}",
    "title": SLUG,
    "code_file": "score.ipynb",
    "language": "python",
    "kernel_type": "notebook",
    "is_private": True,
    # CPU on purpose: scoring is minutes of work and a Kaggle CPU session
    # costs NO GPU quota, leaving the whole allowance for training.
    "enable_gpu": False,
    "enable_internet": True,
    "dataset_sources": [f"{OWNER}/{DATASET}"],
    "kernel_sources": [f"{OWNER}/acra-train-{r}" for r in RUNS],
    "competition_sources": [],
}, indent=2), encoding="utf-8")

print(f"{VDIR}")
print(f"  scores   {', '.join(RUNS)}")
print(f"  data     {OWNER}/{DATASET}  (its test/ folder is the bench split)")
print(f"  weights  " + ", ".join(f"{OWNER}/acra-train-{r}" for r in RUNS))
print(f"\n  cd {VDIR} && kaggle kernels push -p .")
