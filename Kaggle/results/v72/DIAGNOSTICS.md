# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 4.3

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6525 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5179 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6675 | 0.6 | 0.7 | pass |
| recall | 0.6794 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6734 | 0.57 | 0.67 | MET TARGET |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.363 | 0.625 | 0.416 | 0.209 |
| roi-color | 478 | 0.714 | 0.620 | 0.651 | 0.535 |
| roi-object | 168 | 0.672 | 0.731 | 0.666 | 0.547 |
| roi-symbol | 543 | 0.848 | 0.794 | 0.845 | 0.741 |
| roi-text | 384 | 0.740 | 0.627 | 0.684 | 0.558 |

**Weakest classes:** exclude-person (mAP50 0.416), roi-color (mAP50 0.651)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 14 epochs run. best mAP50 0.7460 at epoch 13; final 0.7437. first epoch 0.5571.
  - final box loss train 0.657 / val 0.748 (gap +0.092)
- **stage2**: 33 epochs run. best mAP50 0.7674 at epoch 24; final 0.7652. first epoch 0.6247.
  - final box loss train 0.524 / val 0.683 (gap +0.159)

## Label errors to review

Checked 447 training images, found 287 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 21 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 12 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 11 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 11 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 8 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 8 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 8 disagreements
- `Raw_image_20260318_155801_653_f821_jpg.rf.81bf6d5b48b2b4ee53d37aece3ed1df2.jpg` ??? 8 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` ??? 8 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 8 disagreements
- `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` ??? 7 disagreements
- `Leyte-Earthquake_000_png.rf.8c2106af9925323803481e78bc7276fa.jpg` ??? 6 disagreements
- `Raw_image_20260320_172627_131_7d71_jpg.rf.623d74c084e1582c6acf75f437c56734.jpg` ??? 6 disagreements
- `Communications-and-Equipment_000_png.rf.69f0db24e4554e0c6b511bd571bfdfe5.jpg` ??? 5 disagreements
- `IMG_0161_JPG.rf.d7ac4426dbe3a7770c54741001a42973.jpg` ??? 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(215), 'MISSING LABEL?': np.int64(72)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.7039 | 0.5545 | 0.7343 |
| photo | 48 | 0.5901 | 0.4796 | 0.6684 |

Gap (scan minus photo): **+0.1137** mAP50.

Gap is wider than 0.10. This model is materially worse on photographs than on scans -- good on paper, shaky in the hands of a user with a phone. More photos in training, or stronger geometry augmentation, before shipping it.