# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v3   imgsz: 1536
minutes/epoch: 2.8

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8124 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6522 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7753 | 0.6 | 0.7 | MET TARGET |
| recall | 0.8127 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7936 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.769 | 0.750 | 0.782 | 0.457 |
| roi-color | 153 | 0.704 | 0.808 | 0.750 | 0.596 |
| roi-object | 93 | 0.761 | 0.892 | 0.907 | 0.847 |
| roi-symbol | 230 | 0.874 | 0.804 | 0.830 | 0.748 |
| roi-text | 205 | 0.768 | 0.809 | 0.793 | 0.612 |

**Weakest classes:** roi-color (mAP50 0.750), exclude-person (mAP50 0.782)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 25 epochs run. best mAP50 0.8119 at epoch 24; final 0.8105. first epoch 0.5613.
  - final box loss train 0.634 / val 0.674 (gap +0.039)
- **stage2**: 40 epochs run. best mAP50 0.8016 at epoch 37; final 0.7957. first epoch 0.6629.
  - final box loss train 0.538 / val 0.529 (gap -0.009)

## Label errors to review

Checked 401 training images, found 263 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.2eed967e1218a3b313af6a751899d15f.jpg` — 18 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.38ec18eb09b558c429d35e7501ce8e6c.jpg` — 12 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.3dbde194f21b301d3bddaa8034fe33c1.jpg` — 11 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.19fedab95c191547b1c04740e06d1b12.jpg` — 9 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.55ababa2809a1fadd8e620d655bfc615.jpg` — 9 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c205a0f018b549851ad4181448f0087.jpg` — 8 disagreements
- `Broadcasters-Manual-2022_048_png.rf.8bb10e5a40b033bd8cccc0f4aefba9b9.jpg` — 8 disagreements
- `Community-Eartquake-Guide_001_png.rf.3e45f42215725e89a1a915303f30b6b3.jpg` — 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.19f05307f539dcc36adbeeebcae28cdf.jpg` — 7 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.4fe385e85cf1a3224d2ce8ddcda4f53d.jpg` — 6 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.60a70d9777e648763ba17d60e8e41d20.jpg` — 5 disagreements
- `IMG_0098_JPG.rf.6c0f3b03c99b329aad8cf2de4f48a17d.jpg` — 5 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.45a5113082f9836d3a5b8baaa46debfa.jpg` — 5 disagreements
- `Flyer-2022-Northwestern-Luzon-Earthquake-March2023-1-_000_png.rf.5107f7eeb6a91bf521609067d60e5888.jpg` — 5 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Collaboration-2009-2012_001_png.rf.495aea2e74514dbee6d373854272a850.jpg` — 4 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(243), 'MISSING LABEL?': np.int64(20)}

## Next run

1. IMGSZ 1536 matches the 1536px export — nothing wasted there.