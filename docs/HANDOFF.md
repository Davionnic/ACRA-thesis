# ACRA handoff

For an assistant picking this project up with no prior context. Written 5 Oct
2026. Everything here was read off the repo or measured, not recalled.

**No credential values are in this file, by design.** Section 7 lists every key
by name and says where it lives, so you know what exists and what to ask John
for. A handoff doc gets pasted into chat boxes and committed to GitHub, so a
real key in it is a leaked key.

---

## 1. What ACRA is

An undergraduate thesis at Our Lady of Fatima University, College of Computer
Studies. Team: Dave Andrei Gallo, John Andrei Martinez, Karylle G. Torres,
Mary Rose Balcarse. John ("Zeref") does the engineering.

It finds red-green colour conflicts in an image and moves the colours apart so
a reader with deuteranomaly or deuteranopia can tell them apart, while keeping
the picture looking close to the original.

Two halves, and they fail for different reasons, so keep them separate:

- **Detection.** A YOLOv8 model finds the regions worth recolouring. Five
  classes: `roi-object`, `roi-text`, `roi-color`, `roi-symbol`,
  `exclude-person`.
- **Re-encoding.** `code/pipeline/reencoding.py` shifts colours in CIELAB,
  a colour space where distance roughly matches how different two colours look
  to a human. Hand-written, deterministic, no model involved.

## 2. Where it runs

| piece | where |
|---|---|
| frontend | Vercel, https://acra-sandy.vercel.app |
| backend | a Hugging Face Space (FastAPI in Docker, see `Dockerfile`) |
| database and auth | Supabase |
| model training | Kaggle notebooks, free T4 GPU |
| annotation | Roboflow |

**The live model's filename lies, and this has confused people before.** The
health endpoint reports `acra_medium_v7_best.onnx`, but the `Dockerfile`
downloads **`acra_v17_1536.onnx`** and writes it to that path. The name is a
leftover. `docs/MODEL-REGRESSION.md` has the detail.

## 3. The numbers, and why older ones in the repo are wrong

Read `docs/ANNOTATION-CONVENTION-GAP.md` before quoting any score. Short
version: every headline number before 3 Oct 2026 was measured on a broken
benchmark, in two independent ways.

- **Leakage.** The old 50-image bench had **39 of its 50 images inside the
  training set**. The model had already seen 78% of its own exam.
- **Convention gap.** The dataset was re-annotated with tighter boxes, but the
  bench still held the old looser boxes, so a correct prediction scored badly.

The leak alone was worth about **0.27 mAP50**. A 0.94 became a 0.67.

**The benchmark now is `acra-mary-andrei-raw/test`**, 112 images, verified to
share nothing with train or valid. Never score against the old 50-image split.
Any number quoted from before that date must be labelled as old-bench,
including in the thesis.

Current standings on the clean split. **Read the stage 1 column, not stage 2**,
and section 3.1 explains why:

| run | what it changed | stage 1 | stage 2 |
|---|---|---|---|
| v75 | IMGSZ 1536, 11 h | 0.6745 | 0.6685 |
| v76 | the baseline, IMGSZ 1280, 11 h | 0.6674 | 0.6695 |
| v77 | IMGSZ 1536 | 0.6702 | 0.6458 |
| v78 | P2 head at stride 4, BATCH 2 | 0.6667 | 0.6351 |
| v79 | half the budget, 5.5 h | **0.6752** | 0.6452 |

**The best model the project has is v79's stage 1 at 0.6752**, from a run at
half the budget whose stage 1 got only 18 epochs.

For scale, YOLOv8m scores about 0.50 mAP50-95 on COCO as published by its own
authors. A clean 0.53 on held-out images is a normal detector, not a broken
one.

### Three directions that are already dead, so do not re-propose them

- **Bigger input.** IMGSZ 1536 loses to 1280 by 0.024.
- **A finer feature level.** The P2 head was added for thin `roi-text` boxes
  and made `roi-text` worse: 0.6550 against v76's 0.6925.
- **The keystone warp.** v80 set `perspective=0.0005` to fix the photo gap and
  made it slightly wider: +0.1638 to +0.1725.
- **"More budget always helps."** On stage 2 halving it cost 0.034. On stage 1
  the half-budget run scored HIGHER, 0.6752 against 0.6674. The budget effect
  was a fact about stage 2, not about learning.

### 3.1 The one finding that reframes everything else

**Stage 1 barely responds to anything that has been changed.** The five stage 1
scores above span **0.0085**, across runs that differed in budget (5.5 h versus
11 h), input size (1280 versus 1536) and architecture (stock versus a P2 head).
Every effect measured in this project since Round 15 was an effect on stage 2.

**Stage 2 loses on held-out images in 4 runs out of 5**, by up to 0.032, while
winning on the validation split every time. Validation is the split early
stopping is allowed to look at, so that pattern is the fine-tune fitting
validation rather than learning.

**And stage 1 has never been allowed to finish.** `STAGE1_SHARE` caps it at
0.30 of the epochs, so v79 ran 18 and v80 ran 15, and both peaked on their very
last epoch, still climbing.

Run **v81** (`johnandreimartinez/acra-train-v81`, pushed 5 Oct) tests this:
`RUN_STAGE2 = False`, `STAGE1_SHARE 1.00`, `MAX_STAGE1 90`. See
`Kaggle/EXPERIMENT_PLAN.md` Round 22 for how to read its result.

### Open problems worth real effort

- **The export picks the wrong model, measured.** Cell 8 chooses stage 1 or
  stage 2 by whichever scored higher on the **validation** split. On clean data
  it has been wrong 4 times out of 5, giving away up to 0.032 per run. Cell 8
  now carries a comment saying so.
- **It is much worse on photos than on scans, and the obvious fix failed.**
  v79 measured scan 0.7210 against photo 0.5572, a gap of **+0.164**. ACRA is a
  tool someone points a phone at, so the photo number is the one that matters.
  v80 tried a keystone warp and the gap widened to +0.1725. Still open. Likely
  candidates now: focus, lighting, shadow and glare, or simply more photographs
  in training.
- **`exclude-person` is the worst class at 0.352 mAP50** and its labels are
  generated by a COCO model at `COCO_CONF = 0.90`. A threshold that high only
  labels obvious people, so real unlabelled people in the images punish the
  model for finding them. The knob is in the trainer and has not been swept on
  the clean bench.

## 4. How training works

`Kaggle/kaggle_train.py` is the **single source of truth**. Edit it, never a
notebook. Then:

    KAGGLE_OWNER=zeref824 python Kaggle/make_notebook.py 81
    kaggle kernels push -p Kaggle/notebooks/v81

`make_notebook.py` splits the file on `# %% [Cell N]` markers, one marker per
notebook cell, and writes a new folder per version. One folder per run because
Kaggle's API only ever serves a kernel's **latest** run: push a new version of
the same slug and the previous run's weights become unreachable.

**`make_notebook.py` defaults the owner to the main account.** Always pass
`KAGGLE_OWNER=zeref824` or check the generated `kernel-metadata.json` before
pushing. This has gone wrong before.

Scoring is a separate CPU notebook, which costs no GPU quota:

    KAGGLE_OWNER=zeref824 SCORE_DATASET=acra-mary-andrei-raw python Kaggle/score_notebook.py v80

Then rename the folder and its `id`/`title` to `score-newconv-v80`, so the
answer key it used is obvious from the name.

### The trap that costs whole runs

Measured 5 Oct 2026 with `zeref824/acra-crashout-probe`: a notebook wrote one
file to `/kaggle/working`, then raised an exception on purpose. `kaggle kernels
files` on it returns **zero rows**.

**A Kaggle run that does not finish keeps nothing.** So:

- Never plan a resume or a cross-account handoff around a kernel's output. A
  session killed at the 12 h limit or when the GPU quota runs out leaves no
  checkpoint, however many `save_period` snapshots it wrote.
- **Budget to finish, not to fill the quota.** `GPU_BUDGET_H` in the trainer
  exists for this. Cell 5 measures the real cost per epoch on the machine it
  got and shrinks the schedule to fit.
- `RESUME_FROM` and Cell 5b do work, but only on a run that **completed**.
  Point them at a mounted finished run and Ultralytics continues from
  `last.pt` with the optimiser state and learning-rate position intact.
- Only a crash was measured, not the 12 h timeout or a quota kill. Treat all
  three as losing the output.

### Files worth reading before changing anything

| file | what it holds |
|---|---|
| `Kaggle/kaggle_train.py` | the whole trainer, heavily commented with why each number is what it is |
| `Kaggle/EXPERIMENT_PLAN.md` | every round, its question, and its result |
| `docs/ANNOTATION-CONVENTION-GAP.md` | why the old benchmark was invalid |
| `docs/MODEL-REGRESSION.md` | the live model and the filename mismatch |
| `code/pipeline/reencoding.py` | the colour algorithm, 598 lines |
| `TODO.md` | what is running now and what is blocked on John |

## 5. The re-encoding algorithm

Constants, all deliberate: separation target 24.0, detection floor 20.0,
red-green pair threshold 35.0, naturalness budget 12.0, max chroma shift 8.0,
confidence 0.45, default severity 0.8, cluster floor 12. Deuteranopia pins
severity to 1.00.

Two defensive facts that look like bugs and are not:

- `NEUTRAL_CHROMA = 12.0` and `_is_neutral()` keep near-grey colours still.
  Text, ink and paper must not move. A greyscale page is correctly left alone.
- `reencoding.py:255`, `if protected[ci] and protected[cj]: return False` is
  why some conflicts are reported and not fixed. When both colours are
  protected there is no legal move.

**Its metrics cannot reach 100%, and that is structural, not a defect.** Four
reasons: protected neutrals cannot move; the sRGB gamut is finite so some
shifts have nowhere to go; deutan vision collapses a whole axis of colour, so
two colours can be genuinely indistinguishable after simulation; and the
separation target and the naturalness budget pull against each other. 100% is
trivially reachable by throwing away naturalness, which would defeat the point.

## 6. Standing rules, learned from things that broke

These are not preferences. Each one has an incident behind it.

- **Never put AI attribution in a commit.** No `Co-Authored-By`, no "Generated
  with", no model name. A `commit-msg` hook strips them and refuses a commit
  authored by an AI. Commits are authored `Zeref538
  <martinezjandrei8425@gmail.com>`.
- **Never pass `--no-verify`**, and never override `core.hooksPath`. Both are
  blocked. If a hook refuses, fix the cause.
- **Never deploy a model John has not approved.** The live model stays until he
  says otherwise.
- **Never run heavy compute on John's PC.** It is the bottleneck. Training and
  scoring go to Kaggle.
- **Ask before switching the Kaggle CLI to, or pushing to, the main account**
  (`johnandreimartinez`). Work lives on `zeref824`.
- **Never spend API credits.** John is on the Claude Pro plan and has no API
  account.
- **Roboflow is read-only.** Look, do not edit or delete.
- **No em dashes** in anything written to a file.
- **Get a design reference John picked before building any UI.** Four full
  design rounds were rejected in a row.

## 7. Credentials: what exists and where

**No values here.** Ask John for a value when you need one, and never write it
into a file, a commit, or a chat log.

| name | what it is for | where it lives |
|---|---|---|
| `VITE_SUPABASE_URL` | which Supabase project the frontend talks to | `.env`, and Vercel project settings |
| `VITE_SUPABASE_ANON_KEY` | Supabase public client key, safe in a browser by design, still not committed | `.env`, and Vercel project settings |
| `VITE_API_URL` | the Hugging Face Space the frontend calls | `.env.example` shows the shape, real value in Vercel |
| `VERCEL_OIDC_TOKEN` | short-lived, written by `vercel` CLI | `.env.local`, regenerated, never typed by hand |
| Kaggle API token | CLI auth for pushing and pulling notebooks | `~/.kaggle/`, with per-account backups. Not read while writing this doc: a safety check blocked it and it was not needed |
| Roboflow API key | reading the annotated dataset | a Kaggle Secret on the training notebook, under the labels `ROBOFLOW_API_KEY`, `roboflow_api_key` or `ROBOFLOW`. **Never commit it.** |
| Hugging Face token | pushing the backend Space | John's HF account |

Every `.env*` file is covered by `.env*` at `.gitignore:92`, confirmed with
`git check-ignore -v`. A `pre-commit` hook also refuses staged secrets.

The Kaggle CLI is **not on PATH** on John's machine. Full path:

    C:\Users\johna\AppData\Roaming\Python\Python314\Scripts\kaggle.exe

### One credential task that is open

A handoff that survives a killed run needs the kernel to upload `last.pt` to a
Kaggle Dataset while it trains, which needs a Kaggle API token inside the
kernel under **Add-ons -> Secrets**. Not built, because only John can add the
secret.

## 8. Other things to know

- **The repo is solo.** No pull requests: branch, test, `merge --ff-only`,
  push.
- **Vercel routing will fool a test.** `vercel.json` rewrites `/(.*)` to `/`,
  so a missing file still returns **200** with the app's HTML. A near-miss
  happened here: seven paths all returned 200 and looked fine. Always check
  the **content**, never the status code.
- **SEO is live and thin.** `robots.txt`, `sitemap.xml`, per-page titles via
  `src/hooks/useSeo.js`, Open Graph tags, JSON-LD, and a Search Console
  verification tag. The real limiter is that the home page has about **14
  readable words**. Google runs JavaScript; Facebook, Twitter/X and LinkedIn
  do not, which is why `index.html` carries generic site-wide `og:` tags.
- **Parked, carried over:** the three items in
  `docs/reviews/OPEN_DECISIONS.md`, Appendix A screenshots in the manual,
  `buildForm` at script.google.com, the incentive line on the consent form,
  and `JOB_EXPIRY_HOURS` on the Hugging Face Space.

## 9. How John wants to be talked to

Written down because it is a real constraint on anything handed back to him.

- Beginner level, plain words. Explain jargon in the same sentence that uses
  it.
- Short sections with bold headings and one idea per bullet. Not paragraphs.
- Say what was measured and how, failures included. Never report a job as
  having produced the right thing just because it exited 0.
- Teach while working: name the tool, the flag, the file, and why.
- Steps he clicks himself get numbered, one action each, with the real button
  text.
