# Review three PLANS before anything is built (asked again as 27; 26 was NOT REVIEWED -- daily allowance spent; plans updated with the owner's answers of 3 Dec, and Plan C added)

All are plans only. Review each for correctness and safety defects: lost trades, duplicates, wrong money, his own edits overwritten, a free limit exceeded, a fact recomputed, an unknown shown as a no. Give a verdict for EACH plan.

Context: getFtfcForTrade(token, ticker, ms, exactPrice) in ftfcCheck.js reads 13 timeframes (6M,3M,1M,1W,1D,4H,2H,1H,30m,15m,5m,3m,1m) at a moment; directionFrom returns undefined (blank) when there is no data or price equals the bar open; computeFtfcConfirmation marks FTFC when any 4+ consecutive timeframes agree, and a blank breaks a run. alpacaClient.fetchBars(symbol, {minutes:1, startMs, endMs}) gives Alpaca one-minute bars.

## Plan A
```
DID FTFC STILL HOLD AT THE EXIT -- PLAN (task 76), 2 Dec 2026
Owner: "I still want did FTFC still hold at my exit" (2 Dec 2026).

WHAT IT IS
A second reading of the thirteen timeframes, taken at the moment of the
SALE. It uses the same rule as the entry reading (v3: the bar forming at
that moment against the price then, nothing later; FTFC = 4+ consecutive
agreeing). It is stored BESIDE the entry reading and never over it.

SERVICE (strat-journal-backend)
- getFtfcForTrade already takes any moment. Enrichment calls it a second
  time with the exit timestamp and stores the result as ftfcExit:
  { confirmed, direction, run, timeframes, ruleVersion, measuredAt,
  why (when blank) }.
- Measured ONCE, like the entry reading. It is only re-measured if the rule
  version changes.
- Data. Intraday (1m-4H) needs one-minute bars. Schwab keeps them only
  ~35 days, and most of his trades are older, so the exit reading takes
  Schwab's when it has them and otherwise Alpaca's free historical
  one-minute bars (years deep; the same feed Bar Replay uses, checked by
  barAudit). Day/week/month: Schwab, then Alpaca daily bars (as #100).
  Nothing after the exit moment is used. The price at exit is the exact
  Alpaca print when the trade has one (undExitExact), else the bar open
  rule as at entry.
- PARTIAL READINGS (a correctness rule). computeFtfcConfirmation treats a
  blank timeframe as a break in the run. So a reading with blanks and no
  run of 4 cannot say "no FTFC": the blanks might have completed one.
  Rule: "no FTFC" only when all 13 timeframes were read. With blanks:
  a run of 4 among the measured ones counts as FTFC, otherwise the line
  says "not measured -- part of the data was missing" and the blanks
  and their reasons are kept (Details). Never guessed.
  (The ENTRY reading has the same weakness on old trades. Noted for him
  as a separate item, not changed here.)
- No exit time means no reading. This covers the 2 trades whose sale time
  Schwab never gave: they show "not measured -- no sale time".

APP
- New fields ftfcExit (machine-written). The catch-up fills it once for
  trades that have an exit time. If he ever sets it by hand, his value
  wins (the userSet/his() guard, same as the entry timeframes).
- Never touches: money, prices, times, the entry reading, or anything he
  set.
- ON HIS SCREEN -- his wording (3 Dec 2026: "FTFC was still in the same
  direction at your exit point, etc"). Compared with the reading at ENTRY:
  * On the trade card, under the FTFC line, one of:
      "At your exit: FTFC was still bearish -- the same direction as when
       you got in"                                   (same direction)
      "At your exit: FTFC had flipped to bullish -- the opposite of when
       you got in"                                   (opposite direction)
      "At your exit: there was no longer FTFC"       (had it, lost it)
      "At your exit: FTFC had formed, bullish"       (none at entry, some at exit)
      "At your exit: still no FTFC"                  (none at either)
      "At your exit: not measured -- Schwab did not record when you sold"
      "At your exit: not measured -- no price data for that moment"
      "At your exit: not measured -- part of the data was missing"
    The direction word is coloured by its direction (existing rule).
  * Dashboard, inside the existing "Does alignment pay?" card (no new
    card), for trades with FTFC at entry:
      "FTFC still the same direction at your exit: won 6 of 9 (67%)"
      "FTFC flipped or gone by your exit: won 2 of 7 (29%)"
    plus "not measured: N", counted apart and never folded into "no".
- Details only: how many were measured or not, and why.

LIMIT (said on screen in the card's note)
It compares two moments, entry and exit. A flip and flip-back in between
is invisible to it.

CHECKS (practice data only)
- The exit reading uses the exit moment and nothing after it.
- The entry reading is byte-identical before and after.
- Money, prices and times are unchanged on every trade.
- No exit time gives "not measured -- no sale time".
- A hand-set value is never overwritten.
- It is measured once: a second pass changes nothing.
- "Not measured" is never counted as "no FTFC".
- A reading with a blank timeframe and no run of 4 gives "not measured
  -- part of the data was missing", never "no FTFC".
- Old exit (beyond Schwab's ~35 days): intraday comes from Alpaca bars,
  none after the exit minute.
- Deliberate fault: reading the bar AFTER the exit must be caught.

ROLLBACK: the field is ignored if removed. The app and the service can be
rolled back independently. Old app versions ignore ftfcExit.

ORDER: Gemini reviews this plan, then his OK on the screen wording, then
build, then Gemini reviews the code, then GitHub checks, then publish. It
adds a field to his existing trades, so the publish needs his words.
```

## Plan B
```
ONE JOURNAL ON ALL HIS DEVICES -- PLAN (task 55), 2 Dec 2026
Owner, 2 Dec 2026: "Yes" (to writing this plan). He asked for it on 31 Aug
2026 and said it matters to him. Nothing is built until he approves it.

TODAY
Each device's browser keeps its own journal. On 31 Aug his phone held 304
trades and his MacBook held 15. Every change the phone makes is already
recorded permanently on the service (append-only change log, live since
2 Dec), but no device ever reads it back.

THE IDEA
The phone stays the working copy and keeps working with no signal. The
service keeps ONE shared copy. Each device sends its changes (as today)
and also fetches the other devices' changes, then applies them. The
shared copy is built from those changes and never replaced wholesale.

STEP 0 -- HIS APP KEY STAYS AS IT IS (his decision, 3 Dec 2026: "I
actually don't want to change the Key word, because then I would have to
change every secret word everywhere else"). Recorded risk, said to him in
plain words: the word appeared in this public project's history, and it
ALREADY opens his full Schwab fill history (/api/ledger/option-fills) and
his recent journal changes (GET /api/journal-log). A shared journal adds
his notes, tags and feelings to what it opens.
OPTIONAL, his choice, nothing else changes: a device pairing code. The
phone makes a long random code itself and registers it with the service
(create-only). The journal routes then need the app key AND that code. A
second device gets the code once by scanning a code shown on the phone.
Nothing in Render, the shortcut or the pop-up page changes.

STEP 1 -- the shared copy (service)
- One record per trade (journal:t:<id>) and a sequence of changes
  (journal:seq). Every change gets a number. A device asks for "changes
  after N".
- Chart bars are NOT stored there, because they can be fetched again.
  Pictures go to the existing Cloudflare storage (free 10 GB) and are
  referenced by id. Measured first: the size of his journal and the number
  of storage commands per day, against Upstash's free limits. If it does
  not fit, it stops and he is told; it never goes onto a paid plan.
- Append-only underneath: a removed trade is marked removed, not erased,
  and the change log keeps every before and after.

STEP 2 -- merging (app)
- Field by field. A field he set by hand (userSet) beats anything
  machine-written, from any device.
- Two hand edits to the same field on two devices: the later one wins.
  The other is kept in a conflict record and shown behind Details, never
  dropped silently.
- Money, prices, times and fills are Schwab facts: identical on every
  device, and a disagreement is reported, never merged.
- A trade is the same trade on two devices when its fill pair matches
  (M-1 identity), never by its shape.
- Offline: changes wait in the existing outbox and are applied when the
  signal returns.

STEP 3 -- first join (dry run, then apply; each needs his words)
- DRY RUN: the phone's journal is the starting copy. The MacBook's trades
  are compared by fill pair. A log lists exactly what would be added and
  what would conflict. Nothing is written. He and Gemini see it.
- APPLY: export first (existing button), then upload, then the MacBook
  joins. Afterwards the daily Schwab check must still read "Matches
  Schwab".

ON HIS SCREEN (needs his OK): nothing new on Home. One phrase added to the
existing Checks line, "· same on all your devices" or "· N changes not
yet on your other devices". Conflicts appear behind Details.

ROLLBACK
Sync can be switched off. Each device then keeps its own copy, exactly
as today. The shared copy is never the only copy: every device still holds
the full journal.

CHECKS (practice journals only)
- Two simulated devices editing offline, then joining.
- His hand edit is never lost to a machine write.
- No trade is duplicated across devices (fill-pair identity).
- Money is never merged.
- Removed on one device means removed on the other, with the change logged.
- The free limits are measured on a journal his size.
- A deliberate fault for each of these must be caught.

SIZE: the largest change left on the list, about 2-3 days of work, built
in steps that are each published separately.
```

## Plan C
```
"NO FTFC" ONLY WHEN THE TIMEFRAMES WERE ACTUALLY READ -- PLAN, 3 Dec 2026
Found while planning "FTFC at exit". A fault in an existing figure on his
screen. Reading only; no trade is changed.

THE FAULT
alignmentOf(t) (index.html) returns 'none' ("no FTFC") whenever
t.ftfcConfirmed is false. The service leaves a timeframe blank when it
has no data: Schwab keeps one-minute bars ~35 days, so an old trade
measured late has all eight intraday timeframes (1m-4H) blank, and a
higher timeframe can be blank with a reason (ftfcHigherWhy). A blank
breaks a run of 4, so such a trade reads "no FTFC" when the truth is "not
measured". The "Does Alignment Pay?" card then counts it as a trade taken
without FTFC. That is the "unknown folded into no" fault the project rule
forbids, and it shifts the very win rates he uses to judge whether
waiting for FTFC pays.

(A single blank 1-minute timeframe is BY DESIGN: without an exact print,
the 1m reading is left blank rather than guessed. That is a measured
"can't tell", not missing data, and stays as it is.)

THE FIX (app only, display and counting)
- alignmentOf gains a fifth answer, 'unmeasured'. It applies when
  ftfcConfirmed is false AND the reading is incomplete:
  * every intraday timeframe 1m..4H is blank (no minute data); or
  * any of 1D, 1W, 1M, 3M, 6M is blank.
  A trade WITH a confirmed run stays 'with' or 'against' (the run was
  read).
- Every place that uses alignmentOf (the Dashboard's alignment card, setup
  and play breakdowns, the trade card) treats 'unmeasured' like 'unknown':
  left out of the comparison and counted separately, never on either
  side.
- ON HIS SCREEN (needs his OK; the labels today are FTFC_STANCE):
  * Dashboard card: a row like the existing "FTFC direction never recorded
    -- not counted either side" row: "Timeframes not fully measured -- not
    counted either side -- won X of Y".
  * Trade card: today such a trade reads "FTFC 0/4 -- timeframes did not
    agree", which is untrue for it. It would read "FTFC not fully measured
    -- part of the price data was missing".
- Nothing stored changes. A later re-measure that fills the blanks moves
  the trade into its true group by itself.

CHECKS (practice trades)
- All intraday blank and not confirmed: 'unmeasured', not 'none'.
- A full reading, not confirmed: still 'none'.
- Only 1m blank (by design): still 'none'.
- A confirmed run with intraday blank: still 'with' or 'against'.
- The card's rows leave 'unmeasured' trades out of both sides; the totals
  are checked.
- Deliberate fault: folding 'unmeasured' into 'none' must be caught.
- Every trade is byte-identical after the card is drawn.

ROLLBACK: revert the app change; nothing stored changes.
```
