# Label review worklist (from v53's diagnostics, 18 Sep 2026)

v53 checked 447 training images against its own predictions and flagged 188
disagreements across 83 images. Two kinds:

- **WRONG/STRAY LABEL?** (139) - a box is drawn but the model is confident nothing
  is there. Either the box is wrong, or the model is blind to it.
- **MISSING LABEL?** (49) - the model is confident (median 0.77) that something is
  there and no box exists.

Per class:

| class | stray? | missing? |
|---|---|---|
| roi-color | 61 | 13 |
| roi-text | 31 | 13 |
| roi-symbol | 26 | 7 |
| exclude-person | 18 | 5 |
| roi-object | 3 | 11 |

roi-color owns 40% of the flags. That matches the annotation rule being fuzzy:
a colour block drawn over text and symbols by design means the model sees three
overlapping boxes and cannot learn one clean rule.

## Open these in Roboflow first (most flags per image)

| # | image | flags |
|---|---|---|
| 1 | `Poster_Tsunami_Cebuano_2007_jpg.rf.94f35901e2a5a0bfb600823f2a598b81.jpg` | 33 |
| 2 | `DRR-Info-pocket-18Feb2019final_jpg.rf.130075819623b5492a9e6649c3d02ca8.jpg` | 12 |
| 3 | `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000_png.rf.0608fee711fa790560d4bcfb35540ab1.jpg` | 9 |
| 4 | `Flyer-2019-Itbayat-Batanes-Earthquakes_000_png.rf.a8330591e1df52f24400c50c97384b7a.jpg` | 6 |
| 5 | `Manual-the-broadcasters-infochart-2014_025_png.rf.b67928b4d2e25f9e8a86314147b17641.jpg` | 6 |
| 6 | `Copy-of-Vol-29-No1-Jan-Feb2018rev2_003_png.rf.89635669d1b951927cc09adfee81db96.jpg` | 5 |
| 7 | `Poster-Lindol-Handa-Ka-Na-Ba-2015_jpg.rf.48186b50c5643eb29b6c00570189fb98.jpg` | 5 |
| 8 | `Raw_image_20260320_172020_506_7d71_jpg.rf.0ff89aa790451b24bced3591e4aa52ed.jpg` | 5 |
| 9 | `Flyer-PHIVOLCS-MIAVITA-Project-Good-Practices-on-Volcano-DRRM-Biaknabato_000_png.rf.2ae22afb191d2c10e0250b41c9a5dde2.jpg` | 4 |
| 10 | `Leyte-Earthquake_000_png.rf.8c2106af9925323803481e78bc7276fa.jpg` | 4 |
| 11 | `Poster-How-To-Conduct-Tsunami-Drill_jpg.rf.e401b45e9e8e3415132fba4b41c17e34.jpg` | 4 |
| 12 | `Raw_image_20260320_172627_131_7d71_jpg.rf.623d74c084e1582c6acf75f437c56734.jpg` | 4 |
| 13 | `Communications-and-Equipment_000_png.rf.69f0db24e4554e0c6b511bd571bfdfe5.jpg` | 3 |
| 14 | `IMG_3740_jpg.rf.d11d8535adbc6935d5a999870c5553f2.jpg` | 3 |
| 15 | `Poster-Tsunami-Natural-Signs-Feb2016_jpg.rf.241e08f2a43541ea01f31973f3522056.jpg` | 3 |
| 16 | `Broadcasters-Manual-2022_022_png.rf.1a484be30e7f1d7e0b95874966a50989.jpg` | 2 |
| 17 | `Comics1-ImeldaSuzuki-DaangMapanganib-30Jul2019_003_png.rf.7b73cf4c47f3e50f895e95495bde4ff6.jpg` | 2 |
| 18 | `Copy-of-Vol-28-No4-Jul-Aug-2017_002_png.rf.7b317d2822b6e43c945ac2b8307c4a38.jpg` | 2 |
| 19 | `El-Nino_FINAL-pdf_page_2_png.rf.efb9fb027312186c1ccf94094e58e66f.jpg` | 2 |
| 20 | `Flyer-BulusanVolcano-Plano-Sa-Paghanda-Kun-May-Ashfall_001_png.rf.435fb2777ff23f406bd725503a657ccb.jpg` | 2 |

Fixing the top 5 alone clears 66 of the 188 flags (35%).

Do NOT bulk-delete flagged boxes. Each one is a question, not a verdict -- the
model can be wrong, and a stray flag on a correct box means the class needs more
examples, not fewer.

Full list: `Kaggle/out/v53/label_suspects.csv` (image, issue, detail).
