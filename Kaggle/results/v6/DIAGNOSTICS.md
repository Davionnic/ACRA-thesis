# ACRA training diagnostics

winner: stage2   dataset: acra-drei-v1   imgsz: 1024
minutes/epoch: 1.2

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.7605 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6322 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7469 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7497 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7483 | 0.57 | 0.67 | MET TARGET |

Sample size: 55 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 181 | 0.522 | 0.569 | 0.515 | 0.291 |
| roi-color | 155 | 0.636 | 0.721 | 0.716 | 0.596 |
| roi-object | 101 | 0.858 | 0.891 | 0.907 | 0.860 |
| roi-symbol | 243 | 0.900 | 0.786 | 0.832 | 0.757 |
| roi-text | 206 | 0.820 | 0.782 | 0.832 | 0.658 |

**Weakest classes:** exclude-person (mAP50 0.515), roi-color (mAP50 0.716)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.569, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 40 epochs run. best mAP50 0.7789 at epoch 40; final 0.7789. first epoch 0.5922.
  - final box loss train 0.606 / val 0.637 (gap +0.032)
- **stage2**: 50 epochs run. best mAP50 0.8057 at epoch 43; final 0.7908. first epoch 0.6728.
  - final box loss train 0.493 / val 0.570 (gap +0.077)

## Label errors to review

Checked 590 training images, found 389 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.5626a1de84f361ca38b0cb09ff683fbe.jpg` — 26 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.9b4bcac2f262b83c342ae16e8016f758.jpg` — 17 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.1fa1c66a1142dc34fda9481f6fa75d47.jpg` — 17 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.af9dfb73d9765c9f12cbea0d3a6b5609.jpg` — 14 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.a675ab244b0a391de8b50ae0ea26a363.jpg` — 13 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.cd6d77f841102a17b847bfedddac8d10.jpg` — 13 disagreements
- `Community-Eartquake-Guide_001_png.rf.ce5f7000fb8d93d8c761b81809c07117.jpg` — 13 disagreements
- `Community-Eartquake-Guide_001_png.rf.5d5e7891318111b247fdbf99957f1cdd.jpg` — 12 disagreements
- `Broadcasters-Manual-2022_048_png.rf.d1eaba9dc5af200fb9c8b2051693cd51.jpg` — 11 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c064a821d62f2fab482f1810b10519d.jpg` — 9 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.070127334dee3b9d0f20da1f29bc1aa5.jpg` — 9 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.a52493077e3c2fca218da541b4b5556e.jpg` — 8 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.6d6456d7a78a6d6f66181a1c90345e9d.jpg` — 8 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.8f5fdbdf274af0e0c6821a884507d5f7.jpg` — 7 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001_png.rf.87384053303bbd6cc180f1b9cb90319e.jpg` — 7 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(347), 'MISSING LABEL?': np.int64(42)}

## Next run

1. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
2. IMGSZ 1024 matches the 1024px export — nothing wasted there.