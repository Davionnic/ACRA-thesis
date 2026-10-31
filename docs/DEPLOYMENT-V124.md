# Selected v124 detector deployment

John authorized deploying the selected v124 detector on 1 November 2026. The frontend continues to call the existing Hugging Face backend.

The source is cspowerpuffgirls/acra-train-v124 version 1. The checkpoint SHA256 is `27f59475d8f901e625c94959c5f8e8213c0c15064d56a71fdb09a0f4f504adc2`.

The deployment export is FP32 ONNX, opset 17, fixed input `[1,3,1280,1280]` and output `[1,9,33600]`. Class order is exclude-person, roi-color, roi-object, roi-symbol and roi-text. Non-maximum suppression remains in the existing application pipeline.

The artifact is `Zeref8425/acra-models/acra_v124_1280.onnx` at revision `1fe77c2a04023b2ebcbb46d8d53bf7ec9b279005`. Its SHA256 is `c490ef3fa87ce41d77aa36e17ae2ad7e0a4e47f3c5420cb4add22f42a4b1ae59`, and its size is 104,103,596 bytes. The Docker build checks the digest before starting the application.

Export used Ultralytics 8.4.142, Torch 2.14.0 CPU, ONNX 1.22.0 and ONNX Runtime 1.29.0. On three supplied images, PyTorch and exported ONNX produced identical class sequences and pixel-rounded boxes at confidence 0.25 and IoU 0.45. The maximum confidence difference was below 0.000004. This checks export consistency, not new model accuracy.

The existing backend test suite passed 63 tests. A real local `/process` request with the export completed with HTTP 200 and 19 detections, including one exclude-person region. The measured local request took 6.30 seconds; this is not a production speed estimate.

The Space deployment changes only its Dockerfile model download block and model path. It preserves the existing re-encoding implementation, authentication and CORS settings. The GitHub checkpoint release remains at `model-v124`.

To roll back the Space, revert its deployment commit, restoring the previous Dockerfile block for `acra_codebest_640_fixednames.onnx`. The previous Space revision is `78661bebce3894a2695b1788ce3ffb690da0a386`; do not replace unrelated application files with an older snapshot.
