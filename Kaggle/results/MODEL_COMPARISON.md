# ACRA detector — every trained model, side by side

For the team. Pick a model from this, not from memory.

All scores are on the **held-out test split** (never trained on, never used to
pick a checkpoint). Bold = best value in that column. `F1` is the harmonic mean
of that model's own precision and recall — one number for "how balanced is it".

**Two things to read first.**

1. Run-to-run noise is about **±0.01 mAP50**, measured from v11 vs v12 (same
   data, same code, only the schedule differed). Anything closer than that is
   not a real difference — don't pick a model over a 0.005 gap.
2. The test split is **50 images**. `exclude-person` rests on **10** of them
   (304 boxes). Small sample; treat per-class numbers as directional.

---

## Table 1 — per class

Rows are the models. `inst` = how many boxes of that class exist in the test
split, so you can see how much each score rests on.

| model | res | class | inst | Precision | Recall | mAP50 | mAP50-95 | F1 |
|---|---|---|---|---|---|---|---|---|
| **v1** team-datav1 | 640 | exclude-person | 249 | 0.347 | 0.133 | 0.139 | 0.091 | 0.192 |
| | | roi-color | 500 | 0.723 | 0.541 | 0.605 | 0.453 | 0.619 |
| | | roi-object | 251 | 0.799 | 0.796 | 0.825 | 0.745 | 0.797 |
| | | roi-symbol | 561 | 0.730 | 0.699 | 0.731 | 0.570 | 0.714 |
| | | roi-text | 399 | 0.636 | 0.655 | 0.621 | 0.443 | 0.645 |
| **v5** andrei-datav1 | 1024 | exclude-person | 181 | 0.529 | 0.564 | 0.528 | 0.320 | 0.546 |
| | | roi-color | 155 | 0.708 | 0.684 | 0.714 | 0.608 | 0.696 |
| | | roi-object | 101 | 0.818 | 0.861 | 0.906 | **0.866** | 0.839 |
| | | roi-symbol | 243 | **0.960** | 0.781 | 0.857 | 0.778 | **0.861** |
| | | roi-text | 206 | **0.885** | 0.788 | 0.869 | 0.707 | 0.834 |
| **v6** andrei-datav2 | 1024 | exclude-person | 181 | 0.522 | 0.569 | 0.515 | 0.291 | 0.544 |
| | | roi-color | 155 | 0.636 | 0.721 | 0.716 | 0.596 | 0.676 |
| | | roi-object | 101 | 0.858 | 0.891 | 0.907 | 0.860 | **0.874** |
| | | roi-symbol | 243 | 0.900 | 0.786 | 0.832 | 0.757 | 0.839 |
| | | roi-text | 206 | 0.820 | 0.782 | 0.832 | 0.658 | 0.801 |
| **v7** team-datav2 | 640 | exclude-person | 246 | 0.405 | 0.240 | 0.236 | 0.147 | 0.301 |
| | | roi-color | 493 | 0.741 | 0.548 | 0.595 | 0.452 | 0.630 |
| | | roi-object | 238 | 0.790 | 0.759 | 0.811 | 0.748 | 0.774 |
| | | roi-symbol | 555 | 0.744 | 0.741 | 0.745 | 0.581 | 0.742 |
| | | roi-text | 394 | 0.635 | 0.687 | 0.660 | 0.494 | 0.660 |
| **v8** team-datav3 | 640 | exclude-person | 126 | 0.558 | 0.556 | 0.561 | 0.380 | 0.557 |
| | | roi-color | 493 | 0.719 | 0.499 | 0.564 | 0.399 | 0.589 |
| | | roi-object | 238 | 0.731 | 0.717 | 0.734 | 0.663 | 0.724 |
| | | roi-symbol | 555 | 0.790 | 0.690 | 0.734 | 0.570 | 0.737 |
| | | roi-text | 394 | 0.626 | 0.579 | 0.579 | 0.397 | 0.602 |
| **v9** team-datav4 | 640 | exclude-person | 126 | 0.445 | 0.484 | 0.435 | 0.281 | 0.464 |
| | | roi-color | 493 | 0.714 | 0.554 | 0.571 | 0.435 | 0.624 |
| | | roi-object | 238 | 0.846 | 0.721 | 0.788 | 0.728 | 0.779 |
| | | roi-symbol | 555 | 0.760 | 0.724 | 0.736 | 0.578 | 0.742 |
| | | roi-text | 394 | 0.628 | 0.692 | 0.653 | 0.484 | 0.658 |
| **v10** person-only | 640 | exclude-person | 126 | 0.683 | 0.496 | 0.553 | 0.357 | 0.575 |
| | | *(single-class model — no other classes)* | | | | | | |
| **v11** andrei-datav3 | 1024 | exclude-person | 304 | 0.757 | 0.565 | 0.629 | 0.336 | 0.647 |
| | | roi-color | 153 | 0.775 | 0.784 | **0.790** | **0.674** | **0.779** |
| | | roi-object | 93 | 0.826 | **0.916** | **0.919** | **0.866** | 0.869 |
| | | roi-symbol | 230 | 0.919 | 0.800 | 0.852 | 0.777 | 0.855 |
| | | roi-text | 205 | 0.845 | **0.829** | 0.871 | 0.698 | **0.837** |
| **v12** andrei-datav4 | 1024 | exclude-person | 304 | 0.759 | 0.582 | 0.623 | 0.346 | 0.659 |
| | | roi-color | 153 | 0.777 | 0.774 | 0.786 | 0.670 | 0.775 |
| | | roi-object | 93 | 0.838 | 0.914 | 0.888 | 0.833 | **0.874** |
| | | roi-symbol | 230 | 0.901 | 0.787 | 0.842 | **0.781** | 0.840 |
| | | roi-text | 205 | 0.838 | 0.810 | 0.877 | **0.725** | 0.824 |
| **v13** andrei-datav5 | 1024 | exclude-person | 304 | 0.716 | 0.557 | 0.597 | 0.339 | 0.627 |
| | | roi-color | 153 | **0.792** | 0.699 | 0.775 | 0.646 | 0.743 |
| | | roi-object | 93 | **0.865** | 0.860 | 0.897 | 0.841 | 0.862 |
| | | roi-symbol | 230 | 0.855 | 0.813 | **0.872** | 0.774 | 0.833 |
| | | roi-text | 205 | 0.879 | 0.778 | **0.897** | 0.717 | 0.825 |
| **v14** andrei-datav6 | 1536 | exclude-person | 304 | **0.844** | 0.712 | **0.786** | **0.463** | **0.772** |
| | | roi-color | 153 | 0.750 | 0.693 | 0.759 | 0.609 | 0.720 |
| | | roi-object | 93 | 0.805 | 0.849 | 0.884 | 0.804 | 0.826 |
| | | roi-symbol | 230 | 0.887 | 0.782 | 0.835 | 0.739 | 0.831 |
| | | roi-text | 205 | 0.771 | 0.741 | 0.797 | 0.621 | 0.756 |
| **v15** andrei-datav7 | 1024 | exclude-person | 304 | 0.763 | 0.622 | 0.683 | 0.371 | 0.685 |
| | | roi-color | 153 | 0.719 | 0.702 | 0.774 | 0.618 | 0.710 |
| | | roi-object | 93 | 0.792 | 0.882 | 0.889 | 0.845 | 0.835 |
| | | roi-symbol | 230 | 0.876 | 0.787 | 0.859 | 0.756 | 0.829 |
| | | roi-text | 205 | 0.815 | 0.712 | 0.784 | 0.604 | 0.760 |
| **v16** andrei-datav8 | 1536 | exclude-person | 304 | 0.832 | 0.694 | 0.765 | 0.427 | 0.757 |
| | | roi-color | 153 | 0.719 | 0.719 | 0.766 | 0.622 | 0.719 |
| | | roi-object | 93 | 0.794 | 0.849 | 0.873 | 0.787 | 0.821 |
| | | roi-symbol | 230 | 0.890 | 0.776 | 0.841 | 0.758 | 0.829 |
| | | roi-text | 205 | 0.807 | 0.794 | 0.841 | 0.675 | 0.800 |
| **v17** andrei-datav9 *(shipped)* | 1536 | exclude-person | 304 | 0.819 | 0.717 | 0.775 | 0.430 | 0.765 |
| | | roi-color | 153 | 0.720 | 0.754 | 0.759 | 0.631 | 0.737 |
| | | roi-object | 93 | 0.787 | 0.892 | 0.902 | 0.812 | 0.836 |
| | | roi-symbol | 230 | 0.859 | 0.796 | 0.841 | 0.764 | 0.826 |
| | | roi-text | 205 | 0.782 | 0.805 | 0.811 | 0.645 | 0.793 |
| **v18** andrei-datav10 | 1280 | exclude-person | 304 | 0.778 | 0.716 | 0.757 | 0.431 | 0.746 |
| | | roi-color | 153 | 0.687 | 0.733 | 0.719 | 0.582 | 0.709 |
| | | roi-object | 93 | 0.802 | 0.892 | 0.896 | 0.817 | 0.845 |
| | | roi-symbol | 230 | 0.863 | **0.817** | 0.860 | 0.756 | 0.839 |
| | | roi-text | 205 | 0.749 | 0.815 | 0.797 | 0.628 | 0.781 |
| **v19** andrei-datav11 | 1536 | exclude-person | 304 | 0.769 | **0.750** | 0.782 | 0.457 | 0.759 |
| | | roi-color | 153 | 0.704 | **0.808** | 0.750 | 0.596 | 0.752 |
| | | roi-object | 93 | 0.761 | 0.892 | 0.907 | 0.847 | 0.821 |
| | | roi-symbol | 230 | 0.874 | 0.804 | 0.830 | 0.748 | 0.838 |
| | | roi-text | 205 | 0.768 | 0.809 | 0.793 | 0.612 | 0.788 |

Instance counts differ between rows because the dataset changed. v1/v7/v8/v9
are the team's export; v5/v6 are the first re-annotation; v11 onward are the
second. Compare within a dataset family, not across.

---

## Table 2 — overall (all classes averaged) + speed

`detect` is **measured**: median of 9 ONNX Runtime calls with threads capped at
2, which is what the free Hugging Face Space gets. 640 and 1536 are real
timings from the actual exported models; 1024 and 1280 are scaled from those
two (cost grows with pixel count — measured exponent 2.07, near the theoretical
2.0, so the scaling is trustworthy).

| model | res | mAP50 | mAP50-95 | Precision | Recall | F1 | detect, 2 vCPU | per page, est. |
|---|---|---|---|---|---|---|---|---|
| v1 team-datav1 | 640 | 0.584 | 0.460 | 0.647 | 0.565 | 0.603 | 0.47 s | ~2–4 s |
| v5 andrei-datav1 | 1024 | 0.775 | 0.656 | 0.780 | 0.736 | 0.757 | 1.23 s* | ~3–5 s |
| v6 andrei-datav2 | 1024 | 0.761 | 0.632 | 0.747 | 0.750 | 0.748 | 1.23 s* | ~3–5 s |
| v7 team-datav2 | 640 | 0.609 | 0.484 | 0.663 | 0.595 | 0.627 | 0.47 s | ~2–4 s |
| v8 team-datav3 | 640 | 0.635 | 0.482 | 0.685 | 0.608 | 0.644 | 0.47 s | ~2–4 s |
| v9 team-datav4 | 640 | 0.637 | 0.501 | 0.679 | 0.635 | 0.656 | 0.47 s | ~2–4 s |
| v10 person-only | 640 | 0.553 | 0.357 | 0.683 | 0.496 | 0.575 | 0.47 s | — |
| v11 andrei-datav3 | 1024 | 0.812 | 0.670 | **0.824** | 0.779 | **0.801** | 1.23 s* | ~3–5 s |
| v12 andrei-datav4 | 1024 | 0.803 | **0.671** | 0.823 | 0.773 | 0.797 | 1.23 s* | ~3–5 s |
| v13 andrei-datav5 | 1024 | 0.808 | 0.663 | 0.821 | 0.742 | 0.779 | 1.23 s* | ~3–5 s |
| v14 andrei-datav6 | 1536 | 0.812 | 0.647 | 0.811 | 0.756 | 0.782 | 2.86 s | ~5–8 s |
| v15 andrei-datav7 | 1024 | 0.798 | 0.639 | 0.793 | 0.741 | 0.766 | 1.23 s* | ~3–5 s |
| v16 andrei-datav8 | 1536 | 0.817 | 0.654 | 0.809 | 0.766 | 0.787 | 2.86 s | ~5–8 s |
| **v17 andrei-datav9** *(shipped)* | 1536 | **0.818** | 0.656 | 0.793 | 0.793 | 0.793 | 2.86 s | ~5–8 s |
| v18 andrei-datav10 | 1280 | 0.806 | 0.643 | 0.776 | 0.795 | 0.785 | 1.96 s* | ~4–6 s |
| v19 andrei-datav11 | 1536 | 0.812 | 0.652 | 0.775 | **0.813** | 0.794 | 2.86 s | ~5–8 s |

\* scaled from the two measured points, not timed directly.

**"per page" is an estimate, not a measurement.** It adds the rest of the
pipeline — mask building, fuzzy c-means colour clustering, re-encoding — which
took 1.3–2.1 s locally and does not depend on the detector's resolution, then
allows the 1.3–1.8× that a shared Space CPU typically runs slower than a
laptop core. The only exact number comes from timing the live endpoint, which
needs a Supabase login.

Thesis thresholds, for reference: mAP50 floor 0.50 / target 0.70 · mAP50-95
0.30 / 0.45 · precision 0.60 / 0.70 · recall 0.55 / 0.65 · F1 0.57 / 0.67.
Every model from v11 on clears every target.

---

## What the numbers actually say

**Resolution buys `exclude-person` and costs everything else a little.**

| | 1024 (v11) | 1536 (v17) | change |
|---|---|---|---|
| exclude-person mAP50 | 0.629 | 0.775 | **+0.146** |
| roi-color | 0.790 | 0.759 | −0.031 |
| roi-object | 0.919 | 0.902 | −0.017 |
| roi-symbol | 0.852 | 0.841 | −0.011 |
| roi-text | 0.871 | 0.811 | −0.060 |
| detect time | 1.23 s | 2.86 s | **2.3× slower** |

People in these posters are often small figures in a crowd scene. At 1024 they
land on too few pixels for the network's smallest detection grid to describe;
at 1536 they clear it. Text and colour blocks were already big enough, so they
gain nothing and lose a bit — bigger input means each training batch had to be
smaller, and the augmentation crops land differently.

**The biggest lever was never a setting.** Every model trained on the team's
export scored 0.58–0.64 mAP50. Every model trained on the re-annotated set
scored 0.80–0.82. Annotation quality moved the score by ~0.20; every training
change we tried moved it ±0.02. If anyone wants another jump, it comes from
labels, not hyperparameters.

---

## The choice, plainly

**v17 (1536) — what is deployed now.** Best overall mAP50, and
`exclude-person` at 0.775 instead of 0.629. Costs ~2.3× the detection time.
Pick this if protecting people in the image matters more than a couple of
points on text.

**v11 (1024) — the fast one.** Best precision, best F1, best roi-color and
roi-object, 2.3× faster. Its weakness is `exclude-person` at 0.629 — the class
whose whole job is to stop a person's skin being recoloured.

**v19 (1536) — if false negatives worry you more.** Highest recall of any run
(0.813) and near-top `exclude-person`. It finds more and is wrong slightly more
often.

Recommendation: **stay on v17.** The class it wins is the one with a safety
meaning, and 5–8 s per page is acceptable for a demo. If the panel finds the
wait awkward, switching back to a 1024 model is one line in the `Dockerfile`
(`ARG MODEL_FILE`) and a push — both models are already in the
`Zeref8425/acra-models` repo.

**Open item the team should know about:** `exclude-person` is currently
*detected* but not *acted on*. Nothing in the pipeline skips those regions, so
people are re-encoded like any other area — measured at 2.7–3.3× the average
colour shift on three real pages. Fixing it means subtracting person regions
from the other masks in `_get_yolo_masks`, which sits in the re-encoding path.
Needs a decision before defense. Details in `docs/PRE_DEFENSE_AUDIT.md`.

---

Reproduce: per-class numbers come from each run's `acra-train-v*.log`, timings
from an ONNX Runtime session with `intra_op_num_threads = 2`.
