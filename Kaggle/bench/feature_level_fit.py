"""Can YOLOv8 even represent these boxes?

Two hard limits per feature level, for stride s and reg_max=16 (the default):

  REACH:  an edge is predicted as a distance from the cell centre, capped at
          reg_max * s pixels. A box wider than 2 * reg_max * s cannot have both
          edges reached from one cell, at any confidence.
  GRID:   the short side needs to span at least ~1 cell (s px) to have any
          cell whose centre falls inside the box.

A box is representable at a level if it satisfies both. If no level works,
the architecture cannot fit it, and no amount of training fixes that.
"""
import pathlib, collections

R = pathlib.Path(r"C:\Users\johna\OneDrive\Documents\Portfolio\ACRA")
D = R / "Kaggle/upload/acra-mary-andrei-raw/train/labels"
NAMES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]
REG_MAX = 16

def analyse(imgsz, strides, label):
    per = collections.defaultdict(lambda: [0, 0, 0, 0])  # total, ok, too_wide, too_thin
    for lbl in D.glob("*.txt"):
        for line in lbl.read_text().split("\n"):
            p = line.split()
            if len(p) < 5:
                continue
            try:
                c = int(p[0]); w = float(p[3]) * imgsz; h = float(p[4]) * imgsz
            except ValueError:
                continue
            if not (0 <= c < 5 and w > 0 and h > 0):
                continue
            long_, short = max(w, h), min(w, h)
            rec = per[c]
            rec[0] += 1
            fits = False
            any_reach = False
            any_grid = False
            for s in strides:
                reach = long_ <= 2 * REG_MAX * s
                grid = short >= s
                any_reach |= reach
                any_grid |= grid
                if reach and grid:
                    fits = True
                    break
            if fits:
                rec[1] += 1
            elif not any_reach:
                rec[2] += 1
            else:
                rec[3] += 1

    print(f"\n{label}  (imgsz={imgsz}, strides={strides}, reg_max={REG_MAX})")
    hdr = f"{'class':16}{'boxes':>7}{'representable':>15}{'no level fits':>15}"
    print(hdr)
    print("-" * len(hdr))
    for c, nm in enumerate(NAMES):
        t, ok, wide, thin = per[c]
        if not t:
            continue
        bad = t - ok
        print(f"{nm:16}{t:>7}{ok/t*100:>14.1f}%{bad/t*100:>14.1f}%")
    return per

analyse(1280, (8, 16, 32), "CURRENT  v76/v77 architecture")
analyse(1280, (4, 8, 16, 32), "WITH P2  extra stride-4 head")
analyse(1536, (8, 16, 32), "CURRENT at 1536  v75")
