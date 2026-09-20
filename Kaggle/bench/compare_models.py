"""Score every local ACRA detector on ONE fixed test split, on this laptop.

Why this exists: MODEL_COMPARISON.md was built from each Kaggle run's own log,
and those runs used different dataset versions. Numbers from different splits
are not comparable. This scores every model on the same 50 images so the
production choice rests on one ruler.

Run:
    Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py
    ... --only v17,v22        # subset
    ... --skip-latency        # accuracy only, much faster
"""
from __future__ import annotations

import argparse, json, os, shutil, statistics, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BENCH = ROOT / "Kaggle" / "bench"

# Which split to score against. "data" is the clean scans everything so far was
# measured on; "data-rough" is the SAME 50 images degraded to look like a phone
# photo of a poster (see data-rough/data.yaml). Set by --split; the results file
# is named after it so a rough score can never overwrite a clean one.
SPLIT = "data"
DATA = BENCH / "data.yaml"
CLASSES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]

# The split we expect. If the label files ever change, the guard below fires
# before we spend minutes scoring against the wrong ground truth.
EXPECTED_INSTANCES = {0: 304, 1: 153, 2: 93, 3: 230, 4: 205}

# Candidate models. Add a line here when a new run lands.
CANDIDATES = {
    "v4-stage2":   "Kaggle/results/v4/runs/stage2/weights/best.pt",
    "v5-stage2":   "Kaggle/results/v5/runs/stage2/weights/best.pt",
    "v7-medium":   "code/acra_medium_v7_best.onnx",
    "v17-shipped": "Kaggle/results/v17/model/acra_stage1_20260823_152135.onnx",
    "v21-stage2":  "Kaggle/results/v21/runs/stage2/weights/best.pt",
    "v22-stage2":  "Kaggle/models/v22/runs/stage2/weights/best.pt",
    # v23 is the first run where stage1 BEAT stage2 (0.6959 vs 0.6798), so the
    # stage1 weights are the ones worth benching -- picking stage2 by habit
    # would score the worse half of the run.
    "v23-stage1":  "Kaggle/results/v23/runs/stage1/weights/best.pt",
    "code-best":   "code/best.pt",
    # Same weights as code-best, but the ONNX export carries CORRECTED class
    # names. best.pt's embedded names are wrong -- it calls channel 4
    # exclude-person when channel 4 actually fires on text-shaped boxes. The
    # bench reads a model's own names to build its answer key, so code-best has
    # been graded against a scrambled key. This row measures the difference.
    "code-best-onnx": "code/best.onnx",
    # v24 finished locally but was never benched.
    "v24-stage1":  "Kaggle/results/v24/runs/stage1/weights/best.pt",
    # v27/v28 are NOT the two-stage 1536 pipeline -- they are the older
    # nano-vs-medium notebook at 640. Benched here so the comparison is against
    # the same 50 images as everything else, rather than their own val split.
    "v27-medium":  "Kaggle/models/v27/acra_medium_best.onnx",
    "v28-medium":  "Kaggle/models/v28/acra_medium_best.onnx",
    # v33 onward carry the person-relabel fix (test excluded, boxes no longer
    # merged) and the grey-text filter. Both stages are listed because stage 1
    # has beaten stage 2 since v14 -- taking stage 2 by habit scores the worse
    # half of the run.
    "v31-stage1":  "Kaggle/models/v31/stage1_best.pt",
    "v31-stage2":  "Kaggle/models/v31/stage2_best.pt",
    "v33-stage1":  "Kaggle/models/v33/stage1_best.pt",
    "v33-stage2":  "Kaggle/models/v33/stage2_best.pt",
    "v34-stage1":  "Kaggle/models/v34/stage1_best.pt",
    "v34-stage2":  "Kaggle/models/v34/stage2_best.pt",
    # v35 is the unpadded control for v34; v36 lowered COCO_CONF to 0.15.
    "v35-stage1":  "Kaggle/models/v35/stage1_best.pt",
    "v35-stage2":  "Kaggle/models/v35/stage2_best.pt",
    "v36-stage1":  "Kaggle/models/v36/stage1_best.pt",
    "v36-stage2":  "Kaggle/models/v36/stage2_best.pt",
    # v37/v38 are the mary+andrei pair (padded / unpadded). The 5 h budget on a
    # dataset twice the size cut them to 16 and 15 stage-1 epochs, and v37 died
    # before stage 2 -- so these two are under-trained, not a clean comparison.
    "v37-stage1":  "Kaggle/models/v37/stage1_best.pt",
    "v38-stage1":  "Kaggle/models/v38/stage1_best.pt",
    "v38-stage2":  "Kaggle/models/v38/stage2_best.pt",
    # v39/v40 put code/best.pt's own recipe -- 640, batch 16, freeze=10 for 25
    # epochs then freeze=0 for 30 -- on the CURRENT padded data. They differ from
    # each other in one line only, BASE_MODEL, so nano vs medium is isolated.
    "v39-stage1":  "Kaggle/models/v39/stage1_best.pt",
    "v39-stage2":  "Kaggle/models/v39/stage2_best.pt",
    "v40-stage1":  "Kaggle/models/v40/stage1_best.pt",
    "v40-stage2":  "Kaggle/models/v40/stage2_best.pt",
    # Round 1: raw un-augmented datasets, augmentation done live by the trainer.
    # These four are comparable to EACH OTHER only -- against v40 both the data
    # volume and the augmentation source moved at once.
    "v41-stage1":  "Kaggle/models/v41/stage1_best.pt",   # mary+andrei raw
    "v41-stage2":  "Kaggle/models/v41/stage2_best.pt",
    "v42-stage1":  "Kaggle/models/v42/stage1_best.pt",   # andrei only
    "v42-stage2":  "Kaggle/models/v42/stage2_best.pt",
    "v43-stage1":  "Kaggle/models/v43/stage1_best.pt",   # final-v1, full team set
    "v43-stage2":  "Kaggle/models/v43/stage2_best.pt",
    "v44-stage1":  "Kaggle/models/v44/stage1_best.pt",   # mary+andrei raw, padded
    "v44-stage2":  "Kaggle/models/v44/stage2_best.pt",
    # Round 2: same data as v41, only AUG_PRESET moves. v41=default,
    # v45=no-mosaic-no-flip, v46=poster. This is what separates "raw data
    # helped" from "live augmentation helped".
    "v45-stage1":  "Kaggle/models/v45/stage1_best.pt",
    "v45-stage2":  "Kaggle/models/v45/stage2_best.pt",
    "v46-stage1":  "Kaggle/models/v46/stage1_best.pt",
    "v46-stage2":  "Kaggle/models/v46/stage2_best.pt",
    # Round 3: Round 1 winner at full 1536 resolution, plus the Stretch export
    # trained (not just evaluated) to test geometry properly.
    "v47-stage1":  "Kaggle/models/v47/stage1_best.pt",   # mary-andrei-raw @ 1536
    "v47-stage2":  "Kaggle/models/v47/stage2_best.pt",
    "v48-stage1":  "Kaggle/models/v48/stage1_best.pt",   # mary-andrei-stretch @ 1536
    "v48-stage2":  "Kaggle/models/v48/stage2_best.pt",
    # Round 6-7: only COCO_CONF moves -- the confidence a stock COCO detector
    # must clear before a person box is written. exclude-person AP50 on the
    # bench goes 0.717 (v53, 0.25) -> 0.776 (v57, 0.35) -> 0.812 (v60, 0.45)
    # while the four hand-drawn classes stay flat. v60 is the current best.
    "v53-stage2":  "Kaggle/models/v53/stage2_best.pt",   # COCO_CONF 0.25
    "v57-stage1":  "Kaggle/models/v57/stage1_best.pt",   # COCO_CONF 0.35
    "v57-stage2":  "Kaggle/models/v57/stage2_best.pt",
    "v60-stage1":  "Kaggle/models/v60/stage1_best.pt",   # COCO_CONF 0.45
    "v60-stage2":  "Kaggle/models/v60/stage2_best.pt",
}

LATENCY_REPEATS = 9   # median of 9, same protocol MODEL_COMPARISON.md used
THREADS = 2           # what the free Hugging Face Space actually gets


def check_split() -> None:
    """Fail loudly if the test split isn't the one we think it is."""
    counts: dict[int, int] = {}
    labels = sorted((BENCH / SPLIT / "test" / "labels").glob("*.txt"))
    for f in labels:
        for line in f.read_text().splitlines():
            if line.strip():
                counts[int(line.split()[0])] = counts.get(int(line.split()[0]), 0) + 1
    assert len(labels) == 50, f"expected 50 test images, found {len(labels)}"
    assert counts == EXPECTED_INSTANCES, f"split changed: {counts} != {EXPECTED_INSTANCES}"


def model_imgsz(path: Path) -> int:
    """The resolution a model was trained at. Guessing this wrong tanks the score."""
    if path.suffix == ".onnx":
        import onnxruntime as ort
        shape = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"]).get_inputs()[0].shape
        return int(shape[-1])
    import torch
    ckpt = torch.load(path, map_location="cpu", weights_only=False)
    return int((ckpt.get("train_args") or {}).get("imgsz", 640))


def measure_latency(path: Path, imgsz: int) -> float | None:
    """Median seconds for one forward pass, threads capped to mimic the Space.

    ONNX only. A .pt would need a torch timing path that isn't comparable to
    the ONNX numbers the thesis quotes, so we leave it blank rather than
    print a number that means something different.
    """
    if path.suffix != ".onnx":
        return None
    import numpy as np, onnxruntime as ort
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = THREADS
    opts.inter_op_num_threads = THREADS
    sess = ort.InferenceSession(str(path), opts, providers=["CPUExecutionProvider"])
    name = sess.get_inputs()[0].name
    x = np.random.rand(1, 3, imgsz, imgsz).astype(np.float32)
    sess.run(None, {name: x})  # warm up; first call pays one-off setup costs
    times = []
    for _ in range(LATENCY_REPEATS):
        t = time.perf_counter()
        sess.run(None, {name: x})
        times.append(time.perf_counter() - t)
    return statistics.median(times)


def _dataset_for_order(order: list[str]) -> Path:
    """Return a data.yaml whose class INDEXES match `order`.

    Ultralytics compares a predicted class index against the label's class
    index and never looks at the names. So a model trained with the classes in
    a different ORDER scores near zero even when it is perfectly healthy --
    every box lands on the wrong class. `code/best.pt` is exactly this case:
    it starts at roi-object where the labels start at exclude-person, so four
    of five classes are scrambled and it measured 0.2168 instead of its real
    score.

    Rather than "fixing" the model, relabel the copy of the split we score it
    against. Same images, same boxes, indexes renumbered into the model's
    world.
    """
    if order == CLASSES:
        return DATA                       # already the canonical order

    tag = "-".join(c[:2] for c in order)
    root = BENCH / "_remap" / tag
    lbl_out, img_out = root / "test" / "labels", root / "test" / "images"
    to_new = {CLASSES.index(n): i for i, n in enumerate(order)}

    if not lbl_out.exists():
        lbl_out.mkdir(parents=True)
        img_out.mkdir(parents=True)
        for f in (BENCH / SPLIT / "test" / "labels").glob("*.txt"):
            out = []
            for line in f.read_text().splitlines():
                p = line.split()
                if p:
                    out.append(" ".join([str(to_new[int(p[0])])] + p[1:]))
            (lbl_out / f.name).write_text("\n".join(out) + ("\n" if out else ""))
        for f in (BENCH / SPLIT / "test" / "images").iterdir():
            shutil.copy(f, img_out / f.name)

    yaml = root / "data.yaml"
    yaml.write_text(
        f"path: {root.as_posix()}\ntrain: test/images\nval: test/images\n"
        f"test: test/images\n\nnc: {len(order)}\nnames: {order}\n"
    )
    return yaml


def score(name: str, path: Path, skip_latency: bool) -> dict:
    from ultralytics import YOLO
    import torch
    torch.set_num_threads(THREADS)

    imgsz = model_imgsz(path)
    model = YOLO(str(path), task="detect")
    names = model.names or {}
    if len(names) != len(CLASSES):
        return {"model": name, "error": f"has {len(names)} classes, expected {len(CLASSES)}"}

    order = [names[i] for i in range(len(names))]
    if sorted(order) != sorted(CLASSES):
        return {"model": name, "error": f"class names differ: {order}"}
    data = _dataset_for_order(order)

    m = model.val(data=str(data), split="test", imgsz=imgsz, device="cpu",
                  batch=1, verbose=False, plots=False, project=str(BENCH / "runs"), name=name)
    b = m.box
    p, r = float(b.mp), float(b.mr)
    row = {
        "model": name, "path": str(path.relative_to(ROOT)), "imgsz": imgsz,
        "class_order": "canonical" if order == CLASSES else "remapped",
        "mAP50": round(float(b.map50), 4), "mAP50-95": round(float(b.map), 4),
        "precision": round(p, 4), "recall": round(r, 4),
        "F1": round(2 * p * r / (p + r), 4) if p + r else 0.0,
        # index i belongs to THIS model's order, so name it from there
        # b.maps is per-class mAP50-95; per-class AP50 is b.ap50. They are not
        # the same number and reading one as the other understates every class
        # by roughly 0.15, so both are stored under names that say which.
        "per_class_map50_95": {order[i]: round(float(v), 4) for i, v in enumerate(b.maps[:len(order)])},
        "per_class_ap50": {order[i]: round(float(v), 4) for i, v in enumerate(b.ap50[:len(order)])},
    }
    if not skip_latency:
        lat = measure_latency(path, imgsz)
        row["detect_s_2threads"] = round(lat, 3) if lat else None
    return row


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated model names")
    ap.add_argument("--skip-latency", action="store_true")
    ap.add_argument("--split", default="data", choices=["data", "data-rough"],
                    help="data = clean scans (default); data-rough = the same 50 "
                         "images as phone photos")
    args = ap.parse_args()

    global SPLIT, DATA
    SPLIT = args.split
    DATA = BENCH / SPLIT / "data.yaml" if SPLIT != "data" else BENCH / "data.yaml"

    check_split()
    wanted = set(args.only.split(",")) if args.only else None
    rows = []
    for name, rel in CANDIDATES.items():
        if wanted and name not in wanted:
            continue
        path = ROOT / rel
        if not path.exists():
            print(f"skip {name}: missing {rel}")
            continue
        print(f"--- {name} ({rel})")
        try:
            rows.append(score(name, path, args.skip_latency))
        except Exception as e:                      # one bad model must not kill the sweep
            print(f"  FAILED: {type(e).__name__}: {e}")
            rows.append({"model": name, "error": f"{type(e).__name__}: {e}"})

    # MERGE into whatever is already scored, never replace it. Running with
    # --only used to overwrite the whole file, so scoring three new models threw
    # away every other model's numbers -- including runs whose weights are no
    # longer on this machine and would have to be re-downloaded and re-scored.
    # A model scored again simply replaces its own row.
    out_path = BENCH / ("results.json" if SPLIT == "data" else f"results-{SPLIT}.json")
    previous = {}
    if out_path.exists():
        try:
            previous = {r["model"]: r for r in json.loads(out_path.read_text())
                        if isinstance(r, dict) and "model" in r}
        except Exception as e:
            print(f"  could not read existing results.json ({type(e).__name__}); "
                  f"keeping a copy at results.json.bak and starting fresh")
            shutil.copy2(out_path, out_path.with_suffix(".json.bak"))
    for r in rows:
        previous[r["model"]] = r

    merged = list(previous.values())
    ok = [r for r in merged if "error" not in r]
    ok.sort(key=lambda r: r["mAP50"], reverse=True)
    payload = json.dumps(ok + [r for r in merged if "error" in r], indent=2)

    # Write to a temp file and rename over the target. A crash midway through a
    # direct write leaves a truncated results.json and the scoreboard is gone.
    tmp = out_path.with_suffix(".json.tmp")
    tmp.write_text(payload)
    os.replace(tmp, out_path)

    hdr = "| model | imgsz | mAP50 | mAP50-95 | P | R | F1 | detect 2-thread |"
    lines = [hdr, "|---" * 8 + "|"]
    for r in ok:
        lat = r.get("detect_s_2threads")
        lines.append(
            f"| {r['model']} | {r['imgsz']} | {r['mAP50']} | {r['mAP50-95']} | "
            f"{r['precision']} | {r['recall']} | {r['F1']} | "
            + (f"{lat} s |" if lat else "— |"))
    table = "\n".join(lines)
    (BENCH / "RESULTS.md").write_text(
        "# Local bench — every model, one test split\n\n"
        f"50 images, {sum(EXPECTED_INSTANCES.values())} boxes, from acra-drei-v3 `test/`.\n"
        f"Scored on this laptop, CPU, {THREADS} threads.\n\n" + table + "\n")
    print("\n" + table)
    for r in rows:
        if "error" in r:
            print(f"!! {r['model']}: {r['error']}")


if __name__ == "__main__":
    main()
