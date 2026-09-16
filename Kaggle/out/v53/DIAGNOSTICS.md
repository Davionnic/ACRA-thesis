# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 1.7

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6208 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5088 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6370 | 0.6 | 0.7 | pass |
| recall | 0.7241 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6777 | 0.57 | 0.67 | MET TARGET |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.200 | 0.775 | 0.224 | 0.128 |
| roi-color | 478 | 0.720 | 0.662 | 0.670 | 0.553 |
| roi-object | 168 | 0.649 | 0.732 | 0.672 | 0.560 |
| roi-symbol | 543 | 0.849 | 0.792 | 0.840 | 0.731 |
| roi-text | 384 | 0.767 | 0.659 | 0.698 | 0.572 |

**Weakest classes:** exclude-person (mAP50 0.224), roi-color (mAP50 0.670)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 35 epochs run. best mAP50 0.7416 at epoch 35; final 0.7416. first epoch 0.5097.
  - final box loss train 0.551 / val 0.745 (gap +0.194)
- **stage2**: 95 epochs run. best mAP50 0.7604 at epoch 64; final 0.7531. first epoch 0.6869.
  - final box loss train 0.411 / val 0.666 (gap +0.256)

## Label errors to review

Checked 447 training images, found 188 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 33 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 12 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 9 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 6 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 6 disagreements
- `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` ??? 5 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 5 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 5 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 4 disagreements
- `Leyte-Earthquake_000_png.rf.8c2106af9925323803481e78bc7276fa.jpg` ??? 4 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` ??? 4 disagreements
- `Raw_image_20260320_172627_131_7d71_jpg.rf.623d74c084e1582c6acf75f437c56734.jpg` ??? 4 disagreements
- `IMG_3740_jpg.rf.d11d8535adbc6935d5a999870c5553f2.jpg` ??? 3 disagreements
- `Poster-Tsunami-Natural-Signs-Feb2016_jpg.rf.241e08f2a43541ea01f31973f3522056.jpg` ??? 3 disagreements
- `Communications-and-Equipment_000_png.rf.69f0db24e4554e0c6b511bd571bfdfe5.jpg` ??? 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(139), 'MISSING LABEL?': np.int64(49)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.6493 | 0.5327 | 0.7627 |
| photo | 48 | 0.5888 | 0.4876 | 0.5913 |

Gap (scan minus photo): **+0.0605** mAP50.

Gap is within 0.10, so the model holds up about equally on photographs and scans. That is what production-grade looks like for this pipeline.