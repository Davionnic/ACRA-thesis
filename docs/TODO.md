# ACRA — open work

One at a time, top to bottom. Nothing here is started unless it says so.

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

7. **v23 next run.** ACRA-train-v23 Version #3 on 2x T4 finished successfully —
   decide the follow-up run (candidate: the cleaned dataset
   `acra-main-v11-clean` with perspective-only augmentation, as v24).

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
