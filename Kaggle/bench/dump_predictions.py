"""Run each model over the test split and save its boxes for the viewer.

Metrics tell you a model scores 0.82. They do not tell you *what it got wrong*.
This writes every predicted box so the viewer can draw them over the image next
to the ground truth.

    Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/dump_predictions.py
    ... --only v17-shipped,v21-stage2
"""
from __future__ import annotations

import argparse, json
from pathlib import Path

from compare_models import CANDIDATES, CLASSES, ROOT, BENCH, model_imgsz, THREADS

IMAGES = BENCH / "data" / "test" / "images"
LABELS = BENCH / "data" / "test" / "labels"
CONF = 0.05   # dump low-confidence boxes too; the viewer filters with a slider


def ground_truth() -> dict:
    """YOLO label files are 'cls cx cy w h', all normalised 0-1. Convert to corners."""
    out = {}
    for f in sorted(LABELS.glob("*.txt")):
        boxes = []
        for line in f.read_text().splitlines():
            if not line.strip():
                continue
            c, cx, cy, w, h = (float(x) for x in line.split()[:5])
            boxes.append([int(c), round(cx - w / 2, 5), round(cy - h / 2, 5),
                          round(cx + w / 2, 5), round(cy + h / 2, 5)])
        out[f.stem] = boxes
    return out


def predict(name: str, path: Path) -> dict:
    from ultralytics import YOLO
    import torch
    torch.set_num_threads(THREADS)

    imgsz = model_imgsz(path)
    model = YOLO(str(path), task="detect")
    out = {}
    for img in sorted(IMAGES.glob("*.jpg")):
        r = model.predict(str(img), imgsz=imgsz, conf=CONF, device="cpu", verbose=False)[0]
        w, h = r.orig_shape[1], r.orig_shape[0]
        boxes = []
        for b in r.boxes:
            x1, y1, x2, y2 = (float(v) for v in b.xyxy[0])
            boxes.append([int(b.cls), round(float(b.conf), 4),
                          round(x1 / w, 5), round(y1 / h, 5), round(x2 / w, 5), round(y2 / h, 5)])
        out[img.stem] = boxes
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated model names")
    args = ap.parse_args()
    wanted = set(args.only.split(",")) if args.only else None

    dest = BENCH / "predictions.json"
    data = json.loads(dest.read_text()) if dest.exists() else {}
    data.setdefault("_meta", {})["classes"] = CLASSES
    data["_ground_truth"] = ground_truth()
    data["_images"] = [p.name for p in sorted(IMAGES.glob("*.jpg"))]

    for name, rel in CANDIDATES.items():
        if wanted and name not in wanted:
            continue
        path = ROOT / rel
        if not path.exists():
            continue
        print(f"--- {name}", flush=True)
        try:
            data[name] = predict(name, path)
        except Exception as e:
            print(f"  FAILED {type(e).__name__}: {e}", flush=True)
        dest.write_text(json.dumps(data))   # save as we go; a crash keeps earlier work
    print("wrote", dest, f"{dest.stat().st_size/1e6:.1f} MB")


if __name__ == "__main__":
    main()
