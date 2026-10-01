# Full program audit against the thesis paper

Audited 1 Oct 2026 against `ACRA_THESIS_CHAP1-3.md` at commit `d984876`.

Re-encoding is audit-only by standing instruction, so **nothing here has been
changed**. Every finding is evidence plus a location, for John to rule on.

## Scope

Every branch was checked for re-encoding commits, then the pipeline was read
line by line against the paper's stated algorithm and parameters.

## 1. Branches: nothing is stranded

| branch | commits not on `main` | touches re-encoding |
|---|---|---|
| `origin/milder-dynamic-reencoding` | 0 (fully merged) | yes, merged |
| `origin/daltonver` | 0 (fully merged) | yes, merged |
| `origin/optimization` | 2 | no (gitignore, README, deleted backend files) |
| `hf/main` (live backend) | identical `code/pipeline/` | n/a |

Checked with `git log --oneline main..<branch>` and
`git diff --stat main hf/main -- code/pipeline/`.

**All re-encoding work is on `main`, and the deployed backend's pipeline is
byte-identical to `main`.** The two unmerged `optimization` commits are
housekeeping and carry no algorithm change.

Commits that touched the re-encoding core, oldest last: `0dcc0d9` (Machado
2009), `eeae04d` (Brettel 1997), `2e38c42` (green naturalness guard), `4426de8`
(asymmetric pinned headroom), `ccf22af` (detector-driven resolution), `3611453`
(post-reencode rescan), `04b25c1` (21 review fixes, aligned to Chapter 3),
`d349bf5`, `a232e1f`, `3dd4087`.

## 2. What matches the paper

Verified against the code, not assumed:

| paper claim | code | status |
|---|---|---|
| Downsample above 1,500,000 px | `max_proc_pixels = 1_500_000` | match |
| Restore with bicubic | `Image.Resampling.BICUBIC` | match |
| CLAHE on LAB L\*, then linearise | `_clahe_preprocess_to_linear` | match |
| FCM fuzziness m = 2.0 | `m: float = 2.0` | match |
| FCM stop at 0.006, max 40 iters | `eps = 0.006`, `max_iter = 40` | match |
| Subsample above 12,000 px | `max_pixels = 12000` | match |
| CIEDE2000 threshold 20.0 | `threshold = 20.0` | match |
| Red-green threshold raised to 35.0 | `rg_separation_threshold = 35.0` | match |
| Discard pairs below ΔE 12.0 | `if de_orig < 12.0` | match |
| Target separation ΔE >= 24.0 | `target_de = 24.0` | match |
| CIEDE2000 with kL = kC = kH = 1 | documented and implemented | match |
| Naturalness gate ΔE_original < 12 | `naturalness < 12.0` | match |
| Machado 2009 is the default model | `method: str = "machado2009"` | match |

**Frontend/backend parity holds.** The Machado tables in
`src/lib/cvdSimulation.js` and `code/pipeline/cvd_simulation.py` were compared
numerically: 99 values each per CVD type, maximum absolute difference
**0.00e+00**. The viewport and the backend simulate identically.

**Tests are green**: 63 backend (`python -m pytest -q` in `code/`) and 52
frontend (`npx vitest run`), 115 total, no failures.

## 3. Findings

### F1 (high) The severity slider is effectively quantised to steps of 0.1

`code/pipeline/cvd_simulation.py:309`

```python
alpha = severity - s_lower / 10.0
```

Python divides before subtracting, so this is `severity - (s_lower / 10)`. For
severity 0.55 that gives `0.55 - 0.5 = 0.05`. The value it needs is the
*fraction between two table steps*, `severity * 10 - s_lower`, which is `0.5`.

**Alpha is 10x too small at every severity.** Measured across the range:

| severity | alpha as coded | should be |
|---|---|---|
| 0.05 | 0.050 | 0.500 |
| 0.25 | 0.050 | 0.500 |
| 0.55 | 0.050 | 0.500 |
| 0.75 | 0.050 | 0.500 |
| 0.95 | 0.050 | 0.500 |

The blend is therefore at most 10% of the upper matrix, so the simulation sits
almost exactly on the **lower** 0.1 step. Dragging the slider from 0.51 to 0.59
changes the simulated view hardly at all.

**Scope, which is the part that matters for the paper.** At exact multiples of
0.1 the error cancels: alpha is 0 both ways. The UI default is
`severity: 0.8`, and deuteranopia pins to `1.0`
(`src/lib/processDefaults.js`). **Both are safe.** But the slider's `step` is
`0.01` (`CVDControls.jsx:49`), so 90 of its 101 positions land on a value the
bug quantises.

So any figure produced at 0.8 or 1.0 is unaffected, and any figure produced at
a dragged intermediate severity is not the severity it claims to be.

The same error is in the frontend at `src/lib/cvdSimulation.js:67`
(`const alpha = s - sLower / 10.0`), so the viewport is wrong in the same way
and by the same amount, which is why no visual comparison exposes it.

It reaches `metrics.py:81`, `reencoding.py:219` and `reencoding_mild.py:99`, so
the reported ΔE numbers inherit it.

### F2 (high) The paper describes different reconstruction maths than the code runs

The paper, under "Re-encoding Framework", says pixel reconstruction is
"inverse-distance weighting of center shifts".

`code/pipeline/__init__.py:384-400` actually does:

1. squares the fuzzy memberships (`W_sharp = W * W`)
2. box-blurs each membership channel with a 3x3 `uniform_filter`
3. renormalises the rows
4. applies the shifts (`W_sharp @ shifts`)
5. Gaussian-blurs the resulting shift field at sigma 1.5

That is squared-membership weighting with two spatial smoothing passes. There
is no inverse-distance term anywhere, and the paper does not mention either
smoothing step. A panelist reading the methods section and then the code would
not recognise one from the other.

### F3 (medium) The red-green cluster floor is 12 in code, 8 in the paper

The paper: "if there are any red and green colors in the region, it will take at
least eight clusters."

`code/pipeline/auto_clusters.py:295-301`:

```python
if rg_ratio > 0.05:
    best_k = max(best_k, min(12, effective_k_max))
if rg_ratio > 0.15:
    bonus = int(best_k * 0.35 * min(1.0, rg_ratio / 0.25))
    best_k = min(effective_k_max, best_k + bonus)
```

The floor is **12**, not 8, and there is a second escalation above 15%
red-green energy that the paper does not describe at all.

### F4 (medium) `fcm.py`'s own docstring contradicts the code and the paper

`code/pipeline/fcm.py:11-14` claims:

| | docstring | code | paper |
|---|---|---|---|
| epsilon | 0.001 | 0.006 | 0.006 |
| max_iter | 100 | 40 | 40 |
| n_clusters | 5 normal / 3 small | chosen by `estimate_n_clusters` | n/a |

The code agrees with the paper; the docstring is stale on all three. It is the
first thing a reader opens, so it reads as the paper being wrong when it is not.

### F5 (medium) The test suite cannot catch F1

`code/tests/test_cvd_simulation.py:104-113` checks severities **0.0, 0.5 and
1.0** only. Those are exactly the multiples of 0.1 where F1's error cancels, so
the assertions pass identically with the bug and without it.

The gap is a missing case, not a wrong one: no test uses a severity between the
table steps. One assertion at 0.55 would have caught this.

### F6 (medium) Reported detection accuracy was measured at a different input size than the deployed model uses

The live model is `acra_medium_v7_best.onnx` (`segmentation.py:43`), and the
code notes its ONNX input is fixed at **640** (`segmentation.py:458`).

Every bench figure in `Kaggle/EXPERIMENT_PLAN.md` carries `"imgsz": 1536`.

So the accuracy numbers on record describe the models at 1536, while the
deployed system runs at 640. They are not figures for the shipped system. The
deployed model is also v7, while the experiment log's best model is **v68**
(clean mAP50 0.9379). Nothing is deployed from the sweep by instruction, which
is fine, but the paper should not quote sweep numbers as the system's.

### F7 (low) `pass_resolution_rate` is a boolean named like a rate

`metrics.py:333` sets `"pass_resolution_rate": resolution_rate > 0.80`, a
boolean. The frontend reads it with `Boolean(...)`
(`src/lib/api.js:20`), which is correct **because** it is already a bool. If
anyone ever changes it to carry the rate itself, every non-zero rate silently
becomes "Pass". Rename to `pass_resolution` or assert the type.

### F8 (low) Stale naturalness figure in a frontend comment

`src/lib/api.js:28` says the budget is "chroma <= 10"; the code uses
`max_delta_chroma: float = 8.0` (`__init__.py:178`).

## 4. Previously reported issues, re-checked

| issue | status |
|---|---|
| Severity interpolation (`severity - s_lower/10.0`) | **still present**, see F1 |
| Inverted pass/fail resolution badge | **fixed**. `metrics.py:225` sets `resolution_rate = 1.0` when there are no conflicts, so a clean image reads Pass. Frontend agrees (`api.js:21`). Verified by reading both sides. |

## 5. What this means for the defence

Nothing here breaks the system's core claim. The thresholds, colour-space
maths, clustering parameters and simulation model all match the paper, and
frontend/backend parity is exact.

Two things would not survive a careful panelist:

- **F2**, because the methods section describes an algorithm the code does not
  implement. This is a writing fix, not a code fix: describe squared-membership
  weighting and the two smoothing passes.
- **F1**, if any reported figure was produced at a dragged severity rather than
  the 0.8 default or 1.0. Worth confirming which severities the recorded runs
  used before quoting them.

F3 and F4 are one-line text corrections. F5 is one missing test case.
