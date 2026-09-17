# Same image, different result? Runs the server's exact pipeline call on the
# same poster several ways and compares boxes and metrics.
#
#   repeat   - identical pixels twice          -> tests pure determinism
#   pc       - browser path A: resize to 2400 (bilinear) + JPEG q92
#   phone    - browser path B: resize to 2400 (area/box) + JPEG q90
#
# The site's prepareImage() re-encodes any photo over 2400 px or 4 MB in the
# BROWSER, and each browser resizes and JPEG-encodes a little differently. The
# pc/phone variants imitate that. Settings match the live site's defaults.
import subprocess, sys, json, time, shutil, io
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "onnxruntime"], check=False)
from pathlib import Path
import numpy as np
from PIL import Image

INP = Path("/kaggle/input")
SRC = next(p.parent.parent for p in INP.rglob("pipeline/__init__.py"))
WORK = Path("/kaggle/temp/src")
shutil.copytree(SRC, WORK, dirs_exist_ok=True)
sys.path.insert(0, str(WORK))
import pipeline as P

ONNX = str(next(INP.rglob("acra_medium_v7_best.onnx")))
imgs = sorted(p for p in INP.rglob("test/images/*") if p.is_file())[:12]
# Live defaults: DEFAULT_CVD_SETTINGS severity 0.8 deutan, PROCESS_DEFAULTS
# conf 0.45 / seg_soft 8.0, server max_proc_pixels 1.5M.
SEV, CONF, SOFT = 0.8, 0.45, 8.0


def jpeg(img, q):
    b = io.BytesIO(); img.save(b, "JPEG", quality=q); b.seek(0)
    return Image.open(b).convert("RGB")


def run(arr):
    out, m = P.run_full_pipeline(arr, SEV, "deutan", use_segmentation=True, seg_model=ONNX,
                                 seg_conf=CONF, seg_soft=SOFT, max_proc_pixels=1_500_000)
    boxes = sorted((b["class"], round(b["conf"], 3)) for b in m.get("yolo_boxes", []))
    return out, {"boxes": boxes, "n_boxes": len(boxes),
                 "conflicts": m.get("n_conflicts_total"), "resolved": m.get("n_conflicts_resolved"),
                 "rate": round(m.get("conflict_resolution_rate", 0), 3),
                 "de_imp": round(m.get("de_improvement", 0), 2),
                 "nat": round(m.get("naturalness_preservation", 0), 2),
                 "clusters": m.get("auto_clusters")}


rows = []
for ip in imgs:
    src = Image.open(ip).convert("RGB")
    # A phone photo is ~4000 px, so the browser WILL re-encode it. Upscale the
    # bench poster to 3200 px so both browser paths actually kick in.
    s = 3200 / max(src.size)
    big = src.resize((round(src.width * s), round(src.height * s)), Image.Resampling.LANCZOS)
    t = 2400 / max(big.size)
    size = (round(big.width * t), round(big.height * t))
    variants = {
        "original": np.asarray(big),
        "repeat": np.asarray(big),
        "pc": np.asarray(jpeg(big.resize(size, Image.Resampling.BILINEAR), 92)),
        "phone": np.asarray(jpeg(big.resize(size, Image.Resampling.BOX), 90)),
    }
    res, outs = {}, {}
    for k, arr in variants.items():
        outs[k], res[k] = run(arr)
    base = res["original"]
    row = {"img": ip.name, **{k: {kk: vv for kk, vv in v.items() if kk != "boxes"} for k, v in res.items()}}
    row["repeat_identical_pixels"] = bool(np.array_equal(outs["original"], outs["repeat"]))
    row["repeat_identical_metrics"] = res["repeat"] == base
    for k in ("pc", "phone"):
        row[f"{k}_same_boxes"] = [b[0] for b in res[k]["boxes"]] == [b[0] for b in base["boxes"]]
    row["pc_vs_phone_same_boxes"] = [b[0] for b in res["pc"]["boxes"]] == [b[0] for b in res["phone"]["boxes"]]
    # boxes near the 0.45 line are the ones that flip
    row["borderline_boxes_0.40_0.50"] = sum(0.40 <= c <= 0.50 for _, c in base["boxes"])
    rows.append(row)
    print(json.dumps(row), flush=True)
    Path("/kaggle/working/consistency.json").write_text(json.dumps(rows, indent=1))

n = len(rows)
summary = {
    "images": n,
    "repeat_identical_pixels": sum(r["repeat_identical_pixels"] for r in rows),
    "repeat_identical_metrics": sum(r["repeat_identical_metrics"] for r in rows),
    "pc_same_boxes_as_original": sum(r["pc_same_boxes"] for r in rows),
    "phone_same_boxes_as_original": sum(r["phone_same_boxes"] for r in rows),
    "pc_vs_phone_same_boxes": sum(r["pc_vs_phone_same_boxes"] for r in rows),
    "pc_vs_phone_same_conflicts": sum(r["pc"]["conflicts"] == r["phone"]["conflicts"] for r in rows),
    "pc_vs_phone_same_rate": sum(r["pc"]["rate"] == r["phone"]["rate"] for r in rows),
}
print("SUMMARY", json.dumps(summary, indent=1))
Path("/kaggle/working/summary.json").write_text(json.dumps(summary, indent=1))
