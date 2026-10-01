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

- [ ] Read the audit report and decide which findings to fix (re-encoding is
      audit-only by standing instruction, so nothing gets changed without a say-so)

## Recurring

- Weekly paper-vs-code audit runs every Monday 09:00 Manila as a cloud agent.
  Its brief is `docs/reviews/WEEKLY_AUDIT_PROMPT.md`: edit that file to change
  what the run does, no re-scheduling needed.
  Routine: https://claude.ai/code/routines/trig_01Rr35bU6CUxi1mGjT8hq2kh

## Pending

- [ ] `score-v73` and `acra-train-v74` on zeref824: check when they finish
