# ACRA training diagnostics

winner: stage1   dataset: acra-main-v11   imgsz: 1536
minutes/epoch: 4.4

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6646 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.4542 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6369 | 0.6 | 0.7 | pass |
| recall | 0.6845 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6598 | 0.57 | 0.67 | pass |

Sample size: 111 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 364 | 0.579 | 0.538 | 0.529 | 0.295 |
| roi-color | 438 | 0.614 | 0.638 | 0.624 | 0.398 |
| roi-object | 191 | 0.708 | 0.798 | 0.817 | 0.631 |
| roi-symbol | 494 | 0.740 | 0.749 | 0.762 | 0.575 |
| roi-text | 343 | 0.544 | 0.699 | 0.591 | 0.372 |

**Weakest classes:** exclude-person (mAP50 0.529), roi-text (mAP50 0.591)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.538, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 34 epochs run. best mAP50 0.6959 at epoch 33; final 0.6952. first epoch 0.4069.
  - final box loss train 1.039 / val 1.258 (gap +0.218)
- **stage2**: 40 epochs run. best mAP50 0.6798 at epoch 38; final 0.6786. first epoch 0.5766.
  - final box loss train 0.779 / val 0.922 (gap +0.143)

## Label errors to review

Checked 447 training images, found 940 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Bicolano_2007_jpg.rf.73288c5da0659d614cf27f79a5952688.jpg` ??? 41 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 37 disagreements
- `Poster-Earthquake-Are-You-Prepared-rev2013-2009_jpg.rf.058c87f1dd84b0ff6610dae0c063f636.jpg` ??? 29 disagreements
- `IMG_0091_JPG.rf.68a004515eec53e40b32fe11a68a9cfc.jpg` ??? 22 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.5c689b734ee0c868aa4ac09bc3e186c3.jpg` ??? 21 disagreements
- `IMG_0098_JPG.rf.49a6ae3796949f1fd36810f5f306a596.jpg` ??? 19 disagreements
- `IMG_0140_JPG.rf.6662e8489b60ec5324757fe1a0950c74.jpg` ??? 19 disagreements
- `IMG_0174_JPG.rf.234edd8f93209244331eb39077a10b88.jpg` ??? 18 disagreements
- `Manual-the-broadcasters-infochart-2014_029_png.rf.50963fb430f216981a6acee81176e1c3.jpg` ??? 14 disagreements
- `Raw_image_20260318_155801_653_f821_jpg.rf.81bf6d5b48b2b4ee53d37aece3ed1df2.jpg` ??? 13 disagreements
- `IMG_0112_JPG.rf.04fab6025b7e6eaf40c6cc50a2dbf991.jpg` ??? 12 disagreements
- `Family-Earthquake-Preparedness_000_png.rf.671fdb5429e689fdf3d0b94fe4b6fc08.jpg` ??? 12 disagreements
- `PHIVOLCS-Profile_June2022_001_png.rf.1ec027e04773cf79d9d9ddf56283f8a1.jpg` ??? 11 disagreements
- `IMG_0104_JPG.rf.9341e08a2ec17520bf4f9a484d0d3e38.jpg` ??? 11 disagreements
- `IMG_0176_JPG.rf.11e141536693a5a081e9259f4039ebaf.jpg` ??? 11 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(885), 'MISSING LABEL?': np.int64(55)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 68 | 0.6589 | 0.4642 | 0.6865 |
| photo | 43 | 0.7022 | 0.4517 | 0.7036 |

Gap (scan minus photo): **-0.0434** mAP50.

Gap is within 0.10, so the model holds up about equally on photographs and scans. That is what production-grade looks like for this pipeline.