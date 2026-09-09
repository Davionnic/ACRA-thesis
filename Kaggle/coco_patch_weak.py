"""
Patch ONLY the under-labelled exclude-person images. Train split only.

Two lessons from the first relabel (acra-team-coco) are baked in here:

  1. It rewrote valid and test as well, so the model was graded on labels the
     same tool had drawn -- the score went up but partly measured itself. This
     one touches TRAIN ONLY, so the number stays comparable to run v11.
  2. It clustered people into big photo panels. That broke the project's own
     rule that roi-text must never overlap exclude-person
     (THESIS_CH1-5.md:97), and roi-text fell 0.660 -> 0.579. Here COCO's boxes
     go in as-is, person-shaped, which is the convention the human used.

An image is "weak" only if COCO finds people the labels do not have. Pages
that were labelled properly are left byte-identical.

CPU only -- costs no GPU quota.

    kaggle kernels push -p Kaggle/notebooks/coco-patch-weak
"""

# %% [Cell 1] Install
# !pip install -q "ultralytics>=8.0,<9"

# %% [Cell 2] Locate the mounted dataset and copy it somewhere writable
import shutil
from pathlib import Path

INPUT, OUT = Path("/kaggle/input"), Path("/kaggle/working")
WORK = Path("/kaggle/temp/patch")

hits = sorted(INPUT.rglob("data.yaml"))
assert len(hits) == 1, (
    f"expected exactly ONE data.yaml, found {len(hits)}: {hits}. Tree: "
    + " | ".join(str(p) for p in sorted(INPUT.rglob("*"))[:30]))
SRC = hits[0].parent
DST = WORK / "ds"
if not (DST / "data.yaml").exists():
    print(f"copying {SRC} -> {DST}  (/kaggle/input is read-only)")
    DST.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(SRC, DST, dirs_exist_ok=True)

import yaml
NAMES = yaml.safe_load((DST / "data.yaml").read_text())["names"]
PERSON_ID = NAMES.index("exclude-person")
print("classes:", NAMES, "| exclude-person =", PERSON_ID)

# TRAIN ONLY. valid/ and test/ are the scoreboard and are not touched.
IMGS = sorted((DST / "train" / "images").glob("*.jpg"))
print(f"{len(IMGS)} train images to inspect")

# %% [Cell 3] Helpers
def iou(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    if x2 <= x1 or y2 <= y1:
        return 0.0
    i = (x2 - x1) * (y2 - y1)
    return i / ((a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - i)

# CONF is the bar COCO must clear before we believe it. 0.40 is deliberately
# stricter than the 0.25 used for the first relabel: we are ADDING labels the
# human did not draw, so a wrong one teaches the model something false. Better
# to miss a few than to invent people.
CONF = 0.40
IOU_SAME = 0.30      # above this, COCO found someone the human already drew
MIN_SIDE = 12        # px. Below YOLO's usable range -- adding these is noise.

# %% [Cell 4] Find the weak images and patch only those
from PIL import Image
from ultralytics import YOLO

coco = YOLO("yolov8m.pt")     # stock COCO weights; class 0 is `person`
stats = dict(imgs=0, weak=0, added=0, skipped_small=0,
             had_none_now_has=0, already_ok=0, untouched=0)
changed = []

for n, ip in enumerate(IMGS, 1):
    lp = ip.parent.parent / "labels" / (ip.stem + ".txt")
    W, H = Image.open(ip).size
    rows, humans = [], []
    if lp.exists():
        for ln in lp.read_text().split("\n"):
            f = ln.split()
            if len(f) != 5:
                continue
            rows.append(ln.strip())
            if int(f[0]) == PERSON_ID:
                x, y, w, h = [float(v) for v in f[1:]]
                humans.append(((x-w/2)*W, (y-h/2)*H, (x+w/2)*W, (y+h/2)*H))

    res = coco.predict(str(ip), conf=CONF, classes=[0], verbose=False, imgsz=1024)[0]
    machine = [tuple(map(float, b)) for b in res.boxes.xyxy.cpu().numpy()]

    # keep only COCO boxes that match nothing the human drew
    new = []
    for m in machine:
        if max((iou(m, h) for h in humans), default=0.0) >= IOU_SAME:
            continue
        if min(m[2]-m[0], m[3]-m[1]) < MIN_SIDE:
            stats["skipped_small"] += 1
            continue
        new.append(m)

    stats["imgs"] += 1
    if not new:
        stats["untouched"] += 1
        if humans:
            stats["already_ok"] += 1
        continue

    stats["weak"] += 1
    stats["added"] += len(new)
    if not humans:
        stats["had_none_now_has"] += 1
    for x1, y1, x2, y2 in new:
        cx, cy = (x1+x2)/2/W, (y1+y2)/2/H
        bw, bh = (x2-x1)/W, (y2-y1)/H
        rows.append(f"{PERSON_ID} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}")
    lp.write_text("\n".join(rows) + "\n")
    changed.append((ip.name, len(humans), len(new)))

    if n % 250 == 0:
        print(f"  {n}/{len(IMGS)}")

print("\n--- patch summary (train split only) ---")
for k in ("imgs", "weak", "added", "had_none_now_has", "already_ok",
          "untouched", "skipped_small"):
    print(f"  {k:20s} {stats[k]:,}")
print(f"\n  {stats['weak']/max(stats['imgs'],1)*100:.1f}% of train images were patched")

import csv
with open(OUT / "patched_images.csv", "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["image", "human_boxes", "boxes_added"])
    w.writerows(sorted(changed, key=lambda r: -r[2]))
print("worst 10 (most boxes added):")
for r in sorted(changed, key=lambda r: -r[2])[:10]:
    print(f"  {r[2]:3d} added (human had {r[1]:2d})  {r[0]}")

# %% [Cell 5] Verify nothing else moved, then zip
from collections import Counter
from PIL import Image as _I

counts, bad, sides = Counter(), [], []
for sp in ("train", "valid", "test"):
    for lbl in sorted((DST / sp / "labels").glob("*.txt")):
        W, H = _I.open(next((DST / sp / "images").glob(lbl.stem + ".*"))).size
        for i, ln in enumerate(lbl.read_text().split("\n"), 1):
            f = ln.split()
            if not f:
                continue
            if len(f) != 5:
                bad.append(f"{sp}/{lbl.name}:{i} has {len(f)} values"); continue
            c, x, y, w, h = int(f[0]), *[float(v) for v in f[1:]]
            if not (0 <= c < len(NAMES)) or not all(0 <= v <= 1 for v in (x, y, w, h)) or w <= 0 or h <= 0:
                bad.append(f"{sp}/{lbl.name}:{i} out of range"); continue
            counts[f"{sp}:{NAMES[c]}"] += 1
            if c == PERSON_ID and sp == "train":
                sides.append(min(w*W, h*H))
assert not bad, f"{len(bad)} malformed rows, e.g. {bad[:5]}"

print("\nclass counts by split:")
for k in sorted(counts):
    print(f"  {k:28s} {counts[k]:6,d}")
sides.sort()
print(f"\ntrain person boxes: {len(sides):,}  median short side {sides[len(sides)//2]:.0f}px")

import zipfile
files = sorted(p for p in DST.rglob("*") if p.is_file())
rel = [p.relative_to(DST).as_posix() for p in files]
assert len(rel) == len(set(rel)), "duplicate entries -- Kaggle refuses these"
assert sum(1 for r in rel if r.endswith("data.yaml")) == 1, "more than one data.yaml"
z = OUT / "acra-drei-v2-patched.zip"
with zipfile.ZipFile(z, "w", zipfile.ZIP_STORED) as f:
    for p, r in zip(files, rel):
        f.write(p, r)
print(f"\n{z.name}: {len(rel):,} entries, {z.stat().st_size/1e6:.0f} MB")
