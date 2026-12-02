# Review two PLANS before anything is built

Both are plans only. Review each for correctness and safety defects: lost trades, duplicates, wrong money, his own edits overwritten, a free limit exceeded, a fact recomputed. Give a verdict for EACH plan.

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
- Same data sources and limits as the entry reading. Intraday timeframes
  need minute data; day, week and month fall back to Alpaca daily bars.
  A trade the data cannot reach stays "not measured", with its reason.
  It is never guessed.
- No exit time means no reading. This covers the 2 trades whose sale time
  Schwab never gave: they show "not measured -- no sale time".

APP
- New fields ftfcExit (machine-written). The catch-up fills it once for
  trades that have an exit time. If he ever sets it by hand, his value
  wins (the userSet/his() guard, same as the entry timeframes).
- Never touches: money, prices, times, the entry reading, or anything he
  set.
- ON HIS SCREEN (needs his OK -- wording proposed):
  * On the trade card, under the FTFC line:
      "At your exit: still with you"     (FTFC at exit, same direction
                                          as his trade)
      "At your exit: turned against you" (FTFC at exit, opposite)
      "At your exit: no FTFC"
      "At your exit: not measured"       (no data or no sale time)
    Colours follow the existing rule: a direction word in its direction's
    colour; "with/against" in green/amber.
  * Dashboard, inside the existing "Does alignment pay?" card (no new
    card): one line per group, e.g.
      "With FTFC at entry and still at exit: won 6 of 9 (67%)"
      "With FTFC at entry, gone by exit: won 2 of 7 (29%)"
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

STEP 0 -- HIS APP KEY MUST CHANGE FIRST (his standing instruction:
raise it the moment anything moves toward his data being reachable).
His key is an ordinary word that was published in this public project's
history. Today it guards trades in transit. With this plan it would guard
his WHOLE journal. He changes it in three places: Render's APP_SECRET,
the App Key box, and the phone shortcut. Nothing below starts until he has.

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
