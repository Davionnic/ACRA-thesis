# ACRA training diagnostics

winner: stage1   dataset: acra-drei-640-fit   imgsz: 640
minutes/epoch: 0.4

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6819 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5112 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7825 | 0.6 | 0.7 | MET TARGET |
| recall | 0.5818 | 0.55 | 0.65 | pass |
| f1 | 0.6674 | 0.57 | 0.67 | pass |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 159 | 0.606 | 0.548 | 0.665 | 0.473 |
| roi-color | 206 | 0.758 | 0.505 | 0.608 | 0.422 |
| roi-object | 109 | 0.823 | 0.697 | 0.769 | 0.695 |
| roi-symbol | 261 | 0.906 | 0.703 | 0.772 | 0.580 |
| roi-text | 218 | 0.819 | 0.456 | 0.596 | 0.387 |

**Weakest classes:** roi-text (mAP50 0.596), roi-color (mAP50 0.608)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.548, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 68 epochs run. best mAP50 0.7453 at epoch 53; final 0.7342. first epoch 0.4472.
  - final box loss train 0.606 / val 0.627 (gap +0.021)
- **stage2**: 50 epochs run. best mAP50 0.7346 at epoch 47; final 0.7290. first epoch 0.6484.
  - final box loss train 0.514 / val 0.591 (gap +0.077)

## Label errors to review

Checked 401 training images, found 415 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.5ff1390c1722436e72347ba3da1b560f.jpg` ??? 48 disagreements
- `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001_png.rf.0c1c1c08b38afcac9030d1d17ee4a0d1.jpg` ??? 21 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.4a98ba5e930447d0f44c77962c69298a.jpg` ??? 17 disagreements
- `Community-Eartquake-Guide_001_png.rf.491a48c1eba85bba0e1b17bf2b6ced11.jpg` ??? 17 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.428975c768e2c2d2c75a5fd9208d259e.jpg` ??? 15 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.5718bcd5bccc5d5d0b99d5e2965aad8d.jpg` ??? 14 disagreements
- `IMG_0112_JPG.rf.9ffc58a193467913ef4b035f1dddcf7a.jpg` ??? 14 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.25b58d5d0a7ac7c7e5c37899801a5175.jpg` ??? 13 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.7bdcbff525e98d3fbe5c56dcaaeca164.jpg` ??? 11 disagreements
- `IMG_7085_jpg.rf.4eec79d4438658e109f3752ed67f4fb8.jpg` ??? 11 disagreements
- `IMG_0104_JPG.rf.456b515575a1426af9ae8aa25aae6202.jpg` ??? 10 disagreements
- `El-Nino_FINAL-pdf_page_1_png.rf.7658e4955d70b97b0dcebd292402149c.jpg` ??? 9 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_000_png.rf.1560c919c9e6e4440ad31af3de1d7325.jpg` ??? 9 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.34870930f2e781a46236ff80e01d2475.jpg` ??? 8 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.990332ea364e7a7eaaa0fba6087ba854.jpg` ??? 7 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(406), 'MISSING LABEL?': np.int64(9)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. Recall trails precision badly: the model is missing real regions. More data for the weak classes, or a lower confidence threshold.
3. IMGSZ 640 matches the 640px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 34 | 0.6730 | 0.5095 | 0.5920 |
| photo | 16 | 0.6540 | 0.4644 | 0.5215 |

Gap (scan minus photo): **+0.0189** mAP50.

Gap is within 0.10, so the model holds up about equally on photographs and scans. That is what production-grade looks like for this pipeline.