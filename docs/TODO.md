# ACRA — open work

One at a time, top to bottom. Nothing here is started unless it says so.

## Next up, in John's order

1. **Delete account.** Must really remove the stored images and rows, not just
   flag the account inactive. The privacy policy now promises erasure in
   writing, so this one has a legal edge the others do not.
2. **"Account already exists" on sign-up.** Today a duplicate sign-up fails
   quietly. Careful how loud the message is: saying "that email is taken" lets
   a stranger test which addresses are registered. `ForgotPasswordPage` already
   solves this correctly -- it shows the same confirmation either way -- so copy
   that pattern rather than inventing one.
3. **Password requirements**, shown live as the user types, not only on submit.
   Current rule is a bare 8-character minimum in `RegisterPage.validate()`.
4. **Edit the confirmation and reset emails.** Supabase dashboard ->
   Authentication -> Email Templates. Still the stock Supabase wording.
   Trap: the built-in mailer allows only 2 messages per hour project-wide.
5. **Consent checkboxes** on sign-up and upload.
6. **Self-host the fonts.** Removes `fonts.googleapis.com` from the CSP, stops
   Google seeing visitor IPs, and lets a line come out of the privacy policy.
7. **Accessibility pass** -- contrast and keyboard navigation. Worth more than
   usual on a colour-vision tool.
8. **Remotion tutorial video** (last). Renders video from React components, so
   it can reuse the real UI instead of a screen recording that goes stale.

## Open questions for John

- **Job titles disagree with the team poster.** The site uses the titles John
  typed; the poster says Communication & Documentation Lead (Karylle), IoT &
  Data Acquisition Lead (Mary), Re-Encoding & Optimization Lead (Dave),
  Machine Learning & Data Analytics Lead (Andrei). Pick one set -- a panel
  seeing two different sets for the same four people is an easy question to
  avoid.
- The poster orders people Karylle, Mary, Dave, Andrei; the site uses
  Karylle, Andrei, Dave, Mary as instructed.

## Model

**Production already runs v17** -- the best model on the bench. The health
endpoint's `acra_medium_v7_best.onnx` is a misleading destination filename;
the Dockerfile downloads `acra_v17_1536.onnx` into it. No swap was needed.
Full analysis of why v23 regressed: `docs/MODEL-REGRESSION.md`.

New model tasks, in order:
- [ ] **Decisive experiment:** train the current config on `acra-drei-v3` alone.
      Same code, same budget, Andrei-only labels. ~0.82 confirms the andrei+mary
      merge is the regression; ~0.63 means the labels were always this noisy.
- [ ] **Reconcile the two annotators' rules** before merging datasets again.
      v11 has 3x the images and scores 0.19 mAP50 lower, because label
      disagreements per image went 0.33 -> 2.10.
- [ ] Rename the deployed model file to say what it is -- but only together
      with the path `main.py` opens, or the service boots with no model.

**v24 is RUNNING** (`johnandreimartinez/acra-train-v24`, pushed 2026-09-08).
Check with `kaggle kernels status johnandreimartinez/acra-train-v24`.

Two changes from v23, so attribute any improvement with care:
- Dataset -> `acra-main-v11-clean`.
- Stage-1 budget share 0.30 -> 0.55. v23 fitted 116 epochs into its 9 h budget
  but scheduled only 74; stage1 peaked at epoch 33 OF 34 -- still climbing --
  and still beat stage2. v24 gives stage1 60 epochs and uses 7.8 h of the 9.

**The uncomfortable result:** on the local bench (50 images, andrei labels)
v23-stage1 scores mAP50 **0.6255** against v17-shipped's **0.8205**. v23 also
scored 0.6646 on its own test split, so the two agree -- it really is the
weaker detector, and the label-style mismatch is not the whole story.
**Do not put v23 or v24 into production over v17 without re-benching.**
The merged andrei+mary dataset is the prime suspect; training the same config
on andrei-only would test that directly.

Queued, one change per run:
- `fliplr=0.0` -- mirrored text never occurs at inference, still on at 0.5.
- Raise `OVERSAMPLE` for exclude-person -- worst class, mAP50 0.529 and recall
  0.538, under the 0.60 floor.
- Work `label_suspects.csv` -- 940 disagreements, 885 of them "wrong/stray".
  The diagnostics call labels the biggest lever left.

Note: `Kaggle/` is gitignored, so `kaggle_train.py` is NOT version-controlled.

## Done (2026-09-08)

- [x] Backend hardening live on the HF Space: rate limiting, security headers,
      hidden `/docs`, env-driven CORS. Rebuild cost $0 on `cpu-basic`.
- [x] Fixed images not loading -- the CSP allowed Supabase under `connect-src`
      but not `img-src`, so the browser refused every generated image.
- [x] Stopped the rate limiter counting `/static/` reads and forcing
      `no-store` on images. Limit 60 -> 240/min.
- [x] Privacy Policy and Terms of Use at `/privacy` and `/terms`.
- [x] About + Contact at `/about`, team photos re-encoded 1.8 MB -> 28 KB.
- [x] Site footer with About / Privacy / Terms / Contact on the app shell and
      the sign-in and register pages.
- [x] Forgot password -- already existed (`/forgot-password`) and is already
      linked from the sign-in card. Nothing to build.
