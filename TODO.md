# TODO

## Metrics export integration, 6 November 2026

- [x] Integrate requested commit 130a753 with Offline mode and theme tokens. Preserve Fail alongside Limited.
- [x] Verify 110 frontend tests and lint, 71 backend tests, production build, and browser CSV downloads in both themes at 1440px and 375px. Offline exports make zero server calls.
- [x] Test export ownership, missing authentication, expired records, failure/no-conflict inclusion, CSV formula escaping and export pagination beyond 5,000 records.
- [ ] Merge and deploy frontend and backend, then verify published behavior.
- [ ] Finish the separate defense-risk report. Audit findings do not authorize unrelated implementation changes.

## In-place offline updates, 4 November 2026

- [x] Activate completed worker updates automatically and wait for control handoff during preparation. Remove the close-tabs recovery requirement.
- [x] Keep old public assets and versioned engine files available to open tabs and running jobs. Include worker template changes in the public cache version.
- [x] Pass 108 tests, full lint and a production build. Verify two-tab legacy migration, selected-file preservation, cancel/retry, a real job surviving another update and processing after offline reload.
- [ ] Deploy and verify preparation from an already-open production tab.

## Offline mode preparation loader, 4 November 2026

- [x] Rename visible Offline use wording to Offline mode and reuse the themed progress panel for preparation.
- [x] Pass 99 tests, full lint and the production build. Verify measured progress, cancellation, retry and activation in both themes at 1440px and 375px using the real model through a test download fixture.
- [x] Publish and verify the live preparation loader at commit 9b65a0a. Evidence output/theme-visibility/PREPARATION_LIVE.json in John's workspace.

## Theme visibility and loading, 4 November 2026

- [x] Remove the persistent device-processing notice. Apply the saved theme on direct public-page entry.
- [x] Use theme-aware label and warning colors, readable annotation text and visible controls in light and dark modes.
- [x] Restyle the processing indicator and enable real skeleton animation with reduced-motion support. Add structured dashboard, Storage, Account and route-loading placeholders.
- [x] Restyle the existing four team profiles using circular portraits and centered cards. Preserve their names, roles, contact addresses and order.
- [x] Check 798 rendered text elements across both themes with zero measured contrast failures. Add palette and loading regression tests.
- [x] Publish at commit 1666f0d and verify 770 live text checks with zero measured contrast failures. Evidence output/theme-visibility/LIVE_AUDIT.json in John's workspace.

## Offline processing in the existing screens, 4 November 2026

- [x] Move engine preparation to the Account Settings Online/Offline toggle. Use the existing Single analyze, Bulk, Results and Storage screens for both locations.
- [x] Pass 68 frontend tests and a production build. Browser checks process one image and a two-image batch after offline reload without a cloud session, reopen results, delete all three results and remove the engine. Model download uses an authenticated test fixture.
- [x] Verify online/offline mode switching and keep phone navigation inside the 375 by 850 viewport. Full lint passes after excluding bundled runtime files.
- [x] Deploy and check the production copy at commit 690ba46. Evidence output/browser-offline-test/EXISTING_UI_LIVE.json in John's workspace.

## In Progress

- Offline preparation loader verification and deployment. Training remains stopped.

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
