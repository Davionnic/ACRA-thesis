"""
Kaggle notebook script -- ACRA YOLOv8m training, run 3.

Copy each `# %% [Cell N]` block into its own cell of a NEW Kaggle notebook,
in order. Notebook settings before you run anything:

    Accelerator : GPU T4 x2   (the script uses one GPU; two is fine)
    Internet    : On          <- pip needs it; nothing else does
    Data        : the acra-drei-v1 Kaggle Dataset attached

No API key and no Kaggle Secret. The dataset is mounted from /kaggle/input
instead of downloaded from Roboflow, which matters for two reasons: a Secret
can only be created and attached through the web UI (there is no API for it,
so a fresh account cannot be set up from a script), and a mounted copy cannot
change under you the way a Roboflow re-export can.

Launch with Save Version -> "Save & Run All (Commit)". That detaches the run
from your browser tab. A plain "Run All" dies when the tab closes.

Don't hand-name the notebook. Run `make_notebook.py`, which writes a fresh
`notebooks/v<N>/` folder with its own slug, then push that folder:

    python Kaggle/make_notebook.py
    kaggle kernels push -p Kaggle/notebooks/v<N>

One slug per run, never a second version of an existing one -- the Kaggle API
only serves a kernel's latest version, and the earlier run's weights become
unreachable from the CLI (measured; see ~/.claude/KAGGLE-PLATFORM-NOTES.md).


WHAT CHANGED FROM `acra-yolov8m` (2026-05-23), AND WHY
------------------------------------------------------
That run's own logs show Phase 2 ENDED WORSE THAN PHASE 1:

    Phase 1 (30 ep, backbone frozen)  mAP50 0.7658   mAP50-95 0.5334
    Phase 2 (100 ep, full fine-tune)  mAP50 0.7335   mAP50-95 0.5307

and the exported ONNX was Phase 2's weights -- the worse model. Phase 2's
first epoch scored 0.3416, a collapse from 0.7658, and 100 epochs never
climbed back. Three causes, all fixed below:

  1. `warmup_epochs=0` on Phase 2. Unfreezing the backbone and going
     straight to full learning rate shocks weights that Phase 1 spent 30
     epochs protecting.                                  -> warmup_epochs=3
  2. Phase 2's per-class numbers show exclude-person collapsing:
     mAP50 0.769 -> 0.506, recall 0.680 -> 0.419. Thesis Table 3.4 calls it
     2.1% of boxes; the v8 export actually measures 6.1%, in ~19% of images,
     so oversampling is NOT the fix and Cell 4 leaves OVERSAMPLE=1. The
     warmup fix in (1) is what addresses this.
  3. `copy_paste=0.3` was added specifically to fix that underfit and did
     not. Ultralytics implements copy-paste using segmentation masks; a
     detection-only dataset has none, so it is very likely a no-op.
     Cell 4 checks this explicitly instead of trusting it.

And the process fix that matters most: Cell 7 now compares both stages and
keeps whichever actually scored higher, instead of assuming Stage 2 wins.
"""

# %% [Cell 1] Install
# !pip install -q "ultralytics>=8.0,<9" roboflow

# Session start. GPU_BUDGET_H is measured from HERE, not from the training
# cell, because Kaggle's 12 h kill counts from the moment the session begins.
# The budget used to start its clock at Cell 5, which left the install, the
# dataset mount, the COCO person relabel (yolov8m over ~1,250 images) and the
# roi-text filter uncharged -- 20 to 40 minutes that the arithmetic could not
# see. With the budget set to 12 that gap is the difference between finishing
# and being killed mid-export, which is how v27 lost its notebook.
import time as _t0mod
NB_T0 = _t0mod.time()

# %% [Cell 2] Run configuration -- change these here, nowhere else
# No Roboflow call and no API key. The dataset is uploaded to Kaggle as a
# Dataset and mounted read-only under /kaggle/input, which means:
#   - nothing to authenticate, so no Kaggle Secret needed (secrets are a
#     web-UI-only feature -- there is no API to create or attach one)
#   - the run is reproducible: a Roboflow re-export cannot change under you
#   - Internet can stay OFF except for pip
# v24: the CLEANED copy. clean_annotations.py removed 308 of 43,832 boxes
# (0.70%) -- 78 whole-image boxes, sub-pixel slivers, edge-clipped thin boxes
# and same-class duplicates. The whole-image ones matter most: they are what
# taught the model to emit a full-frame rectangle on out-of-domain photos,
# which is a bug seen in production, not a metric nit. Cross-class overlaps and
# thin mid-page boxes were deliberately KEPT -- see that script's bottom notes.
# 2026-09-09, v29: acra-drei-v3-pad -- the ORIGINAL 501 images only, with every
# train/valid box grown 8% (min 2px). This run exists to test one claim, so it
# changes one thing against v17 and nothing else.
#
# The claim: acra-main-v11 is two annotation styles glued together, and mixing
# them is what hurt v21-v24 rather than any training setting. Measured on the
# same dataset, split by which half an image came from:
#
#     class            original 501   new 615
#     exclude-person       12.9%        3.7%
#     roi-color            22.8%       34.9%
#     roi-symbol size      0.241%      0.342%
#
# And measured across models, every combination of two models and two label
# sets on held-out images:
#
#                             drei-v3 labels   main-v11 labels
#     v17 (drei-trained)          0.8205           0.6351
#     v24 (main-v11-trained)      0.6395           0.5860
#
# v17 wins on main-v11's OWN answer key. A model that never saw that dataset
# beats the one trained on it, judged by its own labels -- so the extra 615
# images are not adding signal, they are adding disagreement.
#
# Test split is deliberately UNPADDED, so this is still scored against the same
# ground truth v17 was. Pad the answer key and the number goes up because the
# target got easier.
# v30 is the CONTROL for v29. Same padding, same everything -- the only
# difference is that this one keeps all 1,116 images including the 615 that the
# measurements above say disagree with the first 501. If v29 (501 images) beats
# v30 (1,116 images), the extra data is doing harm and the finding stands on its
# own two runs rather than on an argument.
DATASET_NAME = "acra-mary-andrei-raw"    # Kaggle Dataset slug; make_notebook reads this and
                    # attaches it, so there is one place to change the dataset.
                    # EMPTY STRING = do not attach anything, pull from Roboflow
                    # instead using the settings just below.

# --- Roboflow mode (only used when DATASET_NAME is empty) --------------------
# Downloading at runtime trades the reproducibility guarantee above for not
# having to move a multi-GB zip by hand. The cost is real and worth naming: a
# Roboflow re-export CAN change under you between runs, so two runs are not
# guaranteed to have seen the same data. Cell 4 prints image and per-class box
# counts every run -- when comparing two runs, check those first, or you will
# credit training for a difference that came from the data.
#
# Slugs confirmed from the v1 notebook on the main account, which is the last
# run that pulled from Roboflow rather than a mounted Kaggle Dataset.
# Both None = discover from the key. v1 hardcoded "marys-workspace-t4pli" /
# "acra-thesis-detection" and that now returns "missing permissions" -- the key
# has moved workspaces since May. Set these only to override the search.
ROBOFLOW_WORKSPACE = None
ROBOFLOW_PROJECT   = None
# Versions have BOTH a number and a name. Set the name and Cell 3 resolves it
# to a number, printing every version it found if the name does not match --
# a wrong version number is a silent way to train on last month's data.
ROBOFLOW_VERSION_NAME = "final_datasets-1536x-version"
ROBOFLOW_VERSION      = None   # or pin an int to skip the name lookup entirely
# Secrets are web-UI-only (no API to create one). v1 used this exact label.
ROBOFLOW_SECRET_LABELS = ["ROBOFLOW_API_KEY", "roboflow_api_key", "ROBOFLOW"]

TRAIN_SEED = 1
# v80: held at v79's seed. A seed pair is the next experiment and it is the one
# that would make every past ranking judgeable -- the four clean scores so far
# sit 0.034 apart end to end (0.6695 v76, 0.6458 v77, 0.6357 v79, 0.6351 v78)
# and nobody has measured how far apart two IDENTICAL runs land. But a pair
# needs TWO runs and this is one run, so it waits for a full quota week.
#
# v79: v76's seed, so the ONLY difference from v76 is the training budget.
# v67: every run up to v66 trained on Ultralytics' default seed of 0, so every
# comparison in EXPERIMENT_PLAN.md is one seed against one seed. That is why
# small differences keep getting written off as "inside the noise" without a
# number attached. Re-running a finished config with a different seed measures
# that noise floor once, and every past comparison can then be read against it.
#
# Default stays 0 so every earlier run reproduces exactly.
#
# NOT the same thing as the `seed=0` passed to augment_split below. That one
# seeds the OFFLINE augmenter, which bakes image files to disk, and it must stay
# 0 or the baked copies stop being reproducible. This one seeds the TRAINER:
# weight init, batch shuffling and the live augmentation re-rolled each epoch.

BASE_MODEL = "yolov8m.pt"
PRETRAINED = None   # only used when BASE_MODEL is a .yaml; a .pt carries its own weights
# v78 (history, kept for the reasoning): THE P2 HEAD. Measured on train/
# labels at imgsz 1280, the two weakest
# classes are the two thinnest:
#
#   class            AP50 (v76)   median short side   share under 16 px
#   roi-text           0.8874           27 px              23.4%
#   roi-color          0.9103           43 px              15.8%
#   roi-symbol         0.9869           51 px               7.1%
#   roi-object         0.9753          210 px               0.2%
#
# roi-symbol is SMALLER in area than roi-color and scores 0.0766 higher, so
# this is not about area. It is about the short side. Stock yolov8 predicts on
# strides 8, 16 and 32; a 27 px tall box spans about three cells of the finest
# grid it has. yolov8-p2 adds a stride-4 level, doubling that.
#
# Checked on CPU before spending GPU time: yolov8m-p2 reports strides
# [4, 8, 16, 32], is 25.08M params against yolov8m's 25.90M (it is not a bigger
# model), and 319 of its 581 tensors load from yolov8m.pt by name and shape.
# The backbone transfers; the neck and head start fresh, which is what stage 1
# with freeze=10 is for.
#
# What would overturn it: if roi-text and roi-color do not move, the short side
# is not the bottleneck and the remaining suspect is label consistency on
# exactly those two classes, which are also the two whose rules changed.
# v39/v40: the architecture is now a knob because code/best.pt -- the model John
# says still beats every run on real posters -- is a yolov8n at 640, 3.01M
# params against 25.86M. Its recipe is recorded in its own checkpoint: nano,
# 640, batch 16, freeze=10 for 25 epochs then freeze=0 for 30. These two runs
# put that recipe on the CURRENT padded data instead of the v6 data it was
# trained on, so the only thing changing is the recipe.
# NOTE: the COCO person relabel further down keeps yolov8m deliberately. That
# is stock COCO weights used to FIND people, not our detector -- swapping it to
# nano would quietly make every person label worse in both runs.

IMGSZ = 1280      # v79: v76's size, held fixed. v76 scored best of any run at 1280, so
                  # this run holds it there and changes the budget instead.
                  # compare_models.py reads imgsz back out of the checkpoint,
                  # so every run is scored at its own native size.
                  #
                  # ROUND 1 SCREENING. 640 is ~6x cheaper than 1536 and has
                  # never changed the RANKING in anything measured, only the score,
                  # v30 trained the padded datasets at 640 while v17 trained the
                  # unpadded one at 1536, so their 0.5688 and 0.5458 answer a
                  # question nobody asked -- two variables moved at once and the
                  # comparison to v17's 0.8205 is meaningless. v31 is drei-v3-PAD
                  # at 1536 against v17's drei-v3-unpadded at 1536: padding is
                  # then the only difference left between them.
                  #
                  # MUST match the export's "Fit within" size. Training above the
                  # exported size just upscales already-shrunk JPEGs -- no new
                  # detail, 2.56x the compute for nothing.
                  #
                  # v18 reads the 1536 export at 1280 on purpose. Training BELOW
                  # the export size is safe -- it downscales real pixels, which is
                  # not the same as upscaling ones that were never there. This is
                  # the middle point: boxes 1.25x bigger than at 1024, while batch
                  # stays at 4 so BatchNorm keeps a usable sample. If 1536xbatch4
                  # (v17) will not fit in 15 GB, this one still answers whether
                  # the per-class losses came from batch size or resolution.
BATCH = 4      # v79: back to v76's batch. v78 halved it to 2, but only to fit
               # the P2 head's stride-4 feature map, which is gone again here.
               # 16 fits at 640 on a T4 for both nano and medium. Back to 4 if
                  # IMGSZ goes back to 1536, or the run will OOM.
                  # would OOM on a T4 and would also change a second variable.
                  #
                  # 8 fits at 640 on a T4; at 1024 halve it to 4 or the run dies
                  # with a CUDA OOM partway through (2.56x the activation memory).
                  #
                  # v17: back to 4 AT 1536. Runs v14/v16 changed two things at
                  # once -- resolution 1024->1536 AND batch 4->2 -- so their
                  # per-class losses cannot be blamed on resolution alone.
                  # BatchNorm rescales each layer using the mean/variance of the
                  # images IN THE BATCH; with 2 images that estimate is nearly
                  # noise, and gradient accumulation does not fix it (it fixes
                  # gradients, not the per-batch statistics). ~14 GB at 1536x4 on
                  # a 15 GB T4: tight. Cell 5's 2-epoch probe OOMs in minutes if
                  # it does not fit, not hours in.
# Ceilings, not targets. Cell 5 measures the real per-epoch cost and cuts these
# down to whatever fits GPU_BUDGET_H. Both numbers changed after run v5:
#   stage 1 ended with val loss BELOW train loss (gap -0.007) and its best epoch
#     was 23 of 25 -- textbook underfit, it was still climbing when it ran out.
#   stage 2 peaked at epoch 34 of 75 and then slid 0.7823 -> 0.7645 while the
#     loss gap opened to +0.108. Everything past ~45 was spent going backwards.
MAX_STAGE1 = 90      # v81: 35 -> 90, because with stage 2 off the 35 cap would end
                     # the run at ~1.9 h and leave the budget unspent. Stage 1 has
                     # never gone past 18 epochs, so 90 is a ceiling nobody has
                     # seen the far side of, not a target.
                     # The raw exports hold 893 training images; the old 3x-baked
                  # sets held 2679. Equal epochs would show the model a third of
                  # 0.8138 -- its best run yet. It was cut off mid-climb, and
                  # stage2 inherits stage1's weights, so a better-trained
                  # stage1 should lift both. roi-text is the class that needs
                  # stage2 (unfrozen) most: every run where stage1 won scored
                  # ~0.79 on it, versus 0.871 when stage2 won.
MAX_STAGE2 = 95      # the data, so match SAMPLES SEEN instead: 2679x55 = 147k and
                  # 893x160 = 143k. Live augmentation makes the extra epochs fresh
                  # rolls rather than replays, which is the whole point.
                  # peaked at 34 of 75 and then slid backwards for 40 epochs --
                  # that is what an actual ceiling looks like, and it is why
                  # patience=20 stays on to stop this run if it turns over.

# The binding limit is the WEEKLY GPU QUOTA, not the 12 h session kill.
# Read it with `quota_view().gpu_quota` and use the OBJECT fields -- the raw
# JSON dump has a `minimumTimeAllowed` that reads like a weekly cap and is not
# one. Measured 2026-08-20: both accounts get 30 h, refreshing 2026-08-22.
# Run v4 spent 2.7 h of it (2 probe + 25 + 75 epochs at 1024 on a T4).
# Budget under the cap and let the schedule shrink to fit, never the reverse.
FORCE_EPOCHS = None
# Pins the epoch schedule instead of deriving it from the time probe. Left off
# for v80, which has 5 h of quota and wants the probe to shrink the run to fit.
#
# THIS IS WHAT THE SEED PAIR WILL NEED. v79 realised 18 stage-1 and 44 stage-2
# epochs on the machine it got.
# fit_schedule() divides the remaining budget by a per-epoch cost it measures on
# the machine it got, so the same budget on a slightly slower T4 yields fewer
# epochs. That would make v80 differ from v79 in seed AND length, and the test
# would measure nothing. Pinning the pair makes the seed the only variable.
#
# REQUIRED FOR THE HANDOFF. A resumed run on another account measures its own
# per-epoch cost and would schedule a different total, so the two halves of one
# run would disagree about how long the run is. A pinned number is the same on
# every machine.
#
# Set to None to go back to the probe-derived schedule.

RUN_STAGE2 = False
# v81: STAGE 2 IS OFF, and this is the first genuinely new question in five
# rounds. Measured 5 Oct 2026 on the clean 112-image split, every run that
# scored both stages:
#
#   run   stage1    stage2    stage1 minus stage2
#   v75   0.6745    0.6685    +0.0060
#   v76   0.6674    0.6695    -0.0021
#   v77   0.6702    0.6458    +0.0244
#   v78   0.6667    0.6351    +0.0316
#   v79   0.6752    0.6452    +0.0300
#
# Two things fall out of that table and both point here.
#
# STAGE 1 BARELY MOVES. Those five numbers span 0.0085, across runs that
# differed in budget (5.5 h vs 11 h), input size (1280 vs 1536) and even
# architecture (stock vs a P2 head). Every knob this project has turned lives
# almost entirely in stage 2.
#
# STAGE 2 LOSES ON HELD-OUT IMAGES, 4 runs out of 5. It wins on the validation
# split every time, which is the split early stopping was allowed to look at.
# So the fine-tune is fitting the validation set, not learning.
#
# AND STAGE 1 HAS NEVER BEEN ALLOWED TO FINISH. STAGE1_SHARE caps it at 0.30 of
# the epochs, so v79 ran 18 and v80 ran 15 -- and BOTH peaked on their very last
# epoch, still climbing. The best clean score the project has, v79's stage 1 at
# 0.6752, came from 18 epochs. Nobody has ever given stage 1 a real budget.
#
# This run gives it the whole thing. patience=15 stops it when it plateaus.

RESUME_FROM = None
# v80: set this to a stopped run's mounted output to finish it, e.g.
# "/kaggle/input/acra-train-v80". Cell 5b copies the runs/ tree into
# /kaggle/working and hands the deepest stage with a last.pt to Ultralytics
# with resume=True, which restores the optimiser state, the learning-rate
# position and the epoch counter from inside the checkpoint.
#
# Paths match across accounts because every Kaggle session writes to the same
# /kaggle/working, so a checkpoint made on one account resumes unchanged on the
# other. The kernel must be PUBLIC for the other account to mount its output.

GPU_BUDGET_H = 7.0
# v81: a fresh weekly quota on the main account, so the budget is set by what
# the run needs rather than by what is left. At the ~3.2 min/epoch these runs
# measure, MAX_STAGE1 90 is about 4.8 h of training; 7.0 covers that plus the
# probe, the prep and the 25 min tail with room to spare. patience=15 will
# usually stop it sooner.
#
# v80: sized to FINISH inside the 5 h of quota left, with margin.
#
# Measured 5 Oct 2026, and it is the reason this number is not 5.0. Kernel
# zeref824/acra-crashout-probe wrote one file to /kaggle/working and then raised
# an exception on purpose. `kaggle kernels files` on it returns ZERO rows: a run
# that does not finish keeps NOTHING. So a session cut off at the quota boundary
# loses every checkpoint, and the RESUME_FROM handoff below has nothing to read.
#
# That makes "finish inside the budget" the only reliable protection, not a
# nicety. Cell 5 measures the real per-epoch cost and shrinks the schedule to
# fit, so 4.7 leaves room for the probe, the prep and the 25 min tail reserve.
#
# v79: HALF of v76's budget, and the only change from v76.
#
# WHY THIS IS NOW THE MOST IMPORTANT KNOB. Round 15 measured the epoch budget as
# the dominant term, 0.00038 clean mAP50 per epoch, and every run since has been
# built on that. It was measured on the OLD bench, which we now know contained
# 39 of its 50 images in the training set.
#
# So "more epochs scores higher" may have been measuring MEMORISATION, not
# learning. More passes over an image makes a model better at recalling that
# exact image, and 78% of the bench was exactly those images.
#
# If v79 at half the budget matches or beats v76 on the CLEAN bench, the long
# budget was buying overfitting and every epoch-budget conclusion from Round 15
# onward has to be re-read. If v79 scores clearly lower, the epoch effect is
# real and survives a held-out test.
#
# Half the budget also means half the GPU quota, so this costs little to ask.
# v37/v38: cut from 12 for THIS PAIR ONLY, and the reason is the pairing,
# not the run. Two kernels training at the same time each draw their own
# quota, so a 12 h ceiling twice over wants 24 h. The account had 10 h 39 m
# left, and mary+andrei is about twice the images of drei (621 MB vs 301 MB
# of export), so epochs are slower here than the 2.52 min v17 measured.
# 5.0 x 2 lands at ~10 h: the whole remaining allowance, with both runs
# finishing instead of both dying part-way. Cell 5 still measures the real
# per-epoch cost and shrinks the schedule to fit, so this is a ceiling.
# Put it back to 12 for a single run on drei.
# Set to Kaggle's session kill exactly. This is only safe because the clock now
# starts at NB_T0 in Cell 1 rather than at Cell 5 -- otherwise the install,
# mount, COCO relabel and text filter would sit outside the budget and push the
# real total past 12 h.
#
# For the drei dataset this number does nothing: MAX_STAGE1 70 + MAX_STAGE2 50
# = 120 epochs, and at v17's measured 2.52 min/epoch (1536 x batch 4, 1,203
# images) that is 5.03 h. The epoch caps bind first, so 9 and 12 schedule the
# identical run. It matters only for the TEAM export, which is ~3x the images.
#
# Residual risk worth knowing: at 12.0 the worst case lands on 12 h with no
# margin, and Kaggle kills at 12 h. Both stages set `patience` so they normally
# stop early, and RESERVE_MIN holds back 25 min for the tail -- but if a run
# ever does go the distance, the export is the thing that gets cut. Drop this to
# 11 for a genuinely long run.
#
# The note below is kept for its measurement, which is still the one to plan
# from -- the TEAM export is ~3x the images of the
# drei one (3,600 training vs 1,203). v17 measured 2.52 min/epoch at 1536xbatch4
# on 1,203 images, so expect roughly 7.5 here -- 4.5 h would have bought about
# 32 epochs total across both stages, which is underfit, and an underfit model
# would make the team data look worse than it is. That would ruin the whole
# point of the comparison. Cell 5 still measures the real cost and shrinks the
# schedule to fit, so this is a ceiling, not a reservation. Well under the 12 h
# session kill, and the weekly GPU quota is 30 h.
RESERVE_MIN = 25   # final test val + ONNX export + diagnostics + label mining

MIN_SIDE_PX = 2.0 # a box thinner than this at IMGSZ is a clipping artifact

# --- Real-world robustness augmentation (new in v23) ------------------------
# WHY: v1-v22 passed no geometry augmentation at all, so they inherited
# Ultralytics' defaults -- degrees=0, shear=0, perspective=0. No training image
# was ever rotated or skewed.
#
# NOT because the data was all flat scans -- it was not. Counted by filename:
# acra-drei-v3 (v17's data) is 28% phone photos, acra-team-clean 32%,
# acra-main-v11 39%. The models HAVE seen photographs. What they never saw is
# any *variation* in angle beyond whatever the photographer happened to use.
#
# Measured consequence: feed v17 or v22 a handheld photo of a wall-mounted sign
# and they emit full-image rectangles and boxes hanging off the edge, while the
# same models box a scanned poster cleanly. Box coordinates were checked for
# degenerate geometry on square and non-square inputs and were fine, so it is
# the input, not the code. Whether the trigger is the angle, the glare, or the
# fact that a wall sign is not a printed information sheet is NOT established.
#
# These four knobs address the angle/exposure part, which is the part we can
# act on. Everything not listed keeps the Ultralytics default it has always
# had, so v23 stays comparable with the earlier runs.
# READ THIS BEFORE ADDING KNOBS HERE. The Roboflow export already bakes
# augmentation into the image FILES -- acra-main-v11's README.roboflow.txt says
# each source image became 3 versions with:
#     rotation +/-15 deg, shear +/-5 deg, brightness +/-15%,
#     exposure +/-10%, Gaussian blur 0-2.5px, salt-and-pepper 0.1%,
#     50% horizontal flip
# Anything set here STACKS on top of that. v23 ran with degrees=6.0, shear=2.0
# and hsv_v=0.5 before this was noticed, which is +/-21 deg of rotation and
# double-jittered brightness -- more distortion than intended, not better
# coverage. Those three are removed.
#
# perspective is the exception and the only one kept: Roboflow's list has no
# keystone/perspective warp, and Ultralytics defaults it to 0, so no ACRA model
# has ever seen one. That is the real remaining gap for "photographed at an
# angle", as opposed to "rotated in the plane" which Roboflow covers.
#
# Check README.roboflow.txt of any NEW export before trusting this comment --
# the augmentation list is chosen per Roboflow version and can change.
# ---- augmentation presets -------------------------------------------------
# AUG used to be an empty dict, which does NOT mean "no augmentation" -- it
# means "whatever Ultralytics defaults to", and that is mosaic=1.0, fliplr=0.5,
# scale=0.5, translate=0.1, erasing=0.4. Combined with Roboflow's baked 3x
# export the data was being augmented twice, by two systems neither of which
# knew about the other.
#
# Two of those defaults are wrong for posters specifically:
#   mosaic stitches FOUR images into one collage. A poster is a layout; a
#   collage of four poster quarters teaches the model that unrelated panels sit
#   next to each other, and clips boxes at the seams.
#   fliplr mirrors half the images. Mirrored text never occurs at inference,
#   and roi-text is the most common class in the set.
#
# Prefer exporting from Roboflow with NO augmentation and choosing a preset
# here: live augmentation is re-rolled every epoch, so the model sees far more
# variety than three frozen copies, and an experiment becomes a one-line change
# instead of a new export and upload.
AUG_PRESET = "default"
# v81: back to the Ultralytics defaults. v80 tested perspective=0.0005 and it
# FAILED: the scan-minus-photo gap went from v79's +0.1638 to +0.1725, slightly
# wider rather than narrower (scan 0.7242, photo 0.5516). The keystone warp is
# not what the photo images were missing, so the knob goes back to 0 and the
# photo gap stays open. Do not re-propose it.
#
# v80 kept this comment for the record: THE CHANGE THAT RUN TESTED. v79's diagnostics measured a scan-minus-photo
# gap of +0.1638 mAP50 (scan 0.7210, photo 0.5572) on the clean 112-image test
# split. The model is materially worse on photographs than on scans, which is
# backwards for a tool someone points a phone at.
#
# perspective=0.0005 is the keystone warp -- the stretch a rectangle takes on
# when it is photographed from an angle instead of scanned flat. No ACRA model
# has ever trained on it: Roboflow's baked augmentation list has no warp and
# Ultralytics defaults the knob to 0.
#
# HOW THIS RUN IS JUDGED, and it is not the headline mAP50. The 4.7 h budget is
# shorter than v79's 5.5 h, so v80's headline is not comparable to v79's. The
# scan-vs-photo gap IS comparable, because both numbers come from the same run
# on the same images -- it is a comparison INSIDE v80, not against v79. If the
# gap closes, perspective was the missing augmentation.

_AUG_PRESETS = {
    # exactly what every run up to v40 used (Ultralytics defaults, unstated)
    "default": dict(),
    # nothing at all -- the control that says how much augmentation is worth
    "off": dict(mosaic=0.0, mixup=0.0, copy_paste=0.0, erasing=0.0,
                hsv_h=0.0, hsv_s=0.0, hsv_v=0.0,
                degrees=0.0, translate=0.0, scale=0.0, shear=0.0,
                perspective=0.0, fliplr=0.0, flipud=0.0),
    # colour and exposure only. Geometry untouched, because a poster's geometry
    # is the signal -- panels are axis-aligned rectangles in a grid.
    "photometric": dict(mosaic=0.0, mixup=0.0, copy_paste=0.0, erasing=0.0,
                        hsv_h=0.015, hsv_s=0.7, hsv_v=0.4,
                        degrees=0.0, translate=0.0, scale=0.0, shear=0.0,
                        perspective=0.0, fliplr=0.0, flipud=0.0),
    # the one I would bet on: colour freely, move gently, never mirror, never
    # collage. Keeps a little scale/translate so the model tolerates framing.
    "poster": dict(mosaic=0.0, mixup=0.0, copy_paste=0.0, erasing=0.0,
                   hsv_h=0.015, hsv_s=0.7, hsv_v=0.4,
                   degrees=0.0, translate=0.05, scale=0.2, shear=0.0,
                   perspective=0.0, fliplr=0.0, flipud=0.0),
    # defaults minus the two poster-hostile ones, to attribute the difference
    "no-mosaic-no-flip": dict(mosaic=0.0, fliplr=0.0),
    # v58: mosaic measured as worth ~0.13 mAP50-95 (v41 vs v45) because 893
    # images overfit without it. If more regularisation keeps paying, mixup
    # (blend two images) should too. Everything else stays at the defaults.
    "default-mixup": dict(mixup=0.15),
    # v64: the comment block above names perspective as "the real remaining
    # gap" -- Roboflow's baked list has no keystone warp and Ultralytics
    # defaults it to 0, so no ACRA model has ever seen a poster photographed
    # from an angle. This keeps mosaic (measured worth ~0.13 mAP50-95 at v41 vs
    # v45) and adds ONLY that one knob, so the rough-photo split attributes the
    # difference to perspective and nothing else. 0.0005 is mid-range for
    # Ultralytics, whose own limit is 0.001.
    "default-perspective": dict(perspective=0.0005),
    # reproduces Roboflow's baked geometry LIVE, for a raw (un-augmented) export
    "roboflow-live": dict(mosaic=0.0, mixup=0.0, copy_paste=0.0, erasing=0.0,
                          hsv_h=0.028, hsv_s=0.15, hsv_v=0.4,
                          degrees=15.0, translate=0.0, scale=0.0, shear=5.0,
                          perspective=0.0, fliplr=0.5, flipud=0.0),
}
OFFLINE_AUG_MULT = 2
# Extra BAKED copies per training image, made by augment_offline.py before
# training starts. 0 = off, which is the right default.
#
# Read this before raising it. AUG_PRESET above re-rolls augmentation EVERY
# EPOCH, so 55 epochs already means 55 fresh variants of each image. Baking N
# copies gives you N frozen ones, seen over and over -- strictly less variety
# per epoch. Roboflow's "3x" made exactly that mistake and it is why the raw
# exports beat the 3x ones.
#
# The reason this knob exists anyway: the offline pass does things Ultralytics
# cannot. Perspective (a poster photographed at an angle), lamp glare on paper,
# JPEG recompression, resample softness. Those are the actual conditions the app
# runs in, and no live preset covers them.
#
# If you raise it, CUT THE EPOCHS to match. N copies means each epoch is (1+N)x
# longer, so leaving MAX_STAGE1/2 alone changes augmentation AND training length
# at once and the result tells you nothing about either.
assert OFFLINE_AUG_MULT >= 0
assert AUG_PRESET in _AUG_PRESETS, f"unknown AUG_PRESET {AUG_PRESET!r}"
AUG = dict(_AUG_PRESETS[AUG_PRESET])
print(f"augmentation preset: {AUG_PRESET} -> {AUG or 'ultralytics defaults'}")
# NOT changed, deliberately, so this run isolates the geometry fix:
#   fliplr stays 0.5 even though mirrored text never occurs at inference. It
#   was on for every previous run; turning it off here would mean v23 differs
#   from v22 in two ways and a bad result could not be attributed. Candidate
#   for v24 on its own.
#
# HOW WE CHECK IT: acra-main-v11's test split is itself mixed, so Cell 10 scores
# the photo-named images and the scan-named images SEPARATELY. A model that is
# only good on paper will show a wide gap between those two numbers. One overall
# mAP hides exactly the failure we are trying to fix.

# %% [Cell 3] Locate the mounted dataset
import shutil
import zipfile
from pathlib import Path

OUT = Path("/kaggle/working")
WORK = Path("/kaggle/temp/acra")     # scratch: NOT saved as run output
INPUT = Path("/kaggle/input")

# Attached datasets are NOT reliably at a flat /kaggle/input/<slug>/. One
# measured run mounted at /kaggle/input/datasets/<owner>/<slug>/. So search for
# data.yaml rather than assuming a path, and print the real tree on failure --
# that one line identifies the problem instantly instead of guessing.
def _find_data_yaml(root: Path):
    hits = sorted(root.rglob("data.yaml"))
    return hits


def _download_from_roboflow() -> Path:
    """Pull the dataset with the API key stored as a Kaggle Secret.

    Everything here is designed to fail LOUDLY and EARLY -- before a single
    second of GPU time -- and to print what it actually found when it cannot
    match a name, because guessing at a slug from a stack trace is miserable.
    """
    from kaggle_secrets import UserSecretsClient
    import roboflow

    us = UserSecretsClient()
    key = None
    for lab in ROBOFLOW_SECRET_LABELS:
        try:
            key = us.get_secret(lab)
        except Exception:
            continue
        if key:
            print(f"using Kaggle Secret labelled {lab!r}")
            break
    assert key, (
        "No Roboflow API key found. Tried these Secret labels: "
        f"{ROBOFLOW_SECRET_LABELS}. Add one under Add-ons -> Secrets and make "
        "sure it is ATTACHED to this notebook (creating it is not enough)."
    )

    # Ask the key what it can actually see before assuming anything. v1's slugs
    # were correct in May and are not now -- a key that has been rotated or
    # moved to a different workspace fails with "missing permissions", which
    # reads like an access problem and is really a wrong-name problem.
    import requests
    who = requests.get("https://api.roboflow.com/", params={"api_key": key},
                       timeout=30).json()
    ws_url = (who.get("workspace") or {}).get("url") if isinstance(
        who.get("workspace"), dict) else who.get("workspace")
    print(f"this key's workspace: {ws_url}")

    rf = roboflow.Roboflow(api_key=key)
    ws = rf.workspace(ROBOFLOW_WORKSPACE) if ROBOFLOW_WORKSPACE else rf.workspace()

    def _vnum(v):
        for attr in ("version", "version_number"):
            n = getattr(v, attr, None)
            if n is not None and str(n).isdigit():
                return int(n)
        return int(str(getattr(v, "id", "")).rstrip("/").split("/")[-1])

    def norm(s):
        return "".join(c for c in str(s).lower() if c.isalnum())

    # Walk every project and every version, printing the lot. The version name
    # is distinctive enough to identify the project too, so searching the whole
    # workspace beats trusting a project slug that has already been wrong once.
    pids = [str(p).split("/")[-1] for p in ws.projects()]
    print(f"projects visible to this key: {pids}")
    catalog = []          # (project_id, version_number, version_name)
    for pid in pids:
        try:
            for v in ws.project(pid).versions():
                catalog.append((pid, _vnum(v), str(getattr(v, "name", "") or "")))
        except Exception as exc:
            print(f"    ! could not list versions of {pid}: {exc}")
    print("full version catalog:")
    for pid, n, nm in sorted(catalog):
        print(f"    {pid:<34} v{n:<4} {nm}")
    assert catalog, "This key can see no project versions at all."

    if ROBOFLOW_PROJECT and ROBOFLOW_VERSION:
        pid, vnum = ROBOFLOW_PROJECT, int(ROBOFLOW_VERSION)
    else:
        want = norm(ROBOFLOW_VERSION_NAME)
        hit = [c for c in catalog if norm(c[2]) == want] or \
              [c for c in catalog if want and want in norm(c[2])] or \
              [c for c in catalog if norm(c[2]) and norm(c[2]) in want]
        assert hit, (
            f"No version named {ROBOFLOW_VERSION_NAME!r} anywhere in this "
            "workspace. The catalog above is everything the key can see -- pick "
            "the right row and set ROBOFLOW_PROJECT + ROBOFLOW_VERSION directly."
        )
        pid, vnum, vname = sorted(hit)[-1]
        print(f"matched version name {vname!r}")
    print(f"-> project {pid}, version {vnum}")

    dest = WORK / "rf"
    dest.parent.mkdir(parents=True, exist_ok=True)
    ds = ws.project(pid).version(vnum).download(
        "yolov8", location=str(dest), overwrite=True)
    print(f"downloaded to {ds.location}")
    return Path(ds.location)


if not DATASET_NAME:
    hits = _find_data_yaml(_download_from_roboflow())
    assert hits, "Roboflow download finished but produced no data.yaml."
else:
    hits = _find_data_yaml(INPUT)

if not hits:
    # Kaggle sometimes keeps an uploaded .zip as a file instead of expanding it.
    zips = sorted(INPUT.rglob("*.zip"))
    assert zips, (
        "No data.yaml and no .zip anywhere under /kaggle/input. "
        "Is the dataset actually attached? Tree: "
        + " | ".join(str(q) for q in sorted(INPUT.rglob("*"))[:40])
    )
    assert len(zips) == 1, f"expected exactly one zip, found {len(zips)}: {zips}"
    WORK.mkdir(parents=True, exist_ok=True)
    print(f"unzipping {zips[0].name} ({zips[0].stat().st_size/1e6:.0f} MB) -> {WORK}")
    with zipfile.ZipFile(zips[0]) as z:
        z.extractall(WORK)
    hits = _find_data_yaml(WORK)

assert len(hits) == 1, (
    f"expected exactly ONE data.yaml, found {len(hits)}: {hits}. "
    "An unscoped match across two mounted sources is how a run silently trains "
    "on the wrong dataset."
)
SRC_ROOT = hits[0].parent

# Cell 4 REWRITES label files (polygon repair, sliver drop). /kaggle/input is
# read-only, so copy to scratch first -- otherwise the repair raises OSError
# after the download has already cost you minutes.
DATA_ROOT = WORK / "ds"
if not (DATA_ROOT / "data.yaml").exists():
    print(f"copying {SRC_ROOT} -> {DATA_ROOT} (labels get rewritten, input is read-only)")
    shutil.copytree(SRC_ROOT, DATA_ROOT, dirs_exist_ok=True)
DATA_YAML = DATA_ROOT / "data.yaml"

# Roboflow writes RELATIVE paths ("../train/images") that resolve against the
# yaml's own folder. After a copy that still works, but make it absolute so a
# different working directory cannot break it.
import yaml as _y
_c = _y.safe_load(DATA_YAML.read_text())
for k, sub in (("train", "train"), ("val", "valid"), ("test", "test")):
    if (DATA_ROOT / sub / "images").exists():
        _c[k] = str(DATA_ROOT / sub / "images")
DATA_YAML.write_text(_y.safe_dump(_c, sort_keys=False))

print(f"dataset: {DATA_ROOT}   imgsz={IMGSZ} batch={BATCH}")
print(DATA_YAML.read_text())

# %% [Cell 3b] Offline augmentation (no-op unless OFFLINE_AUG_MULT > 0)
# The body of Kaggle/augment_offline.py is pasted in here by make_notebook.py,
# so the script on disk stays the single source of truth and its tests still
# cover exactly what runs on Kaggle.
# INLINE-FILE: augment_offline.py

if OFFLINE_AUG_MULT:
    _aug_root = WORK / "ds_aug"
    if not (_aug_root / "train" / "images").exists():
        print(f"baking {OFFLINE_AUG_MULT} extra copies per training image")
        _st = augment_split(DATA_ROOT / "train", _aug_root / "train", OFFLINE_AUG_MULT, seed=0)
        for _sp in ("valid", "test"):
            if (DATA_ROOT / _sp).is_dir():
                augment_split(DATA_ROOT / _sp, _aug_root / _sp, 0, seed=0)
        shutil.copy2(DATA_YAML, _aug_root / "data.yaml")
        _want = _st["originals"] * (1 + OFFLINE_AUG_MULT)
        _got = len(list((_aug_root / "train" / "images").iterdir()))
        assert _got == _want, f"expected {_want} augmented train images, got {_got}"
        print(f"  {_st['originals']} -> {_got} train images, "
              f"{_st['boxes_dropped']} boxes dropped for warping out of frame")
    # Everything downstream reads DATA_ROOT, so pointing it here is the whole
    # switch -- the checks, oversampling and training all follow automatically.
    DATA_ROOT = _aug_root
    DATA_YAML = DATA_ROOT / "data.yaml"
    _c = _y.safe_load(DATA_YAML.read_text())
    for _k, _sub in (("train", "train"), ("val", "valid"), ("test", "test")):
        if (DATA_ROOT / _sub / "images").exists():
            _c[_k] = str(DATA_ROOT / _sub / "images")
    DATA_YAML.write_text(_y.safe_dump(_c))
    print(f"training on the augmented copy: {DATA_ROOT}")
else:
    print("OFFLINE_AUG_MULT = 0 -- live augmentation only (the usual case)")

# %% [Cell 4] Dataset checks + rare-class oversampling
# Everything here is cheap and runs BEFORE any GPU time is spent.
import hashlib
import json
import shutil
from collections import Counter

import yaml
from PIL import Image

EXPECTED_CLASSES = ["roi-object", "roi-text", "roi-color", "roi-symbol", "exclude-person"]

_cfg = yaml.safe_load(DATA_YAML.read_text())
_names = _cfg.get("names")
if isinstance(_names, dict):
    _names = [_names[i] for i in sorted(_names, key=int)]

# nc must match the names list -- a mismatch means a hand-edited data.yaml and
# every class id after the gap is wrong.
_nc = _cfg.get("nc")
assert _nc == len(_names), (
    f"nc={_nc} but {len(_names)} names: {_names}")

# Two shapes are legitimate: the full 5-class export, or the 1-class
# person-only build (acra-person-only, from build_person.py) which exists
# because exclude-person stalls at 0.561 while four other classes compete
# for the same pixels. Anything else is a bad export -- stop before the GPU.
if len(_names) == 1:
    assert _names == ["exclude-person"], f"1-class export must be person: {_names}"
else:
    # Only the five NAMES are fixed. Roboflow chooses the ORDER, and its Classes
    # tab shows a different order than the exported data.yaml (which is
    # alphabetical -- verified by reading acra_medium_v7_best.onnx's metadata).
    # Whatever order the export uses gets baked into the weights and read back at
    # inference, so comparing the sequence here is a false alarm waiting to happen.
    assert sorted(_names) == sorted(EXPECTED_CLASSES), (
        f"Class NAME mismatch (order is fine, names are not).\n"
        f"  expected: {sorted(EXPECTED_CLASSES)}\n  got:      {sorted(_names)}\n"
        "Check Roboflow's class list for a stray capital or missing hyphen -- that "
        "silently creates a 6th ghost class instead of merging into an existing one."
    )
print("Class order in THIS export (baked into the weights):", _names)
PERSON_ID = _names.index("exclude-person")


def read_boxes(lbl: Path, repair: bool = False):
    """Parse a YOLO label file. Returns [("OK", (c,x,y,w,h)) | ("BAD", msg), ...].

    With repair=True, a polygon row (class + an even list of x,y points, so >5
    values) is converted to its enclosing box and the file is rewritten.
    Ultralytics refuses any file that mixes polygon and box rows -- it logs
    "labels mix segment and detection rows" and drops the image entirely, so
    a handful of stray polygon annotations silently costs you those images.
    """
    out, fixed, rows = [], False, []
    for i, line in enumerate(lbl.read_text().split("\n"), 1):
        parts = line.split()
        if not parts:
            continue
        if len(parts) > 5 and len(parts) % 2 == 1:
            # class + (x,y) pairs -> a polygon drawn with Roboflow's polygon
            # tool instead of the box tool.
            try:
                xs = [float(v) for v in parts[1::2]]
                ys = [float(v) for v in parts[2::2]]
            except ValueError:
                out.append(("BAD", f"{lbl.name}:{i} unparseable polygon"))
                continue
            if repair:
                x0, x1_, y0, y1_ = min(xs), max(xs), min(ys), max(ys)
                parts = [parts[0], f"{(x0+x1_)/2:.6f}", f"{(y0+y1_)/2:.6f}",
                         f"{x1_-x0:.6f}", f"{y1_-y0:.6f}"]
                fixed = True
            else:
                out.append(("BAD", f"{lbl.name}:{i} polygon row ({len(parts)} values) "
                                   "-- ultralytics will drop this whole image"))
                continue
        if len(parts) != 5:
            out.append(("BAD", f"{lbl.name}:{i} has {len(parts)} values, not 5"))
            continue
        rows.append(" ".join(parts))
        c, x, y, w, h = parts
        try:
            c, x, y, w, h = int(c), float(x), float(y), float(w), float(h)
        except ValueError:
            out.append(("BAD", f"{lbl.name}:{i} non-numeric"))
            continue
        if not 0 <= c < 5:
            out.append(("BAD", f"{lbl.name}:{i} class {c} out of range"))
        elif w <= 0 or h <= 0:
            out.append(("BAD", f"{lbl.name}:{i} zero-area box"))
        elif not all(0.0 <= v <= 1.0 for v in (x, y, w, h)):
            out.append(("BAD", f"{lbl.name}:{i} coord outside [0,1]"))
        elif min(w, h) * IMGSZ < MIN_SIDE_PX:
            # A hairline. Two causes, measured on the v8 export -- 43 boxes
            # with a side under 2px, of which:
            #   25  sit hard against the frame border, train split only.
            #       Roboflow does not delete a box that rotation/shear pushed
            #       off-frame, it CLIPS it, leaving a sub-pixel remnant. Made
            #       at export time, so nothing to fix in Roboflow.
            #   18  sit mid-image, or live in valid/test which Roboflow never
            #       augments. Those are stray clicks in the annotation and ARE
            #       worth deleting at source (see dataset/SLIVER_SOURCES.md).
            # Either way, thinner than the 8px anchor spacing means YOLO
            # assigns them no anchor point and they train on nothing.
            if repair:
                rows.pop()          # this row was appended at the top of the loop
                fixed = True
                out.append(("DROP", f"{lbl.name}:{i} sliver "
                                    f"{w*IMGSZ:.2f}x{h*IMGSZ:.2f}px dropped"))
            else:
                # valid/test are the scoreboard. Never quietly delete a box you
                # are about to be graded on -- that inflates mAP for free. Count
                # it, report it, keep it.
                out.append(("THIN", f"{lbl.name}:{i} sliver "
                                    f"{w*IMGSZ:.2f}x{h*IMGSZ:.2f}px KEPT (graded split)"))
                out.append(("OK", (c, x, y, w, h)))
        else:
            out.append(("OK", (c, x, y, w, h)))
    if repair and fixed:
        lbl.write_text("\n".join(rows) + "\n")
    return out


report = {"splits": {}, "problems": []}
hashes = {}          # md5 -> "split/filename", spans ALL splits on purpose
tiny = wide = dropped_slivers = kept_slivers = 0

for split in ("train", "valid", "test"):
    img_dir, lbl_dir = DATA_ROOT / split / "images", DATA_ROOT / split / "labels"
    if not img_dir.exists():
        continue
    imgs = sorted(img_dir.iterdir())
    lbls = {p.stem: p for p in lbl_dir.glob("*.txt")}
    counts, n_boxes, empty = Counter(), 0, 0

    for img in imgs:
        digest = hashlib.md5(img.read_bytes()).hexdigest()
        if digest in hashes:
            prev = hashes[digest]
            # Same picture in two different splits = leakage. The model trains
            # on it, then gets graded on it, and your mAP reads high for a
            # reason that has nothing to do with how good the model is.
            tag = "LEAK ACROSS SPLITS" if prev.split("/")[0] != split else "duplicate"
            report["problems"].append(f"{tag}: {split}/{img.name} == {prev}")
        else:
            hashes[digest] = f"{split}/{img.name}"
        try:
            with Image.open(img) as im:
                im.verify()
        except Exception as e:
            report["problems"].append(f"CORRUPT: {split}/{img.name}: {e}")
        if img.stem not in lbls:
            report["problems"].append(f"ORPHAN IMAGE (no label): {split}/{img.name}")

    for stem, lbl in lbls.items():
        # repair only the training split -- valid/test stay exactly as exported
        rows = read_boxes(lbl, repair=(split == "train"))
        good = [r[1] for r in rows if r[0] == "OK"]
        # Keep the BAD tag ON the message. Storing only the message meant the
        # hard-stop filter below matched nothing and the run sailed past five
        # malformed files it was supposed to stop for.
        report["problems"].extend(f"BAD: {split}/{r[1]}" for r in rows if r[0] == "BAD")
        report["problems"].extend(f"SLIVER: {split}/{r[1]}"
                                  for r in rows if r[0] in ("DROP", "THIN"))
        dropped_slivers += sum(1 for r in rows if r[0] == "DROP")
        kept_slivers += sum(1 for r in rows if r[0] == "THIN")
        if not good:
            empty += 1
        # Same box drawn twice. Ultralytics silently dedupes these ("N duplicate
        # labels removed"), so they never break training -- but a pile of them
        # means the annotation pass was double-clicking, which is worth knowing.
        dupe_boxes = len(good) - len({tuple(g) for g in good})
        if dupe_boxes:
            report["problems"].append(f"DUPE-BOX: {split}/{lbl.name} has {dupe_boxes} "
                                      "identical box(es) drawn twice")
        for c, x, y, w, h in good:
            counts[_names[c]] += 1
            n_boxes += 1
            if w * h > 0.90:
                wide += 1          # box covers >90% of frame: usually a slipped drag
            if min(w, h) * IMGSZ < 8:
                tiny += 1          # under 8px AT IMGSZ -- below the anchor spacing,
                                   # so YOLO struggles to assign it anything

    report["splits"][split] = {
        "images": len(imgs), "labels": len(lbls), "boxes": n_boxes,
        "empty_labels": empty, "per_class": dict(counts),
    }
    print(f"[{split}] {len(imgs)} imgs, {n_boxes} boxes, {empty} empty  {dict(counts)}")

print(f"\nsuspicious boxes -- {wide} cover >90% of frame, {tiny} under 8px at {IMGSZ}")
print(f"slivers (<{MIN_SIDE_PX}px on the short side) -- "
      f"{dropped_slivers} dropped from train, {kept_slivers} kept in valid/test")
print(f"problems found: {len(report['problems'])}")
for p in report["problems"][:20]:
    print("  ", p)

(OUT / "dataset_report.json").write_text(json.dumps(report, indent=2))

leaks = [p for p in report["problems"] if p.startswith("LEAK")]
dupes = [p for p in report["problems"] if p.startswith("DUPE-BOX")]
hard = [p for p in report["problems"]
        if p.startswith(("BAD:", "CORRUPT:", "ORPHAN IMAGE"))]
print(f"\n{len(dupes)} label files contain a box drawn twice (ultralytics dedupes "
      "these itself -- not fatal, but a sign of double-clicking while annotating)")
assert not leaks, f"{len(leaks)} images appear in two splits -- fix in Roboflow first"
assert not hard, f"{len(hard)} hard problems -- see dataset_report.json:\n" + "\n".join(hard[:10])

# --- how much of this is actually a segmentation dataset? ------------------
# Ultralytics' copy-paste augmentation pastes object *masks*, so it needs
# polygon labels. Any file that MIXES polygon rows with box rows is refused
# outright ("labels mix segment and detection rows") and the image is dropped.
# The repair pass above converts stray polygons to their enclosing box, so this
# should now read 0 on train.
seg = {sp: sum(1 for p in (DATA_ROOT / sp / "labels").glob("*.txt")
               for ln in p.read_text().split("\n") if len(ln.split()) > 5)
       for sp in ("train", "valid", "test")}
print(f"\npolygon rows remaining: {seg}")
print("  train should be 0 after the repair pass. Any polygons left in "
      "valid/test just mean those images get skipped at evaluation.")
print("  Either way this is a box dataset, so copy_paste stays off.")

# --- oversample the rare class --------------------------------------------
# OFF by default (1 = no copies), and here is why that changed.
#
# On the OLD dataset exclude-person was 2.1% of boxes and Phase 2 destroyed it
# (mAP50 0.769 -> 0.506). On THIS dataset it is 6.1% of boxes and appears in
# roughly 19% of training images -- not rare any more.
#
# And the method has a side effect worth naming: duplicating an image
# duplicates EVERY box in it, not just the person. Tripling ~670 images drags
# roi-text, roi-symbol and the rest along with it and quietly reshapes the
# whole class balance. With the class no longer rare, that cost outweighs the
# benefit, and the real fix for last run's collapse is the warmup in Cell 7.
#
# Turn this to 2 only if the diagnostics report exclude-person recall under
# 0.60, and change one thing at a time so you know which fix did the work.
#
# 2026-08-20: MEASURED, and the answer is no. v8 and v9 are the same dataset
# and the same settings except this value (v9 added +1351 copies, v8 +0), so
# the difference is oversampling and nothing else:
#
#   exclude-person mAP50   0.561 (off)  ->  0.435 (2x)   WORSE
#   roi-text               0.579        ->  0.653        better
#   roi-object             0.734        ->  0.788        better
#   overall mAP50          0.635        ->  0.637        flat
#
# It helped every class except the one it was for. The side effect named above
# is why: the 1351 person images are magazine pages dense with text and
# symbols, so doubling them added far more text boxes than person boxes and
# shifted the balance AWAY from the rare class. Leave this at 1. If you need
# the person class specifically, fix its labels (see acra-team-coco), do not
# duplicate whole images.
OVERSAMPLE = 1
tr_img, tr_lbl = DATA_ROOT / "train" / "images", DATA_ROOT / "train" / "labels"
have_person = [p for p in tr_lbl.glob("*.txt")
               if "_dup" not in p.stem      # re-running this cell must not copy the copies
               and any(ln.split() and ln.split()[0] == str(PERSON_ID)
                       for ln in p.read_text().split("\n"))]
for stale in list(tr_img.glob("*_dup*")) + list(tr_lbl.glob("*_dup*")):
    stale.unlink()                          # clear last pass, so the count stays exact
made = 0
for lbl in have_person:
    src_img = next((q for q in tr_img.glob(lbl.stem + ".*")), None)
    if src_img is None:
        continue
    for k in range(1, OVERSAMPLE):
        shutil.copy(src_img, tr_img / f"{lbl.stem}_dup{k}{src_img.suffix}")
        shutil.copy(lbl, tr_lbl / f"{lbl.stem}_dup{k}.txt")
        made += 1
print(f"\noversampled exclude-person: {len(have_person)} source images -> +{made} copies")
print(f"train images now: {len(list(tr_img.iterdir()))}")

# %% [Cell 45] Rebuild exclude-person with COCO, then re-oversample
# WHY THIS EXISTS. v21 trained on this dataset at 1536 and scored exclude-person
# mAP50 0.255 -- less than half the thesis floor of 0.50 -- with precision 0.414
# and recall 0.303. It both misses real people and fires where there are none.
# The four other classes all improved at 1536, so this is not a resolution
# problem; the hand-drawn person labels are simply inconsistent.
#
# Stock yolov8m knows `person` from ~262,000 labelled COCO instances. The
# hand-drawn class here has a few thousand and at least two annotators who
# disagreed. So take the UNION: every human box is kept, every confident COCO
# person is added, and overlapping ones are merged into the region that holds
# them. Nothing an annotator marked is thrown away.
#
# Measured on the 640 export previously: 0.139 -> 0.561 mAP50 from this step
# alone. The other four classes are never touched.
RELABEL_PERSON = True
COCO_CONF = 0.90          # v52 lowered this to 0.15. Measured 15 Sep: exclude-person
                          # is v47's weak class by a mile -- 0.693 on clean bench
                          # while every ROI class clears 0.87, and it is the only
                          # class whose labels a machine wrote. A confidence floor
                          # that is too high means the relabel simply MISSED
                          # people, and a missing label trains the model that a
                          # person is background. 0.25 produced 0.561; lower finds more people
                          # but starts drawing boxes around illustrated figures

MERGE_PERSON_GROUPS = False
# Whether touching person boxes collapse into one panel. This used to be on with
# no way to turn it off, and it is why exclude-person looked broken.
#
# What it does: _union(gap=0.35) takes 134 people in a group photo and writes ONE
# box around the lot. The model then learns to predict one panel. Graded against
# the hand-drawn answer key, which wants 134 separate boxes, that correct panel
# matches nothing -- v29 scored 0.0099 and v31 0.0226 on this class.
#
# Models trained WITHOUT the merge, on the same bench: v17 0.7670, v27 0.6080.
# So this switch alone is worth roughly +0.7 AP on exclude-person, and about
# +0.13 on the overall mAP50 once it is averaged across the five classes.
#
# The merge is not stupid -- ACRA protects pixels, not people, and one panel
# covers the gaps between bodies that tight boxes miss (measured: the merged
# v29 still protected 93.7% of person pixels). But a training target the metric
# cannot see is a target nobody can defend in a viva. Protect the whole panel at
# INFERENCE instead: segmentation.py:250 already ORs every person box into one
# mask, so the panel comes back for free without corrupting the score.
COCO_DEDUP_IOU = 0.45     # a COCO box overlapping a hand-drawn one this much is
                          # the same person twice -- keep the human's version

if RELABEL_PERSON:
    from PIL import Image as _PILImage
    from ultralytics import YOLO as _YOLO

    _coco = _YOLO("yolov8m.pt")       # stock COCO weights; class 0 is `person`

    def _union(boxes, gap=0.35):
        """Merge boxes that touch or nearly touch; one box per group.

        `gap` is slack as a fraction of the larger box. Two people standing
        shoulder to shoulder do not overlap, but they are plainly in the same
        photo -- the slack is what turns a row of little face boxes into the
        one panel the re-encoder actually has to protect.
        """
        n = len(boxes)
        parent = list(range(n))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        for i in range(n):
            for j in range(i + 1, n):
                a, b = boxes[i], boxes[j]
                sw = gap * max(a[2] - a[0], b[2] - b[0])
                sh = gap * max(a[3] - a[1], b[3] - b[1])
                if (a[0] - sw < b[2] and b[0] - sw < a[2]
                        and a[1] - sh < b[3] and b[1] - sh < a[3]):
                    parent[find(i)] = find(j)
        groups = {}
        for i in range(n):
            groups.setdefault(find(i), []).append(boxes[i])
        return [(min(b[0] for b in g), min(b[1] for b in g),
                 max(b[2] for b in g), max(b[3] for b in g)) for g in groups.values()]

    def _iou(a, b):
        """Overlap area over combined area. 0 = disjoint, 1 = identical."""
        ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
        ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
        iw, ih = max(0.0, ix2 - ix1), max(0.0, iy2 - iy1)
        inter = iw * ih
        ua = (a[2]-a[0])*(a[3]-a[1]) + (b[2]-b[0])*(b[3]-b[1]) - inter
        return inter / ua if ua > 0 else 0.0

    def _pad(b, W, H, f=0.04):
        """Breathing room -- a face box usually clips hair and shoulders."""
        w, h = b[2] - b[0], b[3] - b[1]
        return (max(0.0, b[0] - w * f), max(0.0, b[1] - h * f),
                min(float(W), b[2] + w * f), min(float(H), b[3] + h * f))

    # TEST IS DELIBERATELY EXCLUDED. It used to be in this list, and that made
    # every run grade itself against an answer key it had just rewritten.
    #
    # Measured on v29: the relabel merged the test split's 304 hand-drawn person
    # boxes down to 70 panels, the run reported exclude-person mAP50 0.537
    # against those, and the same weights scored 0.0099 against the untouched
    # ground truth in Kaggle/bench. Re-merging the bench labels the same way
    # moved it to 0.3027 -- a 30x swing from the answer key alone, with the
    # other four classes identical to four decimals. None of it was the model.
    #
    # Merging IS the right training target: ACRA needs one protected panel over
    # a group photo, not 134 faces. But the target belongs in train and valid
    # only. Score against what a human drew, or the number means nothing.
    _imgs = sorted(p for sp in ("train", "valid")
                   for p in (DATA_ROOT / sp / "images").glob("*.*")
                   if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
    print(f"relabelling exclude-person across {len(_imgs):,} images "
          f"(conf {COCO_CONF}) -- other classes untouched")

    _st = dict(human=0, coco=0, written=0, gained=0, still_empty=0, dup=0)
    for _n, _ip in enumerate(_imgs, 1):
        _lp = _ip.parent.parent / "labels" / (_ip.stem + ".txt")
        _W, _H = _PILImage.open(_ip).size
        _others, _humans = [], []
        if _lp.exists():
            for _ln in _lp.read_text().split("\n"):
                _f = _ln.split()
                if len(_f) != 5:
                    continue
                _c = int(_f[0]); _x, _y, _w, _h = (float(v) for v in _f[1:])
                if _c == PERSON_ID:
                    _humans.append(((_x - _w / 2) * _W, (_y - _h / 2) * _H,
                                    (_x + _w / 2) * _W, (_y + _h / 2) * _H))
                else:
                    _others.append(_ln.strip())

        _res = _coco.predict(str(_ip), conf=COCO_CONF, classes=[0],
                             verbose=False, imgsz=640)[0]
        _machine = [tuple(map(float, b)) for b in _res.boxes.xyxy.cpu().numpy()]
        if MERGE_PERSON_GROUPS:
            _merged = _union([_pad(b, _W, _H) for b in _humans + _machine])
        else:
            # Every hand-drawn box survives exactly as drawn. COCO only fills
            # gaps: a detection sitting on someone an annotator already marked
            # is the same person twice, so it is dropped rather than stacked.
            _merged = [_pad(b, _W, _H) for b in _humans]
            for _mb in _machine:
                _pb = _pad(_mb, _W, _H)
                if all(_iou(_pb, _kb) < COCO_DEDUP_IOU for _kb in _merged):
                    _merged.append(_pb)
                else:
                    _st["dup"] += 1

        _st["human"] += len(_humans); _st["coco"] += len(_machine)
        _st["written"] += len(_merged)
        if not _humans and _merged:
            _st["gained"] += 1
        if not _humans and not _merged:
            _st["still_empty"] += 1

        _rows = list(_others)
        for _x1, _y1, _x2, _y2 in _merged:
            _cx, _cy = (_x1 + _x2) / 2 / _W, (_y1 + _y2) / 2 / _H
            _bw, _bh = (_x2 - _x1) / _W, (_y2 - _y1) / _H
            if _bw <= 0 or _bh <= 0 or min(_bw * _W, _bh * _H) < MIN_SIDE_PX:
                continue
            _rows.append(f"{PERSON_ID} {_cx:.6f} {_cy:.6f} {_bw:.6f} {_bh:.6f}")
        _lp.write_text("\n".join(_rows) + ("\n" if _rows else ""))
        if _n % 500 == 0:
            print(f"    {_n}/{len(_imgs)}")

    print("\n--- relabel summary ---")
    print(f"  hand-drawn person boxes read  {_st['human']:,}")
    print(f"  COCO person detections added  {_st['coco']:,}")
    print(f"  region boxes written          {_st['written']:,}")
    print(f"  images that gained a person   {_st['gained']:,}")
    print(f"  images still with no people   {_st['still_empty']:,}")
    print(f"  COCO boxes dropped as dupes   {_st['dup']:,}")
    print(f"  group merge                   "
          f"{'ON - one panel per photo' if MERGE_PERSON_GROUPS else 'OFF - one box per person'}")
    print("\nOVERSAMPLE is 1, so Cell 4 made no duplicate copies and there is no")
    print("stale-label ordering problem. If you ever raise it, move this cell")
    print("ABOVE the oversampling block -- otherwise it picks which images to")
    print("duplicate using person labels this cell is about to replace.")

# %% [Cell 4c] Drop roi-text boxes whose glyphs are black, white or grey
#
# WHY: the annotation rule is "only mark text that is not black or white",
# because black-on-white body copy is never a CVD problem -- a dichromat reads
# it exactly as anyone else does. Coloured text is the problem. But the older
# half of the data was annotated before that rule, so the class currently mixes
# both, and the model spends capacity learning that plain paragraphs are
# roi-text. This applies the rule to the pixels instead of re-annotating 1,100
# images by hand.
#
# WHY IT RUNS ON TEST TOO, when the person relabel deliberately does not: that
# one used a MODEL to invent boxes and changed how many boxes one object gets,
# so it rewrote the answer key with guesses. This deletes boxes by measuring the
# actual pixels an annotator was looking at, and applies one definition to every
# split. Under the new definition a black-text box is simply a wrong label, in
# train and in test alike. Filtering only train would recreate exactly the
# mismatch that made exclude-person read 0.0099.
#
# CONSEQUENCE, say it out loud in the write-up: roi-text now means "coloured
# text". Its AP is no longer comparable with v17/v27/v29/v31, which were scored
# on a class that included black-and-white text. Everything else still is.
#
# HOW THE MEASUREMENT WORKS: saturation is the "how much colour" axis -- 0 is
# grey at any brightness, 255 a pure hue. Measuring the whole crop does not
# work: these are posters, the panel behind the text is itself brightly
# coloured, and a first attempt returned 215/255 for almost every box, old and
# new alike. That was the background talking. So find the ink first -- ink is
# whatever sits furthest from the crop's usual brightness, which catches dark
# text on light paper and light text on dark paper in one rule -- then ask how
# colourful only those pixels are.
DROP_MONO_TEXT = True
MONO_SAT_THRESH = 60.0    # median ink saturation below this = black/white/grey
MONO_INK_PCT = 75.0       # how much of the brightness tail counts as ink
MONO_MIN_PX = 3           # smaller than this and there is nothing to measure

if DROP_MONO_TEXT:
    # numpy is not imported until Cell 5; this cell runs before it.
    import numpy as np
    from PIL import Image as _PILImg2

    _TEXT_ID = _names.index("roi-text")

    def _ink_is_grey(_im, _cx, _cy, _w, _h):
        _W, _H = _im.size
        _x1 = max(0, int((_cx - _w / 2) * _W)); _x2 = min(_W, int((_cx + _w / 2) * _W))
        _y1 = max(0, int((_cy - _h / 2) * _H)); _y2 = min(_H, int((_cy + _h / 2) * _H))
        if _x2 - _x1 < MONO_MIN_PX or _y2 - _y1 < MONO_MIN_PX:
            return False                      # too small to judge -- keep it
        _hsv = np.asarray(_im.crop((_x1, _y1, _x2, _y2)).convert("HSV"))
        _sat = _hsv[:, :, 1].astype(np.float32)
        _val = _hsv[:, :, 2].astype(np.float32)
        _dist = np.abs(_val - np.median(_val))
        _ink = _dist >= np.percentile(_dist, MONO_INK_PCT)
        if not _ink.any():
            return False
        return float(np.median(_sat[_ink])) < MONO_SAT_THRESH

    _tstat = {sp: [0, 0] for sp in ("train", "valid", "test")}   # [kept, dropped]
    for _sp in ("train", "valid", "test"):
        _idir = DATA_ROOT / _sp / "images"
        if not _idir.is_dir():
            continue
        for _ip in sorted(_idir.glob("*.*")):
            if _ip.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            _lp = _ip.parent.parent / "labels" / (_ip.stem + ".txt")
            if not _lp.exists():
                continue
            _lines = _lp.read_text().splitlines()
            if not any(_l.split() and int(_l.split()[0]) == _TEXT_ID
                       for _l in _lines):
                continue                      # no text here, do not open the image
            with _PILImg2.open(_ip) as _raw:
                _rgb = _raw.convert("RGB")
                _out = []
                for _l in _lines:
                    _f = _l.split()
                    if len(_f) < 5:
                        continue
                    if int(_f[0]) != _TEXT_ID:
                        _out.append(_l.strip())
                        continue
                    _c = [float(v) for v in _f[1:5]]
                    if _ink_is_grey(_rgb, *_c):
                        _tstat[_sp][1] += 1
                    else:
                        _tstat[_sp][0] += 1
                        _out.append(_l.strip())
            _lp.write_text("\n".join(_out) + ("\n" if _out else ""))

    print("\n--- roi-text monochrome filter ---")
    for _sp, (_k, _d) in _tstat.items():
        _tot = _k + _d
        _pct = (_d / _tot * 100) if _tot else 0.0
        print(f"  {_sp:6s} kept {_k:6,}   dropped {_d:6,}   ({_pct:.1f}% were grey)")
    _alld = sum(v[1] for v in _tstat.values())
    _allk = sum(v[0] for v in _tstat.values())
    print(f"  roi-text now means COLOURED text only "
          f"({_allk:,} boxes, was {_allk + _alld:,})")
    if _allk < 500:
        print("  WARNING: under 500 boxes left. The threshold is probably too "
              "aggressive -- raise MONO_SAT_THRESH or turn this off.")


# %% [Cell 5] Time probe -- TWO epochs, then do the arithmetic
# Never budget a run from someone else's numbers. Measure one unit of the
# actual work on the actual hardware, then multiply.
import time

import pandas as pd
import torch
from ultralytics import YOLO

assert torch.cuda.is_available(), "No GPU -- set Accelerator to GPU T4 x2"
_gpu = torch.cuda.get_device_name(0)
_cap = torch.cuda.get_device_capability(0)
print(f"{_gpu}  compute capability {_cap[0]}.{_cap[1]}")
# Kaggle's PyTorch (2.10 / cu128) dropped Pascal. A P100 is sm_60 and every
# kernel launch dies with "no kernel image is available for execution on the
# device" -- 60 s in, after the dataset work is already done. Catch it here
# with a readable message instead of a CUDA traceback 40 frames deep.
assert _cap >= (7, 0), (
    f"{_gpu} is compute capability {_cap[0]}.{_cap[1]}; this PyTorch build needs "
    ">= 7.0. Push with --accelerator NvidiaTeslaT4 (or set machine_shape in "
    "kernel-metadata.json). A P100 cannot run this image at all."
)

CELL5_T0 = time.time()
_t0 = time.time()

def build_base():
    """YOLO(BASE_MODEL), plus pretrained weights when BASE_MODEL is a .yaml.

    A .pt carries its own weights. A .yaml is architecture only, so without the
    .load() below a P2 run would start from random init and lose to every
    pretrained run for reasons that have nothing to do with the head.
    """
    m = YOLO(BASE_MODEL)
    if str(BASE_MODEL).endswith(".yaml") and PRETRAINED:
        m = m.load(PRETRAINED)
        print(f"loaded pretrained weights from {PRETRAINED} into {BASE_MODEL}")
    return m

build_base().train(
    data=str(DATA_YAML), epochs=2, imgsz=IMGSZ, batch=BATCH, freeze=10,
    workers=4, cache="ram", device=0, amp=True,
    project=str(OUT / "runs"), name="probe", exist_ok=True, plots=False, val=True,
)
WALL = time.time() - _t0

# Two epochs, and take the SECOND one. The first also carries one-time setup --
# downloading yolov8m.pt, the AMP check, scanning 3,600 label files, filling the
# RAM cache -- none of which repeats. Timing epoch 1 alone and multiplying by
# 160 inflates the estimate badly enough to fail a run that would have fit.
# results.csv logs cumulative seconds, so epoch2 - epoch1 is the clean number.
_pr = pd.read_csv(OUT / "runs/probe/results.csv")
_pr.columns = [c.strip() for c in _pr.columns]
if "time" in _pr.columns and len(_pr) >= 2:
    PER_EPOCH = float(_pr["time"].iloc[1] - _pr["time"].iloc[0])
    print(f"wall clock for 2 epochs + setup: {WALL/60:.1f} min")
    print(f"one-time setup was about        {(WALL - 2*PER_EPOCH)/60:.1f} min")
else:
    PER_EPOCH = WALL / 2
print(f"\n{PER_EPOCH/60:.1f} min/epoch (steady state)")

# Fit the schedule to the quota. The probe has already spent some of it, and
# the tail of the notebook (test val, ONNX export, label mining) needs a
# reserve -- charge both against the budget before dividing.
spent_s = time.time() - NB_T0   # whole session so far, not just this cell
avail_s = GPU_BUDGET_H * 3600 - spent_s - RESERVE_MIN * 60

# A STAGE 2 EPOCH COSTS MORE THAN A STAGE 1 EPOCH, and the probe cannot see it.
# The probe trains with freeze=10 -- stage 1's setting -- so PER_EPOCH is a
# stage-1 rate. Stage 2 unfreezes the backbone, so gradients flow through the
# whole network. Measured on v70, 27 Sep 2026, OFFLINE_AUG_MULT=2, 2679 images:
#     stage 1  35 ep in  9782 s = 4.66 min/epoch
#     stage 2  73 ep in 31988 s = 7.30 min/epoch     ratio 1.57
# Charging stage 2 at the stage-1 rate under-costed the schedule by ~40%. The
# run was scheduled as 35 + 95 = 130 epochs, needed about 14.3 h, and Kaggle
# hard-killed it at 12 h with stage 2 at epoch 73 of 95. Nothing from stage 2
# was published.
STAGE2_COST = 1.6
STAGE1_SHARE = 1.00 if not RUN_STAGE2 else 0.30   # of the epoch count, not of the time


def fit_schedule(per_epoch_s, spent_s, budget_h, reserve_min, max1, max2,
                 stage2_cost=STAGE2_COST, share=STAGE1_SHARE):
    """Epoch counts for both stages that actually fit budget_h.

    Pulled out of the cell so it can be tested on the ground -- see
    test_budget.py. The version that lived inline priced every epoch at the
    stage-1 rate and cost a 12 h session.
    """
    avail = budget_h * 3600 - spent_s - reserve_min * 60
    # One "epoch of schedule" is a mix: `share` of them run at the stage-1 rate
    # and the rest at the dearer stage-2 rate. Dividing by that blended cost
    # gives a count both stages can afford.
    unit = per_epoch_s * (share + (1 - share) * stage2_cost)
    n = int(avail // unit)

    e1 = max(8, min(max1, int(n * share)))
    e2 = max(10, min(max2, n - e1))

    def hours(a, b):
        return ((spent_s + a * per_epoch_s + b * per_epoch_s * stage2_cost) / 3600
                + reserve_min / 60)

    # A MAX_STAGE1 cap pushes spare epochs into stage 2, which costs more, so
    # the total can climb back over budget. Trim stage 2 instead of failing --
    # the old code asserted here and threw away a session that was only a few
    # epochs too long.
    while e2 > 10 and hours(e1, e2) > budget_h:
        e2 -= 1
    return n, e1, e2, hours(e1, e2)


budget_epochs, STAGE1_EPOCHS, STAGE2_EPOCHS, EST_H = fit_schedule(
    PER_EPOCH, spent_s, GPU_BUDGET_H, RESERVE_MIN, MAX_STAGE1, MAX_STAGE2)

if FORCE_EPOCHS:
    # Overrides the probe. The probe still runs, because its per-epoch
    # measurement is what prints the honest time estimate below, and because
    # STAGE2_COST has never been checked against a pinned schedule.
    STAGE1_EPOCHS, STAGE2_EPOCHS = FORCE_EPOCHS
    budget_epochs = STAGE1_EPOCHS + STAGE2_EPOCHS
    EST_H = (spent_s + RESERVE_MIN * 60
             + PER_EPOCH * (STAGE1_EPOCHS + STAGE2_COST * STAGE2_EPOCHS)) / 3600
    print(f"  FORCE_EPOCHS pinned   {STAGE1_EPOCHS} + {STAGE2_EPOCHS}, probe ignored")
    if EST_H > GPU_BUDGET_H:
        # Not fatal: a pinned schedule is a deliberate choice to run past the
        # budget, and the handoff exists for exactly this case. Say it loudly.
        print(f"  *** the pinned schedule needs {EST_H:.1f} h, over the "
              f"{GPU_BUDGET_H} h budget. Expect this run to be CUT OFF and "
              f"finished from RESUME_FROM on another account.")

assert budget_epochs >= 25, (
    f"Only {budget_epochs} epochs fit in {GPU_BUDGET_H} h at "
    f"{PER_EPOCH/60:.1f} min/epoch stage 1 / "
    f"{PER_EPOCH*STAGE2_COST/60:.1f} stage 2. Too few to be worth the quota. "
    f"Drop IMGSZ to 640 (~2.6x faster) or raise GPU_BUDGET_H if the account "
    f"has the hours."
)

# v24: 0.30 -> 0.55. The old 30/70 split wasted budget AND starved the stage
# that was winning. v23 measured 4.4 min/epoch, so 113 epochs fitted in the 9 h
# budget -- but stage1 took int(113*0.30)=33 and stage2 hit its MAX_STAGE2=40
# ceiling, so only 74 of 113 epochs were ever scheduled. About 39 epochs --
# nearly 3 h of paid GPU -- went unallocated.
# Worse, stage1 peaked at epoch 33 OF 34 -- its last one, still climbing -- and
# still beat stage2 (0.6959 vs 0.6798). So the run cut short the stage that won
# and capped the stage that lost. At 0.55 stage1 reaches its MAX_STAGE1=60 and
# the leftover budget finally gets spent where it pays.

print(f"  probe already spent   {spent_s/60:.1f} min")
print(f"  reserve for the tail  {RESERVE_MIN} min")
print(f"  fits in budget        {budget_epochs} epochs")
print(f"  -> stage 1            {STAGE1_EPOCHS} ep  ~ {PER_EPOCH*STAGE1_EPOCHS/3600:.1f} h")
print(f"  -> stage 2            {STAGE2_EPOCHS} ep  ~ {PER_EPOCH*STAGE2_COST*STAGE2_EPOCHS/3600:.1f} h"
      f"  (at {PER_EPOCH*STAGE2_COST/60:.1f} min/ep, {STAGE2_COST}x stage 1)")
print(f"  worst-case total      {EST_H:.1f} h of a {GPU_BUDGET_H} h budget")
# Both stages set patience, so they usually stop early; this is the no-early-stop case.
if not FORCE_EPOCHS:
    assert EST_H <= GPU_BUDGET_H + 0.1, f"schedule {EST_H:.1f} h still exceeds the budget"

# %% [Cell 5b] Restore a stopped run (no-op unless RESUME_FROM is set)
# A Kaggle session is killed when the account's GPU quota runs out, part-way
# through whatever epoch it was on. This cell is how the other account picks it
# up: mount the stopped kernel's output, point RESUME_FROM at it, and the run
# continues from its last checkpoint instead of starting over.
#
# Ultralytics stores the full training state inside last.pt -- optimiser
# momentum, the cosine learning-rate position, the epoch counter and the
# original train() arguments. resume=True reads all of that back, which is why
# the resumed half trains the same schedule as the first half rather than
# restarting a fresh 44-epoch cosine curve at epoch 1.
RESUME_STAGE = None      # "stage1", "stage2" or None
RESUME_CKPT = None

if RESUME_FROM:
    src = Path(RESUME_FROM)
    assert src.exists(), f"RESUME_FROM does not exist: {src}"

    # The mount is read-only, and Ultralytics writes alongside the checkpoint,
    # so the tree has to be copied to /kaggle/working first. Copying to the
    # SAME path the original run used is what makes the resume work unchanged.
    hits = sorted(src.rglob("runs/stage*/weights/last.pt"))
    assert hits, f"no runs/stage*/weights/last.pt anywhere under {src}"

    runs_root = hits[0].parents[3]          # .../runs/stageN/weights/last.pt
    if (OUT / "runs").exists():
        shutil.rmtree(OUT / "runs")
    shutil.copytree(runs_root / "runs", OUT / "runs")
    print(f"restored {runs_root / 'runs'} -> {OUT / 'runs'}")

    # Stage 2 wins if it has a checkpoint at all: its existence means stage 1
    # finished and was handed over. Otherwise continue stage 1.
    for tag in ("stage2", "stage1"):
        ck = OUT / f"runs/{tag}/weights/last.pt"
        if ck.exists():
            RESUME_STAGE, RESUME_CKPT = tag, ck
            break

    done = pd.read_csv(OUT / f"runs/{RESUME_STAGE}/results.csv").shape[0] \
        if (OUT / f"runs/{RESUME_STAGE}/results.csv").exists() else 0
    print(f"resuming {RESUME_STAGE} from {RESUME_CKPT}, {done} epochs already done")

    if RESUME_STAGE == "stage2":
        print("stage 1 is already complete -- this session only finishes stage 2")


# %% [Cell 6] Stage 1 -- frozen backbone
# This is the config that produced last run's best model (mAP50 0.7658), with
# two changes: patience>0 so it can stop early, and cosine LR decay for a
# smoother landing. `freeze=10` locks the first 10 backbone layers so early
# gradients from a randomly-initialised detection head cannot wreck the
# COCO-pretrained features underneath.
if RESUME_STAGE == "stage2":
    # Stage 1 finished in the session that was cut off. Train nothing here.
    m1, r1 = None, None
    print("skipping stage 1: the restored run already completed it")
elif RESUME_STAGE == "stage1":
    # resume=True takes every other argument from inside the checkpoint, so
    # passing them again here would be ignored at best and conflicting at worst.
    m1 = YOLO(str(RESUME_CKPT))
    r1 = m1.train(resume=True)
else:
    m1 = build_base()
    r1 = m1.train(
        data=str(DATA_YAML), epochs=STAGE1_EPOCHS, imgsz=IMGSZ, batch=BATCH,
        lr0=0.01, lrf=0.01, cos_lr=True, warmup_epochs=3,
        momentum=0.937, weight_decay=0.0005,
        freeze=10, close_mosaic=0,
        box=7.5, cls=0.5, **AUG,
        patience=15, workers=4, cache="ram", device=0, amp=True, seed=TRAIN_SEED,
        project=str(OUT / "runs"), name="stage1", exist_ok=True,
        plots=True, save=True, save_period=5, verbose=True,
    )

if r1 is not None:
    S1 = {k: float(r1.results_dict.get(f"metrics/{k}(B)", 0))
          for k in ("mAP50", "mAP50-95", "precision", "recall")}
else:
    # Stage 1 ran in the session that was cut off, so there is no results
    # object. Read its best epoch back out of the csv Ultralytics wrote.
    _c1 = pd.read_csv(OUT / "runs/stage1/results.csv")
    _c1.columns = [c.strip() for c in _c1.columns]
    _r1 = _c1.loc[_c1["metrics/mAP50(B)"].idxmax()]
    S1 = {k: float(_r1[f"metrics/{k}(B)"])
          for k in ("mAP50", "mAP50-95", "precision", "recall")}
print("\nSTAGE 1:", S1)
(OUT / "stage1_metrics.json").write_text(json.dumps(S1, indent=2))

if S1["mAP50"] < 0.40:
    # The thesis's own halt condition: below this the bottleneck is label
    # consistency, not model capacity. A batch run cannot stop and ask, so it
    # records the warning and carries on -- but treat the final numbers as
    # suspect until you have looked at the annotations.
    (OUT / "LOW_MAP50_WARNING.txt").write_text(f"Stage 1 mAP50={S1['mAP50']:.4f} < 0.40")
    print("*** WARNING: mAP50 < 0.40 -- go check annotations before believing this run")

# %% [Cell 7] Stage 2 -- full fine-tune, gently
# The fix for last run's collapse. warmup_epochs=3 ramps the learning rate up
# over three epochs instead of hitting the freshly-unfrozen backbone at full
# rate on step one. lr0 is half what it was. close_mosaic=20 turns off mosaic
# augmentation for the last 20 epochs so the model finishes on clean, whole
# images that look like what it will actually see.
S1_BEST = OUT / "runs/stage1/weights/best.pt"
assert S1_BEST.exists(), f"missing {S1_BEST}"

if not RUN_STAGE2:
    # Stage 2 off. S2 is filled with stage 1's numbers so Cell 8's comparison
    # and the diagnostics below need no special case: stage 1 cannot lose to
    # itself, so the winner comes out as stage1.
    m2, r2 = None, None
    print("stage 2 is switched off -- stage 1 is the model")
elif RESUME_STAGE == "stage2":
    # Continue the cut-off stage 2 rather than restarting it. resume=True pulls
    # the epoch counter and learning-rate position out of the checkpoint, so
    # the cosine curve carries on from where the quota ran out.
    m2 = YOLO(str(RESUME_CKPT))
    r2 = m2.train(resume=True)
else:
    m2 = YOLO(str(S1_BEST))
    r2 = m2.train(
        data=str(DATA_YAML), epochs=STAGE2_EPOCHS, imgsz=IMGSZ, batch=BATCH,
        # lrf is the FINAL learning rate as a fraction of lr0. At 0.001 the cosine
        # schedule still ends around 5e-7 -- big enough to keep nudging weights long
        # after the model has peaked, which is exactly the 0.7823 -> 0.7645 slide v5
        # logged over its last 40 epochs. 0.0001 flattens that tail tenfold so the
        # late epochs settle instead of wander.
        # v19: lr0 0.0005 -> 0.0002 and warmup 3 -> 6. That 0.0005 was tuned at
        # 1024. At 1536 the feature maps are 2.25x larger and the gradients
        # correspondingly stronger, so the same number is effectively a much
        # harder shove the moment the backbone unfreezes. Evidence it is too
        # hard: stage2 won exactly ONE run out of six (v11, at 1024), and that
        # run has the best roi-text by a distance -- 0.871 against 0.79-0.84
        # everywhere stage1 won. Text is fine strokes, the thing frozen generic
        # COCO filters handle worst, so it is the class that most needs a stage2
        # that actually improves instead of degrading.
        lr0=0.0002, lrf=0.0001, cos_lr=True, warmup_epochs=6,
        momentum=0.937, weight_decay=0.0005,
        # close_mosaic turns the mosaic augmentation OFF for the last N epochs so
        # the model finishes on real, uncollaged images. Scaled with the shorter run.
        freeze=0, close_mosaic=15,
        box=7.5, cls=0.5, **AUG,
        patience=20, workers=4, cache="ram", device=0, amp=True, seed=TRAIN_SEED,
        project=str(OUT / "runs"), name="stage2", exist_ok=True,
        plots=True, save=True, save_period=10, verbose=True,
    )
S2 = (dict(S1) if r2 is None else
      {k: float(r2.results_dict.get(f"metrics/{k}(B)", 0))
       for k in ("mAP50", "mAP50-95", "precision", "recall")})
print("\nSTAGE 2:", S2)
(OUT / "stage2_metrics.json").write_text(json.dumps(S2, indent=2))

# %% [Cell 8] Pick the winner -- do NOT assume stage 2 won
# Last run exported stage 2 (mAP50 0.7335) while stage 1 sat at 0.7658 in the
# same log. Whichever checkpoint actually scores higher on the validation
# split is the model; the stage number is not an argument.
S2_BEST = OUT / "runs/stage2/weights/best.pt"
if not RUN_STAGE2:
    WINNER, WIN_TAG = S1_BEST, "stage1"
else:
    WINNER, WIN_TAG = ((S2_BEST, "stage2") if S2["mAP50"] >= S1["mAP50"]
                       else (S1_BEST, "stage1"))
    # NOTE, measured 5 Oct 2026: this rule has been wrong 4 times out of 5. It
    # compares VALIDATION scores, the split early stopping already looked at,
    # and it picked stage 2 on runs where stage 1 was up to 0.032 better on
    # held-out images. See EXPERIMENT_PLAN.md Round 22.
print(f"stage1 mAP50 {S1['mAP50']:.4f}  |  stage2 mAP50 {S2['mAP50']:.4f}")
print(f"--> keeping {WIN_TAG}")
if WIN_TAG == "stage1":
    print("    Stage 2 made it worse again. Read stage2's early epochs in the")
    print("    diagnostics below -- if epoch 1 collapsed, warmup is still too short.")

# Held-out TEST split. Everything above was scored on validation, which early
# stopping was allowed to peek at. Test is the number to report.
best = YOLO(str(WINNER))
tv = best.val(data=str(DATA_YAML), split="test", plots=True,
              project=str(OUT / "runs"), name="test_eval", exist_ok=True)
TEST = {"mAP50": float(tv.box.map50), "mAP50-95": float(tv.box.map),
        "precision": float(tv.box.mp), "recall": float(tv.box.mr)}
TEST["f1"] = (2 * TEST["precision"] * TEST["recall"]
              / max(TEST["precision"] + TEST["recall"], 1e-9))
print("\nTEST SPLIT:", TEST)

# %% [Cell 9] Diagnostics -- everything you need to plan the NEXT run
# All of it lands in /kaggle/working as files, because a session is hard-killed
# at 12 h with no cleanup and anything only printed to the log is awkward to
# mine later.
import numpy as np
import pandas as pd

THRESH = {"mAP50": (0.50, 0.70), "mAP50-95": (0.30, 0.45),
          "precision": (0.60, 0.70), "recall": (0.55, 0.65), "f1": (0.57, 0.67)}

lines = ["# ACRA training diagnostics", "",
         f"winner: {WIN_TAG}   dataset: {DATASET_NAME}   imgsz: {IMGSZ}",
         f"minutes/epoch: {PER_EPOCH/60:.1f}", ""]

# 1. Headline numbers against the thesis floors, on test.
lines += ["## Test split vs thresholds", "",
          "| metric | value | floor | target | verdict |", "|---|---|---|---|---|"]
for k, (floor, target) in THRESH.items():
    v = TEST[k]
    verdict = "MET TARGET" if v >= target else ("pass" if v >= floor else "**FAIL**")
    lines.append(f"| {k} | {v:.4f} | {floor} | {target} | {verdict} |")
n_test = sum(1 for _ in (DATA_ROOT / "test" / "images").iterdir())
lines += ["", f"Sample size: {n_test} test images. Small -- expect a few points of "
              "run-to-run wobble, and say so when you report these.", ""]

# 2. Per class. This is where you learn what to fix.
lines += ["## Per class (test split)", "",
          "| class | boxes | P | R | mAP50 | mAP50-95 |", "|---|---|---|---|---|---|"]
per_class = {}
for i, ci in enumerate(tv.box.ap_class_index):
    name = _names[int(ci)]
    p, r, ap50, ap = (float(tv.box.p[i]), float(tv.box.r[i]),
                      float(tv.box.ap50[i]), float(tv.box.ap[i]))
    per_class[name] = {"P": p, "R": r, "mAP50": ap50, "mAP50-95": ap}
    n = report["splits"].get("test", {}).get("per_class", {}).get(name, 0)
    lines.append(f"| {name} | {n} | {p:.3f} | {r:.3f} | {ap50:.3f} | {ap:.3f} |")
lines.append("")

worst = sorted(per_class.items(), key=lambda kv: kv[1]["mAP50"])[:2]
lines += ["**Weakest classes:** " + ", ".join(f"{n} (mAP50 {d['mAP50']:.3f})" for n, d in worst),
          "", "Low recall on a class means missed regions -- collect or oversample more of it.",
          "Low precision means it fires on things it shouldn't -- the labels for that class",
          "are probably inconsistent about what counts.", ""]
ep = per_class.get("exclude-person", {})
if ep and ep["R"] < 0.60:
    lines += [f"> exclude-person recall is {ep['R']:.3f}, under the 0.60 floor. "
              "Raise OVERSAMPLE in Cell 4 next run, and drop its inference "
              "confidence threshold to 0.30.", ""]

# 3. Did the run peak early and then decay? results.csv holds every epoch.
lines += ["## Training curve", ""]
for tag, run in (("stage1", "stage1"), ("stage2", "stage2")):
    csv = OUT / f"runs/{run}/results.csv"
    if not csv.exists():
        continue
    df = pd.read_csv(csv)
    df.columns = [c.strip() for c in df.columns]
    col = "metrics/mAP50(B)"
    if col not in df:
        continue
    best_i, last_i = int(df[col].idxmax()), len(df) - 1
    lines += [f"- **{tag}**: {len(df)} epochs run. best mAP50 {df[col].max():.4f} at "
              f"epoch {best_i+1}; final {df[col].iloc[-1]:.4f}. "
              f"first epoch {df[col].iloc[0]:.4f}."]
    if best_i < last_i * 0.6:
        lines.append(f"  - Peaked at {int(100*best_i/max(last_i,1))}% of the run and drifted "
                     "down after. Lower patience, or lower the learning rate.")
    if tag == "stage2" and df[col].iloc[0] < 0.5 * S1["mAP50"]:
        lines.append(f"  - **Epoch 1 collapsed** ({df[col].iloc[0]:.3f} vs stage 1's "
                     f"{S1['mAP50']:.3f}). The unfreeze is still too abrupt: raise "
                     "warmup_epochs, or lower lr0 further.")
    tl, vl = "train/box_loss", "val/box_loss"
    if tl in df and vl in df:
        gap = float(df[vl].iloc[-1] - df[tl].iloc[-1])
        lines.append(f"  - final box loss train {df[tl].iloc[-1]:.3f} / val "
                     f"{df[vl].iloc[-1]:.3f} (gap {gap:+.3f})"
                     + ("  <- overfitting: val loss well above train" if gap > 0.5 else ""))
lines.append("")

# 4. Label-error mining. Run the model back over its own TRAINING images and
#    list where it disagrees hardest with the labels. A confident prediction
#    with no label there is usually a box you forgot to draw; a label the model
#    never predicts is usually a box drawn wrong. Far faster than scrolling
#    Roboflow hoping to spot mistakes.
def iou_matrix(a, b):
    if len(a) == 0 or len(b) == 0:
        return np.zeros((len(a), len(b)))
    ax1, ay1, ax2, ay2 = a[:, 0:1], a[:, 1:2], a[:, 2:3], a[:, 3:4]
    bx1, by1, bx2, by2 = b[:, 0], b[:, 1], b[:, 2], b[:, 3]
    iw = np.clip(np.minimum(ax2, bx2) - np.maximum(ax1, bx1), 0, None)
    ih = np.clip(np.minimum(ay2, by2) - np.maximum(ay1, by1), 0, None)
    inter = iw * ih
    ua = (ax2 - ax1) * (ay2 - ay1) + (bx2 - bx1) * (by2 - by1) - inter
    return inter / np.maximum(ua, 1e-9)


suspects = []
train_imgs = sorted((DATA_ROOT / "train" / "images").iterdir())
sample = train_imgs[::max(1, len(train_imgs) // 400)]      # ~400 images, a few minutes
for img_p in sample:
    if "_dup" in img_p.stem:
        continue
    lbl_p = DATA_ROOT / "train" / "labels" / f"{img_p.stem}.txt"
    if not lbl_p.exists():
        continue
    res = best.predict(str(img_p), conf=0.50, verbose=False)[0]
    W, H = res.orig_shape[1], res.orig_shape[0]
    pred = res.boxes.xyxy.cpu().numpy() if len(res.boxes) else np.zeros((0, 4))
    pcls = res.boxes.cls.cpu().numpy().astype(int) if len(res.boxes) else np.zeros(0, int)
    pconf = res.boxes.conf.cpu().numpy() if len(res.boxes) else np.zeros(0)

    gt, gcls = [], []
    for kind, val in read_boxes(lbl_p):
        if kind != "OK":
            continue
        c, x, y, w, h = val
        gt.append([(x - w / 2) * W, (y - h / 2) * H, (x + w / 2) * W, (y + h / 2) * H])
        gcls.append(c)
    gt = np.array(gt) if gt else np.zeros((0, 4))
    M = iou_matrix(pred, gt)

    for i in range(len(pred)):
        if (M[i].max() if M.size else 0) < 0.3 and pconf[i] > 0.70:
            suspects.append({"image": img_p.name, "issue": "MISSING LABEL?",
                             "detail": f"confident {_names[pcls[i]]} ({pconf[i]:.2f}) "
                                       "where nothing is labelled"})
    for j in range(len(gt)):
        if (M[:, j].max() if M.size else 0) < 0.3:
            suspects.append({"image": img_p.name, "issue": "WRONG/STRAY LABEL?",
                             "detail": f"labelled {_names[gcls[j]]} but the model "
                                       "predicts nothing there"})

sus = pd.DataFrame(suspects)
if len(sus):
    sus.to_csv(OUT / "label_suspects.csv", index=False)
    top = sus["image"].value_counts().head(15)
    lines += ["## Label errors to review", "",
              f"Checked {len(sample)} training images, found {len(sus)} disagreements. "
              "Full list in `label_suspects.csv`.", "",
              "Worst images (open these in Roboflow first):", ""]
    lines += [f"- `{n}` ??? {c} disagreements" for n, c in top.items()]
    lines += ["", f"By type: {dict(sus['issue'].value_counts())}", ""]
else:
    lines += ["## Label errors to review", "", "No disagreements above threshold.", ""]

# 5. What to change next time.
lines += ["## Next run", ""]
todo = []
if TEST["mAP50"] < 0.70:
    todo.append("mAP50 under the 0.70 target. Labels are the biggest lever left ??? "
                "work the `label_suspects.csv` list before touching hyperparameters.")
if TEST["recall"] < TEST["precision"] - 0.10:
    todo.append("Recall trails precision badly: the model is missing real regions. "
                "More data for the weak classes, or a lower confidence threshold.")
if TEST["precision"] < TEST["recall"] - 0.10:
    todo.append("Precision trails recall: it fires on things it shouldn't. Usually "
                "means the annotation rules for a class were applied inconsistently.")
if any(d["mAP50"] < 0.55 for d in per_class.values()):
    todo.append("At least one class is under 0.55 ??? targeted collection for it beats "
                "any hyperparameter change.")
# Measure the real exported size instead of asserting one -- training above it
# is pure waste, and the only honest way to know is to look at the JPEGs.
_side = max(Image.open(next((DATA_ROOT / "test" / "images").iterdir())).size)
if IMGSZ > _side:
    todo.append(f"IMGSZ is {IMGSZ} but the exported JPEGs are only {_side}px on their "
                f"long side. Training above the export upscales an already-shrunk "
                f"picture ??? no new detail, {(IMGSZ/_side)**2:.1f}x the compute for "
                f"nothing. Either drop IMGSZ to {_side} or re-export from Roboflow at "
                f"Fit-within {IMGSZ}. Keep Fit, never Stretch: stretching changes the "
                f"aspect ratio and warps every box with it.")
else:
    todo.append(f"IMGSZ {IMGSZ} matches the {_side}px export ??? nothing wasted there.")
lines += [f"{i}. {t}" for i, t in enumerate(todo, 1)]

# --- Photo vs scan: the production-grade check ------------------------------
# One overall mAP averages a model that is excellent on flat scans with one
# that is useless on photographs, and hands you a healthy-looking number for a
# model that fails the moment someone points a phone at a poster. Since this
# test split is mixed, score the two halves separately.
#
# Splitting by filename: Roboflow keeps the original stem before the
# '.rf.<hash>' it appends, so a camera's own naming (IMG_, PXL_, DSC_, a
# date stamp, or an iOS UUID) still survives. Crude, but it is the only signal
# left after export -- EXIF is stripped. Counts are printed so you can see how
# much each number rests on.
import re as _re
import shutil as _shutil

_PHOTO_RE = _re.compile(r'^(IMG|PXL|DSC|DSCN|20\d{6}|Screenshot|photo|Photo)'
                        r'|^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-')


def _is_photo(fname: str) -> bool:
    stem = _re.split(r'[._]jpg\.rf\.|\.rf\.', fname)[0]
    return bool(_PHOTO_RE.match(stem))


DOMAIN = {}
_test_imgs = sorted((DATA_ROOT / "test" / "images").iterdir())
_groups = {"photo": [p for p in _test_imgs if _is_photo(p.name)],
           "scan":  [p for p in _test_imgs if not _is_photo(p.name)]}
print(f"\ntest split domains: photo={len(_groups['photo'])} scan={len(_groups['scan'])}")

for _tag, _files in _groups.items():
    if len(_files) < 10:
        # Below this a per-class mAP is noise, not a measurement. Say so rather
        # than printing a number that invites a decision it cannot support.
        DOMAIN[_tag] = {"n": len(_files), "skipped": "fewer than 10 images"}
        print(f"  {_tag}: only {len(_files)} images -- skipped, too few to mean anything")
        continue
    _d = WORK / f"domain_{_tag}"
    _shutil.rmtree(_d, ignore_errors=True)
    (_d / "images").mkdir(parents=True); (_d / "labels").mkdir(parents=True)
    for _p in _files:
        _shutil.copy(_p, _d / "images" / _p.name)
        _lab = DATA_ROOT / "test" / "labels" / f"{_p.stem}.txt"
        if _lab.exists():
            _shutil.copy(_lab, _d / "labels" / _lab.name)
    _yaml = _d / "data.yaml"
    _yaml.write_text(f"path: {_d}\ntrain: images\nval: images\ntest: images\n"
                     f"nc: {len(_names)}\nnames: {list(_names)}\n")
    _m = best.val(data=str(_yaml), split="test", imgsz=IMGSZ, device=0,
                  batch=1, verbose=False, plots=False,
                  project=str(OUT / "runs"), name=f"domain_{_tag}", exist_ok=True)
    DOMAIN[_tag] = {"n": len(_files),
                    "mAP50": float(_m.box.map50), "mAP50-95": float(_m.box.map),
                    "precision": float(_m.box.mp), "recall": float(_m.box.mr)}
    print(f"  {_tag}: n={len(_files)} mAP50={_m.box.map50:.4f} recall={_m.box.mr:.4f}")

lines += ["", "## Photo vs scan (the production check)", ""]
if all("mAP50" in DOMAIN.get(k, {}) for k in ("photo", "scan")):
    _gap = DOMAIN["scan"]["mAP50"] - DOMAIN["photo"]["mAP50"]
    lines += [f"| domain | images | mAP50 | mAP50-95 | recall |", "|---|---|---|---|---|"]
    for _t in ("scan", "photo"):
        _v = DOMAIN[_t]
        lines.append(f"| {_t} | {_v['n']} | {_v['mAP50']:.4f} | "
                     f"{_v['mAP50-95']:.4f} | {_v['recall']:.4f} |")
    lines += ["", f"Gap (scan minus photo): **{_gap:+.4f}** mAP50.", ""]
    if _gap > 0.10:
        lines.append("Gap is wider than 0.10. This model is materially worse on "
                     "photographs than on scans -- good on paper, shaky in the "
                     "hands of a user with a phone. More photos in training, or "
                     "stronger geometry augmentation, before shipping it.")
    elif _gap < -0.10:
        lines.append("Photos score BETTER than scans by more than 0.10. Unusual --  "
                     "check whether the scan half is dominated by a few hard pages.")
    else:
        lines.append("Gap is within 0.10, so the model holds up about equally on "
                     "photographs and scans. That is what production-grade looks "
                     "like for this pipeline.")
else:
    lines.append("Not measured -- one side of the split had fewer than 10 images.")

(OUT / "DIAGNOSTICS.md").write_text("\n".join(lines), encoding="utf-8")
json.dump({"stage1": S1, "stage2": S2, "test": TEST, "per_class": per_class,
           "domain": DOMAIN,
           "winner": WIN_TAG, "min_per_epoch": PER_EPOCH / 60},
          open(OUT / "summary.json", "w"), indent=2)
print("\n".join(lines))

# %% [Cell 10] Visual review page -- the thing that makes the label fix fast
# label_suspects.csv names the images, but a filename tells you nothing about
# what is wrong with it. This draws BOTH the human label and the model's
# prediction on the same picture, worst images first, and packs everything into
# ONE self-contained review.html -- images embedded as base64, no folder to
# carry around, opens offline in any browser.
#
# Work top to bottom. Green box with no red box next to it usually means a
# label somebody forgot. Red box with no green usually means a label drawn
# around the wrong thing. Note the filename, fix it in Roboflow, move on.
import base64
import io as _io

from PIL import Image, ImageDraw

REVIEW_MAX = 60          # images in the page; 60 is about a two-hour sitting
GT_RGB, PRED_RGB = (46, 204, 113), (231, 76, 60)     # green = human, red = model

if len(sus):
    order = sus["image"].value_counts().head(REVIEW_MAX)
    cards = []
    for fname, n_issues in order.items():
        img_p = DATA_ROOT / "train" / "images" / fname
        lbl_p = DATA_ROOT / "train" / "labels" / f"{Path(fname).stem}.txt"
        if not img_p.exists():
            continue
        im = Image.open(img_p).convert("RGB")
        W, H = im.size
        dr = ImageDraw.Draw(im)

        for kind, val in read_boxes(lbl_p):
            if kind != "OK":
                continue
            c, x, y, w, h = val
            dr.rectangle([(x - w/2)*W, (y - h/2)*H, (x + w/2)*W, (y + h/2)*H],
                         outline=GT_RGB, width=3)
            dr.text(((x - w/2)*W + 3, (y - h/2)*H + 2), _names[c], fill=GT_RGB)

        res = best.predict(str(img_p), conf=0.50, verbose=False)[0]
        for bx, ci, cf in zip(res.boxes.xyxy.cpu().numpy(),
                              res.boxes.cls.cpu().numpy().astype(int),
                              res.boxes.conf.cpu().numpy()):
            dr.rectangle(list(bx), outline=PRED_RGB, width=2)
            dr.text((bx[0] + 3, bx[3] - 14), f"{_names[ci]} {cf:.2f}", fill=PRED_RGB)

        im.thumbnail((900, 900))
        buf = _io.BytesIO()
        im.save(buf, format="JPEG", quality=78)
        b64 = base64.b64encode(buf.getvalue()).decode()

        notes = sus[sus["image"] == fname]["detail"].head(6).tolist()
        cards.append(
            f'<div class="c"><h3>{fname}</h3>'
            f'<p class="n">{n_issues} disagreement(s)</p>'
            + "".join(f'<p class="d">{d}</p>' for d in notes)
            + f'<img src="data:image/jpeg;base64,{b64}"></div>'
        )

    html = (
        "<!doctype html><meta charset='utf-8'><title>ACRA label review</title>"
        "<style>body{font:14px system-ui;background:#111;color:#eee;margin:0;padding:24px}"
        ".c{margin:0 0 40px;padding:16px;background:#1b1b1b;border-radius:8px;max-width:960px}"
        "h3{margin:0 0 4px;font-size:15px;word-break:break-all}"
        ".n{margin:0 0 8px;color:#f39c12}.d{margin:2px 0;color:#aaa;font-size:13px}"
        "img{max-width:100%;border-radius:4px;margin-top:10px}"
        "header{max-width:960px;margin:0 0 28px}"
        "b.g{color:#2ecc71}b.r{color:#e74c3c}</style>"
        f"<header><h1>Label review ??? {len(cards)} images</h1>"
        "<p><b class='g'>Green = what a human labelled.</b> "
        "<b class='r'>Red = what the model predicts.</b></p>"
        "<p>Green alone ??? a box somebody missed. Red alone ??? a box drawn wrong, "
        "or a real detection nobody labelled. Where they overlap, both agree and "
        "there is nothing to do.</p>"
        "<p>The model learned the general rule from mostly-correct labels, so it "
        "disagrees hardest where the labels are wrong. Fix the filename in "
        "Roboflow, then move to the next card.</p></header>"
        + "".join(cards)
    )
    (OUT / "review.html").write_text(html, encoding="utf-8")
    print(f"review.html written ??? {len(cards)} images, "
          f"{(OUT / 'review.html').stat().st_size/1e6:.1f} MB")
else:
    print("no suspects to review")

# %% [Cell 11] Export + timestamped copies
# Copy to /kaggle/working top level as you go. The session is hard-killed at
# 12 h with no graceful shutdown, and only what is already written survives.
onnx = YOLO(str(WINNER)).export(format="onnx", imgsz=IMGSZ, opset=12,
                                simplify=True, dynamic=False)
ts = time.strftime("%Y%m%d_%H%M%S")
shutil.copy(WINNER, OUT / f"acra_{WIN_TAG}_{ts}.pt")
shutil.copy(onnx, OUT / f"acra_{WIN_TAG}_{ts}.onnx")
for f in ("DIAGNOSTICS.md", "summary.json", "dataset_report.json"):
    print("  ", f, (OUT / f).exists())
print(f"\nDone. Download everything from the Output tab BEFORE pushing another version.")
