"""Box SHAPE per class, in pixels at the training resolution.

YOLOv8 predicts on three feature maps with strides 8, 16 and 32. A box whose
SHORT side is only a few stride-8 cells tall has almost no grid to be found on,
no matter how wide it is. Area alone hides that; aspect ratio exposes it.
"""
import pathlib, collections, statistics

R = pathlib.Path(r"C:\Users\johna\OneDrive\Documents\Portfolio\ACRA")
D = R / "Kaggle/upload/acra-mary-andrei-raw"
NAMES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]
IMGSZ = 1280

per = collections.defaultdict(list)
for lbl in (D / "train/labels").glob("*.txt"):
    for line in lbl.read_text().split("\n"):
        p = line.split()
        if len(p) < 5:
            continue
        try:
            c = int(p[0]); w = float(p[3]); h = float(p[4])
        except ValueError:
            continue
        if 0 <= c < 5 and w > 0 and h > 0:
            per[c].append((w * IMGSZ, h * IMGSZ))

def pct(v, q):
    v = sorted(v)
    return v[min(len(v) - 1, int(len(v) * q))]

hdr = (f"{'class':16}{'n':>6}{'med W':>8}{'med H':>8}{'med short':>11}"
       f"{'p10 short':>11}{'med aspect':>12}{'short<16px':>12}{'short<8px':>11}")
print(f"Measured on train/ labels, pixels at imgsz={IMGSZ}\n")
print(hdr)
print("-" * len(hdr))
for c, nm in enumerate(NAMES):
    v = per[c]
    if not v:
        continue
    ws = [x[0] for x in v]
    hs = [x[1] for x in v]
    short = [min(x) for x in v]
    asp = [max(x) / min(x) for x in v]
    n16 = sum(1 for s in short if s < 16) / len(short) * 100
    n8 = sum(1 for s in short if s < 8) / len(short) * 100
    print(f"{nm:16}{len(v):>6}{statistics.median(ws):>8.0f}{statistics.median(hs):>8.0f}"
          f"{statistics.median(short):>11.0f}{pct(short, 0.10):>11.0f}"
          f"{statistics.median(asp):>12.1f}{n16:>11.1f}%{n8:>10.1f}%")

print("""
med short  = median of the box's SHORTER side, in pixels
p10 short  = the 10th percentile: a tenth of boxes are thinner than this
med aspect = median long side / short side; 1.0 is square
short<16px = share of boxes whose short side is under 2 cells of the
             stride-8 feature map, the finest grid YOLOv8 has""")
