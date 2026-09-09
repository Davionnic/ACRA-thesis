# ACRA training diagnostics

winner: stage1   dataset: acra-team-coco   imgsz: 640
minutes/epoch: 1.3

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6345 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4818 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6847 | 0.6 | 0.7 | pass |
| recall | 0.6083 | 0.55 | 0.65 | pass |
| f1 | 0.6442 | 0.57 | 0.67 | pass |

Sample size: 145 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 126 | 0.558 | 0.556 | 0.561 | 0.380 |
| roi-color | 493 | 0.719 | 0.499 | 0.564 | 0.399 |
| roi-object | 238 | 0.731 | 0.717 | 0.734 | 0.663 |
| roi-symbol | 555 | 0.790 | 0.690 | 0.734 | 0.570 |
| roi-text | 394 | 0.626 | 0.579 | 0.579 | 0.397 |

**Weakest classes:** exclude-person (mAP50 0.561), roi-color (mAP50 0.564)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.556, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.6590 at epoch 38; final 0.6585. first epoch 0.4641.
  - final box loss train 0.733 / val 0.878 (gap +0.145)
- **stage2**: 50 epochs run. best mAP50 0.6410 at epoch 33; final 0.6349. first epoch 0.5234.
  - final box loss train 0.576 / val 0.799 (gap +0.222)

## Label errors to review

Checked 422 training images, found 653 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Bicolano_2007_jpg.rf.2b316e181735ac3cf2cb3bb9f2406464.jpg` — 71 disagreements
- `Vol-31-No5-Sep-Oct-2020_001_png.rf.dd00fbaa48facb4bff8fa1ada069dc67.jpg` — 30 disagreements
- `Raw_image_20260320_205303_106_1327_jpg.rf.264cf3304223956f8add52379c9da332.jpg` — 17 disagreements
- `Broadcasters-Manual-2022_048_png.rf.167aa8663c43416c0a8c39b4e4dd6380.jpg` — 17 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.b396f252d786a0f096ae0606835deaef.jpg` — 16 disagreements
- `Poster-Earthquake-Are-You-Prepared-rev2013-2009_jpg.rf.e97ee200e388af3ab4d00e0d35ffad25.jpg` — 16 disagreements
- `Taal-volcano-recolored-rev-with-no-28Oct19-FINAL_000_png.rf.2cea6084b9abfc15caef359980e712a9.jpg` — 13 disagreements
- `Leyte-Earthquake_001_png.rf.991c902b47292c1791c0ae01351eb801.jpg` — 12 disagreements
- `Baha_FINAL-pdf_page_1_png.rf.7aefb1d37bcf9b2612666d8487fbf769.jpg` — 11 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.7a54d8d6d90e513bc8920e3c6af95344.jpg` — 11 disagreements
- `Raw_image_20260320_170358_462_7d71_jpg.rf.d8e284e6e34d6ec1904913678a711ea5.jpg` — 11 disagreements
- `IMG_3742_jpg.rf.9628daeb2053de8f1083bf9ffc42f372.jpg` — 10 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.81fedd292bbbaef78eab9937cf5c29f2.jpg` — 10 disagreements
- `Power-supply-facilities_000_png.rf.cd13c65e7d29d5fdadb50f83ccfd6866.jpg` — 10 disagreements
- `Raw_image_20260318_161124_640_f821_jpg.rf.e3bb27da79760b5e879a19198d8fd037.jpg` — 9 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(625), 'MISSING LABEL?': np.int64(28)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. IMGSZ 640 matches the 640px export — nothing wasted there.