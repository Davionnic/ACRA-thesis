# ACRA training diagnostics

winner: stage2   dataset: acra-team-clean   imgsz: 640
minutes/epoch: 1.2

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6092 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4844 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6629 | 0.6 | 0.7 | pass |
| recall | 0.5950 | 0.55 | 0.65 | pass |
| f1 | 0.6271 | 0.57 | 0.67 | pass |

Sample size: 145 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 246 | 0.405 | 0.240 | 0.236 | 0.147 |
| roi-color | 493 | 0.741 | 0.548 | 0.595 | 0.452 |
| roi-object | 238 | 0.790 | 0.759 | 0.811 | 0.748 |
| roi-symbol | 555 | 0.744 | 0.741 | 0.745 | 0.581 |
| roi-text | 394 | 0.635 | 0.687 | 0.660 | 0.494 |

**Weakest classes:** exclude-person (mAP50 0.236), roi-color (mAP50 0.595)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.240, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.6456 at epoch 28; final 0.6419. first epoch 0.4634.
  - final box loss train 0.740 / val 0.882 (gap +0.142)
- **stage2**: 50 epochs run. best mAP50 0.6611 at epoch 28; final 0.6555. first epoch 0.5162.
  - Peaked at 55% of the run and drifted down after. Lower patience, or lower the learning rate.
  - final box loss train 0.579 / val 0.824 (gap +0.245)

## Label errors to review

Checked 422 training images, found 434 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Bicolano_2007_jpg.rf.2b316e181735ac3cf2cb3bb9f2406464.jpg` — 56 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.b396f252d786a0f096ae0606835deaef.jpg` — 26 disagreements
- `Vol-31-No5-Sep-Oct-2020_001_png.rf.dd00fbaa48facb4bff8fa1ada069dc67.jpg` — 23 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.7dc708cf8c309fcae9425a195bd1f55d.jpg` — 13 disagreements
- `Raw_image_20260320_205303_106_1327_jpg.rf.264cf3304223956f8add52379c9da332.jpg` — 13 disagreements
- `Broadcasters-Manual-2022_048_png.rf.167aa8663c43416c0a8c39b4e4dd6380.jpg` — 12 disagreements
- `Leyte-Earthquake_001_png.rf.991c902b47292c1791c0ae01351eb801.jpg` — 11 disagreements
- `Raw_image_20260320_170358_462_7d71_jpg.rf.d8e284e6e34d6ec1904913678a711ea5.jpg` — 10 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.7a54d8d6d90e513bc8920e3c6af95344.jpg` — 9 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.81fedd292bbbaef78eab9937cf5c29f2.jpg` — 9 disagreements
- `Raw_image_20260318_161124_640_f821_jpg.rf.e3bb27da79760b5e879a19198d8fd037.jpg` — 8 disagreements
- `Taal-volcano-recolored-rev-with-no-28Oct19-FINAL_000_png.rf.2cea6084b9abfc15caef359980e712a9.jpg` — 8 disagreements
- `IMG_0091_JPG.rf.c5e647e0a65375d307dd409189b7e62d.jpg` — 8 disagreements
- `Baha_FINAL-pdf_page_1_png.rf.7aefb1d37bcf9b2612666d8487fbf769.jpg` — 8 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.fe8a0a9a773c012328f6e61dd281def4.jpg` — 7 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(419), 'MISSING LABEL?': np.int64(15)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
3. IMGSZ 640 matches the 640px export — nothing wasted there.