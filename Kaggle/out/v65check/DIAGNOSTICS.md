# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 1.6

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6387 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5095 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6490 | 0.6 | 0.7 | pass |
| recall | 0.6894 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6686 | 0.57 | 0.67 | pass |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.371 | 0.575 | 0.404 | 0.199 |
| roi-color | 478 | 0.667 | 0.656 | 0.622 | 0.516 |
| roi-object | 168 | 0.658 | 0.798 | 0.706 | 0.587 |
| roi-symbol | 543 | 0.819 | 0.791 | 0.838 | 0.737 |
| roi-text | 384 | 0.730 | 0.628 | 0.624 | 0.508 |

**Weakest classes:** exclude-person (mAP50 0.404), roi-color (mAP50 0.622)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

> exclude-person recall is 0.575, under the 0.60 floor. Raise OVERSAMPLE in Cell 4 next run, and drop its inference confidence threshold to 0.30.

## Training curve

- **stage1**: 35 epochs run. best mAP50 0.7436 at epoch 35; final 0.7436. first epoch 0.5026.
  - final box loss train 0.537 / val 0.702 (gap +0.164)
- **stage2**: 95 epochs run. best mAP50 0.7634 at epoch 58; final 0.7565. first epoch 0.6666.
  - final box loss train 0.406 / val 0.640 (gap +0.234)

## Label errors to review

Checked 447 training images, found 188 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 25 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 14 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 9 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 7 disagreements
- `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` ??? 7 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 6 disagreements
- `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` ??? 5 disagreements
- `IMG_0161_JPG.rf.d7ac4426dbe3a7770c54741001a42973.jpg` ??? 5 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 5 disagreements
- `El-Nino_FINAL-pdf_page_2_png.rf.efb9fb027312186c1ccf94094e58e66f.jpg` ??? 4 disagreements
- `Copy-of-Vol-28-No4-Jul-Aug-2017_002_png.rf.7b317d2822b6e43c945ac2b8307c4a38.jpg` ??? 4 disagreements
- `Raw_image_20260318_160406_233_f821_jpg.rf.fe61d29e61db54ef073e85321893fa66.jpg` ??? 3 disagreements
- `Pocketsize-Earthquake-Preparednes-Guide-2009_001_png.rf.0e634dc95909c5bb2fcdd0de305f5d73.jpg` ??? 3 disagreements
- `Raw_image_20260320_172627_131_7d71_jpg.rf.623d74c084e1582c6acf75f437c56734.jpg` ??? 3 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(131), 'MISSING LABEL?': np.int64(57)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.7070 | 0.5504 | 0.7282 |
| photo | 48 | 0.5608 | 0.4658 | 0.5924 |

Gap (scan minus photo): **+0.1462** mAP50.

Gap is wider than 0.10. This model is materially worse on photographs than on scans -- good on paper, shaky in the hands of a user with a phone. More photos in training, or stronger geometry augmentation, before shipping it.