# ACRA dataset audit — v8 'Final dataset v1'

Counts are over the exported 3,900 images, so each source image is counted
about 3x (its augmented copies). Source names are what you search in Roboflow.

## Clean — nothing to do here

- no image appears in two splits, and no source image is augmented across splits (no leakage)
- every image has a label file and every label an image (no orphans)
- no coordinate outside [0,1], no zero-area box, no bad class index
- 3,600 / 150 / 150 split confirmed

## Problems, worst first

### Same rectangle, two classes — verified correct, no action

**7256 occurrences across 728 source images.**

**NOT A DEFECT — this is the annotation design, and it was verified.**

roi-color marks red/green regions, and text or symbols can themselves be red or
green, so those get both boxes. Tested on 300 images with the pipeline's own
`_detect_color_rois`: boxes WITH a roi-color twin have a median red/green pixel
share of 0.356 (symbols) and 0.124 (text); boxes WITHOUT one sit at 0.030 and
0.000. The rule tracks real colour content. Nothing to fix here.

Which pairs:

- `roi-color` + `roi-text` — 4265
- `roi-color` + `roi-symbol` — 2505
- `roi-color` + `roi-object` — 375
- `roi-object` + `roi-symbol` — 98
- `roi-symbol` + `roi-text` — 4
- `exclude-person` + `roi-text` — 3
- `exclude-person` + `roi-color` — 3
- `roi-object` + `roi-text` — 3

| # | source image | count | split |
|---|---|---|---|
| 1 | `IMG_0104` | 126 | train |
| 2 | `IMG_0107` | 122 | train |
| 3 | `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001` | 112 | train |
| 4 | `DRR-Info-pocket-18Feb2019final` | 111 | train |
| 5 | `IMG_0087` | 105 | train |
| 6 | `IMG_0106` | 105 | train |
| 7 | `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000` | 99 | train |
| 8 | `IMG_0109` | 93 | train |
| 9 | `IMG_0112` | 93 | train |
| 10 | `IMG_0097` | 89 | train |
| 11 | `IMG_7612` | 81 | train |
| 12 | `IMG_0147` | 70 | train |
| 13 | `Raw_image_20260326_002548_020_3ec4` | 60 | train |
| 14 | `Flyer-How-Safe-Is-Your-House-2014_002` | 59 | train |
| 15 | `IMG_0140` | 56 | train |
| 16 | `Poster_Tsunami_Cebuano_2007` | 54 | train |
| 17 | `El-Nin-o_FINAL-pdf_page_1` | 52 | train |
| 18 | `Flyer-How-Safe-Is-Your-House-2014_003` | 51 | train |
| 19 | `Community-Eartquake-Guide_000` | 50 | train |
| 20 | `IMG_0169` | 50 | train |
| 21 | `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_001` | 45 | train |
| 22 | `IMG_0091` | 45 | train |
| 23 | `Poster_Tsunami_Bicolano_2007` | 42 | train |
| 24 | `IMG_0142` | 41 | train |
| 25 | `IMG_0110` | 40 | valid |
| 26 | `IMG_8033` | 39 | train |
| 27 | `El-Nino_FINAL-pdf_page_1` | 37 | train |
| 28 | `IMG_0108` | 36 | test |
| 29 | `Broadcasters-Manual-2022_048` | 33 | train |
| 30 | `IMG_3681` | 33 | train |

Top 30 shown = 28% of this category.

### Boxes under ~8 pixels at 640

**3698 occurrences across 400 source images.**

YOLOv8's finest grid is one cell per 8px, so these sit at or below a single cell.
Near-undetectable by construction. Either they are real and need a bigger export,
or they are stray clicks and should go.

| # | source image | count | split |
|---|---|---|---|
| 1 | `Handkerchief-Volcano-Disaster-Risk-Reduction-Information-Pocket_10Fb2025_FINAL_000` | 248 | train |
| 2 | `Poster_Tsunami_Cebuano_2007` | 162 | train |
| 3 | `Poster_Tsunami_Bicolano_2007` | 160 | train |
| 4 | `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001` | 114 | train |
| 5 | `Manual-the-broadcasters-infochart-2014_025` | 93 | train |
| 6 | `El-Nin-o_FINAL-pdf_page_1` | 82 | train |
| 7 | `DRR-Info-pocket-18Feb2019final` | 69 | train |
| 8 | `Vol-31-No5-Sep-Oct-2020_001` | 61 | train |
| 9 | `Broadcasters-Manual-2022_048` | 59 | train |
| 10 | `IMG_7612` | 58 | train |
| 11 | `IMG_0112` | 53 | train |
| 12 | `Copy-of-att-ffXf_EUglidd6HRCMjNS1otSGG-AW0jVQERkjr1udW8` | 49 | train |
| 13 | `Flyer-Developing-A-Tsunami-Prepared-Community_001` | 49 | train |
| 14 | `Taal-volcano-recolored-rev-with-no-28Oct19-FINAL_000` | 42 | train |
| 15 | `IMG_7085` | 40 | train |
| 16 | `Flyer-May-Naramdamang-Lindol-Gabay-sa-Pag-uulat-ng-lindol-March2023_000` | 39 | train |
| 17 | `IMG_0087` | 39 | train |
| 18 | `IMG_0106` | 38 | train |
| 19 | `IMG_3743` | 38 | train |
| 20 | `IMG_0091` | 37 | train |
| 21 | `IMG_0107` | 37 | train |
| 22 | `IMG_7611` | 35 | valid |
| 23 | `Leyte-Earthquake_001` | 33 | train |
| 24 | `Community-Eartquake-Guide_001` | 31 | train |
| 25 | `Flyer-2019-Itbayat-Batanes-Earthquakes_000` | 31 | train |
| 26 | `Poster-Earthquake-Are-You-Prepared-rev2013-2009` | 30 | train |
| 27 | `Flyer-How-Safe-Is-Your-House-2014_003` | 28 | train |
| 28 | `IMG_0109` | 28 | train |
| 29 | `IMG_0140` | 27 | train |
| 30 | `IMG_0110` | 26 | valid |

Top 30 shown = 50% of this category.

### Extreme aspect ratio (>40:1)

**142 occurrences across 68 source images.**

Usually a drag that slipped along one axis.

| # | source image | count | split |
|---|---|---|---|
| 1 | `Pocketsize-PEIS-Filipino-2015_001` | 22 | train |
| 2 | `Pocketsize-PEIS-Filipino-2015_000` | 12 | valid |
| 3 | `Screenshot-2026-04-27-012437` | 8 | train |
| 4 | `Screenshot-2026-04-27-012428` | 6 | train |
| 5 | `Screenshot-2026-04-27-012417` | 5 | train |
| 6 | `Flashcard-11-Mga-Dapat-Gawin-para-Maging-Ligtas-sa-Lindol_007` | 4 | train |
| 7 | `Pocketsize-Tsunami_000` | 4 | test |
| 8 | `Flyer-PHIVOLCS-MIAVITA-Project-Collaboration-2009-2012_001` | 3 | train |
| 9 | `IMG_0107` | 3 | train |
| 10 | `IMG_0109` | 3 | train |
| 11 | `Broadcasters-Manual-2022_060` | 2 | train |
| 12 | `Flashcard-11-Mga-Dapat-Gawin-para-Maging-Ligtas-sa-Lindol_004` | 2 | train |
| 13 | `Flashcard-11-Mga-Dapat-Gawin-para-Maging-Ligtas-sa-Lindol_008` | 2 | train |
| 14 | `IMG_0106` | 2 | train |
| 15 | `IMG_0112` | 2 | train |
| 16 | `IMG_0158` | 2 | train |
| 17 | `Manual-the-broadcasters-infochart-2014_027` | 2 | train |
| 18 | `Manual-the-broadcasters-infochart-2014_028` | 2 | train |
| 19 | `Manual-the-broadcasters-infochart-2014_030` | 2 | train |
| 20 | `Vol-32-No1-Jan-Feb-2021_000` | 2 | train |
| 21 | `IMG_0110` | 2 | valid |
| 22 | `Flyer-Lindol-At-Mga-Panganib-Nito-7Aug2023_000` | 2 | test |
| 23 | `IMG_0108` | 2 | test |
| 24 | `Poster-Tsunami-Natural-Signs-Feb2016` | 2 | test |
| 25 | `Broadcasters-Manual-2022_017` | 1 | train |
| 26 | `Broadcasters-Manual-2022_043` | 1 | train |
| 27 | `Broadcasters-Manual-2022_045` | 1 | train |
| 28 | `Broadcasters-Manual-2022_056` | 1 | train |
| 29 | `Comics-Haydee-Kaiyama-Renewed-Hope-July2015_000` | 1 | train |
| 30 | `Comics-Haydee-Kaiyama-Renewed-Hope-July2015_001` | 1 | train |

Top 30 shown = 73% of this category.

### Identical box drawn twice

**152 occurrences across 42 source images.**

Double-click. Ultralytics removes these itself, so harmless — but it marks images where the annotator was clicking fast.

| # | source image | count | split |
|---|---|---|---|
| 1 | `IMG_0147` | 21 | train |
| 2 | `Poster_Tsunami_Bicolano_2007` | 12 | train |
| 3 | `DRR-Info-pocket-18Feb2019final` | 6 | train |
| 4 | `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_001` | 6 | train |
| 5 | `Flyer-How-Safe-Is-Your-House-2014_003` | 6 | train |
| 6 | `Flyer-Linog-Bicolano-Albay-final_000` | 6 | train |
| 7 | `Raw_image_20260318_160247_644_f821` | 6 | train |
| 8 | `Baha_final-pdf_page_1` | 3 | train |
| 9 | `Comics-LornaKikuta-AngHulingSayonara-2013_012` | 3 | train |
| 10 | `Community-Eartquake-Guide_000` | 3 | train |
| 11 | `Flyer-2011-Ground-Deformation-Studies-Using-Global-Positioning-System_000` | 3 | train |
| 12 | `Flyer-Bahay-Bahay-Ginawa-Bang-Matibay-Dec2022_000` | 3 | train |
| 13 | `Flyer-READY-PROJECT-Iba-ang-READY-sa-LINDOL-2007_000` | 3 | train |
| 14 | `IMG_0087` | 3 | train |
| 15 | `IMG_0091` | 3 | train |
| 16 | `IMG_0104` | 3 | train |
| 17 | `IMG_0114` | 3 | train |
| 18 | `IMG_0148` | 3 | train |
| 19 | `IMG_0165` | 3 | train |
| 20 | `IMG_3588` | 3 | train |
| 21 | `IMG_3858` | 3 | train |
| 22 | `IMG_7579` | 3 | train |
| 23 | `IMG_7602` | 3 | train |
| 24 | `IMG_7612` | 3 | train |
| 25 | `IMG_7617` | 3 | train |
| 26 | `IMG_7623` | 3 | train |
| 27 | `IMG_8033` | 3 | train |
| 28 | `La-Nina_FINAL-pdf_page_1` | 3 | train |
| 29 | `Raw_image_20260325_234359_093_3ec4` | 3 | train |
| 30 | `Raw_image_20260326_000919_175_3ec4` | 3 | train |

Top 30 shown = 87% of this category.

### Same class, near-identical box

**18 occurrences across 9 source images.**

Same as above but slightly offset, so it is NOT auto-removed.

| # | source image | count | split |
|---|---|---|---|
| 1 | `IMG_0152` | 3 | train |
| 2 | `IMG_3680` | 3 | train |
| 3 | `IMG_3763` | 3 | train |
| 4 | `Raw_image_20260318_153553_322_a58d` | 3 | train |
| 5 | `Heavy-Rainfall-Brochure-pdf_page_2` | 2 | train |
| 6 | `Manual-the-broadcasters-infochart-2014_004` | 1 | train |
| 7 | `Manual-the-broadcasters-infochart-2014_026` | 1 | train |
| 8 | `Broadcasters-Manual-2022_050` | 1 | valid |
| 9 | `Pocketsize-Tsunami_000` | 1 | test |

Top 30 shown = 100% of this category.

### Box covering >90% of the frame

**177 occurrences across 71 source images.**

Mostly legitimate roi-object around a poster that fills the shot. Check, do not assume.

| # | source image | count | split |
|---|---|---|---|
| 1 | `Manual-the-broadcasters-infochart-2014_026` | 5 | train |
| 2 | `Climate-Change-pdf_page_1` | 3 | train |
| 3 | `Climate-Change-pdf_page_2` | 3 | train |
| 4 | `Climate-Change-Ph-pdf_page_2` | 3 | train |
| 5 | `Comics-LornaKikuta-AngHulingSayonara-2013_002` | 3 | train |
| 6 | `Comics-LornaKikuta-AngHulingSayonara-2013_006` | 3 | train |
| 7 | `Comics-LornaKikuta-My-Last-Sayonara-July2015_012` | 3 | train |
| 8 | `Community-Eartquake-Guide_001` | 3 | train |
| 9 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_000` | 3 | train |
| 10 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_002` | 3 | train |
| 11 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_004` | 3 | train |
| 12 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_006` | 3 | train |
| 13 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_008` | 3 | train |
| 14 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_010` | 3 | train |
| 15 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_012` | 3 | train |
| 16 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_018` | 3 | train |
| 17 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_020` | 3 | train |
| 18 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_022` | 3 | train |
| 19 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_026` | 3 | train |
| 20 | `Flashcard-Aahh-Ngayon-Alam-Ko-Na_028` | 3 | train |
| 21 | `Flyer-READY-PROJECT-Iba-ang-READY-sa-LINDOL-2007_000` | 3 | train |
| 22 | `Flyer-READY-PROJECT-Iba-ang-READY-sa-LINDOL-2007_001` | 3 | train |
| 23 | `IMG_0161` | 3 | train |
| 24 | `IMG_0163` | 3 | train |
| 25 | `IMG_0166` | 3 | train |
| 26 | `IMG_7610` | 3 | train |
| 27 | `IMG_7636` | 3 | train |
| 28 | `Manual-the-broadcasters-infochart-2014_005` | 3 | train |
| 29 | `Manual-the-broadcasters-infochart-2014_006` | 3 | train |
| 30 | `Manual-the-broadcasters-infochart-2014_009` | 3 | train |

Top 30 shown = 52% of this category.

### Polygon tool used instead of box tool

**5 occurrences across 2 source images.**

Ultralytics refuses the whole image for these. Only 5, but each costs you 3 augmented copies.

| # | source image | count | split |
|---|---|---|---|
| 1 | `IMG_3566` | 3 | train |
| 2 | `Raw_image_20260326_022713_521_001b` | 2 | train |

Top 30 shown = 100% of this category.
