# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v3   imgsz: 1536
minutes/epoch: 2.5

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8176 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6564 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7932 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7930 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7931 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.819 | 0.717 | 0.775 | 0.430 |
| roi-color | 153 | 0.720 | 0.754 | 0.759 | 0.631 |
| roi-object | 93 | 0.787 | 0.892 | 0.902 | 0.812 |
| roi-symbol | 230 | 0.859 | 0.796 | 0.841 | 0.764 |
| roi-text | 205 | 0.782 | 0.805 | 0.811 | 0.645 |

**Weakest classes:** roi-color (mAP50 0.759), exclude-person (mAP50 0.775)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 67 epochs run. best mAP50 0.8018 at epoch 63; final 0.7938. first epoch 0.5613.
  - final box loss train 0.521 / val 0.631 (gap +0.110)
- **stage2**: 50 epochs run. best mAP50 0.7977 at epoch 34; final 0.7879. first epoch 0.6777.
  - final box loss train 0.495 / val 0.543 (gap +0.047)

## Label errors to review

Checked 401 training images, found 133 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.38ec18eb09b558c429d35e7501ce8e6c.jpg` — 12 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.2eed967e1218a3b313af6a751899d15f.jpg` — 9 disagreements
- `DOST-PHIVOLCS2_png.rf.1e7e7650f4605a54bcb5b9bdec0fd0a6.jpg` — 7 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.3dbde194f21b301d3bddaa8034fe33c1.jpg` — 7 disagreements
- `Community-Eartquake-Guide_001_png.rf.3e45f42215725e89a1a915303f30b6b3.jpg` — 5 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c205a0f018b549851ad4181448f0087.jpg` — 5 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.4fe385e85cf1a3224d2ce8ddcda4f53d.jpg` — 5 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.45a5113082f9836d3a5b8baaa46debfa.jpg` — 4 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.155ecd7d140b10e9ed46f69213b1b949.jpg` — 4 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.60a70d9777e648763ba17d60e8e41d20.jpg` — 4 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.19fedab95c191547b1c04740e06d1b12.jpg` — 4 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.19f05307f539dcc36adbeeebcae28cdf.jpg` — 4 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Collaboration-2009-2012_001_png.rf.495aea2e74514dbee6d373854272a850.jpg` — 3 disagreements
- `For-buildings_001_png.rf.33bb2b586c88579deb878b0f40d64866.jpg` — 3 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.55ababa2809a1fadd8e620d655bfc615.jpg` — 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(121), 'MISSING LABEL?': np.int64(12)}

## Next run

1. IMGSZ 1536 matches the 1536px export — nothing wasted there.