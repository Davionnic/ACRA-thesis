"""Wait for the Kaggle runs to finish, fetch their weights, score them, write a report.

Run it and walk away:

    Kaggle/bench/.venv/Scripts/python.exe Kaggle/watch_runs.py v29 v30

It polls every 5 minutes, and for each run that stops -- COMPLETE **or ERROR** --
downloads the weights, scores them on the SAME 50-image unpadded test split every
other ACRA model was scored on, and appends to Kaggle/bench/WATCH_REPORT.md.

WHY IT TREATS "ERROR" AS A RESULT: acra-train-v27 was marked FAILED and still
held the best detector we have. Training finished and exported cleanly; the
notebook file afterwards grew past what Kaggle will save, so the .ipynb came back
truncated, `ACRA_complete_outputs.zip` downloaded as 0 bytes, and the whole run
looked dead. The weights were fine the entire time and came out of the
kernel-output API, which does not care about the notebook. Never trust the status
badge over the file listing.

WHY IT DOES NOT USE THE kaggle PACKAGE: this box authenticates with
~/.kaggle/access_token (a bearer token), not the older kaggle.json, and the CLI's
dataset commands mangle Windows paths. One HTTP call with the token is fewer
moving parts than either.

WHY BOTH STAGES GET SCORED: kaggle_train.py runs a frozen-backbone stage 1 then a
full fine-tune stage 2, and stage 1 has won outright since v14 -- v23 scored
0.6959 at stage 1 against 0.6798 at stage 2. Grabbing "the final weights" out of
habit would score the worse half of the run.
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOKEN = (Path.home() / ".kaggle" / "access_token").read_text(encoding="utf-8").strip()
# Which account the run lives under. Override without editing this file:
#     KAGGLE_OWNER=zeref824 python Kaggle/watch_runs.py v33
# The two accounts each get their own 30 h weekly GPU quota, so runs move
# between them when one is spent -- and a watcher polling the wrong account
# just reports the run missing, which reads exactly like a failed push.
OWNER = os.environ.get("KAGGLE_OWNER", "johnandreimartinez")
API = "https://www.kaggle.com/api/v1"

DATA = ROOT / "Kaggle" / "bench" / "data.yaml"      # the UNPADDED 50-image split
REPORT = ROOT / "Kaggle" / "bench" / "WATCH_REPORT.md"
IMGSZ = None      # read from each checkpoint -- see imgsz_of(). Hardcoding this
                  # is what made the v29/v30 report misleading: both trained at
                  # 640 and were scored at 1536, which shrinks every object
                  # relative to the anchors the model learned. They came out at
                  # 0.5688 and 0.5458 against v17's 0.8205 and looked like a
                  # failed experiment when the mismatch was doing the damage.
POLL_S = 300
MAX_HOURS = 13                                       # Kaggle kills a session at 12h
CLASSES = ["exclude-person", "roi-color", "roi-object", "roi-symbol", "roi-text"]

# What v29 and v30 are being compared against, measured earlier the same way.
BASELINE = {"v17 (drei, unpadded)": 0.8205, "v24 (main-v11, unpadded)": 0.6437}


def get(url: str) -> dict:
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {TOKEN}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8"))


def status(slug: str) -> str:
    try:
        d = get(f"{API}/kernels/status?user_name={OWNER}&kernel_slug={slug}")
        return str(d.get("status", "UNKNOWN")).upper()
    except Exception as e:                            # a blip must not kill an 8h wait
        return f"POLL_FAILED:{type(e).__name__}"


def fetch_weights(slug: str, dest: Path) -> dict[str, Path]:
    """Download every best.pt the run produced. Keyed by the stage it came from."""
    dest.mkdir(parents=True, exist_ok=True)
    out: dict[str, Path] = {}
    d = get(f"{API}/kernels/output?user_name={OWNER}&kernel_slug={slug}")
    for f in d.get("files") or []:
        name = f.get("fileName", "")
        if not name.endswith("best.pt"):
            continue
        # "runs/stage1/weights/best.pt" -> "stage1"
        parts = name.split("/")
        stage = parts[1] if len(parts) > 2 else "weights"
        # Cell 5 trains two throwaway epochs to time the GPU before committing to
        # a schedule. Those weights exist in the output and are meaningless --
        # scoring them costs minutes of CPU and puts a junk row in the report.
        if stage == "probe":
            continue
        local = dest / f"{stage}_best.pt"
        try:
            urllib.request.urlretrieve(f["url"], local)
            out[stage] = local
            log(f"    fetched {name} -> {local.name} ({local.stat().st_size/1e6:.0f} MB)")
        except Exception as e:
            log(f"    FAILED to fetch {name}: {type(e).__name__} {e}")
    if not out:
        log(f"    no best.pt in the output listing for {slug}")
    return out


def imgsz_of(weights: Path, default: int = 1536) -> int:
    """The size this checkpoint was TRAINED at.

    Ultralytics stores the training arguments inside the .pt, so the model can
    say what it wants rather than the caller guessing. A detector scored well
    above its training size loses badly for a reason that has nothing to do
    with the data, so this must never be assumed.
    """
    try:
        import torch
        ck = torch.load(weights, map_location="cpu", weights_only=False)
        v = (ck.get("train_args") or {}).get("imgsz")
        if isinstance(v, (list, tuple)):
            v = v[0]
        return int(v) if v else default
    except Exception as e:
        log(f"    could not read imgsz from {weights.name} ({type(e).__name__}); using {default}")
        return default


def score(weights: Path) -> dict | None:
    from ultralytics import YOLO
    imgsz = imgsz_of(weights)
    try:
        r = YOLO(str(weights), task="detect").val(
            data=str(DATA), imgsz=imgsz, split="test",
            verbose=False, plots=False, device="cpu",
        )
        return {
            "mAP50": float(r.box.map50),
            "mAP50_95": float(r.box.map),
            "per_class_ap50": {c: round(float(r.box.ap50[i]), 4) for i, c in enumerate(CLASSES)},
            "imgsz": imgsz,
        }
    except Exception as e:
        log(f"    scoring failed: {type(e).__name__} {e}")
        return None


def log(msg: str) -> None:
    line = f"[{datetime.now():%H:%M:%S}] {msg}"
    print(line, flush=True)
    with REPORT.open("a", encoding="utf-8") as fh:
        fh.write(line + "\n")


def main() -> None:
    slugs = [f"acra-train-{v}" for v in (sys.argv[1:] or ["v29", "v30"])]
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    with REPORT.open("a", encoding="utf-8") as fh:
        fh.write(f"\n\n# Watch started {datetime.now():%Y-%m-%d %H:%M}\n\n")
        fh.write(f"Scored on {DATA} (unpadded test split), CPU. Each model is "
                 "scored at the size it was TRAINED at, read from its own checkpoint.\n")
        fh.write("Baselines measured the same way: "
                 + ", ".join(f"{k} {v}" for k, v in BASELINE.items()) + "\n\n")

    pending = dict.fromkeys(slugs, "")
    results: dict[str, dict] = {}
    deadline = time.time() + MAX_HOURS * 3600

    while pending and time.time() < deadline:
        for slug in list(pending):
            st = status(slug)
            if st != pending[slug]:
                log(f"{slug}: {st}")
                pending[slug] = st
            if "RUNNING" in st or "QUEUED" in st or "POLL_FAILED" in st:
                continue

            # Stopped. ERROR still gets its weights pulled -- see the v27 note above.
            log(f"{slug} stopped ({st}); fetching weights")
            got = fetch_weights(slug, ROOT / "Kaggle" / "models" / slug.split("-")[-1])
            for stage, path in sorted(got.items()):
                log(f"  scoring {slug} {stage}")
                s = score(path)
                if s:
                    results[f"{slug}:{stage}"] = s
                    log(f"    mAP50={s['mAP50']:.4f}  mAP50-95={s['mAP50_95']:.4f}"
                        f"  (scored at imgsz={s['imgsz']})")
            del pending[slug]

        if pending:
            time.sleep(POLL_S)

    if pending:
        log(f"gave up waiting on: {', '.join(pending)}")

    with REPORT.open("a", encoding="utf-8") as fh:
        fh.write("\n## Scoreboard\n\n| model | mAP50 | mAP50-95 |\n|---|---|---|\n")
        for k, v in BASELINE.items():
            fh.write(f"| {k} | {v} | - |\n")
        for k, s in sorted(results.items(), key=lambda kv: -kv[1]["mAP50"]):
            fh.write(f"| {k} | {s['mAP50']:.4f} | {s['mAP50_95']:.4f} |\n")
        fh.write("\n## AP50 per class\n\n| model | " + " | ".join(CLASSES) + " |\n")
        fh.write("|---" * (len(CLASSES) + 1) + "|\n")
        for k, s in results.items():
            fh.write(f"| {k} | " + " | ".join(f"{s['per_class_ap50'][c]:.4f}" for c in CLASSES) + " |\n")
        fh.write("\nHigher than v17's 0.8205 means the padded, single-style dataset won.\n"
                 "v29 beating v30 means dropping the 615 disputed images helped.\n")
    log(f"done -- report at {REPORT}")


if __name__ == "__main__":
    main()
