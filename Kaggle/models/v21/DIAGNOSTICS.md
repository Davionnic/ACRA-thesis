# ACRA training diagnostics

winner: stage2   dataset: acra-team-1536-v10b   imgsz: 1536
minutes/epoch: 7.7

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6427 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5305 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6786 | 0.6 | 0.7 | pass |
| recall | 0.6472 | 0.55 | 0.65 | pass |
| f1 | 0.6625 | 0.57 | 0.67 | pass |

Sample size: 150 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 380 | 0.414 | 0.303 | 0.255 | 0.150 |
| roi-color | 499 | 0.717 | 0.666 | 0.701 | 0.569 |
| roi-object | 250 | 0.792 | 0.767 | 0.800 | 0.719 |
| roi-symbol | 561 | 0.780 | 0.729 | 0.776 | 0.658 |
| roi-text | 399 | 0.690 | 0.771 | 0.680 | 0.556 |

**Weakest classes:** exclude-person (mAP50 0.255), roi-text (mAP50 0.680)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.303, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 19 epochs run. best mAP50 0.6654 at epoch 18; final 0.6615. first epoch 0.4035.
  - final box loss train 0.799 / val 0.888 (gap +0.088)
- **stage2**: 40 epochs run. best mAP50 0.6829 at epoch 20; final 0.6734. first epoch 0.5121.
  - Peaked at 48% of the run and drifted down after. Lower patience, or lower the learning rate.
  - final box loss train 0.613 / val 0.792 (gap +0.179)

## Label errors to review

Checked 400 training images, found 268 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.8294ae7bdf3df476d385bba71773e8ec.jpg` — 23 disagreements
- `Vol-32-No6-Nov-Dec-2021_001_png.rf.24d1e5a1366c2faa1501c6e6fc9dcf45.jpg` — 10 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.83b5465bc8321e956ab2879675ac9666.jpg` — 10 disagreements
- `Leyte-Earthquake_001_png.rf.33f406db560b4b843fb4f8d1e621dc52.jpg` — 8 disagreements
- `Raw_image_20260318_160338_583_f821_jpg.rf.2d2f59637078bbfcf60168a5fd823d7f.jpg` — 7 disagreements
- `Vol-34-No1-Jan-Feb-2023_FINAL_008_png.rf.82f285963297d72f59366f6d56a714e5.jpg` — 7 disagreements
- `IMG_0170_JPG.rf.3537bf52eef015d9a6150d61cd920bdb.jpg` — 6 disagreements
- `Vol-31-No5-Sep-Oct-2020_002_png.rf.24c8592839c42e93d443a9ae764c5e6f.jpg` — 6 disagreements
- `IMG_0104_JPG.rf.16a15404f42fc06bde391d45dcf17d32.jpg` — 6 disagreements
- `Community-Eartquake-Guide_001_png.rf.25c6487f676feee17cfa8cee3f410606.jpg` — 6 disagreements
- `IMG_0140_JPG.rf.35047948688f58a1ea66cbeea5edb29c.jpg` — 6 disagreements
- `IMG_0091_JPG.rf.8ff18ca348f6f05cc501106a11a14a55.jpg` — 6 disagreements
- `Copy-of-Vol-28-No1-Jan-Feb-2017_001_png.rf.81d37c151204016ee7b14952ae68cd96.jpg` — 6 disagreements
- `PHIVOLCS-Profile_June2022_001_png.rf.1ec027e04773cf79d9d9ddf56283f8a1.jpg` — 6 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.5b5b6b47ad271595419516b483a45695.jpg` — 6 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(230), 'MISSING LABEL?': np.int64(38)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export — nothing wasted there.