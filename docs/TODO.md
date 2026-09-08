# ACRA - open work

One at a time, top to bottom. Nothing here is started unless it says so.

## Left for John (needs a dashboard, not a commit)

- **Swap the Supabase auth emails.** The templates are written and waiting in
  `docs/email/`; `docs/email/README.md` has the numbered click-through and the
  trap (the built-in mailer sends only 2 messages per hour for the whole
  project, silently). This is the only frontend item nobody but John can do.

- **Job titles disagree with the team poster.** The site uses the titles John
  typed; the poster says Communication & Documentation Lead (Karylle), IoT &
  Data Acquisition Lead (Mary), Re-Encoding & Optimization Lead (Dave),
  Machine Learning & Data Analytics Lead (Andrei). Pick one set - a panel
  seeing two different sets for the same four people is an easy question to
  avoid. The poster also orders people Karylle, Mary, Dave, Andrei; the site
  uses Karylle, Andrei, Dave, Mary as instructed.

- **`npm run lint` has never worked.** There is no ESLint config file in the
  repo at all, so the script exits with "couldn't find a configuration file".
  Not urgent - `npm run build` and `npm test` are the real gates and both pass
  - but the lint script is currently decoration.

## Model

**Running now**, both GPU slots, pushed 2026-09-08:

| Kernel | Dataset | Recipe |
|---|---|---|
| `acra-train-v27` | `acra-drei-640-fit` (andrei only, 1203 imgs) | the original v7/v8m notebook, unchanged |
| `acra-train-v28` | `acra-main-v11-clean` (andrei + mary) | the same notebook, dataset is the ONLY difference |

That pair is the decisive experiment. One variable between them, so whatever
gap appears is the merged dataset and nothing else. Check with:

```
kaggle kernels status johnandreimartinez/acra-train-v27
kaggle kernels output johnandreimartinez/acra-train-v27 -p Kaggle/out/v27
```

### v25 / v26 - finished, and they did not fix it

Both ran the CURRENT config (yolov8m, 70 epochs, batch 8, 640px, fliplr 0.5,
mosaic 1.0, no mixup, no copy_paste), not the old recipe.

| | val mAP50 | test mAP50 |
|---|---|---|
| v25 stage1 | 0.7453 | **0.6819** |
| v25 stage2 | 0.7345 | - |
| v26 stage1 | 0.7347 | not downloaded yet |
| v23 stage1 | - | 0.6646 |
| **v17 (shipped)** | - | **0.8205** on the local 50-image bench |

v25 and v26 land within 0.01 of each other on validation, so the run is
repeatable and the number is real, not noise. Test 0.6819 beats v23's 0.6646
by a hair and still loses to v17 by ~0.14. Neither goes to production.

Worst classes in v25, both under the 0.60 recall floor:
`roi-text` recall 0.456 (mAP50 0.596) and `roi-color` recall 0.505
(mAP50 0.608). Precision is fine everywhere - the model is missing boxes, not
inventing them, which points at labels rather than capacity.

**Production runs `acra_codebest_640_fixednames.onnx`** as of 2026-09-08, on
John's instruction that it behaved best in real use. Measured caveat: on the
50-image local bench it scores mAP50 **0.2168** against v17's **0.8205**. The
`acra_medium_v7_best.onnx` in the health endpoint is only the download
*destination* filename - it does not name the model.

The shipped export has its class names rewritten to canonical order. The
weights predict canonical indices but `best.pt` stored the names in a different
order, and `main.py`'s `_map_class()` resolves classes by name - shipping the
stored names would mislabel four classes of five. Proof is in the Dockerfile
comment and `docs/MODEL-REGRESSION.md`.

Still open, after v27/v28 report back:
- [ ] **Reconcile the two annotators' rules** before merging datasets again.
      v11 has 3x the images and scores lower, because label disagreements per
      image went 0.33 -> 2.10.
- [ ] Rename the deployed model file to say what it is - but only together with
      the path `main.py` opens, or the service boots with no model.
- [ ] `fliplr=0.0` - mirrored text never occurs at inference, still on at 0.5,
      and `roi-text` is the worst class. Obvious next single-variable run.
- [ ] Raise `OVERSAMPLE` for exclude-person and roi-color.
- [ ] Work `label_suspects.csv` - 940 disagreements, 885 of them "wrong/stray".

Note: `Kaggle/` is gitignored, so the notebooks are NOT version-controlled.

## Done (2026-09-08)

- [x] Backend hardening live on the HF Space: rate limiting, security headers,
      hidden `/docs`, env-driven CORS. Rebuild cost $0 on `cpu-basic`.
- [x] Fixed images not loading - the CSP allowed Supabase under `connect-src`
      but not `img-src`, so the browser refused every generated image.
- [x] Stopped the rate limiter counting `/static/` reads and forcing
      `no-store` on images. Limit 60 -> 240/min.
- [x] Privacy Policy and Terms of Use at `/privacy` and `/terms`.
- [x] About + Contact at `/about`, team photos re-encoded 1.8 MB -> 28 KB.
- [x] Site footer with About / Privacy / Terms / Contact.
- [x] Forgot password - already existed and is already linked from sign-in.
- [x] Delete account: `DELETE /account` erases the image files, then the rows,
      then the login. `/account` makes you type DELETE first.
- [x] "Account already exists" on sign-up. Supabase deliberately returns
      success with an **empty `identities` array** instead of an error, to stop
      strangers testing which addresses are registered; `useAuth.register` now
      reads that signal.
- [x] Live password requirements (`src/lib/passwordRules.js`, 4 rules plus a
      common-password blocklist that catches things like "Password1", which
      passes every rule). 32 tests green.
- [x] Account menu under the signed-in email, top right - account settings,
      change password, delete account, sign out. Closes on Escape and on an
      outside click.
- [x] Consent: the sign-up form refuses to submit without the Terms/Privacy
      box ticked, and the upload zone states what happens to the file and links
      the policy. Deliberately NOT a second blocking checkbox per upload - that
      only trains people to tick without reading.
- [x] Self-hosted fonts. `fonts.googleapis.com` is out of the CSP and Google no
      longer sees visitor IPs.
- [x] Accessibility: WCAG AA contrast in both themes, a skip link, a global
      `:focus-visible` ring, a focus-trapping modal that restores focus on
      close, and Space no longer scrolls the page from the upload zone.
- [x] Remotion tutorial video - `video/`, 41 seconds, renders from React so it
      does not go stale. `cd video && npm run render`.
- [x] Auth email templates written (`docs/email/`) - install steps are John's.
