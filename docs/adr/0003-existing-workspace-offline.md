# Offline processing in the existing workspace

Supersedes the separate /device workspace in 0002-browser-processing.md. Account Settings owns preparation, engine removal and the choice of server or device processing. The existing Single analyze, Bulk, Results and Storage screens use that choice.

The alternative was retaining a second processing screen with its own controls and history. John requested one interface for both processing locations, so the shared API adapter routes device work to the existing worker and translates browser records into the normal job format. A device-prefixed job ID preserves each result's storage identity.

Device mode persists in this browser profile and allows the local workspace to reopen without a refreshed cloud session. Server operations retain their existing authentication checks. Storage lists the selected location, and a persistent notice identifies device mode. Switching locations clears selected inputs after confirmation. Both providers cancel running work when unmounted.

The engine download remains authenticated and integrity checked. Browser results expire after 24 hours with cleanup on storage access. Shared-profile access and browser storage eviction remain visible in Account Settings. Verify offline reload, single and batch processing, cancellation, result reopening, deletion and server routing before release.

Local verification on 4 November 2026 passed 68 frontend tests, full lint and the production build. Desktop Chrome switched both modes, reloaded offline without a cloud session, processed one single image and a two-image batch, reopened a saved result, deleted all three records and removed the engine. The processing endpoint received zero image requests during device processing. A 375 by 850 viewport kept navigation inside the screen with no horizontal overflow. Preparation used a signed-in test fixture and the real integrity-checked v124 model. Physical phone performance and an actual account's initial download remain unmeasured.
