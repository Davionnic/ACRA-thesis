# ACRA training diagnostics

winner: stage2   dataset: acra-team-coco   imgsz: 640
minutes/epoch: 1.7

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6366 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5012 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6787 | 0.6 | 0.7 | pass |
| recall | 0.6350 | 0.55 | 0.65 | pass |
| f1 | 0.6561 | 0.57 | 0.67 | pass |

Sample size: 145 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 126 | 0.445 | 0.484 | 0.435 | 0.281 |
| roi-color | 493 | 0.714 | 0.554 | 0.571 | 0.435 |
| roi-object | 238 | 0.846 | 0.721 | 0.788 | 0.728 |
| roi-symbol | 555 | 0.760 | 0.724 | 0.736 | 0.578 |
| roi-text | 394 | 0.628 | 0.692 | 0.653 | 0.484 |

**Weakest classes:** exclude-person (mAP50 0.435), roi-color (mAP50 0.571)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.484, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.6507 at epoch 28; final 0.6468. first epoch 0.4752.
  - final box loss train 0.682 / val 0.869 (gap +0.187)
- **stage2**: 50 epochs run. best mAP50 0.6617 at epoch 35; final 0.6559. first epoch 0.5427.
  - final box loss train 0.501 / val 0.796 (gap +0.295)

## Label errors to review

Checked 430 training images, found 266 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.862568bd9cd0a0cb6c3e53fc58da1c13.jpg` — 48 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.723751eb2e9d3d26c330dd080efcce17.jpg` — 12 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.2759e977392432b8b0714de150613e7c.jpg` — 12 disagreements
- `Leyte-Earthquake_000_png.rf.692de89dcfdb6c0ec0a5861418c83808.jpg` — 9 disagreements
- `Raw_image_20260318_155938_645_f821_jpg.rf.f68c7b6b6fd0121ace6a662270b83071.jpg` — 9 disagreements
- `IMG_0091_JPG.rf.c5e647e0a65375d307dd409189b7e62d.jpg` — 7 disagreements
- `Raw_image_20260320_205303_106_1327_jpg.rf.3e090b4bd5fa17898ecfb4550c1a46e0.jpg` — 7 disagreements
- `Raw_image_20260318_154129_304_a58d_jpg.rf.c8cdb44593640e0d5b306ff9b77b9dcd.jpg` — 6 disagreements
- `Raw_image_20260318_160744_938_f821_jpg.rf.870767964f9f014f00d837966b31ead6.jpg` — 5 disagreements
- `For-transportation_001_png.rf.b3f29e2e50c6f37b41ab6dc8655e58f9.jpg` — 5 disagreements
- `Broadcasters-Manual-2022_041_png.rf.a88d5d3210f00c16e0f324da1e3e22cf.jpg` — 5 disagreements
- `Vol-33-No1-Jan-Feb-2022_003_png.rf.be416c57dbcaeda64ca37b3f230e5479.jpg` — 5 disagreements
- `Manual-the-broadcasters-infochart-2014_040_png.rf.b6279313e5197a1332932366707aa687.jpg` — 4 disagreements
- `IMG_0169_JPG.rf.edf0703243818cd1b6a488f61694e2bc.jpg` — 4 disagreements
- `Rainfall_FINAL-pdf_page_1_png.rf.f69b9b46ffb90545a90561a55430e6f6.jpg` — 4 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(260), 'MISSING LABEL?': np.int64(6)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
3. IMGSZ 640 matches the 640px export — nothing wasted there.