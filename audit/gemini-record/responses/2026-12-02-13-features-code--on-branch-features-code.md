<!-- request 2026-12-02-13-features-code.md sha256 043b96a7fc2c664fe6f34ed69380e2ebd2e814b6920e7c18e29476193171fbe9 · asked 2026-12-02T08:58:06.059Z -->
<!-- model gemini-3.6-flash -->

VERDICT: PASS

BLOCKING FINDINGS: none

NON-BLOCKING NOTES:
1. In `fxCompactForAi` (`index.html`), open trades (`optExit == null`) are filtered out before sending to the AI ask endpoint. If the user asks specifically about an active open trade, the AI will only see closed trades. The AI prompt correctly instructs Gemini to state when data is missing, so this will produce a clear message rather than a wrong answer.
2. The `askJobs` tracking map in `aiRoutes.js` is stored in memory with a 30-minute cleanup timer. If the Node service process restarts while an AI question is generating, the poll endpoint returns a 404, which the client handles cleanly by asking the user to submit the question again.
