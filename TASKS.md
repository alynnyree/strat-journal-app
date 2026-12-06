# Task List

## ⭐ THE GOAL — in his own words (2026-09-09)

He wrote this out himself and said: *"What I pasted above should be the
ultimate goal list and this is what we will achieve at the end of this
project."* And: *"Everything should be automatic or close to it."*

**Recording a trade — the core:**
- Time of entry & exit
- Price of contract at entry & exit
- Underlying price of SPY or IWM at the exact time of entry & exit
- Was there FTFC at the time of entry (or was there no FTFC)
- What strategy did you use of the 3
- Pictures and/or video recording of the trade
- Notes

**Additional features:**
- Backtesting (bar replay, run through bar by bar)
- AI analyzer recognising his patterns of errors, and his best patterns
  or strategies

**Every bullet is to be gone over again once the hosting is back.** This
list outranks the numbered tasks below: anything not serving one of these
bullets is not what he asked for. Note what the list does NOT say — it is
about RECORDING a trade faithfully and then learning from it. The money
figures, fees and win rates already built are kept because they are correct
and verified, but they were never the point.

One thing deliberately not narrowed on the strength of this list: it says
"the 3", meaning the three PLAYS. The nine combos stay, because on
2026-08-29 he said in his own words that the plays are "in conjunction with
the 9 strat combos. Nothing should be disregarded." Raised with him rather
than assumed either way.
### HOW WE WORK THROUGH IT — his own instruction (2026-09-09)

He set this out himself and asked me to repeat it back so he could check I
had understood. It is not to be improvised on.

1. **A check-in brings up the goal list.** Every one of the nine bullets,
   with its honest status, read from THIS FILE and not from memory.
2. **He decides whether to start.** If he says not now, that is the end of
   that round — no pushing, no starting anyway.
3. **When he says proceed, start at NUMBER 1** — the first unfinished item,
   in order. No skipping ahead, no doing two at once.
4. **Give the FULL description of that item**: what the feature is, exactly
   how it works today, and where it honestly stands.
5. **Then raise everything HE has already said** about that particular
   feature — every complaint, request and correction on the record for it.
6. **Then stop and ask. HE says what needs fixing.** I do not choose the
   work, do not widen it, and do not start it before he has said so.
7. **Do the work efficiently**, verify it with real checks, and report
   plainly — including anything that could not be verified.
8. **Then bring the goal list back up** and repeat from step 3 with the
   next item.
9. **Carry on to the end of the list.**

Two things to say honestly when they come up rather than working around
them: an item that cannot be finished while the hosting is suspended (he
chooses whether to do the possible part now or move on), and an item where
the answer is "this needs a real live trade to prove" — which is most of
them.

### Goal #5 — work done 2026-09-13

He chose to start at #5 and improve it by teaching me the method properly:
*"I want you to study these videos which will hopefully give you a better
understanding of my only 3 strategies that i need you to recognize."*

He sent a written study guide covering 13 Strat masterclass lessons (the
videos themselves could not be reached — this session is blocked from
YouTube and Google Docs, which was checked rather than assumed). Notes were
taken from it and handed back as a 9-tab spreadsheet, sectioned by category.

**Reading the three plays back to him is what found the real fault.** Two of
the three had been written into the classifier as candle shapes, which they
are not. He corrected it in his own words and the definitions are now:
- Broadening Formation Scalp — **LOCATION**. Recognised on ANY timeframe;
  his method is to spot it on a LARGER one (30m, 1h) and trade it on a
  LOWER one (1m, 5m). ANY combo can trigger it. Exhaustion is a factor,
  not a gate.
- FTFC Direction Play — **DIRECTION**. ANY combo, with the agreement.
  **FTFC stays at 4 consecutive timeframes, at his instruction.**
- 2s Turning Into 3s — one side taken out then the other, by EITHER of two
  routes: a 2 expanding into a 3, or the Rev Strat where an inside bar must
  break one side first (making it a 2) then fails and reverses through the
  other side (making it a 3). **The failure and the reversal are the trade.**

Done: all three rewritten in `aiClient.js`'s `PLAYS`, the prompt now states
outright that a play is not a candle pattern and that any combo can be any
play, and the app's own picker text matches. 32 checks in
`tests/plays-are-not-patterns.js`, which stands in for the network and
asserts on the prompt the model ACTUALLY receives.

**Still open on #5, and unchanged by this:** the reading has never been
confirmed against a real trade of his, a missing PLAY shows nothing at all
on the card while a missing combo says "Needs Setup", and there is no way
for him to tell the app when it got one wrong. All three raised, none
decided.

### A play with no trades had no row (2026-09-13)

He photographed the Home tab: *"I dont see Broadening Formation in the FTFC &
Play Performance box."* The card was built only from the trades that exist, so
an untaken play vanished entirely — which reads as "not tracked", not as "none
taken". All three are listed now; an untaken one says "no trades yet" and shows
a dash, never $0.00. Names read from his own picker so they cannot drift.
15 checks in `tests/every-play-shows.js`.

He was asked whether the Setup Performance card should do the same, since
seven of his nine combos were missing from it for the identical reason, and
answered: *"Yes, show all nine combos the same way."* Done — all nine always
listed, untraded ones saying "no trades yet" with a dash, traded ones first.
Both cards are checked in the same file (24 checks) so the two cannot drift
apart.

### Where each bullet stands -- 2 Dec 2026 (the deadline build)

Deadline (his words, 2 Dec 2026): complete by Saturday 5 Dec 2026, 12pm.
"Complete" = this goal list, with #5 as the pop-up where he picks his play,
plus the eight researched features ("All 8"). Replaces the 2026-09-09
status below, which is kept as history. Correct it in place when something
moves.

1. **Time of entry & exit -- DONE, live.** From Schwab's own fill records.
2. **Contract price at entry & exit -- DONE, and now checked every day.**
   The daily Schwab check compares his real journal with the service's
   permanent copy of his Schwab fills (live on his phone, 30 Nov: 67
   contracts matched, no duplicates). Two trades Schwab dates at midnight
   were missing; he authorized adding them (2 Dec) and the app adds them
   once by itself.
3. **Underlying price -- DONE, and it is a RECONSTRUCTION, not a fact.**
   Alpaca's actual trade prints first; Schwab candles only as a fallback,
   marked "approx.".
4. **FTFC at entry -- DONE.** Day/week/month now fall back to Alpaca's
   daily bars when Schwab has none (service #100), and the 35 trades stuck
   "filling in" cleared (his Details, 2 Dec: awaiting re-measure 0).
5. **Which of the 3 plays -- BUILT as the pop-up (Step 1), live; NOT YET
   PROVEN ON HIS PHONE.** When a purchase arrives the service sends a
   pop-up; he picks one of the three plays (multiple choice) and it is
   saved on the trade as HIS answer. Needs his one-time setup: open the
   answer page in Safari, Add to Home Screen, turn on pop-ups. The AI
   reading stays as a fallback for trades he does not answer.
6. **Pictures and/or video -- NOT COMPLETE by the deadline.** The laptop
   add-on is built; the chart camera needs the Raspberry Pi he will buy
   later (software on branch `claude/chart-camera`). Phone pictures stay
   one tap per trade.
7. **Notes -- DONE**, plus daily notes (feature 7 below).

**Additional A -- backtesting: BUILT and checked on hand-made candles**
(service #103, 18 checks: the nine setups, stop-first when one bar touches
both, R scoring). Bar Replay plays 8 timeframes. Not yet run by him on real
market history (a tap on the AI tab).

**Additional B -- AI analyst: FIXED.** It now uses money AFTER fees and is
sent the play, realized reward-to-risk and alignment direction (service
#102). "Ask the AI" answers his own question about his journal.

**The eight researched features -- BUILT, live (app #187):** calendar,
money over time, key numbers, mistake tags, rules followed, how you felt,
daily notes, ask the AI. Not yet seen on his real phone screen.

**Also live:** every addition, change or removal to his journal is logged
permanently on the service (append-only); the Schwab copy brings itself up
to date every 4 hours.

**Score: six of seven core bullets done; #5 built, waiting on his phone
setup; #6 waits on the Pi. Both additional features built.**

**Added after the list, all live by 3 Dec 2026:**
- **Did FTFC still hold at my exit** (his words; published on "I authorize
  publishing FTFC at exit"; service #105, app #198): the same thirteen
  timeframes read at the sale, on the card in his wording, and on the
  alignment card.
- **"FTFC not fully measured"** (his "OK the not fully measured wording";
  app #197): a trade is "no FTFC" only when its timeframes were read.
- **One journal on all his devices** (his "I approve the shared journal
  plan"; Gemini BLOCK 34 fixed, PASS 36; service #106, app #199). OFF until
  he taps Test run, then Turn on, behind Details on the Checks page, on
  each device. Export first. His devices (6 Dec): the iPhone and a slow HP Stream
  laptop; the MacBook is gone.

**BUILD COMPLETE (3 Dec 2026), except #6:** the chart camera waits for the
Raspberry Pi. Not yet proven on his phone: the pop-up on a real purchase,
the exit readings filling in, the eight features on his screen, and the
shared journal once he turns it on.

### Where each bullet stands (2026-09-09, corrected) -- HISTORY, superseded above

Kept HERE rather than in a message, so the check-ins read from a record
instead of from memory. Correct it in place when something moves.

1. **Time of entry & exit — DONE.** Automatic, exact to the second, from
   the broker's own record of the fill. Blank on the 205 file-imported
   trades until the connection returns (task 84 fills them). Never yet
   seen arrive on a live trade since the recent fixes.
2. **Contract price at entry & exit — DONE.** Automatic, and marked against
   both of his real broker exports end to end, to the penny. The most
   solid thing in the app.
3. **Underlying price at the exact time — DONE.** Corrected 2026-09-09: he
   asked whether this comes from Alpaca and is therefore exact, and he was
   right. `priceWithProvenance` asks **Alpaca first** — the actual trade
   PRINTS in the ten minutes up to that second, taking the last one at or
   before the fill. That is exact, it is marked exact, and it reaches back
   YEARS. Schwab candles (1m→5m→30m→daily) are only the fallback when
   Alpaca is not ready, throws, or has nothing, and that is the only case
   that reads "approx."
   **I had described the Schwab fallback as what normally happens to older
   trades, and blamed the wrong limit** — the ~30-day cutoff is Schwab's
   and costs Bar Replay and the timeframes, not the stock price.
4. **FTFC at entry — DONE.** Automatic. Thirteen timeframes, confirmed at
   any 4+ consecutive agreeing, measured with nothing later than the fill,
   and four answers (with / against / none / unknown). Needs minute data,
   so only trades inside Schwab's ~30-35 days.
5. **Which of the 3 plays — BUILT, NEVER CONFIRMED on his real trades.**
   Read from the last fifteen one-minute candles before entry, and only
   accepted when the model says high confidence — otherwise it leaves
   "Needs Setup" for him. So "close to automatic" by design, not always.
6. **Pictures and/or video — BUILT END TO END ON THE LAPTOP, never proven
   on a real trade.** Phone pictures built, never proven on a real trade,
   and inherently ONE TAP per trade because Apple allows no less. The
   laptop add-on is installed (task 86) and has never been run.

   **Video is built now (2026-09-13), for the laptop.** Corrected: this
   line said "not built at all", which was wrong twice over. The server
   half — receive, store, hand back a temporary link — had existed since
   task 12. What was genuinely missing was both ends, and both are now
   done:
   - **Nothing recorded.** The laptop add-on now records the chart tab
     continuously into a rolling twenty-five minute buffer, and cuts each
     trade's own stretch out of it by real timestamps when the server says
     that trade closed. One press starts it and it covers every trade
     until he stops it. Continuous rather than starting at the entry
     signal, because that signal arrives up to a minute after the fill and
     a recording starting a minute in has already missed the entry.
   - **The app never asked for one.** It now claims a waiting recording and
     files it against the right trade by time, exactly as a picture is
     claimed, and a "▶ Recording" button plays it.

   The journal stores a POINTER, never the recording: one is tens of
   megabytes and the journal lives in the phone's own small storage.
   Measured: a trade with a recording attached is 398 characters.

   **Still missing: recording on the PHONE.** That needs the native iPhone
   app (task 13) and cannot be built from this session at all. Recording
   only happens while the laptop's browser is open on the chart.

   **Not proven:** no real trade has produced one, and two things cannot be
   checked from here — whether Chrome actually hands over the tab on his
   own machine, and whether his server has the storage keys set
   (`R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` are NOT
   in the list of settings recorded for Render). Without those the server
   turns every recording away, and the app now says so in plain words
   rather than showing a blank.
7. **Notes — DONE.** His own writing, on the card, never overwritten.

**Additional A — backtesting (bar replay, bar by bar): NOT DONE.** He
reported 2026-09-09 that Bar Replay "is not showing properly"; which of
the three possible faults is still unanswered (no button at all / a button
that opens blank / a button that opens the wrong chart). Backtesting itself
has never been started.

**Additional B — AI analyst: PARTLY, and working from wrong figures.**
`runPortfolioAnalysis` does ask the right questions (best and worst setups
by money and win rate, whether alignment pays, late entries, exiting early,
recommendations) but it hand-picks what it sends, and it was written before
half of this existed. It is sent `pnlDollar` — profit BEFORE fees — and
never `pnlNet`, on a journal where fees are $404.73 against −$696 before
fees and −$1,100.73 after; so which setups look profitable to it can be
plainly wrong. And it is never sent the PLAY, the realized reward-to-risk,
or `ftfcDirection` — so the one question he most wants answered, which of
the three plays works best, it cannot answer at all. Third appearance of
the same fault: a hand-picked field list written before the data grew.

**Score: five of seven core bullets done and automatic. One built but
unproven (#5). One now built on the laptop but not on the phone (#6). Both
additional features short.** And the thing that overshadows all of it:
nothing on this list has been proven on a single real live trade.


# Task List

> ## ⚠️ HE ASKED TO BE REMINDED — RAISE THIS
>
> **One journal across all his devices.** Trades live in the browser, so
> each device keeps its OWN copy: on 2026-08-31 his phone held 304 trades
> and his MacBook held 15. Nothing is lost, but the journal does not
> travel, and he said plainly this matters to him.
>
> **He asked to be reminded, so bring it up — do not wait to be asked.**
> Raise it at the start of a session whenever the current thing is
> finished, or sooner if he opens the app on a second device.
>
> This is task 55 below. Do not start building it without saying what it
> involves first — moving the journal to the server changes where his
> trades actually live, which is the most important thing in this app.

Status key: **Open** (not started) · **Blocked** (waiting on the owner) ·
**Needs proposal first** (do not start building — propose an approach and
get sign-off) · **Fixed, unconfirmed on phone** · **Done**

Reordered 2026-08-17 to put the fix that unblocks other work first, and the
fix that would actually tell the owner whether his trading edge is real
ahead of chart/review-tool work. Original order is preserved in git history
via the `TASKS.md` commit log.

90. **A picture that matched no trade was downloaded again on every
    single check** (2026-09-13, his own words: *"I want you to fix the part
    of the app where a picture that doesnt match a trade getting
    redownloaded."*). **Status: FIXED, verified by measurement, unconfirmed
    on his phone.**

    A picture waiting to be matched is deliberately LEFT waiting — the
    trade it belongs to may not have reached his journal yet. That part was
    right. What was wrong is that the app asks for the waiting list every
    thirty seconds it is open, and the answer carried every waiting picture
    IN FULL: up to 3MB each, up to a hundred of them.

    So one mistimed picture that would never match anything was handed over
    again on every check, for the thirty days a picture is kept. Measured on
    the real route, not reasoned about: **one stray picture checked on
    thirty times cost 9,003KB**, and twenty waiting pictures cost 6,002KB
    per check. His hosting was suspended for going over its free 5GB
    allowance four days before this was found.

    Deciding which trade a picture belongs to needs only its TIMESTAMP. So:
    - `/media/pending?slim=1` leaves the pictures out — 6,002KB becomes 2KB
      for twenty waiting pictures.
    - New `/media/:id/image` hands over ONE picture, ONCE, after the app has
      decided to keep it.
    - The `image` key stays PRESENT and null rather than being dropped, so
      nothing can mistake "not sent this time" for "there is no picture".
    - A server too old to understand `slim=1` answers exactly as before and
      the app still works — checked.

    Three faults, three answers, never one blank: a picture that has left
    the queue says so, one stored with no image data says THAT instead, and
    a picture that could not be reached says which. The reason is kept where
    the Checks page can print it. That store used to be two variables and an
    `if classify … else rebuild`, so a third kind of problem would have been
    filed as a rebuild and overwritten the rebuild's own reason — found and
    fixed before shipping, and checked.

    The recordings queue had the same unbounded fault: ids were pushed on
    for ever and the whole list read. Capped at a hundred, with an expired
    id swept as it is found.

    **Checks:** `strat-journal-backend/tests/picture-weight.js` (36) measures
    it across REPEATED checks, which is the only way this shows itself — one
    check looks fine either way. `tests/pictures-and-recordings.js` (43)
    drives the real app in a real browser. Two existing backend tests that
    could not run in CI because of a hardcoded path now run there too.

91. **VIDEO: the two missing halves, both built** (2026-09-13, his own
    words: *"I also want to build out the two parts that are missing."*).
    **Status: BUILT, unconfirmed — no real trade has produced one, and two
    things cannot be checked from this session at all.**

    The server half had existed since task 12 — receive a recording, keep
    it, hand back a temporary link. Both ends were missing, and both are
    done.

    **(a) Nothing recorded.** The laptop add-on now records the chart tab.
    Chrome will not let a background add-on record on its own — it needs a
    real click and a page to record onto — so there is one new button in the
    add-on's small window: *"Start recording my charts."* One press covers
    the whole session, through as many trades as he takes.

    It records CONTINUOUSLY into a rolling twenty-five minute buffer, and
    cuts each trade's own stretch out of it when the server says that trade
    closed. Continuous rather than starting at the entry signal, because
    **that signal arrives up to a minute after the fill** and a recording
    that starts a minute in has already missed the entry — which is the part
    he most wants to look at. Cutting by real timestamps also means a clip
    can never hold the wrong moment, which is the fault that made the
    picture path refuse anything older than three minutes.

    Each clip runs from thirty seconds before the entry to fifteen seconds
    after the exit, capped at fifteen minutes — the same fifteen minutes at
    which a trade stops being recorded and starts being photographed.

    **THE PIECE THE WHOLE DESIGN RESTS ON WAS MEASURED, NOT ASSUMED.** A
    rolling recording arrives in one-second pieces, and only the FIRST piece
    carries the description of the recording itself. Run in a real browser:
    the first piece plus a later run of pieces **plays**, at full size, and
    advances. The same later run WITHOUT the first piece **will not open at
    all** — `DEMUXER_ERROR_COULD_NOT_OPEN`. Had that been guessed at, every
    recording would have been unplayable and nothing would have said why.

    Three refusals, each with its own reason and none of them a blank:
    nothing was being recorded; the recording was running but none of it
    covers this trade; the recording only began N minutes into the trade, so
    it would not show the entry and nothing was sent. **A rehearsal is never
    recorded** — his journal has already held 161 contracts he never bought.

    **(b) The app never asked for one.** Even with a recording sitting on the
    server, the journal would never fetch it, never attach it, never play it.
    It now claims a waiting recording and files it against the right trade by
    time, exactly as a picture is claimed, on the same thirty-second rhythm.

    **The journal stores a POINTER, never the recording.** One recording is
    tens of megabytes and the journal lives in the phone's own small storage
    alongside three hundred trades; putting even one in there would push the
    journal itself out. Measured: a trade with a recording attached is 398
    characters. The link is fetched fresh on each play, because the stored
    place is private and a link expires.

    **New on his screen (he asked to be told):** one *"▶ Recording"* button on
    a trade card, and it only appears on a trade that actually has one. Plus
    the one *"Start recording my charts"* button in the laptop add-on, which
    Chrome makes unavoidable.

    A recording that matches no trade is left waiting — the trade may not
    have synced — and that is cheap now, because the answer carries a pointer
    and not the recording. The same recording offered twice (a clearing that
    did not land) is cleared rather than filed against a SECOND trade.

    **STILL MISSING: recording on the PHONE.** That needs the native iPhone
    app (task 13) and cannot be built from this session at all. Recording
    only happens while his laptop's browser is open on the chart.

    **CANNOT BE VERIFIED FROM HERE, and both would stop it working:**
    1. Whether Chrome on his own machine actually hands the tab over. That
       needs the add-on loaded in a real browser.
    2. Whether his server has somewhere to keep recordings.
       `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are
       **not** in the list of settings recorded for Render. Without them the
       server turns every recording away — the add-on says so in plain
       words, and so does the app if he presses play.

    **Checks:** `tests/recording-cuts-the-right-stretch.js` (45) — the
    decisions against the real add-on code, and the playability in a real
    browser. `tests/pictures-and-recordings.js` (43) — the app claiming,
    storing, and actually PLAYING a real recording end to end.

92. **SUBMITTED TO THE STORE 2026-09-13 — awaiting Google's review.**
    Item id `oafeonipldnejlafcmdjclgenaakhnfb`, version 1.3, Unlisted, free,
    all regions, publisher alynnyree@gmail.com. Status: *Pending review*.

    **What it cost him to get there, so the next one is cheaper:** two
    rejected uploads and about a dozen rounds. The faults were mine and
    they were all the same shape — a limit or a requirement that only the
    far end knew, which I had not checked:
    - a folder name that stopped being unique once he downloaded twice, so
      Chrome was loading September's files
    - no version number to tell a failed copy from a failed build
    - `<all_urls>` against a store policy, enforced since 1 August, that
      permissions be the minimum the stated purpose needs
    - a description INSIDE the package, 181 against a limit of 132, while
      I had carefully counted the OTHER description
    - a contact email that has to exist and be verified on the ACCOUNT
      before any item can publish — nothing to do with the add-on at all

    Only the last of those was unforeseeable from here.
    `tests/package-the-store-will-accept.js` now applies every rule the
    store applies on upload, so the next submission does not rediscover
    them one attempt at a time.

    **CORRECTED 2026-09-16 — "it updates itself" is only half true, and I
    said the whole thing.** I told him "after that it updates itself and you
    never touch a folder again." The FIRST half is true: once a version is
    in the store, Chrome fetches it on its own. The second half is not.
    Getting a version INTO the store still needs HIS Google account — I
    cannot upload, so every future version needs him to download the
    package, open the dashboard, upload it and submit it, then wait for
    review.

    He found this himself: his card reads **1.3**, which is right, because
    1.3 is what Google approved. **1.4 was built and merged and has never
    been sent to the store at all.** Nothing was going to deliver it.

    The win is real but smaller than I described: uploading a package on the
    Package tab is about two minutes against the afternoon the folder dance
    cost him, and he never installs by hand again. It is not "never touch
    it again", and saying so set him up to expect a version that was never
    coming.

    (A programmatic publish exists — the store has an interface for it —
    but it needs him to create credentials in Google Cloud, which is a worse
    chore than a two-minute upload. Raised, not recommended.)

    **WHAT REMAINS, and it is his to do when the approval email arrives:**
    remove the hand-loaded copy FIRST (two copies both polling means double
    pictures), install from the store link, and put the address and App Key
    back one final time. After that it updates itself and he never touches
    a folder again. **Until then his hand-loaded copy is working and must
    be left alone.**

    Research and preparation that led here:

92a. **Publishing the laptop add-on so it updates itself** (2026-09-13,
    his own words: *"I would also like you to look into publishing it
    properly."*). **Status: RESEARCHED, NOT STARTED — needs his decision,
    and one of the answers costs him money.**

    The problem it solves is real and he has just lived it. Getting the
    recording onto his laptop took six rounds: a folder name that stopped
    being unique the moment he downloaded twice, a version number that did
    not exist so he could not tell a failed copy from a failed build, and
    settings wiped by a remove-and-re-add. Every future change to the
    add-on repeats all of it. Published, it updates itself in the
    background like his journal does.

    **What it costs and what it involves** (checked 2026-09-13; Google's
    own pages are unreachable from this session, so this is from search
    results rather than read first-hand and the fee should be confirmed on
    the payment screen before he pays):
    - **One-time US$5** developer registration, per account, not per
      add-on and not yearly.
    - **Unlisted** is the right visibility: no listing anyone can find,
      installable only from a link he holds. "Private" also exists
      (named testers only) and is stricter, but every visibility goes
      through the SAME review, so private buys nothing here.
    - **Review is required, and this add-on is the slow kind.** It asks
      for `<all_urls>`, tab access, and now tab recording — the exact
      combination that skips the automatic track and goes to a human.
      Most reviews finish inside three days; a few weeks is possible, and
      rejection-with-changes is a real outcome, not a remote one.
    - Needs a privacy policy and a written justification for each
      permission.

    **NARROWING THE PERMISSIONS — he has now answered.** `<all_urls>`
    exists so it can photograph a tab without him clicking. It does not
    need every website for that; it needs the site he charts on, and on
    2026-09-13 he said which: **TradingView**. So the permission becomes
    `https://*.tradingview.com/*` rather than everything. That cuts the
    review scrutiny sharply AND stops Chrome warning him it can "read and
    change all your data on all websites", which is a frightening thing to
    be told about your own tool.

    **The cost of narrowing, stated plainly:** a picture taken while any
    OTHER site is on screen would stop working. That is the right trade
    for him — he charts on TradingView and the picture is meant to be of
    the chart — but it is a real behaviour change, not a free win, and the
    add-on must say so rather than quietly returning nothing.

    **THE ORDER MATTERS, because each hand-update costs him an afternoon.**
    Switching from the hand-loaded copy to the published one is itself one
    more remove-and-reinstall, and that wipes the address and key one last
    time. So: every change we want should go in ONE version, he updates by
    hand at most once more, and that version is the one submitted. After
    it is approved, an update arrives on its own and his settings survive
    it — a published add-on keeps its identity, so nothing is wiped.

    **HE SAID PUBLISH, 2026-09-13. Everything that can be prepared from
    here is prepared; the submission itself is his, because it needs his
    Google account and his card, and Google's own pages are unreachable
    from this session (403 from the proxy, tested).**

    Ready to upload: `strat-journal-auto-capture-1.2.zip`,
    `store-screenshot.png` (1280x800, rendered from the add-on's own
    window), `privacy.html` on his own site, and `store-listing/LISTING.md`
    with every field Google's form asks for written out to paste.

    **THE PERMISSION WAS NARROWED AFTER ALL, and the reason is not the one
    I first gave.** I had it as a nice-to-have that would speed review up.
    Checking the actual policy changed that: enforcement began **1 August
    2026** that data collected must be *strictly necessary* to the declared
    single purpose, and that "requesting broader permissions than necessary
    may cause the extension to be rejected". A single purpose of
    "photograph my chart" against a permission for every website he has
    ever visited is exactly that mismatch. So submitting as-is was not the
    faster path he chose — it was the path that gets refused. Narrowed to
    `https://*.tradingview.com/*` plus `activeTab`.

    **It is a real behaviour change and it is an IMPROVEMENT, not just a
    concession.** A trade closing while his email was on screen used to
    file a picture of his email against that trade, stamped with the
    trade's own time and looking entirely real — the same class of fault as
    the capture-taken-late guard. Now it refuses and SAYS which tab to
    open, rather than returning nothing.

    **THE STORE REFUSED THE FIRST UPLOAD, and it was my fault.** It
    answered *"The description field in manifest is too long: 181. It
    exceeds maximum size limit of 132 characters."* There are TWO
    descriptions and they are different fields with different limits: the
    long one pasted into the store's own form, and a short one INSIDE the
    package. I checked the first against its limit, wrote the count into
    the listing notes, and never once checked the second. He uploaded it
    and was handed a message written for a developer.

    **A limit that is only known to the far end is a limit that gets
    broken.** Fixed to 121 characters, and
    `tests/package-the-store-will-accept.js` (19 checks) now applies every
    rule the store applies on upload — both lengths, the version's shape
    and its numbers' size, no key of its own, no update address, every file
    the manifest points at actually present, no stray files, nothing
    loading code from the internet, and every file parsing. Written as a
    SWEEP rather than as one check for the one that failed, because finding
    these one upload at a time is exactly what it cost him.

    Checked: `tests/only-photographs-the-chart.js`, 26 checks — what the
    manifest asks for, which addresses count as his chart (including a
    look-alike domain and the insecure address, both refused), and that a
    refusal names the tab to open in plain words with nothing raw from
    Chrome in it.

93. **A rehearsal cannot yet rehearse a RECORDING** (noticed 2026-09-13
    while explaining "Run a test trade now" to him). **Status: RAISED,
    NOT BUILT.**

    "Run a test trade now" queues three moments and the add-on
    photographs the tab at each, so the whole picture path can be proven
    without placing a trade. The recorder deliberately ignores a rehearsal
    (`ev.test` is skipped) so nothing invented can ever produce footage
    filed against a real trade — right, and the reason his journal once
    held 161 contracts he never bought.

    The consequence is that **the only way to find out whether recording
    works is a real trade**, and if it does not work, that trade's footage
    is gone. This is the exact situation task 57 called out for pictures
    ("the only way to find out whether the whole path works is to place a
    real trade and hope") and then fixed. It is unfixed for recordings.

    What it would take: let a rehearsal cut a clip, keep the rehearsal
    mark on it all the way through, and show it in the existing "Test
    Trade" card beside the three pictures — never in his journal. Not
    built, because it is another thing on his screen and that is his call.

94. **Somewhere to keep the recordings** (he asked 2026-09-14: *"how do
    we take care of the storage issue?"*). **Status: NOT CONFIRMED EITHER
    WAY — he has to look, because this session cannot reach his service
    (the proxy refuses strat-journal-backend.onrender.com) and cannot see
    what is set on Render.**

    **State it honestly: "those three settings are not in my record" is not
    "those three settings are missing."** My record may simply be
    incomplete. He checks Render's own settings list for three names
    beginning `R2_` and says yes or no. Thirty seconds, no guessing.

    If missing: a free Cloudflare account, one bucket, one token, three
    values pasted into Render. Checked 2026-09-14 rather than recalled —
    the free tier is **10 GB of storage, free egress, and it does not
    expire**, unlike Amazon's twelve-month one.

    **TWO THINGS I DO NOT KNOW, said rather than papered over:**
    1. **How big one recording actually is.** None has ever been made. A
       chart barely moves between frames so it should compress very well,
       but the 4.5MB used in the tests is a made-up placeholder and must
       not be quoted as a measurement. The first real recording settles it.
    2. **NOTHING EVER DELETES A RECORDING.** The pending record expires
       after 30 days; the stored video itself is never removed once it is
       attached to a trade. So storage only grows. Fine against 10 GB for a
       long while, not fine for ever, and the failure mode is uploads
       starting to be refused for a reason he would have no way to read.
       Wants a sweep of recordings past some age — not built, not decided.

95. **Recording on the PHONE — the hardest thing on the list, and the
    worst fit for how we work** (he asked 2026-09-14: *"how do we build out
    the recording for phone?"*). **Status: RESEARCHED, NOT STARTED. Needs
    one answer from him before anything is costed.**

    **THE QUESTION THAT DECIDES IT: is his laptop open and on the chart
    when he takes a trade?** He charts on TradingView in Chrome and the
    laptop recording is already built. If the laptop is open, phone
    recording adds nothing and the honest advice is not to build it. Asked
    outright rather than assumed.

    Three routes if he does need it:

    - **A real iPhone app. NOT fully automatic, and I said it was.**
      Corrected 2026-09-15: I put "fully automatic on the phone, exactly
      what you asked for" in a table for him, and it is not true. Apple
      requires a USER TAP to begin recording anything outside the app
      itself — `RPSystemBroadcastPickerView` has to be shown and pressed.
      The known workaround reaches into that view and presses its button in
      code, which uses a private call and invites rejection.
      **So the app also starts with one tap per session, exactly like him
      starting the recording himself from Control Centre.**

      What the app still buys over doing it by hand: the upload happens on
      its own, and each trade is cut out on its own. What it costs: a
      separate codebase in a language nothing else here uses, a broadcast
      extension with a hard 50MB memory ceiling that is notoriously
      awkward, signing, and **a build I cannot compile or test from this
      session** — so he drives Xcode and reads its errors back to me.
      **All of that, to save one share action per session.** Which makes
      "how long would it take" the wrong question, and saying so is more
      use to him than a number.
      **I cannot build, compile or test an iOS app from this session.** I
      would write Swift and he would drive Xcode, and he is not a
      developer. That is a bad fit and saying so is more use than costing
      it out.
      Also a closing window: checked 2026-09-14, **Xcode 26 is the last
      version Apple will ship for Intel Macs**, and his is a 2019 Intel i7.
      And with a free Apple ID the app stops working every 7 days and must
      be reinstalled from Xcode — a weekly chore worse than the folder
      chore that just cost him a day. $99/year removes it.
    - **He records the session himself and the app slices it.** He starts
      iPhone screen recording from Control Centre when he sits down, stops
      it when done, shares it once to a Shortcut that uploads it. The
      server notes when the recording started; every trade inside that
      window gets a pointer to it WITH AN OFFSET, and the player seeks to
      his entry. **No clipping and no video processing, so nothing new on
      the server** — which matters, because Render's free tier will not
      carry video work. Two taps a session, one large file instead of many
      small ones.
    - **Pictures only on the phone.** Three a trade, already built, plus
      the full recording whenever the laptop is open.

    My recommendation, for the record: laptop open → the third. Genuinely
    trades from the phone alone → the second, which is a fraction of the
    work of the first and has no weekly chore.

88. **WHEN THE SERVICE IS BACK — the list to work through** (asked for
    2026-09-09: *"Let's make a list/notes of what needs to be fixed based
    off of the list you gave me... for when Render is back up and
    running."*). **Status: OPEN. This is the running list.**

    Nothing on it can be done while the hosting is suspended. In order,
    because each one depends on the one above it.

    1. **Reconnect to Schwab.** Home tab, top of the screen. The sign-in
       lasts seven days and will have lapsed. Until this is done every
       other item below fails at the same point, and the failure looks
       like something else.
    2. **Confirm the app can reach the service at all.** Checks page. One
       line: up to date, catching up, or stuck.
    3. **Let the catch-up run on his 205 file-imported trades.** Every one
       has no minutes, no stock prices, no timeframes and no Bar Replay.
       Task 84 fills the minutes in from the live connection; the rest
       follow once a trade has its minutes. Watch that the count actually
       falls -- a number that will not move has been the symptom of five
       separate faults on this project.
       **Schwab keeps minute-by-minute candle data for only about 30-35
       days**, so the trades from March to June can never get timeframes
       or Bar Replay, however well everything works. Their minutes and
       stock prices can still arrive. That is a limit of the data, not a
       fault, and it must not be reported as one.
    4. **Check the range it asks for.** Task 87 made it ask back to his
       oldest trade rather than a flat year. Confirm January and February
       do NOT appear.
    5. **Watch the data allowance.** Task 87 also cut what the app
       downloads. Measured before and after on the real routes: 100
       waiting trades cost 3,022KB an answer, now 43KB, and a re-import
       downloads no chart bars at all for a trade already on file. Worth
       checking against his real usage, which I cannot see.
    6. **Test the laptop add-on** (task 86). Its own window has "Take a
       test picture now" and "Check for trades now". This has never been
       run for real.
    7. **Prove ONE REAL LIVE TRADE end to end** -- the fill arriving, the
       pairing, the minutes, the fee, the stock prices, the thirteen
       timeframes, Bar Replay, the setup and play read by the AI, and the
       picture attached. This is the only item that actually answers his
       question ("as long as the journal accurately imports my trades
       moving forward"). Everything else is a rehearsal.
    8. **Then the phone picture pipeline** (task 6) on that same trade.
    9. **Mark the journal against his broker** once more (Checks page),
       so the money is confirmed after all of the above has run.

    Only after all nine: task 55 (one journal across every device), task 8
    (backtesting), task 13 (the iPhone app). None of those should start
    while the basics above are unproven.

87. **"Stop the automatic catch-up asking for a full year and cut down how
    much the app downloads"** (his instruction, 2026-09-09).
    **Status: BUILT AND TESTED (32 browser checks, 22 on the real routes,
    measured before and after). Cannot be confirmed against his live usage
    while the service is suspended.**

    **The year.** Three places asked for 365 days flat. That number was
    itself a correction -- a hardcoded 90 had silently cut his journal off
    at mid-May while he had been trading since January. But a fixed number
    is wrong in BOTH directions, and a year would have pulled January and
    February back in on its own the first time the connection returned,
    undoing the decision he had just made in task 85. It now asks back to
    the oldest trade he actually holds, plus two days. An EMPTY journal is
    the one exception, because that is a recovery with nothing to protect.

    **The download.** The phone asks for the waiting queue every thirty
    seconds and the answer carried every trade WITH its chart bars.
    Measured on the real route: 100 waiting trades is 3,022KB an answer.
    Two changes, both optional on the wire so an app or a service that has
    not been updated keeps working exactly as before:
    - the list can be asked for WITHOUT the bars (43KB instead of
      3,022KB), each trade saying whether bars exist for it, and the bars
      fetched one trade at a time only where this app is going to KEEP
      them. During a re-import nearly every trade is already on file, so
      those bars were downloaded and thrown away -- that is now zero.
    - the list can be asked for a page at a time (25), so no single answer
      is large. It still empties the whole queue in one check.

    **And it uncovered something far worse, live since trades started
    carrying broker references.** A rebuild cites the same two fills as
    the trade it rebuilds -- that is what a rebuild is -- and the phantom
    protection refused any arrival sharing a pair BEFORE looking at the
    shape. So every catch-up was refused: a trade with no fee stayed
    without one, no stock price ever arrived, the timeframes were never
    measured, Bar Replay stayed empty, and "Reset & Re-import" did nothing
    at all. Silently. **Proven before it was fixed** -- a trade missing
    its fee, handed back with the fee, came away still missing it.
    Same fills and the same shape is the trade arriving again, which must
    land. Same fills and a DIFFERENT shape is the phantom, still refused.
    The shape tells them apart; the fills alone cannot.

85. **Past history: CLOSED at his instruction** (2026-09-09, his own
    words): *"Let's keep the journal where it is as far as trades
    imported. We don't need anything past March. Leave it where it is.
    This has been a headache importing trades from the past. As long as
    the journal accurately imports my trades moving forward (every single
    trade from entry to exit) then this is fine."*

    **Status: DECIDED. Do not propose importing older history again.**
    His journal holds the March-to-July file: 205 trades, 253 contracts,
    −$1,603.73 after fees. The January file exists and would take it to
    254 / 306 / −$1,100.73, and he has decided against it. That is his
    call and the totals are correct for what he chose to hold.

    Two consequences to keep in mind rather than act on:
    - The March-onward trades have no minutes, so they have no timeframe
      reading, no stock prices and no Bar Replay. Task 84 lets those fill
      in from the live connection when it returns. That is filling in
      blanks, not importing history, so it stays.
    - **The automatic history import asks for a YEAR.** Left as it is, it
      would bring January and February in by itself the moment the
      connection is back — which is exactly what he asked not to happen.
      Raised with him 2026-09-09; awaiting his answer on whether to limit
      it to "from now on only".

    Everything from here is about trades arriving correctly AS THEY
    HAPPEN, entry to exit. That is now the only import that matters.

86. **The laptop add-on is installed, pinned, and REACHING THE SERVICE**
    (2026-09-09, his own note: *"I just recently added the chrome browser
    extension to my laptop"*; confirmed by his own screenshot 2026-09-13).
    **Status: INSTALLED AND CONNECTED. A real capture still unproven.**

    Task 57 left it built, tested against 26 checks, and never once run in
    a real browser. His screenshot of its own status window settles three
    of the four unknowns at once: *"Last checked: 6s ago · Connected, no
    errors · Last check found 0 trade moment(s), captured 0."* So it is
    loaded, it is pinned where he can see it, it has the address and the
    key (a wrong key answers 403 and would have said so), and the service
    is answering it. Zero moments found is correct — he is not in a trade.

    **Still unproven:** that a picture it takes actually lands on a trade.
    That needs a real trade, or the "Run a test trade now" button.

    **How it was installed, recorded here so it is not asked again:**
    Chrome's extensions page → Developer mode → "Load unpacked" → the
    `browser-extension` folder. Confirmed by him 2026-09-13: *"I
    downloaded a folder of files and pointed Chrome at it."* He charts in
    a Chrome TAB, which is what the recorder captures — also confirmed
    2026-09-13, and the question task 57 left open.

    **IT DOES NOT UPDATE ITSELF.** This is the trap. His journal updates
    on its own because it is a website; the add-on is a folder of files
    sitting on his laptop, so everything shipped to it — the recording
    button included — reaches him only when he fetches the folder again
    and presses Reload. Anything built for the add-on has to be handed
    over with that step attached, or it is built and never arrives.

    **His settings survive a Reload but NOT a Remove.** Taking it out and
    putting it back clears the address and key, and it goes quiet with a
    plausible-looking status window. Always Reload in place where
    possible.

84. **"Will the journal automatically upload my times for entries and
    exits?"** (2026-09-09, his own words). **Status: FIXED AND TESTED
    (64 checks, including his own 254 real trades in both orders).**

    His broker's file has no time columns, so a trade read out of it leaves
    the minute he entered and the minute he left blank on purpose. He asked
    whether they fill in by themselves. The answer had to be worse than no.

    The same trade arriving from the live connection carries real minutes
    and his broker's own reference numbers for its two fills. Neither check
    that stops a trade being written down twice could recognise it as the
    trade already on file — the reference check compares the fills, and the
    file had to invent its own; the shape check includes both times, and one
    copy has none. **All 254 of his trades would have been written down a
    second time, fee and all, the moment the connection came back**, and the
    same thing in reverse if he imported the file on top of live trades.

    Now: a trade that came out of the file and has never met the live
    connection is compared on everything EXCEPT the minutes, one arrival to
    one saved copy, and the minutes are filled IN. Three trades that differ
    only in the minute stay three. His own money is never touched — a fee
    that disagrees is recorded, not applied.

    Also fixed alongside it: eight places asked "did this come from the
    broker?" by testing for the one source that existed before the file
    became an import path, so 205 of his trades were labelled "Added by
    hand", left out of the count of what is still filling in, and never
    asked for. One named test answers it now.

83. **"It never counted down to nothing"** (2026-09-08). **Status: FIXED
    AND TESTED (15 new checks, 3 outdated ones corrected).**

    Task 82 made `tradeIsStale` correctly say those four trades were short
    of a fee. **Nothing acted on it.** `maybeAutoRebuild` will not run
    unless a QUARTER of the journal is short, and four out of about three
    hundred is barely one percent — so it declined every time, and
    declined with the words "the trades are already up to date" while four
    of them plainly were not.

    I fixed the condition and never followed the chain to the thing that
    acts on it. That is the lesson, and it is now in CLAUDE.md.

    A countable list of blanks is a certainty, not a hunch: it now gets
    past the share threshold, the three-attempt cap and the half-day wait,
    bounded instead by each trade's own three tries. It still will not ask
    twice inside ten minutes, so a request cannot go out while the first
    is still working.

    **A second, worse bug found while testing this.**
    `noteRebuildOutcome` cleared the whole rebuild record to reset the
    attempt count — including the timestamp. That is what the ten-minute
    guard checks against, so with it gone the app could have asked the
    server for a full rebuild every thirty seconds as soon as those trades
    began filling in. It only surfaced because a test kept refusing to
    reproduce and I chased why instead of adjusting the test.

    Every decline now says which of three states it is: too small a share
    to rebuild the lot, asked three times with nothing coming back, or
    genuinely complete. The fee line likewise separates "still being
    worked out" from "Schwab could not give a fee, so it stays out for
    good" — because watching a number that will never move is the exact
    thing this line exists to prevent.

82. **Four trades stranded without a fee, and the cards drifting**
    (2026-09-08: *"FTFC and play performance fluctuate as well... Fees
    paid: says 4 trades left out. How long does it take for those trades
    to fill in?"*). **Status: BOTH FIXED AND TESTED (17 new checks).**

    **The honest answer to his question was "never", and that was my
    fault.** `tradeIsStale` checked `settled` BEFORE checking whether
    anything was missing. So a trade that had its one catch-up and still
    had no fee was sealed without one, permanently outside the after-fee
    total. The "one pass and finished" rule from task 73 created this.

    Finished now means COMPLETE: a blank outranks the flag, and a trade is
    only marked finished once it has what it needs — or has tried three
    times and nothing more is coming. Safe to retry in a way it was not
    before, because a catch-up can now only fill a blank and never change
    a figure already known.

    **And the cards.** The thirteen timeframes are read from the price at
    the moment he entered — a moment that is over and cannot change — so a
    second reading under the same rule has nothing new to say. But it was
    overwriting the first, which moved trades between buckets and made the
    FTFC and play cards look unstable. Now written only when there is no
    reading yet, or the rule version shows the rule itself was corrected.

    Also made the card's footnote honest: it said "Counted on 4 of your 4"
    while only 2 were in the rows, and said they were left out for having
    "no result yet" when the real reason is no after-fee figure.

81. **The net P&L was still moving — and freezing storage could never
    have stopped it** (his report, 2026-09-08: *"The net P&L is still
    fluctuating between app updates... I thought you fixed it before."*).
    **Status: ONE PROVEN CAUSE FIXED (11 checks). Whether it was the ONLY
    cause needs one figure from him, which the app now shows.**

    He was right, and my earlier fix was aimed one layer too low. Task 73
    settled the money at import and froze it, and that holds. But the
    headline total was never read from storage alone -- it was assembled
    as the page drew, and `realPnl` fell back to the BEFORE-fee profit for
    any trade whose fee was not known. So a total labelled "after fees"
    was a mixture of both, and every fee that later arrived moved it.

    Measured, not reasoned about: ten trades with three fees outstanding
    read **$290.76**, and **$286.80** once those fees landed. Nothing
    stored had changed between the two.

    Now: unknown stays unknown. A fee that IS known but whose after-fee
    figure was never written is worked out from two known numbers, which
    cannot drift. Everything else is excluded, and the screen says how
    many were left out and why -- so the same question is answerable at a
    glance instead of costing a round.

    Swept the grouped cards too: a trade with no after-fee figure is no
    longer counted into any setup, play or FTFC bucket carrying its
    before-fee profit.

    **What is NOT yet known:** whether he has any fee-less trades left at
    all. New imports always carry a fee -- proven on all 480 of his real
    fills in task 73 -- so the only candidates are old ones. The new line
    on the Home tab answers this directly: if it says nothing was left
    out, the cause is elsewhere and I look again.

80. **Paid market data: declined.** (2026-09-07: *"I don't want to pay
    for data from Alpaca."*) **Status: DECIDED. Do not raise again.**

    Alpaca charges $99/month to remove the 15-minute delay on the full
    consolidated tape. He has said no, and nothing depends on it -- every
    piece of task 79 runs on the free plan.

    What that means in practice, so it is not re-litigated later: a fresh
    trade is priced from the real-time single-exchange feed (a genuine
    print at the right second, from one venue), and improved once to the
    all-venues price fifteen minutes later. The residual error is a cent
    or two for those fifteen minutes, and nothing after that.

    Any future work on price accuracy stays inside the free tier.

79. **The real reason his newest trades read "approx."** (2026-09-07,
    after he asked how to be sure the market data always pulls exact
    data). **Status: BUILT AND TESTED (16 server checks, 15 app checks).
    Not yet confirmed against his live key.**

    He asked how to make sure the connection never silently stops
    answering. I offered three monitoring options. He pushed back and
    asked whether those were the only ones -- and he was right to, because
    monitoring was aimed at the wrong cause.

    **What was actually wrong:** every Alpaca request for a moment under
    15 minutes old was refused outright, on the strength of a comment in
    that same file. Checked against Alpaca's published terms instead: the
    15-minute delay applies to the FULL market tape. The free plan serves
    IEX in REAL TIME. So a trade closing five minutes ago -- most of his
    -- fell back to a Schwab candle up to a minute stale, while a genuine
    print at the right second sat there unused.

    **And a correction I had to make to myself.** I had called "capture
    the price live at the fill" the strongest option. It is not. Live
    capture gives the price a second or two AFTER the fill; the
    after-the-fact lookup finds the actual print at the right second. The
    historical answer is the more accurate one -- immediacy is not
    precision. Live capture was dropped from the plan entirely.

    **Built (his choice of 1 and 2):**
    1. A moment inside the delay window is asked of the real-time feed
       specifically, rather than refused. A restricted ask is excluded
       from teaching the cache which feed the key has, or it would corrupt
       the learned answer exactly as in task 68.
    2. Such a price is marked, and replaced ONCE by the all-venues price
       when the 15 minutes have passed. This is the only thing allowed to
       reopen a trade marked finished, it happens exactly once, and it can
       never touch a money figure -- tested by offering different money on
       the same pass and confirming every figure held.

    A stock price he set by hand still outranks the upgrade.

    **Left undone, and his to decide:** Alpaca charges $99/month to remove
    the delay entirely. My view is it is not worth it -- the free route
    gets within a cent or two -- but it is his money.

78. **"These percentages don't add up to 100%"** (his report,
    2026-09-06, on the FTFC & Play Performance card). **Status: FIXED AND
    TESTED (14 checks built on his own figures). Not seen on his phone.**

    45% trading with FTFC, 48% against, 49% no FTFC. Nothing was wrong
    with the arithmetic -- each is that group's OWN win rate, how many of
    THOSE trades won, and three separate rates have no reason to sum to
    anything. But three bare percentages stacked down a card read as a
    breakdown of a whole, and he read them that way. The presentation was
    the fault, not the number.

    Every grouped row now reads **"won 9 of 20 (45%)"** instead of "20
    trades - 45% win", which cannot be misread as a share. Swept through
    all five places the line appears -- the four FTFC rows, the per-play
    rows and the per-setup rows -- because the same line written five ways
    is how three cards asking one question happened. The note under the
    card now says outright that the lines are not shares and do not add to
    100%.

    **Rule kept: when he misreads a figure, check the presentation before
    defending the number.**

    **Worth him knowing, separately:** if those are his real figures, then
    trading WITH FTFC currently has his LOWEST win rate of the three. That
    is a finding, not a fault, and the card's verdict line compares money
    per trade rather than win rate, so the two can point different ways.

77. **"Bearish is green" on the trade cards** (his report, 2026-09-06:
    *"my most recent trades say FTFC bearish in green... it is confusing
    to the eye because it currently says Bearish and it is green when
    Bearish is actually red."*). **Status: FIXED AND TESTED (13 checks,
    colours read back from the rendered page). Not seen on his phone.**

    He was right, and the cause is worth keeping: the badge was coloured
    entirely by the JUDGEMENT -- green when he traded with the timeframes,
    amber when against. That was itself a fix he asked for, because he
    could not tell those two apart. But it meant the colour said one thing
    while the word said another, and a Short taken into a falling market
    -- exactly right -- read as "BEARISH" in green.

    Each piece of text is now coloured by what that text actually says:
    the direction word red when bearish and green when bullish, the "you
    went Short -- with it" line green or amber, the box itself neutral so
    no block of colour contradicts either. The tick and warning marks stay,
    so which side he took is still visible at a glance.

    Checked by reading the colours back off the rendered page in all four
    cases -- bearish with, bullish with, bearish against, bullish against
    -- so the word's colour can never again depend on whether he was right.

76. **Recording whether FTFC HELD to the exit.** **Status: PARKED at his
    request (2026-09-06: "No, maybe we can come back to that idea later").
    Do not raise again unless he brings it up.**

    Today the timeframes are measured once, at the entry, and never again
    -- so a trade that was in FTFC when he entered stays marked that way
    even if it flipped straight afterwards. He knows this now and is fine
    with it for the moment.

    If he ever wants it: it is a SECOND measurement at the exit timestamp,
    stored beside the entry one, never over it. The reading itself is the
    easy part -- `getFtfcForTrade` already takes any moment. The real
    questions are what it would put on his screen (which needs asking
    first) and that a flip mid-trade would be invisible to it anyway,
    since it would only compare two moments and not what happened between.

75. **"The journal should not be able to override my entries"** (his
    instruction, 2026-09-06, after asking how FTFC is decided so he could
    correct it). **Status: DONE AND TESTED (29 checks, including the real
    edit screen end to end). Not yet seen on his phone.**

    He asked how the journal decides FTFC so that he could correct it when
    it is wrong. Checking whether that correction would actually SURVIVE
    turned up that it would not: a trade corrected by hand to "no FTFC"
    came back as "FTFC, run of 6" after a single catch-up pass. Proven by
    running it, not reasoned about.

    His notes, screenshots and his own setup tag were already protected.
    The timeframes and the stock prices were not -- they had only ever
    been machine-written, and nobody had asked what happens once he can
    edit them too.

    Now: the moment he saves an edit, whatever he actually CHANGED is
    marked as his, and nothing writes over it again. Covers the thirteen
    timeframes (locked as one group, since tapping one changes the run,
    the direction and the list together), both stock prices, the stop, the
    setup, the play, and every money figure. Editing only a note claims
    nothing else, and a field he leaves blank is not claimed at all --
    otherwise a box he never looked at would be locked empty for ever.

    A trade he has never edited behaves exactly as before.

74. **The card he did not ask for** (2026-09-06: *"I dont need the has
    anything changed your numbers button. Everytime we update the app, you
    tend to add more buttons that are unnecessary. Let me know before you
    build out more buttons."*). **Status: REMOVED. The protection behind it
    is untouched.**

    Task 73 froze a trade's money and recorded any figure that came back
    different. That much was asked for. Then I built him a card to watch
    it with -- for something that should never happen, that he never asked
    to see, and whose meaning he would have had to learn. The protection
    was right; the card was mine.

    The card and its heading are gone from his screen. The refusal is
    still recorded on the trade, and now appears in the Details text,
    which is written to be sent to me and only opened when I ask. If it
    never fires, he never needs to know it exists.

    **Standing rule now in CLAUDE.md:** a new card, button, badge, row or
    toggle is a REQUEST, not a decision. Say what it would be and why, in
    one line, and wait -- unless he asked for it in words.

73. **"It should import one time accurately and one time only"** (his
    instruction, 2026-09-06, alongside: *"we need to make sure that moving
    forward there are no errors in how the numbers are accounted for"*).
    **Status: DONE AND MARKED AGAINST HIS OWN BROKER EXPORTS (23 checks on
    the import, 24 on the freeze, every other suite green). Not yet seen on
    his phone.**

    **Why his P&L kept moving.** `refreshTradeFacts` overwrote the fee and
    rebuilt the after-fee figure on every pass. So any time anything ran --
    a catch-up, a re-import, a new capability -- his totals could move. And
    `tradeIsStale` put every old trade back in the queue each time the
    server learned something new, so the passes never stopped.

    **What changed.** Money is settled once, at import, and frozen. Both
    prices, the size, the fee and the profit come straight from Schwab's
    fills when the trade is paired; nothing arriving later is a better
    source. An unknown figure may be filled in once; a known one is never
    touched; a genuine disagreement is recorded and shown on the Checks
    page under "Has Anything Changed Your Numbers?" rather than quietly
    applied. And a trade gets ONE catch-up pass, after which it is marked
    finished and never queued again, whatever the app learns later.

    **A real arithmetic fault found on the way.** A fee belongs to a FILL,
    not a contract. Splitting one across several closes as a rounded
    proportion did not add back up -- $1.00 over three contracts closed one
    at a time paid out 33+33+33 = 99 cents; $2.00 became $2.01. Now drawn
    down in whole cents with the last piece taking the exact remainder.

    **Proven end to end.** `tests/import-exact.js` pushes both of his real
    Schwab exports through the REAL matcher, in the batches a live sync
    uses, and compares against what his broker actually charged and paid:
    **$404.73 / -$1,100.73 / 306 contracts** and **$334.73 / -$1,603.73 /
    253 contracts**, every figure to the penny. Every trade comes out with
    a fee, an after-fee figure, both prices and a size; nothing is left
    open; no two trades share an identity.

    **Still open for him to decide:** whether a trade should get even that
    single catch-up pass. It cannot touch money now, so it cannot move a
    figure -- but if he wants imports to be strictly one-and-done with no
    second pass at all, that is one line.

72. **"How do we double check our work?"** (his own question,
    2026-09-06: *"Everytime we update the app the p&l changes. How do we
    double check our work to be sure that all of our numbers for the
    journal entries and input are accurate?"*). **Status: BUILT AND
    VERIFIED AGAINST BOTH HIS REAL SCHWAB EXPORTS (31 checks on the
    comparison, 15 driving it through the real screen). Not yet run by him
    on his own journal.**

    Every figure in the journal is worked out by this app, so the app
    checking itself proves nothing. The one number in this whole project
    that the code had no hand in is the file Schwab hands him. So the
    Checks page now has **"Check My Numbers Against Schwab"**: he picks
    that file, it is read in the browser (nothing is uploaded, nothing
    leaves the phone), and the journal is marked against it.

    It compares money after fees, money before fees, fees, and the number
    of contracts -- and then goes contract by contract and day by day,
    because two errors that cancel out leave the total looking almost
    right. That is not hypothetical: duplicated wins and duplicated losses
    once left his P&L within $15 of the truth while the win rate and the
    per-setup breakdown were badly wrong.

    **Marked against his real files.** Both exports read exactly: 480
    fills, **-$1,100.73** after fees, **$404.73** of fees, **306
    contracts**, 2 January to 23 July -- and a journal built by pairing
    his own fills matches all of it to the cent. Deliberate faults are all
    caught: a duplicated trade, a missing trade, a trade his broker has no
    record of, a wrong figure where the contracts still agree, and a fee
    not worked out yet (reported as unknown, never as zero). Trades
    outside the file's dates are set aside and said to be set aside, not
    marked wrong. A file that is not an export is refused with the reason.

    Cannot check entry and exit TIMES -- the export carries none. Said on
    screen rather than left for him to assume.

    **And the answer to his actual question.** The P&L moves for a
    legitimate reason and a gap:
    - Fees arriving late. A trade imported before the server could work
      the fee out has none; when a rebuild fills it in, the after-fee
      total moves. The number is becoming more correct, not drifting.
    - The gap: `refreshTradeFacts` updates the fee and recomputes the
      after-fee figure from the SAVED gross -- it never re-checks
      `optEntry`, `optExit`, `contracts` or `pnlDollar`. A price wrong at
      first import stays wrong for ever. **Not changed yet**: fixing it
      rewrites money figures in his journal, and the new check will show
      whether it actually matters on his data first.

71. **Three cards asking one question** (his own words, 2026-09-06:
    "play performance and Does alignment pay are basically the same
    question just expressed differently. Combine them."). **Status: DONE
    AND TESTED (21 checks in a real browser). Not seen on his phone.**

    He was right, and it was the second time the same merge was needed.
    "FTFC Timeframe Hit Rate" had already been folded into "Does
    Alignment Pay?" for showing the same split two ways. "Play
    Performance" was the third: it already broke every play down BY FTFC
    stance, and one of the three plays IS the FTFC Direction Play. So the
    Dashboard asked "does trading with FTFC pay?" twice on one screen,
    with different words each time.

    Now one card -- **FTFC & Play Performance**. The answer first, the
    four FTFC states under it, then the same trades cut by play.

    **And his wording, which matters more than the merge.** He does not
    read FTFC as something that "agreed with his direction"; he reads it
    as which side of it he traded. So: "Traded in the direction of FTFC"
    and "Traded in the opposite direction of FTFC", with "No FTFC either
    way" and "FTFC direction never recorded" kept as their own answers --
    the four states stay four.

    The words now live in ONE place (`FTFC_STANCE`), because the same
    distinction was being phrased three different ways on one screen --
    "agreed with your direction", "taken WITH the timeframes", "not with
    them" -- which is exactly how three cards asking one question happened
    in the first place. Swept through the Setup Performance card, the
    verdict sentence and the not-enough-trades-yet message as well.

    Left alone deliberately: the badge on each trade card still reads
    "you went Short — with it". It is space-constrained on a phone and the
    long phrasing would wrap badly. Worth revisiting if he wants it.

70. **The server's data allowance, and what was eating it** (found
    2026-09-05 from his Render warning email at 70% of 5GB). **Status:
    FIXED AND TESTED (10 checks, measured before and after). Not confirmed
    against his live usage, which I cannot see.**

    Every thirty seconds the app is open it asks the server for trades
    waiting to be imported, and that answer carries every one of them
    WITH its chart bars. Measured: 8KB a trade, 161KB for twenty, 2.5MB
    for three hundred.

    That is fine if the queue empties. It did not always. Three ways out
    of the import loop and only two of them told the server "I have taken
    this":
    - a trade already in his journal (what a delete that failed to land
      leaves behind -- the comment in the code named that exact case and
      then did nothing about it)
    - a duplicate of a trade already claimed earlier in the same batch

    Both just moved on, so those trades sat in the queue and were re-sent
    on every check from then on. Measured at 160KB a poll for twenty stuck
    trades -- about 19MB an hour with the app open, for ever.

    A second, smaller one: two checks overlapping both downloaded the
    whole queue, because the first one's deletes had not landed when the
    second asked. Measured as a full extra 153KB payload on every reopen.

    Fixed: every exit from the loop clears the server's copy, and a check
    refuses to start while one is already running. Measured after: the
    queue is carried once and then costs nothing (161KB, 0, 0, 0) in all
    three cases, including twenty copies of the same trade.

    **What I could not determine:** how much of his 3.5GB this actually
    accounts for. I cannot see his usage. What is certain is that the leak
    was real, unbounded, and is now closed.

    **If the allowance does run out** the server stops answering, which
    means trades stop importing on their own. The free tier resets
    monthly. Adding a card keeps the free tier and charges only for
    overage ($15 per 100GB); nothing needs deciding until we see whether
    usage flattens now.

69. **Bar Replay had never worked on Alpaca data, and the reason was a
    shape, not a feed** (found 2026-09-05 from his fourth replay run).
    **Status: FIXED AND TESTED (28 new server checks, 10 new app checks,
    every existing suite re-run green). Not confirmed on his phone.**

    His run scored 15 of 15 with Bar Replay the only cross, saying:
    "Alpaca does have 36 bars for those minutes, so the fault is in how
    the replay asks for them." That message was exactly right and my two
    previous diagnoses (tasks 67 and 68, both real bugs) were both aimed
    at the wrong thing.

    The replay builder had two ways out. When Schwab answered it returned
    a labelled package -- the bars, plus which bar the entry sits on and
    which the exit does. When Alpaca answered it returned a BARE LIST of
    bars. Everything that reads it asks for the candles inside the
    package. A bare list has none. Proven by running the real code down
    both paths: 36 bars in, and what the caller reads is zero.

    **This is bigger than the replay chart.** The setup reading takes the
    last fifteen candles off that same package, so every Alpaca-served
    trade was read by the AI **with no chart at all** -- its combo and
    play answers on those trades were made blind. And the app's own
    "is this trade finished?" count scored the bare list as present, so
    nothing ever came back to fix them; he would have had to press a
    button he was never told about.

    Fixed so every path returns one shape. An empty answer is no longer a
    bare nothing either: it carries the reason, in plain words, saying
    which part was asked and what it said -- Alpaca refusing, Alpaca
    having nothing, Schwab refusing and Schwab having nothing are now four
    different answers rather than one silence. The app shows that reason
    instead of guessing at a cause, and a trade still holding the old
    unreadable shape marks itself as needing measuring again, so it heals
    without him doing anything.

    A sweep of every backend file for the same fault -- a function whose
    different exits hand back different shapes -- found no others where a
    caller could receive something truthy that lacks the key it reads.

    **Two rules came out of it,** both now in CLAUDE.md: a function with
    more than one way out returns the same shape from all of them, judged
    by what the CALLER receives; and a test must store and read things the
    way the real code does. `rebuild-memory.js` wrapped the answer itself,
    exactly as the real caller failed to, so it passed for the whole time
    the feature was broken and only failed once the bug was fixed.

    **And the working rule he asked for.** In his words: *"Everytime we
    have an error it takes Claude code maybe the 2nd or 3rd time to code
    it whereas when the error comes back it'll let you know exactly which
    part was the error... Why don't you write that in code to begin
    with?"* He is right, and this is the proof: three rounds, two wrong
    causes, and the thing that settled it was the one message that named
    which part came up empty. Now working rule 7 in CLAUDE.md.

68. **The fallback was thrown away the moment one answer worked**
    (found 2026-09-05 from his own screenshot). **Status: FIXED AND
    TESTED (24 checks in `tests/alpaca-feed.js`, including a direct
    replay of his exact sequence). Not confirmed against his live key.**

    Task 67 taught Alpaca to ask for the better market feed and fall back
    to the free one. It then REMEMBERED which worked -- and the memory
    was written as `feedInUse ? [feedInUse] : ['sip','iex']`, so once a
    feed was learned it became the only one ever tried again. The
    fallback existed exactly once.

    That is precisely what his last run showed. The stock price comes
    from Alpaca's TRADES data, which his key IS allowed on the better
    feed -- so the price arrived marked "from Alpaca, exact" and the
    better feed was written down as the answer. Chart bars come from a
    different data set his key is NOT allowed on the better feed, and
    every request for them was then refused with nothing left to try.
    Result: everything else on the card correct, Bar Replay empty.

    Proven, not inferred. The diagnostic added in task 66 reported
    "Alpaca does have 108 bars for those minutes, so the fault is in how
    the replay asks for them", and running the real replay code against
    a stand-in Alpaca returned all 108 -- which ruled out the replay
    itself and left only the request.

    Now the learned feed is tried FIRST and the others stay behind it as
    fallbacks, and a refusal corrects the remembered answer downward.

    **The rule: remembering which option worked must never delete the
    others.** A cache of "the answer" is only safe when every caller asks
    the same question -- here two different data sets shared one memory,
    and the first one to succeed silently spoke for both.

67. **Alpaca said connected and delivered nothing** (found 2026-09-04
    from his own screenshot). **Status: FIXED AND TESTED (18 new checks).
    Not confirmed against his live key.**

    His Connection settings read "Alpaca is connected (key ending QY5H)"
    and his February trade still replayed with no candles. Both true.

    Every Alpaca request hardcoded `feed: 'sip'` -- the PAID consolidated
    tape. A free key is refused it. The file contradicts itself in plain
    sight: the comment above the delay constant says "Alpaca's FREE PLAN
    serves full-market history", and forty lines below three requests
    demand the paid feed. **Two settings that contradict each other in one
    file mean one of them has never been exercised.**

    The refusal was caught, logged where nobody reads it, and returned as
    null -- so Alpaca contributed nothing at all while reporting itself
    connected. No candles, no exact prices.

    Now it asks for the better feed, falls back to the one the key has,
    remembers which worked, and REPORTS the downgrade so it can never be
    silent again. A real failure is still a failure.

    **This likely explains a long trail of things:** the "approx." prices
    he reported for weeks, empty replays on older trades, and why task 43
    (Alpaca never actually being used) did not fully fix it -- that fixed
    the GATE, this fixes the request the gate let through.

66. **What his first real replay found** (2026-09-04, run on his laptop
    against a SPY Short from 2026-02-26). **Status: FIXED AND TESTED
    (59 server checks, 50 app checks). The run itself is the first real
    evidence any of this works.**

    It ran, and 12 of 14 answers came back correct -- the dates, times,
    direction, size, both prices, the FEE worked back out of the cash,
    profit before and after, and win/loss all matched his file. That is
    the first end-to-end proof of those components on real data.

    Four things came out of it, two of them my faults:

    - **Raw machine text reached his screen** -- "Request failed with
      status code 429" -- which CLAUDE.md bans outright, and which only
      means the free AI tier is out of allowance. Every step failure now
      goes through a plain-words translator, and a spent allowance is its
      own answer rather than a failure.
    - **Old trades were marked down for an empty market.** A February
      trade has no minute data without Alpaca, so the replay candles step
      now says how old the trade is and why, and only fails when Alpaca
      IS connected.
    - **"Timeframes agreed: got yes, should be no" was wrong of me.** The
      saved reading is the app's own earlier answer, measured under the
      rule corrected in task 47. A difference there is expected. Marked
      as an uncounted consistency line that says so.
    - **Bar Replay candles expected "some" unconditionally**, so a trade
      with none on file either was marked wrong. Now compared against
      what the trade actually has.

    **Still open from this run:** whether Alpaca is actually connected on
    his server. Everything old failing for want of minute data points at
    it, and the Checks page can answer it.

65. **Replay one of his own real trades, blind** (his correction and his
    decision, 2026-09-04: pick one at random).
    **Status: BUILT AND TESTED (37 server checks, 31 app checks). Not run
    against his real journal or the live services.**

    Task 64 was built backwards and he said so: making the journal find a
    setup and then asking it what the setup was is marking its own
    homework. Going back over it found two concrete faults -- the trade
    DIRECTION was derived from the found setup and then handed to the AI
    in its prompt, and the finder read 5-minute bars while the AI reads
    fifteen one-minute candles, so it could grade the AI against a chart
    it never saw.

    What he actually wanted: a trade that arrives exactly as if he had
    placed it at Schwab, with the journal working everything else out
    blind, and every answer marked.

    One of his own trades is picked AT RANDOM and stripped back to the
    bare facts Schwab provides -- contract, the two instants, the two
    fill prices, size, cash. The server rebuilds Schwab-shaped
    transactions and runs the REAL extraction, matcher and enrichment.
    The app marks the answers, because the app is where the answers live.

    Running the real extraction is what makes the dates/times and the
    fees genuinely testable: the Eastern times are re-derived from the raw
    instant (checked summer, winter, and a late trade that must not roll
    onto the next day), and the fee is worked back OUT of the cash rather
    than sent in.

    **The setup is only marked against one HE tagged.** The AI writes a
    confidence alongside its own guesses; a setup he picked by hand has
    none, so the two are distinguishable. Marking the AI against its own
    earlier answer would prove nothing, and the card says so plainly when
    that is the case.

    **Still cannot be tested this way:** the chart picture and the video.
    They capture a live screen at the moment of the fill, and a trade from
    July cannot be photographed now. Those stay the separate live
    rehearsal.

64. **The rehearsal must always land on a REAL setup** (his own fix,
    2026-09-02: "wherever the journal gets this test trade from, it needs
    to always present a setup (not a made-up setup)").
    **Status: BUILT AND TESTED (12 + 70 + 58 checks). Not run against
    the live market data.**

    A random minute may have no setup, which left the reading step nothing
    to read. He asked for the test trade to be SOURCED from a real setup
    so every capability has real work to do -- he is not trying to
    categorise whether a setup was found, he wants one guaranteed present.

    The journal already knows how to find his setups: the backtester's
    own detectors number the bars and match all nine combos. findRecentSetup
    reuses those exact detectors to scan recent candles for an actual
    occurrence, and the full test now anchors the trade there by default
    -- his ticker first, then the other of SPY/IWM, the freshest match
    winning. The candles come from the same source the enrichment reads
    (Alpaca if connected, else Schwab), so a setup found is one whose
    surrounding data still exists for the timeframes and replay.

    The card leads with "Tested on a real 2-1-2 Continuation (5m)". Pinning
    an exact time still overrides this, for when he wants a specific trade
    he took.

63. **A rehearsal at a random minute must not call an empty market a
    failure** (he spotted this 2026-09-02 after running a full test).
    **Status: BUILT AND TESTED (59 + 54 + 57 checks). Not run against
    the live AI.**

    The full test judged the setup-reading step as FAILED whenever the AI
    did not name a combo. But at a random minute there may simply be no
    setup, and the AI honestly saying so is the transfer WORKING --
    candles in, a real structured answer back. The test was calling an
    empty market a fault, which would have had him chasing a bug that was
    not there.

    The reader collapsed two outcomes into one: "reached the AI, not
    confident" and "could not reach the AI at all". Those are now told
    apart. The setup step ends three ways: could not reach (a real
    failure, named as one), reached and confident (shows the combo),
    reached with no setup here (a pass, flagged "worked, nothing to
    show", said plainly to be a real answer and not a fault, with a nudge
    to pick a time he knows had a setup). On his screen the last one is a
    gold dash, never a red cross.

    The rule underneath: the test asks whether the INFORMATION
    transferred, not whether a setup happened to exist. A step that needs
    a setup to exist before it can pass was asking the wrong question.

62. **Picking the day and time for a rehearsed trade** (asked for
    2026-09-02: "am I able to pick a specific date and a random time").
    **Status: BUILT AND TESTED (54 server checks, 48 app checks). Never
    run against the live services.**

    The rehearsal was fixed to the most recent weekday at 10:30 for 22
    minutes on SPY. He can now pick the day, the time it opened, how many
    minutes it ran, the ticker and Long or Short -- or leave all of it
    alone and get exactly what it did before.

    This is what makes the rehearsal worth more than a smoke test: on a
    day he actually traded he can see whether the app reads the setup the
    way HE read it.

    Everything he chooses is checked BEFORE anything is fetched, so a bad
    choice is one sentence he can act on rather than two steps failing
    confusingly later. Proven directly: a bad time reaches none of the
    outside services at all.

    Awkward but allowed choices warn instead of refusing -- a weekend, a
    time outside market hours, a trade running past the close, and above
    all a day older than about thirty days, where Schwab has thrown the
    minute data away. That last one says plainly it is NOT a fault,
    because otherwise two empty steps look like a broken app rather than
    an empty market.

    Short builds a put and Long a call, the same rule his real trades
    follow.

61. **A test that runs a whole trade through everything** (asked for
    2026-09-01, clarifying what he had meant by a test trade button).
    **Status: BUILT AND TESTED (50 server checks, 30 app checks). Never
    run against the live Schwab, Alpaca or AI services -- which is
    exactly what it exists to find out.**

    The picture rehearsal built earlier only proved the camera worked.
    He wanted a rehearsal that samples a trade from beginning to end and
    fills in the trade information itself -- the strategy, the dates,
    the times -- so every capability gets exercised at once.

    Two synthetic fills, a buy to open and a sell to close on a recent
    real trading session, pushed through the SAME matcher and the SAME
    enrichment a genuine Schwab fill goes through. Nine steps, each
    reporting for itself: reach Schwab, find where SPY was, pair the buy
    with the sell, work out the money, price the stock at both ends,
    measure the 13 timeframes, load the replay candles, read the setup
    with AI, work out the stop.

    **One failing step never stops the ones after it.** The value is
    finding out WHICH parts work. A lapsed Schwab sign-in still leaves
    the pairing and the money proven, because those need nothing from
    outside.

    **It calls the real steps, never a copy.** Every enrichment step was
    exported for this rather than reimplemented, and that immediately
    earned its keep: the real matcher reads `state.pending` as well as
    `state.openLegs`, which a hand-written stand-in would have hidden.

    **It cannot reach his journal.** The server writes nothing at all --
    no trade store, no pending list, no lastProcessedIds -- and the app
    keeps the result in its OWN place in storage rather than filtering
    it out of the journal. Thirty-three different places read the
    journal, and a rule that depends on all thirty-three remembering to
    exclude something is a rule that will be broken. Checked directly:
    his P&L, win rate and trade count do not move, and his journal holds
    exactly his own trades afterwards.

60. **A middle picture, with a slot of its own** (asked for 2026-09-01:
    "We should build out a slot for a middle picture").
    **Status: BUILT AND TESTED (21 checks in a real browser). Never run
    on a real trade.**

    A trade held past fifteen minutes gets a picture from the middle of
    it. There was nowhere to put one -- a trade had exactly two picture
    slots -- AND the fifteen-minute moment was stamped with the ENTRY
    time, so that picture would have been filed as the entry one and
    quietly replaced the real beginning with a shot taken fifteen
    minutes later. A picture labelled "entry" showing something else.

    Now: a third slot on every trade, a third box on the trade form, the
    moment stamped with the fifteen-minute mark, and matching that only
    offers the middle slot on a trade that actually ran past it with
    room to spare -- on a trade that closed around the fifteen-minute
    mark the close and the middle are the same moment, and the close is
    the one that means something.

    **Correction on the record:** I described the beginning picture as
    missing on the laptop too. It is not -- the add-on photographs the
    opening moment. It is missing on the PHONE, where the opening
    notification starts a recording rather than taking a picture, and
    that recording is discarded at fifteen minutes if the trade is still
    open. He was right and I was wrong.

    **Still open:** the phone path should keep a still from the start of
    a long trade before the recording is discarded. Not built.

59. **"Run a test trade now"** (asked for 2026-09-01, replacing the test
    picture button I had built the day before). **Status: BUILT AND
    TESTED (18 server checks, 26 add-on checks, 21 app checks). Never
    run in a real browser.**

    His idea and a better one: a single test picture proved the path
    worked but not that the app reacts to a trade properly. The button
    now rehearses a WHOLE trade -- the three moments a real one produces,
    ninety seconds apart -- and the pictures appear on the Checks page
    labelled Opening, Middle and Close, with a button that removes every
    trace.

    Nothing a rehearsal produces can reach his journal. The mark travels
    from the queued moment, through the upload, to the app, which files
    test pictures somewhere else entirely and never attaches one to a
    trade. Tested directly, including that a REAL moment does not carry
    the mark -- otherwise the mark would mean nothing.

    No timers on the server: each moment carries the time it belongs to
    and is captured when that time arrives, so it survives a restart.

58. **A phone buzz before the Schwab sign-in runs out** (asked for and
    confirmed 2026-09-01: "Yes for the phone buzz on day 6").
    **Status: BUILT AND TESTED (54 checks). Not confirmed on his phone --
    needs a live alert to actually arrive.**

    Three per sign-in, each sent at most once: a day left, six hours
    left, and run out. The record of what has gone out is stored against
    the sign-in it belongs to, so signing in again resets it with nothing
    to clear by hand. A later reminder marks the gentler ones as spent,
    so a server that was down through day 6 sends "runs out today" rather
    than following up with "runs out tomorrow" an hour before it dies.

    It has its own attempt and its own catch inside the scheduled check:
    it must not be skipped because collecting trades failed, least of all
    when the reason collecting trades failed IS the sign-in having run
    out. There is a test for exactly that.

    Falls back to the notification name already set for closed trades, so
    it works with the setup he has -- a reminder that needs a new setting
    added before it works is a reminder that never arrives.

    **Depends on Pushcut being switched on at his end**, which has never
    been confirmed working. If his phone stays quiet, that is the first
    thing to check, not this.

57. **The laptop add-on, made ready to install** (2026-09-01, he asked
    "what else is needed from me"). **Status: FIXED AND TESTED (26 new
    checks). Still never run in a real browser.**

    Read the whole thing before touching it, per the rule about full
    review over one-at-a-time patching. Four real problems, all fixed:

    - **A picture of the wrong moment could be attached, silently.** The
      server holds a trade moment for twenty minutes. If the browser was
      CLOSED when the trade happened and opened ten minutes later, the
      add-on would photograph whatever was on screen and stamp it with
      the trade's time -- attaching an unrelated picture that looks
      entirely real. It now skips anything older than three minutes (it
      checks every minute, so older means nobody was there) and clears
      it so it is not retried. A missing picture is recoverable; a wrong
      one is not.
    - **The queue of trade moments grew without limit.** Records expire
      after twenty minutes but their ids stayed on the pending list for
      ever, so every check dragged the whole history along. Swept as
      found, trimmed as written, and at most 200 read per check.
    - **A failure was counted but invisible.** Failed captures were
      logged where nobody would read them; the small status window said
      nothing. It now says how many could not be sent, and what to
      check.
    - **Error text from the server was dropped straight into the status
      window**, which could break the one display that explains what went
      wrong. Escaped.

    **Added: two buttons in the status window** -- "Take a test picture
    now" and "Check for trades now". Without these the only way to find
    out whether the whole path works is to place a real trade and hope.
    The test picture is stamped with the current moment rather than a
    trade's, so it deliberately attaches to nothing.

    **Still needs from him:** which browser he uses (Chrome, Edge or
    Brave -- not Safari or Firefox), whether he charts in a browser tab
    at all, and then fifteen minutes to install it.

56. **The Schwab sign-in reminder, on the first screen he sees**
    (asked for 2026-09-01). **Status: BUILT AND TESTED (39 checks in a
    real browser at phone size). Not confirmed on his phone.**

    Schwab hands out a sign-in that dies after exactly seven days and
    cannot be extended. When it dies, trades simply stop arriving and
    nothing else goes wrong -- the worst possible failure, because it
    looks like a quiet week. He spent weeks being told "Schwab had
    nothing new" when nothing could reach Schwab at all.

    The warning already existed, but only on the Journal tab, which he
    has no reason to open. It now sits at the top of the Home tab in
    three states, drawn from what the server says it can actually do
    with Schwab (not from whether the app can reach the server):
    - **more than 2 days left** -- one quiet line, no button, and a small
      "Sign in again now" link so the way in is always there
    - **under 2 days** -- gold, with the button, and it says trades keep
      arriving until then so he does not think something is broken
    - **run out, or Schwab refused the server outright** -- red, with the
      button, and it says the journal is safe

    Time left is always rounded DOWN, so 40 hours reads as "1 day" -- he
    signs in early rather than late. An unknown countdown invents
    nothing, an unreachable server shows nothing at all rather than a
    guess, and the reminder has its own attempt and its own catch so it
    can never take the rest of the Home tab down with it. It re-checks
    when he comes back to the app, which is how it clears itself the
    moment he has signed in.

    **Left open:** the sign-in still has to be done by hand every week.
    Nothing can change that -- it is Schwab's rule, not the app's.

55. **One journal across every device** (asked for 2026-08-31).
    **Status: NOT STARTED — he asked to be reminded about this, and said
    it is important to him. Needs a proposal before any building.**

    Trades are kept in the browser, so every device has its own separate
    journal. On the day he raised it his phone held 304 trades and his
    MacBook held 15. Nothing had been lost — they simply do not travel.

    He found this out by opening the app on his laptop and seeing a
    journal that looked almost empty. That is exactly the kind of thing
    that makes him think his trades have gone, and he has had that scare
    before (see task 24 — a journal holding 233 trades that displayed as
    a blank page).

    **What it would involve** — to be put to him in plain terms BEFORE
    any of it is built, because it changes where his trades actually
    live:
    - his journal kept on the server rather than only in the browser
    - every device reading and writing the same copy
    - deciding what happens when two devices disagree (he edits a note on
      his phone while the laptop still has the old one)
    - his own work — notes, screenshots, his own setup and stop — must
      survive every one of those paths, the same rule as a rebuild
    - what happens with no signal: the app must still work offline and
      catch up afterwards, or it is worse than what he has now

    **Do not start this quietly.** It is the most consequential change
    left on this list.

54. **The setup reading never worked because the phone was made to wait**
    (2026-08-31). **Status: BUILT AND TESTED (12 new server checks, app
    suites re-run). Not confirmed on his phone.**

    His Checks page, now reporting honestly, settled it: the server was
    UP (76 minutes, 197 MB, no failures), on the CORRECT code version,
    and the request had already been trimmed to 2 KB. Every explanation I
    had been working from was ruled out.

    **What was left was the wait.** The app asked the server to read a
    trade, and the server called the AI and answered only when the AI came
    back — ten or twenty seconds on a good day, past a minute once its
    retries are counted. A phone will not hold a connection open that
    long, especially with the screen off. So every request failed, and not
    one of his 304 trades was ever read. It was never the size of what was
    sent; it was how long he was made to wait for the answer.

    **The phone no longer waits.** It hands the trade over and is answered
    at once; the server thinks in its own time and the app picks the
    answers up on the checking it already does. Measured: answered in
    under 800 ms while the AI took 3 seconds.

    **Also from the same screen — real progress.** The re-measure had
    worked: trades waiting fell from 304 to 28, and the number where the
    timeframes agreed moved from 227 to 259 under the corrected rule.

    **Worth recording about how I worked:** I guessed three times — an
    oversized request, an old server build, a memory restart — and all
    three were wrong. What settled it was a diagnostic that reported
    honestly, leaving only the thing I had not ruled out.

53. **My own diagnostic was lying, and I nearly believed it**
    (2026-08-31). **Status: BUILT AND TESTED (12 new browser checks plus
    every suite in both repos re-run).**

    He opened the Details block. It read "server up 0m · mem ?MB peak
    ?MB". I took that as evidence his server was running old code and was
    a sentence away from telling him so.

    **It was a bug in my own display.** The details were being built while
    the health check was still in flight, so those figures were never
    anything but blanks — whatever his server had actually said. A
    diagnostic that lies is worse than no diagnostic, and I nearly used it
    to tell him something untrue about his own setup.

    Fixed: the details now wait for the check, and say "not checked yet"
    rather than printing zeros.

    **And the real question it raised is now answerable.** There was no
    way to tell whether the server had actually picked up the corrected
    timeframe rule — so the phone could ask for a re-measure for ever
    that could never satisfy it. The server now reports which rule it
    measures with, the app compares, and when they disagree he is told
    "waiting on an update" in his own words while the pointless
    re-measure is declined with a recorded reason.

    A server that does not report the field at all is treated as
    UNKNOWN, not behind — treating silence as "behind" would have blocked
    the re-measure permanently with no way out.

    **What is still unresolved:** the setup reading still failed at 2:08
    PM with the same connection error, after the smaller-request fix went
    out. So that fix was not the cause, or not the whole cause. The
    details will now show what the server really is, which is the next
    thing needed.

52. **The Checks page was written for me, not for him** (2026-08-31).
    **Status: BUILT AND TESTED (28 new browser checks plus every app suite
    re-run). Not confirmed on his phone.**

    He said it plainly: he does not know what the coloured boxes are for,
    the app should be simple and automatic, and it should not contain
    writing that explains its own technical workings. He was right on
    every count — I had turned his Checks page into a diagnostics console
    for my own benefit: three coloured boxes at once, memory figures,
    server uptime, and the server's raw error text on his screen.

    **Now:** one line at the top saying where he stands — up to date,
    catching up, or stuck — and nothing else. The list beneath it is one
    short sentence per item instead of a paragraph. The Journal tab's
    status line no longer mentions rebuilds, attempts or responsiveness.

    **The technical detail still exists**, because I need it to fix
    things, but it sits behind a "Details" tap he only opens when asked,
    and it is written to be sent to me rather than read by him.

    A rule has gone into CLAUDE.md so this does not creep back: the words
    server, memory, MB, uptime, rebuild, attempt, cooldown and any raw
    error text may not appear on his screen, and anything that breaks
    that is a bug like any other.

51. **What his Checks page actually said, and what it led to**
    (2026-08-31). **Status: BUILT AND TESTED (7 new browser checks plus
    every app suite re-run). Not confirmed on his phone.**

    The diagnosis page did its job on the first try. It reported:
    - server up 10 hours, 325 MB in use, 443 MB peak — the memory work
      held
    - 304 of 304 trades waiting to be measured, and **"it has not been
      asked yet"**
    - the setup reading failing with **"Could not reach the server: Load
      failed"**

    **Two real faults came straight out of that.**

    **The requests were far too big.** Classification posted the WHOLE
    trade. Since Alpaca began working, every trade carries up to 1,200
    replay candles — and the classifier reads the last fifteen. Measured
    at 99 KB sent where 2 KB was needed; a batch of twenty pushed nearly
    2 MB up from his phone. "Load failed" is what Safari says when a
    request like that does not survive a mobile connection. Now trimmed
    to what the server actually reads, screenshots kept.

    **The rebuild was never even considered.** It ran after collecting
    new trades, inside the same try. His phone was failing to reach the
    server — so the collection threw, everything after it was skipped,
    and the rebuild was never reached. It has its own attempt and its own
    catch now.

    **And every refusal now names itself.** "It has not been asked yet"
    told him the symptom and hid the cause. Each way out of the rebuild
    check records its reason — already rebuilding, already tried three
    times, waiting out the cooldown, nothing to do — and the page prints
    it.

50. **The app now says why nothing is happening** (2026-08-31).
    **Status: BUILT AND TESTED (12 new browser checks plus every app suite
    re-run). The underlying AI failure is NOT yet diagnosed — this is what
    makes it visible.**

    He sent the Dashboard again: the two cards were correctly merged, but
    the alignment figures were still 174 / 53 / 77, and the setup reading
    read "0 of 20 looked at".

    **What that "0 of 20" actually meant.** The progress figure only moved
    on a successful read. So twenty requests failing one after another
    displayed as "0 of 20" indefinitely, with nothing anywhere saying a
    single one had failed. He was looking directly at a broken thing and
    the only symptom available to him was a number that would not move.
    Every trade in his journal still showing "Unclassified" is the same
    fact from the other side — this is not a regression, they have never
    been classified, and now we can find out why.

    Three changes, none of them a guess about the cause:
    - a failed read counts as progress through the list, so a failing run
      no longer looks like a stalled one
    - the server's OWN words are captured and shown, instead of a silent
      `return 'error'`
    - the Checks page gained a section that names what is outstanding,
      when it was last attempted, what came back, and a button to force
      the re-measure when the automatic path has not managed it

    **What is still unknown:** why every AI read is failing on his server.
    This environment cannot reach it and cannot call Gemini, so it cannot
    be diagnosed from here — which is exactly why the reason now has to
    reach his screen.

49. **Why his numbers did not change, and one card instead of two**
    (2026-08-31). **Status: BUILT AND TESTED (3 new browser checks on the
    cause, plus every app suite re-run). Not confirmed on his phone.**

    He said the numbers were still the same. They were, and this is why.

    **The re-measure was refused in silence.** The timeframe reading was
    corrected and every trade needed measuring again — but the app allows
    only three automatic rebuilds and only one every twelve hours, and
    BOTH had already been spent earlier the same day on unrelated
    rebuilds. So the one that actually mattered was turned down, quietly,
    and he saw exactly what he saw before.

    Those two limits exist to stop a guess — "these trades look short of
    something" — running in circles. A corrected rule is not a guess; it
    is a definite, one-off reason. The record of past rebuilds now says
    which version of the rule it belongs to, and a new version gets one
    fresh attempt straight away. After that the ordinary limits apply
    again, so it still cannot loop.

    **Two cards became one.** "FTFC Timeframe Hit Rate" broke the trades
    into the same three groups as "Does Alignment Pay?", showing two of
    the same four columns — and it counted a win by the price move while
    the other counts the money that actually arrived, so a trade whose
    fees turned a small win into a small loss showed as a win on one card
    and a loss on the other. Now one card, counting the money.

48. **The re-measure ran the server out of memory, and this is what was
    doing it** (2026-08-31). **Status: BUILT AND TESTED (6 new measured
    server checks, every suite in both repos re-run). Not verified on the
    live server.**

    He forwarded another "exceeded its memory limit" alert, sent the
    moment the re-measure from task 47 started. Measured by running the
    real rebuild over 304 trades and watching the process:

    | | peak memory | time |
    |---|---|---|
    | before | 595 MB | 633 seconds |
    | after | 110 MB | 4 seconds |

    It was over the limit inside the FIRST batch of twenty-five trades.

    **What was doing it.** Not anything being kept — anything being
    churned. Reading the timeframes built a brand-new date formatter for
    every single candle, roughly 23,000 per trade, and each of the eight
    intraday timeframes scanned the whole candle list again to find the
    entry day. Across one batch that threw away 476 MB while only ever
    holding 27 MB — and a program never gives that memory back to the
    machine, so the hosting company sees the peak and restarts it.

    Two more reductions found while in there: the reading was fetching
    four sets of minute data covering ten days each, when one set over
    two days answers all eight intraday timeframes; and a replay had no
    ceiling, so the position held from 24 June to 23 July was pulling
    28,000 one-minute candles. A replay now steps up to a bigger candle
    for a longer hold and stays under 1,200 bars, and the whole journal
    as stored dropped from 11 MB to 3 MB.

    **The lesson worth keeping:** three rounds of reasoning about what
    looked heavy found nothing. Instrumenting each step and printing the
    memory found it in one run.

47. **The alignment figures were measured with hindsight** (2026-08-30).
    **Status: BUILT AND TESTED (24 new server checks, 4 new app checks,
    every suite in both repos re-run). HIS NUMBERS WILL CHANGE.**

    He asked how we can be sure the "Does Alignment Pay?" figures are
    accurate. They were not. Two faults, both proven by running the real
    code against made-up price data where the right answer is known.

    **It used price action from after the trade.** A timeframe was called
    bullish if its candle finished above where it started — using the
    candle the entry fell inside. So "was the daily bullish when I
    entered at 12:32?" was answered with the day's four-o'clock close,
    and the monthly with the close weeks later. Shown plainly: a day that
    opened at 100, was trading at 101.8 when he entered, and closed at 98
    was reported BEARISH at entry. It was bullish at that moment. This
    flatters alignment, because part of what it "predicted" had already
    happened by the time it was measured.

    **The built-up timeframes were not timeframes.** 3m, 1H, 2H, 4H, 3M
    and 6M were made by taking candles N at a time from a list, so a
    "4-hour bar" could open on Thursday afternoon and close on Friday
    morning, straight across the night. Shown with real grouping output.

    Together these meant six of the thirteen timeframes answered a
    different question from the other seven, and a "run of four in a row"
    could be four different questions.

    **One rule now, for all thirteen:** the price at the moment he
    entered, against the open of the bar forming at that moment — which
    is what The Strat means — and never anything later than the fill.
    Intraday bars start when the session starts; quarters and half-years
    follow the calendar. The price used is the actual trade that printed
    at his fill second when Alpaca can supply it, otherwise the last
    minute that had finished.

    **He must be told his numbers will change.** The 174 / 53 / 77 split
    came from the faulty reading.

46. **"Recent Trades" was not showing his recent trades** (2026-08-30).
    **Status: BUILT AND TESTED (10 new browser checks plus every app
    suite re-run). Not confirmed on a real phone.**

    He reported that the Recent Trades panel on the Home tab was not
    showing his most recent trades — his NIO trades were missing from it.
    He was right.

    **The cause.** That panel had no ordering at all. It drew whatever
    order the trades happened to sit in storage, and imports add at the
    front — so the January-to-April history, fetched last, sat at the top
    under a heading saying "Recent". His NIO position, closed 23 July and
    genuinely his most recent, was pushed below trades from four months
    earlier.

    **This is the second time.** The identical fault was found in the
    Journal on 29 August and fixed there, and CLAUDE.md has said since
    then that a list with no sort is not in order. It was never applied
    beyond the list that had been reported. Checking every place the
    trades are read took one minute and found **four** still wrong: this
    panel, the JSON export, the spreadsheet export, and the trades handed
    to the AI Analyst — so any observation it made about "lately" was
    drawn from write order. All four now use the same ordering the
    Journal does.

    **One more thing that made it look wrong.** The panel showed each
    trade's ENTRY date while being ordered by the close. His NIO trade
    opened 24 June and closed 23 July, so even once sorted correctly it
    would have sat at the top showing a June date and looked misplaced
    again. It now shows "closed 2026-07-23" whenever the two differ.

45. **Bullish or bearish alignment, on the card and in the numbers**
    (2026-08-30). **Status: BUILT AND TESTED (30 new browser checks, plus
    every app suite re-run). Not confirmed on a real phone.**

    He asked for the trade card to say whether the timeframe alignment was
    bullish or bearish, because he could not tell.

    **What the card now says.** The direction is spelled out — `✅ FTFC ▼
    BEARISH` or `⚠ FTFC ▲ BULLISH` — in words with an arrow, never colour
    alone. Underneath, what that meant for the trade he actually took:
    "you went Short — with it" or "— against it", the box green for with
    and amber for against. A trade where the timeframes did not agree now
    says so in words instead of showing a bare "2/4".

    **The bigger thing his question uncovered.** The Dashboard counted a
    trade as aligned whenever the timeframes agreed AT ALL, in either
    direction. So a Short taken straight into full bullish agreement was
    being scored on the "timeframes agreed" side — and "Does Alignment
    Pay?", the one number meant to tell him whether waiting for alignment
    is worth it, was averaging trades taken with the market and against it
    into a single figure. The direction had been recorded on every trade
    since the FTFC work was built; nothing ever read it.

    Alignment is now four answers everywhere — with, against, no
    agreement, and agreed-but-direction-never-recorded. That last one is
    for trades enriched before the direction was stored: they are counted
    on their own and kept out of the comparison, because calling them
    "did not agree" would state something untrue and calling them aligned
    would be a guess. They sort themselves out on the next refresh.

44. **The server ran out of memory, and it was one request doing it**
    (2026-08-30). **Status: BUILT AND TESTED (7 new measured server
    checks, 5 new app checks, every suite in both repos re-run). Not
    verified against the live server — this environment cannot reach it.**

    Render alerted that the server exceeded its memory limit and was
    restarted automatically. He asked whether this affected the Alpaca
    work. It did, in two different ways, and one of them was the whole
    reason his prices said "approx.".

    **Measured, not guessed.** Fetching candles from Alpaca limited
    itself to 200 pages but not to a SIZE, so one request could build a
    list of two million candles. Measured on the real data shape: **274MB
    in a single array**, on a server whose entire allowance is a fraction
    of that. Capped at 150,000 candles — over a year of every trading
    minute — and measured again after: 72MB.

    **How it touched Alpaca.** Every restart wiped the copy of his Alpaca
    keys held in memory, and until task 43 that silently switched Alpaca
    off. So these memory restarts were not merely near the "approx."
    problem, they were causing it. That link is now broken: the keys are
    re-read from storage.

    **What still connects them.** A restart part-way through a rebuild
    used to throw the entire run away, because it saved only at the end.
    The rebuild is what replaces an estimated price with a real one, so a
    restart could stop the fix ever landing. It now saves every 25
    trades, so a restart costs one batch.

    **And it is visible now.** A server killed from outside for using too
    much memory never runs any of its own code, so the crash log from
    task 40 cannot catch it — there is nothing to catch. `/health` now
    reports memory in use and the highest reached, sampled on a timer as
    well as when asked, and the Checks page treats a very short time
    since starting as the fingerprint of a restart nobody recorded.

43. **Alpaca was never actually being used for stock prices** (2026-08-30).
    **Status: BUILT AND TESTED (13 new server checks, 12 new app checks,
    plus every suite in both repos re-run). Not verified against the live
    Alpaca service — this environment cannot reach it.**

    He asked whether the Alpaca work had failed, because his trades still
    said "approx." He was right. It had.

    **The cause.** The decision "should we use Alpaca?" was made by
    reading a copy of the keys held in the server's memory. His keys are
    typed into the app and kept in storage — and memory is wiped every
    time the server restarts, which the hosting company does on its own,
    and which certainly happened when the server crashed. So the answer
    was "no Alpaca keys" while the keys sat in storage the whole time,
    and every price quietly fell back to a reconstructed Schwab candle.

    Nothing was logged and nothing failed. Every trade still got a price.
    The only visible sign was one small word on the card that he had to
    spot himself.

    **It was worse than the price.** Six places asked the same question
    the same wrong way, so Alpaca was also silently switched off for Bar
    Replay (back to ~35 days instead of years), the FTFC timeframe check,
    and three paths in backtesting.

    **Fixed** with a single way of asking that loads the saved keys
    first, used at all six. Trades now also record whether Alpaca was
    genuinely available when they were priced — without that, a price
    Alpaca could not improve looks identical to one it was never asked
    about.

    **And the app now notices.** Its "is this trade up to date?" test
    asked only "is anything missing?" — and these trades had a price, so
    they counted as finished and the automatic rebuild would never have
    touched them again. It now also asks "has this price ever been looked
    up with Alpaca available?", but only while Alpaca really is
    connected, so it cannot chase an exactness it can never reach.

    **Prevention:** the automatic check now fails on any file asking the
    question the wrong way, and a test boots a cold server with the keys
    only in storage and proves the price comes back exact.

42. **Something that stops the crash coming back, rather than a promise
    to remember** (2026-08-30). **Status: BUILT AND TESTED (37 routes
    wrapped, an automatic check, a live all-routes smoke test, every
    backend suite re-run).**

    He asked the right question: how do we stop this happening again?

    A promise to be careful is not an answer, so this is the answer.
    `guardCheck.js` reads every file on the server and fails if any of
    the shapes that caused the crash come back: an unwrapped request
    handler, a job handed to something that will never notice it failed,
    the missing safety floor, or a file using the wrapper without
    importing it. A GitHub Action runs it on every single change, before
    it can reach the live server.

    **Writing it immediately found 27 more unwrapped routes** than the
    hand-audit in task 41 had — 37 in total. The hand-audit had looked
    for a missing try/catch, which is not the same requirement, and so
    passed over routes that were still capable of ending the server. That
    is exactly why this is a check and not a habit.

    **And the check caught a real break while being written:** a route
    wrapped in a file that had not imported the wrapper. The server would
    not have started at all. Worth noting what happened there — the crash
    floor from task 40 DID keep the program alive, but it never got as
    far as answering anything. "Still running" is not "working", so every
    change now also gets a smoke test that boots the real server with
    nothing configured and hits all 15 routes: all 15 answer, none hang,
    and it is still running afterwards.

41. **The route his phone polls every 30 seconds could kill the server**
    (2026-08-30). **Status: BUILT AND TESTED (10 new server checks plus
    every existing backend suite re-run). Not confirmed on his live
    server — this environment cannot reach it.**

    Following on from task 40. Express, the piece that answers requests,
    is on version 4, and version 4 does not understand a request handler
    that fails: the failure becomes a promise nobody is holding, which
    ends the whole program. Checked directly here rather than assumed.

    **Ten routes had nothing around them** — including
    `/api/trades/pending`, the one his phone asks for new trades every
    thirty seconds. One hiccup reaching storage while the app was open on
    his phone would have taken the entire server down. That makes this
    the most likely explanation for the alert he received, though the
    actual log is unreadable from here so it stays unproven.

    Every one now goes through a wrapper, and a final handler turns a
    failed request into a plain answer — "Something went wrong on the
    server. Nothing you saved is affected." — instead of a hung phone or
    a wall of raw error text. Checked: ten failing requests in a row now
    leave the server running and answering, and it recovers by itself the
    moment storage comes back.

40. **The server was dying outright, and he found out by email**
    (2026-08-30). **Status: BUILT AND TESTED (19 new server checks, 12
    new app checks, plus every existing suite in both repos re-run).
    Not yet confirmed on his live server.**

    He forwarded a notification from the hosting company: *"Server
    failure detected on strat-journal-backend: Exited with status 1."*

    **What that means.** Node ends the entire program the moment any
    background job fails without something wrapping it — and there was
    nothing anywhere in this backend to stop that. Confirmed by test, not
    inferred: a single stray failure exits with status 1.

    So one failure in one background job took down *everything at once* —
    the five-minute check for new trades, the live connection to Schwab,
    the history import, and every request the phone makes. And the only
    sign was an email hours later that he can do nothing with.

    **The specific unwrapped paths found** (any one of them fatal):
    - `connectStreamer()` was started and not waited on, from both
      `startStreamer()` and the reconnect timer. Opening the WebSocket
      itself sits outside that function's own try, so a bad address from
      Schwab escaped and ended the process.
    - Two `ws.send(...)` calls inside socket handlers. Sending on a
      socket that closed a moment earlier throws, and a throw inside a
      handler like that is caught by nothing.
    - `persistExistingFeedback()` at startup, started and not waited on.
    - `await runSyncCheck()` in the five-minute job with nothing around
      it. It guards itself today, but nothing held the promise, so
      anything that ever escaped it would end the server rather than skip
      one tick — and its own catch read `err.message`, which throws again
      if the failure carries something that is not an error.

    **Fixed on three levels:** every one of those paths wrapped; a floor
    under the whole process (`crashGuard.js`) so an unhandled failure is
    logged loudly and the server carries on; and each failure written to
    storage and reported by `/health`, because a crash nobody can read is
    the same as no crash report.

    **And he can now see it himself.** The Checks page says whether his
    server is answering, how long it has been running, and whether it hit
    anything recently — in plain words, with no raw failure text.

    **What could not be checked:** his live server. This environment is
    blocked from reaching it, so the actual crash log was never readable
    and the specific cause is unproven. What is proven is that all four
    paths above could have caused exactly this, and that none of them can
    end the server any more.

39. **Reading the setup happens on its own; a Checks page; and July
    2026 was right all along** (2026-08-30).
    **Status: BUILT AND TESTED (41 + 29 new browser checks, 12 new
    server checks, plus thirteen existing suites re-run). Not yet
    confirmed on the phone or against a live AI.**

    **First, a correction.** Looking at his screenshot I said July 2026
    showing only 3 trades looked wrong and that roughly 24 were expected.
    That number was invented — nothing had measured it. His own broker
    export settles it: in July 2026 his account has exactly **two option
    fills**, both closing the NIO puts he bought on 24 June (3 contracts
    at $0.53 and 1 at $0.54). Everything else in July, and every single
    line in August, is money moving in and out — wires and transfers, not
    trades. The buy was 4 contracts at $0.49, so the month comes to
    **+$17.00 before fees** and **+$11.69 after** — and the journal shows
    $17.00 on the before-fees view, exactly right. July is not missing
    anything. He stopped trading on 23 July.

    **Reading the setup no longer needs him.** It was a button on the
    Home tab saying "Classify 304 Trades with AI" — maintenance the app
    was making him perform, when he cannot know that trades have arrived
    unread and has said plainly he does not want to keep tapping things.
    It now happens by itself whenever the app is open: twenty trades at a
    time, one question every two and a half seconds, saving after each so
    closing the app loses nothing, and picking up where it left off.

    Bounded on every side, the same way the automatic rebuild is: twenty
    per batch, two looks per trade and then it stops asking, never two
    runs at once, and it stops the moment the AI says it is out of
    allowance rather than burning the rest of the list against a wall.

    **A real bug found on the way.** Reading only ever looked for a
    missing *setup*. The three plays were added on 29 August, so every
    trade that already carried a setup was treated as finished and could
    never have a play put on it — however many times reading ran. A trade
    now carries two answers, asked and written separately.

    **The AI saying "not now" is now its own answer.** Google's free
    allowance has a ceiling per minute and per day. Hitting it used to
    look identical to a broken trade, so a backlog would grind through
    three hundred refusals and mark every trade as already looked at. The
    server now reports it separately, the app pauses for an hour, and the
    Home tab says so in words — with nothing for him to tap.

    **A "Checks" page on the bottom bar.** He asked for his list
    somewhere he could pull up instead of scrolling back through a chat.
    Every line on it is *counted from the trades on his phone at the
    moment he opens it* — not a claim written down weeks ago. Prices,
    stock prices (and how many are exact rather than reconstructed),
    times, dates, pictures, video, setups and plays, timeframe alignment,
    backtesting, fees. The three that are not finished say so plainly:
    pictures still need a tap per trade and have never run through a live
    trade, video needs an iPhone app that has not been started, and
    backtesting has never been run over real market history.

    **What could not be checked from here:** the live AI (the tests use a
    stand-in), anything about how it looks on his actual phone, and the
    server — his backend cannot be reached from this environment, so
    nothing here has been run against his real 304 trades.

25. **Stop the journal recording the same trade twice, and fetch a full
    year of history** (2026-08-29).
    **Status: BUILT AND TESTED (strat-journal-app PR #42,
    strat-journal-backend PR #28) — 32 new browser checks plus all
    fourteen existing suites. Not yet confirmed on the phone or against
    real broker data.**

    Found by checking the owner's own broker export against his journal:
    **161 contracts were recorded that he never bought**, spread across
    52 contract-days, with some trades stored character-for-character
    five times over. Separately, **108 trading days of real history were
    missing entirely** — 19 in January, 19 in February, 34 in March, 33
    in April, 2 in May, 1 in June.

    It went unnoticed for months because his total profit and loss looked
    almost right: −$1,116 in the journal against −$1,101 in reality.
    That closeness was an accident. Duplicated wins and duplicated losses
    happened to cancel each other out. Every other number — win rate,
    average win, average loss, which setup makes money — was being
    computed off a journal that was substantially wrong.

    Two separate causes, both fixed:
    - **The repeats.** When trades came in from the broker, the app
      decided whether it already had one by comparing the internal
      reference number the trade had been given. "Reset & Re-import"
      hands the same trades back with brand-new reference numbers, so
      every one of them looked new and was written down again — and the
      owner had been told to press that button after backend changes, so
      it kept happening. Trades are now recognised by what they *are*:
      the contract, the minute in, the minute out, both fill prices, and
      the size.
    - **The missing months.** Both the app and the server only ever asked
      the broker for the last 90 days. His trading began 2 January, which
      is exactly why the journal began in mid-May. Both now ask for a
      year, and the server accepts up to three years if asked.

    Also added: a **"Check for Duplicate Trades"** action on the Journal
    tab under "Settings, import & export". Deliberately two steps — it
    reports what it found and waits for a second tap before deleting
    anything. Where copies differ, the one carrying his own work is kept:
    his notes, his setup tag, his screenshots, his stop, and his own
    typed entry ahead of the broker feed's copy. Anything the machine
    computed is rebuilt on the next sync, so nothing of value is lost.

    Tested against his real 4 June case (ten journal entries for seven
    actual trades, three of them recorded twice), plus: checking alone
    deletes nothing; genuinely different trades are left alone (a minute
    apart, a different exit price, a different size, a put instead of a
    call, a different day); re-importing adds no second copy while a
    genuinely new trade still comes in; an empty journal doesn't fall
    over; and no errors are thrown on the page in any scenario.

    **First real run on his phone, 2026-08-29:** 85 trades recorded more
    than once, 132 extra copies, leaving 101. Checked against his broker
    export before he removed anything: his real completed trades from
    early May to 23 July number between 98 and 106 depending on exactly
    where the journal starts, so 101 lands dead centre. Also confirmed
    that **no two of his 248 real trades are identical** even comparing
    only by day — a stricter test than the app's own rule, which compares
    the exact minute in and minute out too — so no real trade was ever at
    risk of being merged away.

    That run also exposed a reporting fault, fixed in PR #43: the summary
    line showed the exit *time* but not the exit *date*, so his NIO
    position opened 24 June and closed 23 July read as "15:55 → 12:32",
    as though sold before it was bought. And it left out the contract and
    the size, so two genuinely different trades (3 contracts and 1, on
    the same contract at nearly the same prices) printed as identical
    lines. The line now names the contract in full, says how many, and
    shows the exit date on anything not closed the same day.

    **Duplicates removed on his phone 2026-08-29: 233 down to 101.**

26. **Make the history import say what it is actually doing** (2026-08-29).
    **Status: BUILT AND TESTED (strat-journal-app PR #44,
    strat-journal-backend PR #29) — 19 + 16 checks. Not yet run against
    the live Schwab connection.**

    Straight after the duplicates were cleaned, he tapped "Get My Trades"
    to pull January through April in and was told, seven seconds later,
    "Schwab had nothing new — if you know a trade is missing, it may be
    older than the history Schwab will hand back."

    The app could not know either half of that. The server replies the
    instant the import *starts*; a year of history is a dozen requests to
    Schwab followed by working out the timeframes, prices, setup and stop
    for every trade found — minutes. So the all-clear was announced over
    a job still running, and the retention line was a guess presented as
    a finding. The loop also stopped as soon as a round brought nothing,
    which for a slow background job meant it exited after one round.

    Underneath that sat a second blind spot: any 30-day window Schwab
    refuses is caught, written to a server log nobody reads, and skipped.
    Twelve refused windows and twelve genuinely empty ones produce an
    identical answer. "Schwab would not give me this" and "you have no
    trades from then" are completely different things and nothing
    distinguished them.

    Fixed on both sides. The server now records what really happened —
    windows asked, answered and refused, the reason Schwab gave, and the
    oldest date it actually served data for — and reports its progress as
    it goes. The app follows that and reports only what the server says.
    Matched trades are also queued *before* the slow detail-gathering, so
    they show up in seconds rather than minutes.

    **Still unanswered, and the point of all this:** whether January to
    April can be fetched at all. The next real run will now say which
    windows Schwab refused and how far back it truly served, instead of
    leaving it to guesswork.

    **Answer came back 2026-08-29, and it was not about his trades at
    all:** "Refresh token is invalid, expired or revoked". His Schwab
    sign-in had run out. Schwab's sign-in lasts seven days and cannot be
    extended, and when it lapses every sync, every history import and the
    live stream all stop at that one point. So the missing January-April
    history was never actually attempted -- the import was dying before it
    ever reached Schwab. Whether that history can be fetched is still
    open. See task 27.

27. **A way to sign back in to Schwab, in words he can act on**
    (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app PR #45,
    strat-journal-backend PR #30) — 27 checks. Not yet confirmed on his
    phone.**

    Two failures, both mine.

    The error reached his screen as raw text: `{"error":"unsupported_
    token_type","error_description":"400 Bad Request: ...}`. The entire
    answer was buried in it and none of it was readable by someone
    without a technical background, which is the only kind of person who
    uses this app. It now says: his Schwab sign-in has run out, Schwab
    forces this every 7 days, nothing is wrong with his trades, and which
    button to tap. Unrelated failures keep their own reason rather than
    being mislabelled as a sign-in problem.

    And there was no way to act on it. Signing back in was only possible
    by typing a web address by hand -- the app had no button for it
    anywhere, despite Schwab forcing it weekly. There is now a "Reconnect
    to Schwab" button, shown only when the connection has actually
    lapsed.

    The connection indicator was also answering the wrong question. It
    meant "the app can reach my server", which stayed true and green
    while the server's own Schwab connection had been dead long enough
    for a month of trades to go unfetched. It now asks both.

    **Confirmed working on his phone 2026-08-29:** he reconnected, tapped
    "Get My Trades", and 90 trades came in — 101 to 191, with January to
    April finally arriving. The history WAS fetchable all along; the
    lapsed sign-in was the whole obstacle.

28. **Newest trade first, a sign-in warning, and a way to check the
    numbers** (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app
    PR #46, strat-journal-backend PR #31) — 44 checks. Not yet confirmed
    on his phone.** Three things he raised on seeing the import land.

    **The trade list was in no order at all.** He said his most recent
    trades were NIO but a 4 May trade sat at the top. Worse than a wrong
    sort: the list was drawn in the order trades happened to be written
    down, with no sorting anywhere. New trades go in at the front, so the
    January-to-April import — which arrived LAST — went in ABOVE the
    May-to-July trades already there. Now sorted by when the trade was
    entered, newest first.

    **A warning before the sign-in lapses**, which he asked for directly.
    The connection line carries a countdown; inside two days it offers
    the Reconnect button early and says plainly that nothing is broken
    yet. The seven days run from when he last signed in, not from the
    last automatic renewal — renewing does not restart Schwab's clock.
    Where the server cannot say, nothing is claimed.

    **"How are we sure the prices and P&L are correct?"** Assurance is
    not evidence, so this adds the evidence: a "Check My Numbers" tool
    that reads his Schwab transactions spreadsheet, rebuilds the
    completed trades from it with the same first-in-first-out matching a
    broker uses, and compares every one — contract, both dates, both fill
    prices, size and profit. Matching is on contract, dates and size and
    deliberately NOT on price, since a wrong price is the thing being
    hunted. Read-only; the file never leaves the phone.

    Tested against his real export: 248 trades rebuilt, same tickers in
    the same numbers, same total to the penny as an independent pass. A
    wrong price, a missing trade and an extra trade are each caught; a
    rounding-level difference is not; the wrong file is refused with a
    reason.

    Found while testing: the fill sort answered "same date?" with -1
    rather than 0 — not a consistent answer — and same-day fills paired
    arbitrarily, splitting six trades differently out of the same file.

    **What this tool cannot check:** underlying stock prices are not in
    the Schwab export. Those are looked up afterwards from candle data,
    and for trades older than about 35 days the minute-by-minute data is
    gone, so they show as blank. That is the "Under: — / —" on his older
    trades — expected, not a fault. Fees are also not counted on either
    side, so both are compared on the same basis.

    **Still to do on his phone:** tap "Check My Numbers" with the Schwab
    export and report what it says.

31. **Count Schwab's fees** (2026-08-29). **Status: BUILT AND TESTED
    (strat-journal-app PR #49, strat-journal-backend PR #32) — 18 + 24
    checks against his own account statement. Not yet confirmed on his
    phone, and needs a re-import to reach the 299 trades already logged.**

    He asked for this directly after being told fees were nowhere in the
    journal. The import read the option lines out of each Schwab record
    and skipped the fee lines entirely, so every figure on screen was
    before fees: $696 of losses shown against $1,100.73 actually gone
    from the account. $404.73 across the year, and 37% of his losses.

    Fees are worked out from the CASH, not from Schwab's fee lines,
    because the cash can be checked: a buy pays out the contracts' value
    plus fees, a sell brings in that value minus fees. That arithmetic
    had already been verified against all 480 fills in his statement.
    Falls back to Schwab's itemised fees, refuses a gap larger than a
    fifth of the trade, and returns "unknown" rather than a guess —
    an unknown fee must never be recorded as a fee of zero.

    **This changes what counts as a win.** A trade that gained $1.00 and
    cost $1.63 in fees lost money, and is now shown, coloured and counted
    as a loss. Win rate, month summaries and the per-setup breakdown all
    follow the money rather than the price move. On his real history one
    trade flips (45% to 44%).

    Trades imported before this read "Fees: not recorded", never $0.00,
    and keep their before-fees figure without an "after fees" label they
    have not earned. Every total says how many trades it covers, so the
    numbers stay honest partway through a re-import.

    Verified: the fee on all 480 of his real fills is worked out exactly,
    and the year totals to the $404.73 his statement gives. A split fill
    divides the opening fee without losing or doubling it.

    **Follow-up, same day (PR #50):** he asked to see both figures rather
    than choose between them. The trade card already showed both; the
    Dashboard and month summaries showed only the after-fees one. Every
    headline figure now carries its opposite directly beneath it,
    including win rate — which genuinely differs, since a trade that
    gained $1.00 and cost $1.63 in fees is a win on price and a loss in
    the account. Deliberately not a toggle: a setting he has to remember
    he changed is worse than two numbers on screen. With no fees imported
    yet the tiles read "before fees" rather than implying a comparison
    that does not exist.

32. **Underlying stock price: Alpaca instead of reconstructing it**
    (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app PR #51,
    strat-journal-backend PR #33) — 22 + 19 checks. NOT yet run against
    the live Alpaca service, and needs ALPACA_KEY_ID and ALPACA_SECRET_KEY
    on Render before it does anything at all.**

    The underlying price was the one imported figure that was never a
    record. Schwab says what was paid for the option, never where SPY was
    at that instant, so it was reconstructed as the close of the last
    candle before the fill, cascading 1m to 5m to 30m to daily. Realized
    R:R is computed from it and inherited the error.

    Alpaca's free tier fixes both halves: minute data going back years
    rather than Schwab's ~35 days (the bigger win — it is why OLDER
    trades were worst), and the individual exchange prints, so the price
    at the actual second of the fill can be read rather than inferred.

    Alpaca is tried first and Schwab is unchanged beneath it, so a
    missing key or a refusal costs accuracy and never correctness.
    Nothing is asked for inside the 15 minutes the free plan holds back.
    Every price now records how it was obtained and whether it is exact,
    and the trade card says "exact" or "approx." accordingly — half-exact
    is not called exact.

    **Still open:** Schwab's own timestamp precision. If Schwab reports
    fills only to the minute, the minute is the ceiling however good
    Alpaca is. Worth checking against a real record before promising
    second-level accuracy.

36. **Alpaca keys typed into the app, not the hosting dashboard**
    (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app PR #53,
    strat-journal-backend PR #35) — 24 checks. Waiting on him to create a
    free Alpaca account and paste the two keys in.**

    He went looking for how to switch Alpaca on and landed on
    docs.alpaca.markets — the developer documentation, which is the wrong
    page. The right one is the sign-up form at alpaca.markets. But the
    step AFTER that was worse: adding two settings to the Render
    dashboard by hand, which is not a reasonable thing to ask of him.

    The keys now go in the app under Connection settings, beside the
    Backend URL and App Key he already filled in once. Secret typed
    hidden, cleared from the screen after saving, never written to the
    phone — the server holds it. Status shows only the last four
    characters of the key ID. The server's own settings still win where
    present, so nothing existing changes.

    **A real bug found while testing:** the storage client was built at
    module load, which made every module that pulls in alpacaClient
    depend on storage being constructible — it took down the unrelated
    stop-rule route suite outright. Built on first use now.

37. **Alpaca as the history source for backtesting, Bar Replay and the
    timeframe check** (2026-08-29). **Status: BUILT AND TESTED
    (strat-journal-backend PR #38) — 21 checks. Not yet run against the
    live Alpaca service.** Three features were limited by one fact:
    Schwab keeps about 35 days of minute data.

    Backtesting could only look at the last month — not long enough to
    say anything about a strategy. Bar Replay came back empty for any
    trade older than five weeks, which after a year-long import is most
    of them. And timeframe alignment on an older trade was decided on the
    daily and above ALONE, because the intraday timeframes came back
    empty — a materially weaker answer than a recent trade gets, with
    nothing on screen saying so, and it is the very field the new
    alignment breakdown groups by.

    All three now use Alpaca first and fall back to Schwab, so without
    keys nothing changes. Daily and longer stay with Schwab, which
    already serves years of those.

38. **Fees did not reach the existing trades — my instruction was wrong**
    (2026-08-29). Only 6 of 304 trades have fees, hours after the fee
    work shipped. Cause: `runBackfill` skips any fill already in
    `lastProcessedIds`, so re-running it can NEVER redo an existing
    trade. Only "Reset & Re-import" clears that list. I told him to tap
    "Get My Trades", which correctly finds nothing new. Nothing is broken
    — he needs Reset & Re-import, which is now safe to press because the
    duplicate fix means a rebuild cannot double anything.

    Confirmed correct in the same screenshot: deleting the fake 6 August
    trade moved his before-fees total from −$451 to −$511, exactly the
    $60 that trade claimed.

35. **Stop him having to tap "Get My Trades" repeatedly** (2026-08-29).
    **Status: BUILT AND TESTED (strat-journal-app PR #52,
    strat-journal-backend PR #34) — 16 + 3 checks. Not yet confirmed on
    his phone.** He asked why he keeps having to tap, and he had asked
    once before. The honest answer had two halves.

    What already worked: the 5-minute job pulls new trades, and the app
    collects on opening AND every 30 seconds while open. Day-to-day
    trading genuinely needs no tap.

    What did not: `runBackfill` — the history import, and the same path
    that attaches fees to existing trades — only ever ran when a human
    triggered it, and NOTHING watched it afterwards. Schwab blocks a
    year-long import reliably (its rate gate is what produced the "Access
    Denied" page), and a Render restart kills one mid-run leaving it
    marked "running" forever with nothing running. Both states waited for
    a tap. That is why only 6 of his 305 trades had fees.

    The scheduled job now resumes an unfinished import by itself: waits
    16 minutes for Schwab's block to lift, resumes the span originally
    asked for, treats a "running" job older than 25 minutes as dead, and
    stops after 8 attempts rather than hammering Schwab.

    Also fixed: "Schwab token refresh failed" was not matched by any of
    the lapsed-sign-in phrases, so the ONE failure only he can fix would
    have been handed to the server to retry silently forever. And the
    error text had "tap Get My Trades again" baked into the cause, so the
    new message contradicted itself.

33. **The 6 August SPY trade is confirmed NOT a real trade** (2026-08-29).
    He asked for this to be checked against the conversation rather than
    assumed. Three independent pieces of evidence:
    - His Schwab export covers 2 January to **25 August** and contains
      **zero** option trades in August. The last real option trade
      anywhere in it is 23 July. There is no SPY 770 contract in his
      entire year.
    - This project's conversation began **17 August** — after 6 August —
      so the trade was not created during any work here.
    - It is tagged "FTFC Continuation", one of the three placeholder
      setups task 10 recorded as WRONG and replaced on 21 August, and
      carries a $0.00 stop and an R:R plan of 0.0.

    It predates this project, from the earlier work on the app. It is
    also the ONLY trade in his journal carrying a setup at all, so the
    entire "Setup Performance" panel is currently that one fake trade.
    Safe to delete; it should carry the "Added by hand" mark from task 29.

34. **A blocked Schwab request reached the screen as raw web code**
    (2026-08-29). Fixed in PR #51. The import failed and put
    "<HTML><HEAD><TITLE>Access Denied" and a server path in front of him
    — the second time raw server text has reached his screen. Schwab's
    gatekeeper refuses requests after too many in a short window, which a
    full year-long re-import can trigger. Now reads as what happened,
    that nothing is lost, and to wait fifteen minutes. Rate limits,
    dropped connections and any other page of markup are covered the same
    way, with a final guard: anything still containing tags, escaped
    entities, braces or a web address is replaced wholesale rather than
    trimmed and shown.

    Also fixed: the "Fees paid" line was pulled up four pixels to sit
    closer to the figures and ended up ON TOP of the two lower tiles,
    cutting itself off. It has its own strip now, and the test measures
    the gap rather than trusting the eye.

30. **A month menu instead of one endless list; the numbers button
    removed** (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app
    PR #48) — 28 + 11 checks. Not yet confirmed on his phone.**

    He asked for both directly. The Journal drew every trade at once; at
    299 trades that is four months of scrolling to reach last week. It
    now opens on the newest month and offers a menu of every month with
    trades in it, each with its count, plus an "All months" choice. Each
    month carries its own line — profit, won and lost, win rate — so a
    month can be read without adding it up by eye. A trade held across a
    month end is filed under the month it CLOSED in, matching the list's
    order.

    "Check My Numbers" is gone, at his request. A button nobody presses
    verifies nothing.

    **He also asked whether timestamps can be checked against his Schwab
    file. They cannot, and this is settled, not an opinion:** the file's
    columns are Date, Action, Symbol, Description, Quantity, Price, Fees
    & Comm, Amount — and the Date column holds "07/23/2026" with no clock
    time anywhere in the file. Dates it can confirm; times are not in the
    data. Schwab's website may offer a different report that includes
    times; worth checking if this ever matters again.

    So the clock conversion got its own checks instead, which is more
    durable anyway: 11 hand-worked cases over `toEasternParts` covering
    summer and winter, BOTH daylight-saving changeovers, midnight (which
    some systems report as hour 24), a 21:30 Eastern trade that is 01:30
    UTC the next day and must roll back to the right day, and all 1440
    minutes of a trading day converting back exactly. All pass. That
    closes the one gap the spreadsheet never could.

    Five checks in the ordering suite now ask for "All months" first,
    since they compare order across months and would otherwise read one
    month and report an ordering fault that is not there.

29. **Order by when a trade CLOSED; mark trades Schwab did not send**
    (2026-08-29). **Status: BUILT AND TESTED (strat-journal-app PR #47) —
    10 checks. Not yet confirmed on his phone.**

    He reported the order still wrong after task 28, and was right again.
    Task 28 sorted by when a trade was OPENED. His NIO position was
    opened 24 June and closed 23 July, and he has closed nothing since —
    so it is his most recent trade, yet it sat below every trade opened
    in July. Now ordered by when the trade finished, falling back to the
    entry for anything still open. For a day trade the two dates are the
    same, which is precisely why this survived the first round of
    testing; only a position held across days exposes it.

    Also in his screenshot: a SPY trade dated 2026-08-06 sitting above
    everything, after his Schwab export ends and after the date he
    confirmed he last traded, carrying a $0.00 stop, an R:R plan of 0.0,
    round numbers, and a setup labelled "FTFC Continuation" — one of the
    three placeholder setups task 10 recorded as WRONG and replaced. It
    reads as a sample entry from early in the project. Rather than assert
    that from a picture, any trade not sent by Schwab now carries an
    "Added by hand" mark so he can tell them apart himself.

    A line above the list now states the order and the span it covers
    ("299 trades, newest first · 2026-08-06 back to 2025-10-03"), so the
    order is checkable rather than something to trust, and a date outside
    his real trading is obvious without scrolling.

    Confirmed while doing this: Edit, Delete and Replay all address a
    trade by its own reference rather than its position in the list, so
    sorting cannot point an action at the wrong trade.

    **Still to do on his phone:** confirm NIO now leads, and check whether
    the 2026-08-06 trade is marked as added by hand — if so it is sample
    data and can be deleted.

24. **One button to import, trades always present on open, and the fix
    for a Journal that displayed as a blank page** (2026-08-27).
    **Status: BUILT AND TESTED (strat-journal-app PRs #38, #39) — 22 + 12
    browser checks.**

    The owner: "This page is too confusing. I want to be able to just tap
    one button... They should just always be there when I open the app."
    Then, after the first attempt: "I know for a fact that I have past
    trades that can be logged but they are not showing up... It's
    unacceptable."

    He was right on both counts, and the second was my bug. Reproduced
    with his 233 trades: all stored, all rendered, and the All Trades
    section sitting at opacity 0 — see CLAUDE.md's Known Traps, where the
    lesson is now recorded.

    What the Journal tab now does:
    - Collects trades **automatically on every app open**, so in normal
      use there is nothing to press.
    - **One button**, "Get My Trades", which genuinely FORCES: it re-asks
      Schwab every single time. The first version pulled the history once
      and then refused ever to do it again, leaving no way to recover
      missed trades except a Reset button hidden in settings — the exact
      opposite of what a force button is for.
    - Setup (address, key, and the destructive Reset) tucked behind
      "Connection settings", which opens itself only when nothing is
      connected.
    - The leftover diagnostic line removed from every screen, and the two
      contradicting connection indicators merged into one.

    Still open, and asked of the owner: whether trades are genuinely
    missing after all this. If the count is still short once the app is
    reliably showing what it holds, the gap is on the server side — how
    far back Schwab will hand history over — and needs chasing
    separately from anything in the app.

**Parked, to come back to (owner's own call, 2026-08-27):**
- **Rolling the app out to the public.** Discussed at length; the owner
  asked to park it and return later. The one thing worth carrying
  forward: what exists today is a single-person app (his Schwab login,
  his one password, trades in his phone's own storage). Serving strangers
  needs accounts, isolated data, payment, a company, and confirmation
  that Schwab's developer terms permit acting for other people's
  accounts — more work than everything built so far combined. The cheap
  step that should come FIRST is a one-page site to see whether 100 Strat
  traders will give an email address, before any of that is built.
- **A "which method do you trade" pack**, rather than a Strat on/off
  toggle (owner's idea, reshaped 2026-08-27). Only three things are
  method-specific: the setup list, the stop rule, and which context gets
  computed. All three already live in one place each, so the door is
  open. **Deliberately NOT built** — it only has value once a
  non-Strat user exists, and building it now would mean every future
  feature has to work twice for a customer who does not exist.

**Standing reminders from the owner — check before ever calling this
project "complete":**
- Install and live-test the browser extension (task 12) on a real
  computer — owner said "make sure to remind me of this build out before
  we call this project complete" (2026-08-23), and on 2026-08-26 asked
  to be reminded to finish it *that day*; a reminder was scheduled for
  that afternoon. Not yet done as of this note.
- Upload a real iPhone screen recording into Test Classification and
  confirm the AI actually reads it (task 21). Built 2026-08-26 but never
  tried against the live service.
- Revisit capturing entry/exit moments when trading from a laptop, not
  just a phone (task 12) — originally asked 2026-08-22, before the
  browser extension existed; now superseded by task 12 itself, kept here
  only as the origin of that request.

1. **Fix 403 error on `/media/pending`.**
   **Status: Done (2026-08-19).** Owner confirmed: pasted the real
   `APP_SECRET` value into the App Key box, "Not connected" turned to a
   green "Connected," and "Check for New Trades" now works with no error.
   Unblocks task 6 (screenshot pipeline).

2. **Build AI strategy auto-classification.**
   **Status: Fixed, unconfirmed on phone (2026-08-19).** Correction: the
   classifier itself, and the Dashboard's "which setup makes money"
   breakdown, already existed in the code (since 2026-08-09) — this
   list's original "not built" note was stale, not accurate. The real gap
   was that it only ran automatically on trades synced *after* it
   existed, so the ~199 already-logged trades from before that never got
   tagged. Added: a "Classify Trades" button on the Dashboard (only
   appears when trades are untagged) that sends each untagged trade to a
   new backend route (`POST /ai/classify`) one at a time, tags it if the
   AI is highly confident, and leaves it as "Needs Setup" otherwise.
   Verified: the new backend route was tested with a stand-in (fake) AI
   response and correctly handles a wrong App Key, a missing trade, a
   confident match, an unsure match, and a server error — and the app's
   on-page code was checked for typos/syntax errors.

   Separately hit and fixed while getting trades to show up at all
   (2026-08-19): after reconnecting Schwab, the backend's own memory of
   "transactions already handled" was stale relative to what was actually
   in the owner's Journal (from a device/browser that had already
   imported them earlier), so backfill kept finding 0 new trades even
   though Schwab genuinely had 188 real fills in the last 90 days.
   "Reset & Re-import Trades" clears that memory and fixed it — trades
   are now showing up. First real run: 0 of 103 tagged — expected, not a
   bug, since most of those 103 trades predate Schwab's ~30-35 day
   minute-data window (see task 4's note below) and the classifier
   deliberately won't guess without that candle data to look at.

   Owner also corrected the AI's setup definitions to match his actual
   rules (2026-08-19): the "2-2 Reversal" description now spells out the
   real mechanics (a candle breaks one side of the *previous* candle's
   range, fails, retraces to that candle's 50% level, then is expected to
   reverse and take out the opposite side); "FTFC Continuation" now
   states its target types (setup completion/gap fill/pivot) and defines
   FTFC itself (4+ consecutive timeframes aligned) directly in the
   prompt instead of leaving the model to infer it. "Broadening Reversal"
   confirmed accurate as-is, left unchanged. NOT yet verified: how this
   changes the tag rate/accuracy on a real run — needs trades with actual
   candle data to test against (see task 4).

3. **Get the App Key/Backend URL to stay saved on the iPhone home-screen
   icon specifically** (added 2026-08-19, mid-investigation).
   **Status: Done — confirmed by owner (2026-08-19).** The home-screen
   icon kept losing its saved settings while a regular Safari tab of the
   same page never did. Found and fixed a real bug along the way:
   `manifest.json` and the icon PNG files that `index.html` has always
   linked to didn't exist in this repo at all — they'd been committed to
   the sibling `strat-journal-backend` repo by mistake in an earlier
   session. Without a real, reachable manifest, iOS had no reliable way
   to treat "Add to Home Screen" as a genuine installed app. Fixed by
   moving those files to this repo. Also confirmed directly (via an
   on-screen diagnostic line added to `index.html`) that iOS strips
   `?backend=...&key=...` query parameters when it captures a home-screen
   icon, so the several earlier link-based auto-fill attempts were
   chasing something structurally impossible on iOS, not a bug to keep
   patching. Fix: typed the two values in directly, once, on the icon's
   own screen (not Safari, not a link) — owner confirmed it held after
   fully closing and reopening the app.

4. **Fix blank Bar Replay chart.**
   **Status: Closed — chart confirmed rendering correctly (2026-08-21).**
   Originally: reproduced in Claude Code's own automated preview at
   `localhost:8934` — the chart area rendered as a blank white rectangle
   in a screenshot taken there. New evidence (2026-08-17): the owner
   opened the same address directly in his own Chrome browser and saw
   real candles render correctly, suggesting the blank screenshot was a
   testing-tool artifact, not an app bug.

   Root cause of that artifact found and fixed (2026-08-21): the earlier
   automated screenshots were blank because the chart library itself
   (loaded from `unpkg.com`) couldn't reach this environment's network —
   nothing to do with the app's own code. Downloaded the identical file
   through npm instead (a channel that *is* reachable here) and now
   loads it from this repo directly rather than that outside address —
   this also means the live app no longer depends on that outside address
   being reachable at all, one less thing that could ever go wrong for
   real users. With the chart able to load, ran it end-to-end in an
   automated phone-sized (390×844-ish) browser window: seeded a fake
   3-hour trade and opened its replay — candles, the volume bars
   underneath, the price scale, and the time axis all drew correctly on
   the first try, confirmed both by reading the picture the browser
   actually drew (not just checking for errors) and by a saved screenshot.
   This directly answers the original phone report: the chart does draw
   candles correctly; it was never structurally broken. NOT verified: the
   owner's exact real trade data or his physical phone, which still can't
   be reached from here — but the mechanism that made this untestable
   before is now fixed, so this can be re-checked instantly if a similar
   report ever comes up again.

   Related, separate fix (2026-08-19): the Replay button was silently
   missing on a real trade the owner held 29 days (a legitimate hold, not
   a mismatch — confirmed via the OCC symbol's real, not-yet-expired
   expiration date). Cause: `getReplayCandles` only ever requested a
   single 10-day window and additionally capped any request at 4 hours,
   both meant to guard against a *different*, now-fixed bug (a mis-paired
   trade producing a multi-week replay) — but they also blocked any
   genuinely long real hold. Rewrote it to walk backward in 10-day pages
   (same chunking pattern already used for pulling trade fills) and
   stitch them into the full entry-to-exit window, however long. Tested
   with a mocked Schwab response covering the owner's exact 29-day
   scenario plus edge cases (trade entirely past Schwab's ~30-35 day
   1-minute-data retention, a hold straddling that retention edge, a
   still-open trade) — 11/11 checks passed. NOT verified against a real
   Schwab response, since the owner has no trade within the last 30 days
   to test against right now — will self-confirm the next time he logs
   one within that window.

5. **Test and fix drawing tools** (Trend Line, H-Ray, Magnet).
   **Status: Done — actually drawn and tested on screen, two real bugs
   found and fixed (2026-08-21).** Previously this could only be checked
   by reading the code, because the chart library it depends on couldn't
   load here (see task 4) — that's now fixed, which made real, on-screen
   testing possible for the first time.

   Drove the actual drawing tools in an automated browser exactly the way
   a finger would: pressed and dragged out a Trend Line, tapped once to
   place an H-Ray, tapped an existing line to select it, and tapped
   "Delete Line" to remove it — all confirmed both by checking the app's
   own saved state and by looking at the resulting picture, which showed
   the H-Ray's price line and label drawn exactly where placed.

   Found and fixed two real bugs this way:
   - The H-Ray button's label always showed a checkmark ("H-Ray ✓") even
     when the tool was off, unlike the Trend Line button next to it —
     now matches that pattern (found 2026-08-19 by reading the code).
   - A genuine, previously un-findable bug: placing a Trend Line by
     *tapping twice* (tap to start, tap again to finish — what the
     button itself instructs, "tap 2nd point") never actually completed
     the line. The second tap silently moved the starting point instead
     of finishing it, forever. Dragging one continuous motion (press,
     drag, release) already worked fine and was the only way a Trend
     Line could actually be placed. Fixed so a second tap now correctly
     finishes the line where the two-tap flow was always meant to.

   Also re-ran the candle-width-stays-constant check from task 9 inside
   this same real render (not just reading the chart's internal numbers)
   — confirmed stable through several playback steps.

   NOT verified: the owner's own hands on his own phone — worth a quick
   real check next time the app's open, though the two-tap bug above was
   likely the actual cause of any past frustration trying to draw a
   Trend Line by tapping rather than dragging.

6. **Complete the screenshot capture pipeline.**
   **Status: Automatic phone pictures (Path 1) fully built, fixed, and
   verified against real image content (2026-08-23) — only a real live
   trade left to confirm the whole pipeline end to end. Automatic video
   (Path 2) confirmed impossible via Shortcuts, split out to task 13 as
   its own native-app effort.** (Original 2026-08-19 status line below
   kept for history; superseded by everything after it in this section.)

   Found the backend's upload/pending/delete side (`media.js`) was
   already fully built and correct — functionally tested (mocked Redis,
   no real network call): wrong key, missing timestamp, missing image,
   a valid upload round-tripping through to `/pending` and then
   deleting cleanly, multiple screenshots at once. 12/12 checks passed.

   Found and built the actual missing piece: `PUSHCUT_NOTIFICATION_NAME`
   and `PUSHCUT_API_KEY` were sitting configured as environment variables
   with nothing in the code ever using them — the connection between "a
   trade closes" and "phone gets told to screenshot it" didn't exist.
   Added `pushcut.js` (`notifyTradeClosed`), wired into the *live*
   5-minute auto-sync only — never into a historical backfill, which
   would otherwise fire a notification for every one of 100+ old trades
   at once. Functionally tested (mocked network call): correct
   URL/headers/title, win/loss P&L formatting, doesn't crash on a
   still-open trade, and a failed Pushcut call is caught rather than
   breaking the sync it runs from. 10/10 checks passed.

   **What's left needs the owner's phone specifically — not more code:**
   1. In the **Pushcut** app: create a notification named *exactly*
      whatever `PUSHCUT_NOTIFICATION_NAME` is set to on Render, and set
      its default action to run the Shortcut from step 2 (Pushcut's own
      UI handles this — nothing to configure here).
   2. In the **Shortcuts** app: build a Shortcut that grabs the most
      recent screenshot (Photos → Screenshots album, most recent item)
      and uploads it with:
      `POST {backendUrl}/media/upload?key=YOUR_APP_KEY&timestamp=<unix seconds, e.g. "Now" converted to Unix Time>`,
      as a Form-type request body with one File field named exactly
      `image` set to the screenshot.
   3. Take a screenshot near a trade's entry/exit as normal (side +
      volume-up button) — that's the "one tap" this pipeline was always
      going to need (confirmed not zero-tap, per the existing note
      below); the notification should follow within 5 minutes of the
      trade closing.

   Not verified: whether Pushcut's actual notification delivery and the
   Shortcut itself work end-to-end — needs the owner's phone and his own
   Pushcut/Shortcuts accounts, which aren't reachable from here.

   **Extended 2026-08-21 — automatic capture at both ends of a trade,
   video for short ones:** the owner's real ask was bigger than a single
   screenshot at exit — a picture at entry AND exit (plus maybe one in
   between) for longer trades, and a full screen recording for short ones
   (his cutoff: under 15 minutes). Backend groundwork for this is built
   and tested:
   - The backend now notices the moment a position *opens*, not just when
     one closes, and fires a new notification for it (`notifyTradeOpened`
     in `pushcut.js`) — this didn't exist before; only closes were ever
     detected.
   - A one-time check fires automatically 15 minutes after a position
     opens: if it's still open at that point, a second notification
     (`notifyTradeStillOpen`) prompts stopping and discarding the
     recording — this is the manual "stop recording" safety net the owner
     agreed to, since a fully automatic timer on the phone itself
     couldn't be verified as reliable from here.
   - The existing close notification now carries a `video` vs
     `screenshot` flag based on how long the trade was actually held
     (matches the 15-minute cutoff), so one Shortcut can branch instead of
     needing a separate notification for the close event.
   - Confirmed while building this: the backend's real-time connection to
     Schwab already reacts to a fill within ~2 seconds, not the slower
     5-minute check — meaning the exit-side timing is already fast enough
     for this to work well on a short trade. Tested with a mocked
     Schwab/Pushcut layer end-to-end: open → quick close correctly fires
     video mode; open → never closes correctly fires the 15-minute
     safety net and no close notification; a historical backfill never
     triggers any of this (would otherwise flood notifications for old
     trades).

   **Video storage — built and tested (2026-08-22).** The owner created a
   free Cloudflare R2 account and a storage "bucket" named
   `strat-journal-videos`. The backend now talks to it using the same
   toolkit Amazon's own cloud storage uses (R2 speaks the identical
   protocol), added as new files/routes rather than reusing the
   screenshot-database approach — a video is far too big for that. New:
   `videoStorage.js` (upload a video, and hand out a temporary link to
   watch one — the storage is private, not a public web address, so
   nothing can play a video without one of these short-lived links), plus
   three new addresses on the backend: one for the phone to upload a
   video to, one for the app to check what's waiting to be matched to a
   trade, one to fetch a watch-link. Tested with a stand-in (fake) version
   of the storage connection — wrong key, storage not yet configured,
   missing file, missing timestamp, a real upload going through
   correctly, and the watch-link request all checked out; 14/14 passed.
   NOT verified against the owner's real Cloudflare account — the code
   never touches real cloud storage during automated testing, on purpose,
   so this still needs a real phone test once the Shortcuts below exist.

   **Real-device finding 2026-08-22 that changed the plan: iOS does not
   allow Shortcuts to start or stop screen recording at all**, confirmed
   by the owner's own phone (neither action exists in the Shortcuts
   action picker, even after adding Screen Recording to Control Center).
   This is a deliberate Apple privacy restriction, not a settings problem
   — no amount of searching or configuring unlocks it. That means true
   automatic *video* capture is not achievable through Pushcut+Shortcuts
   at all; it needs a real, separately-installed iPhone app with its own
   one-time recording permission (see task 13, newly split out below).
   The video storage/backend pieces above stay built and untouched —
   they're exactly what that future app will use once it exists.

   **The good news: `Take Screenshot` (a single instant picture, as
   opposed to continuous recording) IS available** — confirmed on the
   owner's phone. That means the *photo* half of the owner's original ask
   (a picture at entry, one at the 15-minute mark for a longer trade, and
   the existing exit picture) can be made fully automatic — zero taps —
   using only what's already built, no native app required. This is now
   the active build.

   Also found and fixed while wiring this up: not every iOS version
   offers "Unix Time" in the Shortcuts date-format list (the owner's
   didn't) — `/media/upload` and `/media/upload-video` now also accept
   an ISO 8601 date string as the timestamp, so the Shortcut isn't
   fighting whatever format list happens to be on screen. Tested (9/9
   checks): Unix-seconds timestamps still work exactly as before, ISO
   8601 now also works and stores the identical value, invalid/missing
   timestamps are still rejected.

   **What's left needs the owner's phone and Render's settings — not more
   code:**
   1. On **Render**, add four new settings (same place `APP_SECRET` etc.
      already live): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
      `R2_SECRET_ACCESS_KEY` (the three values from creating the storage
      key), and `R2_BUCKET_NAME` set to `strat-journal-videos`. (Done by
      the owner — R2 storage itself confirmed working from the code side;
      not yet confirmed with a real phone upload.)
   2. Two more Pushcut notifications beyond the original one from earlier
      in this task (one for "trade opened," one for "still open after 15
      minutes"), plus two more Render settings so the backend knows their
      exact names: `PUSHCUT_NOTIFICATION_NAME_OPENED` and
      `PUSHCUT_NOTIFICATION_NAME_STILL_OPEN` (pick any names — whatever's
      set here must exactly match the notification names created in the
      Pushcut app, same rule as the original). Done by the owner.
   3. Two new Shortcuts to build (in progress with the owner
      2026-08-22): "Trade Opened" and "Trade Still Open," each just
      `Take Screenshot` followed by uploading it to the existing
      `/media/upload` address. The existing "Trade Closed" Shortcut from
      earlier in this task needs no changes at all. Owner ran "Trade
      Opened" once by hand on 2026-08-23 (screen visibly flashed as
      expected) but had no way to see whether the picture actually
      arrived, since a manual test has no real trade to auto-attach to
      inside the Journal itself. **Confirmed working 2026-08-23** — owner
      checked the new preview page below and the picture was there and
      accurate. "Trade Opened" is done.

      **Pushcut connection quirk found 2026-08-23**: Pushcut's own
      "Run Shortcut" picker (Default Action → Shortcut → pick from list)
      did not list "Trade opened" at all, even after fully closing and
      reopening Pushcut, even though the shortcut existed, was saved, and
      already worked when run by hand. Cause not confirmed (Pushcut's
      internal shortcut list appears to go stale for newly-created
      shortcuts). **Fix that worked:** set the Default Action's type to
      "URL" instead of "Shortcut," with the address
      `shortcuts://run-shortcut?name=Trade%20opened` (iOS's own built-in
      "run a shortcut by name" address — %20 stands in for the space).
      Confirmed working end-to-end: tapping the Pushcut notification
      opened Shortcuts and ran "Trade opened" (spinner then a screen
      flash). Same fix needed for "Trade Still Open" once that shortcut
      exists — same URL pattern with its own name.

      **Full end-to-end confirmed working 2026-08-23.** After the URL fix
      above, real testing (screen recording reviewed frame-by-frame)
      turned up two more real bugs, not phone user error — both are
      known iOS/Pushcut flakiness where a setting silently doesn't save:
      (1) the Default Action URL from the fix above had reverted to "No
      action" on its own after being set and closed out of — re-set it
      and confirmed by fully backing out and back in before it stuck; (2)
      the "Current Date" timestamp chip's format had separately reverted
      away from ISO 8601, causing the server's "Missing or invalid
      timestamp" error — reset back to ISO 8601 fixed it. Also found and
      fixed along the way: the shortcut's `key=` was still the literal
      placeholder text `YOUR_APP_KEY` rather than the owner's real App
      Key (his real one — never written in this file), which was silently rejected by the server as
      "Forbidden" until corrected. **Lesson for building "Trade Still
      Open" and any future Pushcut-triggered shortcut:** after wiring up
      Default Action and any date-format chip, close fully out and back
      in to *re-check* both settings actually stuck before trusting a
      test — don't assume a save was permanent just because it showed
      correctly right after setting it. Final proof: the shortcut's own
      alert showed the real server response, `{"ok":true,"id":"..."}`,
      confirming the picture was accepted.

      **"Trade Still Open" built and confirmed working 2026-08-23,
      same session** — duplicated from "Trade opened," Pushcut's Default
      Action set to the URL-scheme fix the same way, worked on the first
      try (`{"ok":true,...}`). Both automatic-photo Shortcuts are now
      built and proven.

      **Turned out the pre-existing "Trade Closed" Shortcut ("Take Trade
      Screenshot") did need changes after all** — the "needs no changes"
      assumption above was wrong. Two real problems found and fixed
      2026-08-23: (1) it had no Default Action at all (relied on
      expanding the notification and tapping a separate button — an
      extra step, inconsistent with the other two and with the owner's
      zero-friction goal), fixed the same way as the other two
      (`shortcuts://run-shortcut?name=Take%20Trade%20Screenshot`); (2)
      its timestamp was wired to "Shortcut Input" (expecting something
      handed in from outside) instead of generating its own "Current
      Date" like the other two — swapped to match.

      **Second real bug found across all three Shortcuts, same day:**
      the "Current Date" chip has its own separate **"ISO 8601 Time"**
      toggle, off by default — with it off, the timestamp sent is a bare
      date with no time of day (e.g. "2026-09-15"), which would silently
      break the app's 10-minute entry/exit matching window for every
      screenshot. Confirmed and turned ON for all three Shortcuts. Worth
      remembering for any future Shortcut that sends a timestamp this
      way: always check this toggle specifically, it's easy to miss.

      What's left for Path 1 (automatic photos): all three Shortcuts are
      now built, fixed, and individually test-confirmed.

      **UX polish added 2026-08-23:** tapping any of these three
      notifications necessarily switches away from whatever app the
      owner was looking at (opening a `shortcuts://` address always
      switches to the Shortcuts app — a hard iOS limit, not something
      that can be configured around) — the owner was previously left
      sitting in the Shortcuts app afterward and had to manually swipe
      back. Fixed by removing the temporary debug step (Show Alert /
      Stop and Output — each required a manual "OK" tap and would have
      interrupted every real trade) from all three Shortcuts and adding
      an **"Open App" → TradingView** step at the end of each instead.
      Confirmed working on all three: notification tap → brief flash →
      automatically lands back on the TradingView chart, no manual
      swipe-back needed. (One-time "Allow to output 1 app?" permission
      popup appears the first time each shortcut runs this new step —
      tap Always Allow, doesn't ask again.)

      **Real bug found right after the above, same day — the captured
      pictures didn't actually show TradingView.** Every test up to this
      point had only confirmed the server accepted the upload, never
      actually looked at the image content. Owner checked the preview
      page and none of the pictures showed TradingView — they showed the
      Shortcuts/Pushcut screen instead. Root cause: opening a
      `shortcuts://` address always switches the foreground app to
      Shortcuts *before* any of the shortcut's own steps run, so "Take
      Screenshot" — sitting near the start of each shortcut — was
      capturing that switch-over screen, not TradingView. The end-of-
      shortcut "Open App" from the earlier polish fix only returned to
      TradingView *after* the (wrong) picture was already taken.

      **Fix:** reordered all three Shortcuts to open TradingView *first*,
      wait 2 seconds for it to fully render, then take the screenshot —
      instead of taking the screenshot first and returning to TradingView
      after. Final order in all three: Open App (TradingView) → Wait (2s)
      → Take Screenshot → Get Contents of URL (upload). Also removed the
      "Show Alert"/"Stop and Output" debug steps that were still present
      on "Trade opened" (missed in the earlier cleanup pass). **Confirmed
      2026-08-23 by directly inspecting the uploaded images on the
      preview page** (not just a success response) — all three now show
      the actual TradingView chart. Lesson: a server "ok:true" response
      only proves the upload worked, never proves the picture shows the
      right thing — always check the actual image content after any
      change to what app is on screen when a Shortcut runs.

      Path 1 (automatic photos) is now fully built, fixed, polished, and
      verified against actual image content. All that's left is a real
      live trade to confirm the whole pipeline end to end outside of
      manual testing.

   Added 2026-08-23 to make that checkable: a plain read-only web page,
   `GET /media/preview?key=...` (same App Key as everywhere else in the
   app), that shows every screenshot/video still waiting to be matched —
   newest first, pictures shown directly, nothing technical to read. Lets
   the owner check "did my Shortcut actually upload something" straight
   from Safari, on demand, without waiting for a real trade or reading
   raw data. Doesn't delete or change anything. Tested (11/11 checks):
   right/wrong/missing key, correct page shows up, screenshot and video
   counts, images render, video "Play" links work, newest-first order,
   and a deliberately malicious stored value can't break the page.

7. **Add daily/weekly risk-rule tracking** — a fixed risk-% per trade and a
   max-loss limit, written down and enforced/tracked in the journal.
   **Status: Built and tested (2026-08-19).** New "Risk Rules" card on
   the Journal tab (Account Size, Max Risk % Per Trade, Daily Max Loss,
   Weekly Max Loss). The New Trade form now shows a live defined-risk
   check as Contracts/Option Entry Price are filled in — contracts × 100
   × entry price is always the exact worst-case loss here, since every
   trade is bought to open, never sold to open, so this needed no live
   options data to be accurate. Dashboard has a new "Risk Rules" card
   showing today's and this week's net P&L against the configured
   limits, flagging "AT/OVER LIMIT" when hit (Monday-based week).
   Also fixed a small pre-existing crash risk found along the way: the
   FTFC ladder would throw (and silently kill the rest of the Dashboard
   render) if the most recent trade was ever missing its `ftfc` object.
   Verified with a full browser test: settings round-trip, per-trade
   banner math for over/within-limit/empty cases, Dashboard tracking
   under and over the daily limit with exact dollar totals, and the
   empty-state when no limits are set — 21/21 checks passed, zero
   uncaught errors. NOT verified: how it actually looks/feels on a real
   phone — worth a glance next time the app's open.

8. **Backtesting, including improving Bar Replay's underlying data
   quality — combined into one task 2026-08-23, previously tracked as two
   separate items** (hypothetical entries/stops/targets run against
   historical replay data).
   **Status: BUILT AND TESTED 2026-08-28 (strat-journal-backend PR #27,
   strat-journal-app PR #40) — the full update is further down this entry.
   The "needs proposal first" note below is the ORIGINAL framing, kept for
   context; it was overtaken when he asked for it outright.**
   Owner pointed out these aren't
   actually separate efforts: Bar Replay's reconstructed candle data is
   the same raw material backtesting would need to run hypothetical
   entries/stops/targets against, so "improve Bar Replay data quality"
   (the old task 6) was really a prerequisite piece of backtesting, not
   its own independent task. Merged so they get proposed and built
   together.

   Also confirmed 2026-08-23, from an earlier conversation not visible in
   this codebase (predates this Claude Code project): Bar Replay was
   originally built as a substitute for automatic screen recording,
   before real automatic picture/video capture existed for either the
   phone or a computer — the code comments describing it that way were
   the actual evidence for this, not a guess. Discussed and decided to
   keep it anyway even now that real automatic capture exists (see task
   6 for phone, task 12 for computer): screenshots/video show what the
   owner actually saw (his own drawings, indicators, decision-making at
   the time); Bar Replay/backtesting works from precise, scrubbable
   market data and doesn't depend on a screenshot having been captured
   correctly at all — a real, independent safety net given how many
   genuine capture bugs were found and fixed the same night this
   decision was made. Worth the owner honestly checking whether he
   actually opens Bar Replay in practice before investing further in it,
   but the technical case for keeping it stands on its own regardless.

   **Status update 2026-08-28: BUILT (strat-journal-backend PR #27,
   strat-journal-app PR #40) — 41 + 26 + 25 checks.** The owner asked for
   it outright, which overtook the proposal step. Built deliberately as
   two separate halves: the computer finds every occurrence of a chosen
   setup in real past price data and counts what actually happened next
   — how often it won, how often it lost, how big each was, and which
   timeframe it did best on — and only then does the AI read those
   finished numbers and describe the patterns in them. The AI is not
   permitted to produce a figure of its own, so nothing it reports can
   be invented. The screen sits at the top of the AI tab: pick a ticker,
   one or more setups, one or more timeframes, how far back, and a
   target.

   **Not yet run against real market data.** And the multi-timeframe ask
   — broadening formation drawn on the 30-minute chart, entry taken off
   its bottom on the 5-minute — is designed but not built. It is limited
   by how far back the broker keeps minute-by-minute price data, roughly
   a month, which is why a cheaper outside source of history was
   researched (Alpaca's free tier gives seven-plus years of
   minute-by-minute stock data at no cost, which is what this needs —
   stock data for SPY and IWM, not expensive options data).

9. **Fix candle-shrinking during playback.** The chart view was re-fitting
    itself every single frame, so candles got thinner and thinner as more
    of them appeared during Play.
    **Status: Fixed, unconfirmed on real phone.** Fixed and saved
    permanently on 2026-08-17 (commit `2f707e6` in `strat-journal-app`).
    Originally verified only against the chart's internal numbers, since
    the screenshot came back blank at the time (see task 4). Re-verified
    2026-08-21 by actually looking at the rendered chart (now that task 4
    is fixed) through several playback steps — candle width visibly held
    steady. Not yet confirmed on a real iPhone with real trade data.

10. **Replace the 3 broad Strat Setup labels with the owner's real combo
    list, and separate FTFC/Broadening Formation from being "strategies"
    of their own** (added 2026-08-21, from a full spreadsheet-vs-app
    comparison the owner asked for).
    **Status: Built and tested (2026-08-21).** The app previously had
    exactly 3 tags — "2-2 Reversal," "FTFC Continuation," "Broadening
    Reversal" — and the first of those was wrong: what it described (one
    candle retracing to the previous candle's 50% level, then reversing)
    is actually called a "1 Bar Rev Strat." FTFC and Broadening Formation
    were never their own strategies either — they're context that can
    apply on top of any real pattern.

    Replaced the picker with the owner's real 9-pattern combo list:
    2-1-2 Continuation, 2-1-2 Reversal, 3-1-2 Reversal, 2-2 Continuation,
    2-2 Reversal, 3-2-2 Reversal, 1-2-2 Rev Strat, 1 Bar Rev Strat, and
    PMG (Pivot Machine Gun) — each usable Long or Short via the trade's
    existing direction field, so no separate "Bullish"/"Bearish" version
    of each was needed. The automatic AI tagging (task 2) was updated to
    match — same conservative "only tag when confident" behavior, just
    against the real pattern list and told explicitly that FTFC/Broadening
    are context, not choices to pick from.

    Added a new, separate **Broadening Formation** yes/no toggle on the
    trade form — a simple manual toggle, not AI-detected. The owner
    walked through the real mechanics in detail (a Broadening Formation is
    a compound outside bar, drawn right-to-left off the previous range,
    redrawn as new candles form, tied to a timeframe's color flipping) —
    confirmed this is a genuine multi-step judgment call, not something
    with a hard number the app could check on its own, so automatic
    detection is intentionally NOT attempted here. Teaching the app to
    actually draw and detect these on its own is a real, separate future
    project, not part of this change.

    A related, bigger idea surfaced along the way and was deliberately
    NOT built: the owner's source material describes FTFC in more depth
    than the app currently uses — a "Control" hierarchy (monthly = biggest
    picture, weekly, daily, down to the 60-minute candle for "right now"),
    "Conflict" (when 1-2 timeframes disagree), and "Change/Override" (a
    timeframe's color flipping, sometimes overriding a bigger timeframe
    temporarily). The app's FTFC check today is simpler (any 4+ consecutive
    timeframes aligned). Left as-is for now — flagged as its own possible
    future task rather than folded in silently.

    Also confirmed and NOT yet built at the time: the owner wants the AI's
    auto-tagging to eventually also look at the actual screenshot/video
    captured at trade execution (task 6's screenshot pipeline, and
    eventually task 13's video), not just candle price data — both to help
    the AI decide, and for the owner's own later review. Sequenced after
    task 6's remaining phone-side setup at the time. The screenshot half of
    this is now built — see task 11.

    Tested end-to-end in an automated browser: all 9 patterns render and
    are individually selectable, the Broadening toggle can be turned on
    and off without accidentally clearing whichever pattern is selected
    (a real bug caught and fixed while building this — both controls
    share the same visual styling and almost shared the same
    "clear selection" logic), a full save saves both fields correctly, the
    Journal shows a new "📐 Broadening" badge on tagged trades, and
    reopening a saved trade for editing correctly re-shows both the
    right pattern and the right toggle state. The stand-in (fake) AI
    response test also confirmed the classifier now accepts the new
    pattern names and still correctly rejects anything not on the list or
    below high confidence. NOT verified: how the new picker actually looks
    and feels tapping through it on a real phone.

11. **Have the AI look at a trade's actual screenshot as extra evidence
    when auto-tagging its Strat Setup**, once one exists (added 2026-08-21,
    a promised follow-up from task 2/10).
    **Status: Built and tested (2026-08-21).** Only reaches trades the
    frontend already holds a screenshot for locally (`shotEntry`, or
    `shotExit` as a fallback if no entry shot exists) — the backend's own
    fully-automatic tagging that runs the instant a trade closes (task 2)
    still can't use this, since a screenshot only exists after the owner's
    phone actually captures and uploads one, which can take anywhere from
    seconds to several minutes after the trade closes. Two places now use
    it, both already screenshot-aware without needing to be told to look:

    1. **The manual "Classify Trades" button** (task 2) — was already
       sending the whole trade to the AI, so once a trade has a screenshot
       attached, this automatically includes it now with no separate
       change needed there.
    2. **New:** the moment a screenshot lands and gets auto-attached to a
       trade that's still "Needs Setup," the app now immediately asks the
       AI to try again with that screenshot included — rather than the
       owner having to notice and tap "Classify Trades" themselves.
       Skipped while a manual bulk classification is already running, so
       the two never overlap on the same trade.

    On the AI side: when a screenshot is present, it's sent to Gemini
    alongside the candle-price data as a real image, with instructions to
    treat it as supporting visual evidence (the pattern's shape, any lines
    the owner drew) rather than something that overrides the candle data.
    Same conservative rule as always — only tags when confident. A trade
    tagged this way now shows a small camera icon next to its Setup badge
    in the Journal, so it's visible after the fact which tags had a real
    screenshot behind them versus candle data alone.

    Tested with a stand-in (fake) AI response and a stand-in (fake)
    backend server: confirmed the image actually reaches the request in
    the right format when a screenshot exists, confirmed the request
    correctly has no image and says so in the prompt when one doesn't,
    confirmed the entry-screenshot-preferred / exit-screenshot-fallback
    logic, confirmed a malformed screenshot value is skipped rather than
    crashing the request, and ran the full path end-to-end in an automated
    browser (screenshot arrives → gets attached → AI re-tries and tags it
    using that screenshot → Journal badge shows the camera icon) — all
    checks passed. NOT verified: a real screenshot from the owner's actual
    phone once task 6's remaining setup step is done, and whether the
    screenshot genuinely improves the AI's accuracy in practice (only
    something a real run over time can show).

12. **Capture the exact entry/exit moment when trading from a laptop, not
    just a phone** (added 2026-08-22, owner's own note to revisit).
    **Status: Built 2026-08-23, not yet installed/tested on a real
    computer.** Phone and laptop are different problems: everything task 6
    relies on (Pushcut notifications, iOS Shortcuts, screen recording) is
    iPhone-only and has no equivalent trigger mechanism on a computer.

    Key advantage over the phone: unlike iOS, a computer does NOT have
    Apple's restriction requiring a person to physically tap something
    before a screenshot can be taken — true zero-click automatic capture
    is genuinely possible here, not just a nicer manual step.

    First design (a background helper program installed on the owner's
    specific MacBook) was **dropped 2026-08-23 — owner does not always
    trade from the same computer, and travels between locations/machines
    a lot**, so anything tied to one specific computer's operating system
    is the wrong shape. Built instead as a **browser extension**, since it
    works identically across Windows/Mac/Linux (any Chrome-based browser)
    rather than being tied to macOS specifically — a much better fit for
    someone who switches computers, even though it still requires
    installing it once on each computer actually used for this (no way to
    add automation to a machine never set up in advance — e.g. a
    public/borrowed computer still couldn't get this).

    **Backend half — built, tested, merged (PR #13 on strat-journal-
    backend):** a new `browserEvents.js` queue (`GET`/`DELETE
    /browser/events`), wired into `cron.js` at the exact same three points
    the Pushcut notifications already fire (trade opened / still open
    after 15 min / closed), using the trade's real timestamp, not "now."
    Tested (21/21 checks total): the queue routes directly, and the
    `cron.js` wiring end-to-end with the real matcher and every other
    dependency mocked (including intercepting the 15-minute safety-net
    timer so the test doesn't wait 15 real minutes).

    **Extension half — built, not yet installed anywhere real:** lives in
    the frontend repo under `browser-extension/`. A small Chrome extension
    (Manifest V3) with:
    - `background.js` — once a minute (Chrome's alarm system won't go
      faster than that), polls `/browser/events`, and for each one
      captures whatever browser tab is currently active and uploads it to
      the same `/media/upload` endpoint the phone already uses, then
      deletes the event so it isn't captured twice.
    - `options.html`/`options.js` — a settings page for the same Backend
      URL and App Key the Journal app itself uses.
    - `popup.html`/`popup.js` — a small toolbar-icon status view (last
      checked, last error, how many events were found/captured) so the
      owner can see it's working without needing developer tools.
    - Icons generated from the app's own existing icon.
    Tested (6/6 checks) on the pure address-building logic (the pieces
    with no dependency on an actual browser); the browser-specific parts
    (`chrome.tabs.captureVisibleTab`, `chrome.alarms`, the install flow
    itself) **cannot be tested from here — no browser available** and
    need real-device verification the same way the phone Shortcuts did.

    **Honest limits to know before testing:**
    - Requires the **`<all_urls>`** permission (needed so the extension
      can capture a tab automatically, without a click, regardless of
      what site is showing) — Chrome will show a broad-sounding warning
      ("Read and change all your data on all websites") when installing.
      Expected for what this needs to do, not a red flag.
    - Captures **whatever tab is currently active** — same requirement as
      the phone had with TradingView needing to be the on-screen app.
    - Up to about a **minute of lag** between the real trade event and the
      extension noticing it (Chrome's alarm system's fastest setting),
      versus the phone's near-instant push notification.
    - Only works while that **browser window is open** on that computer —
      expected, not a bug.
    - Only exists on computers where it's been installed ahead of time —
      cannot add itself to an unfamiliar/borrowed machine.

    **Not yet done:** loading it into a real browser (`chrome://extensions`
    → Developer mode → "Load unpacked" → select the `browser-extension`
    folder), entering the Backend URL/App Key in its settings, granting
    the one-time permission, and a live test to confirm a real capture
    actually works end to end.

13. **Build a real iPhone app for automatic video recording — combined
    2026-08-23 with the earlier "native app for zero-tap session
    recording" idea, previously tracked as two separate items.** First
    proposed 2026-08-19 and left deferred at the time (after that session
    spent significant effort on iOS's home-screen web-app limitations —
    see task 3 — since a real, separately-installed app sidesteps those
    entirely), then independently split out again on 2026-08-22 from
    task 6, once real-device testing confirmed iOS Shortcuts cannot start
    or stop screen recording at all — a deliberate Apple privacy
    restriction, not something more configuration fixes. Both entries
    were the same underlying idea described at two different points;
    merged into one.
    **Status: Not started — this is the "native iOS app" idea noted in
    CLAUDE.md's Feature Status section (Control Center tile, ReplayKit
    consent, Personal Team signing re-signs roughly weekly), now
    confirmed to be the only real path to automatic video** (the
    automatic-photo half of the original ask doesn't need this — see
    task 6). The mechanism: a real, separately-installed app (not a
    website) can ask the owner once, ever, for permission to record the
    screen; after that one-time consent, the app can start and stop
    recording in code on its own, woken by a signal from the backend
    using the same trade-open/close detection already built for task 6.
    The finished recording would upload to the same R2 video storage
    already built and tested. Real scope, not to be underestimated: a
    separate codebase in Swift/Xcode on the owner's Mac, a decision on
    paying Apple's $99/year developer fee vs. re-signing a free app
    roughly weekly, setting up push notifications so the backend can wake
    the app, and live testing to confirm the wake-and-record step is
    actually reliable. Owner's own sequencing: get task 6's automatic
    photos fully working and confirmed first, then start this as its own
    dedicated effort.

    **He asked directly how this would get built, 2026-09-01** -- "how do
    we build out the fully automatic version with its own app?" and "how
    do we build out the video capture portion?" A full plain-English
    answer was given in that session: the four stages (an app that
    records on one-time consent; a way for the server to wake it; the
    upload and trimming to each trade; keeping it signed), what each one
    costs him in time and money, and the one decision that has to come
    first -- Apple's $99/year fee versus re-signing a free app roughly
    every 7 days on his own MacBook. **Nothing has been built. Needs his
    answer on the fee before it can start**, and his own sequencing above
    still stands: task 6's automatic photos confirmed on a real trade
    first.

14. **Track stock share trades (buying/selling shares of a company), not
    just options** (added 2026-08-23, owner's own question). **Status: CANCELLED by the
    owner 2026-08-28 — "we don't need share tracking. I won't be
    purchasing shares with this particular brokerage." Kept here because
    the gap below is real, and would apply again if he ever changes
    brokerage or starts buying shares.**
    Right now, share trades are completely invisible to this
    app — not mismatched, simply thrown away before they're ever stored.
    Confirmed in `schwabClient.js`'s `extractOptionFills()`: every fill
    from Schwab is checked with `if (ti.instrument?.assetType !== 'OPTION')
    continue;`, which silently skips anything that isn't an options
    contract. Buying shares today produces no trade in the Journal, no
    matching, no automatic pictures — nothing.

    This is a real feature to design, not a quick fix, because several of
    the app's core rules are built specifically around how options work
    and don't have a share-trading equivalent yet:
    - **Direction (Long/Short)**: currently comes from call vs. put
      (`dirFromPutCall` in `matcher.js`). Shares have no call/put — would
      need to come from buy vs. sell instead (buy shares = Long, short
      shares = Short).
    - **Profit calculation**: the app currently never needs to flip the
      sign because the owner always buys options to open. That same
      shortcut only holds for shares if the owner never shorts stock; if
      short-selling shares is ever done, profit calculation needs its own
      sign-flip logic, same as options already have for Short bets.
    - **Realized R:R math**: built around "the option's price vs. the
      underlying stock's price" being two separate things. For a share
      trade, the position *is* the underlying — this calculation needs
      its own version rather than reusing the options one.
    - **`isOpen`/`isClose` in `matcher.js`** currently key off
      options-specific instruction strings (`BUY_TO_OPEN`, etc.) that
      Schwab may not report the same way for equities — needs checking
      against real Schwab data before writing the matching logic.

    Not blocking any current work — flagged here so it isn't forgotten,
    to be scoped and built as its own dedicated effort when prioritized.

15. **Record the actual Stop Loss *rule*, not just a dollar price** (Gap 2
    from a spreadsheet-vs-app comparison done in a separate conversation,
    surfaced back into this project 2026-08-23 after being found
    untracked here). Owner's spreadsheet writes out the real stop rule in
    words ("30% against trade," "682.67 (50% of mark of trigger candle),"
    "10%-15% stop"); the app's Stop field only holds a single number, with
    nowhere to record *why* that's the stop. **Status: BUILT AND TESTED
    2026-08-27 (strat-journal-backend PR #26, strat-journal-app PR #36) —
    30 + 25 backend checks, 21 browser checks. Not yet run against live
    Schwab data or a real trade.**

    Built larger than the task as written. The owner offered his own
    rules, which turned out to be ONE rule rather than nine: the stop is
    the bottom of the candle before the entry (the top, if Short), or the
    halfway point of that candle when it was a large one. So the app does
    not merely record the rule — it applies it and works the stop out
    itself.

    Why that matters more than the original task: Schwab cannot supply a
    Strat stop, because it is a line drawn on the underlying's chart and
    never an order sent to the broker. Every auto-imported trade has
    therefore arrived with the stop blank — and since realized R:R is
    computed from the entry-to-stop distance, **realized R:R has been
    empty on essentially every automatically synced trade.** That is the
    single most useful number in the journal, missing from almost all of
    it. This fills it in.

    Decisions taken, each flagged to the owner rather than buried:
    - **Short mirrors Long** (bottom becomes top). He described the long
      side only; this is an assumption, not his words.
    - **"Large" is measured against the MEDIAN range of the previous 20
      bars**, not the mean — one freak candle would drag a mean up and
      make everything after it look normal. Threshold starts at 1.5x and
      is a setting, because "rather large" is his judgement and no number
      chosen here would be his.
    - **His timeframe varies**, so resolution runs most-specific first:
      a timeframe set on the trade, then one set for that setup, then his
      general default. Per-setup defaults exist because the timeframe
      plausibly varies WITH the setup rather than at random.
    - Bars group against the 9:30 ET session open, so an hourly bar runs
      9:30-10:30 the way a charting app draws it.
    - Never overwrites a stop he typed himself.

    Still open: he has not yet checked a computed stop against a trade he
    remembers. That is the next thing, and it is his call whether the
    1.5x threshold is right.

16. **Show trade Notes on the main trade list, not just inside the Edit
    screen** (Gap 3, same source as task 15). Owner's spreadsheet has
    Notes as a column visible at a glance; the app saves Notes but only
    shows them after tapping into a trade's Edit screen. **Status: BUILT
    AND TESTED 2026-08-27 (strat-journal-app PR #37) — 15 browser
    checks.**

    Notes now sit on the trade card, in the reading typeface rather than
    the monospaced one the figures use, with the trader's own line breaks
    kept. Trimmed to three lines and tapped to open, so one long note
    cannot push every other trade off screen.

    Two things worth remembering from building it:
    - The trim must be applied to the TEXT, not to the padded box. Clamp
      the box and a sliver of the next line shows through inside its own
      padding, which reads as a rendering fault. Found by looking at a
      screenshot, then pinned by a check asserting the trimmed height is
      exactly three lines.
    - Notes are free text and were about to be dropped into the page
      unescaped — a note containing "<" would have silently swallowed the
      rest of the card. There was no escaping helper anywhere in the
      frontend before this.

    (Gap 1 from that same comparison — strategy labels too broad, no way
    to note which timeframe a setup happened on — was already the exact
    thing that became task 10's 9-pattern combo rebuild, done and tested
    2026-08-21, before this conversation surfaced the other two gaps.)

17. **Let FTFC alignment and Broadening Formation genuinely factor into
    how a trade gets classified, not just sit as separate disconnected
    data** (added 2026-08-23, owner's own clarification). **Status: BOTH
    HALVES NOW DONE (2026-08-31) — he answered the open question himself.**

    Part (a), showing the combo and the alignment together rather than as
    two unconnected summaries, was delivered on 30 August: the Setup and
    Play cards each split into "taken WITH the timeframes" and "not with
    them".

    Part (b) — he answered both open questions directly: YES the AI may
    use timeframe alignment as evidence for the combo, and YES it should
    spot a Broadening Formation itself, reversing the earlier decision,
    because it cannot pick "Broadening Formation Scalp" as the play
    otherwise. He also corrected the naming: he reads 2U-2D (Bearish) and
    2D-2U (Bullish), not Reversal/Continuation, for every combo. Built in
    strat-journal-backend PR #50; his own toggle still wins.

    **The original open question, kept for the record:** Two related but
    different asks, worth telling apart:

    (a) **Record whether each classified combo was taken with FTFC
    aligned and/or off a Broadening Formation, together with the pattern
    name** — not as two separate unconnected summaries the way the
    Dashboard shows them today (confirmed by reading `index.html`: setup
    performance and FTFC performance are computed as two independent
    breakdowns with no combined view). This part is straightforward:
    `ftfcConfirmed`/`ftfcDirection` are already computed per trade, and
    the Broadening Formation toggle already exists on the trade form —
    they just need combining into one view/analysis instead of staying
    separate.

    (b) **Whether the AI should be allowed to use FTFC/Broadening as
    evidence when deciding *which* of the 9 patterns a trade was** — this
    is a real change to `aiClient.js`'s prompt, which currently tells the
    model explicitly "FTFC alignment... should not affect which pattern
    you pick," a deliberate choice made in task 10 after the owner
    confirmed FTFC/Broadening aren't real pattern types of their own.
    Loosening that to "use as supporting evidence" is a reasonable
    reading of the owner's ask and doesn't have to contradict task 10 (the
    9 patterns stay the only valid output either way) — but it directly
    runs into a SEPARATE, already-settled finding from that same task 10:
    the owner himself confirmed Broadening Formation is "a genuine
    multi-step judgment call" (a compound outside bar, drawn right-to-
    left, redrawn as new candles form, tied to a timeframe's color
    flipping) that the app deliberately does NOT try to auto-detect —
    only a manual yes/no toggle exists. Before building (b), needs the
    owner to confirm: is the AI meant to now attempt recognizing a
    Broadening Formation itself from the candles/screenshot as supporting
    evidence (reversing that earlier decision), or only ever use the
    owner's own manual toggle (already set by hand) as the FTFC/Broadening
    context it's allowed to weigh?

18. **"Test Classification" tool — try the AI classifier against a
    made-up chart (drawn, AI-generated, pulled from the internet, or just
    described) without it needing to be a real trade, and give feedback
    on whether it got it right** (added 2026-08-23, owner's own request,
    to sanity-check/improve the classifier while not currently in any
    real trades). **Status: Built and tested 2026-08-23.**

    **Backend (PR #14 on strat-journal-backend):** new `POST
    /ai/test-classify` reuses the real classifier's prompt-building via a
    shared `runClassification()` — refactored out of `aiClient.js` so the
    real automatic tagging (`classifyStrategy`, behavior unchanged) and
    this new sandbox path (`testClassifyStrategy`) share one prompt
    instead of two copies. Unlike real auto-tagging, the sandbox version
    always returns the model's actual answer — even "unclear" or low
    confidence — instead of hiding it, since the point is to see what the
    AI actually thinks. New `aiTestFeedback.js` stores correct/incorrect
    feedback (with the image) via `POST`/`GET /ai/test-classify-feedback`
    for later review. Two real bugs fixed along the way: the prompt
    claimed Broadening Formation status was "included below as context"
    but never actually included it, and FTFC confirmed printed the
    literal word "undefined" when missing. Tested (33/33 checks):
    `classifyStrategy`'s existing behavior fully unchanged, the new
    sandbox function's different behavior, both new routes' auth/
    validation/round-tripping.

    **Frontend (PR #21 on strat-journal-app):** new "Test Classification"
    card on the AI Analyst tab — picture upload, typed description,
    Direction/FTFC/Broadening Formation, a Classify button showing
    strategy/confidence/reasoning, Correct/Incorrect feedback (Incorrect
    prompts for the real pattern + notes), and a "Past Test Feedback"
    history list. Tested in a real browser via Playwright (19/19 checks):
    empty-input validation, correct request payload, result rendering,
    the feedback flow end to end, and the history view.

    **Corrected same day, right after the above shipped:** owner clarified
    the actual point is to classify **strictly from the picture (or a
    typed description), with zero other hints** — no direction, no FTFC,
    no Broadening Formation — the same way he's testing his own eye, not
    handing the AI answer-adjacent context a real trade wouldn't give it
    for free. Those three fields were pure Claude-added scope creep beyond
    what was actually asked for. Removed (strat-journal-app PR #22) —
    the tool is now just picture-or-description, then Classify. Also
    fixed a real related bug on the backend (strat-journal-backend PR
    #15): `ftfcConfirmed: !!body.ftfcConfirmed` turned "not provided" into
    an explicit `false` claim rather than genuinely absent (n/a) — didn't
    matter before since real trades always have this field, but would
    have quietly broken the "zero hints" guarantee here. Tested (5/5 +
    10/10 checks): omitted fields stay `null`/absent from the request
    entirely, an explicitly-sent `false` is still respected as a real
    false, and the simplified UI no longer sends `dir`/`ftfcConfirmed`/
    `offBroadeningFormation` at all.

    **First real-phone test 2026-08-23 failed** — a real annotated
    screenshot (with a hand-drawn trend line) returned a generic
    "Classification failed — check server logs" error, which the owner
    has no way to act on. Found two real, likely-related gaps (PR #16 on
    strat-journal-backend), neither ever caught before because every test
    up to this point used a short, hand-written stand-in Gemini response,
    never a real call analyzing a real photo: (1) the classify call's
    output-token budget (300) was likely too tight for a real image plus
    a full written "reasoning" explanation, risking a cut-off, invalid-
    JSON response; raised to 800, and a JSON-parse failure now throws a
    specific, readable error (with a snippet of what Gemini actually
    said) instead of a generic one. (2) the error message shown to the
    owner literally told him to check server logs — something he cannot
    do — now replaced with the real underlying error text so a failure is
    diagnosable from the app itself, without needing me to have server
    access I don't have anyway. Tested (8/8 checks): a real success case
    still works at the higher budget, a simulated truncated response now
    surfaces a specific useful error, and `classifyStrategy` (real
    automatic tagging) is confirmed unaffected — still returns `null` on
    any error, same as before.

    **Two more real, live-only findings from that same retry attempt
    (2026-08-23), each only discoverable by actually trying it — not
    something testing from here could have caught:**
    1. `GEMINI_API_KEY` was never actually set on Render at all, despite
       being listed in CLAUDE.md's expected environment variables — every
       AI feature (this tool, AI Analyst, real auto-classification) has
       likely been silently unable to reach Gemini this whole time. Owner
       created a real key via Google AI Studio and added it to Render.
    2. Once the key worked, Gemini rejected the hardcoded model name,
       `gemini-2.5-flash`, as "no longer available to new users" — Google's
       own error named `gemini-3.6-flash` as the replacement. Updated
       (PR #17 on strat-journal-backend) — one shared constant, so this
       fixes all three AI features at once. Not testable from here (no
       outbound access to the real Gemini API from this environment).

    **Retry after the model-name fix (2026-08-23) got a genuinely
    different response: "This model is currently experiencing high
    demand... try again later."** Not a bug — confirms the key and model
    name are both correct now, since the request reached Gemini and got a
    real (if temporary) capacity response, not a code/auth/name error.
    Google's side, not ours. Owner told to wait a minute and retry.

    **First successful real classification 2026-08-23** — the retry went
    through, confirming the whole chain (key, model name, image upload,
    Gemini call, response rendering) works end to end. The answer itself
    was "unclear," and the model's stated reason exposed a real design
    mistake of mine, not a model failure: *"No trade direction, entry
    markers, or explicit candle numbers/sequence data were provided...
    Without knowing which specific bar triggered the entry, the setup is
    ambiguous."* The test tool had been reusing the REAL TRADE
    classifier's prompt, which asks "what setup was this trade?" and leans
    on knowing the entry bar — but in this tool there is no trade and no
    entry bar, only a picture, so that question was unanswerable by
    construction. Stripping the context fields out (per the owner's
    "strictly from the picture" correction) made this worse, not better,
    because the underlying question was still trade-shaped.

    **Rebuilt as a chart-reading tool with three layered answers**
    (strat-journal-backend PR #18, strat-journal-app PR #23), which is
    also what the owner asked for directly: combo, FTFC, and Broadening
    Formation each judged independently, each allowed to be "unclear" on
    its own. The prompt now asks the answerable question ("read this
    chart and tell me what you see"), states plainly there's no trade or
    entry marker and not to assume one, and defines the Strat 1/2/3
    candle numbering (inside/directional/outside bar) inline rather than
    assuming the model knows it. Guardrails: don't infer FTFC from a
    single timeframe (usually correctly "unclear" from one image); only
    say yes to Broadening when the widening/megaphone structure is
    genuinely visible. The correction form is layered to match — combo
    dropdown plus a toggle each for FTFC and Broadening, every control
    seeded from what the AI guessed so correcting one thing doesn't
    overwrite the two it got right. Tested 27/27 backend (including
    regressions proving the real trade classifier is untouched) and 27/27
    in a real browser.

    **This resolves the open question in task 17(b)** — the owner's
    request that FTFC/Broadening factor into classification. The answer
    that emerged: in this sandbox the AI reads all three from the picture
    (there is no Schwab data to compute from), while real trades keep the
    existing split — FTFC computed mechanically, Broadening a manual
    toggle, per task 10's finding that it's a genuine judgment call.

    NOT yet confirmed: whether the AI actually reads a Broadening
    **CONFIRMED WORKING 2026-08-23** — after the fixes below, a real
    annotated chart classified successfully with all three layers:
    combo "2-2 Continuation" (high confidence), FTFC "unclear" (correctly
    refusing to infer it from a single 1W chart), and **Broadening
    Formation "yes"** with the reasoning *"Dashed white lines explicitly
    trace expanding higher highs and lower lows, forming a clear
    megaphone pattern."* That was the specific thing the owner wanted it
    to catch, and it caught it including his own hand-drawn annotation.

    **Interface pass 2026-08-23 (PR #26), four items the owner asked
    for:** the feedback buttons now visibly acknowledge a tap ("Saving…"
    plus disabling); a successful save clears the whole run (picture,
    description, classification detail) leaving a confirmation and a
    section ready for the next chart; the same classification can no
    longer be saved twice (blocks rapid double-taps AND "All Correct"
    followed by "Something's Wrong" — a failed save deliberately
    re-enables the buttons rather than stranding the result); and Past
    Test Feedback is now a scannable log rather than a wall of pictures
    — one compact line per test, tapped to expand into full detail
    including the chart image, held in memory so expanding is instant.
    Tested 19/19 in a real browser.

    **Reliability pass 2026-08-23, after the owner hit "Load failed" and
    asked how to stop having to manually retry.** "Load failed" is the
    phone giving up before any answer arrives — different from the
    earlier Google-side errors. Root cause is two slow things stacking:
    Render's free tier sleeps when idle (30-60s to wake) and a real chart
    analysis takes another 10-30s on top. Fixed in two layers:
    - **Backend (PR #19):** `callGemini` now retries transient failures
      itself — 429/503 (the "high demand" case), Google-side 5xx, and raw
      network failures — 3 attempts, 1s/2.5s backoff, plus a 60s timeout
      so a stalled connection can't hang. Deliberately does NOT retry a
      bad key, malformed request, or unknown model, since those fail
      identically every time and retrying would only delay showing the
      real reason (which mattered: the last two real bugs were exactly a
      missing key and a wrong model name). Benefits all three AI features.
      Tested 13/13, including fail-fast on 400/401/403/404 and a hard stop
      at 3 attempts rather than looping.
    - **Frontend (PR #24):** pings `/health` first so the cold start
      doesn't eat the real request's patience, then retries the classify
      call up to 3 times (3s/8s backoff) showing which attempt it's on.
      403/400 still fail immediately with the real cause named. The final
      error now says retries already happened rather than telling the
      owner to "try again" after he just watched it try three times, and
      offers a Try Again button so the picture doesn't need re-uploading.
      Tested 14/14 in a real browser, asserting wake-before-classify
      ordering (not just call count — the app has its own separate
      periodic health check, which is why a naive count read as 2).

    Between both layers there are now ~9 real attempts before the owner
    sees any failure at all.

    **Real root cause of the cut-off answers, found 2026-08-23 (PR #20 on
    strat-journal-backend).** The next run got far enough to show the
    actual problem: the model DID answer — `{"strategy": "2-1-2
    Reversal", "confidence": "high", "reasoning": "The green ` — and then
    stopped mid-word, roughly 20 visible tokens out of a 1200-token
    budget. **Newer Gemini models "think" before answering, and that
    internal reasoning is billed against the SAME `maxOutputTokens`
    budget as the visible answer.** The budget was being consumed almost
    entirely by thinking. Every earlier "raise the token limit" fix was
    treating the symptom.

    Fixed properly:
    - `thinkingConfig: { thinkingBudget: 0 }` on these calls — they're
      structured classifications with a schema already enforcing the
      shape, so chain-of-thought buys nothing. Includes an automatic
      fallback that drops the parameter and retries if a model rejects it.
    - Budgets raised anyway as headroom (2000 real / 3000 test+analysis),
      and the prompt now asks for one-to-two-sentence reasoning.
    - **Truncation is now detected rather than surfaced**: Gemini's own
      `finishReason: MAX_TOKENS` triggers one automatic retry at double
      the budget. An unparseable body is treated the same way, since
      schema-enforced JSON mode makes "complete but malformed" unlikely.
      An empty response now reports its finish reason (e.g. SAFETY)
      instead of crashing on `JSON.parse`.
    - New `callGeminiJson` centralizes call+parse+recover so all three AI
      features get this instead of each repeating it.
    Tested 19/19, including regressions proving network retries and
    fail-fast-on-403 still behave as before, and that `classifyStrategy`
    still returns `null` rather than throwing.

    Also fixed a small readability bug the same screenshot exposed
    (strat-journal-app PR #25): a server error ending mid-sentence ran
    straight into the appended retry hint, reading as one garbled
    sentence. The hint now renders on its own line.

    **The thinkingConfig fix broke it again — my own bug (PR #21).** The
    fallback added alongside `thinkingConfig` only triggered when the
    error text contained the word "thinking". `gemini-3.6-flash` rejects
    it with a generic **"Request contains an invalid argument"** that
    never mentions thinking, so the fallback never fired and the whole
    call failed. Conclusive that `thinkingConfig` was the cause: the run
    immediately before PR #20 produced a real (if truncated) answer from
    the same image, and it was the only thing that changed.

    Fixed: drop `thinkingConfig` and retry on **any** 400 while it's set,
    instead of pattern-matching error text — the rest of the request is
    unchanged from calls that already worked, and if the real cause were
    something else the retry fails identically and surfaces the same
    message, so nothing is hidden. Also: the config correction no longer
    consumes a transient-retry slot, and budgets were raised again (6000
    real / 8000 test+analysis) so the call still completes even when
    thinking CAN'T be disabled and eats part of the budget — which is the
    likely path on this model. Tested 15/15, including a test
    reproducing the exact error shape from the phone.

    **Lesson worth keeping:** four separate "fixes" here (bigger token
    limit → retries → disable thinking → fix the fallback) were aimed at
    symptoms, largely because the model's own error text kept being
    discarded before it reached the owner. Every real diagnosis in this
    sequence came from finally seeing the raw response or raw error.
    Surfacing real error detail to the screen was worth more than any
    amount of defensive guessing. Second lesson, more specific: **don't
    pattern-match on a third-party error's wording** — match on the
    status code plus what the request actually contained. The narrow
    string check here is precisely what turned a working fallback into
    a hard failure.

19. **Feed Test Classification corrections back into real trade
    classification ("the journal studies off its own test material")**
    (added 2026-08-23, owner's own idea). **Status: BUILT AND TESTED
    2026-08-23 (PR #22 on strat-journal-backend) — 20/20 checks. Not yet
    proven to improve real-world accuracy, which needs corrections
    accumulating over real use.**

    The owner's framing was that the journal should "update/upgrade
    itself + its memory" from what gets uploaded into Test
    Classification, so real auto-imported trades get classified using
    that accumulated knowledge. **Important correction made to that
    framing, and worth keeping straight:** the AI model itself cannot
    learn or retain anything between calls — every classification starts
    from zero, and nothing we send changes the model. Actual fine-tuning
    is a separate, expensive process not in scope here.

    What genuinely achieves the same outcome: **the journal remembers,
    and re-teaches the model on every single call.** Each classification
    request would include the accumulated corrections as worked examples
    ("here is a chart, here is what the AI guessed, here is what the
    trader said it actually was"). The model reads them fresh each time.
    Practical effect matches the owner's goal — the more he corrects in
    Test Classification, the better real trades get classified — and it
    is especially valuable because the corrections encode HIS
    interpretations, which generic prompt instructions can't. The
    `userNotes` field carries the most teaching value since it explains
    *why* something was wrong.

    What was actually built (2026-08-23):
    - `aiTestFeedback.js` gained `getTeachingExamples()`, which reads
      the correction log and picks which entries travel with the next
      classification. Entries marked WRONG get most of the budget
      (newest first) because they show exactly where the model's
      reading diverges from the owner's; a few confirmed-correct ones
      ride along so the model also sees what it already reads right.
      Hard cap of 20 total (15 wrong + up to 5 right).
    - `aiClient.js` gained `formatTeachingExamples()` and
      `loadTeachingBlock()`, which turn those entries into a plain-text
      "THE TRADER'S OWN PAST CORRECTIONS — study these before
      answering" block, spelling out for each one what the AI read, what
      the owner said it actually was, across all three layers (combo,
      FTFC, Broadening) plus his typed notes.
    - That block is appended to BOTH prompts: `runClassification()`
      (the real auto-imported trades) and `testClassifyStrategy()` (the
      sandbox tool), so the tool visibly improves as it's fed and real
      trades inherit the same accumulated knowledge.
    - Loading is fault-tolerant: if the correction log can't be read,
      classification still runs, just without the examples, rather than
      failing the trade.

    Two real cautions raised with the owner (both still apply):
    - **A wrong correction propagates.** Because corrections ride along
      with every future request, one bad correction is not one bad
      trade — it's one bad lesson repeated on every classification until
      removed. Task 18's clickable log exists partly to make
      reviewing/auditing these practical.
    - **Including chart IMAGES as examples is the expensive part**, and
      the owner reasonably asked why, given he already uploaded the
      picture once. The answer: uploading is one-time storage, but
      examples are *re-sent to the model on every single call* — 20
      example images would mean 20 images transmitted and processed
      every time a trade closes, not once. **Resolved 2026-08-26**: the
      owner said pictures are how he best gets the point across, so
      they now travel — see task 21 for the budget that keeps them from
      slowing anything down.

    Still open on this task: nobody has yet proven it measurably
    improves accuracy. That needs real corrections accumulating over
    real use, then comparing classifications before and after.

20. **Let the Test Classification tool do the REAL 13-timeframe FTFC
    lookup instead of reading FTFC visually** (added 2026-08-23, from
    the owner's question about how FTFC should be determined).
    **Status: BUILT AND TESTED 2026-08-29 (strat-journal-app PR #54,
    strat-journal-backend PR #36) — 23 checks. Not yet confirmed on his
    phone.** He answered it on 2026-08-29: "Every part about
    classification should use both the real market data from Alpaca +
    reading it off the picture."

    Real trades already used both — the classifier gets the 13-timeframe
    alignment from real candles, the underlying prices and the trade's
    own screenshot, with the prompt telling it to weigh the picture
    "together with the candle data, not in place of it." The test tool
    was the half that did not.

    The ticker and date/time boxes he paused are now back, but OPTIONAL —
    which honours both the earlier pause and the instruction. Filled in,
    the alignment is measured from real candles and handed to the model
    as fact; blank, it reads visually exactly as before. The answer says
    which parts were measured and which were read, and a failed lookup
    gives a plain reason rather than a silent fallback.

    **Two bugs caught before merge, both of which would have been
    invisible:** the alignment field is `runLength`, not `run`, so the
    measured data would never have reached the model with nothing saying
    so; and the app discarded everything but the classification from the
    answer, throwing the measured data away on arrival.

    ORIGINAL NOTE BELOW:

    Worth recording clearly because it was asked directly: **for real
    trades, FTFC is already determined exactly the way the owner
    described.** `ftfcCheck.js`'s `getFtfcForTrade()` takes the trade's
    exact entry timestamp, pulls real Schwab candle data for all 13
    timeframes (6M, 3M, 1M, 1W, 1D, 4H, 2H, 1H, 30m, 15m, 5m, 3m, 1m) as
    they stood at that moment, marks each bull or bear, then
    `computeFtfcConfirmation()` finds the longest unbroken run of
    same-direction timeframes and confirms FTFC at 4+ consecutive — with
    the run allowed to start anywhere in the ladder, not just the top.
    It also records WHICH timeframes formed the run, which indicates
    suggested hold length. No AI involved in that calculation at all.

    The gap is only in the sandbox test tool, which has a picture but no
    ticker and no timestamp, so it has nothing to look up and correctly
    answers "unclear" rather than guessing FTFC from one visible
    timeframe. Proposed (not built): optional ticker + date/time fields
    on the test tool; when filled, run the same real Schwab lookup
    instead of the visual read; left blank, behave exactly as now.
    Caveat to mention if built: Schwab retains minute-level data only
    ~30-35 days, so older test dates would get daily-and-above only.
    Deliberately NOT built yet — this tool has already been over-scoped
    once (see task 18's removed direction/FTFC/Broadening inputs), so it
    waits for an explicit yes.

21. **Correction charts travel with classifications, on a budget; and
    the test tool accepts short clips** (added and built 2026-08-26,
    from the owner's three questions: does a growing correction list
    slow classification down, can videos be uploaded, and how do we
    keep pictures from slowing it down). **Status: BUILT AND TESTED
    2026-08-26 (strat-journal-backend PR #23, strat-journal-app PR #27)
    — 22 backend checks, 30 browser checks. Not confirmed on a real
    phone, and the live AI service has not been asked to read a real
    iPhone clip yet.**

    Answering the first question plainly, since it drove the design:
    **no, the correction list does not grow without limit.** It was
    already capped at 20 written examples, so past 20 corrections the
    request stops getting bigger — new corrections displace old ones
    rather than piling on. Roughly a second of extra thinking time at
    the cap, on a call that already takes 10-30 seconds. Pictures are
    the part that would genuinely have hurt, hence the budget below.

    What was built:
    - **The shrunk teaching copy.** When feedback is saved, the phone
      makes a small 512px copy of the picture and sends it alongside
      the full-size one. The full one is kept for the owner to look at
      in the log; ONLY the small one is ever re-sent to the AI. A chart
      pattern is shapes — candle bodies, wicks, drawn lines — and
      shapes survive shrinking, so a small copy still shows what a
      correction meant.
    - **A deliberately narrow picture budget**, separate from the text
      budget: only CORRECTIONS carry a picture (a confirmed-correct
      read teaches little its text doesn't already say), at most 4 of
      them, newest first, under a combined 600KB ceiling. An entry that
      misses the picture budget still teaches through its words, so
      nothing is lost, only deferred.
    - **Labels on every attachment.** Several pictures in one request
      are otherwise an unlabelled pile with no way to tell which one
      the question is about. Each attachment now gets a short text
      label immediately before it, and the past-correction charts say
      outright "reference only — do NOT classify this one." This was
      the real risk in attaching examples at all.
    - **Short clips in the test tool.** The picker takes video as well
      as stills, previews it playable, and refuses anything over 10MB
      up front with a plain reason rather than letting a long upload
      die. The prompt tells the AI to judge the combo from the last
      completed candles at the END of the clip. Real auto-imported
      trades stay stills-only — a clip is far too heavy to re-send as a
      teaching example, so a corrected clip teaches through its written
      correction instead.
    - iOS hands .mov files over as "video/quicktime", which is renamed
      to the "video/mov" the AI's list names — same container, so this
      is a rename, not a conversion.

    Left unverified, deliberately stated rather than glossed: nobody
    has yet uploaded a real iPhone screen recording and watched the AI
    read it. That is the one thing worth doing first, since a rejection
    there would show up as a failed classification rather than anything
    subtler.

22. **Every correction is kept forever, and every one keeps teaching**
    (added and built 2026-08-26, from the owner's objection: "if this is
    capped at 20 and starts replacing entries at 21, then the previous/
    old uploads aren't saved. We need every entry to be remembered by the
    journal therefore it just continues to improve based on past
    uploads"). **Status: BUILT AND TESTED 2026-08-26
    (strat-journal-backend PR #24) — 21 checks, plus the 22 from PR #23
    still passing.**

    **A correction I owe the record here.** I told him the 20-cap did not
    delete anything and that everything was stored. The cap itself
    genuinely doesn't delete — but checking turned up a separate, real
    deletion I had not accounted for: saved feedback carried a 90-day
    expiry, so a lesson taught in the test tool would have quietly
    stopped existing after three months. He was right that entries were
    not being kept; I was wrong about why.

    Two things fixed:

    - **Nothing expires any more.** Feedback records are stored
      permanently. The one exception is the full-size picture, which is
      the only part big enough to fill the storage plan — it is now held
      separately so it can age out on its own without taking the lesson
      with it, and the small teaching copy is permanent, so an old entry
      still shows a chart in the log and still teaches. A one-time pass
      at server start strips the old expiry from entries already saved,
      so the existing history becomes permanent rather than the memory
      effectively restarting from today.

    - **The whole history now influences every classification**, via a
      running summary sent alongside the 20 recent verbatim examples:
      misreadings that recur (counted, each with the most recent
      explanation he gave for that kind of mistake), per-combo track
      record weakest-first, and recurring FTFC / Broadening biases.

    Why a summary rather than simply sending everything: sending all of
    them grows without limit and would eventually make every
    classification slow — the exact problem he asked about earlier the
    same day. **The summary's size grows with the number of DISTINCT
    KINDS of mistake, not the number of uploads.** There are only nine
    combos, so it is bounded by construction. Measured: 302 entries
    produce a 781-character summary; 1002 entries produce 790 — and the
    lesson from the very first upload still reaches the AI at 1002.

    Standing consequence worth remembering: **a wrong correction now
    lasts forever rather than ageing out**, and a repeated one gets
    counted and reported as a pattern. The clickable log (task 18) is
    the place to review them. Deleting a single bad correction was the
    obvious gap here and is now built — see task 23.

23. **Delete individual log entries, view pictures full size, and read
    partial timeframe continuity** (added and built 2026-08-26, from the
    owner: five junk entries he could not remove, no way to see an
    uploaded picture properly, and — the substantive one — "I need it to
    be able to recognize broadening formations, Strat combos, FTFC and
    also timeframe continuity that is not completely aligned in the same
    direction"). **Status: BUILT AND TESTED 2026-08-26
    (strat-journal-backend PR #25, strat-journal-app PR #28) — 20 backend
    checks, 27 browser checks, earlier suites still green.**

    - **Delete.** Each expanded log entry has a Delete button behind a
      confirm step. It removes the entry, its full-size picture, and its
      place in the index, and the lesson stops counting immediately.
      Confirm step kept deliberately: corrections are permanent and each
      shapes every future classification, so this both fixes a bad
      lesson and can lose a good one.
    - **Full-size view.** Any entry with a picture or clip gets a "View
      full size" button filling the screen. Tapping the picture itself
      deliberately does NOT close it — on a phone that would make
      pinch-zooming to inspect candles nearly impossible.
    - **Timeframe continuity is no longer yes/no.** This was the real
      request. The owner's own rule confirms continuity at any 4+
      CONSECUTIVE timeframes agreeing anywhere in the 13-timeframe
      ladder, so a run of two or three is a genuine, readable state that
      a yes/no answer was throwing away. Now **Confirmed / Partial /
      None / Unclear**, with a new per-timeframe read alongside it
      ("1D up, 4H up, 1H down") so a correction can land on the specific
      timeframe misread rather than only on the verdict. The correction
      form has a free-text box for that read, which is the highest-value
      thing he can correct — it teaches how HE reads a split ladder.
    - The prompt now teaches that rule explicitly, names the full ladder,
      and stops treating a single-timeframe screenshot as automatically
      "unclear": larger timeframes covered by the visible range can
      usually be read off it, so it is told to try before giving up
      while not inventing timeframes it cannot see.
    - **Broadening Formation reading strengthened**: lines the owner has
      drawn diverging on the chart are him marking the formation
      himself and weigh heavily; asymmetric widening still counts.
    - **Backwards compatibility mattered here.** Entries already saved
      used yes/no/true/false. Both ends translate those, so the existing
      back-history keeps teaching instead of reading as unrecognised
      values and silently dropping out.
