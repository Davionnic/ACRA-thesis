# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 640
minutes/epoch: 0.8

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.5850 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4735 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6364 | 0.6 | 0.7 | pass |
| recall | 0.6621 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6490 | 0.57 | 0.67 | pass |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.177 | 0.700 | 0.227 | 0.141 |
| roi-color | 478 | 0.740 | 0.557 | 0.601 | 0.485 |
| roi-object | 168 | 0.733 | 0.792 | 0.719 | 0.641 |
| roi-symbol | 543 | 0.800 | 0.729 | 0.770 | 0.644 |
| roi-text | 384 | 0.732 | 0.533 | 0.607 | 0.457 |

**Weakest classes:** exclude-person (mAP50 0.227), roi-color (mAP50 0.601)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 17 epochs run. best mAP50 0.7168 at epoch 15; final 0.7147. first epoch 0.5606.
  - final box loss train 0.672 / val 0.730 (gap +0.058)
- **stage2**: 37 epochs run. best mAP50 0.7274 at epoch 36; final 0.7261. first epoch 0.6434.
  - final box loss train 0.509 / val 0.705 (gap +0.196)

## Label errors to review

Checked 447 training images, found 577 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 57 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 34 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 23 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 21 disagreements
- `IMG_0161_JPG.rf.d7ac4426dbe3a7770c54741001a42973.jpg` ??? 18 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` ??? 17 disagreements
- `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001_png.rf.18ce2b48c422e9954fba8c8ee7fb087d.jpg` ??? 17 disagreements
- `IMG_3740_jpg.rf.d11d8535adbc6935d5a999870c5553f2.jpg` ??? 17 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 15 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 14 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 12 disagreements
- `Copy-of-Vol-28-No1-Jan-Feb-2017_001_png.rf.81d37c151204016ee7b14952ae68cd96.jpg` ??? 11 disagreements
- `Raw_image_20260320_205527_396_1327_jpg.rf.5105f38b9f41f961e517771152025c8b.jpg` ??? 10 disagreements
- `Vol-34-No1-Jan-Feb-2023_FINAL_005_png.rf.f6a8b5073a2720290c5e1e546497a47a.jpg` ??? 10 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.f664c2b2b381e3de753adca0663b3c19.jpg` ??? 8 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(547), 'MISSING LABEL?': np.int64(30)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 640 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.6121 | 0.4909 | 0.6852 |
| photo | 48 | 0.5585 | 0.4635 | 0.6087 |

Gap (scan minus photo): **+0.0536** mAP50.

Gap is within 0.10, so the model holds up about equally on photographs and scans. That is what production-grade looks like for this pipeline.