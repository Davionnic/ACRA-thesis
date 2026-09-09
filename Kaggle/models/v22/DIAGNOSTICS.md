# ACRA training diagnostics

winner: stage2   dataset: acra-team-1536-clean   imgsz: 1536
minutes/epoch: 6.8

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.7025 | 0.5 | 0.7 | MET TARGET |
| mAP50-95 | 0.5744 | 0.3 | 0.45 | MET TARGET |
| precision | 0.7423 | 0.6 | 0.7 | MET TARGET |
| recall | 0.6784 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.7089 | 0.57 | 0.67 | MET TARGET |

Sample size: 145 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 380 | 0.684 | 0.528 | 0.570 | 0.389 |
| roi-color | 489 | 0.729 | 0.647 | 0.691 | 0.557 |
| roi-object | 250 | 0.847 | 0.763 | 0.825 | 0.729 |
| roi-symbol | 548 | 0.809 | 0.733 | 0.776 | 0.666 |
| roi-text | 388 | 0.643 | 0.721 | 0.651 | 0.531 |

**Weakest classes:** exclude-person (mAP50 0.570), roi-text (mAP50 0.651)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.528, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 21 epochs run. best mAP50 0.6792 at epoch 19; final 0.6767. first epoch 0.4464.
  - final box loss train 0.767 / val 0.876 (gap +0.109)
- **stage2**: 40 epochs run. best mAP50 0.7007 at epoch 23; final 0.6930. first epoch 0.5801.
  - Peaked at 56% of the run and drifted down after. Lower patience, or lower the learning rate.
  - final box loss train 0.600 / val 0.797 (gap +0.197)

## Label errors to review

Checked 437 training images, found 269 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Vol-34-No1-Jan-Feb-2023_FINAL_006_png.rf.3e652ec0ab1048315587359237c8ffbf.jpg` ??? 14 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.d2ab0ac2eb89746f6c34a18344728e99.jpg` ??? 11 disagreements
- `Vol-34-No1-Jan-Feb-2023_FINAL_008_png.rf.c6e4a359925e712647693a2974be779b.jpg` ??? 8 disagreements
- `Vol-32-No4-Jul-Aug-2021_007_png.rf.b780029a67f23b7812ab2420d0e21244.jpg` ??? 7 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_001_png.rf.84a400bafd1c003b9b401074fb78e1b4.jpg` ??? 7 disagreements
- `Storm-Surge-pdf_page_2_png.rf.40dd85a2b49c3e426ac199089e983736.jpg` ??? 6 disagreements
- `IMG_0144_JPG.rf.fb38b3540bbff95fe11c59525943863c.jpg` ??? 5 disagreements
- `Community-Eartquake-Guide_001_png.rf.25c6487f676feee17cfa8cee3f410606.jpg` ??? 5 disagreements
- `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_000_png.rf.1b56a85efde1d79617d64aeae1099c8a.jpg` ??? 4 disagreements
- `Manual-the-broadcasters-infochart-2014_012_png.rf.0a4656d4c09e3d376e08e671f43b6962.jpg` ??? 4 disagreements
- `La-Nina_FINAL-pdf_page_2_png.rf.288fc9eef09b22119e5ddbd0ea917e57.jpg` ??? 4 disagreements
- `Manual-the-broadcasters-infochart-2014_029_png.rf.50963fb430f216981a6acee81176e1c3.jpg` ??? 4 disagreements
- `Raw_image_20260326_013903_032_2512_jpg.rf.9101a1e0624044e665b3f41ad0236d75.jpg` ??? 4 disagreements
- `IMG_3858_jpg.rf.c91c95211af0041f73d0f6d71eb79b98.jpg` ??? 3 disagreements
- `IMG_0104_JPG.rf.16a15404f42fc06bde391d45dcf17d32.jpg` ??? 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(211), 'MISSING LABEL?': np.int64(58)}

## Next run

1. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.