# Plan review: the eight journal features, the AI analyst fix, the change log

The owner chose all eight features from a review of other journal apps
(TradeZella, TraderSync, Edgewonk, Tradervue). Deadline: Sat 5 Dec 2026.
App: one index.html (vanilla JS, iPhone Safari), journal stored in
localStorage (one JSON list of trades). Service: Node/Express on Render,
Upstash Redis, Gemini free tier.

## Shared rules for all of them
- READ-ONLY over money: every figure is computed on screen from the stored
  after-fee profit `pnlNet` (Schwab's own amounts, checked daily against the
  broker ledger to the cent). A trade whose `pnlNet` is unknown (null) is
  LEFT OUT of every total, and the card says how many were left out and why
  -- never counted as 0. Before-fee `pnlDollar` is never mixed in.
- New per-trade fields are HIS answers only and nothing machine-written ever
  sets them: `mistakes` (array of fixed keys), `rulesFollowed` (true / false
  / absent = not answered), `feeling` (one fixed key or absent). They are
  written with the existing commitTradeChanges(updated) path, which reads
  the journal fresh, applies ONLY the changed fields onto that trade by id,
  and refuses to write onto a journal it cannot read. The edit screen is not
  used for these (it rebuilds the whole trade from its boxes).
- "Not answered" is its own group in every breakdown, never folded into no.
- Grouped rows say "won 9 of 20 (45%)", never bare percentages.

## 1. Calendar (Home): a month grid; each day with closed trades shows its
   after-fee total, green above 0 / red below; arrows for previous/next
   month; tapping a day lists that day's trades under the grid. A day is
   the trade's CLOSING date (the order the journal already uses).
## 2. Money over time (Home): an inline SVG line of the running after-fee
   total in closing order; the largest drop from a high point marked with
   its size and dates. No chart library.
## 3. Key numbers (Home): average after-fee result per trade; profit factor
   = sum of winning pnlNet / |sum of losing pnlNet| ("for every $1 lost,
   $X won"; "no losses yet" when there are none); best and worst day; and
   results by entry time of day (9:30-10, 10-11, 11-12, 12-2, 2-4 New York)
   and by weekday, each row "won n of m, total $x".
## 4. Mistake tags: on each journal card a "Review" tap opens chips:
   entered early, entered late, exited early, held too long, no setup,
   too big, moved stop. A Home card "What mistakes cost you": per tag,
   trades and total after-fee result, plus "no mistakes tagged" count.
## 5. Rules followed: in the same Review panel, "Did you follow your play's
   rules?" Yes / No. Home: results when followed vs not vs not answered.
## 6. How you felt: same panel, one of: calm, confident, rushed, frustrated,
   fear of missing out. Home: results by feeling.
## 7. Daily notes: a Home card with today's "Plan before the open" and
   "Review after the close", saved per New York date in its own small item
   `strat_daily_notes` ({date: {plan, review, savedAt}}), with the last 14
   days listed below. Not part of any trade.
## 8. Ask the AI about your journal (AI tab): a question box. The app sends
   the question and a compact list of trades (dates, times, ticker,
   direction, play, combo, FTFC direction and run, realized R:R, pnlNet,
   mistakes, rulesFollowed, feeling, notes) to a new service route
   POST /ai/ask, which answers at once with a job id (a phone does not hold
   a connection while the AI thinks); the app collects the answer from
   GET /ai/ask/:id. Gemini is told to answer only from the data given and to
   say when the data cannot answer.
## AI analyst fix: the existing analysis is sent `pnlDollar` (before fees)
   and never the play, FTFC direction or realized R:R. Change: send pnlNet
   (and say trades without one are left out), play, ftfcDirection,
   realizedRR, mistakes, rulesFollowed, feeling; ask which play pays best.
## Change log (service): every addition, change or removal the app makes to
   the journal is sent to POST /api/journal-log as {at, kind, tradeId,
   fields changed: before/after}, stored append-only (Redis list, never
   trimmed below 50,000 entries); the app keeps unsent entries in a small
   outbox item and retries. Money fields are logged like any other.
   Screenshots/replay bars are never logged (size), only that they changed.

## Checks planned (practice trades)
Totals equal hand-computed sums; null pnlNet left out and counted; calendar
day boundaries in New York time; profit factor with no losses; drawdown on
a known series; tags/rules/feeling saved via commitTradeChanges leave every
other field byte-identical and survive a concurrent background save; the
ask route answers at once and the answer is collected; the change log never
loses an entry when the service is unreachable (outbox) and never sends one
twice (entry ids, create-only on the service).

## What to review
Anything that would show a wrong number, overwrite something he entered,
or lose/duplicate a trade or a log entry.
