# ACRA training diagnostics

winner: stage2   dataset: acra-drei-v2-photo-patch   imgsz: 1024
minutes/epoch: 1.2

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.8077 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6634 | 0.3 | 0.45 | MET TARGET |
| precision | 0.8215 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7415 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7794 | 0.57 | 0.67 | MET TARGET |

Sample size: 50 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 304 | 0.716 | 0.557 | 0.597 | 0.339 |
| roi-color | 153 | 0.792 | 0.699 | 0.775 | 0.646 |
| roi-object | 93 | 0.865 | 0.860 | 0.897 | 0.841 |
| roi-symbol | 230 | 0.855 | 0.813 | 0.872 | 0.774 |
| roi-text | 205 | 0.879 | 0.778 | 0.897 | 0.717 |

**Weakest classes:** exclude-person (mAP50 0.597), roi-color (mAP50 0.775)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.557, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.7948 at epoch 28; final 0.7860. first epoch 0.6112.
  - final box loss train 0.618 / val 0.584 (gap -0.034)
- **stage2**: 50 epochs run. best mAP50 0.7990 at epoch 34; final 0.7868. first epoch 0.6579.
  - final box loss train 0.503 / val 0.501 (gap -0.002)

## Label errors to review

Checked 401 training images, found 330 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.a58de2c96b66acd3bead5ead99f9583d.jpg` — 17 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.86132d1171af55c8bb2984e998dbcb4b.jpg` — 15 disagreements
- `Community-Eartquake-Guide_001_png.rf.9573db4bb4aec1c5c771eaef4852f9c1.jpg` — 14 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.24745d791184de6359fc42cb1db78207.jpg` — 13 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.b7b69e5d40f54b789d14d12a429989a1.jpg` — 11 disagreements
- `Broadcasters-Manual-2022_048_png.rf.1f028d8612da8f9fb89092dc1da79585.jpg` — 10 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.7a2e931263de3560b03482a0d094f0e5.jpg` — 10 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.0666010badec8198e85dda09e956312e.jpg` — 9 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.0a8e102836475924da7e47be1e41e15a.jpg` — 9 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.c4bae36f3f5ee517e2f44e6a716dac7f.jpg` — 9 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.be52c6663cd9b8600101ad3ddb312450.jpg` — 8 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.83ee27c988422dfc74e3ad50d150225b.jpg` — 8 disagreements
- `Flyer-READY-PROJECT-Iba-ang-READY-sa-LINDOL-2007_000_png.rf.1cb205f37cca2148e85d9208153f7851.jpg` — 7 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.146d682fbc49f0b152718117e989442b.jpg` — 7 disagreements
- `Copy-of-Vol-28-No1-Jan-Feb-2017_001_png.rf.32d98e657efcab8991255ef309dd31aa.jpg` — 7 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(291), 'MISSING LABEL?': np.int64(39)}

## Next run

1. IMGSZ 1024 matches the 1024px export — nothing wasted there.