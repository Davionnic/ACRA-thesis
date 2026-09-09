# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v3   imgsz: 1536
minutes/epoch: 2.6

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8120 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6471 | 0.3 | 0.45 | MET TARGET |
| precision | 0.8112 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7556 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7824 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.844 | 0.712 | 0.786 | 0.463 |
| roi-color | 153 | 0.750 | 0.693 | 0.759 | 0.609 |
| roi-object | 93 | 0.805 | 0.849 | 0.884 | 0.804 |
| roi-symbol | 230 | 0.887 | 0.782 | 0.835 | 0.739 |
| roi-text | 205 | 0.771 | 0.741 | 0.797 | 0.621 |

**Weakest classes:** roi-color (mAP50 0.759), exclude-person (mAP50 0.786)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.8138 at epoch 39; final 0.8116. first epoch 0.5859.
  - final box loss train 0.643 / val 0.729 (gap +0.086)
- **stage2**: 50 epochs run. best mAP50 0.7880 at epoch 39; final 0.7824. first epoch 0.6461.
  - final box loss train 0.604 / val 0.673 (gap +0.069)

## Label errors to review

Checked 401 training images, found 260 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.2eed967e1218a3b313af6a751899d15f.jpg` — 15 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.3dbde194f21b301d3bddaa8034fe33c1.jpg` — 12 disagreements
- `IMG_0142_JPG.rf.4bbe4a166e3e4772331776ff81f6ad46.jpg` — 12 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.19fedab95c191547b1c04740e06d1b12.jpg` — 11 disagreements
- `Community-Eartquake-Guide_001_png.rf.3e45f42215725e89a1a915303f30b6b3.jpg` — 10 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.38ec18eb09b558c429d35e7501ce8e6c.jpg` — 10 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.55ababa2809a1fadd8e620d655bfc615.jpg` — 9 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.4fe385e85cf1a3224d2ce8ddcda4f53d.jpg` — 8 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c205a0f018b549851ad4181448f0087.jpg` — 8 disagreements
- `DOST-PHIVOLCS2_png.rf.1e7e7650f4605a54bcb5b9bdec0fd0a6.jpg` — 7 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.9a469ab69571541ebf06ccbc1954f81b.jpg` — 7 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.60a70d9777e648763ba17d60e8e41d20.jpg` — 5 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.19f05307f539dcc36adbeeebcae28cdf.jpg` — 5 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.155ecd7d140b10e9ed46f69213b1b949.jpg` — 5 disagreements
- `IMG_0098_JPG.rf.6c0f3b03c99b329aad8cf2de4f48a17d.jpg` — 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(232), 'MISSING LABEL?': np.int64(28)}

## Next run

1. IMGSZ 1536 matches the 1536px export — nothing wasted there.