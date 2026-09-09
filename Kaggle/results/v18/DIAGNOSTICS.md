# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v3   imgsz: 1280
minutes/epoch: 1.7

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8059 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6429 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7760 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7949 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7853 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.778 | 0.716 | 0.757 | 0.431 |
| roi-color | 153 | 0.687 | 0.733 | 0.719 | 0.582 |
| roi-object | 93 | 0.802 | 0.892 | 0.896 | 0.817 |
| roi-symbol | 230 | 0.863 | 0.817 | 0.860 | 0.756 |
| roi-text | 205 | 0.749 | 0.815 | 0.797 | 0.628 |

**Weakest classes:** roi-color (mAP50 0.719), exclude-person (mAP50 0.757)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 56 epochs run. best mAP50 0.8107 at epoch 36; final 0.8005. first epoch 0.6084.
  - final box loss train 0.552 / val 0.620 (gap +0.069)
- **stage2**: 50 epochs run. best mAP50 0.7964 at epoch 40; final 0.7940. first epoch 0.6590.
  - final box loss train 0.488 / val 0.514 (gap +0.025)

## Label errors to review

Checked 401 training images, found 256 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.2eed967e1218a3b313af6a751899d15f.jpg` — 19 disagreements
- `Community-Eartquake-Guide_001_png.rf.3e45f42215725e89a1a915303f30b6b3.jpg` — 14 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.3dbde194f21b301d3bddaa8034fe33c1.jpg` — 13 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.38ec18eb09b558c429d35e7501ce8e6c.jpg` — 13 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.9a469ab69571541ebf06ccbc1954f81b.jpg` — 11 disagreements
- `DOST-PHIVOLCS2_png.rf.1e7e7650f4605a54bcb5b9bdec0fd0a6.jpg` — 10 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.4fe385e85cf1a3224d2ce8ddcda4f53d.jpg` — 9 disagreements
- `Broadcasters-Manual-2022_048_png.rf.8bb10e5a40b033bd8cccc0f4aefba9b9.jpg` — 9 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c205a0f018b549851ad4181448f0087.jpg` — 8 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.60a70d9777e648763ba17d60e8e41d20.jpg` — 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.19fedab95c191547b1c04740e06d1b12.jpg` — 7 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.55ababa2809a1fadd8e620d655bfc615.jpg` — 5 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.3683d6f6aff0b399c374ed80106b98b4.jpg` — 5 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.19f05307f539dcc36adbeeebcae28cdf.jpg` — 5 disagreements
- `IMG_0098_JPG.rf.6c0f3b03c99b329aad8cf2de4f48a17d.jpg` — 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(238), 'MISSING LABEL?': np.int64(18)}

## Next run

1. IMGSZ 1280 matches the 1536px export — nothing wasted there.