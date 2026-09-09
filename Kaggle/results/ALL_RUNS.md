## Table 1 - setup

| run | name | dataset | imgsz | batch | epochs | winner | min/epoch | change |
|---|---|---|---|---|---|---|---|---|
| v1 | team-datav1 | team v8 raw | 640 | 8 | 40+78 | stage2 | 1.96 | team export as-is |
| v5 | andrei-datav1 | drei v1 | 1024 | 4 | 25+75 | stage2 | 1.16 | own annotation |
| v6 | andrei-datav2 | drei v1 | 1024 | 4 | 40+50 | stage2 | 1.19 | tuned schedule |
| v7 | team-datav2 | team clean | 640 | 8 | 40+50 | stage2 | 1.23 | 89 poisoned pages deleted |
| v8 | team-datav3 | team + COCO | 640 | 8 | 40+50 | stage1 | 1.28 | person labels rebuilt |
| v9 | team-datav4 | team + COCO | 640 | 8 | 40+50 | stage2 | 1.71 | oversample 2x |
| v10 | person-only | person only | 640 | 8 | 40+50 | stage1 | 1.27 | single-class model |
| v11 | andrei-datav3 | drei v2 | 1024 | 4 | 40+50 | stage2 | 1.17 | re-annotated |
| v12 | andrei-datav4 | drei v2 | 1024 | 4 | 57+80 | stage2 | 1.24 | longer schedule |
| v13 | andrei-datav5 | drei v2 + COCO | 1024 | 4 | 40+50 | stage2 | 1.20 | selective COCO patch |
| v14 | andrei-datav6 | drei v3 | 1536 | 2 | 40+50 | stage1 | 2.63 | 1536 export |
| v15 | andrei-datav7 | drei v2 min8px | 1024 | 4 | 40+50 | stage1 | 1.07 | sub-8px boxes dropped |
| v16 | andrei-datav8 | drei v3 | 1536 | 2 | 68+50 | stage1 | 2.50 | stage1 70 epochs |
| v17 | andrei-datav9 | drei v3 | 1536 | 4 | 67+50 | stage1 | 2.52 | batch back to 4 |
| v18 | andrei-datav10 | drei v3 @1280 | 1280 | 4 | 56+50 | stage1 | 1.68 | middle resolution |
| v19 | andrei-datav11 | drei v3 | 1536 | 4 | 25+40 | stage1 | 2.81 | gentler stage2 lr |

## Table 2 - mAP50 per class

| run | name | exclude-person | roi-color | roi-object | roi-symbol | roi-text |
|---|---|---|---|---|---|---|
| v1 | team-datav1 | 0.139 | 0.605 | 0.825 | 0.731 | 0.621 |
| v5 | andrei-datav1 | 0.528 | 0.714 | 0.906 | 0.857 | 0.869 |
| v6 | andrei-datav2 | 0.515 | 0.716 | 0.907 | 0.832 | 0.832 |
| v7 | team-datav2 | 0.236 | 0.595 | 0.811 | 0.745 | 0.660 |
| v8 | team-datav3 | 0.561 | 0.564 | 0.734 | 0.734 | 0.579 |
| v9 | team-datav4 | 0.435 | 0.571 | 0.788 | 0.736 | 0.653 |
| v10 | person-only | 0.553 | - | - | - | - |
| v11 | andrei-datav3 | 0.629 | **0.790** | **0.919** | 0.852 | 0.871 |
| v12 | andrei-datav4 | 0.623 | 0.786 | 0.888 | 0.842 | 0.877 |
| v13 | andrei-datav5 | 0.597 | 0.775 | 0.897 | **0.872** | **0.897** |
| v14 | andrei-datav6 | **0.786** | 0.759 | 0.884 | 0.835 | 0.797 |
| v15 | andrei-datav7 | 0.683 | 0.774 | 0.889 | 0.859 | 0.784 |
| v16 | andrei-datav8 | 0.765 | 0.766 | 0.873 | 0.841 | 0.841 |
| v17 | andrei-datav9 | 0.775 | 0.759 | 0.902 | 0.841 | 0.811 |
| v18 | andrei-datav10 | 0.757 | 0.719 | 0.896 | 0.860 | 0.797 |
| v19 | andrei-datav11 | 0.782 | 0.750 | 0.907 | 0.830 | 0.793 |

## Table 3 - overall test metrics

| run | name | mAP50 | mAP50-95 | Precision | Recall | F1 |
|---|---|---|---|---|---|---|
| v1 | team-datav1 | 0.584 | 0.460 | 0.647 | 0.565 | 0.603 |
| v5 | andrei-datav1 | 0.775 | 0.656 | 0.780 | 0.736 | 0.757 |
| v6 | andrei-datav2 | 0.761 | 0.632 | 0.747 | 0.750 | 0.748 |
| v7 | team-datav2 | 0.609 | 0.484 | 0.663 | 0.595 | 0.627 |
| v8 | team-datav3 | 0.635 | 0.482 | 0.685 | 0.608 | 0.644 |
| v9 | team-datav4 | 0.637 | 0.501 | 0.679 | 0.635 | 0.656 |
| v10 | person-only | 0.553 | 0.357 | 0.683 | 0.496 | 0.575 |
| v11 | andrei-datav3 | 0.812 | 0.670 | **0.824** | 0.779 | **0.801** |
| v12 | andrei-datav4 | 0.803 | **0.671** | 0.823 | 0.773 | 0.797 |
| v13 | andrei-datav5 | 0.808 | 0.663 | 0.821 | 0.742 | 0.779 |
| v14 | andrei-datav6 | 0.812 | 0.647 | 0.811 | 0.756 | 0.782 |
| v15 | andrei-datav7 | 0.798 | 0.639 | 0.793 | 0.741 | 0.766 |
| v16 | andrei-datav8 | 0.817 | 0.654 | 0.809 | 0.766 | 0.787 |
| v17 | andrei-datav9 | **0.818** | 0.656 | 0.793 | 0.793 | 0.793 |
| v18 | andrei-datav10 | 0.806 | 0.643 | 0.776 | 0.795 | 0.785 |
| v19 | andrei-datav11 | 0.812 | 0.652 | 0.775 | **0.813** | 0.794 |

## Best anywhere

| what | value | run |
|---|---|---|
| exclude-person | 0.786 | v14 (andrei-datav6) |
| roi-color | 0.790 | v11 (andrei-datav3) |
| roi-object | 0.919 | v11 (andrei-datav3) |
| roi-symbol | 0.872 | v13 (andrei-datav5) |
| roi-text | 0.897 | v13 (andrei-datav5) |
| mAP50 | 0.818 | v17 (andrei-datav9) |
| mAP50-95 | 0.671 | v12 (andrei-datav4) |
| Precision | 0.824 | v11 (andrei-datav3) |
| Recall | 0.813 | v19 (andrei-datav11) |
| F1 | 0.801 | v11 (andrei-datav3) |
