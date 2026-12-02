<!-- request 2026-12-02-20-schwab-changed-fields-again.md sha256 f0423963761f785489db5cf16125c6f513d2fe0f87338e35efbcfbcd6a3a9239 · asked 2026-12-02T13:09:07.073Z -->
<!-- model gemini-3-flash-preview -->

VERDICT: PASS

BLOCKING FINDINGS: none

NON-BLOCKING NOTES:
1. The `changedFields` function treats arrays as objects with numeric keys (e.g., `transferItems.0.price`). This is a clear and effective way to show changes within lists without complex array-diffing logic.
2. The limit of 50 revision records and 30 fields per record is a sensible safeguard against performance issues if a broker sends an unusually large number of updates.
3. The use of `wasPresent` and `nowPresent` flags correctly distinguishes between a field being explicitly `null` and a field being missing from the JSON, satisfying the requirement to mark "absent" specifically.
4. Truncation in `shortValue` (at 120 characters) ensures that very large raw fields (like internal Schwab metadata) don't clutter the UI, while still providing enough context to identify the change.
