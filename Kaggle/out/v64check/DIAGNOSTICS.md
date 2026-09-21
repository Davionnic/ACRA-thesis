# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 1.6

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6193 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4717 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6258 | 0.6 | 0.7 | pass |
| recall | 0.6609 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6429 | 0.57 | 0.67 | pass |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.261 | 0.600 | 0.297 | 0.130 |
| roi-color | 478 | 0.683 | 0.643 | 0.661 | 0.519 |
| roi-object | 168 | 0.649 | 0.737 | 0.696 | 0.565 |
| roi-symbol | 543 | 0.804 | 0.763 | 0.831 | 0.692 |
| roi-text | 384 | 0.733 | 0.562 | 0.612 | 0.452 |

**Weakest classes:** exclude-person (mAP50 0.297), roi-text (mAP50 0.612)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 35 epochs run. best mAP50 0.7515 at epoch 35; final 0.7515. first epoch 0.4840.
  - final box loss train 0.853 / val 0.932 (gap +0.079)
- **stage2**: 81 epochs run. best mAP50 0.7732 at epoch 58; final 0.7656. first epoch 0.6674.
  - final box loss train 0.649 / val 0.769 (gap +0.120)

## Label errors to review

Checked 447 training images, found 497 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 41 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 20 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 16 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` ??? 14 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 14 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 13 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 10 disagreements
- `Leyte-Earthquake_000_png.rf.8c2106af9925323803481e78bc7276fa.jpg` ??? 10 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 8 disagreements
- `IMG_0140_JPG.rf.cb28a33e89a38eb7e5b896ec47cff49f.jpg` ??? 8 disagreements
- `IMG_0091_JPG.rf.944964f251fc13a42ae84f3c209a3221.jpg` ??? 7 disagreements
- `Vol-34-No1-Jan-Feb-2023_FINAL_005_png.rf.f6a8b5073a2720290c5e1e546497a47a.jpg` ??? 7 disagreements
- `Raw_image_20260318_160406_233_f821_jpg.rf.fe61d29e61db54ef073e85321893fa66.jpg` ??? 7 disagreements
- `Pocketsize-Earthquake-Preparednes-Guide-2009_001_png.rf.0e634dc95909c5bb2fcdd0de305f5d73.jpg` ??? 6 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 6 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(420), 'MISSING LABEL?': np.int64(77)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.6690 | 0.5076 | 0.6943 |
| photo | 48 | 0.5549 | 0.4292 | 0.5848 |

Gap (scan minus photo): **+0.1141** mAP50.

Gap is wider than 0.10. This model is materially worse on photographs than on scans -- good on paper, shaky in the hands of a user with a phone. More photos in training, or stronger geometry augmentation, before shipping it.