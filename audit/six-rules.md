# The six things GitHub checks on every change

The owner's audit process (approved 30 Nov 2026), layer 1: GitHub's automatic
checks run on every proposed change in both projects, and a change whose
checks fail cannot be published (`main` is locked: app ruleset 24242244,
service ruleset 24242754). This page says which check covers which rule.
Every check uses practice trades: his real journal never comes into these
public projects. His REAL journal is checked every day by the app against
Schwab (layer 2, the "Matches Schwab" line on the Checks page).

| Rule | App checks (`tests/`) | Service checks (`tests/`) |
|---|---|---|
| 1. Duplicates refused | look-alike-trades, trade-id-collision, phantom-trades, why-was-this-treated-as-new, counted-against-his-broker, schwab-check (a fill used twice is reported), missing-trades-add (a second tap adds nothing) | trade-ids, fill-identity, close-quantity, unpaired-fills, purchases (two answers at once keep one), journal-log (a resend is not stored twice) |
| 2. Money to the cent | what-a-trade-is-worth, same-money-same-window, rounding-is-not-a-disagreement, counted-against-his-broker, schwab-check (one cent out is reported), journal-features (every total hand-computed), missing-trades-add (Schwab's own amounts) | trade-rebuild (82 checks, ledger to the cent), broker-ledger, ledger-auto (Schwab's values untouched) |
| 3. His edits never overwritten | edit-keeps-facts, a-job-that-waits-cannot-undo-him, rollback-keeps-one-trade, journal-features (a review changes only its own field), step-one-journal (a play he set by hand is kept) | writer-fence, writer-fence-callers, sync-state-safety |
| 4. Past bugs re-tested | each file is named after the fault it guards against (e.g. bars-sit-on-the-clock, the-overlay-doubles-itself, empty-journal-recovers, a-full-journal-is-not-a-lost-one); `tests/ci/known-failures.json` lists the 7 known failures that predate the audit | the same (e.g. timeframes-anchor-to-the-clock, the-referee-catches-a-wrong-bar, rebuild-memory, alpaca-cold-start) |
| 5. The app opens without errors | ci/syntax.js parses every script block; the browser checks fail on any error thrown on the page | (not applicable) |
| 6. The service cannot crash itself | (not applicable) | guardCheck.js on every push (the shapes that crashed it on 30 Aug), private-doors-are-locked (every route), tick-calls-signin and tick-updates-ledger (a failing step cannot escape the scheduled tick), memory-limits |

## Stated plainly

- Four checks need his real files and are skipped on GitHub by design
  (app: real-journal, duplicate-blind-spot, the-repair-keeps-the-real-trade;
  service: import-exact's real-data half). Their rules are covered above by
  practice-trade checks, and his real journal is covered by the daily check.
- "Every past bug" is covered only where a check was written for it. The
  project's record (CLAUDE.md, "Known traps") is longer than the list of
  checks; a fault found later gets its check in the same change.
