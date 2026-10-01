# Weekly audit, 1 Oct 2026

Audited `main` at `924e357` against `ACRA_THESIS_CHAP1-3.md`. This run happened
on the same day as the baseline (`FULL_AUDIT_2026-10-01.md`), so there is no
week of new code to look at. Nothing was changed in the code.

## Changed since last week

- **No new commits** touch `code/pipeline/` or `src/lib/` in the last 8 days
  (`git log --since="8 days ago"` printed nothing).
- **One correction to the baseline, section 1.** The baseline says
  `origin/milder-dynamic-reencoding` has "0 commits not on main (fully
  merged)". Today `git log --oneline main..origin/milder-dynamic-reencoding`
  prints **127** commits, and `git merge-base main origin/milder-dynamic-reencoding`
  prints nothing. The two histories share no ancestor, so git cannot tell that
  the work is merged. The content did land: the branch tip `2e38c42` (15 Sep) is
  older than `main`, and `main` is ahead of it in `__init__.py` (it has the
  `np.rint` fix) and in `reencoding.py` (`main` has the newer
  `_simulate_lab_center` that takes severity and cvd_type). The baseline's
  "fully merged" conclusion is right about the code but wrong about the git
  history. `origin/daltonver`: 0 commits touching the pipeline path.
  `origin/optimization`: `git log --oneline main..origin/optimization` prints
  **7** commits (the baseline said 2), and 3 of them touch `code/pipeline/`:
  `41e26c9` Initial commit, `f9ce4ef` "Remove probabilistic metrics spoofing",
  and `7c1b0f6`. The branch's `code/pipeline/segmentation.py` differs from `main` by
  495 lines and `src/lib/cvdSimulation.js` is absent on it. These look like old
  history, not new re-encoding work, but I did not read their diffs, so this is
  **unchecked**. Worth a look at `f9ce4ef`, since it names metrics.
- **Finding 6 is partly answered in code.** `code/pipeline/segmentation.py`
  lines 457 to 464 now ask the model for its input size and fall back to 640.
  It no longer assumes 640. The bench-figure question is still open (below).

## Still open

1. **Open.** `code/pipeline/cvd_simulation.py:307` `alpha = severity - s_lower / 10.0`;
   `src/lib/cvdSimulation.js:67` `const alpha = s - sLower / 10.0`. Both unchanged.
2. **Open.** `code/pipeline/__init__.py:384-385` squares the memberships
   (`W_sharp = W_sharp * W_sharp`), then `:398-399` applies `gaussian_filter(sigma=(1.5, 1.5, 0))`.
   Paper lines 3050 and 4064 say inverse-distance weighting.
3. **Open.** `code/pipeline/auto_clusters.py:295-297` floor is 12
   (`min(12, effective_k_max)`). Paper line 4010 says "at least eight clusters".
4. **Open.** `code/pipeline/fcm.py:12-13` docstring says eps 0.001 and max_iter 100;
   `:146` says "default 0.001" and `:144` says "default 100". Real defaults at `:122-123` are 40 and 0.006.
5. **Open.** `code/tests/test_cvd_simulation.py:103-116` tests severities 0.0, 0.5, 1.0 only.
6. **Open (bench part).** The bench figures at 1536 were not re-checked. The only
   1536 model named in the repo is `acra_v17_1536.onnx` (`docs/MODEL-REGRESSION.md:9,12`).
   I did not find evidence either way on which model the bench used.
7. **Open.** `code/pipeline/metrics.py:333` `"pass_resolution_rate": resolution_rate > 0.80` is a boolean.
8. **Open.** `src/lib/api.js:28` comment says "chroma <= 10". `code/pipeline/__init__.py:178`
   default is `max_delta_chroma: float = 8.0`. Note `reencoding.py:201` and
   `reencoding_mild.py:88` still default to `10.0`, so there are two different
   defaults in the code.

## Newly found

- `code/pipeline/reencoding_mild.py:136` comment says a step lands "at the <=10 cap",
  which matches the 10.0 default in that file but not the 8.0 passed from
  `__init__.py:178`. Same root as finding 8.

## Verified clean

All 13 claims still match:

| claim | seen |
|---|---|
| downsample limit | `__init__.py:163` `max_proc_pixels: int = 1_500_000` |
| restore filter | `__init__.py:241, 410` `Image.Resampling.BICUBIC` |
| preprocessing | `__init__.py:55-58` CLAHE on LAB, then linearise |
| FCM fuzziness | `fcm.py:52,96,121` `m = 2.0` |
| FCM convergence | `fcm.py:122-123` `max_iter = 40`, `eps = 0.006` |
| FCM subsample | `fcm.py:125` `max_pixels = 12000` |
| CIEDE2000 threshold | `conflict.py:139` `20.0` |
| red-green threshold | `conflict.py:140` `35.0` |
| discard near-identical | `conflict.py:293,299` below `12.0` |
| target separation | `reencoding.py:197` `target_de = 24.0` |
| CIEDE2000 factors | `conflict.py:34` kL = kC = kH = 1 |
| naturalness gate | `metrics.py:334` `naturalness < 12.0` |
| default sim model | `cvd_simulation.py:258` `machado2009` |

- **Machado parity:** deutan 99 values, max diff 0.0. Protan 99 values, max diff 0.0.
  Backend and frontend tables are identical.
- **Tests:** I installed the missing dependencies (numpy, scipy, fastapi and
  others) and ran `cd code && python -m pytest -q --ignore=../Kaggle`. Result:
  **61 passed, 2 skipped**. The Kaggle folder was left out on purpose (known
  collection errors).

## Could not check

- `hf/main`: there is no `hf` remote in this sandbox (`git diff main hf/main`
  failed with `bad revision`). Whether the deployed backend has drifted is
  **unchecked** this week.
- Whether the bench figures used the 640 model or the 1536 model (finding 6).
