# Weekly audit instructions

This file is the prompt for the scheduled cloud agent "ACRA weekly paper-vs-code
audit". Editing this file changes what the weekly run does. The routine itself
only says "read this file and follow it", so nothing needs re-scheduling.

ACRA detects red-green colour conflicts with YOLOv8 and re-encodes them in
CIELAB for deutan colour vision deficiency. It is John's undergraduate thesis,
so the code has to match what the paper claims.

## Read the baseline first

`docs/reviews/FULL_AUDIT_2026-10-01.md` is the baseline. **Report what changed
since it. Do not restate it.** A week where nothing changed should produce a
short report saying so.

The paper is `ACRA_THESIS_CHAP1-3.md`; its method is under the heading
"Adaptive Color Re-encoding Algorithm (ACRA)". The code is `code/pipeline/`
plus `src/lib/cvdSimulation.js` on the frontend.

## 1. Branches

```bash
git fetch --all
git branch -r
```

For each remote branch, `git log --oneline main..<branch>`. Flag any commit not
on `main` that touches `code/pipeline/` or `src/lib/cvdSimulation.js`.
Re-encoding work stranded off `main` is the main thing to catch. Also check the
deployed backend has not drifted:

```bash
git diff --stat main hf/main -- code/pipeline/
```

## 2. Re-verify the 13 matching claims

The baseline lists these as matching. Grep each value and report any drift:

| claim | expected |
|---|---|
| downsample limit | `max_proc_pixels = 1_500_000` |
| restore filter | bicubic |
| preprocessing order | CLAHE on LAB L\*, then linearise |
| FCM fuzziness | `m = 2.0` |
| FCM convergence | `eps = 0.006`, `max_iter = 40` |
| FCM subsample | `max_pixels = 12000` |
| CIEDE2000 threshold | `20.0` |
| red-green threshold | `35.0` |
| discard near-identical | below `12.0` |
| target separation | `target_de = 24.0` |
| CIEDE2000 factors | kL = kC = kH = 1 |
| naturalness gate | `naturalness < 12.0` |
| default sim model | `machado2009` |

## 3. Frontend/backend parity

The Machado tables must be numerically identical. Compare them properly, do not
eyeball:

```bash
python - <<'PY'
import re, sys, numpy as np
sys.path.insert(0, "code")
from pipeline.cvd_simulation import MACHADO_MATRICES
js = open("src/lib/cvdSimulation.js", encoding="utf-8").read()
for cvd in ("deutan", "protan"):
    seg = js[js.find(cvd):js.find(cvd) + 7000]
    jsn = np.array([float(x) for x in re.findall(r"-?\d+\.\d+", seg)])
    py = np.array([MACHADO_MATRICES[cvd][k] for k in sorted(MACHADO_MATRICES[cvd])]).reshape(-1)
    jsn = jsn[:len(py)]
    print(cvd, len(py), "values, max diff", np.abs(py - jsn).max())
PY
```

Anything other than 0.0 is a finding: the viewport and the backend would be
simulating differently.

## 4. Are the 8 known findings still open?

Check each, and say fixed or still open with a line number:

1. `cvd_simulation.py` severity interpolation: `alpha = severity - s_lower / 10.0`
   divides before subtracting, leaving alpha 10x too small. Fixed looks like
   `severity * 10.0 - s_lower`. Same bug in `src/lib/cvdSimulation.js`.
2. The paper says reconstruction is "inverse-distance weighting"; the code in
   `code/pipeline/__init__.py` squares the memberships and applies two spatial
   smoothing passes.
3. Red-green cluster floor is 12 in `auto_clusters.py`, 8 in the paper.
4. `fcm.py` docstring claims eps 0.001 and max_iter 100; code and paper say
   0.006 and 40.
5. `code/tests/test_cvd_simulation.py` only tests severities 0.0, 0.5 and 1.0,
   the exact values where finding 1 cancels.
6. Bench figures are all at `imgsz 1536`; the deployed model
   `acra_medium_v7_best.onnx` has a fixed 640 input.
7. `pass_resolution_rate` is a boolean named like a rate.
8. `src/lib/api.js` comment says chroma <= 10; code uses `max_delta_chroma = 8.0`.

## 5. Tests

```bash
cd code && python -m pytest -q
```

If the dependencies are not installed in the cloud sandbox, say so plainly and
move on. **Do not report tests as passing if you did not run them.** Note that
`Kaggle/upload/acra-reenc-audit` has 10 pre-existing collection errors
(`No module named 'pipeline'`) that are unrelated and expected.

## 6. New code since last week

```bash
git log --since="8 days ago" --oneline -- code/pipeline/ src/lib/
```

Read any diff that touches the re-encoding path and audit it against the paper
the same way.

## Write the report

Save to `docs/reviews/WEEKLY_AUDIT_<YYYY-MM-DD>.md`, using the real date.
Structure it as:

- **Changed since last week** (the only section that matters if short)
- **Still open** (the findings above, one line each)
- **Newly found** (with file and line number, and the evidence)
- **Verified clean** (what you checked and found correct)

Rules for the report:

- Every finding needs a file, a line number, and the actual value you saw. No
  "appears to" or "may be".
- Say what you could not check and why. An honest gap beats a guess.
- No em dashes. Use a colon, a comma, brackets, or a new sentence.
- Plain words. John reads these at beginner level.

Then commit and push to `main`:

```bash
git add docs/reviews/
git commit -m "Weekly audit: <one line on the headline finding>"
git push
```

**Do not change any code.** Re-encoding is audit-only by standing instruction.
The report is the deliverable. **Never add Co-Authored-By or any AI attribution
to the commit message.**
