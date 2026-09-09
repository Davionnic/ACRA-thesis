# ACRA training diagnostics

winner: stage2   dataset: acra-drei-v2   imgsz: 1024
minutes/epoch: 1.2

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8032 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6709 | 0.3 | 0.45 | MET TARGET |
| precision | 0.8229 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7734 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7974 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.759 | 0.582 | 0.623 | 0.346 |
| roi-color | 153 | 0.777 | 0.774 | 0.786 | 0.670 |
| roi-object | 93 | 0.838 | 0.914 | 0.888 | 0.833 |
| roi-symbol | 230 | 0.901 | 0.787 | 0.842 | 0.781 |
| roi-text | 205 | 0.838 | 0.810 | 0.877 | 0.725 |

**Weakest classes:** exclude-person (mAP50 0.623), roi-color (mAP50 0.786)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.582, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 57 epochs run. best mAP50 0.7794 at epoch 43; final 0.7649. first epoch 0.6393.
  - final box loss train 0.567 / val 0.571 (gap +0.004)
- **stage2**: 80 epochs run. best mAP50 0.7930 at epoch 69; final 0.7856. first epoch 0.6767.
  - final box loss train 0.432 / val 0.490 (gap +0.059)

## Label errors to review

Checked 401 training images, found 201 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.b7b69e5d40f54b789d14d12a429989a1.jpg` — 14 disagreements
- `Community-Eartquake-Guide_001_png.rf.9573db4bb4aec1c5c771eaef4852f9c1.jpg` — 12 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.24745d791184de6359fc42cb1db78207.jpg` — 12 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.86132d1171af55c8bb2984e998dbcb4b.jpg` — 12 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.c4bae36f3f5ee517e2f44e6a716dac7f.jpg` — 9 disagreements
- `Broadcasters-Manual-2022_048_png.rf.1f028d8612da8f9fb89092dc1da79585.jpg` — 8 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.146d682fbc49f0b152718117e989442b.jpg` — 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.a58de2c96b66acd3bead5ead99f9583d.jpg` — 7 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.be52c6663cd9b8600101ad3ddb312450.jpg` — 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.83ee27c988422dfc74e3ad50d150225b.jpg` — 6 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.0a8e102836475924da7e47be1e41e15a.jpg` — 6 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.7a2e931263de3560b03482a0d094f0e5.jpg` — 5 disagreements
- `IMG_0093_JPG.rf.462afa402c9dfea331d35fd34b266680.jpg` — 5 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.3953c68cfe836c80dc545fe13cf14520.jpg` — 5 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.0666010badec8198e85dda09e956312e.jpg` — 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(190), 'MISSING LABEL?': np.int64(11)}

## Next run

1. IMGSZ 1024 matches the 1024px export — nothing wasted there.