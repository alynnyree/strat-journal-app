<!-- request 2026-12-03-27-plans-ftfc-exit-and-one-journal.md sha256 6d1072d7c3253ac1de1e432ae510e070c58b1878d31db614c74671d21db2a2ca · asked 2026-12-03T08:22:15.569Z -->
<!-- model gemini-3-flash-preview -->

VERDICT: PASS

BLOCKING FINDINGS: none

NON-BLOCKING NOTES:
1. Plan A: Alpaca's free tier for historical bars has a rate limit (currently 200 requests/minute). If the "catch-up" for several hundred trades runs in a single loop, it may trigger a 429 error. The service should throttle the catch-up requests.
2. Plan B: Upstash Redis free tier has a limit of 10,000 commands per day. While 300 trades is small, a "fetch changes" loop that polls frequently from multiple devices could consume this. Long-polling or a reasonable sync interval (e.g., every 5 minutes or on app resume) is advised.
3. Plan B: The "later one wins" rule for hand-edits relies on device clocks being synchronized. If the phone clock is wrong, it could overwrite a more recent edit from the MacBook. Since the conflict is saved in "Details," this is not a blocking loss of data.
4. Plan C: This correctly addresses the "unknown shown as a no" requirement. No concerns.
