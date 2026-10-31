# Defense connection reliability

Keep v124 and the correction pipeline unchanged. The deployed website needs a connection to its backend and account service. Cache only public application code for repeat loads, show connection failures honestly and give slow original-file uploads more time with actual byte progress. Do not replay a processing POST automatically because the first request might already have created a result.

Provide a separate local laptop backup that binds only to 127.0.0.1, uses the exact deployed model and backend source, keeps a dedicated SQLite data directory and does not connect to cloud accounts. Label its local-only session explicitly. This is an outage fallback, not an offline claim about cloud authentication or a new browser inference engine.

Verification: existing frontend and backend suites; service-worker caching boundaries and fallback; slow upload and cancellation; local backup real image and downloadable outputs with external network denied. Browser interaction remains blocked by Work settings until enabled. No original data or checkpoint is edited. Roll back the frontend commit if deployment fails.

## Prepared laptop backup

The prepared copy is at `output/offline-defense-ready/Start ACRA Offline.cmd` in John's workspace. Double-click it, keep its server window open and use `http://127.0.0.1:8012/dashboard`. It needs the existing `code/.venv` on this laptop. Nothing is installed or downloaded at launch. It does not work by merely opening the public website in airplane mode.

Preparation uses `scripts/prepare-offline-defense.py` with explicit model, backend-source, backend-revision, Python and output paths. Only Python source, public frontend files and the verified ONNX are copied. No `.env`, cloud token, password or existing cloud record is included. The backend source is the deployed Space revision because its correction modules differ from GitHub main. Model SHA256 is `c490ef3fa87ce41d77aa36e17ae2ad7e0a4e47f3c5420cb4add22f42a4b1ae59`.

The local server rejects cross-origin writes and unexpected Host headers. Its local session is a demonstration workspace, not cloud authentication. It keeps records in its own `data` folder. A real-image HTTP request with all external sockets denied returned 200 and the same 19 boxes as the original export smoke test; both output images were readable. Wrong Host and external-Origin writes returned 403. This checks one image and does not replace a full defense rehearsal.

## Connection behavior

The website uses a 20-minute client timeout for image-processing requests and leaves upload bytes unchanged. The backend, hosting proxy or network can still impose a shorter limit. Single-image upload progress reports bytes sent; completion waits for the actual server response. Cancellation does not prove server work stopped, so errors direct the user to check Storage before resubmitting. Bulk processing pauses with the current image pending after a connection error. Reconnect and resume manually.

The service worker installs public code, CSS, fonts and icons after the first successful online visit. Cached code reduces repeat downloads; network-failed or five-second-stalled navigation can reopen the shell. No API response, account token or generated image is added to this cache. Cloud sign-in and correction still require internet. Selected files are retained in the open tab, not saved across reloads. New code waits for existing tabs to close before activation.
