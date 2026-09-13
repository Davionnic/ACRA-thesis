# Local bench — every model, one test split

50 images, 985 boxes, from acra-drei-v3 `test/`.
Scored on this laptop, CPU, 2 threads.

| model | imgsz | mAP50 | mAP50-95 | P | R | F1 | detect 2-thread |
|---|---|---|---|---|---|---|---|
| v27-medium | 1536 | 0.8558 | None | None | None | None | — |
| v17-shipped | 1536 | 0.8205 | None | None | None | None | — |
| v34-stage2 | 1536 | 0.803 | None | None | None | None | — |
| v33-stage2 | 1536 | 0.7972 | 0.5137 | None | None | None | — |
| v35-stage2 | 1536 | 0.7877 | None | None | None | None | — |
| v38-stage2 | 1536 | 0.7843 | 0.6434 | 0.8038 | 0.74 | 0.7706 | — |
| v36-stage2 | 1536 | 0.7836 | None | None | None | None | — |
| v38-stage1 | 1536 | 0.7715 | 0.6006 | 0.6998 | 0.7755 | 0.7357 | — |
| v33-stage1 | 1536 | 0.7694 | 0.4781 | None | None | None | — |
| v37-stage1 | 1536 | 0.7559 | 0.4555 | 0.7162 | 0.7361 | 0.726 | — |
| v31-stage2 | 1536 | 0.6896 | 0.4647 | None | None | None | — |
| v31-stage1 | 1536 | 0.6605 | 0.4333 | None | None | None | — |
| v24-stage1 | 1536 | 0.6437 | None | None | None | None | — |
| code-best-onnx | 640 | 0.2119 | 0.1191 | 0.442 | 0.3451 | 0.3876 | — |
| code-best | 640 | 0.1263 | 0.072 | 0.1478 | 0.1756 | 0.1605 | — |
