# ACRA training diagnostics

winner: stage1   dataset: acra-person-only   imgsz: 640
minutes/epoch: 1.3

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.5529 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.3575 | 0.3 | 0.45 | pass |
| precision | 0.6830 | 0.6 | 0.7 | pass |
| recall | 0.4958 | 0.55 | 0.65 | **FAIL** |
| f1 | 0.5745 | 0.57 | 0.67 | pass |

Sample size: 145 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 126 | 0.683 | 0.496 | 0.553 | 0.357 |

**Weakest classes:** exclude-person (mAP50 0.553)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.496, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.5993 at epoch 25; final 0.5739. first epoch 0.0085.
  - final box loss train 0.730 / val 1.136 (gap +0.406)
- **stage2**: 50 epochs run. best mAP50 0.4580 at epoch 33; final 0.4379. first epoch 0.1119.
  - **Epoch 1 collapsed** (0.112 vs stage 1's 0.580). The unfreeze is still too abrupt: raise warmup_epochs, or lower lr0 further.
  - final box loss train 0.842 / val 1.409 (gap +0.567)  <- overfitting: val loss well above train

## Label errors to review

Checked 422 training images, found 26 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Raw_image_20260320_172431_228_7d71_jpg.rf.5241af39cc97e4356851680cd463b9f5.jpg` — 2 disagreements
- `Copy-of-Vol-28-No2-Mar-Apr-2017_001_png.rf.efa285ef360821221cd3b96eb124186a.jpg` — 2 disagreements
- `Raw_image_20260326_013926_941_2512_jpg.rf.241dbb66643b067897b8bbfa8f08a413.jpg` — 2 disagreements
- `Raw_image_20260326_023928_890_001b_jpg.rf.d1d3bf7ecf78bc0d5ec9e092a305b9dc.jpg` — 2 disagreements
- `Comics-Haydee-Kaiyama-Renewed-Hope-July2015_003_png.rf.952a16255964882feaef3d737022a5fc.jpg` — 1 disagreements
- `Comics-Haydee-Kaiyama-Renewed-Hope-July2015_010_png.rf.36c076370d75c0f3f9c2ca9ab86d3688.jpg` — 1 disagreements
- `Comics-MarivelGunji-OrasNgPeligro-2013_006_png.rf.6cc6f4866e44af8d34b5c5d9eb39ff6a.jpg` — 1 disagreements
- `Comics-LornaKikuta-My-Last-Sayonara-July2015_010_png.rf.8f6d6476b09f872b1ce27363d31726b7.jpg` — 1 disagreements
- `Comics-LornaKikuta-My-Last-Sayonara-July2015_004_png.rf.36468c7f65272b8b7f31c172435b41fa.jpg` — 1 disagreements
- `Comics-LornaKikuta-AngHulingSayonara-2013_010_png.rf.00337ea1b97da1bf5c9841bf97a0ae85.jpg` — 1 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.7dc708cf8c309fcae9425a195bd1f55d.jpg` — 1 disagreements
- `IMG_3623_jpg.rf.0c2daeb889fd0fa85db444934820b58f.jpg` — 1 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.7a54d8d6d90e513bc8920e3c6af95344.jpg` — 1 disagreements
- `Comics1-ImeldaSuzuki-DaangMapanganib-30Jul2019_011_png.rf.3d2e677d9d1d7c9272a42dc9aa54b39c.jpg` — 1 disagreements
- `Raw_image_20260318_161409_919_f821_jpg.rf.2acc816d9f4d949ad9a861108daad728.jpg` — 1 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(21), 'MISSING LABEL?': np.int64(5)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. Recall trails precision badly: the model is missing real regions. More data for the weak classes, or a lower confidence threshold.
3. IMGSZ 640 matches the 640px export — nothing wasted there.