# Does the DEPLOYED model put the right class name on each box?
# Runs the backend's own functions from segmentation.py (preprocess, ONNX run,
# name lookup, postprocess) on the 50 hand-labelled bench images, matches each
# predicted box to a hand-drawn one by overlap, and counts name agreements.
import subprocess, sys
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "onnxruntime"], check=False)
import importlib.util, json
from pathlib import Path
import numpy as np
from PIL import Image

inp = Path("/kaggle/input")
seg_py = next(inp.rglob("segmentation.py")); onnx = next(inp.rglob("acra_medium_v7_best.onnx"))
spec = importlib.util.spec_from_file_location("seg", seg_py); seg = importlib.util.module_from_spec(spec); spec.loader.exec_module(seg)
imgs = [p for p in inp.rglob("test/images/*") if p.is_file()]
assert len(imgs) == 50, len(imgs)
GT_NAMES = ['exclude-person', 'roi-color', 'roi-object', 'roi-symbol', 'roi-text']  # bench data.yaml

sess = seg._load_model(str(onnx))
id2name = seg._get_class_names(sess)
print("names read from the model:", id2name)
size = sess.get_inputs()[0].shape[2]

def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0])); iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    u = (a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - ix*iy
    return ix*iy/u if u > 0 else 0

conf = {g: {p: 0 for p in GT_NAMES + ["missed"]} for g in GT_NAMES}
extra = {p: 0 for p in GT_NAMES}
for ip in imgs:
    im = np.asarray(Image.open(ip).convert("RGB")); h, w = im.shape[:2]
    blob, sc, px, py = seg._preprocess(im, size)
    raw = sess.run(None, {sess.get_inputs()[0].name: blob})[0]
    boxes, confs, names = seg._postprocess(raw, 0.25, 0.45, sc, px, py, h, w, id2name)
    preds = [(list(map(float, b)), n) for b, n in zip(boxes, names)]
    gts = []
    for line in (ip.parent.parent / "labels" / (ip.stem + ".txt")).read_text().split("\n"):
        f = line.split()
        if len(f) < 5: continue
        c, cx, cy, bw, bh = int(f[0]), *map(float, f[1:5])
        gts.append(([(cx-bw/2)*w, (cy-bh/2)*h, (cx+bw/2)*w, (cy+bh/2)*h], GT_NAMES[c]))
    used = set()
    for gb, gn in gts:
        best, bj = 0.5, None
        for j, (pb, pn) in enumerate(preds):
            if j not in used and iou(gb, pb) >= best: best, bj = iou(gb, pb), j
        if bj is None: conf[gn]["missed"] += 1
        else: used.add(bj); conf[gn][preds[bj][1]] += 1
    for j, (pb, pn) in enumerate(preds):
        if j not in used: extra[pn] += 1

print("\nrows = hand label, columns = model's label (boxes overlapping >= 50%)")
print("hand vs model".ljust(16) + "".join(n[:12].rjust(14) for n in GT_NAMES + ["missed"]))
for g in GT_NAMES:
    print(g.ljust(16) + "".join(str(conf[g][p]).rjust(14) for p in GT_NAMES + ["missed"]))
print("\nmodel boxes with no hand box under them:", extra)
matched = sum(conf[g][p] for g in GT_NAMES for p in GT_NAMES)
right = sum(conf[g][g] for g in GT_NAMES)
print(f"\nlabel agreement on matched boxes: {right}/{matched} = {right/max(matched,1):.1%}")
Path("/kaggle/working/label_check.json").write_text(json.dumps({"names": id2name, "confusion": conf, "extra": extra}, indent=1))
