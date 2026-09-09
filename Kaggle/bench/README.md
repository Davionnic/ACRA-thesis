# Local model bench

Scores every detector we still have weights for on **one** test split, on this
laptop, so the production choice rests on numbers that can be compared.

## Why this is not MODEL_COMPARISON.md

That document is built from each Kaggle run's own training log. Those runs used
different dataset versions — v1/v7/v8/v9 on the team export, v5/v6 on the first
re-annotation, v11+ on the second — so their scores were measured with different
rulers. The doc says so itself ("compare within a dataset family, not across").
This bench re-scores everything against the same 50 images.

## The split

`Kaggle/datasets/acra-drei-v3/acra-drei-v3.zip` → `test/`, extracted to `data/`.
50 images; 304 exclude-person, 153 roi-color, 93 roi-object, 230 roi-symbol,
205 roi-text. Those counts match the v11–v19 rows in MODEL_COMPARISON.md, which
is how we know it is the same held-out set the thesis reported on.

`check_split()` asserts those counts before any model loads. If someone swaps
the data, the run stops in a second instead of producing quietly wrong numbers.

## Run it

```bash
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py --only v17-shipped,v22-stage2
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py --skip-latency
```

Writes `results.json` and `RESULTS.md`, sorted by mAP50.

## What the numbers mean

- **mAP50** — how well boxes are found at a loose overlap. The headline score.
- **mAP50-95** — the same averaged over stricter overlaps. Rewards tight boxes.
- **precision** — of what it flagged, how much was real.
- **recall** — of what was really there, how much it found.
- **detect 2-thread** — median of 9 forward passes with ONNX Runtime capped at
  2 threads, which is what the free Hugging Face Space gets. ONNX models only;
  a `.pt` is left blank rather than filled with a torch number that would not
  be comparable.

Run-to-run noise on this dataset is about ±0.01 mAP50. Do not pick a model over
a gap smaller than that.

## Adding a model

One line in `CANDIDATES` in `compare_models.py`. Resolution is read from the
checkpoint itself (`train_args.imgsz`) or the ONNX input shape, so you do not
pass it by hand — guessing it wrong silently tanks the score.
