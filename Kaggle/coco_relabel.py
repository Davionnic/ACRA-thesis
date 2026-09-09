"""
Rebuild exclude-person using strategies 2 + 3, and ship the result as a zip.

  Strategy 2 -- COCO person.  The stock yolov8m.pt knows `person` from roughly
      262,000 labelled instances. The hand-drawn class has ~1,400 and two
      annotators who disagreed wildly on the magazine pages. Verified first
      that this is safe here: ZERO person boxes in this project sit on comics
      or illustrations, so COCO never has to judge a drawing.

  Strategy 3 -- region, not faces.  segmentation.py:386 merges every box of a
      class into ONE mask with np.maximum, so 134 face boxes and one rectangle
      around the photo panel protect the identical pixels -- the re-encoding
      code cannot tell them apart. But a 15px face is near-undetectable while a
      photo panel is as easy as roi-object (0.906). So cluster the people into
      the panel that contains them and label THAT.

The human's own person boxes are folded into the clustering rather than thrown
away, so this is a union: nothing a person found is lost, and everything COCO
found is added. The other four classes are untouched.

CPU only -- costs no GPU quota.

    kaggle kernels push -p Kaggle/notebooks/coco-relabel
"""

# %% [Cell 1] Install
# !pip install -q "ultralytics>=8.0,<9"

# %% [Cell 2] Locate the mounted dataset and copy it somewhere writable
import shutil
from pathlib import Path

INPUT, OUT = Path("/kaggle/input"), Path("/kaggle/working")
WORK = Path("/kaggle/temp/relabel")

hits = sorted(INPUT.rglob("data.yaml"))
assert len(hits) == 1, (
    f"expected exactly ONE data.yaml, found {len(hits)}: {hits}. Tree: "
    + " | ".join(str(p) for p in sorted(INPUT.rglob("*"))[:30])
)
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

IMGS = sorted(p for sp in ("train", "valid", "test")
              for p in (DST / sp / "images").glob("*.jpg"))
print(f"{len(IMGS)} images to relabel")

# %% [Cell 3] Cluster helpers -- turn scattered people into the panel holding them
import numpy as np

def _union(boxes, gap=0.35):
    """Group boxes that touch or nearly touch; return one box per group.

    `gap` is slack as a fraction of the larger box's size. Two people standing
    shoulder to shoulder do not overlap, but they are obviously in the same
    photo -- the slack is what merges them into one panel instead of leaving a
    row of separate little boxes.
    """
    n = len(boxes)
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def near(a, b):
        aw, ah = a[2]-a[0], a[3]-a[1]
        bw, bh = b[2]-b[0], b[3]-b[1]
        mx, my = gap * max(aw, bw), gap * max(ah, bh)
        return (a[0]-mx < b[2] and b[0]-mx < a[2]
                and a[1]-my < b[3] and b[1]-my < a[3])

    for i in range(n):
        for j in range(i+1, n):
            if near(boxes[i], boxes[j]):
                ri, rj = find(i), find(j)
                if ri != rj:
                    parent[ri] = rj

    groups = {}
    for i, b in enumerate(boxes):
        groups.setdefault(find(i), []).append(b)
    out = []
    for g in groups.values():
        out.append((min(b[0] for b in g), min(b[1] for b in g),
                    max(b[2] for b in g), max(b[3] for b in g)))
    return out


def _pad(b, W, H, f=0.04):
    """A little breathing room -- a face box usually clips hair and shoulders."""
    w, h = b[2]-b[0], b[3]-b[1]
    return (max(0.0, b[0]-w*f), max(0.0, b[1]-h*f),
            min(float(W), b[2]+w*f), min(float(H), b[3]+h*f))

# %% [Cell 4] Run COCO and rewrite the labels
from PIL import Image
from ultralytics import YOLO

coco = YOLO("yolov8m.pt")      # stock COCO weights; class 0 is `person`
CONF = 0.25
stats = dict(imgs=0, human_boxes=0, coco_boxes=0, region_boxes=0,
             imgs_gained=0, imgs_kept_empty=0)

for n, ip in enumerate(IMGS, 1):
    lp = ip.parent.parent / "labels" / (ip.stem + ".txt")
    W, H = Image.open(ip).size

    others, humans = [], []
    if lp.exists():
        for ln in lp.read_text().split("\n"):
            f = ln.split()
            if len(f) != 5:
                continue
            c, x, y, w, h = int(f[0]), *[float(v) for v in f[1:]]
            if c == PERSON_ID:
                humans.append(((x-w/2)*W, (y-h/2)*H, (x+w/2)*W, (y+h/2)*H))
            else:
                others.append(ln.strip())     # every other class passes through untouched

    res = coco.predict(str(ip), conf=CONF, classes=[0], verbose=False, imgsz=640)[0]
    machine = [tuple(map(float, b)) for b in res.boxes.xyxy.cpu().numpy()]

    merged = _union([_pad(b, W, H) for b in humans + machine])

    stats["imgs"] += 1
    stats["human_boxes"] += len(humans)
    stats["coco_boxes"] += len(machine)
    stats["region_boxes"] += len(merged)
    if not humans and merged:
        stats["imgs_gained"] += 1
    if not humans and not merged:
        stats["imgs_kept_empty"] += 1

    rows = list(others)
    for x1, y1, x2, y2 in merged:
        cx, cy = (x1+x2)/2/W, (y1+y2)/2/H
        bw, bh = (x2-x1)/W, (y2-y1)/H
        if bw <= 0 or bh <= 0:
            continue
        rows.append(f"{PERSON_ID} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}")
    lp.write_text("\n".join(rows) + ("\n" if rows else ""))

    if n % 250 == 0:
        print(f"  {n}/{len(IMGS)}")

print("\n--- relabel summary ---")
print(f"  images processed            {stats['imgs']:,}")
print(f"  hand-drawn person boxes in  {stats['human_boxes']:,}")
print(f"  COCO person detections      {stats['coco_boxes']:,}")
print(f"  region boxes written out    {stats['region_boxes']:,}")
print(f"  images that had NO person label and now do: {stats['imgs_gained']:,}")
print(f"  images still with no people:                {stats['imgs_kept_empty']:,}")

# %% [Cell 5] Sanity-check the result before zipping it
from collections import Counter

counts = Counter()
bad = []
sides = []
for sp in ("train", "valid", "test"):
    for lp in sorted((DST / sp / "labels").glob("*.txt")):
        W, H = Image.open(next((DST / sp / "images").glob(lp.stem + ".*"))).size
        for i, ln in enumerate(lp.read_text().split("\n"), 1):
            f = ln.split()
            if not f:
                continue
            if len(f) != 5:
                bad.append(f"{sp}/{lp.name}:{i} has {len(f)} values")
                continue
            c, x, y, w, h = int(f[0]), *[float(v) for v in f[1:]]
            if not (0 <= c < len(NAMES)) or not all(0 <= v <= 1 for v in (x, y, w, h)) \
               or w <= 0 or h <= 0:
                bad.append(f"{sp}/{lp.name}:{i} out of range")
                continue
            counts[NAMES[c]] += 1
            if c == PERSON_ID:
                sides.append(min(w*W, h*H))

assert not bad, f"{len(bad)} malformed rows, e.g. {bad[:5]}"
print("class distribution after relabel:")
tot = sum(counts.values())
for k, v in counts.most_common():
    print(f"  {k:16s} {v:6,d}  {v/tot*100:5.1f}%")
if sides:
    sides.sort()
    print(f"\nexclude-person box short side (px): median {sides[len(sides)//2]:.0f}, "
          f"under 20px {sum(1 for s in sides if s < 20)/len(sides)*100:.1f}%")
    print("  (was median 21px / 45% under 20px on the face-level team labels)")

# %% [Cell 6] Zip it for download
import zipfile

files = sorted(p for p in DST.rglob("*") if p.is_file())
names = [p.relative_to(DST).as_posix() for p in files]
assert len(names) == len(set(names)), "duplicate entries -- Kaggle refuses these"

z = OUT / "acra-team-coco.zip"
# ZIP_STORED: already-compressed JPEGs, deflate costs minutes and saves nothing
with zipfile.ZipFile(z, "w", zipfile.ZIP_STORED) as f:
    for p, n in zip(files, names):
        f.write(p, n)
print(f"{z.name}: {len(names):,} entries, {z.stat().st_size/1e6:.0f} MB")
