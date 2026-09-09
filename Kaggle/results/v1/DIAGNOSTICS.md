# ACRA training diagnostics

winner: stage2   dataset version: 8
minutes/epoch: 2.0

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.5839 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4604 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6471 | 0.6 | 0.7 | pass |
| recall | 0.5649 | 0.55 | 0.65 | pass |
| f1 | 0.6032 | 0.57 | 0.67 | pass |

Sample size: 150 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 249 | 0.347 | 0.133 | 0.139 | 0.091 |
| roi-color | 500 | 0.723 | 0.541 | 0.605 | 0.453 |
| roi-object | 251 | 0.799 | 0.796 | 0.825 | 0.745 |
| roi-symbol | 561 | 0.730 | 0.699 | 0.731 | 0.570 |
| roi-text | 399 | 0.636 | 0.655 | 0.621 | 0.443 |

**Weakest classes:** exclude-person (mAP50 0.139), roi-color (mAP50 0.605)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.133, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.6089 at epoch 27; final 0.5957. first epoch 0.4377.
  - final box loss train 0.737 / val 0.901 (gap +0.164)
- **stage2**: 78 epochs run. best mAP50 0.6509 at epoch 46; final 0.6156. first epoch 0.5188.
  - Peaked at 58% of the run and drifted down after. Lower patience, or lower the learning rate.
  - final box loss train 0.590 / val 0.824 (gap +0.233)

## Label errors to review

Checked 400 training images, found 493 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.57b77ff243c6e5a2a8db07d673f026a2.jpg` — 50 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.0abed29ffa4d22324fd902d3f7c961cd.jpg` — 32 disagreements
- `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001_png.rf.2fb374c5b107a44206789940e17a62c0.jpg` — 26 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Collaboration-2009-2012_001_png.rf.938b7301f4021de1ab3fbaced6398e70.jpg` — 16 disagreements
- `Community-Eartquake-Guide_001_png.rf.1d0fd9e1145a1a52a6210ef6337e5886.jpg` — 16 disagreements
- `Leyte-Earthquake_001_png.rf.7e4b49d18fa01eceefe823fd8bacce1a.jpg` — 11 disagreements
- `Raw_image_20260318_161124_640_f821_jpg.rf.931438d38299a8a800bc18fc2751df8c.jpg` — 9 disagreements
- `IMG_0104_JPG.rf.003b93f51573687b506a5966d8a00b9a.jpg` — 9 disagreements
- `Raw_image_20260318_160338_583_f821_jpg.rf.01efcf0cf312ce73005a54cc1aabc873.jpg` — 9 disagreements
- `Raw_image_20260320_170115_918_7d71_jpg.rf.07a101af2363828016d54627c9ef7152.jpg` — 9 disagreements
- `Copy-of-Vol-28-No1-Jan-Feb-2017_001_png.rf.17258386b76762c32d0e1eb5f22fea14.jpg` — 8 disagreements
- `Raw_image_20260318_155812_174_f821_jpg.rf.0d67ee4d079fce7acad8d39c9b633f03.jpg` — 8 disagreements
- `Copy-of-Vol-28-No5-Sept-Oct-2017_000_png.rf.99064fafa5eba6c323d084fd8c134626.jpg` — 7 disagreements
- `Raw_image_20260320_205527_396_1327_jpg.rf.7ccdc97a4ee0f78ff2880bb7166c3a88.jpg` — 7 disagreements
- `IMG_0091_JPG.rf.20e7c86becc7c48838dad6b62d560d00.jpg` — 7 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(454), 'MISSING LABEL?': np.int64(39)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left — work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
3. Roboflow's resize is Fit-within 640, so the exported JPEGs are already no bigger than 640px. Training at imgsz=1024 would upscale pictures that were already shrunk — no new detail, 2.5x the compute. To actually gain from a larger input you must re-export from Roboflow at Fit-within 1024. Keep Fit, never Stretch: stretching changes the aspect ratio and warps every box with it.