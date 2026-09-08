# Why v23 is worse than v17

Written 2026-09-08 from the two runs' own diagnostics, not from memory.

## Production is already on the good model

The live health endpoint reports `model_path: /app/code/acra_medium_v7_best.onnx`,
which reads like v7 is deployed. It is not. `Dockerfile` line 31-32 downloads
**`acra_v17_1536.onnx`** and writes it to that path -- the filename is just a
destination left over from an earlier run.

    ARG MODEL_FILE=acra_v17_1536.onnx
    RUN wget -q ".../${MODEL_FILE}" -O code/acra_medium_v7_best.onnx

So no swap was needed. **Do not "fix" this by renaming without also changing
what `main.py` opens**, or the service will boot with no model.

## The scoreboard

Same 50-image bench split, same machine, same 2 threads -- so this is
apples to apples, unlike the two runs' own test splits which differ:

| model | mAP50 | mAP50-95 | F1 |
|---|---|---|---|
| v17-shipped | **0.8205** | 0.6584 | 0.8001 |
| v23-stage1 | 0.6255 | 0.4595 | 0.6048 |

Every single class got worse, on each run's own test split:

| class | v17 | v23 | change |
|---|---|---|---|
| exclude-person | 0.775 | 0.529 | **-0.246** |
| roi-text | 0.811 | 0.591 | **-0.220** |
| roi-color | 0.759 | 0.624 | -0.135 |
| roi-object | 0.902 | 0.817 | -0.085 |
| roi-symbol | 0.841 | 0.762 | -0.079 |

A uniform drop across all five classes points at the data or the training
budget, not at one class's labels.

## Cause 1: the merged dataset is far noisier

Each run's own diagnostics counted label disagreements -- boxes the model and
the annotation disagree about after training:

| run | dataset | images checked | disagreements | per image |
|---|---|---|---|---|
| v17 | acra-drei-v3 | 401 | 133 | **0.33** |
| v23 | acra-main-v11 (andrei+mary) | 447 | 940 | **2.10** |

**About 6x more label noise per image.** Merging Andrei's and Mary's annotations
added images, but it also added two people's different ideas of where a box
belongs and what counts as text. A detector trained on contradictory labels
learns the contradiction.

That matches the per-class table: `roi-text` and `exclude-person` fell hardest,
and those are exactly the two classes where "what counts" is most a judgement
call.

## Cause 2: v23 got barely half the training

Identical `IMGSZ 1536` and `BATCH 4` in both runs. What changed is that the
merged dataset is roughly 3x the images, so each epoch costs far more:

| | v17 | v23 |
|---|---|---|
| minutes/epoch | 2.5 | **4.4** |
| stage1 epochs run | 67 (best at 63) | 34 (best at **33 of 34**) |
| stage2 epochs run | 50 (best at 34) | 40 (best at 38) |
| total epochs | **117** | 74 |

v23's stage1 peaked on its *final* epoch -- it was still improving when the
schedule ran out. v17's peaked at 63 of 67, with room to settle.

Worse, the scheduler only ever allocated 74 of the ~116 epochs that fitted in
the 9-hour budget, because stage1 took a flat 30% and stage2 hit its ceiling.
**v24 already fixes this half** (stage1 share 0.30 -> 0.55, giving it 60 epochs).

## What to do next, in order

1. **Keep v17 in production.** Nothing else is close. Re-bench before any swap.
2. **Wait for v24.** It tests the training-budget half of the diagnosis on the
   cleaned dataset. If it lands near 0.70 the budget mattered; if it stays near
   0.63, the labels are the whole story.
3. **Train the current config on `acra-drei-v3` alone.** This is the decisive
   experiment: same code, same budget, Andrei-only labels. If it scores ~0.82,
   the merge is confirmed as the regression and the fix is to reconcile the two
   annotators' rules before merging again -- not more epochs.
4. **Work `label_suspects.csv`** (940 rows, 885 flagged "wrong/stray"). The
   diagnostics call labels the biggest lever left, and the numbers above agree.

## The lesson worth keeping

More data only helps when the labels agree. v11 has 3x the images of
acra-drei-v3 and scores 0.19 mAP50 lower. Adding a second annotator without
first agreeing a written rule for each class cost more than the extra images
gained.
