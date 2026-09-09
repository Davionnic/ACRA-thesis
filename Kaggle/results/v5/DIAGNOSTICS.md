# ACRA training diagnostics

winner: stage2   dataset: acra-drei-v1   imgsz: 1024
minutes/epoch: 1.2

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.7748 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.6558 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7802 | 0.6 | 0.7 | MET TARGET |
| recall | 0.7355 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7572 | 0.57 | 0.67 | MET TARGET |

Sample size: 55 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 181 | 0.529 | 0.564 | 0.528 | 0.320 |
| roi-color | 155 | 0.708 | 0.684 | 0.714 | 0.608 |
| roi-object | 101 | 0.818 | 0.861 | 0.906 | 0.866 |
| roi-symbol | 243 | 0.960 | 0.781 | 0.857 | 0.778 |
| roi-text | 206 | 0.885 | 0.788 | 0.869 | 0.707 |

**Weakest classes:** exclude-person (mAP50 0.528), roi-color (mAP50 0.714)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.564, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 25 epochs run. best mAP50 0.7630 at epoch 23; final 0.7534. first epoch 0.5922.
  - final box loss train 0.662 / val 0.655 (gap -0.007)
- **stage2**: 75 epochs run. best mAP50 0.7823 at epoch 34; final 0.7645. first epoch 0.6249.
  - Peaked at 44% of the run and drifted down after. Lower patience, or lower the learning rate.
  - final box loss train 0.459 / val 0.567 (gap +0.108)

## Label errors to review

Checked 590 training images, found 306 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.5626a1de84f361ca38b0cb09ff683fbe.jpg` — 21 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.1fa1c66a1142dc34fda9481f6fa75d47.jpg` — 19 disagreements
- `El-Nin-o_FINAL-pdf_page_1_png.rf.af9dfb73d9765c9f12cbea0d3a6b5609.jpg` — 14 disagreements
- `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000_png.rf.cd6d77f841102a17b847bfedddac8d10.jpg` — 12 disagreements
- `Community-Eartquake-Guide_001_png.rf.ce5f7000fb8d93d8c761b81809c07117.jpg` — 12 disagreements
- `Community-Eartquake-Guide_001_png.rf.5d5e7891318111b247fdbf99957f1cdd.jpg` — 11 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.6d6456d7a78a6d6f66181a1c90345e9d.jpg` — 11 disagreements
- `Flyer-Developing-A-Tsunami-Prepared-Community_001_png.rf.9b4bcac2f262b83c342ae16e8016f758.jpg` — 11 disagreements
- `Broadcasters-Manual-2022_048_png.rf.d1eaba9dc5af200fb9c8b2051693cd51.jpg` — 10 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.a675ab244b0a391de8b50ae0ea26a363.jpg` — 10 disagreements
- `Family-Earthquake-Preparedness_001_png.rf.3c064a821d62f2fab482f1810b10519d.jpg` — 9 disagreements
- `IMG_0091_JPG.rf.cd15f7f2520837f35f1601017ebb627e.jpg` — 7 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.35eba1918bbe44b02289efa2d2daa493.jpg` — 6 disagreements
- `Heavy-Rainfall-Brochure-pdf_page_2_png.rf.8af51bf7db392939efd74b135ef4e07b.jpg` — 5 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.ed625eccde76b22921397480f302aab8.jpg` — 5 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(289), 'MISSING LABEL?': np.int64(17)}

## Next run

1. At least one class is under 0.55 — targeted collection for it beats any hyperparameter change.
2. IMGSZ 1024 matches the 1024px export — nothing wasted there.