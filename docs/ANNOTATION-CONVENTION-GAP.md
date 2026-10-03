# The benchmark grades the old annotation convention

Measured 3 Oct 2026 on the label files themselves, not reasoned about.

## The setup nobody wrote down

Training and scoring use two different datasets:

| kernel | dataset |
|---|---|
| `acra-train-v76`, `v77` | `acra-mary-andrei-raw` (new annotation pass) |
| `score-v75`, `score-v76` | `acra-drei-v3` (old annotation pass) |

That is fine only if the two passes drew boxes the same way. They did not.

## The same 501 pages, annotated twice

All 501 pages in the bench set also exist in the training set, under the same
original filenames. So the same picture was annotated under both conventions,
which makes this a matched comparison: anything that differs is the rule, not
the image.

Median box area as a percentage of the image:

| class | new pass | old pass | area ratio | new boxes | old boxes | count ratio |
|---|---|---|---|---|---|---|
| exclude-person | 0.7176 | 0.8183 | 0.88 | 1106 | 1095 | 1.01 |
| roi-color | 0.6091 | 0.8986 | **0.68** | 1790 | 1723 | 1.04 |
| roi-object | 8.0717 | 9.2622 | 0.87 | 857 | 856 | 1.00 |
| roi-symbol | 0.3579 | 0.4027 | 0.89 | 2396 | 2337 | 1.03 |
| roi-text | 0.4326 | 0.6153 | **0.70** | 1803 | 1770 | 1.02 |

Two things to read off it.

**Every class got tighter.** Three sit together at 0.87 to 0.89, which is the
general "zoom in and trace the edge" tightening applied across the whole pass.

**`roi-color` and `roi-text` went much further**, to 0.68 and 0.70. Those are
exactly the two classes whose *rules* changed: colour narrowed to red, green and
near neighbours, and text narrowed to anything that is not black or white.

**The box counts barely moved**, 1.00 to 1.04 across the board. On these shared
pages the new pass did not annotate more or fewer things. The entire difference
is geometry.

This is not the 8% padding. The bench uses `clean/dreiv3`, not `dreiv3-pad`;
measured side by side, the padded copy is 1.14 to 1.15 times larger again.

## Why that shows up as a worse score

mAP is built on IoU, intersection over union: the overlap between the predicted
box and the answer-key box, divided by the area they cover together.

A model trained on tight boxes predicts tight boxes. Graded against a loose
answer key, the best case is a tight box sitting perfectly inside the loose one,
and then IoU is just the area ratio. `mAP50-95` averages ten IoU thresholds from
.50 to .95, so a class scores zero on every threshold above its ratio:

| class | best possible IoU | thresholds passed, of 10 |
|---|---|---|
| exclude-person | 0.88 | 8 |
| roi-color | 0.68 | 4 |
| roi-object | 0.87 | 8 |
| roi-symbol | 0.89 | 8 |
| roi-text | 0.70 | 5 |

A perfect `roi-color` detector, trained on the new labels, cannot score above
0.4 on `mAP50-95` against this bench. Not because it is wrong. Because the
answer key draws the box bigger.

`mAP50` uses the .50 threshold alone, so it survives. That matches what the
scoreboard actually shows: `mAP50` moving very little between runs while
`mAP50-95` stays stubborn.

## What this does NOT prove

The arithmetic above is a best case and assumes the tight box sits concentric
inside the loose one. Real boxes are offset too, which only makes it worse, but
by an amount nobody has measured.

It also does not prove the convention gap is the *whole* reason an older model
benches higher. It proves there is a large, systematic penalty pointing that
way, and that the penalty is biggest on the two classes whose rules changed
most.

## The decisive test, and it is cheap

Score a new-convention model against a **new-convention** held-out split
instead of `acra-drei-v3`. Same weights, same code, different answer key.

- If the score jumps, the convention gap is confirmed and every cross-era
  comparison in `EXPERIMENT_PLAN.md` is measuring annotation style as much as
  detection skill.
- If it does not move, the gap is real but not the cause, and the search goes
  back to the data or the budget.

Scoring runs on CPU, so this costs no GPU quota.

## The rule to keep

Never compare two models across an annotation change without first checking
that the answer key belongs to the same era as the training labels. Related:
`Kaggle/bench/WHY_THE_BOXES_ARE_WRONG.md`, which said the same thing in
September for a different pair of datasets, and `docs/MODEL-REGRESSION.md`.

---

## Worse than the convention gap: the bench is not held out

Measured 3 Oct 2026, same way, on filenames.

The 50-image bench split (`acra-bench-test`, the old `acra-drei-v3/test`) was
checked against the splits of `acra-mary-andrei-raw`, which every run from v65
onward trains on:

| where the 50 bench images live now | count |
|---|---|
| mary-andrei **train/** | **39** |
| mary-andrei valid/ | 4 |
| mary-andrei test/ | 7 |

**39 of the 50 benchmark images are in the training set.** The split was held
out when it was made, under the old dataset. The re-annotation pass put those
pages back into training without anyone re-cutting the bench.

So the headline scores have two faults pulling opposite ways:

- **Leakage inflates them.** The model has seen 78% of the bench during training.
- **The convention gap deflates them.** It is graded against boxes drawn to the
  old, looser rule.

Neither is small, and they do not cancel in any knowable proportion. A number
built from both is not a measurement of detection skill.

## The replacement bench

`acra-mary-andrei-raw/test` is 112 images, new convention, and verified clean:

    test images also in train:  0
    test images also in valid:  0
    valid images also in train: 0

Training uses `train/` and `val: valid/` only, so `test/` has never been seen.

`zeref824/score-newconv-v75-v76` scores v75 and v76 against it. CPU only, so it
costs no GPU quota. Its numbers are NOT comparable to any earlier score in
`EXPERIMENT_PLAN.md`: different images, different answer key. It is a fresh
baseline, not a continuation of the old one.

Re-run the overlap check any time:

    python Kaggle/bench/compare_label_eras.py

---

## The clean benchmark result (3 Oct 2026)

`score-newconv-v75-v76` scored both runs against `acra-mary-andrei-raw/test`:
112 images, new annotation convention, verified to share nothing with training.

Stage 2, clean split:

| | v75 old bench | v75 CLEAN | v76 old bench | v76 CLEAN |
|---|---|---|---|---|
| mAP50 | 0.9372 | **0.6685** | 0.9416 | **0.6695** |
| mAP50-95 | 0.8090 | **0.5244** | 0.8271 | **0.5328** |
| exclude-person | 0.9472 | 0.4953 | 0.9480 | 0.5063 |
| roi-color | 0.9164 | 0.6660 | 0.9103 | 0.6424 |
| roi-object | 0.9818 | 0.6910 | 0.9753 | 0.6962 |
| roi-symbol | 0.9795 | 0.8354 | 0.9869 | 0.8100 |
| roi-text | 0.8613 | 0.6546 | 0.8874 | 0.6925 |

**The old benchmark was inflating mAP50 by about 0.27.** That is the size of the
leak, measured rather than estimated. Every headline number from v65 onward
carried it.

Three things follow.

**The honest score is 0.67 mAP50 and 0.53 mAP50-95.** For scale, YOLOv8m scores
about 0.50 mAP50-95 on COCO as published by its own authors. A clean 0.53 on a
held-out split is a normally-performing detector, not a broken one. The 0.94
was never real.

**exclude-person was never the strong class.** It read 0.948 on the old bench,
the best any class had scored, and it is 0.50 on clean data: now the WORST of
the five. That class is the one most inflated by leakage, which fits, because
its labels are COCO-generated and the leaked images carried those same labels.

**v76's win over v75 disappears.** On the old bench v76 led by +0.0037. On the
clean bench the gap is +0.0010, which is nothing. The IMGSZ 1280 result from
Round 17 does not survive a held-out test, so Round 17's verdict is withdrawn
pending v77's noise floor.

### What this does NOT mean

The model did not get worse. Nothing about it changed. Only the ruler changed,
from one that had seen 78% of its own answers to one that had not.

Comparisons BETWEEN runs on the old bench are still internally consistent,
because every run carried the same leak. What is not usable is any old-bench
number quoted as this model's performance.

### Rule

From here, `acra-mary-andrei-raw/test` is the benchmark. Old-bench numbers stay
in this repo for history and must be labelled as such wherever they are quoted,
including in the thesis.
