# Pre-defense audit - 2026-08-24

Everything below was measured, not assumed. Commands and scripts are named so
each finding can be re-run.

---

## 1. `exclude-person` protection - was broken, now fixed

**Status: FIXED** in commit `421ed24`, deployed to the Space as `eb1b71b`.

### What was wrong

A guard did exist, in `code/pipeline/__init__.py`, but the first pass of this
audit missed it because it greps as `'exclude' in name`, not `exclude-person`:

```python
for i, name in enumerate(seg_class_names):
    nl = name.lower()
    if i == 0 or 'person' in nl or 'exclude' in nl:
        shifts[i] = 0.0
```

It zeroes the colour shift of the person *cluster*. That is not enough. Every
pixel carries a weight against *every* cluster and those weights are normalised
to sum to 1, so a pixel inside a person box still drew part of its shift from
overlapping `roi-object` and colour clusters that were not pinned:

| page | weight on pinned clusters | leaking through |
|---|---|---|
| Vol-28-No1 | 0.774 | **22.6%** |
| Vol-28-No2 | 0.813 | **18.7%** |
| Vol-29-No1 | 0.929 | **7.1%** |

Which is why people came out recoloured 2.7-3.3x harder than the page average.

### The fix

`build_protection_mask()` in `code/pipeline/segmentation.py` returns the union
of `exclude-person` detections as a mask that is 1.0 across every pixel the
detector called a person. The feather ramp grows *outside* each box - the box
is padded before blurring and re-stamped at 1.0 afterwards - so a person's own
outline is never partly protected.

It is applied at three points in `code/pipeline/__init__.py`:

1. zero the shift map at processing resolution
2. zero it again after the bicubic upscale, which can ring across the boundary
3. composite the original pixels back through the same mask, because
   sRGB -> CIELAB -> sRGB is not bit-exact and would leave a +/-1 residue

Re-encoding itself is untouched: the same clusters, conflicts and shifts are
computed exactly as before, and protected pixels simply never receive theirs.

### Verified

Held-out test split, pages with 19, 56 and 125 people:

| check | result |
|---|---|
| inside person boxes | **byte-identical to the input** (max delta 0) |
| beyond the feather ramp | byte-identical to the old code (1.3M-2.1M px) |
| team smoke tests | 5 passed |
| no-mask paths (segmentation off, small image, no downsample) | all run |

The answer to "how do you guarantee a person's skin is not recoloured?" is now
that the output inside those regions is bit-for-bit the input.

Re-run: `scratchpad/test_protection.py`, `scratchpad/why_unprotected.py`

---

## 2. Fixed this session (deployed and verified)

| what | why it mattered |
|---|---|
| Class-aware NMS | Boxes of different classes on the same pixels deleted each other. A photo panel + a person + a caption went in, **one box came out**. A person losing to `roi-object` means that face is recoloured. Also aligns serving with how ultralytics measures mAP. |
| Class-order fallback | Read `{0: roi-color, ...}`; exports are alphabetical, `exclude-person` is class **0**. Every class would have been mislabelled if a model ever loaded without metadata. |
| Input size from the model | Was hard-coded 640. The v17 export needs 1536; the old constant would have thrown a shape mismatch on every request. |
| Resize filter | PIL default is bicubic, ultralytics trains with bilinear. Measured: one extra detection on two of four pages. |
| Dockerfile model source | GitHub repo went private, so the build's anonymous `wget` 404'd (exit code 8). Models now in `Zeref8425/acra-models`, plus `test -s` so a bad download fails the build instead of shipping a 0-byte model. |
| `.gitignore` | `Kaggle/` and `dataset/` were not ignored, so `git add -A` swept in gigabytes and hung. |

Verified by: `scratchpad/test_nms.py`, `scratchpad/test_size_probe.py`,
`scratchpad/test_resize.py`, and the team's `pytest tests` (5 passed).

---

## 3. Thesis text does not match what is deployed

The manuscript describes the **team** dataset and a **640** model. The deployed
system uses **Drei's** dataset and the **1536** v17 model. Every number below is
from `Kaggle/datasets/acra-drei-v3/acra-drei-v3.zip` and the live Space.

| THESIS_CH1-5.md | says | actually |
|---|---|---|
| line 82-83 | 1,274 images -> 3,312 after augmentation (2,650/331/331) | **1,303** images (1,203 / 50 / 50) |
| line 82 | 33,774 annotations | **20,231** boxes |
| line 94 | roi-text 65.9%, roi-symbol 18.3%, roi-color 8.1%, roi-object 5.7%, exclude-person 2.1% | roi-symbol **30.9%**, roi-color **22.8%**, roi-text **22.8%**, exclude-person **12.6%**, roi-object **10.9%** |
| line 102 | 640x640, 8,400 anchor points | **1536x1536, 48,384** anchors |
| line 64 | `acra_medium_v7_best.onnx` | filename is still that, but it now **contains v17** |
| line 83 | "+/-10% hue" | Roboflow hue is degrees, not percent |

The distribution line is the most exposed: it claims `exclude-person` is 2.1% of
boxes when it is 12.6%, and that gap is the whole basis of the "rare class"
argument.

---

## 4. Numbers to present (verified, from each run's `summary.json`)

Shipped model: **v17**, YOLOv8m at 1536, trained on Drei's re-annotated set.

| metric | v17 | floor | target |
|---|---|---|---|
| mAP50 | **0.818** | 0.50 | 0.70 |
| mAP50-95 | 0.656 | 0.30 | 0.45 |
| Precision | 0.793 | 0.60 | 0.70 |
| Recall | 0.793 | 0.55 | 0.65 |
| F1 | 0.793 | 0.57 | 0.67 |

Per class (mAP50): roi-object 0.902 · roi-symbol 0.841 · roi-text 0.811 ·
exclude-person 0.775 · roi-color 0.759. **All five clear the 0.70 target.**

State these limits before anyone asks:

- Test split is **50 images**; `exclude-person` rests on **10** of them.
- Run-to-run variation is about **+/-0.01** mAP50, measured from the v11/v12 pair
  (same data, same code, different schedule). Differences smaller than that are
  noise, and most of the 16 runs sit inside it.
- The strongest result is not a hyperparameter: every team-data run scored
  0.58-0.64 and every run on Drei's labels scored 0.80-0.82. Annotation quality
  moved the score ~0.20; every training change moved it +/-0.02.

Full table: `Kaggle/results/ALL_RUNS.md`

---

## 5. Live system

| check | result |
|---|---|
| Space stage | RUNNING, commit `d3a088e` |
| `/health` | HTTP 200, `model_loaded: true` |
| `/docs` | serves Swagger |
| `/jobs` without a token | 401 - auth is enforced |
| `/process` without a token | 401 - needs a Supabase login |
| Backend URL | https://acra-thesis-acra-backend.hf.space |
| Frontend URL | `https://acra-sandy.vercel.app` - confirmed 2026-09-08 from Supabase's own `auth.site_url` via `supabase config diff`, which is the value auth links are actually built against |

Full pipeline timing with v17, run locally on real pages: **3.8-4.6 s** each
(2.5 s detection, ~0.7 s clustering). The Space has 2 vCPU and a shared CPU
typically 1.3-1.8x slower per core, so budget **5-8 s per image** in the demo.
At 640 it was closer to 1 s.

Re-run: `scratchpad/pipeline_e2e.py`

---

## 6. Smaller things

- `code/pipeline/__init__.py:210` names variables `img_linear_clahe` and
  `future_linear_clahe`, but no CLAHE is applied - it is a plain sRGB to linear
  conversion. Misleading names in code the panel may read.
- The deployed model file is named `acra_medium_v7_best.onnx` and contains v17.
  Only the build log shows which model is really inside.
- `main` is 3 commits ahead of GitHub and unpushed; a teammate works on the same
  branch.
- The rollback path if 1536 is too slow: change `ARG MODEL_FILE` in the
  Dockerfile back to `acra_medium_v7_best.onnx` and push. Both models are in the
  model repo.
