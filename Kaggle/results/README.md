# Run results

One folder per run, matching the notebook version that produced it.

```
Kaggle/results/
  v1/    <- output of johnandreimartinez/acra-train-v1
  v2/    <- output of johnandreimartinez/acra-train-v2
```

Pull a finished run down with:

```
PYTHONUTF8=1 PYTHONIOENCODING=utf-8 \
  kaggle kernels output johnandreimartinez/acra-train-v1 -p Kaggle/results/v1
```

Two things about that command that have bitten this project before:

- **`PYTHONUTF8=1` is not optional on Windows.** The CLI writes the run log
  using the console codepage. One non-ASCII character in the log (a progress
  bar block, a warning arrow) raises `'charmap' codec can't encode...`, the CLI
  leaves a **0-byte `.log` file**, and exits non-zero — which makes a perfectly
  healthy run look like it died silently.
- **Harvest before you push the next version.** The Kaggle API only serves a
  kernel's *latest* run. That is why each run gets its own slug here, but pull
  the files down anyway — a local copy is the only one you fully control.

## What each file is

| file | what it tells you |
|---|---|
| `DIAGNOSTICS.md` | the readable summary — read this first |
| `summary.json` | the same numbers, machine-readable |
| `dataset_report.json` | what Cell 4 found before any GPU time was spent |
| `label_suspects.csv` | boxes the trained model disagrees with, worst first |
| `review.html` | those disagreements drawn on the images, side by side |
| `*.pt` | PyTorch weights — best.pt is what you'd retrain from |
| `*.onnx` | the export the website actually loads |
| `runs/**/results.csv` | per-epoch metrics, for plotting the training curve |
| `*.log` | the full console output of the run |
