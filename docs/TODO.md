# ACRA — open work

One at a time, top to bottom. Nothing here is started unless it says so.

## Running order (set by John, 2026-09-08)

Finish the v23 bench sweep, then:

1. Privacy Policy + Terms of Use (was item 8)
2. Forgot password on the homepage (was 1)
3. Delete account (was 2)
4. "Account already exists" on sign-up (was 3)
5. Password requirements (was 4)
6. Edit the confirmation / reset emails (was 5)
7. **About + Contact pages** — NEW. Build from `about-info/`: four photos
   (andrei, dave, karylle, mary) and `ACRA CVs (7).pdf`.
   Agreed titles: John Andrei Martinez — ML Engineer / Full-Stack Developer;
   Dave Andrei Gallo — Backend Engineer / AI Systems Developer;
   Karylle G. Torres — UI/UX Designer / Project Manager;
   Mary Rose Balcarse — Frontend Developer / QA Engineer.
   DO NOT publish the home addresses or the four personal mobile numbers from
   the CVs -- other people's personal data, Data Privacy Act consent needed,
   and it feeds scrapers. One shared project email only. LinkedIn is fine.
   BLOCKED until John names the contact email.
8. Remotion tutorial video (last)

## Done (2026-09-08)

- [x] Deploy backend hardening to the HF Space — rate limiting, security
      headers, hidden `/docs`, env-driven CORS. Space rebuild is free on
      `cpu-basic`; billing confirmed $0 with no payment method on file.
- [x] Fix images not loading. The CSP allowed Supabase under `connect-src`
      but not `img-src`, so the browser refused every generated image.
      Google Fonts was blocked the same way (`style-src` / `font-src`).
- [x] Stop the rate limiter counting `/static/` image reads, and stop forcing
      `Cache-Control: no-store` on images. Limit raised 60 -> 240/min because
      the results page polls job status ~1/sec on its own.

## Accounts and auth

1. **Forgot password on the homepage**, not only the sign-in/sign-up page.
2. **Delete account.** Must actually remove their stored images and rows, not
   just flag the account — that is the Data Privacy Act point, not a nicety.
3. **"Account already exists"** on sign-up instead of a silent failure.
   Careful: saying it too loudly lets a stranger test which emails are
   registered. Prefer a neutral message plus an email to the real owner.
4. **Password requirements**, shown live as they type, not only on submit.
5. **Edit the confirmation and password-reset emails** (Supabase dashboard ->
   Authentication -> Email Templates). Currently the default Supabase wording.

## Onboarding

6. **Remotion tutorial** — install Remotion and build a short how-to video for
   first-time users. Remotion renders video from React components, so the demo
   can reuse the real UI instead of a screen recording that goes stale.

## Model

7. **v24 — RUNNING** (pushed 2026-09-08, `johnandreimartinez/acra-train-v24`).
   v23 result: mAP50 0.6646, and the production check PASSED — photo 0.7022 vs
   scan 0.6589, a -0.043 gap, so the perspective fix worked and the model is no
   longer paper-only. Two changes in v24:
   - Dataset -> `acra-main-v11-clean` (drops the whole-image boxes that taught
     it to emit full-frame rectangles on real photos).
   - Stage-1 budget share 0.30 -> 0.55. v23 fitted 116 epochs in its 9 h budget
     but scheduled only 74; stage1 peaked at epoch 33 OF 34, still climbing, and
     still beat stage2. v24 runs stage1 60 epochs and uses 7.8 h of the 9.
   Two changes at once, so if it improves, attribute with care.
   Check: `kaggle kernels status johnandreimartinez/acra-train-v24`

   Queued after it, one per run:
   - `fliplr=0.0` (mirrored text never occurs at inference; still on at 0.5).
   - Raise `OVERSAMPLE` for exclude-person — worst class at mAP50 0.529 and
     recall 0.538, under the 0.60 floor.
   - Work `label_suspects.csv`: 940 disagreements found, 885 "wrong/stray".
     The diagnostics call labels the biggest remaining lever.

   Note: `Kaggle/` is gitignored, so `kaggle_train.py` is NOT version-controlled.

## Legal and polish (deferred earlier, still open)

8. **Privacy Policy** and **Terms of Use** pages, including a plain
   "not a medical device" line.
9. **Consent checkboxes** on sign-up and on upload.
10. **Self-host the fonts.** Right now the CSP has to allow
    `fonts.googleapis.com`, which means Google sees your visitors' IPs.
    Self-hosting removes the third-party call and tightens the CSP again.
11. **Accessibility pass** — colour contrast and full keyboard navigation.
    Doubly worth it for a colour-vision tool.

Still needed from John before 8 and 9 can be written: which email address to
publish, and the operator name/affiliation to put on the pages.
