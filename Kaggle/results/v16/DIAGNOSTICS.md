# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v3   imgsz: 1536
minutes/epoch: 2.5

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8172 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6537 | 0.3 | 0.45 | MET TARGET |
| precision | 0.8085 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7664 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7869 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.832 | 0.694 | 0.765 | 0.427 |
| roi-color | 153 | 0.719 | 0.719 | 0.766 | 0.622 |
| roi-object | 93 | 0.794 | 0.849 | 0.873 | 0.787 |
| roi-symbol | 230 | 0.890 | 0.776 | 0.841 | 0.758 |
| roi-text | 205 | 0.807 | 0.794 | 0.841 | 0.675 |

**Weakest classes:** exclude-person (mAP50 0.765), roi-color (mAP50 0.766)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 68 epochs run. best mAP50 0.7932 at epoch 53; final 0.7896. first epoch 0.5859.
  - final box loss train 0.574 / val 0.682 (gap +0.108)
- **stage2**: 50 epochs run. best mAP50 0.7875 at epoch 39; final 0.7799. first epoch 0.6242.
  - final box loss train 0.592 / val 0.661 (gap +0.069)

## Label errors to review

Checked 401 training images, found 186 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.2eed967e1218a3b313af6a751899d15f.jpg` — 12 disagreements
- `Community-Eartquake-Guide_001_png.rf.3e45f42215725e89a1a915303f30b6b3.jpg` — 9 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.38ec18eb09b558c429d35e7501ce8e6c.jpg` — 9 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.3dbde194f21b301d3bddaa8034fe33c1.jpg` — 8 disagreements
- `IMG_0142_JPG.rf.4bbe4a166e3e4772331776ff81f6ad46.jpg` — 8 disagreements
- `DOST-PHIVOLCS2_png.rf.1e7e7650f4605a54bcb5b9bdec0fd0a6.jpg` — 8 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.55ababa2809a1fadd8e620d655bfc615.jpg` — 7 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.4fe385e85cf1a3224d2ce8ddcda4f53d.jpg` — 7 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.60a70d9777e648763ba17d60e8e41d20.jpg` — 6 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c205a0f018b549851ad4181448f0087.jpg` — 6 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.19f05307f539dcc36adbeeebcae28cdf.jpg` — 5 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.9a469ab69571541ebf06ccbc1954f81b.jpg` — 5 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.155ecd7d140b10e9ed46f69213b1b949.jpg` — 4 disagreements
- `Broadcasters-Manual-2022_048_png.rf.8bb10e5a40b033bd8cccc0f4aefba9b9.jpg` — 4 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.19fedab95c191547b1c04740e06d1b12.jpg` — 4 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(168), 'MISSING LABEL?': np.int64(18)}

## Next run

1. IMGSZ 1536 matches the 1536px export — nothing wasted there.