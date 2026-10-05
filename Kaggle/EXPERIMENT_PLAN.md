# Dataset experiment plan

What to export from Roboflow, and the runs to put through it.

---

## First: export RAW. Let the trainer augment.

**Export every dataset with augmentation OFF and 0 output images per training
example.** Three reasons, in order of how much they matter.

**Baked augmentation is frozen.** Roboflow's "3 versions of each image" makes
three fixed variants and the model sees those same three every epoch. YOLO
re-rolls its augmentation each epoch, so 1116 images give the model more variety
than 3900 frozen ones. A photocopy of a photocopy versus a new photo each time.

**Baked settings cannot be varied.** Testing `rotate=0` against `rotate=15`
currently needs two exports, two uploads, two Kaggle datasets. With
augmentation done at train time it is one line, so a ten-run matrix is possible.

**It costs 3x download, disk and epoch time** for that smaller amount of variety.

### Export settings to use

| setting | value | why |
|---|---|---|
| Preprocessing → Auto-Orient | **on** | strips EXIF rotation; harmless and prevents sideways images |
| Preprocessing → Resize | **Fit within 1536x1536** | matches how the backend letterboxes at `segmentation.py:105`. Never Stretch - measured to cost 0.08 mAP when it disagrees with inference |
| Preprocessing → anything else | **off** | |
| Augmentation | **all off** | the trainer does this now, per epoch |
| Outputs per training example | **1** | |
| Format | **YOLOv8** | |

One more thing worth knowing: **the augmentation was never the difference
between your datasets.** Read from the Roboflow API, v6 and v10/v11 have
byte-identical augmentation settings. Only geometry ever changed.

---

## What was already being applied, and why some of it is wrong

`AUG = dict()` in `kaggle_train.py` did **not** mean no augmentation. It meant
Ultralytics defaults, which are `mosaic=1.0, fliplr=0.5, scale=0.5,
translate=0.1, erasing=0.4`. So the data was augmented twice - Roboflow's baked
3x and Ultralytics on top - by two systems neither of which knew about the other.

Two defaults look actively wrong for posters:

**`mosaic=1.0`** stitches four images into one collage. A poster is a *layout* -
panels in a grid. A collage of four poster quarters teaches the model that
unrelated panels sit beside each other, and clips boxes at the seams. This is my
main suspect for "a random box just there".

**`fliplr=0.5`** mirrors half the images. Mirrored text does not occur at
inference, and `roi-text` is the most common class in the set.

### Presets now available

Set `AUG_PRESET` in `kaggle_train.py`:

| preset | what it does |
|---|---|
| `default` | Ultralytics defaults - what every run up to v40 used |
| `off` | nothing at all; the control that prices augmentation |
| `photometric` | colour and exposure only, geometry untouched |
| `poster` | colour freely, move gently, never mirror, never collage |
| `no-mosaic-no-flip` | defaults minus the two poster-hostile ones |
| `roboflow-live` | reproduces Roboflow's baked geometry live, for a raw export |

---

## The datasets to export

Six exports, each raw per the table above.

All created over the API on 13 Sep 2026, every one with `"augmentation": {}`
and Fit within 1536 unless noted. Verified `AUG=none` and no 3x multiplier.

| name | project / version | images | why |
|---|---|---|---|
| `mary-andrei-raw` | `acra-thesis-detection-main` / **12** | 1116 | the biggest annotated set |
| `mary-andrei-stretch` | `acra-thesis-detection-main` / **13** | 1116 | Stretch 1536 - the geometry control |
| `andrei-raw` | `acra-thesis-detection-andrei-v2` / **5** | 501 | one annotator; does consistency beat volume |
| `final-v1-raw` | `acra-thesis-detection-final-v1` / **1** | 1500 | never trained on, not once |
| `mary-andrei-raw-pad` | built locally from v12 | 1116 | 8% box padding; unsettled (+0.015 on drei, -0.016 on mary+andrei) |

**`team-raw` is not possible and was dropped.** A new version is generated from
the project's CURRENT image pool, and `acra-thesis-detection-main` now holds
1116 images, not the 1300 that v10 was built from. A "team-raw" export would be
byte-identical to `mary-andrei-raw`. The real annotation-source axis is the
separate PROJECTS, not old versions of one project.

---

## The runs

**Screen at 640, confirm at 1536.** A 640 medium run is about 1.5-2 h; 1536 is
5-8 h. Ten screening runs cost roughly one account's weekly quota; ten at 1536
would cost four weeks. Resolution changes the score but has not changed the
*ranking* in anything measured so far, so screen cheap and pay for the winner.

Everything below is medium, batch 16, freeze=10 for 25 then freeze=0 for 30,
changing exactly one thing from the baseline.

### Round 1 - which annotation source (5 runs, ~9 h)

| run | dataset | preset | tests |
|---|---|---|---|
| A1 | `mary-andrei-raw` | `default` | baseline |
| A3 | `andrei-raw` | `default` | does one careful annotator beat more images |
| A4 | `final-v1-raw` | `default` | the never-used 1500 |
| A5 | `mary-andrei-raw-pad` | `default` | settles padding |

### Round 2 - augmentation, on round 1's winner (5 runs, ~9 h)

| run | preset | tests |
|---|---|---|
| B1 | `off` | how much is augmentation worth at all |
| B2 | `photometric` | colour only |
| B3 | `poster` | the one I would bet on |
| B4 | `no-mosaic-no-flip` | attributes the gain to those two specifically |
| B5 | `roboflow-live` | does Roboflow's recipe help when applied live |

If B4 beats A1 by a clear margin, mosaic and flip were hurting and that answers
the "random boxes" complaint directly.

### Round 3 - geometry and resolution (3 runs, ~14 h)

| run | change | tests |
|---|---|---|
| C1 | `mary-andrei-stretch` | Stretch vs Fit, trained not just evaluated |
| C2 | winner at **1536** | confirms the 640 screening carried over |
| C3 | winner at 1536, nano | is nano viable at high resolution |

**Total: 13 runs, roughly 32 h of GPU.** Two accounts at 30 h/week each, two
runs in parallel - about a week.

---

## How the winner gets judged

Not by mAP alone. The bench split IS `acra-drei-v3/test`, and the current models
train on that same annotation convention, so mAP scores agreement with today's
labelling rather than quality. See `bench/WHY_THE_BOXES_ARE_WRONG.md`.

Report three numbers per run:

1. **mAP50** on the bench, for continuity with everything already measured.
2. **The error mix** - random / off-position / wrong-class percentages from the
   same script that produced v34's 11.5 / 10.4 / 3.8. This is what John actually
   sees on a poster.
3. **Predicted-vs-true class counts.** `code/best.pt` scores badly partly because
   it predicts 1114 `roi-text` where 205 exist. A model can have decent mAP and
   still be wildly miscalibrated.

---

## Round 4 - augmentation I wrote myself (15 Sep 2026)

### The multiplier question, answered

**The multiplier I can *assure* works is the one already running: live, and it
equals the epoch count.** `AUG_PRESET` re-rolls every epoch, so 110 epochs is
110 fresh variants per image. Any baked number is smaller than that by
construction. Roboflow's 3x was never "3x more data" -- it was "the same three
photocopies, 110 times".

So a baked multiplier only earns its place if it adds something live
augmentation **cannot produce**. `Kaggle/augment_offline.py` is exactly that
list, and it comes from one fact: the user is holding a phone up to a printed
poster.

| effect | why Ultralytics cannot do it |
|---|---|
| perspective warp | has `perspective`, but tiny and not paired with the rest |
| lamp glare on paper | no such transform |
| uneven exposure across the sheet | `hsv_v` is global, not a gradient |
| JPEG recompression | none; this one re-encodes for real |
| resample softness | none |

### What makes the multiplier trustworthy

A baked copy that moves the pixels but not the boxes silently poisons the set.
The image and all four corners of every box go through **one** homography, so
they cannot drift apart; a box warped mostly off-canvas is dropped rather than
kept as a sliver; photometric effects touch no coordinate at all; `valid/` and
`test/` are copied untouched.

Proven, not asserted: `Kaggle/test_augment_offline.py` paints a red square at a
known place, warps it 25 different ways, finds where the red pixels *actually*
landed, and requires the warped label to sit on them at IoU > 0.85. 34 tests
pass. On the real data, 315 boxes over 24 images, **0 dropped**.

### The runs

Control is **v41** (mary+andrei raw, 640, batch 16, `default`, 50/110 epochs) --
already measured at 0.8304 / 0.7203.

| run | offline mult | epochs | GPU | isolates |
|---|---|---|---|---|
| **v50** | 2 (3x data) | 17 / 37 | same as v41 | augmentation alone - identical images seen |
| **v51** | 2 (3x data) | 50 / 110 | ~3x v41 | whether the extra GPU buys anything |

v50 is the honest one. Cutting the epochs to a third keeps *samples seen* equal
to v41's, so the only thing that changed is what those samples look like. v51
deliberately confounds augmentation with training length, because that is the
setting a person would actually reach for, and it prices it.

### The trap this round had to solve first

**The bench cannot see the point of this.** `bench/data` is clean scans. A model
that got better at glare and perspective can score *no better* there while being
much better in the app -- and would be thrown out as a failed experiment.

So `bench/data-rough` now exists: the same 50 images, same 985 boxes, same
filenames, degraded by the same augmenter. Score both.

```
python Kaggle/bench/make_rough_split.py                        # rebuild it
python Kaggle/bench/compare_models.py --split data-rough       # score it
```

**Score the EXISTING models on the rough split before judging v50 or v51.** If
v47 barely drops, real conditions were never the problem and this whole round is
a dead end -- which is worth knowing for the cost of one scoring pass rather
than 7 GPU hours.

---

## Round 5 - stop chasing augmentation, go after exclude-person (15 Sep 2026)

The rough-photo scoring settled the augmentation question before v50/v51 even
finished: v47 loses **2.6%** mAP50 to phone-photo damage and v41 loses **0.1%**.
There is almost nothing there to win.

The same scoring pass turned up something four times bigger, on the CLEAN split
where it had been sitting in plain sight all along:

| class | v47-stage2, clean bench AP50 |
|---|---|
| roi-object | 0.9774 |
| roi-symbol | 0.9622 |
| roi-color | 0.9131 |
| roi-text | 0.8732 |
| **exclude-person** | **0.6931** |

Every class a human drew clears 0.87. The one a machine drew sits at 0.69.

| run | change from v47 | tests |
|---|---|---|
| **v52** | `COCO_CONF` 0.25 -> 0.15 | are people simply being MISSED by the relabel |
| **v53** | epoch ceilings 25/55 -> 35/95 | was v47 still climbing when it ran out |

**v52** is the one with a theory behind it. `COCO_CONF` is the confidence floor
the stock COCO detector must clear before a person box is written. Set too high,
it finds only the obvious people and quietly drops the rest -- and a person with
no label does not read as "ignore this", it reads as "this is background". The
known risk is written in the script already: go too low and it starts boxing
illustrated figures, which on these posters are everywhere. So this is a
direction test, not a final value. Only exclude-person should move; if the ROI
classes move too, the new boxes are landing on drawings.

**v53** costs almost nothing to be wrong about, because `patience=20` stops a
stage that stalls. If v47 was cut off mid-climb this beats it; if it was not,
the run ends early and the GPU goes back.

Both hold every other knob at v47's values -- raw mary+andrei, 1536, batch 4,
`default` preset, no offline augmentation, `MERGE_PERSON_GROUPS` off.

## Round 6 - v56/v57 scored (17 Sep 2026)

Bench, 50 images / 985 boxes, stage2, CPU kernel `johnandreimartinez/score-v56-v57`:

| run | change from v53 | clean mAP50 | clean mAP50-95 | rough mAP50-95 | exclude-person AP50 |
|---|---|---|---|---|---|
| v53 | - | 0.8931 | 0.7925 | **0.7375** | 0.717 |
| v56 | stage 1 ceiling 35 -> 60 | 0.8944 | 0.7916 | 0.7278 | 0.724 |
| **v57** | `COCO_CONF` 0.25 -> 0.35 | **0.9039** | **0.7995** | 0.7301 | **0.776** |

v56: longer stage 1 bought nothing. v57: a STRICTER person relabel helps
exclude-person by +0.06, the mirror of v52 (0.15) which hurt it. Fewer, surer
person boxes beat more, noisier ones. Rough-photo dips 0.007 - inside the noise
of a 50-image split, one seed each.

Next: **v60** = `COCO_CONF` 0.45, to see if the trend keeps going.
v58 (mixup) and v59 (yolov8l) are training.

## Round 7 - the person cutoff keeps paying; the big model does not (20 Sep 2026)

Bench, 50 images, stage2:

| run | change | clean mAP50 | clean mAP50-95 | rough mAP50-95 | exclude-person |
|---|---|---|---|---|---|
| v53 | baseline (COCO_CONF 0.25) | 0.8931 | 0.7925 | **0.7375** | 0.717 |
| v57 | COCO_CONF 0.35 | 0.9039 | 0.7995 | 0.7301 | 0.776 |
| v58 | + mixup | 0.8970 | 0.7910 | 0.7268 | 0.730 |
| v59 | yolov8l instead of yolov8m | 0.8876 | 0.7804 | 0.7186 | 0.695 |
| **v60** | COCO_CONF 0.45 | 0.9026 | 0.7916 | 0.7268 | **0.812** |

**yolov8l is CLOSED.** Worse on every split and ~3x the GPU time. With 893
training images the extra capacity memorises rather than generalises.

**mixup is CLOSED.** Flat-to-worse; mosaic already does the regularising.

**COCO_CONF is the live lever:** 0.15 -> 0.25 -> 0.35 -> 0.45 gives
exclude-person 0.662 -> 0.717 -> 0.776 -> 0.812 with the other four classes
flat. Fewer, surer machine-drawn person boxes beat more, noisier ones.

Round 7 runs:
- **v62** = v60 (0.45) + OFFLINE_AUG_MULT 2. Does the rough-photo loss
  (0.7375 -> 0.7268) come back with baked phone-photo copies?
- **v63** = COCO_CONF 0.60. Where does the person trend turn over? At some
  point the relabel writes so few boxes that people go unlabelled again.

## Round 8 - queued 21 Sep 2026

v63 finished and is being scored (`johnandreimartinez/score-v63`). v62 was
cancelled before it produced weights, for the second time in a row after v61 -
cause still unknown, so it is re-queued unchanged rather than redesigned.

**Scoring was pointing at a dataset that does not exist.** `score_notebook.py`
built its mount as `johnandreimartinez/acra-drei-v3`, but that dataset only ever
lived under the `zeref824` account. Kaggle drops an unknown dataset source with
a *warning*, not an error, so the kernel would have run happily and found no
test images. Default is now `acra-bench-test`, which holds the same 50 images
and 985 boxes.

Runs:
- **v62** (re-queued) = COCO_CONF 0.45 + OFFLINE_AUG_MULT 2. Does the
  rough-photo loss (0.7375 -> 0.7268) come back with baked phone-photo copies?
- **v64** = COCO_CONF 0.45 + AUG_PRESET `default-perspective`. The comment
  block above the presets has said since v23 that perspective is "the real
  remaining gap": Roboflow's baked augmentation has no keystone warp and
  Ultralytics defaults it to 0, so no ACRA model has ever seen a poster
  photographed from an angle. This adds that ONE knob at 0.0005 and keeps
  mosaic, so any change on the rough-photo split is attributable to it.

v62 and v64 differ from v60 by one knob each and share COCO_CONF 0.45, so both
compare directly against v60 (clean mAP50 0.9026, rough mAP50-95 0.7268,
exclude-person 0.812).

## Round 8 results - the person cutoff STILL has not turned over (21 Sep 2026)

Bench, 50 images, stage2, kernel `johnandreimartinez/score-v63`:

| run | COCO_CONF | clean mAP50 | clean mAP50-95 | rough mAP50-95 | exclude-person |
|---|---|---|---|---|---|
| v57 | 0.35 | 0.9039 | 0.7995 | 0.7301 | 0.776 |
| v60 | 0.45 | 0.9026 | 0.7916 | 0.7268 | 0.812 |
| **v63** | **0.60** | **0.9141** | 0.7923 | 0.7235 | **0.8345** |

The trend 0.15 -> 0.25 -> 0.35 -> 0.45 -> 0.60 gives exclude-person
0.662 -> 0.717 -> 0.776 -> 0.812 -> 0.8345. Still climbing, and v63 is the
first run to improve clean mAP50 as well. Rough-photo is flat within noise.
**v63 is the new best candidate.** Not deployed.

v64 (perspective) finished and is being scored. Its own DIAGNOSTICS.md reports
against the TRAINING set's 112-image test split, not the bench, so those numbers
are not comparable with the table above - the bench score is the one to read.

### Likely cause of the v61 / v62 cancellations

Both died with `CANCEL_ACKNOWLEDGED` and no log. Pushing v65 today returned:

    Kernel push error: Maximum weekly GPU quota of 30.00 hours reached.

The quota is checked at PUSH time, but a session already running when the
weekly 30 hours runs out is killed - which looks exactly like a cancel with no
log. This fits: v61 and v62 both died late in a week, and John said afterwards
that the limit had reset. **Not proven** - no log survives a cancel - but it is
the first explanation that matches the evidence.

Practical consequence: check remaining GPU hours before starting a ~10 hour
two-stage run late in the week, or it dies near the end having burned the time.

### Queued but blocked

**v65** = COCO_CONF 0.75, to find where the person trend finally turns over.
The notebook is built and verified at `Kaggle/notebooks/v65/` but could not be
pushed - GPU quota. Push it after the weekly reset:

    cd Kaggle/notebooks/v65 && kaggle kernels push -p .

## Round 8 continued - perspective is CLOSED; the quota theory is confirmed (21 Sep 2026)

Bench, 50 images, stage2, clean split:

| run | change from v60 | mAP50 | mAP50-95 | person | roi-color | roi-text |
|---|---|---|---|---|---|---|
| v60 | COCO_CONF 0.45 | 0.9026 | 0.7916 | 0.8120 | 0.9031 | 0.8468 |
| **v63** | COCO_CONF 0.60 | **0.9141** | **0.7923** | **0.8345** | 0.9050 | 0.8762 |
| v64 | + perspective 0.0005 | 0.9006 | 0.7229 | 0.7684 | **0.9236** | 0.8691 |

**perspective is CLOSED.** v64 finds roughly the same boxes as v60 - mAP50 is
nearly flat at 0.9006 vs 0.9026 - but mAP50-95 collapses, 0.7916 -> 0.7229.
That pattern means the boxes are still in the right places and no longer fit
tightly. It is the expected consequence, missed when the run was queued: a
keystone warp turns a rectangular panel into a trapezoid, and the axis-aligned
box that must contain it is looser than the one the annotator drew. Training on
warped copies teaches loose boxes. roi-color did improve (0.9031 -> 0.9236),
which is the one class where a warp plausibly helps, but it does not pay for the
rest. Rough-photo also fell, 0.7268 -> 0.7005, so it did not even buy the thing
it was queued to buy.

### The v61/v62/v63 cancellations were the GPU quota

v62 was RUNNING when a v65 push returned `Maximum weekly GPU quota of 30.00
hours reached`. Checked again minutes later, v62 had flipped to
`CANCEL_ACKNOWLEDGED` with no log - the third time. That is direct evidence, not
the inference recorded above: **Kaggle kills a running GPU session when the
weekly allowance runs out.** Check remaining hours before starting a ~10 hour
two-stage run, or it dies near the end having burned the time anyway.

v62's experiment (COCO_CONF 0.45 + OFFLINE_AUG_MULT 2) has now been killed three
times and has never produced a number.

### Training moved to the second Kaggle account

The johnandreimartinez quota is spent for the week. v65 and v66 run on
**zeref824**, which has its own copy of `acra-mary-andrei-raw`.

- **v65** = COCO_CONF 0.75
- **v66** = COCO_CONF 0.90

Two points, to bracket where the person trend finally turns over. 0.60 is still
climbing, and at some cutoff the relabel writes so few person boxes that people
go unlabelled and train as background.

`Kaggle/kaggle_account.sh` switches the CLI between accounts; the notebook must
then be rebuilt with `KAGGLE_OWNER=<account>`, because the kernel slug carries
the owner.

**UNVERIFIED:** zeref824's copy of the dataset is 254,217,779 bytes against
johnandreimartinez's 254,217,785 - six bytes apart, uploaded three days earlier.
Almost certainly the same images re-zipped, but not proven. When v65 finishes,
compare its `dataset_report.json` against v64's reference (train 893 images /
13,476 boxes; valid 111; test 112; roi-color 3,924; roi-symbol 3,996). The
exclude-person count is EXPECTED to differ, because the relabel cutoff changed.
If the ROI counts match, v65 and v66 are comparable with v60 and v63.

## Round 9 - measuring the noise floor at last (22 Sep 2026)

### The two accounts hold the same data

The 6-byte size difference was zip metadata, nothing more. v65's
`dataset_report.json` matches v64's on every count: train 893 images / 13,476
boxes, valid 111 / 1,831, test 112 / 1,613, and all five per-class totals
identical in all three splits. **Runs on zeref824 are comparable with runs on
johnandreimartinez.**

Note for next time: that report is written BEFORE the person relabel, so
`exclude-person` reads 1,271 whatever `COCO_CONF` is set to. It measures the
dataset as uploaded, which is exactly what a comparability check wants.

### TRAIN_SEED

Every run from v1 to v66 trained on Ultralytics' default seed of 0, because no
seed was ever passed. So every comparison in this file is one seed against one
seed, and the repeated caveat "inside the noise of a 50-image split" has never
had a number behind it.

`TRAIN_SEED` now feeds `seed=` on both stage 1 and stage 2. It defaults to 0, so
every earlier run still reproduces. It is deliberately NOT called `seed`: the
`seed=0` already in the file belongs to `augment_split`, which bakes augmented
image files to disk and must stay at 0 or those copies stop being reproducible.

Round 9 runs, both on zeref824:

- **v67** = v63's exact config, `TRAIN_SEED = 1`. Nothing else changes. The gap
  between v63 and v67 IS the noise floor. If it comes back near the 0.023 that
  separates v60 from v63 on exclude-person, then the COCO_CONF trend this file
  has been building on is partly seed luck, and every row above needs re-reading.
- **v68** = v63 + `OFFLINE_AUG_MULT 2`. The experiment killed three times as
  v62, re-based onto v63 instead of v60 so it is one knob off the current best.
  Does the rough-photo score come back with baked phone-photo copies?

v65 (COCO_CONF 0.75) and v66 (0.90) are finished and scoring as
`zeref824/score-v65-v66`.

## Round 9 results - READ THIS BEFORE TRUSTING THE COCO_CONF TREND (23 Sep 2026)

Bench, 50 images, stage2:

| run | COCO_CONF | clean mAP50 | clean mAP50-95 | rough mAP50-95 | exclude-person |
|---|---|---|---|---|---|
| v60 | 0.45 | 0.9026 | 0.7916 | 0.7268 | 0.8120 |
| v63 | 0.60 | 0.9141 | 0.7923 | 0.7235 | 0.8345 |
| v65 | 0.75 | 0.9293 | 0.8160 | 0.7585 | 0.8820 |
| **v66** | **0.90** | **0.9364** | **0.8233** | **0.7685** | **0.9403** |

Every number improves, including `roi-text` and the rough-photo split, which
`COCO_CONF` cannot touch. That is the tell.

### What the trend is actually measuring

`Kaggle/bench/coco_conf_sweep.py` runs the stock COCO detector over the 50 bench
images and counts the person boxes the relabel would write at each cutoff. The
bench answer key holds **304** hand-drawn person boxes:

| COCO_CONF | boxes written | vs hand key |
|---|---|---|
| 0.15 | 241 | 79% |
| 0.25 | 187 | 62% |
| 0.35 | 141 | 46% |
| 0.45 | 118 | 39% |
| 0.60 | 86 | 28% |
| 0.75 | 39 | 13% |
| 0.90 | **1** | **0%** |

**At 0.90 the relabel writes one box in fifty images. v66 is RELABEL_PERSON off
in all but name** - and it is the best-scoring run on the bench.

So the trend from 0.15 to 0.90 is not "fewer, surer person boxes train a better
detector". It is **"the closer the training labels stay to the annotators' own
convention, the better a model scores against a key those same annotators
drew."** The machine-added boxes were counted as mistakes by the key, because
the key does not contain them. Raising the cutoff removes the disagreement.

This is a measurement artefact, not a discovery. Every earlier row in this file
that reads the COCO_CONF trend as real improvement - Rounds 6, 7, 8 - should be
re-read with this in front of it. The write-up in those rounds is wrong about
the cause.

### What it does NOT mean

It does not mean the relabel is useless. Its whole purpose is catching people the
annotators missed, and the bench key shares the annotators' blind spot, so the
bench cannot see that value either way. The separate label-check study
(`johnandreimartinez/acra-label-check-run`) found the LIVE model gives no box at
all to 250 of 304 people, which is the failure the relabel was built to fix.

**Do not deploy v66 on the strength of 0.9403.** Bench `exclude-person` measures
agreement with the key, and ACRA's actual requirement is covering people so the
re-encoder leaves their pixels alone. Those are different things, and this file
has been treating them as the same one.

### What would actually settle it

A person-coverage measure that does not use the hand key as truth: for each
model, what fraction of people found by an INDEPENDENT detector fall inside a
predicted `exclude-person` box. Stock COCO at 0.15 (241 boxes on the bench) is
the obvious second opinion, with the caveat already written into kaggle_train.py
that it also boxes illustrated figures. Not built yet.

v67 (seed noise) and v68 (offline augmentation) are still training and are worth
more now, not less: if the noise floor turns out to be large, several of the
smaller gaps above are not real either.

## Round 9, part 3 - the coverage measure, and a correction (23 Sep 2026)

### Correcting Round 9 part 2

That entry called the COCO_CONF trend "a measurement artefact, not a discovery"
and said Rounds 6-8 were "wrong about the cause". That was too strong, and it
was written before looking at the images. There is a second mechanism, and the
evidence now points at it.

### What the coverage run found

`coverage-v65-v66`, 50 bench images, live 0.45 cutoff:

| run | pooled coverage | median coverage (hand key only) | false area |
|---|---|---|---|
| v65 (0.75) | 0.4345 | **0.9955** | 0.26% of frame |
| v66 (0.90) | 0.3261 | **0.9945** | 0.12% of frame |

The two columns disagree wildly, and the reason is the truth set.

- Only **10 of 50** bench images carry hand-drawn person boxes. All 304 of them
  sit in those 10, which are group photos inside magazine spreads.
- **21 images** have stock-COCO detections and NO hand boxes. On 20 of those 21,
  both models cover nothing.

Drawing the COCO boxes on two of those images settles it: they are comics and
illustrated flashcards, and every detection is on a **cartoon character**. The
21-box flyer is a DOST-PHIVOLCS earthquake comic; the 5-box one is an anime-style
strip. No photographed person appears in either.

So `pooled_coverage` measures "does the model box cartoons", not "does it
protect people". **The metric as built does not answer the question it was
built for.** The caveat written into `coverage_notebook.py` turned out to
describe the majority of the truth set, not an edge case.

### What IS trustworthy here

On the 10 images holding real annotated people, both models cover **99.5%** of
person pixels. That is the number that matters for re-encoding, since pixels are
what gets protected, and by it v65 and v66 are indistinguishable and both fine.
The bench gap between them - exclude-person 0.8820 vs 0.9403 - is about how
boxes are SPLIT, not about whether a person is protected.

### The mechanism Round 9 part 2 missed

`kaggle_train.py` already warned that a low `COCO_CONF` "starts drawing boxes
around illustrated figures, which on these posters are everywhere". That is
exactly what the sweep shows: the extra boxes a low cutoff writes are cartoons.
So raising `COCO_CONF` is not only removing disagreement with the key - it is
removing WRONG labels, because ACRA's `exclude-person` means a real person.

Both stories predict the same score movement, which is why this needs saying
carefully:

- **A (scoring artefact):** higher cutoff -> fewer machine boxes -> closer to a
  key those annotators drew -> better score.
- **B (genuine label cleaning):** higher cutoff -> fewer cartoon boxes -> less
  wrong training data -> genuinely better model.

The evidence now favours B as at least a large part of it. What it does NOT
support is the relabel earning its keep on this data: the score keeps improving
right up to 0.90, where a single box is written in 50 images. If the relabel
were catching real people the annotators missed, there would be an optimum in
the middle. There is not one.

**Revised reading: on this dataset RELABEL_PERSON is close to net-negative, and
COCO_CONF 0.90 is near enough to switching it off.** Say that plainly rather
than presenting 0.9403 as a person-detection triumph.

This is separate from the label-check finding that the LIVE model gives no box
to 250 of 304 people. That is about detection at 640 px at inference time, not
about training labels, and it is still open.

### Coverage measure: keep, but fix the truth set

Restrict the COCO half to photographic regions, or drop it and score coverage on
hand-labelled people only, accepting that it then covers 10 images. As written
the pooled number should not be quoted.

## Round 9, part 4 - the sweep resolved (23 Sep 2026)

Both coverage kernels finished. Reading the ONE trustworthy column - pixel
coverage of hand-labelled REAL people, at the live 0.45 cutoff - across the
whole `COCO_CONF` sweep:

| run | COCO_CONF | bench exclude-person AP50 | real person pixels covered | false area (% of frame) |
|---|---|---|---|---|
| v60 | 0.45 | 0.8120 | 99.22% | 0.343 |
| v63 | 0.60 | 0.8345 | **99.64%** | 0.301 |
| v65 | 0.75 | 0.8820 | 99.55% | 0.256 |
| v66 | 0.90 | **0.9403** | 99.45% | **0.121** |

**The bench score moves 16% relative. Real person protection does not move at
all** - every model sits between 99.2% and 99.6%, a spread of 0.4 points, which
is smaller than the difference between two neighbouring runs on any other
metric in this file.

So for the thing ACRA actually needs - a person's pixels left alone by the
re-encoder - **all four models are equivalent.** `COCO_CONF` is not a person-
protection knob. It is a labelling-convention knob, and the bench reports it as
if it were the former.

That settles the argument in parts 2 and 3. Neither "pure artefact" nor "genuine
improvement in protecting people" is right: the cutoff cleans cartoon boxes out
of the training labels, which is real, and the resulting bench movement is
almost entirely about box-splitting convention, which is not a user-visible win.

### Which model to prefer, and why

Since person protection cannot separate them, decide on the classes the system
exists for. v66 leads there too - clean mAP50 0.9364 and rough-photo mAP50-95
0.7685, both the best recorded - and it draws the fewest stray boxes (false area
0.121% against v60's 0.343%).

**v66 is the strongest candidate, on ROI grounds, not person grounds.** Still
not deployed, and still waiting on v67: if the seed noise floor comes back
large, the ROI gaps between v63, v65 and v66 may not be real either.

### Fix the coverage measure before reusing it

`pooled_coverage` is meaningless as built - see part 3. Either drop the stock
COCO half of the truth set, or restrict it to photographic regions. Until then
only `median_coverage_handkey_only` should be quoted, and it covers 10 of the 50
bench images.

## Round 10 - v69, sized to finish (24 Sep 2026)

v65 through v68 all reached COMPLETE. Nothing was lost to the session drop.

### Making the run survive

A cancelled Kaggle kernel saves **nothing** - not the weights, not even the log.
That is how v61 and v62 each lost a full run. `save_period` writes checkpoints
every 5 and 10 epochs, but into `/kaggle/working`, which is only published when
the kernel COMPLETES. So the only real protection is finishing inside the quota.

`GPU_BUDGET_H` is already a ceiling that cell 5 shrinks the schedule to fit.
With about 5 h left, sized it by arithmetic rather than by guess, at the
measured 1.61 min/epoch:

| GPU_BUDGET_H | epochs that fit | schedule | wall | clean repeat of v66? |
|---|---|---|---|---|
| 3.5 | 107 | 32 / 75 | 3.5 h | no - shorter |
| 4.0 | 126 | 35 / 91 | 4.0 h | no - stage 2 cut |
| **4.5** | 144 | **35 / 95** | **4.1 h** | **yes** |
| 5.0 | 163 | 35 / 95 | 4.1 h | yes, no extra margin |

4.5 is the smallest budget where `MAX_STAGE1`/`MAX_STAGE2` stay the binding
constraint, so v69 runs the SAME 130 epochs v66 did. Below that the budget
becomes the constraint and the run stops being comparable. Note v66's nominal
12 h was never used: the caps bind at ~3.5 h of training either way.

### v69 = v66 with a different seed

Same config as v66 - COCO_CONF 0.90, no offline augmentation, default preset -
with `TRAIN_SEED = 1`.

v66 is the leading candidate on ROI grounds, and its lead has never been
separated from seed luck. v67 gives the noise floor at COCO_CONF 0.60 (repeat of
v63) and v69 gives it at 0.90 (repeat of v66). Two floors on two configs is
enough to say whether the v63 / v65 / v66 ordering is a real ranking or three
draws from one distribution.

If |v66 - v69| is comparable to |v63 - v66|, the ranking is noise and the right
answer is "any of these, pick on other grounds".

v67 and v68 are scoring as `zeref824/score-v67-v68`.

## Round 10 results - the noise floor, and offline augmentation finally pays (26 Sep 2026)

### The noise floor

v67 is v63 with ONLY the seed changed. Same data, same knobs, `TRAIN_SEED` 0 -> 1:

| metric | v63 | v67 | seed alone moves it |
|---|---|---|---|
| clean mAP50 | 0.9141 | 0.9152 | 0.0011 |
| clean mAP50-95 | 0.7923 | 0.8113 | **0.0190** |
| exclude-person | 0.8345 | 0.8471 | **0.0126** |
| rough mAP50-95 | 0.7235 | 0.7549 | **0.0314** |

This is ONE repeat, so it gives a scale, not a standard deviation. Read it as
"differences this size mean nothing", not as a precise error bar.

**What it retires.** Rough-photo differences between neighbouring runs have been
reported as findings throughout Rounds 5-8 - v53's 0.7375 against v60's 0.7268
is 0.0107, a third of the seed noise. **Those were noise.** Any rough-photo gap
under ~0.03 in this file should be treated as no result. The v60 -> v63
exclude-person gain of 0.0225 is under 2x noise and is not solid either.

mAP50 is the stable one at 0.0011, so clean-mAP50 comparisons survive.

### v68: OFFLINE_AUG_MULT is a real win

v68 = v63 + `OFFLINE_AUG_MULT 2`. Same cutoff, same seed, one knob:

| metric | v63 | v68 | gain | vs noise |
|---|---|---|---|---|
| clean mAP50 | 0.9141 | **0.9379** | +0.0238 | **>2x** |
| clean mAP50-95 | 0.7923 | **0.8266** | +0.0343 | ~1.8x |
| exclude-person | 0.8345 | 0.8959 | +0.0614 | **>2x** |
| rough mAP50-95 | 0.7235 | **0.7920** | +0.0685 | **>2x** |

**This is the experiment that was killed three times as v62.** Baking phone-photo
copies recovers the rough-photo split and then some - 0.7920 is the best ever
recorded, against v53's old high of 0.7375.

It also contradicts the caution written above `OFFLINE_AUG_MULT`, which argued
that N frozen copies give strictly less variety than live augmentation re-rolled
each epoch. True for the geometry a live preset can do; the offline pass adds
perspective, lamp glare, JPEG recompression and resample softness, which
Ultralytics cannot, and those are the actual conditions the app runs in. The
knob's own comment already said so. It just had never been measured until now.

### Standing

**v68 is the best model.** Against v66, the previous leader, every difference
except `exclude-person` is inside the noise floor - and `exclude-person` is the
metric Round 9 showed to be a labelling-convention artefact, where v66's lead
comes from writing almost no person boxes at all.

**v70** = COCO_CONF 0.90 + OFFLINE_AUG_MULT 2, combining the two levers that
moved anything. v69 (v66 repeated with seed 1) is scoring, and will give a
second noise estimate on a different config.

Nothing deployed. The live model is still `acra_medium_v7_best.onnx` from v7.

## v69 scored - the second noise floor (26 Sep 2026)

v69 is v66 with ONLY `TRAIN_SEED` changed, 0 -> 1. Stage 2, 50-image bench:

| metric | v66 | v69 | seed alone moves it |
|---|---|---|---|
| clean mAP50 | 0.9364 | 0.9339 | 0.0025 |
| clean mAP50-95 | 0.8233 | 0.8175 | 0.0058 |
| rough mAP50-95 | 0.7685 | 0.7554 | 0.0131 |
| exclude-person | 0.9403 | 0.9286 | 0.0117 |

Two floors now exist, one per config. At COCO_CONF 0.60 (v63 vs v67) the seed
moved rough mAP50-95 by 0.0314; at 0.90 (v66 vs v69) it moved it by 0.0131.
Each is a single repeat, so the honest reading is a SCALE, not an error bar, and
the larger of the two is the safer one to judge against: treat anything under
~0.03 on rough mAP50-95, or ~0.012 on exclude-person, as no result.

### What this settles

Round 9 asked whether the v63 -> v65 -> v66 ordering was a real ranking or three
draws from one distribution. It is real:

| metric | v63 -> v66 gap | seed noise at 0.90 | ratio |
|---|---|---|---|
| clean mAP50 | 0.0223 | 0.0025 | 9x |
| clean mAP50-95 | 0.0310 | 0.0058 | 5x |
| rough mAP50-95 | 0.0450 | 0.0131 | 3x |
| exclude-person | 0.1058 | 0.0117 | 9x |

Every gap clears its floor by at least 3x. Raising COCO_CONF from 0.60 to 0.90
does something, and it is not seed luck.

**This does not change the Round 9 caveat.** `exclude-person` improving 9x over
noise still does not mean the model protects people better - Round 9 showed the
metric rewards writing fewer person boxes, and at 0.90 the relabel writes one
box in fifty images. Real person PIXEL coverage stayed 99.22-99.64% across the
whole sweep. The ROI metrics are the ones carrying the result.

**Standing is unchanged: v68 is still the best model**, and nothing is deployed.

## Round 11: v70 was killed by our own arithmetic, and v71 is the fix (27 Sep 2026)

### What happened

v70 (COCO_CONF 0.90 + OFFLINE_AUG_MULT 2) reached RUNNING and was hard-killed at
Kaggle's 12 h session limit. From its own `results.csv`:

| stage | epochs | wall | per epoch |
|---|---|---|---|
| stage 1 | 35 of 35 | 2.72 h | 4.66 min |
| stage 2 | **73 of 95** | 8.89 h | **7.30 min** |

Probe, prep and stage 1 weights all published. **All of stage 2 was lost** - it
left a `results.csv` and no weights.

### The bug

The budget cell measured minutes-per-epoch with a 2-epoch probe and divided the
whole budget by that one number. But the probe trains with `freeze=10`, which is
STAGE 1's setting. Stage 2 unfreezes the backbone, so gradients run through the
whole network, and it measured **1.57x slower**. Pricing 95 stage-2 epochs at the
stage-1 rate under-costed the schedule by about 40%: 35 + 95 needed ~15.2 h, not
the ~9 h the cell believed.

`GPU_BUDGET_H` was also 12.0 - exactly Kaggle's kill time, so even a correct
estimate left no room for the ONNX export and diagnostics that run afterwards.

This is why v62 died three times and why v61/v63 were "cancelled". Those were
read as quota kills. **At least some of them were this.**

### The fix

- `fit_schedule()` pulled out of the cell and priced with `STAGE2_COST = 1.6`,
  the measured ratio. Covered by `Kaggle/test_budget.py`, 6 assertions.
- A `MAX_STAGE1` cap used to shove spare epochs into the dearer stage 2 and then
  `assert` the run dead. It now trims stage 2 to fit instead.
- `GPU_BUDGET_H` 12.0 -> 11.0, leaving an hour under the kill.

Runs WITHOUT offline augmentation are unaffected - at 1.61 min/epoch the full
35 + 95 still fits, and `test_no_augmentation_still_gets_the_full_schedule`
guards that. Only the tripled-data runs shrink.

### v71 = v70's config, a schedule that fits

Same knobs (COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 0). Renumbered rather
than pushed as another v70 version because the SCHEDULE differs and that must not
hide behind a shared name.

Expected: **27 + 64 = 91 epochs, ~10.8 h.**

**READ ITS SCORE WITH CARE.** v68 is recorded as running the standard 130 epochs
with `OFFLINE_AUG_MULT 2`. At v70's measured rates that needs 15.2 h and cannot
fit 12 h, so one of these is true and it is not yet known which:

1. v68 also ran a shortened schedule and 130 is wrong for it, or
2. v68 was faster per epoch than v70 for some reason not yet identified.

**Until that is settled, v71 vs v68 is not a clean one-knob comparison** -
v71 may simply have trained less. Pull v68's `runs/stage1/results.csv` and
`runs/stage2/results.csv` and count the rows before drawing any conclusion.

Nothing deployed. The live model is still `acra_medium_v7_best.onnx` from v7.

### v68's real epoch count, measured (28 Sep 2026)

The open question from Round 11 is settled. Counted by mounting v68's own output
into a CPU-only kernel (`zeref824/acra-v68-epochs`) and reading its `results.csv`
row counts - no GPU quota, nothing downloaded:

| run | stage 1 | stage 2 | stage 1 min/ep | stage 2 min/ep | training wall |
|---|---|---|---|---|---|
| v68 | 35 | **72 of 95** | 4.12 | 6.35 | 10.0 h |
| v70 | 35 | **73 of 95** (killed) | 4.66 | 7.30 | 11.6 h, cut off |
| v71 | 27 | 63 | 4.66 | 7.23 | 9.7 h |

**v68 ran 107 epochs, not the 130 this file has been assuming.** Its stage 2
stopped early on `patience` at 72, which is the ONLY reason it finished inside
Kaggle's 12 h limit. v70 had the identical schedule, kept improving, never
triggered the early stop, and was killed at almost exactly the same epoch. v68's
machine was also ~12% faster per epoch, which bought it more slack.

So the difference between v68 completing and v70 dying was not configuration -
it was whether the model happened to plateau in time. Round 11's fix removes
that coin flip: the schedule is now costed so it fits whether or not early
stopping fires.

**What it means for v71 vs v68.** v71 ran 90 epochs against v68's 107, and 27
stage-1 epochs against 35. v71 trained LESS, and its stage 2 was limited by the
schedule while v68's was limited by patience - meaning v68 had stopped improving
and v71 may not have. A v71 score at or above v68 is therefore a real result. A
score below it is NOT evidence that COCO_CONF 0.90 hurts, because the epoch
budget differs. Say so wherever v71 is quoted.

## Round 12: v71 scored - the two levers do not stack (28 Sep 2026)

v71 = COCO_CONF 0.90 + OFFLINE_AUG_MULT 2, the combination of the only two knobs
that ever moved anything. Stage 2, 50-image bench, against v68 (the standing
best, = COCO_CONF 0.60 + OFFLINE_AUG_MULT 2):

| metric | v68 | v71 | delta | noise | verdict |
|---|---|---|---|---|---|
| clean mAP50 | 0.9379 | 0.9364 | -0.0015 | 0.0025 | tie |
| clean mAP50-95 | **0.8266** | 0.8138 | -0.0128 | 0.0058 | **v68 by 2.2x** |
| rough mAP50-95 | 0.7920 | 0.7896 | -0.0024 | 0.0131 | tie |
| exclude-person | 0.8959 | **0.9446** | +0.0487 | 0.0117 | **v71 by 4.2x** |

**The combination does not beat v68.** Adding COCO_CONF 0.90 on top of offline
augmentation buys `exclude-person` and costs `clean mAP50-95`; everything else is
inside the noise floor. And per Round 9 the `exclude-person` gain is a labelling
convention, not better protection of people - at 0.90 the relabel writes one box
in fifty images, while real person PIXEL coverage never left 99.22-99.64% across
the whole sweep. So the one metric v71 wins is the one that means least.

**Read the loss carefully, though.** v71 trained 90 epochs to v68's 107, and 27
stage-1 epochs to v68's 35. Its stage 2 was cut by the schedule while v68's was
cut by `patience` - v68 had stopped improving, v71 possibly had not. A 2.2x
deficit on clean mAP50-95 from a run that saw 17 fewer epochs is NOT proof that
COCO_CONF 0.90 hurts. The honest statement is: **the combination did not pay for
itself at equal wall-clock**, which is the budget that actually exists.

Worth noting v71 matched v68's rough-photo score - 0.7896 against 0.7920, the
best two ever recorded - on 17 fewer epochs.

### Standing

**v68 remains the best model.** Nothing deployed; the live model is still
`acra_medium_v7_best.onnx` from v7.

### What is worth running next

The knob sweep has run out of road: `COCO_CONF` and `OFFLINE_AUG_MULT` are the
only levers that ever cleared the noise floor, and combining them does not stack.
Two options that are not more of the same:

1. **v68's config at v71's honest budget** - a clean repeat now that the schedule
   is costed properly, to see how much of the gap above is just epochs.
2. **More offline augmentation** (`OFFLINE_AUG_MULT 3-4`) on v68's COCO_CONF
   0.60. Offline augmentation is the only knob with a >2x gain on three metrics
   at once, and it has never been pushed past 2. Cost: each step adds ~50% to
   every epoch, so the schedule shrinks - measure before assuming it fits.

## Round 13: v72 measures the epoch confound (28 Sep 2026)

`johnandreimartinez` had **6 h 14 m** of its weekly 30 left, so the queued
`OFFLINE_AUG_MULT 3` experiment could not run - at that budget only ~44 epochs
fit against v68's 107, and the result would be unreadable.

**v72 = v68's exact config** (COCO_CONF 0.60, OFFLINE_AUG_MULT 2, TRAIN_SEED 0)
at `GPU_BUDGET_H = 5.5`, giving **13 + 31 = 44 epochs, ~5.4 h real**. Sized by
running `fit_schedule()` on the ground with v70's measured rates before pushing,
not by guessing; 5.5 leaves ~50 min of quota headroom, where 6.0 would have left
about 20.

**What it answers.** Round 12 could not separate two explanations for v71 losing
clean mAP50-95 to v68: the COCO_CONF 0.90 cutoff, or the 17 fewer epochs. v72 is
v68's config at an even shorter schedule, so the v68 -> v72 drop is a pure
epoch effect on the same knobs. If that drop is as large as v71's, the Round 12
"loss" was budget, not the cutoff.

**Note on "pass it to the other account if it stops halfway" - that is not
possible.** A killed Kaggle run publishes nothing (v70 lost all 73 of its
stage-2 epochs), and there is no resume. Sizing the run to fit IS the protection.
Moving accounts means starting from zero.

### v72 ran (29 Sep 2026)

14 + 33 = **47 epochs** in 4.65 h of training, inside the 5.5 h budget. Measured
rates: stage 1 4.29 min/epoch, stage 2 6.63 min/epoch - **ratio 1.54**, against
the 1.55 v71 measured and the 1.6 `STAGE2_COST` assumes. The costing fix has now
held on three runs at two different budgets. Scoring as `score-v72`.

## Round 14: v73 pushes offline augmentation past 2 for the first time (29 Sep 2026)

`OFFLINE_AUG_MULT` is the only knob that ever cleared the noise floor on three
metrics at once (Round 10), and it has never been tried above 2. v73 takes it to
**3** on v68's cutoff:

    COCO_CONF 0.60, OFFLINE_AUG_MULT 3, TRAIN_SEED 0, GPU_BUDGET_H 11.0

Run on **zeref824**, whose weekly GPU is untouched - johnandreimartinez had only
6 h 14 m left, which is why v72 was the short run and this is not.

`OFFLINE_AUG_MULT 3` bakes 3 copies per original, so the training set goes 893 ->
**3572 images**, 4x rather than v68/v71's 3x. Every epoch costs about a third
more than at mult 2, so the schedule will be shorter again - the notebook
measures its own rate and sizes itself, which is exactly what Round 11 fixed.

**Expect fewer epochs than v68's 107.** Read the result the same way as v71: a
win is real, a loss is confounded with the epoch budget. The clean comparison is
v73 against v72 (both short) once both are scored, since v72 is the same cutoff
at a similar epoch count with mult 2.

## Round 15: v72 overturns Round 12 - the cutoff never hurt (30 Sep 2026)

v72 is v68's exact knobs at 47 epochs instead of 107. Stage 2, 50-image bench:

| metric | v68 (107 ep) | v72 (47 ep) | drop | per epoch |
|---|---|---|---|---|
| clean mAP50 | 0.9379 | 0.9152 | 0.0227 | 0.00038 |
| clean mAP50-95 | 0.8266 | 0.7940 | 0.0326 | 0.00054 |
| rough mAP50-95 | 0.7920 | 0.7661 | 0.0259 | 0.00043 |
| exclude-person | 0.8959 | 0.8637 | 0.0322 | 0.00054 |

Same knobs, so every one of those drops is the **epoch budget alone**. Now apply
that rate to v71's 17-epoch shortfall against v68:

| metric | v71 gap | epochs explain | residual | noise | verdict |
|---|---|---|---|---|---|
| clean mAP50 | +0.0015 | +0.0064 | -0.0049 | 0.0025 | **0.90 HELPED** |
| clean mAP50-95 | +0.0128 | +0.0092 | +0.0036 | 0.0058 | inside noise |
| rough mAP50-95 | +0.0024 | +0.0073 | -0.0049 | 0.0131 | inside noise |
| exclude-person | -0.0487 | +0.0091 | -0.0578 | 0.0117 | **0.90 HELPED** |

**Round 12's headline was wrong.** It read v71's clean mAP50-95 deficit as the
COCO_CONF 0.90 cutoff costing accuracy. Once the epoch budget is accounted for,
the residual is +0.0036 against a 0.0058 noise floor - nothing. The cutoff did
not hurt; the shorter schedule did.

**Where this is weak, stated plainly.** The per-epoch rate comes from ONE pair of
runs and assumes the gain is linear in epochs. It is not - learning curves
flatten, so epochs 90-107 are worth LESS than the 47-107 average. That means
"epochs explain" is an over-estimate and the residual an under-estimate. The
direction of the correction is sound; its size is not precise. This is a reason
to run the matched pair below rather than to trust the arithmetic.

### v73: OFFLINE_AUG_MULT 3 cannot reach plateau in one session

21 + 51 = **72 epochs** in 9.9 h. Stage 1 5.93 min/epoch, stage 2 9.17 -
**ratio 1.55**, the fourth run running at 1.54-1.57. Its stage 2 hit the SCHEDULE
cap, not `patience`, so unlike v68 it had not stopped improving: **v73 is
under-trained and its score is a floor, not its ceiling.**

Reaching v68's 107 epochs at mult 3 needs about 14.5 h, and Kaggle hard-kills at
12. So **mult 3 is not trainable to plateau at IMGSZ 1536 in one session.** Any
comparison against v68 understates it, permanently, unless IMGSZ drops or the
stage split changes. Scoring as `zeref824/score-v73`.

### v74 = the matched pair that settles it

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 0, GPU_BUDGET_H 5.5

Same budget as v72, so the SAME epoch count, differing only in the cutoff. No
arithmetic correction needed and no linearity assumption - just two runs at one
budget. If v74 >= v72, COCO_CONF 0.90 is free or better and the Round 12 verdict
is formally retired. Run on zeref824; johnandreimartinez has about an hour left
of its weekly 30.

## Round 16: the v72/v74 matched pair settles the cutoff (2 Oct 2026)

v74 is v72's budget (5.5 h) with COCO_CONF 0.90 instead of 0.60. Same epoch
count, one variable. No per-epoch arithmetic and no linearity assumption, which
is exactly what Round 15 said was needed. Stage 2, 50-image bench:

| metric | v72 (0.60) | v74 (0.90) | diff | noise | verdict |
|---|---|---|---|---|---|
| clean mAP50 | 0.9152 | 0.9288 | +0.0136 | 0.0025 | **0.90 HELPED** |
| exclude-person | 0.8637 | 0.9174 | +0.0537 | 0.0117 | **0.90 HELPED** |
| clean mAP50-95 | 0.7940 | 0.7971 | +0.0031 | 0.0058 | inside noise |
| rough mAP50-95 | 0.7661 | 0.7738 | +0.0077 | 0.0131 | inside noise |

**No metric moved down.** Two cleared the noise floor by 5.4x and 4.6x. Round 12
is formally retired and Round 15's correction is confirmed by measurement rather
than by arithmetic. COCO_CONF 0.90 is the settled cutoff.

**v75 is still unscored.** It is 0.90 + mult 2 at the full 11 h budget, so it is
the direct challenger to v68's 0.9379. Score it before reading v76.

## Round 17: v76 drops IMGSZ to 1280 to buy epochs (2 Oct 2026)

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 1, GPU_BUDGET_H 11.0, IMGSZ 1280

**The only change from v75 is IMGSZ.** Same seed, so the comparison is clean.

Why this knob now. Round 15 measured the epoch budget as the dominant term:
0.00038 clean mAP50 per epoch. v73 then showed that mult 3 cannot reach plateau
inside Kaggle's 12 h kill. The remaining way to buy epochs is to make each one
cheaper, and resolution is the only lever left: (1280/1536)^2 = 0.69, so the
same budget buys about 1.45x more. v68 needed 107 epochs to stop on `patience`;
this is the first configuration that can clear that with room to spare.

Training below the export size is safe, and already documented at v18: it
downscales real pixels rather than upscaling detail that was never captured.

Scoring needs no change. `bench/compare_models.py:146` reads `imgsz` back out of
the checkpoint's `train_args`, so v76 is scored at 1280 and v75 at 1536, each at
its own native size.

**What would overturn this.** If v76 reaches far more epochs and still scores
below v75, resolution matters more than epoch count at this scale and the
screening comment that 640 "has never changed the RANKING" does not extend down
from 1536 as cleanly as assumed.

## Round 17 result: v75 is flat on mAP50 and best-ever on exclude-person (3 Oct 2026)

Stage 2, clean, 50-image bench, each run scored at its own native imgsz:

| run | mAP50 | vs v68 | exclude-person | vs v68 |
|---|---|---|---|---|
| v68 | 0.9379 | baseline | 0.8959 | baseline |
| v73 | 0.9313 | -0.0066 | 0.8920 | -0.0039 |
| v74 | 0.9288 | -0.0091 | 0.9174 | +0.0215 |
| v75 | 0.9372 | **-0.0007** | **0.9472** | **+0.0513** |

Read it this way. On clean mAP50, v75 sits 0.0007 below v68 against a 0.0025
noise floor, so the two are indistinguishable: v68's headline score has not been
beaten and has not been lost. On exclude-person, v75 is 0.0513 above v68 against
a 0.0117 floor, 4.4x clear, and it is the highest that class has ever scored.

So the settled cutoff (COCO_CONF 0.90) plus mult 2 at full budget buys a much
better person-exclusion at no measured cost to overall detection. That matters
for ACRA specifically: a person wrongly kept as a colour region is a region the
re-encoder will then move.

v76 is scored as `zeref824/score-v76`, pushed 3 Oct. It carries Round 17's actual
question, whether 1280 buys enough extra epochs to beat v75 at 1536.

## Round 18: v77 repeats v75 with a different seed, to measure the real floor

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 2, GPU_BUDGET_H 11.0, IMGSZ 1536

**The only change from v75 is the seed.** The gap between them IS the run-to-run
noise at the full 11 h budget.

Why now, and why this does not wait on v76. Every verdict above is read against
a 0.0025 clean-mAP50 floor and a 0.0117 exclude-person floor. Both were measured
on shorter runs and have never been checked at 11 h. That makes them the weakest
link in the whole table, including in the v75 reading just written: -0.0007 is
called flat on a floor nobody has verified at this budget.

Either v76 outcome needs this number. If v76 wins, the floor decides whether the
win is real. If v76 loses, the floor decides whether v75 vs v68 is truly flat.

**What would overturn the table.** If v75 and v77 differ by more than 0.0025 on
clean mAP50, the floor in use is too small and every "inside noise" verdict in
Rounds 12 through 17 has to be re-read against the larger one.

## Round 19: the weak classes are the THIN ones, and v78 adds a stride-4 head

v76's per-class AP50, set beside the shape of the boxes each class is made of,
measured on `train/` labels at imgsz 1280:

| class | AP50 | median short side | median aspect | share under 16 px |
|---|---|---|---|---|
| roi-symbol | 0.9869 | 51 px | 1.5 | 7.1% |
| roi-object | 0.9753 | 210 px | 1.6 | 0.2% |
| exclude-person | 0.9480 | 49 px | 1.5 | 5.6% |
| roi-color | 0.9103 | 43 px | 2.1 | 15.8% |
| roi-text | **0.8874** | **27 px** | **5.0** | **23.4%** |

**It is not area.** roi-symbol's median box covers 0.36% of the image and
roi-color's covers 0.61%, so symbols are the *smaller* class, and they score
0.0766 higher. The thing that tracks the score is the SHORT side.

Stock yolov8 predicts on strides 8, 16 and 32. A 27 px tall box spans about
three cells of the finest grid in the network, and nearly a quarter of roi-text
boxes are thinner than two cells.

A second limit compounds it. Each box edge is predicted as a distance from a
cell centre, capped at `reg_max` (16) times the stride, so one level can only
reach a box up to `2 * 16 * stride` across. Counting boxes that clear both the
reach limit and the one-cell grid limit:

| class | stock (8/16/32) | with P2 (4/8/16/32) |
|---|---|---|
| roi-text | 89.8% | **93.7%** |
| roi-color | 91.0% | **94.3%** |
| roi-symbol | 98.3% | 99.7% |
| roi-object | 83.8% | 83.8% |

roi-object does not move because its problem is the opposite one: its boxes are
too WIDE for the reach limit, not too thin for the grid. At imgsz 1536 it is
worse still (79.9%), which is one more reason v76 at 1280 beat v75 at 1536.

Treat these percentages as a pointer, not a verdict. Exceeding the reach limit
clips a prediction, it does not forbid one, and roi-object scores 0.9753 while
failing the test on 16.2% of its boxes.

### v78

    BASE_MODEL yolov8m-p2.yaml + yolov8m.pt weights, IMGSZ 1280,
    BATCH 2, TRAIN_SEED 1, COCO_CONF 0.90, OFFLINE_AUG_MULT 2, GPU_BUDGET_H 11.0

Seed and image size match v76 exactly, so the head is the variable. Checked on
CPU first: yolov8m-p2 reports strides [4, 8, 16, 32], is 25.08M params against
yolov8m's 25.90M, and 319 of its 581 tensors load from `yolov8m.pt` by name and
shape. The backbone transfers, the neck and head start fresh, which is what
stage 1's `freeze=10` exists for.

**BATCH drops 4 to 2**, forced by the stride-4 feature map being 320x320 at
imgsz 1280, four times the area of the stride-8 map. That is a second change
against v76 and it is not a free comparison. Record it when reading the result.

**What would overturn this.** If roi-text and roi-color do not move, the short
side is not the bottleneck. The remaining suspect is label consistency on those
two classes, which are also the only two whose annotation RULES changed, and
the fix would be reconciling labels rather than changing the network.

Re-run either measurement:

    python Kaggle/bench/box_shapes.py
    python Kaggle/bench/feature_level_fit.py

## Round 20: v79 halves the budget, to test whether epochs were buying memorisation

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 1, IMGSZ 1280,
    BATCH 4, GPU_BUDGET_H 5.5, stock yolov8m

**The only change from v76 is the budget**, 11.0 h down to 5.5 h.

Why this and not another knob. Round 15 measured the epoch budget as the
dominant term in the whole project, 0.00038 clean mAP50 per epoch, and Rounds
16 through 19 were all planned around it. That measurement was taken on the old
bench, which held 39 of its 50 images inside the training set.

More passes over an image makes a model better at recalling that exact image.
78% of the bench WAS those images. So "more epochs scores higher" and "more
epochs memorises better" produce the same curve on that bench, and nothing
measured so far can tell them apart.

| v79 result on the CLEAN bench | what it means |
|---|---|
| matches or beats v76 | the long budget was buying overfitting; Round 15 onward has to be re-read |
| clearly below v76 | the epoch effect is real and survives a held-out test |

Half the budget is also half the GPU quota, so the question is cheap to ask.

Scoring: `zeref824/score-newconv-v77-v78` covers v77 and v78 on the clean
bench. v79 gets its own scorer when it lands. Every score from here uses
`acra-mary-andrei-raw/test`, never the old 50-image split.

### Round 20 result (5 Oct 2026)

v77, v78 and v79 all scored against `acra-mary-andrei-raw/test`, 112 images,
new convention, nothing shared with training. Stage 2, the exported stage:

| run | change from v76 | clean mAP50 | clean mAP50-95 |
|---|---|---|---|
| v76 | the baseline, 11.0 h at 1280 | **0.6695** | **0.5328** |
| v77 | IMGSZ 1536 | 0.6458 | 0.5165 |
| v79 | GPU_BUDGET_H 5.5, half of v76 | 0.6357 | 0.5125 |
| v78 | P2 head (stride 4), BATCH 2 | 0.6351 | 0.4998 |

**Round 20's answer: the epoch budget is real.** Halving it cost 0.034 mAP50.
It was not buying memorisation, or the half-budget run would have scored the
same or better on images it had never seen.

**Round 17's verdict stays withdrawn, and now for the opposite reason.** IMGSZ
1536 does not beat 1280 on clean data; it loses by 0.024. v76 at 1280 remains
the best run the project has.

**Round 19's P2 head failed, and failed at the class it was built for.** The
stride-4 feature map was added because roi-text is thin: 27px median short side,
aspect 5.0. On clean data v78's roi-text is 0.6550 against v76's 0.6925. Adding
the finer feature level made the thin class worse, not better. Representability
under `reg_max * stride` was never the binding constraint.

**Stage 1 beat stage 2 on clean data in both of the runs that reported both.**

| run | stage 1 clean mAP50 | stage 2 clean mAP50 |
|---|---|---|
| v77 | 0.6702 | 0.6458 |
| v78 | 0.6667 | 0.6351 |

Cell 8 picks the winner on the VALIDATION split, which early stopping was
allowed to peek at, and it picked stage 2 both times. On held-out images stage 1
was the better model. That is a 0.025 to 0.032 loss taken at export, on every
run, from a decision rule nobody checked against a clean split.
`zeref824/score-newconv-v79` will say whether v79 makes it three out of three.
Scoring is CPU, so re-checking this costs no quota.

## Round 21: v80 adds the keystone warp, to close the photo-versus-scan gap

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 1, IMGSZ 1280,
    BATCH 4, GPU_BUDGET_H 4.7, stock yolov8m,
    AUG_PRESET "default-perspective"  (perspective=0.0005)

**The only change from v79 is the augmentation**, plus a shorter budget forced
by the 5 h of quota that was available.

Why this knob. v79's own diagnostics measured a scan-minus-photo gap of +0.1638
mAP50 on the clean test split: scan 0.7210, photo 0.5572. ACRA is a tool someone
points a phone at, so the photo number is the one that matters, and it is the
weaker of the two by a wide margin. No ACRA model has ever trained on a keystone
warp, the stretch a rectangle takes on when photographed from an angle:
Roboflow's baked augmentation list has none and Ultralytics defaults
`perspective` to 0.

**How Round 21 is judged, and it is NOT the headline mAP50.** 4.7 h is shorter
than v79's 5.5 h, so v80's headline is not comparable to v79's. The
scan-versus-photo gap IS comparable, because both halves of it come from the
same run on the same 112 images. It is a comparison inside v80.

| v80's own scan-minus-photo gap | what it means |
|---|---|
| clearly under +0.1638 | the keystone warp was the missing augmentation |
| unchanged | the photo gap is about something else: focus, lighting or framing |

### Why 4.7 h and not 5.0

Measured 5 Oct 2026, kernel `zeref824/acra-crashout-probe`: a notebook wrote one
file to `/kaggle/working` and then raised an exception. `kaggle kernels files`
returns **zero rows**. A run that does not finish keeps nothing.

So a session cut off at the quota boundary loses every checkpoint, and there is
nothing for a second account to resume from. Finishing inside the budget is the
only protection that works, which is why the budget is under the quota rather
than equal to it.

`RESUME_FROM` and Cell 5b were added anyway, and they do work: point them at a
mounted run that COMPLETED and Ultralytics continues it from `last.pt` with the
optimiser state, the learning-rate position and the epoch counter intact. What
they cannot do is rescue a run that was killed, because there is no file left.

Making the handoff survive a kill needs the kernel to push `last.pt` to a Kaggle
Dataset while it runs, which needs API credentials inside the kernel under
Add-ons -> Secrets. Not built: it needs a human to add the secret.

### Round 21 result, and a correction to Round 20 (5 Oct 2026)

**v80's keystone warp failed.** `perspective=0.0005` was supposed to close the
scan-versus-photo gap. It did not:

| run | augmentation | scan | photo | gap |
|---|---|---|---|---|
| v79 | default | 0.7210 | 0.5572 | +0.1638 |
| v80 | default + perspective 0.0005 | 0.7242 | 0.5516 | **+0.1725** |

Slightly wider, not narrower. The photo weakness is not a missing keystone
warp, so the knob goes back to 0. Whatever makes a photographed poster harder
is something else: focus, lighting, shadow, or glare.

**ROUND 20'S VERDICT WAS MEASURED ON THE WRONG STAGE, and the correction
matters.** `score-newconv-v79` and a re-read of `score-newconv-v75-v76` give
every clean stage-1 score the project has:

| run | budget | IMGSZ | stage 1 | stage 2 | stage 1 minus stage 2 |
|---|---|---|---|---|---|
| v75 | 11.0 h | 1536 | 0.6745 | 0.6685 | +0.0060 |
| v76 | 11.0 h | 1280 | 0.6674 | **0.6695** | -0.0021 |
| v77 | 11.0 h | 1536 | 0.6702 | 0.6458 | +0.0244 |
| v78 | 11.0 h | 1280 P2 | 0.6667 | 0.6351 | +0.0316 |
| v79 | 5.5 h | 1280 | **0.6752** | 0.6452 | +0.0300 |

Three readings, and all three change what to do next.

**v79's stage 1 is the best clean score in the project, at half the budget.**
0.6752 against v76's 0.6674 stage 1, on 18 epochs versus v76's longer run. So
Round 20's "halving the budget cost 0.034" was a fact about stage 2, not about
learning. On stage 1 the shorter run scored HIGHER. Round 20's conclusion is
withdrawn as stated.

**Stage 1 barely responds to anything this project has changed.** Those five
numbers span **0.0085**, across runs that differed in budget (5.5 h versus
11 h), input size (1280 versus 1536) and architecture (stock versus a P2 head).
Every effect Rounds 15 to 21 measured was an effect on stage 2.

**Stage 2 loses on held-out images, 4 runs out of 5**, by up to 0.032. It wins
on the validation split every time, and the validation split is the one early
stopping is allowed to look at. That is the signature of fitting the
validation set rather than learning.

**And stage 1 has never been allowed to finish.** `STAGE1_SHARE` caps it at
0.30 of the epochs. v79 ran 18, v80 ran 15, and both peaked on their LAST
epoch, still climbing. The best score the project has came from 18 epochs of a
stage that was cut off mid-climb.

`Cell 8` now carries a note recording that its winner rule has been wrong 4
times out of 5.

## Round 22: v81 turns stage 2 off and gives stage 1 the whole budget

    COCO_CONF 0.90, OFFLINE_AUG_MULT 2, TRAIN_SEED 1, IMGSZ 1280,
    BATCH 4, stock yolov8m, AUG_PRESET "default",
    RUN_STAGE2 False, STAGE1_SHARE 1.00, MAX_STAGE1 90, GPU_BUDGET_H 7.0

Pushed to **`johnandreimartinez/acra-train-v81`**, the main account, on its own
weekly quota. Its copy of `acra-mary-andrei-raw` was checked first:
`test/images/` holds exactly 112 files, so it is the same new-convention
dataset, not an older export.

**This is the first genuinely new question since Round 15.** Every run so far
has spent 70% of its epochs on a fine-tune that then gives back 0.03 on
held-out images, while the stage that actually generalises was stopped
mid-climb at 15 to 18 epochs. v81 spends everything on stage 1, up to 90
epochs, with `patience=15` to stop it when it plateaus.

| v81's clean mAP50 | what it means |
|---|---|
| above 0.6752 | stage 2 should be dropped, and the ceiling was never measured |
| about 0.675 | stage 1 plateaus early; the data is the limit, not the schedule |
| below 0.6752 | stage 1 needs stage 2's unfrozen backbone after all, and the fix is stage 2's learning rate, not its removal |

Note the middle row is a real result, not a failure. If 18 epochs and 90 epochs
land in the same place, then no schedule change can help and the remaining
levers are all in the labels: `COCO_CONF` for `exclude-person` at 0.352, the
289 disagreements in `label_suspects.csv`, and more photographs.

### Mechanics added for this round

- `RUN_STAGE2 = False` skips Cell 7 entirely and fills `S2` with stage 1's
  numbers, so Cell 8 and the diagnostics need no special case.
- `STAGE1_SHARE` becomes 1.00 automatically when stage 2 is off.
- `MAX_STAGE1` 35 to 90, because the old cap would have ended the run at about
  1.9 h and left the budget unspent.
- `fit_schedule` floors stage 2 at 10 epochs even when it is off, so the time
  estimate is about 0.8 h conservative. Harmless: stage 1 still gets its full
  90 epochs and the run is expected to finish near 5.9 h of the 7.0 h budget.
