# Activate offline updates with open tabs

The previous service worker waited for tabs to close. Preparation probed the active worker once and timed out when that older worker lacked offline support. Updates now finish caching their public assets, activate immediately and claim the open tabs. Preparation waits for activation and control handoff, then reads the active worker's manifest before downloading engine files.

Keeping the previous waiting policy required reopening the site. Automatic activation meets the requested in-place setup flow. To preserve open tabs, previous public caches remain available for older hashed imports. Running browser jobs receive their preparation manifest and load runtime modules through versioned cache paths. Preparation retains older engine caches, and a warm worker is replaced when its engine version changes. These retained versions consume browser storage until removed or cleared.

Verification used two open Chrome tabs and a simulated legacy worker. Activation preserved the page documents and a selected image. Cancellation recovered on retry. A real offline job completed after a second worker update, and another image processed after an offline reload. Older cached assets remained accessible. Tests used a signed-in fixture and the real v124 model.
