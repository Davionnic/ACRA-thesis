# ACRA training diagnostics

winner: stage1   dataset: acra-drei-640-stretch   imgsz: 640
minutes/epoch: 0.4

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6634 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5023 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7440 | 0.6 | 0.7 | MET TARGET |
| recall | 0.6186 | 0.55 | 0.65 | pass |
| f1 | 0.6755 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 159 | 0.453 | 0.528 | 0.466 | 0.266 |
| roi-color | 206 | 0.777 | 0.627 | 0.683 | 0.513 |
| roi-object | 109 | 0.802 | 0.669 | 0.731 | 0.650 |
| roi-symbol | 261 | 0.923 | 0.738 | 0.795 | 0.631 |
| roi-text | 218 | 0.765 | 0.532 | 0.641 | 0.451 |

**Weakest classes:** exclude-person (mAP50 0.466), roi-text (mAP50 0.641)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.528, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 70 epochs run. best mAP50 0.7347 at epoch 57; final 0.7344. first epoch 0.4261.
  - final box loss train 0.612 / val 0.772 (gap +0.160)
- **stage2**: 50 epochs run. best mAP50 0.7333 at epoch 35; final 0.7224. first epoch 0.6404.
  - final box loss train 0.544 / val 0.739 (gap +0.195)

## Label errors to review

Checked 401 training images, found 317 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.5c4202b3a43581c880c255a07a33d546.jpg` ??? 51 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.248dfe93a6614ba651fa22203b55a3d1.jpg` ??? 17 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.12425f006d33da3529b9d887aa2487e5.jpg` ??? 15 disagreements
- `Community-Eartquake-Guide_001_png.rf.4964b8e5200d6261d355b5224f37a1d4.jpg` ??? 14 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.14073d1b18510269d3ada4a7f384b919.jpg` ??? 13 disagreements
- `IMG_0104_JPG.rf.41641672eef0d689a661b854ddb5c7e6.jpg` ??? 11 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.1ffacb7b5738b505c0cae9f43ae9d89b.jpg` ??? 9 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.ada0eb3bcfb96f154c4bc2f925420629.jpg` ??? 8 disagreements
- `El-Nino_FINAL-pdf_page_1_png.rf.1a8493e7abcd0e6b2e9dcf6dcc4f2ea2.jpg` ??? 7 disagreements
- `IMG_7085_jpg.rf.221a7d4dec4c86d606adbcaa578b98c7.jpg` ??? 7 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.01f6ad445255d866c24bea5ef674d21e.jpg` ??? 6 disagreements
- `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001_png.rf.5ccabb000ee7105ec417216b769f4972.jpg` ??? 6 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.26a97df67d21c0aeb7f743ce5ba31e6c.jpg` ??? 6 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.4db47691e0410b4c7b3f0f65f93c24b8.jpg` ??? 6 disagreements
- `DOST-PHIVOLCS2_png.rf.12b18a4113db962c15fe0b75c32fcd32.jpg` ??? 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(305), 'MISSING LABEL?': np.int64(12)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. Recall trails precision badly: the model is missing real regions. More data for the weak classes, or a lower confidence threshold.
3. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
4. IMGSZ 640 matches the 640px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 34 | 0.6477 | 0.4936 | 0.6061 |
| photo | 16 | 0.6799 | 0.4922 | 0.6075 |

Gap (scan minus photo): **-0.0322** mAP50.

Gap is within 0.10, so the model holds up about equally on photographs and scans. That is what production-grade looks like for this pipeline.