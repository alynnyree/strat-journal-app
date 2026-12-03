<!-- request 2026-12-03-34-shared-journal-code.md sha256 cf6b559f08a2b3979ef0f33d35433741f5e3425aa190583f9ab25f495876ad45 · asked 2026-12-03T17:11:41.293Z -->
<!-- model gemini-3.6-flash -->

VERDICT: BLOCK

BLOCKING FINDINGS:

1. Hand-edited fields from another device are dropped and lost whenever the same trade was imported independently on two devices (assigning different local trade IDs).
   - **Sequence:**
     1. The owner imports a Schwab trade on Device A (given local ID `trade_A`, fills `F1+F2`).
     2. He imports the same Schwab trade on Device B (given local ID `trade_B`, fills `F1+F2`).
     3. Both devices turn on sync. Device A pushes its trade entry with `tradeId: "trade_A"` and `fields: { id: "trade_A", fills: ["F1", "F2"], ... }`.
     4. Device B pulls this entry. In `applySyncEntries`, `byId.get("trade_A")` returns `null`, but `fillPair` matches Device B's local `trade_B`. Because `k === 'id'` is skipped, `trade_B` retains its ID as `"trade_B"`. No ID alias mapping is recorded for `"trade_A"`.
     5. The owner edits a note on Device A for this trade. Device A sends a partial `put` entry with `tradeId: "trade_A"` and `fields: { userNote: "My note" }` (which contains no `fills` array).
     6. Device B pulls the partial entry. In `applySyncEntries`: `byId.get("trade_A")` returns `null` (since Device B only knows `"trade_B"`), `fillPair` returns `null` (no `fills` in `fields`), and `fields.id` is `null`. The entry is flagged as an orphan and skipped (`continue`).
   - **Wrong result:** The hand-edited note entered on Device A is dropped on Device B without any record, violating Priority 1 and 2 (never lose hand-entered data).

NON-BLOCKING NOTES:

1. When matching a trade via `fillPair` in `applySyncEntries`, updating `byId` with the incoming `tradeId` (or unifying local trade IDs upon initial sync match) will ensure subsequent partial updates referencing `tradeId` match correctly.
