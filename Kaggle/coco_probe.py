"""
Can COCO's `person` class replace hand-drawn exclude-person labels?

Runs the stock COCO-pretrained YOLO over the images and compares its `person`
detections against Drei's exclude-person boxes -- the labels a second annotator
independently confirmed to within 1%, so the best human reference available.

Three things get measured, because they answer three different questions:

  1. BOX LEVEL. Would COCO reproduce the boxes a careful human drew?
     Recall = of the human's boxes, how many did COCO find.
     Precision = of COCO's boxes, how many the human also drew.
  2. IMAGE LEVEL. Forget exact boxes -- does COCO agree about WHICH IMAGES
     contain people? That is the question that actually broke the team dataset,
     where 150 magazine pages full of people carried zero labels.
  3. REGION LEVEL. The pipeline merges every box of one class into ONE mask
     (segmentation.py:386), so N face boxes and one box around the photo panel
     protect the identical pixels. This measures how much of the human's
     protected AREA a COCO-derived region would cover -- the only definition
     the downstream code can actually tell apart.

CPU only. No GPU quota spent.

    kaggle kernels push -p Kaggle/notebooks/coco-probe
"""

# %% [Cell 1] Install
# !pip install -q "ultralytics>=8.0,<9"

# %% [Cell 2] Locate the mounted dataset
from pathlib import Path

INPUT = Path("/kaggle/input")
OUT = Path("/kaggle/working")

hits = sorted(INPUT.rglob("data.yaml"))
assert len(hits) == 1, (
    f"expected exactly ONE data.yaml, found {len(hits)}: {hits}. Tree: "
    + " | ".join(str(p) for p in sorted(INPUT.rglob("*"))[:30])
)
ROOT = hits[0].parent
print("dataset:", ROOT)

import yaml
_names = yaml.safe_load((ROOT / "data.yaml").read_text())["names"]
PERSON_ID = _names.index("exclude-person")
print("classes:", _names, " exclude-person is class", PERSON_ID)

# valid + test only. Those splits are NOT augmented, so a box sits where the
# annotator put it -- comparing against a rotated copy would measure the
# augmentation, not the annotation.
IMGS = sorted(p for sp in ("valid", "test")
              for p in (ROOT / sp / "images").glob("*.jpg"))
print(f"{len(IMGS)} un-augmented images to score")

# %% [Cell 3] Run COCO person detection
import numpy as np
from PIL import Image
from ultralytics import YOLO

# yolov8m.pt as shipped = COCO weights, 80 classes, class 0 is `person`.
# classes=[0] makes it return nothing else, so no filtering afterwards.
coco = YOLO("yolov8m.pt")
CONF = 0.25

def human_boxes(img_path):
    lp = img_path.parent.parent / "labels" / (img_path.stem + ".txt")
    W, H = Image.open(img_path).size
    out = []
    for ln in lp.read_text().split("\n"):
        f = ln.split()
        if len(f) == 5 and int(f[0]) == PERSON_ID:
            _, x, y, w, h = int(f[0]), *[float(v) for v in f[1:]]
            out.append(((x-w/2)*W, (y-h/2)*H, (x+w/2)*W, (y+h/2)*H))
    return out, W, H

def iou(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    if x2 <= x1 or y2 <= y1:
        return 0.0
    i = (x2-x1) * (y2-y1)
    return i / ((a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - i)

records = []
for n, ip in enumerate(IMGS, 1):
    hum, W, H = human_boxes(ip)
    res = coco.predict(str(ip), conf=CONF, classes=[0], verbose=False, imgsz=1024)[0]
    mach = [tuple(map(float, b)) for b in res.boxes.xyxy.cpu().numpy()]
    records.append(dict(img=ip.name, W=W, H=H, hum=hum, mach=mach))
    if n % 25 == 0:
        print(f"  {n}/{len(IMGS)}")
print("done")

# %% [Cell 4] 1. Box level -- would COCO reproduce the human's boxes?
IOU_T = 0.30      # loose on purpose: a face box vs a head-and-shoulders box is
                  # the same person, and that is what we care about here
tp = fn = fp = 0
for r in records:
    used = set()
    for h in r["hum"]:
        best, bi = 0.0, -1
        for j, m in enumerate(r["mach"]):
            if j in used:
                continue
            v = iou(h, m)
            if v > best:
                best, bi = v, j
        if best >= IOU_T:
            used.add(bi); tp += 1
        else:
            fn += 1
    fp += len(r["mach"]) - len(used)

rec = tp / max(tp + fn, 1)
pre = tp / max(tp + fp, 1)
print("=== 1. BOX LEVEL (vs a careful human) ===")
print(f"  human boxes      {tp+fn}")
print(f"  COCO boxes       {tp+fp}")
print(f"  matched          {tp}")
print(f"  recall           {rec:.3f}   <- of the human's people, COCO found this share")
print(f"  precision        {pre:.3f}   <- of COCO's people, the human drew this share")
print("  (low precision here is NOT necessarily COCO being wrong -- it also")
print("   counts real people the human skipped, which is the whole problem)")

# %% [Cell 5] 2. Image level -- do they agree WHICH pages have people?
both = only_h = only_m = neither = 0
for r in records:
    h, m = bool(r["hum"]), bool(r["mach"])
    both += h and m; only_h += h and not m
    only_m += m and not h; neither += not h and not m
print("=== 2. IMAGE LEVEL (does this page contain people at all?) ===")
print(f"  both say yes         {both}")
print(f"  only the human       {only_h}   <- COCO missed the page entirely")
print(f"  only COCO            {only_m}   <- unlabelled people (the taint pattern)")
print(f"  both say no          {neither}")
agree = (both + neither) / max(len(records), 1)
print(f"  agreement            {agree:.3f}")

# %% [Cell 6] 3. Region level -- what the pipeline actually consumes
# segmentation.py merges all boxes of a class into one mask, so only the union
# of protected pixels matters. Rasterise both sides and compare areas.
def mask_of(boxes, W, H, pad=0.02):
    m = np.zeros((H, W), dtype=bool)
    for x1, y1, x2, y2 in boxes:
        dx, dy = (x2-x1)*pad, (y2-y1)*pad
        m[max(0,int(y1-dy)):min(H,int(y2+dy)),
          max(0,int(x1-dx)):min(W,int(x2+dx))] = True
    return m

cov, over, n_h = [], [], 0
for r in records:
    if not r["hum"]:
        continue
    n_h += 1
    mh = mask_of(r["hum"], r["W"], r["H"])
    mm = mask_of(r["mach"], r["W"], r["H"])
    inter = (mh & mm).sum()
    cov.append(inter / max(mh.sum(), 1))
    over.append(mm.sum() / max(mh.sum(), 1))
print("=== 3. REGION LEVEL (the only thing the pipeline can tell apart) ===")
print(f"  images with human person regions: {n_h}")
print(f"  median coverage of the human's protected area by COCO's: {np.median(cov):.3f}")
print(f"  median area ratio COCO/human:                            {np.median(over):.3f}")
print("  coverage near 1.0 means a COCO-derived mask protects the same pixels,")
print("  which is all segmentation.py can distinguish.")

import json
json.dump({"box": {"recall": rec, "precision": pre, "tp": tp, "fn": fn, "fp": fp},
           "image": {"both": both, "only_human": only_h, "only_coco": only_m,
                     "neither": neither, "agreement": agree},
           "region": {"median_coverage": float(np.median(cov)),
                      "median_area_ratio": float(np.median(over))}},
          open(OUT / "coco_probe.json", "w"), indent=2)
print("\nwritten: coco_probe.json")
