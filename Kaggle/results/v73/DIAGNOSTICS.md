# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 5.9

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6545 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5279 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6644 | 0.6 | 0.7 | pass |
| recall | 0.6954 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6796 | 0.57 | 0.67 | MET TARGET |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.348 | 0.613 | 0.385 | 0.215 |
| roi-color | 478 | 0.707 | 0.619 | 0.628 | 0.523 |
| roi-object | 168 | 0.677 | 0.798 | 0.705 | 0.586 |
| roi-symbol | 543 | 0.820 | 0.807 | 0.842 | 0.732 |
| roi-text | 384 | 0.771 | 0.640 | 0.713 | 0.584 |

**Weakest classes:** exclude-person (mAP50 0.385), roi-color (mAP50 0.628)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 21 epochs run. best mAP50 0.7621 at epoch 21; final 0.7621. first epoch 0.5816.
  - final box loss train 0.594 / val 0.714 (gap +0.120)
- **stage2**: 51 epochs run. best mAP50 0.7733 at epoch 35; final 0.7639. first epoch 0.6739.
  - final box loss train 0.449 / val 0.670 (gap +0.220)

## Label errors to review

Checked 447 training images, found 243 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 31 disagreements
- `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` ??? 13 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 12 disagreements
- `Leyte-Earthquake_000_png.rf.8c2106af9925323803481e78bc7276fa.jpg` ??? 8 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 7 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 6 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 5 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 5 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 5 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 5 disagreements
- `Manual-the-broadcasters-infochart-2014_010_png.rf.c7cb2e73f3e07706fb7b1928f3be088c.jpg` ??? 4 disagreements
- `Flyer-Paghahanda-ng-Paaralan-sa-Lindol-2011_000_png.rf.f486c34241f9514bceb684f4c0f636bb.jpg` ??? 4 disagreements
- `IMG_3759_jpg.rf.9d85ecebf26ee516662c27dcf11736bf.jpg` ??? 3 disagreements
- `IMG_3740_jpg.rf.d11d8535adbc6935d5a999870c5553f2.jpg` ??? 3 disagreements
- `Pocketsize-Earthquake-Preparednes-Guide-2009_001_png.rf.0e634dc95909c5bb2fcdd0de305f5d73.jpg` ??? 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(152), 'MISSING LABEL?': np.int64(91)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.7030 | 0.5602 | 0.7281 |
| photo | 48 | 0.5982 | 0.4939 | 0.6595 |

Gap (scan minus photo): **+0.1049** mAP50.

Gap is wider than 0.10. This model is materially worse on photographs than on scans -- good on paper, shaky in the hands of a user with a phone. More photos in training, or stronger geometry augmentation, before shipping it.