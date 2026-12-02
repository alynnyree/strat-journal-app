<!-- request 2026-12-02-17-missing-trades-auto-add.md sha256 8262851dd5f95156836df317118cf86d6ff9baedb5dd93c5591a7a65b81eba40 · asked 2026-12-02T13:02:33.223Z -->
<!-- model gemini-3-flash-preview -->

VERDICT: BLOCK

BLOCKING FINDINGS:
1. The call to `commitTradeChanges([], adding)` is not preceded by `await`. Since this function interacts with a Node service, it is asynchronous and returns a Promise. Consequently, `r.ok` will be `undefined` (falsy) immediately. This causes two concrete failures:
   - **Rule 4 Violation:** The user will always see the error message "not added automatically: the save was refused" even if the trades are successfully being saved in the background.
   - **Rule 1/5 Violation:** Because `r.ok` is falsy, the `localStorage` flag (`MIDNIGHT_AUTO_KEY`) is never set. The app will attempt to re-add these trades every time it starts up, leading to an infinite loop of error messages and redundant network requests. If the backend is not perfectly idempotent, this could result in duplicate trades.
2. The completion flag is set prematurely. The code sets the `MIDNIGHT_AUTO_KEY` flag if `r.ok` is true, regardless of whether all authorized trades were found.
   - **Sequence:** If the Schwab ledger only returns one of the two authorized trades (e.g., due to timing or pagination), `adding.length` will be 1. The code will add that one trade and set the "done" flag.
   - **Wrong Result:** On the next startup, the app sees the flag and exits early. The second authorized trade will never be automatically added. This violates Rule 1 (never lose trades/authorized actions). The flag should only be set if `adding.length + already === AUTHORIZED_MIDNIGHT_PAIRS.size`.
3. **Rule 4 Violation:** The `try...catch` block around the fingerprinting loop returns the error object instead of reporting it.
   - **Sequence:** If `sha256Hex` is not defined (it is not a standard browser API and is not in the diff) or if it fails, the `catch` block triggers and returns `{ ok: false, ... }`.
   - **Wrong Result:** The function exits silently. The caller (`maybeRunSchwabCheck().then(...)`) does not check the return value, so no message is ever shown to the user via `noteProblem`. The user will not know why the auto-add failed.

NON-BLOCKING NOTES:
1. The logic `if(already === AUTHORIZED_MIDNIGHT_PAIRS.size)` inside the `!adding.length` block will fail to set the completion flag if one of the authorized trades is missing from the Schwab ledger entirely (neither in the journal nor in the current ledger fetch). The app will continue to run the check on every startup.
2. The `sha256Hex` function is used with `await` but its definition is not provided in the diff; if it is not defined elsewhere in the 8000+ lines of `index.html`, the feature will fail as described in Finding 3.
