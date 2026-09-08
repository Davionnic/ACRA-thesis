# ACRA — open work

One at a time, top to bottom. Nothing here is started unless it says so.

## Left for John (needs a dashboard, not a commit)

- **Swap the Supabase auth emails.** The templates are written and waiting in
  `docs/email/`; `docs/email/README.md` has the numbered click-through and the
  trap (the built-in mailer sends only 2 messages per hour for the whole
  project, silently). This is the only frontend item nobody but John can do.

- **Job titles disagree with the team poster.** The site uses the titles John
  typed; the poster says Communication & Documentation Lead (Karylle), IoT &
  Data Acquisition Lead (Mary), Re-Encoding & Optimization Lead (Dave),
  Machine Learning & Data Analytics Lead (Andrei). Pick one set — a panel
  seeing two different sets for the same four people is an easy question to
  avoid. The poster also orders people Karylle, Mary, Dave, Andrei; the site
  uses Karylle, Andrei, Dave, Mary as instructed.

- **`npm run lint` has never worked.** There is no ESLint config file in the
  repo at all, so the script exits with "couldn't find a configuration file".
  Not urgent — `npm run build` and `npm test` are the real gates and both pass
  — but the lint script is currently decoration.

## Model — PAUSED at John's instruction

Do not start a run without asking. `Kaggle/notebooks/v27` is built and ready
(the original old-recipe notebook, `DATASET_ROOT` pointed at
`/kaggle/input/acra-drei-640-fit`); push it with
`kaggle kernels push -p Kaggle/notebooks/v27` when a GPU slot frees. Kaggle
allows 2 concurrent GPU sessions and v25/v26 were holding both.

**Production runs `acra_codebest_640_fixednames.onnx`** as of 2026-09-08, on
John's instruction that it behaved best in real use. Measured caveat, so it is
not a surprise later: on the 50-image local bench it scores mAP50 **0.2168**
against v17's **0.8205**. The `acra_medium_v7_best.onnx` in the health endpoint
is only the download *destination* filename — it does not name the model.

The shipped export has its class names rewritten to canonical order. The
weights predict canonical indices but `best.pt` stored the names in a different
order, and `main.py`'s `_map_class()` resolves classes by name — shipping the
stored names would mislabel four classes of five. Proof and method are in the
Dockerfile comment and `docs/MODEL-REGRESSION.md`.

Still open, in order:
- [ ] **Decisive experiment:** train the current config on `acra-drei-v3` alone.
      ~0.82 confirms the andrei+mary merge is the regression; ~0.63 means the
      labels were always this noisy.
- [ ] **Reconcile the two annotators' rules** before merging datasets again.
      v11 has 3x the images and scores 0.19 mAP50 lower, because label
      disagreements per image went 0.33 -> 2.10.
- [ ] Rename the deployed model file to say what it is — but only together with
      the path `main.py` opens, or the service boots with no model.
- [ ] `fliplr=0.0` — mirrored text never occurs at inference, still on at 0.5.
- [ ] Raise `OVERSAMPLE` for exclude-person — worst class, mAP50 0.529 and
      recall 0.538, under the 0.60 floor.
- [ ] Work `label_suspects.csv` — 940 disagreements, 885 of them "wrong/stray".

Note: `Kaggle/` is gitignored, so `kaggle_train.py` is NOT version-controlled.

## Done (2026-09-08)

- [x] Backend hardening live on the HF Space: rate limiting, security headers,
      hidden `/docs`, env-driven CORS. Rebuild cost $0 on `cpu-basic`.
- [x] Fixed images not loading — the CSP allowed Supabase under `connect-src`
      but not `img-src`, so the browser refused every generated image.
- [x] Stopped the rate limiter counting `/static/` reads and forcing
      `no-store` on images. Limit 60 -> 240/min.
- [x] Privacy Policy and Terms of Use at `/privacy` and `/terms`.
- [x] About + Contact at `/about`, team photos re-encoded 1.8 MB -> 28 KB.
- [x] Site footer with About / Privacy / Terms / Contact.
- [x] Forgot password — already existed and is already linked from sign-in.
- [x] Delete account: `DELETE /account` erases the image files, then the rows,
      then the login. `/account` makes you type DELETE first.
- [x] "Account already exists" on sign-up. Supabase deliberately returns
      success with an **empty `identities` array** instead of an error, to stop
      strangers testing which addresses are registered; `useAuth.register` now
      reads that signal.
- [x] Live password requirements (`src/lib/passwordRules.js`, 4 rules plus a
      common-password blocklist that catches things like "Password1", which
      passes every rule). 32 tests green.
- [x] Account menu under the signed-in email, top right — account settings,
      change password, delete account, sign out. Closes on Escape and on an
      outside click.
- [x] Consent: the sign-up form refuses to submit without the Terms/Privacy
      box ticked, and the upload zone states what happens to the file and links
      the policy. Deliberately NOT a second blocking checkbox per upload — that
      only trains people to tick without reading.
- [x] Self-hosted fonts. `fonts.googleapis.com` is out of the CSP and Google no
      longer sees visitor IPs.
- [x] Accessibility: WCAG AA contrast in both themes, a skip link, a global
      `:focus-visible` ring, a focus-trapping modal that restores focus on
      close, and Space no longer scrolls the page from the upload zone.
- [x] Remotion tutorial video — `video/`, 41 seconds, renders from React so it
      does not go stale. `cd video && npm run render`.
- [x] Auth email templates written (`docs/email/`) — install steps are John's.
