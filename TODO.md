# TODO

## In Progress

- acra-train-v81 - johnandreimartinez, T4, 7 h budget, stage 2 OFF, stage 1 up to 90 epochs

## Zeref Tasks

- [ ] The Kaggle CLI is currently signed in as johnandreimartinez, not zeref824.
      Switch it back with: cp ~/.kaggle/access_token.zeref824.saved ~/.kaggle/access_token
      Leave it on the main account while v81 is being harvested.
- [ ] Decide whether a kill-proof handoff is worth a Kaggle Secret
- [ ] Delete the disabled weekly routine at https://claude.ai/code/routines
- [ ] Check Search Console -> Pages around 12 Oct 2026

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

Cleared 2 Oct 2026 at John's request. The three audit items are parked, not
dropped: they live in `docs/reviews/OPEN_DECISIONS.md` and nothing is lost.

## Recurring

- Weekly paper-vs-code audit runs every Monday 09:00 Manila as a cloud agent.
  Its brief is `docs/reviews/WEEKLY_AUDIT_PROMPT.md`: edit that file to change
  what the run does, no re-scheduling needed.
  Routine: https://claude.ai/code/routines/trig_01Rr35bU6CUxi1mGjT8hq2kh

## Pending

- [ ] `acra-train-v76` on zeref824: IMGSZ 1280, the only change from v75.
      Score it when it finishes.
- [ ] `acra-train-v75` has finished and is NOT scored yet. It is the direct
      challenger to v68 at the full budget with the settled cutoff.
