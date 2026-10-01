# TODO

## Claude Tasks

Full audit of the program against the thesis paper (1 Oct 2026).

- [x] Survey every branch and commit that touched re-encoding
- [x] Pull the paper's stated algorithm and parameters out of Chapter 3
- [x] Audit `cvd_simulation.py` against the paper
- [x] Audit `conflict.py` (conflict detection) against the paper
- [x] Audit `reencoding.py` against the paper
- [x] Audit `reencoding_mild.py` against the paper
- [x] Audit `metrics.py` (ΔE, pass/fail) against the paper
- [x] Audit `segmentation.py`, `fcm.py`, `auto_clusters.py`, `clahe.py`
- [x] Check frontend `src/lib/cvdSimulation.js` matches the backend
- [x] Re-verify the two known open bugs (severity interpolation, resolution badge)
- [x] Run the whole test suite, record failures
- [x] Check the deployed model matches what the paper claims
- [x] Write the audit report to `docs/`

## Zeref Tasks

Three open items from the audit, written up in `docs/reviews/OPEN_DECISIONS.md`:

- [ ] Chapter 3: replace the reconstruction paragraph (wording is in the doc),
      and check Figure 3.12 does not show an inverse-distance term
- [ ] Chapter 3: "at least eight clusters" becomes twelve, plus one sentence on
      the 15% red-green rule
- [ ] Decide the accuracy question: deploy v68 and re-measure at the deployed
      input size, or score v7 at 640 and quote that. Nothing is deployed without
      your say-so.

## Recurring

- Weekly paper-vs-code audit runs every Monday 09:00 Manila as a cloud agent.
  Its brief is `docs/reviews/WEEKLY_AUDIT_PROMPT.md`: edit that file to change
  what the run does, no re-scheduling needed.
  Routine: https://claude.ai/code/routines/trig_01Rr35bU6CUxi1mGjT8hq2kh

## Pending

- [ ] `score-v73` and `acra-train-v74` on zeref824: check when they finish
