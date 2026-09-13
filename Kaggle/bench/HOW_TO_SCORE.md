# How to score a model yourself

Everything here runs on your own PC. Read the warning first - it is the reason
this file exists rather than just a command in a chat message.

---

## Before you start: this pegs your CPU

Scoring runs the detector over 50 images at 1536x1536 with no GPU. That is the
single heaviest thing this project asks of your machine, and the Ryzen 5 5500 is
the bottleneck in your build. One model takes roughly 3-6 minutes and uses every
thread while it does.

Two rules that came out of the day the PC became unusable:

1. **Never run two of these at once.** The script is deliberately sequential.
   Opening a second terminal and starting another one is what caused the lag.
2. **Kaggle is free and does not touch your PC.** If you are working while this
   runs, use the Kaggle route at the bottom instead.

---

## The short version

```bash
cd "C:/Users/johna/OneDrive/Documents/Portfolio/ACRA"
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py --skip-latency
```

That scores **every** model in the list and prints a markdown table. It takes a
long time. You almost always want `--only`:

```bash
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py \
    --only v38-stage2,v34-stage2 --skip-latency
```

### What the flags mean

| Flag | What it does | When to use it |
|---|---|---|
| `--only a,b,c` | Score just these models | Almost always - comparing two runs |
| `--skip-latency` | Skip the speed measurement | When you only care about accuracy. Much faster. |
| *(no flags)* | Everything, with speed | Rebuilding the full scoreboard from scratch |

The names (`v38-stage2`) come from the `CANDIDATES` dictionary near the top of
`compare_models.py`. Open that file to see what is available.

---

## Step by step

### 1. Get the weights onto your PC

A finished Kaggle run leaves its weights on Kaggle. They are not on your machine
until you pull them:

```bash
Kaggle/bench/.venv/Scripts/python.exe Kaggle/watch_runs.py v38
```

`watch_runs.py` polls the run, and the moment it stops it downloads every
`best.pt` into `Kaggle/models/v38/`. It treats **ERROR as a result**, not a
failure, which matters: v27 was marked FAILED by Kaggle and turned out to hold
the best detector in the project. The status badge describes the notebook, not
the training.

You should end up with files like:

```
Kaggle/models/v38/stage1_best.pt
Kaggle/models/v38/stage2_best.pt
```

Each is about 52 MB. If a stage is missing, that stage never finished - v37 only
has `stage1_best.pt` because it died before stage 2.

### 2. Register the model in the script

Open `Kaggle/bench/compare_models.py` and find the `CANDIDATES` dictionary. Add
a line:

```python
"v38-stage2":  "Kaggle/models/v38/stage2_best.pt",
```

The key on the left is the name you will pass to `--only`. The path on the right
is relative to the repo root.

**Add both stages.** Stage 1 has beaten stage 2 in every run since v14 - v23
scored 0.6959 at stage 1 against 0.6798 at stage 2. Grabbing "the final weights"
out of habit scores the worse half of the run.

### 3. Run it

```bash
cd "C:/Users/johna/OneDrive/Documents/Portfolio/ACRA"
Kaggle/bench/.venv/Scripts/python.exe Kaggle/bench/compare_models.py \
    --only v38-stage1,v38-stage2 --skip-latency
```

Go and do something else. Do not start a second one.

### 4. Read the table

```
| model      | imgsz | mAP50  | mAP50-95 | P     | R     | F1    |
| v38-stage2 | 1536  | 0.7841 | 0.5120   | 0.812 | 0.744 | 0.776 |
```

**mAP50** is the number to compare. It is the average of the five per-class
scores, so one broken class drags the whole thing down in proportion - that is
how `exclude-person` at 0.0099 hid a labelling bug behind a mediocre-looking
average for weeks.

Results also land in `Kaggle/bench/results.json`.

---

## Things that will bite you

**The script scores every model at the size it was trained at**, read out of the
checkpoint itself (`model_imgsz()`). Do not override it. v29 and v30 trained at
640, were scored at 1536 by a hardcoded constant, came out at 0.5688 and 0.5458
against v17's 0.8205, and looked like a failed experiment. The mismatch was
doing all the damage. A model scored above its training size sees every object
as smaller than the shapes it learned.

**An ONNX file ignores `imgsz` completely.** Its input size is baked in at export
time. If you score the same `.onnx` at 640, 1024 and 1536 and get three identical
numbers, that is not a finding - that is the format telling you the flag did
nothing.

**The split has a guard.** `EXPECTED_INSTANCES` at the top of the script records
how many boxes of each class the 50 images should contain:

```python
EXPECTED_INSTANCES = {0: 304, 1: 153, 2: 93, 3: 230, 4: 205}
```

If a label file changes, the script stops before spending minutes scoring
against the wrong answer key. If that guard ever fires, do not edit the numbers
to make it pass - find out what changed the labels. A training script that
rewrites its own test labels is exactly how `exclude-person` collapsed.

**Two stages, and stage 2 is not automatically better.** See step 2.

---

## The Kaggle version - zero load on your PC

Kaggle gives you **5 sessions at once**, and a **CPU session costs no GPU
quota**. Scoring is minutes of work, so it belongs there.

```bash
python Kaggle/score_notebook.py v37 v38
cd Kaggle/notebooks/score-v37-v38
kaggle kernels push -p .
```

Then wait, and pull the results:

```bash
kaggle kernels status zeref824/score-v37-v38
kaggle kernels output zeref824/score-v37-v38 -p ./out
```

`scores.json` in that folder holds the table.

**How it gets the weights without downloading anything:** the generated
`kernel-metadata.json` lists `kernel_sources`, which mounts another notebook's
output read-only at `/kaggle/input/<slug>/`. The scoring notebook reads `best.pt`
straight out of the training run. Nothing passes through your machine.

**The trap that cost an afternoon:** anything written to `/kaggle/working`
becomes the notebook's output, and the output file listing caps at about 500
entries. The first version of this notebook copied the whole test split there,
which pushed `scores.json` off the end of the listing and made it unreachable
through the API - the results had to be read out of the raw run log. Scratch
files now go to `/kaggle/temp`, which is not collected.
