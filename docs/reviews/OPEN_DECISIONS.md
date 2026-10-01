# Three open items from the 1 Oct audit

Five of the eight audit findings are fixed in code (commit `7e9a10a`). These
three are left open because each one is a choice, not a repair. For every item:
what is wrong, which side to change, what changing it costs, and who does it.

Full evidence: `docs/reviews/FULL_AUDIT_2026-10-01.md`.

---

## 1. Reconstruction: the methods section describes a different algorithm

**Where:** `code/pipeline/__init__.py:384-400`, and Chapter 3 under
"Re-encoding Framework".

**What the paper says.** Pixel reconstruction is "inverse-distance weighting of
center shifts".

**What the code does.** Squares the fuzzy memberships, smooths each membership
channel with a 3x3 mean filter, renormalises, applies the shifts, then smooths
the resulting shift field with a Gaussian at sigma 1.5.

These are not the same method, and the paper does not mention either smoothing
pass.

### Change the paper. Do not change the code.

The smoothing is what keeps cluster boundaries from banding, so removing it to
make the sentence true would make the corrected images visibly worse. Nobody
should defend a product that was degraded to match a paragraph.

**What it entails:** replace the two sentences in Chapter 3 with this.

> Center shifts are distributed to pixels by squared fuzzy membership. Each
> membership channel is first smoothed with a 3x3 mean filter and renormalised,
> and the resulting shift field is smoothed with a Gaussian (sigma = 1.5), so
> cluster boundaries do not band.

Figure 3.12 is captioned "Cluster-Center Shift Rule". Check that the formula in
it shows squared membership weights. If it shows an inverse-distance term, that
figure needs redrawing too.

**Effort:** one paragraph, plus a look at one figure.
**Risk if skipped:** this is the single most likely question in the defence. A
panelist who reads the methods section and then the code will not recognise one
from the other.
**Owner:** whoever writes Chapter 3.

---

## 2. Cluster floor: the paper says eight, the code uses twelve

**Where:** `code/pipeline/auto_clusters.py:297`, test at
`code/tests/test_auto_clusters.py:17`, and Chapter 3 under "Fuzzy C-Means".

**What the paper says.** "If there are any red and green colors in the region,
it will take at least eight clusters."

**What the code does.** Enforces a floor of 12, and above 15% red-green energy
raises the count again by up to 35%.

### Change the paper. Do not change the code.

This was tested the hard way: the code was changed to 8 and
`test_auto_clusters.py` failed with `assert k >= 12`. The 12 is deliberate and
someone wrote a test to protect it, so the code is correct and the sentence is
not. The change was reverted and the mismatch is now written into the comment
above that line.

**What it entails:** in Chapter 3, change "at least eight clusters" to "at least
twelve clusters", and add one sentence for the rule the paper never mentions:

> Where red-green content exceeds 15% of the region's chromatic energy, the
> cluster count is raised further so that fine separation is possible.

**Effort:** two sentences.
**Risk if skipped:** small on its own, but it is a second place where the paper
and the code disagree on a stated number. Two of those start to look like a
pattern rather than a typo.
**Owner:** whoever writes Chapter 3.

---

## 3. The reported accuracy is not the deployed system's accuracy

**Where:** `code/pipeline/segmentation.py:43` and `:458`,
`Kaggle/EXPERIMENT_PLAN.md`.

**The problem.** Three things are out of step.

| | what is true |
|---|---|
| Deployed weights | `acra_medium_v7_best.onnx`, which is run **v7** |
| Deployed input size | fixed **640** |
| Every recorded bench figure | measured at **imgsz 1536** |
| Best model in the sweep | **v68**, clean mAP50 0.9379 |

So the mAP numbers on record describe neither the weights that are live nor the
input size they run at. Quoting them as the system's performance would not hold
up to a check.

### This one is a real choice, and it is John's.

No model has been deployed from the training sweep, by instruction. Three ways
out, in order of preference:

**Option A: deploy v68 and re-measure at the size it will actually run.**
The honest version. The numbers then describe the shipped system. Cost: an
export, a deployment, and one scoring run at the deployed input size. Needs
John's explicit go-ahead before anything is deployed.

**Option B: score v7 at 640 and quote those numbers.**
Cheaper and changes nothing that is live. The figures will be lower than the
sweep's, because v7 is an older model at a smaller input. That is the point:
they would be true.

**Option C: quote the sweep numbers but state the conditions.**
Only acceptable if the paper says plainly that the figures are for v68 at
imgsz 1536 and that the deployed build runs v7 at 640. Weakest option, because
a reader will reasonably ask why the better model was not shipped.

**Effort:** A is a deployment plus one scoring run. B is one scoring run. C is a
paragraph.
**Risk if skipped:** the detection figures in the results chapter are not
defensible as written.
**Owner:** John decides; nothing is deployed without him saying so.

---

## Summary

| # | Item | Change | Owner | Effort |
|---|---|---|---|---|
| 1 | Reconstruction maths | **Paper** | Chapter 3 writer | 1 paragraph + 1 figure check |
| 2 | Cluster floor 8 vs 12 | **Paper** | Chapter 3 writer | 2 sentences |
| 3 | Reported vs deployed accuracy | **Code or paper** | John | depends on option |

Items 1 and 2 are writing. Item 3 needs a decision before the results chapter
can be finalised.
