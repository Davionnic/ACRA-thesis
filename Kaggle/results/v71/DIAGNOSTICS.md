# ACRA training diagnostics

winner: stage2   dataset: acra-mary-andrei-raw   imgsz: 1536
minutes/epoch: 4.6

## Test split vs thresholds

| metric | value | floor | target | verdict |
|---|---|---|---|---|
| mAP50 | 0.6506 | 0.5 | 0.7 | pass |
| mAP50-95 | 0.5197 | 0.3 | 0.45 | MET TARGET |
| precision | 0.6503 | 0.6 | 0.7 | pass |
| recall | 0.7134 | 0.55 | 0.65 | MET TARGET |
| f1 | 0.6804 | 0.57 | 0.67 | MET TARGET |

Sample size: 112 test images. Small -- expect a few points of run-to-run wobble, and say so when you report these.

## Per class (test split)

| class | boxes | P | R | mAP50 | mAP50-95 |
|---|---|---|---|---|---|
| exclude-person | 40 | 0.451 | 0.600 | 0.447 | 0.234 |
| roi-color | 478 | 0.644 | 0.649 | 0.627 | 0.516 |
| roi-object | 168 | 0.642 | 0.792 | 0.657 | 0.553 |
| roi-symbol | 543 | 0.836 | 0.816 | 0.830 | 0.725 |
| roi-text | 384 | 0.679 | 0.710 | 0.692 | 0.570 |

**Weakest classes:** exclude-person (mAP50 0.447), roi-color (mAP50 0.627)

Low recall on a class means missed regions -- collect or oversample more of it.
Low precision means it fires on things it shouldn't -- the labels for that class
are probably inconsistent about what counts.

## Training curve

- **stage1**: 27 epochs run. best mAP50 0.7520 at epoch 21; final 0.7491. first epoch 0.5500.
  - final box loss train 0.583 / val 0.703 (gap +0.120)
- **stage2**: 63 epochs run. best mAP50 0.7611 at epoch 43; final 0.7557. first epoch 0.6572.
  - final box loss train 0.438 / val 0.647 (gap +0.210)

## Label errors to review

Checked 447 training images, found 206 disagreements. Full list in `label_suspects.csv`.

Worst images (open these in Roboflow first):

- `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` ??? 24 disagreements
- `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` ??? 10 disagreements
- `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` ??? 8 disagreements
- `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` ??? 8 disagreements
- `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` ??? 6 disagreements
- `Raw_image_20260320_172627_131_7d71_jpg.rf.623d74c084e1582c6acf75f437c56734.jpg` ??? 6 disagreements
- `Raw_image_20260318_155801_653_f821_jpg.rf.81bf6d5b48b2b4ee53d37aece3ed1df2.jpg` ??? 6 disagreements
- `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` ??? 6 disagreements
- `Raw_image_20260318_160744_938_f821_jpg.rf.1a72858362b1ed18b7b20df7687f861c.jpg` ??? 5 disagreements
- `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` ??? 4 disagreements
- `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` ??? 4 disagreements
- `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` ??? 4 disagreements
- `Communications-and-Equipment_000_png.rf.69f0db24e4554e0c6b511bd571bfdfe5.jpg` ??? 4 disagreements
- `Flyer-BulusanVolcano-Plano-Sa-Paghanda-Kun-May-Ashfall_001_png.rf.435fb2777ff23f406bd725503a657ccb.jpg` ??? 3 disagreements
- `Manual-the-broadcasters-infochart-2014_030_png.rf.ab4de7c1cf75b6e21a5f363c8a67fce8.jpg` ??? 3 disagreements

By type: {'WRONG/STRAY LABEL?': np.int64(122), 'MISSING LABEL?': np.int64(84)}

## Next run

1. mAP50 under the 0.70 target. Labels are the biggest lever left ??? work the `label_suspects.csv` list before touching hyperparameters.
2. At least one class is under 0.55 ??? targeted collection for it beats any hyperparameter change.
3. IMGSZ 1536 matches the 1536px export ??? nothing wasted there.

## Photo vs scan (the production check)

| domain | images | mAP50 | mAP50-95 | recall |
|---|---|---|---|---|
| scan | 64 | 0.7362 | 0.5729 | 0.7607 |
| photo | 48 | 0.5553 | 0.4657 | 0.6208 |

Gap (scan minus photo): **+0.1809** mAP50.

Gap is wider than 0.10. This model is materially worse on photographs than on scans -- good on paper, shaky in the hands of a user with a phone. More photos in training, or stronger geometry augmentation, before shipping it.