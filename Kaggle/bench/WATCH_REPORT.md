

# Watch started 2026-09-09 07:25

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), imgsz=1536, CPU.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[07:25:58] acra-train-v29: RUNNING
[07:25:59] acra-train-v30: RUNNING
[07:51:02] acra-train-v29: COMPLETE
[07:51:02] acra-train-v29 stopped (COMPLETE); fetching weights
[07:51:11]     fetched runs/stage1/weights/best.pt -> stage1_best.pt (52 MB)
[07:51:18]     fetched runs/stage2/weights/best.pt -> stage2_best.pt (52 MB)
[07:51:18]   scoring acra-train-v29 stage1
[07:52:21]     mAP50=0.5408  mAP50-95=0.3204
[07:52:21]   scoring acra-train-v29 stage2
[07:53:15]     mAP50=0.5688  mAP50-95=0.3662
[09:13:21] acra-train-v30: COMPLETE
[09:13:21] acra-train-v30 stopped (COMPLETE); fetching weights
[09:13:31]     fetched runs/stage1/weights/best.pt -> stage1_best.pt (52 MB)
[09:13:38]     fetched runs/stage2/weights/best.pt -> stage2_best.pt (52 MB)
[09:13:38]   scoring acra-train-v30 stage1
[09:14:38]     mAP50=0.5184  mAP50-95=0.3052
[09:14:38]   scoring acra-train-v30 stage2
[09:15:34]     mAP50=0.5458  mAP50-95=0.3543

## Scoreboard

| model | mAP50 | mAP50-95 |
|---|---|---|
| v17 (drei, unpadded) | 0.8205 | - |
| v24 (main-v11, unpadded) | 0.6437 | - |
| acra-train-v29:stage2 | 0.5688 | 0.3662 |
| acra-train-v30:stage2 | 0.5458 | 0.3543 |
| acra-train-v29:stage1 | 0.5408 | 0.3204 |
| acra-train-v30:stage1 | 0.5184 | 0.3052 |

## AP50 per class

| model | exclude-person | roi-color | roi-object | roi-symbol | roi-text |
|---|---|---|---|---|---|
| acra-train-v29:stage1 | 0.0109 | 0.6109 | 0.7265 | 0.7500 | 0.6057 |
| acra-train-v29:stage2 | 0.0218 | 0.6314 | 0.7722 | 0.7462 | 0.6726 |
| acra-train-v30:stage1 | 0.0129 | 0.6147 | 0.7001 | 0.7286 | 0.5357 |
| acra-train-v30:stage2 | 0.0213 | 0.5979 | 0.7480 | 0.7346 | 0.6270 |

Higher than v17's 0.8205 means the padded, single-style dataset won.
v29 beating v30 means dropping the 615 disputed images helped.
[09:15:34] done -- report at C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\WATCH_REPORT.md


# Watch started 2026-09-09 12:26

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[12:26:37] acra-train-v31: RUNNING


# Watch started 2026-09-09 19:24

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[19:24:18] acra-train-v31: COMPLETE
[19:24:18] acra-train-v31 stopped (COMPLETE); fetching weights
[19:24:32]     fetched runs/stage1/weights/best.pt -> stage1_best.pt (52 MB)
[19:24:39]     fetched runs/stage2/weights/best.pt -> stage2_best.pt (52 MB)
[19:24:39]   scoring acra-train-v31 stage1
[19:27:16]     mAP50=0.6605  mAP50-95=0.4333  (scored at imgsz=1536)
[19:27:16]   scoring acra-train-v31 stage2
[19:28:13]     mAP50=0.6896  mAP50-95=0.4647  (scored at imgsz=1536)

## Scoreboard

| model | mAP50 | mAP50-95 |
|---|---|---|
| v17 (drei, unpadded) | 0.8205 | - |
| v24 (main-v11, unpadded) | 0.6437 | - |
| acra-train-v31:stage2 | 0.6896 | 0.4647 |
| acra-train-v31:stage1 | 0.6605 | 0.4333 |

## AP50 per class

| model | exclude-person | roi-color | roi-object | roi-symbol | roi-text |
|---|---|---|---|---|---|
| acra-train-v31:stage1 | 0.0202 | 0.7650 | 0.9027 | 0.8311 | 0.7834 |
| acra-train-v31:stage2 | 0.0226 | 0.7696 | 0.9218 | 0.8605 | 0.8732 |

Higher than v17's 0.8205 means the padded, single-style dataset won.
v29 beating v30 means dropping the 615 disputed images helped.
[19:28:13] done -- report at C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\WATCH_REPORT.md


# Watch started 2026-09-10 00:24

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[00:24:34] acra-train-v32: RUNNING
[00:29:34] acra-train-v32: CANCELACKNOWLEDGED
[00:29:34] acra-train-v32 stopped (CANCELACKNOWLEDGED); fetching weights
[00:29:35]     no best.pt in the output listing for acra-train-v32

## Scoreboard

| model | mAP50 | mAP50-95 |
|---|---|---|
| v17 (drei, unpadded) | 0.8205 | - |
| v24 (main-v11, unpadded) | 0.6437 | - |

## AP50 per class

| model | exclude-person | roi-color | roi-object | roi-symbol | roi-text |
|---|---|---|---|---|---|

Higher than v17's 0.8205 means the padded, single-style dataset won.
v29 beating v30 means dropping the 615 disputed images helped.
[00:29:35] done -- report at C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\WATCH_REPORT.md


# Watch started 2026-09-10 00:33

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[00:33:42] acra-train-v33: RUNNING


# Watch started 2026-09-10 16:20

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[16:20:46] acra-train-v33: COMPLETE
[16:20:46] acra-train-v33 stopped (COMPLETE); fetching weights
[16:21:19]     fetched runs/stage1/weights/best.pt -> stage1_best.pt (52 MB)
[16:21:31]     fetched runs/stage2/weights/best.pt -> stage2_best.pt (52 MB)
[16:21:31]   scoring acra-train-v33 stage1
[16:23:29]     mAP50=0.7694  mAP50-95=0.4781  (scored at imgsz=1536)
[16:23:29]   scoring acra-train-v33 stage2
[16:24:31]     mAP50=0.7972  mAP50-95=0.5137  (scored at imgsz=1536)

## Scoreboard

| model | mAP50 | mAP50-95 |
|---|---|---|
| v17 (drei, unpadded) | 0.8205 | - |
| v24 (main-v11, unpadded) | 0.6437 | - |
| acra-train-v33:stage2 | 0.7972 | 0.5137 |
| acra-train-v33:stage1 | 0.7694 | 0.4781 |

## AP50 per class

| model | exclude-person | roi-color | roi-object | roi-symbol | roi-text |
|---|---|---|---|---|---|
| acra-train-v33:stage1 | 0.6310 | 0.7498 | 0.8945 | 0.8511 | 0.7205 |
| acra-train-v33:stage2 | 0.5988 | 0.7799 | 0.8942 | 0.8765 | 0.8366 |

Higher than v17's 0.8205 means the padded, single-style dataset won.
v29 beating v30 means dropping the 615 disputed images helped.
[16:24:31] done -- report at C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\WATCH_REPORT.md


# Watch started 2026-09-10 16:26

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[16:26:40] acra-train-v34: RUNNING


# Watch started 2026-09-11 14:16

Scored on C:\Users\johna\OneDrive\Documents\Portfolio\ACRA\Kaggle\bench\data.yaml (unpadded test split), CPU. Each model is scored at the size it was TRAINED at, read from its own checkpoint.
Baselines measured the same way: v17 (drei, unpadded) 0.8205, v24 (main-v11, unpadded) 0.6437

[14:16:07] acra-train-v34: COMPLETE
[14:16:07] acra-train-v34 stopped (COMPLETE); fetching weights
[14:16:17]     fetched runs/stage1/weights/best.pt -> stage1_best.pt (52 MB)
[14:16:23]     fetched runs/stage2/weights/best.pt -> stage2_best.pt (52 MB)
[14:16:23]   scoring acra-train-v34 stage1
[14:17:24]     scoring failed: RuntimeError [enforce fail at alloc_cpu.cpp:117] data. DefaultCPUAllocator: not enough memory: you tried to allocate 1888223232 bytes.
[14:17:24]   scoring acra-train-v34 stage2
