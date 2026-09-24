# ACRA detector training: v1 to v69, start to finish

Written 24 Sep 2026. A reading of what actually happened across 69 runs, in
blocks of ten, so the arc is visible without reading 715 lines of
`EXPERIMENT_PLAN.md`.

**Where the numbers come from.** Everything from v33 onward is scored on the
same 50-image / 985-box bench split, so those are comparable. Runs before that
predate the bench and only have their own training-set numbers, which use a
different answer key and must NOT be compared with the rest. Where a score is
missing below, it is missing because it was never measured, not because it was
bad.

The main bench columns:

- **mAP50** — did it find the right things, boxes roughly right.
- **mAP50-95** — the same, but demanding tight boxes. Falls when boxes get loose.
- **exclude-person** — the person class, scored against hand-drawn boxes.
- **rough-photo** — the bench re-shot as a simulated phone photo.

---

## v1–v10 · Which annotations are worth training on

Early hunting, at 640 and 1024 pixels, across four different exports:
`acra-drei-v1`, `acra-team-clean`, `acra-team-coco`, `acra-person-only`.

No bench existed yet, so these have no comparable score. Their value was
procedural: they established the two-stage recipe still in use — stage 1 with
`freeze=10` (the first ten backbone layers locked so a fresh detection head
cannot wreck the pretrained features underneath), then stage 2 unfrozen.

**The one that still matters: v7.** Trained on `acra-team-clean` at 640. Its
export, `acra_medium_v7_best.onnx`, **is the model running on the live site
today.** Every run since has been a candidate to replace it, and none has been
deployed.

## v11–v20 · Resolution

The climb from 1024 to 1536 pixels, on `acra-drei-v2` then `acra-drei-v3`.

Resolution turned out to be the single biggest lever of this whole period, and
1536 stuck — it is still the training size at v69. A poster's text and small
symbols simply are not there at 640.

**v17** is the reference point of this era: 0.8205 mAP50 on the bench when the
bench was later built, and referred to throughout the plan as "v17-shipped".

A pattern appears here that held for a long time: at 1536, **stage 1 often beat
stage 2**. The trainer records a `winner:` line per run for exactly this reason
rather than assuming the later stage is better.

## v21–v30 · Bigger data, padding, and one expensive mistake

Larger exports (`acra-main-v11`, `acra-team-1536`), 640 fit-vs-stretch, and an
8% box-padding variant.

Bench where measured: v27-medium **0.8558**, v24-stage1 0.6437.

**The expensive mistake, found here: `MERGE_PERSON_GROUPS`.** It collapsed
touching person boxes into one panel, so 134 people in a group photo became a
single box. Graded against a key that wants 134 separate boxes, that correct
panel matched nothing: v29 scored **0.0099** and v31 **0.0226** on
`exclude-person`. Models trained without the merge scored 0.61–0.77 on the same
bench. Worth roughly **+0.7 AP** on that class and **+0.13 overall**.

It was switched off, and the panel is rebuilt at inference instead —
`segmentation.py` ORs every person box into one mask, so the protection comes
back for free without corrupting the score.

## v31–v40 · Screening cheap, and the text question

Deliberately at 640, because a 640 run is 1.5–2 h against 5–8 h at 1536. The
reasoning written down at the time: resolution moves the score but had not
moved the *ranking*, so screen cheap and pay for the winner.

Bench range 0.6226–0.8324. `BASE_MODEL` became a knob here (nano vs medium).

**`DROP_MONO_TEXT`** arrived with v33/v34: treat `roi-text` as *coloured* text
only, dropping black body copy. That forced the scorer to carry **two answer
keys** — the original, and one with grey text filtered out by the same ink rule
— because scoring a text-filtered model against the original key marks it wrong
for correctly ignoring black text. Both keys are still printed today.

## v41–v50 · Augmentation, asked properly and then closed

The big augmentation round. Presets `off`, `photometric`, `poster`,
`no-mosaic-no-flip`, `roboflow-live`, plus an offline augmenter written
in-house.

Best of this era: **v47-stage2, 0.8843 mAP50 / 0.7687 mAP50-95** at 1536. v48
0.8757. At 640, v41 0.8304, v44 0.8324.

**Mosaic turned out to be worth ~0.13 mAP50-95** (v41 vs v45) — with only 893
training images, the model overfits without it. That was a surprise, since
mosaic stitches four images into a collage and a poster is a layout, not a
collage.

**Then rough-photo scoring closed the whole question.** Re-shooting the bench as
a simulated phone photo showed v47 loses **2.6%** mAP50 to that damage and v41
loses **0.1%**. There was almost nothing left to win by augmenting harder.

## v51–v60 · The person class

The same scoring pass that closed augmentation exposed something four times
bigger, sitting in plain sight on the clean split:

| class | v47-stage2 AP50 |
|---|---|
| roi-object | 0.9774 |
| roi-symbol | 0.9622 |
| roi-color | 0.9131 |
| roi-text | 0.8732 |
| **exclude-person** | **0.6931** |

Every class a human drew clears 0.87. The one a **machine** drew sits at 0.69.

So the campaign turned to `COCO_CONF`, the confidence a stock COCO detector must
clear before a person box gets written into the training labels.

| run | change | clean mAP50 | rough mAP50-95 | exclude-person |
|---|---|---|---|---|
| v52 | COCO_CONF 0.15 | — | — | 0.662 |
| v53 | baseline, ceilings 35/95 | 0.8931 | **0.7375** | 0.717 |
| v56 | stage-1 ceiling 35→60 | 0.8944 | 0.7278 | 0.724 |
| v57 | COCO_CONF 0.35 | 0.9039 | 0.7301 | 0.776 |
| v58 | + mixup | 0.8970 | 0.7268 | 0.730 |
| v59 | yolov8l | 0.8876 | 0.7186 | 0.695 |
| v60 | COCO_CONF 0.45 | 0.9026 | 0.7268 | **0.812** |

**Three things closed permanently here.** A *lower* cutoff hurt (v52). **mixup**
was flat-to-worse — mosaic already does the regularising. **yolov8l** was worse
on every split at ~3× the GPU time; with 893 images the extra capacity memorises
instead of generalising.

**A longer stage 1 bought nothing** (v56). And the `exclude-person` number kept
climbing with a *stricter* cutoff, which looked like a clean finding at the time
and turns out to be the interesting part of the story — see the last block.

## v61–v69 · The cutoff sweep, and what it was really measuring

| run | COCO_CONF | clean mAP50 | clean mAP50-95 | rough mAP50-95 | exclude-person |
|---|---|---|---|---|---|
| v60 | 0.45 | 0.9026 | 0.7916 | 0.7268 | 0.8120 |
| v63 | 0.60 | 0.9141 | 0.7923 | 0.7235 | 0.8345 |
| v64 | 0.45 + perspective | 0.9006 | 0.7229 | 0.7005 | 0.7684 |
| v65 | 0.75 | 0.9293 | 0.8160 | 0.7585 | 0.8820 |
| **v66** | **0.90** | **0.9364** | **0.8233** | **0.7685** | **0.9403** |

**`perspective` is closed** (v64). It kept mAP50 but collapsed mAP50-95, meaning
boxes stayed in the right places and stopped fitting tightly. Obvious once seen:
a keystone warp turns a rectangular panel into a trapezoid, and the upright box
that must contain a trapezoid is looser than the one an annotator drew. It also
lost on rough photos, which is the one thing it was queued to win.

**v61 and v62 were killed by the GPU quota**, three times between them, and the
diagnosis took a while because a cancelled Kaggle kernel publishes *nothing* —
no weights, no log. It was confirmed directly when a push returned
`Maximum weekly GPU quota of 30.00 hours reached` while v62 was still running,
and v62 flipped to `CANCEL_ACKNOWLEDGED` minutes later. **Kaggle kills a running
session when the weekly hours run out.**

### The finding that reframes the whole sweep

v66 improved `roi-text` and the rough-photo split — classes `COCO_CONF` cannot
touch. That is not possible if the knob only affects person labels, so it got
checked instead of celebrated.

Counting what the relabel actually writes on the 50 bench images, against the
**304** hand-drawn person boxes in the key:

| COCO_CONF | boxes written | vs hand key |
|---|---|---|
| 0.45 | 118 | 39% |
| 0.60 | 86 | 28% |
| 0.75 | 39 | 13% |
| 0.90 | **1** | **0%** |

**At 0.90 the relabel writes one box across fifty images.** v66 is
`RELABEL_PERSON` switched off in all but name — and it is the best-scoring run
on the bench.

Drawing the stock-COCO boxes on the images that have them settled why: of 50
bench images, only **10** carry hand-drawn person boxes, while **21** carry COCO
detections with no hand box — and every one of those sits on a **cartoon
character** in a comic or illustrated flashcard, not a photographed person.
`kaggle_train.py` had warned about exactly this since v52; it turned out to
describe most of the extra boxes rather than an edge case.

### What actually settles which model to use

A person-coverage measure was built that does not score against the hand key's
box *splitting*, but asks the question the re-encoder cares about: what share of
a person's **pixels** end up inside some predicted person box?

| run | COCO_CONF | bench exclude-person | real person pixels covered | false area |
|---|---|---|---|---|
| v60 | 0.45 | 0.8120 | 99.22% | 0.343% |
| v63 | 0.60 | 0.8345 | **99.64%** | 0.301% |
| v65 | 0.75 | 0.8820 | 99.55% | 0.256% |
| v66 | 0.90 | 0.9403 | 99.45% | **0.121%** |

**The bench score moves 16% relative. Real person protection does not move at
all** — everything sits between 99.2% and 99.6%.

So `COCO_CONF` is a **labelling-convention knob**, not a person-protection knob,
and the bench reports it as though it were the latter. Raising it does remove
genuinely wrong labels (the cartoons), which is real; the score movement that
follows is mostly about how boxes are split, which is not a user-visible win.

---

## Where it stands

**v66 is the leading candidate**, on the ROI classes the system exists for —
best clean mAP50 (0.9364), best rough-photo (0.7685), fewest stray boxes — and
**not** on person grounds, where every recent model is equivalent.

**Nothing has been deployed.** The live model is still `acra_medium_v7_best.onnx`
from v7.

**Still open:**

1. **The noise floor.** Every comparison above is one seed against one seed —
   no run before v67 passed a seed at all, so all used Ultralytics' default 0.
   v67 repeats v63 with a different seed and v69 repeats v66. If the gap between
   a run and its own repeat is as large as the gaps in the tables above, the
   ranking is not a ranking. **This is the single most important pending
   number.**
2. **v68** asks whether baked phone-photo copies recover the rough-photo score.
3. **The live model misses people.** A separate study found it gives no box at
   all to **250 of 304** people on the bench. That is inference at 640 px, not a
   labelling problem, and it is untouched by any of the above.
4. **The coverage measure cannot see people the annotators missed** — its truth
   is now the hand key alone, because the COCO half was cartoons. Finding those
   needs a truth source that separates photographs from drawings. Not built.
