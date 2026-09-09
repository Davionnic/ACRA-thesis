# ACRA training diagnostics

winner: stage1   dataset: acra-drei-v2-min8   imgsz: 1024
minutes/epoch: 1.1

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.7979 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6387 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7929 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7409 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7660 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.763 | 0.622 | 0.683 | 0.371 |
| roi-color | 153 | 0.719 | 0.702 | 0.774 | 0.618 |
| roi-object | 93 | 0.792 | 0.882 | 0.889 | 0.845 |
| roi-symbol | 230 | 0.876 | 0.787 | 0.859 | 0.756 |
| roi-text | 205 | 0.815 | 0.712 | 0.784 | 0.604 |

**Weakest classes:** exclude-person (mAP50 0.683), roi-color (mAP50 0.774)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.7995 at epoch 27; final 0.7956. first epoch 0.6158.
  - final box loss train 0.607 / val 0.611 (gap +0.004)
- **stage2**: 50 epochs run. best mAP50 0.7836 at epoch 42; final 0.7799. first epoch 0.6487.
  - final box loss train 0.488 / val 0.538 (gap +0.050)

## Label errors to review

Checked 401 training images, found 254 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.b7b69e5d40f54b789d14d12a429989a1.jpg` — 15 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.0666010badec8198e85dda09e956312e.jpg` — 14 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.24745d791184de6359fc42cb1db78207.jpg` — 11 disagreements
- `IMG_0093_JPG.rf.462afa402c9dfea331d35fd34b266680.jpg` — 10 disagreements
- `Community-Eartquake-Guide_001_png.rf.9573db4bb4aec1c5c771eaef4852f9c1.jpg` — 8 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.0a8e102836475924da7e47be1e41e15a.jpg` — 8 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.86132d1171af55c8bb2984e998dbcb4b.jpg` — 8 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.a58de2c96b66acd3bead5ead99f9583d.jpg` — 8 disagreements
- `IMG_0104_JPG.rf.2fbb02afae79ee1ea76d8ff147d4dc17.jpg` — 8 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.7a2e931263de3560b03482a0d094f0e5.jpg` — 8 disagreements
- `Copy-of-Vol-28-No1-Jan-Feb-2017_001_png.rf.32d98e657efcab8991255ef309dd31aa.jpg` — 7 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.146d682fbc49f0b152718117e989442b.jpg` — 7 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.c4bae36f3f5ee517e2f44e6a716dac7f.jpg` — 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Collaboration-2009-2012_001_png.rf.4e7f2ee5ee697ed39c845ed21855313d.jpg` — 6 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.3953c68cfe836c80dc545fe13cf14520.jpg` — 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(237), 'MISSING LABEL?': np.int64(17)}

## Next run

1. IMGSZ 1024 matches the 1024px export — nothing wasted there.