# Browser processing and device storage

ACRA will expose a public /device workspace using the existing visual system. A signed-in user prepares the offline engine once. Processing then runs in a dedicated browser worker with ONNX Runtime Web and the deployed Python correction modules through Pyodide. NumPy, SciPy and Pillow are packaged locally. Python thread-pool calls execute sequentially within that worker.

Keep the original v124 FP32 ONNX, 1280 input, confidence 0.45 and processing parameters. Prefer WebGPU when session creation succeeds and fall back to WebAssembly CPU. Verify detections and complete correction outputs against the deployed Python build on real images before release.

The model is transferred through an authenticated backend endpoint and cached under an internal key. A SHA256 check identifies the expected bytes. Device processing necessarily exposes the downloaded weights to that device's owner.

Save original and corrected PNG blobs, detections, metrics and settings in IndexedDB using one transaction per result. Use a 24-hour expiry checked on workspace entry and before reads. Offer individual deletion, clear-all and engine removal. The browser profile is the storage boundary. Label shared-device access clearly. Cloud synchronization is outside this change.

Acceptance requires preparation with progress and cancellation, processing with network disabled after a reload, local result persistence, deletion and expiry, failed preparation recovery, and desktop/mobile-width layout checks. Keep the remote processing routes available through the existing application.

Verification on 4 November 2026 used desktop Chrome with its connection disabled after preparation and reload. A real JPEG, a 2000 by 2587 PNG and a blank PNG completed in 12 to 21 seconds on the laptop CPU. Identical decoded pixels produced identical box coordinates and rounded confidence values in the browser and native runtime. The small corrected output matched every pixel. The large corrected output differed by at most one channel level, with mean absolute difference below 0.000001. JPEG decoding differed between the Pillow builds and changed detections near the confidence cutoff. A 375-pixel viewport checks layout on the laptop; actual phone hardware performance remains unmeasured.

Browser checks also rejected a corrupted engine download, recovered on retry, rejected an invalid image and processed a subsequent valid image, removed individual results, expired results after reload, and left cancelled preparation unready. Backend tests include authentication and private file-response behavior. The existing 60 frontend tests and 66 backend tests pass.
