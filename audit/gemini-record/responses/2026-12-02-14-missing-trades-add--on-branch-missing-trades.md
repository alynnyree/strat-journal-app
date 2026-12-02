<!-- request 2026-12-02-14-missing-trades-add.md sha256 71995590c53b8044b288e35439ef1bd4d6f114385da725f52f06ca005f74223d · asked 2026-12-02T09:03:10.401Z -->
<!-- model gemini-3-flash-preview -->

VERDICT: BLOCK

BLOCKING FINDINGS:
1. The function `missingTradesToAdd` will crash the entire Details view if the journal contains any `null` entries (a common occurrence in this app's storage when trades are deleted).
   - **Sequence:** 
     1. The user's journal in `localStorage` contains a `null` entry (e.g., `[{"id":123}, null]`).
     2. The user opens the "Details" view.
     3. `renderMissingTradesBox` calls `missingTradesToAdd`.
     4. `missingTradesToAdd` executes `loadTrades().map(t => String(t.id))`.
   - **Wrong Result:** Because `t` is `null`, accessing `t.id` throws a `TypeError`. The UI fails to render the "Missing trades" section (and potentially the rest of the Details box), and no error message is shown to the user in the UI, violating Requirements 1 and 4. The developer demonstrated awareness of this risk by using `t &&` guards in `renderMissingTradesBox` and `removeAddedMissingTrades` but omitted them here.

NON-BLOCKING NOTES:
1. `removeAddedMissingTrades` uses `localStorage.getItem` and `saveTrades` directly instead of `commitTradeChanges`. While it performs its own readability check, it bypasses the "fresh read" and potential checksum safety logic built into `commitTradeChanges`.
2. `missingTradesToAdd` does not de-duplicate the `adding` list against itself. If the Schwab check results (`midnightMissing`) were to contain the same trade twice, the app would attempt to add both, relying on `commitTradeChanges` or the deterministic ID to prevent the duplicate.
3. `midnightTradeId` assumes `buyFill` and `sellFill` are present; if both were missing, the ID would be `ledger-undefined-undefined`, which could cause a collision if multiple trades had missing fills.
