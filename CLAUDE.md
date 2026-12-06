# Strat Trading Journal — Project Context

## AUDIT PROCESS -- CHANGED BY THE OWNER, 30 Nov 2026 (read this first)

His words: "I approve the new audit process". It replaces the plan-review
loop with ChatGPT, which kept returning to "what if" scenarios that no plan
revision could ever close. Gemini reviewed the process once before he
approved it (29 Nov); its real gaps are folded in below.

THE PRINCIPLE: audit RESULTS, not plans. Three layers:
1. GitHub checks (automatic, every change): the app's and service's rules
   tested with practice trades -- duplicates refused, money to the cent,
   his own edits never overwritten, every past bug re-tested, the app opens
   without errors, the server cannot crash itself. A failing change cannot
   go live. GitHub never sees his journal (the repo is public).
2. The app checks his REAL journal against Schwab, every day (to be built):
   - against the service's permanent, append-only copy of his Schwab fills
     (the broker ledger), compared with the amounts EXACTLY as Schwab
     recorded them -- never a figure the app recomputed with its own formula;
   - every Schwab fill is counted across the WHOLE journal however each
     trade got in (live sync, his broker file, typed by hand): a fill used
     for more contracts than it holds is a duplicate;
   - a trade is "missing" only when Schwab holds both its buy and its sell;
     a position not yet sold is "still open";
   - one line on the Checks page (approved): e.g. "Matches Schwab · no
     duplicates · every change logged"; detail behind Details; if Schwab or
     the service cannot be reached it says "not checked", never "matches".
   - every addition, change or removal to his journal is recorded
     permanently on the service.
3. HIM: the final decision on every change. A reviewer is used only for big
   changes to his EXISTING trades, one pass; Gemini is the preferred
   independent reviewer (a different company, free). A finding blocks only
   with a concrete, demonstrable failure (a failing test or a real example).

STANDING PERMISSION TO PUBLISH -- THE OWNER, 2 Dec 2026 (his word: "Yes"),
to the wording: "Claude may publish any change that Gemini reviewed with no
blocking finding and whose GitHub checks pass, except changes that add,
change or remove trades or money in my journal. Those still need my words."
- Gemini now checks EVERY plan before it is built (his instruction, 2 Dec
  2026), not only big changes to existing trades. Every request to Gemini
  and its full answer are saved word for word in the app repo under
  `audit/gemini/`. His trades, money, keys and app key are never sent.
- Until the Gemini key is set up, nothing is published under this
  permission: each change waits for his words, as before.
- Still needing his words every time: anything that adds, changes or
  removes trades or money in his journal; anything new on his screen that
  he has not already approved; spending money; and anything only he can do
  (Render settings, taps and tests on his phone, the Schwab sign-in).
- DEADLINE (his words, 2 Dec 2026): the app is to be complete by Saturday
  5 Dec 2026, 12pm (New York time assumed). "Complete" = his goal list in
  TASKS.md, with #5 as the pop-up where he picks his play (Step 1), plus the
  agreed features from the journal-app research. He hears only when a
  decision is truly his.

RULES:
- Duplicates, wrong money figures and lost trades can NEVER be accepted as a
  "risk decision". They always block.
- Only a remote technical risk that cannot be fixed (for example, a finding
  fixable only by changing older app versions, which cannot be changed) goes
  to him as an explicit risk decision instead of another plan revision.
- No weekly summary. He hears only when something needs him.

THE BROKER LEDGER IS NOW KEPT UP TO DATE AUTOMATICALLY (his words, 30 Nov
2026: "Yes, keep the Schwab copy up to date automatically"). This lifts the
Blocker 2 restriction "NOT authorized: automatic recurring ledger imports"
for adding new fills; it stays append-only and immutable, and a restore tool
is still not authorized. Its last manual import was 30 Sept, so until this
is built the daily check could not find trades missing since then.

## FREEZE IN EFFECT (since 30 September 2026) -- read this before anything else

An independent audit is running. The owner makes every decision; the
auditor (ChatGPT) reviews; Claude implements only what the owner has
authorized IN WORDS, naming the step. The same note is at the top of both
projects (app and service).

**The auditor's sequence, which nothing may skip or reorder:**
Blocker 1 (freeze/protect the codebase) -> Blocker 2 (immutable
broker-fill storage) -> Blocker 3 (lock the trade identity, pairing and
user-data rules) -> Phase 0 safety -> Phase 1A security -> Phase 1B broker
ledger -> trade engine -> synchronization -> reconciliation -> backtesting
-> analytics -> frontend migration.

Status on 30 Sept 2026:
- Blocker 1: COMPLETE (30 Sept 2026). Automatic checks in both projects,
  and `main` locked by a GitHub ruleset in both (app 24242244, service
  24242754): no deletion, no force-push, changes only through a pull
  request, its check green (app: `app-checks`, service: `guard-check`),
  0 approvals. The auditor approved this arrangement (C1).
- Blocker 2: CLOSED by the auditor (30 Sept 2026). Authorized by the
  owner after the read-only inspection (Blocker 2A) and built in the
  service (pull requests #79, #80): the immutable broker ledger
  (`brokerLedger.js`, entries under `ledger:schwab:`) and its independent
  archive in Cloudflare storage (`ledgerArchive.js`, folder
  `broker-ledger-archive/v1/`). Verified live: 691 Schwab records, 0
  revisions, 691 archive record files, a second import added nothing,
  every fingerprint matches. The auditor's two closing conditions were met
  in #81: the Schwab account is chosen by an explicit rule
  (`ledgerAccount.js`; the ledger is tied to one account, a server setting
  `SCHWAB_LEDGER_ACCOUNT` may name one, otherwise only a single returned
  account is used, anything else is refused), and this note.
  NOT authorized: automatic recurring ledger imports (LIFTED 30 Nov 2026 by
  the owner: new fills are added automatically, see AUDIT PROCESS), a restore
  tool (still not authorized).
- Blocker 3A: CLOSED by the auditor (30 Sept 2026). PR #82 MERGED to the
  service's main as 00341fb (content identical to the approved head
  09e4671). It added exactly two files: `tradeRebuild.js`, a PURE
  reconstruction (ledger records in -> fills, positions, trades,
  exceptions out; loads only `crypto`, no storage, network, files, clock,
  matcher or journal) and `tests/trade-rebuild.js` (82 checks, 10
  deliberate faults caught). NOTHING in the service calls it, and nothing
  may, until a later phase is authorized. Rules B3-1..B3-11 are locked
  (the authoritative wording is the header of `tradeRebuild.js`); **B3-5,
  the pairing rule, is OPEN**: `fifo-v1` is a candidate and
  `current-rule-v1` is only a comparison model of `matcher.js` -- neither
  may be chosen or used as the production rule. Reports:
  "Blocker3A_Report", "Blocker3A_Corrections_Report",
  "Blocker3A_Merge_Report".
- Blocker 3B: CLOSED AS A READ-ONLY DRY RUN by the auditor (30 Sept
  2026). Authorized by the owner with a fresh journal export; nothing was
  written anywhere. Report: "Blocker3B_Report" and "Blocker3B_Details".
  Proven: the ledger rebuilt under either rule reconciles to BOTH Schwab
  files to the cent (4 May-23 Jul: 151 contracts, -$541.00 gross, $199.94
  fees, -$740.94 net; 2 Jan-23 Jul: 306 contracts, $404.73, -$1,100.73),
  once the two midnight-dated sales (D3) are counted. The journal does
  not, for these proven reasons -- none of them may be repaired without a
  separately authorized phase:
  - D1 38 file-read trades double-count fills already in live trades
    (journal 219 contracts vs Schwab 151 in that window).
  - D2 the old shape-based duplicate check threw away 8 real 1-contract
    trades that had identical-shape twins. Shape/price/time/size alone is
    NEVER an identity; use durable fill ids.
  - D3 3 option records have tradeDate at New York midnight while Schwab's
    `time` holds the real moment; two are sales dated before their own
    purchase. tradeDate stays authoritative (B3-2/B3-3); they stay
    explicit exceptions until a later authorized rule change.
  - D4 the old "Put this right" plan removed 6 genuine trades and kept
    mispaired file copies: that is the historical $49 gap, reproduced
    exactly. It is historical evidence only, never a repair algorithm.
  - D5 the journal splits fee cents differently from R12's largest
    remainder; fill totals agree. No fee rewrite now; R12 applies to any
    future canonical data.
  B3-5 remained OPEN at 3B: fifo-v1 and current-rule-v1 differ on 10
  sales, with identical money on every contract-day. **DECIDED 7 Oct 2026
  by the owner: "Option 1", fifo-v1 (oldest purchase first) is the
  production pairing rule** (Step E). The two NIO trades carrying his
  chart drawings must be migrated non-destructively, never mapped by
  contract count.
  **Nothing further is authorized.** Any next implementation phase must
  first be presented to the auditor with its exact scope, tests, dry-run
  output and rollback plan, and needs the owner's authorization in words.
- Phase 0 and Phase 1A were carried out and are live, before this
  sequence was set. See "Auditor_Review_Pack_Phase1".
- **6 Oct 2026, the owner changed the process to end revision loops.**
  - The Level 2 read-only code audit is COMPLETE for existing code. It
    found six blockers: F1 (orderId identity), F2 (shape overrides fill
    pairs on import), F3 (a backfill erases live open legs), F4 (unlocked
    whole-state read-modify-write in tradeStore), F5 (shape-only removal
    controls) and F6 (journal does not reconcile).
  - The Trade Engine design (v21, A-4, A-5, A-6, C-7, C-8, OD-1 to OD-9b)
    is PARKED as written. It reopens only if measured usage puts the free
    limits at risk.
  - The remaining work, in this fixed order:
    - A: gate F5;
    - B: F3 + F4 + H-3 + H-7, as one storage fix;
    - C: F1 + H-5;
    - D: F2;
    - E: rebuild the journal from the ledger, after the owner picks
      B3-5.
  - Each step gets a one-page plan, ONE auditor review round (only
    correctness or safety defects block), the owner's authorization in
    words, then a PR with green checks and a separate merge
    authorization.
  - Step A is implemented: both F5 controls are removed and the two
    actions refuse (tests/turned-off-removal.js).
  - Steps B and C are live in the service (#85, #86).
  - Step D (F2) is implemented: an arrival with broker fill references is
    recognised by its fill PAIR, never by its shape. A pair not in the
    journal is added unless it would make a fill cover more contracts than
    it holds (contractsOpened / closeQuantity). Each refusal is recorded
    in strat_import_refusals and behind Details (tests/look-alike-trades.js).
  - Steps A-D are live in both projects.
  - **Step E (plan v7, accepted by the auditor; implementation authorized
    7 Oct 2026: "I authorize Step E implementation"; merge authorized
    7 Oct 2026: "I authorize merging step E")**. The app half (E2):
    - **The AUTHORITATIVE Step E commit state is IndexedDB: database
      `strat_journal_state`, store `state`, key `stepE`.** Each copy reads
      it once at start-up, after it holds its lock. No record there: the
      journal is "strat_trades", exactly as before. A record: the journal
      is the item it names.
    - **`strat_stepE_applied` in localStorage is DIAGNOSTIC ONLY**, a copy
      written after the commit. Nothing decides from it, and its absence
      never determines the current journal after a Step E commit
      (localStorage gives no promise about when one tab sees another
      tab's save; measured, test 7t).
    - **Fail closed**: missing (a named item that does not appear),
      malformed, unreadable or contradictory authoritative state is
      RECOVERY-REQUIRED (writes refuse; the Checks page says "Your
      journal needs attention"). While a named item is not yet visible
      the copy waits, reading and writing nothing. It never falls back
      to "strat_trades".
    - A prepared journal is applied, or put back, by writing a NEW item
      (strat_trades_e1, _e2, ...), checking it, re-checking the current
      journal, and then ONE committed IndexedDB transaction. Nothing
      before that commit changes which journal is current.
    - **"strat_trades" is never written by it, and is never made current
      again after a Step E commit.** Put back creates and commits a NEW
      item holding the old journal; it does not revive "strat_trades". A
      copy of the app from before this version can only ever write that
      retired item, which is watched and reported.
    - **Unnamed journal items are never deleted automatically.** The only
      deletion is of the item a copy itself just wrote and never
      committed, while it holds the exclusive lock.
    - Every copy holds a SHARED Web Lock for its whole life; apply and
      put back take it EXCLUSIVELY "only if free" and refuse whenever
      another copy is open. A 1-second settle time before and after is a
      mitigation only.
    - The controls (a file picker, and Put back after an update) sit
      behind Details on the Checks page only.
    - Checked by tests/apply-prepared-journal.js (75 checks).
    - The DRY RUN and the APPLY are separate gates: the dry-run log goes
      to the auditor first, and the apply needs his words naming "Step E
      apply".
- **H-2 (Phase 1; authorized 9 Oct 2026: "I authorize H-2
  implementation")**: the service records every broker fill it could not
  pair instead of dropping it; the app shows ONE line behind Details
  ("broker fills not paired: N open · M resolved"), never on his screen,
  with "not checked yet", "could not ask", and "older build" kept as
  separate answers (tests/unpaired-fills-line.js). After the auditor's
  implementation review the line also says how many records carry
  conflicting evidence and whether any stored record is unreadable; a
  record is resolved only by the same broker fill paired in every contract
  (rules in the service's notes). H-4 owner decisions of
  the same day (Q1 Option A; Q2 rule V-1 to V-7 approved) are policy only;
  the live fetch is unchanged until its own plan.
- **M-1 (Phase 1; plan v4 approved; implementation authorized 9 Oct 2026:
  "I authorize M-1 implementation")**, the app half. A trade's id now comes
  from its two broker fills, so the SAME trade arriving again carries the
  SAME id. An arrival whose id is already in the journal:
  - with the same fill pair goes on to the pair check (Step D), so its
    catch-up still lands -- skipping it on the id would silently stop every
    catch-up (the 2026-09-09 fault; tests/trade-id-collision.js C4);
  - with a different pair is a collision: refused, both trades unchanged,
    ONE entry per incident in strat_import_refusals (kind id-collision,
    detectedBy "app", detections), and a line behind Details.
  Every queue removal names its pair (DELETE ...?fills=open,close); a 409
  (another pair kept under that id) is recorded the same way. The rollback
  proof is permanent: tests/rollback-keeps-one-trade.js passes on the app
  before M-1 and after. ROLLBACK ORDER: service first, then app -- the old
  app with the M-1 service would skip same-id catch-ups.
- The 7 known failures stay as baseline until the phase that owns them
  (auditor, C2). No new known failure without the owner's authorization.

**Rules locked by the auditor (30 Sept 2026). No code may contradict
them once built. The broker ledger and `tradeRebuild.js` follow R1 and
R12; the LIVE journal sync and pairing (`schwabClient.js`, `matcher.js`)
still do NOT:**
- **R1** Schwab `activityId` is authoritative. `orderId` is NOT an
  acceptable fill/execution identity fallback (the service currently
  uses `activityId || orderId` -- to be removed). A missing activityId
  gets a deterministic composite identity explicitly marked uncertain.
  Normalized fills get their own deterministic ids that tell apart
  several legs of one broker transaction.
- **R12** Schwab's transaction-level fee is kept as an immutable broker
  fact. Known fees are allocated proportionally and deterministically
  across legs, rounding reconciled exactly to the original fee; the
  allocation never replaces the original. Unknown stays null, never 0.
- **R19** Automatic processes may not silently downgrade established
  evidence, confidence or authoritative values. Missing later information
  cannot erase earlier information. Contradictions need an auditable
  conflict/correction record.
- **Archive (Blocker 2)** Redis/Upstash may be the operational broker
  ledger but never the only copy. An independent archive holds the
  original Schwab records, metadata, identities, fingerprints/checksums
  and import information. It is evidence and recovery, not a second
  pairing engine.

**Until the owner authorizes otherwise, never:**
- modify his production journal data (the phone's `strat_trades`, or the
  service's stored trades) -- read-only copies and dry runs only;
- run the old reconciliation repair ("Put this right");
- delete the 50 duplicate trades that came back on 30 Sept;
- begin any live migration;
- choose a pairing rule (B3-5), build the trade engine, or start any
  phase after Blocker 3B without the auditor seeing its plan first;
- substitute Schwab's `time` field for `tradeDate`, or identify a trade by
  its shape (contract, minutes, prices, size) alone;
- call `tradeRebuild.js` from anything live, or change it outside an
  authorized step;
- extend the broker ledger beyond what Blocker 2 authorized (no automatic
  imports, no restore tool, nothing that pairs or rebuilds from it);
- merge ANY change to `main` without: his written authorization for that
  step, the automatic checks green, and the auditor having seen the plan.

**How the protection works (Blocker 1, option a):**
- Every proposed change runs the automatic checks on GitHub -- the app's
  syntax check and every browser check (`tests/ci/run-all.js`), and every
  service check (`tests/run-all.js`). A check that fails blocks the change.
- `main` is protected on GitHub by a ruleset (see above): changes arrive
  only through a proposed change (pull request) whose checks are green;
  no direct pushes, no force-pushes, no deleting it.
- Required REVIEWS are deliberately NOT switched on: every change is filed
  under his one GitHub account and GitHub forbids approving your own
  change, so a required review would block everything, including urgent
  fixes. His written approval in the conversation is the review (his
  choice, option a, 30 Sept 2026).
- Known failures that predate the audit are listed in
  `tests/ci/known-failures.json` (app only). Any failure not on it fails
  the run; a listed one that starts passing also fails the run until it is
  taken off. Adding to that list needs his written approval.

**Recovery points** (exact copies that can be restored):
- `recovery-2026-09-29-before-audit-repairs` -- app 7d04b32, service de6a520
- `recovery-2026-09-30-after-phase1` -- app 29952e2, service 20275b3

**Every data migration** first runs as a dry run that writes a log of
exactly what it WOULD change; the owner and the auditor inspect that log
before anything live changes, and a backup is taken immediately before.

**Every step ends with a report file for the auditor** (owner's standing
instruction).

> **Before doing anything else, check `TASKS.md`** in this same folder for
> the current task list, their status, and any blockers.

## Who you're working with

The owner is a discretionary options trader, **not a developer**. Assume no
coding background. Explain things in plain language and avoid jargon unless
you define it. He does not want to read code to understand what changed —
tell him what it does and what to check.

He primarily uses the app on an **iPhone in Safari**. He has a MacBook Pro
(16-inch 2019, Intel i7, 16GB, macOS Tahoe) available for development, but
the app itself is used on the phone. Anything that only works on desktop is
not a fix.

**CORRECTED 6 Dec 2026 (his words): he no longer has the MacBook and
probably never will again.** His only computer is a slow **HP Stream
laptop**, which he sometimes uses to watch charts while the market is open.
Never tell him to do anything on a MacBook. Anything meant for his laptop
must run on a slow, low-memory machine.

## Working rules (these matter — they came from real failures)

1. **Verify before reporting.** Do not say something works until you have
   actually checked it. Run the code, run tests, check syntax. "It should
   work" is not acceptable. If you cannot verify something (visual
   appearance on a phone, real Schwab data), say so explicitly.

2. **Full review over one-at-a-time patching.** When debugging, read all
   relevant code first and report every problem found together. Do not
   fix one error, ship it, wait for a bug report, fix the next. That
   pattern has burned a lot of time on this project.

3. **Change one thing at a time when the cause is unclear.** Several
   past sessions shipped multiple simultaneous changes and made it
   impossible to tell which one broke things.

4. **Diagnose from evidence, not inference.** Browser console output and
   actual data beat guessing from screenshots. Ask for real error output
   before theorising.

5. **Say when you're wrong.** If a previous fix was aimed at the wrong
   cause, name that plainly rather than quietly moving on.

6. **The entire response must be understandable with zero coding or
   computer background — not just a trailing section.** Owner confirmed
   (2026-08-17) he has no technical or computer terminology knowledge at
   all, so this applies throughout a response, not only below a divider.
   When a technical detail genuinely has to come up, explain what it means
   in plain terms in that same sentence rather than assuming familiarity.
   Avoid the words commit, repo, function, variable, parameter, syntax,
   console, deploy, or any filename ending in .js/.html without explaining
   it in plain terms right there.

   Still end every response with an "In plain English" section containing:
   what was done (1-2 sentences), what he should do next (numbered steps),
   and anything he needs to click, tap, or check — but the rest of the
   response should already meet the same bar, not require translating.

7. **Write the diagnosis in at the start, not after it has cost a round.**
   He asked this directly (2026-09-05): *"Everytime we have an error it
   takes Claude code maybe the 2nd or 3rd time to code it whereas when the
   error comes back it'll let you know exactly which part was the error...
   Why don't you write that in code to begin with?"* He is right, and the
   evidence is on this project's own record. Bar Replay came back empty
   three times. Round one I blamed the paid market feed — wrong. Round two
   I blamed the remembered feed having no fallback — also wrong, though
   both were real bugs. Only after I added something that reported which
   part came up empty did the actual cause appear in one run.

   So: a failure names the part that refused **where the failure happens**,
   at the time that code is written. Not "it did not work" — which part was
   asked, what it said, and how that differs from the next possibility
   along. Specifically:
   - An empty or failed answer carries its own reason, in plain words,
     back to whoever will display it. Never a bare `null`.
   - The one showing it never invents a cause. If no reason came back,
     it says so — silence is itself the fault worth reporting.
   - A reason is not a log line. A server log is not evidence he or I
     will ever see.
   - "Could not reach it", "it answered with nothing", and "it refused
     me" are three different faults with three different fixes, and must
     never share one answer.

   The cost of skipping this is not a tidier codebase — it is him running
   the same test three times and me guessing three times.

8. **Never say "open the app" without the link.** His instruction,
   2026-09-19: *"Every time you tell me to open the app, provide the link
   moving forward."* Every single instruction to open, reload, check or
   test the app carries the address inline, on that step:

       https://alynnyree.github.io/strat-journal-app/

   Not once at the top, not "as before", not in a footer — on the step
   itself, every time, however many times it appears in one reply. He
   reads these on a phone; telling him to go somewhere and making him
   find his own way there is the same fault as a failure that names no
   cause. The bare domain 404s, so the address always includes the
   `/strat-journal-app/` part.

## Architecture

**Frontend** — repo `alynnyree/strat-journal-app`, hosted on GitHub Pages at
`https://alynnyree.github.io/strat-journal-app/` (note the repo name in the
path; the bare domain 404s). A single `index.html`: vanilla JS, no build
step, no framework, dark theme, PWA-installable. Trades are stored in the
browser's localStorage under `strat_trades`.

**Backend** — repo `alynnyree/strat-journal-backend`, hosted on Render at
`strat-journal-backend.onrender.com`. Node/Express with Upstash Redis for
storage.

Backend files and what they do:
- `server.js` — Express app entry
- `auth.js` — Schwab OAuth, token refresh
- `api.js` — trade/pending/backfill/enrich routes
- `cron.js` — 5-minute auto-sync, historical backfill, runs all enrichment
- `schwabClient.js` — Schwab API calls
- `schwabStreamer.js` — persistent WebSocket to Schwab's real-time streamer
  (ACCT_ACTIVITY), auto-reconnect with backoff, rotates every 25 min before
  token expiry
- `matcher.js` — pairs opening/closing option fills into completed trades
- `tokenStore.js` / `tradeStore.js` — Redis persistence
- `ftfcCheck.js` — Full Time Frame Continuity across 13 timeframes,
  underlying price lookup, shared `fetchCandles`
- `replayData.js` — pulls the 1-minute candle window for Bar Replay
- `media.js` — screenshot upload/pending/delete (multipart, multer)
- `aiClient.js` / `aiRoutes.js` — Gemini API calls, `/ai/analyze` and
  `/ai/classify` routes

**Environment variables on Render:** `SCHWAB_CLIENT_ID`, `SCHWAB_SECRET`,
`SCHWAB_REDIRECT_URI`, `FRONTEND_ORIGIN`, `APP_SECRET`, `SYNC_CRON`,
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`,
`PUSHCUT_NOTIFICATION_NAME`, `PUSHCUT_API_KEY`, `GEMINI_API_KEY`.

**CORRECTED 2026-09-16, then RESOLVED the same day.**
That list was wrong about Pushcut. His Render settings, read off his screen,
held exactly two Pushcut values — `PUSHCUT_NOTIFICATION_NAME_OPENED` and
`PUSHCUT_NOTIFICATION_NAME_STILL_OPEN` — with **no `PUSHCUT_API_KEY` at
all** and no plain `PUSHCUT_NOTIFICATION_NAME`. He added both that
afternoon and the deploy succeeded, so all four now exist.

**What that does and does not mean.** The server CAN now reach Pushcut. Not
one alert has reached his phone: each name must ALSO exist as a
notification inside the Pushcut app, and none has been created.
`sendPushcut` only checks that it HAS a name and a key, never that the far
end knows the name — so a name Pushcut has never heard of fails at Pushcut
and is caught and logged where nobody reads. Nothing here is proven until a
real trade makes his phone buzz.

`sendPushcut` begins `if (!notificationName || !apiKey) return;` — so with
no key, **all three phone alerts have been returning immediately and
silently since the day they were built.** Not one has ever fired, and
nothing anywhere says so. The comment above it calls this deliberate ("a
nice-to-have... never something that should block the sync"), which is right
about not breaking the sync and wrong about saying nothing: he has no way to
learn that the whole phone path is inert.

So "the phone picture pipeline needs two pieces set up on his phone" was
itself too generous. It needs those two AND two settings that do not exist.
Never describe that pipeline as one-step-from-working again without reading
his actual settings.

The code reads FOUR names, one per moment: `..._OPENED` (trade opens),
`..._STILL_OPEN` (fifteen-minute mark), `PUSHCUT_NOTIFICATION_NAME` (trade
closes), and `..._SIGNIN` (weekly Schwab sign-in, falling back to the plain
one).

AI features use **Google Gemini's free tier** (gemini-2.5-flash, schema-
enforced JSON), not Anthropic's API — chosen to avoid ongoing API cost.
Browsers cannot call these APIs directly (CORS), so all AI calls are
server-side.

**NO MONTHLY COSTS. This is a standing constraint, not a preference**
(his words, 2026-09-16, when Pushcut pushed him toward its paid tier:
*"When we started this project it was supposed to be free with no financial
attachments, especially on a monthly basis."*). He is right, and the same
instruction already exists for market data below. Before any feature
depends on a paid service, check its free limits and design inside them —
and if the feature cannot fit, say so and let him decide rather than
letting him discover it at a paywall.

**What that meant in practice for Pushcut:** its free tier allows THREE
notifications. The code sends to four names, which read as needing four
slots — but the phone only ever needed ONE, the trade-closed one, because
the other two (`..._OPENED`, `..._STILL_OPEN`) exist to switch between
video and stills and **his phone cannot record video at all**. Counting
what a feature genuinely needs, rather than what the code happens to
reference, is what kept this free.

Market data comes from **Alpaca's free plan** (his instruction,
2026-09-07: *"I don't want to pay for data from Alpaca"*). That plan gives
IEX in REAL TIME and the full consolidated tape delayed by 15 minutes.
Everything is built around those two facts: a fresh trade is priced from
the real-time single-exchange feed, then improved once to the consolidated
price when the delay passes. **Do not propose the paid plan again.** Any
future work on price accuracy must stay inside the free tier.

## The trading methodology (needed to reason about features correctly)

Uses **The Strat**. Key concepts the code implements:

- **FTFC (Full Time Frame Continuity)** — timeframes aligned in the same
  direction. Implemented across 13 timeframes (6M, 3M, 1M, 1W, 1D, 4H, 2H,
  1H, 30m, 15m, 5m, 3m, 1m). Confirmed when **any 4+ consecutive**
  timeframes agree — the run can start anywhere in the sequence, not just
  at the largest timeframe.
- **Setups traded — the owner's own 9-combo list** (corrected 2026-08-21,
  task 10; this section previously listed "2→3 Reversal, FTFC Continuation,
  Broadening Formation Reversal," which was **wrong** and stayed stale here
  for two days after the app itself was fixed — do not reintroduce it):
  2-1-2 Continuation, 2-1-2 Reversal, 3-1-2 Reversal, 2-2 Continuation,
  2-2 Reversal, 3-2-2 Reversal, 1-2-2 Rev Strat, 1 Bar Rev Strat, and PMG
  (Pivot Machine Gun).

  **HE DOES NOT READ THEM BY THOSE NAMES** (confirmed 2026-08-31, his own
  words): *"I don't look at 2-2 as 2-2 reversals or 2-2 continuations, I
  look at them as 2U-2D (Bearish) or 2D-2U (Bullish). This applies to
  every combo."* His notation: **2U** = a directional bar that took out
  the previous bar's HIGH, **2D** = one that took out its LOW, **1** =
  inside bar, **3** = outside bar. So a bearish 2-2 reversal is 2U-2D and
  a bullish 2-1-2 continuation is 2U-1-2U. The AI reports the bar
  sequence it read in `notation`, and the card shows THAT with the combo
  name underneath — the nine names are kept only as the stable key his
  performance is grouped by, because renaming them would relabel every
  trade already in his journal. Each is usable Long or Short via the trade's own
  direction field, so there is no separate bullish/bearish variant of each.
  The authoritative copy of this list, with each pattern's full definition,
  lives in `aiClient.js`'s `STRATEGIES` array and must stay in sync with
  `index.html`'s Strat Setup cards (`data-v` values).
- **THREE PLAYS, alongside the nine combos — not instead of them**
  (confirmed 2026-08-29, in his own words: "These strategies are in
  conjunction with the 9 strat combos. Nothing should be disregarded").
  The combo is WHAT he saw; the play is HOW he chose the trade. A trade
  carries both, and each is classified separately.
  1. **Broadening Formation Scalp** — broadening formation on a higher
     timeframe, scalped on ANY smaller timeframe from one edge to the other
     side (no fixed minutes; his rule of 11 Oct 2026).
  2. **FTFC Direction Play** — a Strat setup in the direction the
     timeframes already agree on. First target is completion of the
     setup, second is a gap or major pivot; once a pivot or its liquidity
     is taken out, looking to reverse.
  3. **2s Turning Into 3s** — a directional bar expanding into an outside
     bar.
  All three target reward at least 2x risk. The authoritative copy lives
  in `aiClient.js`'s `PLAYS` array and must stay in sync with the app's
  own picker (`data-v` on `.play-opt`).

  **A PLAY IS NOT A CANDLE PATTERN** (his correction, 2026-09-13, after
  reading the definitions back). Two of the three are not patterns at all,
  and both had been written as though they were — the broadening scalp as
  "2-Down to 2-Up", the FTFC play as "2-1-2 continuations". His words:
  *"Broadening formation is more so about location rather than the actual
  strat combo"* and *"FTFC is not combo specific either, it is mainly based
  off trading in the direction of FTFC with ANY combo."*
  **ANY of the nine combos can be ANY of the three plays.** The combo is
  WHAT the bars did; the play is WHERE price was and WHICH WAY the
  timeframes pointed. This mattered more than wording: the prompt hands
  over the nine candle patterns and asks for the play immediately
  afterwards, so a play described as a shape pushes the model to answer a
  LOCATION question by pattern-matching. The prompt now says outright that
  a play is not a pattern, that any combo can be any play, and that a play
  may never be identified by — or ruled out because of — which combo
  appeared.
  Each play, as he has settled it:
  - **Broadening Formation Scalp — LOCATION.** A broadening formation can
    form and be recognised on ANY timeframe. His method: the formation is
    drawn on a HIGHER timeframe chart and the scalp executed on a SMALLER
    one, in at one edge and aiming for the other side. **ANY pairing
    qualifies** (his words, 11 Oct 2026: "4HR formation / 15min scalp, or
    1HR formation / 5min scalp"); no minutes are fixed, only that the
    formation's timeframe is larger. This replaced "30m/1H formation,
    1m/5m scalp", which the goal-sheet check found disagreeing with his
    handwritten sheet (5m/15m).
    Exhaustion after a higher-timeframe target is a factor worth weighing,
    NOT a gate.
  - **FTFC Direction Play — DIRECTION.** Any combo, with the agreement.
    **FTFC stays at 4 consecutive timeframes** — his instruction,
    2026-09-13: *"FTFC is still 4 timeframes consecutively, do not change
    that."*
  - **2s Turning Into 3s — one side taken out, then the other, by either
    of two routes.** A 2 expanding into a 3; or the Rev Strat, where an
    inside bar must break one side FIRST (which is what makes it a 2),
    then fails and reverses through the opposite side, making it a 3.
    **The failure and the reversal are the trade.**
- **FTFC and Broadening Formation are context, not setups of their own.**
  Any of the 9 combos above can be taken with FTFC aligned and/or off a
  Broadening Formation — that's still that combo, just with context worth
  recording. The app tracks these as separate fields (`ftfcConfirmed`,
  computed mechanically from Schwab candle data; `offBroadeningFormation`,
  his own manual toggle).

  **REVERSED 2026-08-31 — the AI now reads the Broadening Formation
  itself.** It was previously left to his toggle alone, on his earlier
  confirmation that it is a multi-step judgement call. He asked for the
  opposite, and his reasoning settles it: *"AI should spot broadening
  formation itself. It needs to know how to classify my trades when a
  trade gets automatically imported."* Without it the AI can never pick
  **Broadening Formation Scalp** as the play. Its reading is stored as
  `broadeningDetected` BESIDE his toggle, never over it — his answer is
  the truth, and the card marks the AI's as "read from the chart".

  **Alignment is supporting evidence now** for which combo it was, where
  the bars alone are genuinely ambiguous. The nine remain the only valid
  combo answers and alignment may never override what the bars plainly
  show.
- **Instruments:** SPY and IWM options, 0DTE–3DTE. Occasionally others.
- **Always buys to open** (calls or puts), never sells to open. This is why
  P&L needs no sign flip: a rising option price is always profit,
  regardless of whether the underlying bet is Long or Short. Long/Short is
  derived from CALL vs PUT, not from buy/sell instruction.
- **Stops** are drawn on the **underlying's chart** (a price level on
  SPY/IWM), not on the option premium. Realized R:R is therefore computed
  from the underlying's move, not the option's:
  `(undExit − undEntry) / |undEntry − stop|`, sign-flipped for Short.

## Feature status

**Working:**
- Schwab OAuth and auto-sync of trades directly into the Journal
- Real-time Schwab streaming (verified live)
- FTFC calculation, underlying price at entry/exit
- Bar Replay (candle-by-candle playback via TradingView Lightweight Charts)
- Realized R:R calculation
- AI Analyst (server-side, Gemini)
- PWA install
- **AI strategy auto-classification (server-side, Gemini)** — corrected
  2026-08-18: this was already built (since 2026-08-09) and runs
  automatically on newly-synced trades via `cron.js`'s
  `enrichWithStrategy`; the "not built" note below was stale. What was
  actually missing — and was added 2026-08-18 — was a way to run it
  against trades logged *before* that existed: a "Classify Trades" button
  on the Dashboard (shows only when trades are untagged) sends each one
  to a new `POST /ai/classify` backend route, one trade per request so no
  single phone request runs long. Deliberately conservative: only tags a
  trade when the model itself reports high confidence, so some trades
  will keep showing "Needs Setup" — that's expected, not a bug. Not yet
  confirmed against real trade data or on a real phone.

**Not working / not built:**
- **Screenshot capture pipeline** — Pushcut → iOS Shortcut → backend →
  auto-attach by timestamp. Owner confirmed this is NOT complete. Note it
  is inherently one-tap-per-trade, not zero-tap.
- **Backtesting** — never started.
- **Native iOS app** for zero-tap session recording — fully scoped, not
  started. Needs Xcode + free Apple ID (Personal Team signing avoids the
  $99/yr fee but requires re-signing roughly every 7 days). Design: one tap
  to start a session via Control Center tile, one-time ReplayKit consent,
  records through multiple trades, backend auto-clips each trade from the
  session recording using the same timestamp-matching approach as
  screenshots.

## Known traps (hard-won — do not re-learn these)

- **Lightweight Charts positions by candle SLOT, not by real time.** Adding
  a drawing as a data series with a far-future timestamp does NOT stretch
  it across the chart — it collapses into one slot, and inserting a
  non-candle timestamp physically shifts every candle. So a user-drawn line
  may never become chart DATA.
  **CORRECTED 2026-09-21: it must still be drawn BY the chart.** The line
  above used to end "…are therefore painted on a separate transparent
  canvas overlaid on the chart", and that separate sheet caused three
  distinct faults in a fortnight: it sized itself from its own size and
  doubled on every redraw until the chart went white for ten days; it was
  the largest surface, so the "did anything get drawn?" check sampled it
  and called a working chart blank; and it could only be repainted by
  chasing the chart's own movement, which it did badly (see the drift note
  below). A **series primitive** (`attachPrimitive`, v4.1+) is the answer:
  it is drawn inside the chart's own render pass, in the same frame as the
  candles, and adds nothing to the chart's data. Not a series — a painter.
  Do not reintroduce an overlay canvas.
- **A line anchored to a MOMENT cannot be placed by asking for that
  moment.** `timeToCoordinate` answers only when a bar STARTS exactly
  then, and a 5-minute bar starting at 10:40 cannot answer for 10:42.
  Measured: a ray and a trend line drawn on the 1-minute chart, then 5m
  tapped — **both vanished completely, 0 pixels**, and returned on 1m.
  Every line he drew disappeared the moment he changed timeframe, which
  reads exactly like "my lines don't save" and is what he reported.
  `replayTimeToX` places a moment BETWEEN the two bars it falls between,
  in proportion, and carries on at the same spacing past either end. The
  painting and the hit-testing must both go through it, or a line is drawn
  in one place and grabbable in another.
- **"The visible range changed" covers SIDEWAYS movement only.** The
  drawings overlay was repainted from `subscribeVisibleLogicalRangeChange`,
  and nothing at all is emitted when the PRICE scale moves — which it does
  by itself as bars scroll in and out, and every time he drags the price
  axis. Measured with a ray at a fixed price: after an ordinary sideways
  drag it belonged at 231 and was painted at 225.3; after a price-axis drag
  it belonged at 245 and was **still** painted at 225.3. Twenty pixels out,
  and still out after he let go — it only jumped back when something else
  happened to repaint it. He reported it as "the lines move slightly and
  then readjust", and he was right. Repainting more often is the wrong
  shape of answer: it is still the overlay chasing the chart, which is the
  same mistake as the bottom bar that was nudged on every scroll and
  jittered. Reaching for a correction is the tell that the design is wrong.
- **A test must read the chart's box FRESH, never remember it.** Selecting
  a line adds buttons to the toolbar, the row wraps, and the chart
  correctly gives up the height — measured going from 564 tall to 530 the
  moment the Lock button appeared. A box captured earlier is then 34 pixels
  wrong and every tap built on it misses. That cost a round reading as
  "unlocking a line does not work" when the app was fine and the test was
  measuring its own earlier step.
- **Forcing `barSpacing`/`minBarSpacing` while removing `fitContent()`
  blanked the chart entirely** (no candles, no gridlines, no price scale,
  and no console error). Candle size is fixed by limiting how much data is
  loaded, not by fighting the chart's layout.
- **Schwab retains 1-minute candle data for only ~30–35 days.** Older
  trades legitimately have no replay data. `ftfcCheck.js` cascades
  1m → 5m → 30m → daily so older trades still get an underlying price.
- **Expired options never produce a closing fill.** Their open legs used to
  sit in the matcher forever, so re-trading the same contract weeks later
  paired the new close against the ancient open — producing "trades"
  spanning a month and replays with thousands of candles. `matcher.js` now
  purges dead legs and prefers same-day matches.
- **iOS Safari measures container size before a fullscreen modal finishes
  laying out.** Chart sizing needs a short delayed re-measure.
- **A fade-in-on-scroll effect hid the entire Journal.** Sections were
  bound to the effect while their tab was still hidden, so they were set
  to invisible and then waited on a visibility notification that never
  arrived for them. Result: a Journal holding 233 trades, every one
  stored and every one rendered, displaying as a blank page — and the
  owner reasonably concluding his trades had never imported. **Rule: a
  visual effect may never be the only thing standing between the user
  and their content.** Anything already on screen is revealed
  immediately with no animation; only things genuinely below the fold
  are hidden; and there is a second, independent sweep on scroll so a
  missed notification cannot strand a section. Applies to any future
  animation, not just this one.
- **De-duplication and REBUILDING pull in opposite directions.** A trade
  is identified by contract, entry minute, exit minute, both prices and
  size — and a rebuilt trade matches its saved self on every one of them,
  because that is what a rebuild is. So "Reset & Re-import" had its
  rebuilt copies thrown away as duplicates: an hour of work, nothing
  changed, reported as "no new trades". A repeat arrival must UPDATE the
  saved trade with what the server works out (fees, underlying price and
  its provenance, FTFC, replay, and a setup/play/stop only where he has
  none) and never touch his own — notes, screenshots, his own tag, his
  stop, his planned R:R. An empty answer must never overwrite a good one.
- **A record must be identified by what it IS, never by the reference
  number it was handed.** Imported trades were de-duplicated on their
  internal id. "Reset & Re-import" reissues the same trades with fresh
  ids, so every re-import wrote them all down again — 161 contracts in
  the journal that were never bought, across 52 contract-days, some
  trades stored character-for-character five times. It survived months
  unnoticed because duplicated wins and duplicated losses cancelled out
  and left total P&L looking nearly right (−$1,116 journal vs −$1,101
  real) while win rate, average win/loss and the per-setup breakdown were
  all quietly wrong. Identity for a trade is: contract, entry minute,
  exit minute, both fill prices, size. Applies to any future import path.
- **Never report an outcome for work that has not finished, and never
  dress a guess as a finding.** The import button waited seven seconds,
  then said "Schwab had nothing new — it may be older than the history
  Schwab will hand back." The server answers the moment the import
  STARTS; a year of history takes minutes. So the all-clear was reported
  over a job still running, and the retention line was invented — nothing
  had measured it. Worse, the loop stopped as soon as a round brought
  nothing, so a slow background job exited it after one round. If a job
  is asynchronous, follow its actual state; if the state is unknown, say
  it is unknown.
- **A caught-and-logged failure inside a loop is an invisible failure.**
  `getOptionFills` skips any 30-day window Schwab refuses, logging to a
  server log nobody reads. Twelve refused windows and twelve empty ones
  give an identical answer: no trades. Any loop that swallows per-item
  errors must count them and hand the count back to the caller.
- **A default date range is silent data loss.** Backfill defaulted to 90
  days on BOTH sides — and the frontend passed its own hardcoded 90, so
  raising only the server's default would have changed nothing. A journal
  that should have started 2 January started in mid-May, and nothing
  anywhere said "there is more history I did not ask for." When a range
  is bounded, either cover the whole plausible history or say on screen
  what was left out — and check both ends for a second hardcoded copy of
  the same number.
- **An edit that fails partway can write nothing while its follow-up
  edits succeed.** A Python replace script hit an assertion on its third
  substitution and so never wrote the file, but the next script added
  calls to the function that first script was supposed to define. The
  app threw on startup and sat on the opening screen forever —
  completely unusable — and no test caught it because none of them
  watched for errors on the page. **Always check the page for thrown
  errors in browser tests**, and re-verify that a multi-part edit
  actually landed rather than assuming it did.
- **The underlying price is a RECONSTRUCTION, not a record.** Schwab's
  trade record never says where SPY was at the fill. `getUnderlyingPriceAt`
  takes the close of the last candle before the trade, cascading
  1m → 5m → 30m → daily as older data runs out, so an old trade's
  underlying can come from a 30-minute close or the previous day. Realized
  R:R is computed from it and inherits the error. Never describe it as
  exact.
- **Fees are derived from the CASH, not from Schwab's fee lines.** A buy
  pays the contracts' value plus fees, a sell brings in that value minus
  fees, so `|netAmount| − price×100×qty` is the fee — arithmetic verified
  on all 480 of his real fills. An unknown fee is stored as null, never 0,
  and a null on either side makes the trade's fee and net P&L null too.
- **The Schwab CSV export carries NO times.** Its columns are Date,
  Action, Symbol, Description, Quantity, Price, Fees & Comm, Amount, and
  Date is "07/23/2026". It can confirm dates, prices, sizes and P&L — it
  can never confirm entry/exit times. Those are covered by direct checks
  on `toEasternParts` instead (summer/winter, both DST changeovers,
  midnight-as-24, and a late-evening trade that must not roll onto the
  next UTC day).
- **"Most recent" means most recently FINISHED, not most recently
  started.** Having given the Journal a sort, it sorted by entry — so a
  NIO position opened 24 June and closed 23 July sat below every trade
  opened in July, even though nothing had been closed since. He reported
  the order as wrong a second time and was right a second time. For a day
  trade the two are identical, which is exactly why it survives testing;
  the multi-day hold is the case that exposes it.
- **A list with no sort is not "in order", it is in write order — and
  fixing the one he reported is not fixing it.** The Journal drew trades
  in whatever order they sat in storage. Imports add
  at the front, so the January-to-April backfill — fetched last — landed
  ABOVE the May-to-July trades already there, and the owner reasonably
  reported the log as inaccurate. Any list shown to him needs an explicit
  order.
- **The same fault was still in three other lists a day later.** The
  Journal's ordering was fixed on 29 August; "Recent Trades" on the Home
  tab, the JSON export, the spreadsheet export and the trades handed to
  the AI Analyst were all still `loadTrades()` with no sort. So the Home
  tab showed four-month-old trades under the heading "Recent Trades"
  while his most recent sat further down, and he reported it. When a
  rule like this is learned, sweep EVERY reader of the data for it in
  the same change — `grep loadTrades()` took one minute and found all
  four.
- **A list must show the field it is SORTED by.** Recent Trades showed
  the entry date while being ordered by the close, so his NIO position
  (opened 24 June, closed 23 July) sat at the top displaying a June date
  and looked misplaced. It now shows "closed 2026-07-23" when the two
  differ, and just the date when they do not.
- **A comparator must answer "these two are equal" with 0.** The Schwab
  file reader sorted fills with `a.date === b.date ? (isBuy ? -1 : 1) : …`,
  so two same-day buys each compared as "me first". Six trades split
  differently out of the same file. Equal inputs return 0; the sort is
  stable and input order survives.

- **"Reset & Re-import" was maintenance the app made HIM perform.** Every
  time the server learned to work something out it could not before —
  fees, a real underlying price, alignment from minute data — the saved
  trades were stale and only that button fixed them. He cannot know when
  that happens, so it could only ever be a button he was told about
  afterwards, and he asked twice why he kept having to press it. The
  journal lives on the phone, so the server cannot refill it; the app now
  notices the gap itself and rebuilds. Anything that runs on its own needs
  bounds on every side — a rate limit, an attempt cap, a "not while one is
  already running" check, and a minimum worth doing.
- **A second answer added later is invisible to a check written for the
  first.** Reading a trade's setup asked "is the setup missing?" When the
  three plays were added as a second, separate answer, every trade that
  already had a setup was still "not missing" — so the play could never
  be filled in on any of them, however many times reading ran, and no
  error was ever raised. When a record gains a second field that the same
  job fills, every "is this done?" test written for the first one is now
  wrong.
- **"Out of allowance" is not "broken".** A free AI tier refuses once its
  per-minute or per-day ceiling is hit, and that refusal looked exactly
  like a trade that could not be read. A backlog would grind through three
  hundred identical refusals and mark every trade as already looked at,
  permanently. A rate refusal must be its own answer, must pause the run,
  and must not spend the item's retry.
- **Never invent the number you are comparing against.** Told July showed
  3 trades, I said roughly 24 were expected and called it an anomaly.
  Nothing had measured 24. His own broker export has exactly two option
  fills in July — the NIO closes — and none at all in August; he stopped
  trading on 23 July. Three was right, the alarm was mine, and the file
  that settles it was already on disk. Measure first, then compare.
- **A job nothing watches is a job he has to press a button for.** The
  5-minute cron only looked for NEW trades. A backfill Schwab blocked, or
  one killed mid-run by a Render restart (left marked "running" forever),
  had nothing watching it — so the only way out was a manual tap, and he
  reported having to tap repeatedly. Twice. Any long job that can be
  interrupted needs something that resumes it on a schedule, with a
  backoff and an attempt limit.
- **One unwrapped failure anywhere ended the ENTIRE server.** Render
  emailed him "Exited with status 1" — Node ends the whole process on an
  unhandled promise rejection or a throw inside an event handler, and
  there was no `process.on('unhandledRejection')` or `uncaughtException`
  anywhere in the backend. So a WebSocket that refused to open, or a
  `ws.send` on a socket that had just closed, took down the five-minute
  sync, the live stream, the history import and every route the phone
  talks to, all at once — and he found out hours later from an email he
  could do nothing with. Anything started and not waited on
  (`connectStreamer()`, `setTimeout(connectStreamer)`,
  `persistExistingFeedback()`, the cron callback) needs its own catch, a
  throw inside an event handler needs its own try, and the process needs
  a floor under it. Confirmed by test: without the guards a single
  `Promise.reject` exits with status 1; with them the process survives
  fifty in a row.
- **A timeframe's direction was read from the END of the bar the entry
  sat in.** "Bullish" was `candle.close > candle.open` on the candle
  CONTAINING the entry — and a candle's timestamp is its START, so the
  daily used the whole rest of the day and the monthly the rest of the
  month. Proven: a day that opened at 100, traded at 101.8 when he
  entered, and closed at 98 was reported BEARISH at entry. Every
  alignment figure he had been shown was partly measured from price
  action that happened after the trade, which flatters it. The rule is
  now the price at entry against the OPEN of the bar forming at that
  moment — what The Strat actually means — using nothing later than the
  fill. Any "was the market X at that time" question must be answered
  with data that existed at that time.
- **Grouping candles by position in the list is not a timeframe.**
  `aggregateCandles` built 3m/1H/2H/4H/3M/6M by taking N candles at a
  time from the array, so a "4-hour bar" opened Thursday afternoon and
  closed Friday morning, and each bar was stamped with its LAST
  sub-candle so the wrong one was selected. Intraday bars are anchored to
  that day's session open; quarters and half-years follow the calendar.
- **THE SAME "GROUPED BY POSITION" FAULT WAS STILL IN BAR REPLAY, a month
  after it was fixed on the server.** He reported only 1m/5m/15m being
  offered (2026-09-25) and the answer to that uncovered a worse thing:
  `aggregateReplayCandles` took candles N at a time straight out of the
  array and stamped each group with its LAST candle. Measured on the real
  code before changing it — a window starting 09:30 gave "5-minute bars"
  at 09:34, 09:39, 09:44; a window starting 10:17, which is what a window
  centred on a trade looks like, gave 10:21, 10:26, 10:31. **Those are not
  the 5-minute bars on anyone else's chart**, so his TradingView candle had
  no counterpart, and every bar was named one period late. A multi-day
  recording merged Wednesday afternoon into Thursday morning and stamped
  the lot with one date. Bars are anchored to each DAY's session open
  (09:30 New York) now, and stamped with when they START. When a rule is
  learned on one side, sweep the other side for it — this is the same
  lesson as the sort that was fixed in the Journal and left wrong in four
  other readers.
- **Placing a marker by arithmetic on a position only works while the
  grouping is positional.** The entry and exit arrows were placed with
  `Math.floor(entryIndex / groupSize)`. The moment bars sat on the clock
  that put the arrow on the wrong bar. Found by asking what ELSE read the
  old grouping, not by anything failing. Look the moment up, never compute
  it from an index.
- **A report worked out at OPEN describes the question before.** The note
  saying a timeframe is thin was computed only when the replay screen
  opened, so tapping 4H — the one timeframe a four-hour recording can
  barely fill — changed the chart and left the note describing 1m. Same
  shape as a status endpoint answering the previous run.
- **Bar Replay can only reach eight of his thirteen timeframes, and that
  is a DATA limit, not a missing feature.** A trade carries roughly four
  hours of minute bars, so 1m/3m/5m/15m/30m/1H/2H/4H can be built and
  1D/1W/1M/3M/6M cannot — a day is longer than the whole recording. Raised
  with him rather than quietly dropped; he chose the eight (2026-09-25).
  A 4H chart on a day trade is two bars, and the screen says so **in the
  same breath as "that is not a fault"**, because he cannot tell a short
  recording from a broken feature by looking.
- **My own test asserted the wrong answer for three of eight timeframes.**
  The expected bar times were written as though the session began at 10:15
  when the data began at 09:30, so working code was reported as broken.
  Derive an expectation from first principles (session open plus a whole
  number of periods) rather than eyeballing it — this project has had a
  test encode the fault it was meant to prevent three times, and this is
  the mirror image of that.
- **Two different rules across thirteen timeframes is worse than either.**
  Six timeframes used the previous completed bar, seven used the bar
  containing the entry — so a "run of 4 consecutive" could be four
  different questions. One rule, all thirteen.
- **"The timeframes agreed" and "they agreed with me" are not the same
  question.** The card said only "FTFC", so a Short taken into a fully
  BEARISH market — the setup he wants — looked identical to a Short taken
  into a fully BULLISH one, which is its opposite. He reported not being
  able to tell them apart. Worse, `isAligned` was `!!t.ftfcConfirmed`, so
  the Dashboard scored a trade taken straight against full agreement on
  the "timeframes agreed" side — the one number meant to tell him whether
  waiting for alignment pays was averaging the two together. `ftfcDirection`
  had been stored the whole time and nothing read it. Alignment is now
  four states: with, against, none, and unknown.
- **"Unknown" must not be folded into "no".** Trades enriched before the
  direction was stored have agreement on file with no direction. Counting
  those as "did not agree" states something untrue about them; counting
  them as aligned is a guess. They are excluded from the comparison and
  reported separately. Any new distinction drawn over old records needs
  this fourth answer, or the old records quietly become evidence for
  whichever side the code happens to default to.
- **A counter that only moves on success reads as "nothing is happening".**
  The setup reading advanced its progress figure only on a tagged or
  unclear answer, so twenty failed requests in a row displayed as "0 of
  20 looked at" — for ever, with no hint that anything was wrong. He was
  looking straight at a failure and could only tell me the number had not
  moved. A failure is still progress through the list, and the reason
  belongs on screen in the server's own words.
- **A hand-picked return list drops the answer added later.**
  `runClassification` returned `{strategy, confidence, reasoning,
  usedScreenshot}`. The PLAY was added to the schema on 29 August, the
  model answered it every time, and this threw it away every time — so
  `classifyStrategy` always saw `result.play` as undefined and always set
  it to null. Not one trade could ever have been given a play by the
  automatic reading. Return what the far end answered, not a list written
  before half of it existed.
- **A phone will not hold a connection open while a server thinks.**
  `/ai/classify` called Gemini and answered only when it came back — ten
  or twenty seconds, past a minute once its three retries and the
  bigger-budget retry are counted. Every one of his requests failed with
  Safari's "Load failed" and none of his 304 trades was ever read. It was
  never the size of the request; it was the WAIT. Anything that takes
  more than a few seconds must answer immediately and be collected later.
  Measured after: answered in under 800ms while the AI took 3000ms.
- **Three wrong guesses before measuring the right thing.** The oversized
  payload, an old server build, and a memory restart were all plausible
  and all wrong. What settled it was the Details block reporting the
  server as healthy, current and answering — which left only the one
  thing not yet ruled out. Rule out with evidence, not with plausibility.
- **Sending the whole record to use a fifteenth of it.** The AI
  classification posted the ENTIRE trade, and since Alpaca started
  working every trade carries up to 1,200 replay candles — while the
  classifier reads the last fifteen. Measured: 99KB sent where 2KB was
  needed, ~2MB per batch of twenty, up from a phone on mobile data. His
  Checks page reported "Could not reach the server: Load failed", which
  is what Safari says when a request like that does not survive. Send
  what the far end reads, not what happens to be on the object.
- **A step that must happen cannot sit downstream of one that can fail.**
  `maybeAutoRebuild` ran after `pollBackend` inside one shared try, so
  when his phone could not reach the server to collect trades, the
  rebuild was never even considered — and the page could only say "it has
  not been asked yet". It has its own try now. Anything that must happen
  regardless needs its own attempt and its own catch.
- **Every path that declines must say why it declined.** "It has not been
  asked yet" is the same dead end as a counter that will not move: it
  names the symptom and hides the cause. Each way out of
  `maybeAutoRebuild` now records its reason, and the Checks page prints
  it.
- **He must never have to DISCOVER silence.** Twice he reported figures
  that would not change, and both times the cause was something refusing
  quietly — a rebuild turned down by a spent limit, then every AI request
  failing. The Checks page now names what is outstanding, when it was
  last attempted, what the server said when it failed, and offers a
  forced re-measure. Anything that runs on its own must be able to say
  why it did not.
- **A limit meant for a GUESS must not block a certainty.** The
  timeframe reading was corrected and every trade needed measuring again
  — but `maybeAutoRebuild`'s three-attempt cap and twelve-hour cooldown
  had already been spent on earlier rebuilds for entirely different
  reasons, so the one rebuild that mattered was refused in silence and he
  saw the same figures and said so. Those limits exist to stop a
  heuristic ("these trades look short of something") looping for ever.
  A definite, one-off re-measure asked for by a corrected rule is a NEW
  reason: the history now records which rule version it belongs to, and a
  new version gets one fresh attempt immediately. Any future rule change
  needs the same, or it will not reach the trades already on file.
- **Two cards showing the same split will disagree.** "FTFC Timeframe Hit
  Rate" and "Does Alignment Pay?" both broke the trades into the same
  three groups — but one counted a win by the price move and the other by
  the money that actually arrived, so a trade whose fees turned a small
  win into a small loss was a win on one card and a loss on the other.
  Merged into the one that counts the money.
- **Memory a process CHURNS is memory the hosting company kills it for.**
  Reading the thirteen timeframes built a fresh `Intl.DateTimeFormat` on
  every call — once per candle per timeframe, about 23,000 per trade —
  and each of the eight intraday timeframes re-scanned the whole candle
  series. Measured across one batch of 25 trades: **+476MB of memory
  while only 27MB was ever held**. A process never hands churned memory
  back, so the peak is what gets it restarted. Building the formatter
  once and finding the session once took that step from +476MB to +16MB;
  the whole rebuild went from 595MB/633s to 110MB/4s. Never build an Intl
  formatter, a RegExp, or anything else expensive inside a per-item loop.
- **Fetching more than the answer needs is a memory bug.** The timeframe
  reading fetched four minute-series of ten days each when one series
  over two days answers all eight intraday timeframes — every intraday
  bar is anchored to the session open, so a 30-minute bar's open is just
  the open of the first 1-minute candle inside it. Twenty times less data
  for an identical answer.
- **Measure the process, not the code.** Three rounds of reasoning about
  what "looked heavy" got nowhere; instrumenting each enrichment step and
  printing RSS found it in one run. When memory is the complaint, run the
  real thing and watch it.
- **A cap on pages is not a cap on size.** `fetchBars` limited itself to
  200 pages of 10,000 candles — two million objects, measured at 274MB in
  one array, on a server whose whole allowance is a fraction of that.
  Render restarted it for "exceeded its memory limit". Capped at 150,000
  candles (72MB measured), and truncation is logged rather than quietly
  returning less than was asked for. Any accumulating list needs a
  ceiling on what it accumulates, not just on how many times it loops.
- **A process killed from outside leaves no record.** The crash log added
  after the "status 1" crash cannot catch a memory kill: nothing in the
  program runs. So `/health` reports memory in use and PEAK memory,
  sampled on a timer as well as on request, and the Checks page treats a
  very short uptime as the fingerprint of a restart nobody recorded.
- **A long job that saves only at the end loses everything to a restart.**
  `runBackfill` enriched all 300 trades and saved once. Every restart —
  and there were several — threw the whole run away. It saves every 25
  now.
- **A cache that empties on restart is not a place to keep an answer.**
  His Alpaca keys are typed into the app and kept in storage, but the
  gate deciding whether to use Alpaca called `isConfigured()`, which
  reads only the in-memory copy. That copy is empty after every restart,
  so the gate answered "no" while the keys sat in storage — and six
  paths silently fell back to Schwab: the underlying price (marked
  "approx." for weeks), Bar Replay, FTFC minute data and three in
  backtesting. `underlyingPriceAt` did load the keys, but the gate closed
  before it was reached. Use `alpaca.isReady()`, never `isConfigured()`;
  `guardCheck.js` now fails on the latter.
- **Asking a free key for a paid feed makes "connected" mean nothing.**
  Every Alpaca request hardcoded `feed: 'sip'` — the paid consolidated
  tape — in the same file whose own comment says the plan is the free one.
  A free key is refused it, the refusal was logged where nobody reads, and
  the answer came back null. So the app said "Alpaca is connected (key
  ending QY5H)" while every request for candles was being turned away, and
  a February trade replayed with nothing. Ask for the better feed, fall
  back to the one the key HAS, remember which, and report the downgrade on
  screen. Two settings that contradict each other in one file mean one of
  them has never been exercised.
- **Remembering which option worked must not delete the others.** The
  fallback above remembered the feed that succeeded — as
  `feedInUse ? [feedInUse] : ['sip', 'iex']`, so once learned it was the
  only one ever tried again and the fallback existed exactly once. His
  key IS allowed the paid feed for TRADES, so the underlying price
  arrived "from Alpaca, exact" and wrote 'sip' down as the answer; CANDLES
  are refused it, and every bars request afterwards had nothing left to
  try. Everything on the card was right and Bar Replay was empty. A cache
  of "the answer" is only safe when every caller asks the same question —
  two different data sets shared one memory and the first to succeed spoke
  for both. The learned answer goes FIRST, the rest stay behind it, and a
  refusal corrects it downward.
- **One function, two shapes, and the caller reads the wrong one.**
  `getReplayCandles` returned a labelled package — `{candles, entryIndex,
  exitIndex}` — when Schwab answered, and a BARE LIST of bars when Alpaca
  did. Every reader in both halves asks for `.candles`, and a bare list
  has none. So Bar Replay had never once worked on Alpaca data: 36 good
  bars arrived and were read as zero. Worse, `aiClient` takes the last
  fifteen candles to read the setup — so every Alpaca-served trade was
  classified with NO CHART AT ALL, and the app's own completeness count
  scored the bare list as present, so nothing ever came back to fix them.
  Two rounds were spent blaming the market feed first. **A function with
  more than one way out returns the same shape from all of them**, and the
  check is what the CALLER receives, not what the function hands back.
  A sweep of every backend file for two-shape returns found this was the
  only one where a truthy answer lacked the key its caller reads —
  `stopFromBars` and `checkSignInAndNotify` both keep the key present and
  attach a reason, which is the pattern to copy.
- **A test that stands in for the caller cannot catch a fault in what the
  caller receives.** `rebuild-memory.js` stored the replay as
  `{ candles: await getReplayCandles(...) }` — wrapping it itself, which
  the real caller never did. It passed happily for the entire time the
  feature was broken, and only started failing once the bug was FIXED.
  A test must store, read, and pass things the way the real code does.
- **A queue is only emptied by the path that succeeds.** Every thirty
  seconds the app asks the server for trades waiting to be imported, and
  that answer carries every one of them WITH its chart bars — measured at
  8KB a trade, 161KB for twenty, 2.5MB for three hundred. Three ways out
  of the import loop, and only two of them told the server "I have taken
  this". A trade already in his journal (a delete that did not land, the
  comment even named the case) and a duplicate inside the same batch both
  just moved on — so they were re-sent on every check, for ever. Measured:
  twenty stuck trades cost 160KB a poll, about 19MB an hour with the app
  open, and Render's free allowance is 5GB. His warning email at 70% is
  what surfaced it. **Every exit from a loop that consumes a queue must
  clear its item**, and the way to test it is to poll repeatedly and check
  the cost does not keep coming back — not to check one poll works.
- **Two checks running at once both download everything.** `pollBackend`
  had no in-flight guard, so a check starting while another was still
  handing back its trades asked for the whole queue again — the first
  one's deletes had not landed yet. Measured as a second full 153KB
  payload on every reopen. Anything that drains a shared queue needs to
  refuse to start twice.
- **The app cannot audit its own arithmetic.** He asked how to be sure
  the journal's numbers are right, and every answer that came to mind was
  the app checking itself — which proves nothing when the app is what is
  in doubt. His Schwab CSV export is the one figure in this project that
  the code had no hand in, and the Checks page now reads it in the browser
  and marks the journal against it: money after fees, before fees, fees,
  and the contract count, plus contract-by-contract and day-by-day.
  Verified against BOTH his real exports — 480 fills, −$1,100.73 net,
  $404.73 fees, 306 contracts, matching to the cent. **Compare the
  CONTRACTS as well as the money**: duplicated wins and duplicated losses
  once cancelled out to within $15 of the truth while the win rate and the
  per-setup breakdown were badly wrong.
- **A fixture that splits a fill's fee per contract drifts.** Building the
  expected journal from his own fills, `fee / qty` rounded per contract
  came out 40 cents high across 480 fills. Fees are attached to a FILL,
  not to a contract; hand the whole fee to one trade. The real app keeps
  trades whole so it never hit this, but any future code that splits a
  fill must.
- **A rebuild fills in fees but never re-checks the prices.**
  `refreshTradeFacts` updates `fees` and recomputes `pnlNet` from the
  SAVED `pnlDollar` — it never touches `optEntry`, `optExit`, `contracts`
  or `pnlDollar`. So a price wrong at first import stays wrong for ever,
  and the after-fee figure is rebuilt on top of it. This is also the
  honest answer to "why does the P&L change every time?": a fee arriving
  late legitimately moves the after-fee total. Not yet changed — it would
  rewrite money figures in his journal, which is his call.
- **A banned word is a banned WORD.** The Checks page test matched
  `/MB/i`, which fires inside "Numbers", and `/error/i` inside "errors".
  A unit or a jargon term is banned as a token, not as a run of letters;
  match with boundaries or the test blocks ordinary English.
- **One malformed trade must not cost him the other three hundred.**
  `t.dir.toLowerCase()` threw while drawing the Journal list for a trade
  with no direction, which takes the whole list down. This app has already
  shown him a blank Journal holding 233 trades once. Guarded.
- **Money is settled ONCE, at import, and never changed again**
  (his instruction, 2026-09-06: *"The trades should not be constantly
  updating... It should import one time accurately and one time only."*).
  Both prices, the size, the fee and the profit all come straight out of
  Schwab's own fills the moment the trade is paired — nothing arriving
  later is a better source, so a second opinion is not an improvement,
  it is a DISAGREEMENT. `refreshTradeFacts` used to overwrite the fee and
  recompute the after-fee figure on every pass, which is precisely why his
  totals moved whenever anything ran. Now: an UNKNOWN figure may be filled
  in once; a known one is never touched; a disagreement is recorded in
  `moneyDisagreement` and shown on the Checks page. Silently rewriting his
  history is how he ended up unable to trust the numbers at all.
- **A trade gets ONE catch-up pass and is then finished for good.** Every
  time the server learned something new, every old trade was put back in
  the queue — the constant updating he reported. `tradeIsStale` now
  returns false once `settled` is set, which `refreshTradeFacts` sets
  after its one pass. Money is never a reason to queue a rebuild.
- **What he set by hand is HIS, and nothing may write over it**
  (his instruction, 2026-09-06: *"Please protect my hand corrections. The
  journal should not be able to override my entries."*). Proven necessary,
  not assumed: a trade he corrected to "no FTFC" came back as "FTFC, run
  of 6" after a single catch-up pass. His notes, screenshots and his own
  setup tag were already safe — the TIMEFRAMES and the STOCK PRICES were
  not, because those had only ever been machine-written and nobody had
  asked what happens once he can edit them. When a field gains a second
  author, every "may I write this?" test written for one author is now
  wrong. `markUserSet` records what he actually CHANGED at the moment he
  saves, `his()` guards every write in `refreshTradeFacts`, and the
  thirteen timeframes lock as one group because tapping one changes the
  run, the direction and the list together.
- **Clearing a field to blank must not claim it.** The edit screen shows
  every box, so a field he never looked at would otherwise be recorded as
  a deliberate blank and locked empty for ever. Only a VALUE claims a
  field. Getting this wrong in one direction shows him a figure he did not
  need; in the other it means a figure that can never appear at all.
- **One colour, one meaning.** The FTFC badge was coloured entirely by
  the JUDGEMENT — green when he traded with the timeframes, amber when
  against — so the word BEARISH came out GREEN every time he was on the
  right side of a falling market. He reported it as confusing and he was
  right: two meanings were fighting over one colour and the direction lost.
  Now each piece of text is coloured by what that text says — the
  direction word red when bearish and green when bullish, the "you went
  Short — with it" line green or amber, the box itself neutral. A word
  that names a direction is coloured by that direction, never by whether
  it was good news.
- **Percentages stacked in a list read as shares of a whole.** Three win
  rates — 45% with FTFC, 48% against, 49% no FTFC — and he reasonably
  asked why they do not add to 100%. They are three separate rates, each
  measured inside its own group, and nothing was wrong with them. But
  three bare percentages down a card look like a breakdown, so the
  presentation was the fault, not the arithmetic. Every grouped row now
  says **"won 9 of 20 (45%)"**, which cannot be read as a share, and the
  note under the card says outright that the lines do not add to 100% and
  why. When he misreads a figure, check the presentation before defending
  the number.
- **A note in the code is not a source.** `tooRecentForFreePlan` refused
  EVERY Alpaca request under 15 minutes old, on the strength of a comment
  in that same file saying the free plan serves nothing that recent.
  Checked against Alpaca's published terms: the delay applies to the FULL
  tape (SIP); the free plan serves IEX in REAL TIME. So the app was
  throwing away real-time data his key already had, and a trade closing
  five minutes ago — most of his — fell back to a Schwab candle up to a
  minute stale. **The dominant cause of "approx." was never a broken
  connection; it was this.** Before building monitoring for a thing,
  check what actually causes it.
- **"Live at the fill" is FASTER, not more accurate.** I proposed
  capturing the price the moment the fill notification arrives and called
  it the strongest option. It is not: that gives the price a second or two
  AFTER the fill, whereas the after-the-fact lookup finds the actual print
  at the right second. The most accurate answer is the historical one; the
  only question is how long it has to wait. Do not confuse immediacy with
  precision.
- **A restricted ask must not teach a cache what it did not test.**
  Asking IEX on purpose, because the full tape cannot answer for a recent
  moment, says NOTHING about which feed the key has. Letting it write to
  `feedInUse` would have corrupted the learned answer and logged a
  downgrade that never happened — the same class of fault as #62. An
  `onlyFeeds` ask is excluded from learning, and that is tested.
- **Freezing the stored number does not freeze the number he SEES.** He
  reported the net P&L still moving after money was settled at import and
  frozen — and he was right. The headline was never read from storage
  alone: `realPnl` fell back to the BEFORE-fee profit whenever a fee was
  unknown, so a total labelled "after fees" was a MIXTURE of the two, and
  every fee that later arrived shifted it. Measured: ten trades with three
  fees outstanding read $290.76, then $286.80 once they landed, with
  nothing stored having changed. **When he reports a number moving, check
  what assembles it on screen, not only what is written down.** Unknown
  now stays unknown, the after-fee total counts only trades that have one,
  and the screen says how many were left out and why.
- **"Finished" must mean COMPLETE, not "we tried once".** `tradeIsStale`
  checked `settled` BEFORE checking whether anything was actually missing,
  so a trade that had its one catch-up and STILL had no fee was sealed
  without one — permanently outside the after-fee total, with no way back
  in. Four of his trades were stuck exactly there, and the honest answer
  to "how long until they fill in?" was "never". A trade is finished when
  it is complete, or when it has tried enough times that nothing more is
  coming (three), and a blank always outranks the flag. Safe to retry now
  in a way it was not before: a catch-up can only fill a blank, never
  change a known figure.
- **A measurement of a moment that is over should be taken ONCE.** The
  thirteen timeframes are read from the price at his entry — a moment that
  cannot change — so a second reading under the same rule has nothing new
  to say, yet it was overwriting the first and moving trades between
  buckets on the Dashboard. He reported the FTFC and play cards drifting.
  Written now only when there is no reading yet, or `ftfcVersion` shows
  the rule itself was corrected. A corrected rule is a real reason;
  running again is not.
- **Saying a trade needs fixing is not the same as anything fixing it.**
  `tradeIsStale` correctly said four of his trades were short of a fee.
  Nothing acted on it: `maybeAutoRebuild` requires a QUARTER of the
  journal to be short before it runs, and four out of three hundred is
  barely one percent — so it declined every single time, and declined
  saying "the trades are already up to date" while four of them plainly
  were not. He watched that line sit at four and never move. **When he
  reports something not happening, follow the whole chain — the condition,
  the thing that acts on it, and the limits on that — not just the
  condition.** A countable list of blanks is a certainty, not a hunch, and
  is bounded by each trade's own attempts; the share threshold now applies
  only to the guess it was written for.
- **Clearing a record to reset one field threw away another.**
  `noteRebuildOutcome` removed the whole rebuild history to reset the
  attempt count — and took the TIMESTAMP with it, so the guard that stops
  a second request while the first is still working had nothing to check
  against. The app could have asked the server again every thirty seconds
  as soon as those trades started filling in. Found only because a test
  refused to reproduce. Reset the field, never the record.
- **A harness that shares storage between cases tests the wrong thing.**
  Playwright pages in one context share localStorage, so a previous case's
  trades were still there when the next one first loaded and the app's own
  startup fired against them. Two "failures" were the harness leaking, not
  the app. A fresh context per case.
- **A fee belongs to a FILL, not to a contract.** Splitting one across
  several closes as a rounded proportion does not add back up: $1.00 over
  three contracts closed one at a time paid out 33+33+33 = 99 cents, and
  $2.00 as 67+67+67 = $2.01. Drawn down in whole cents now, with the last
  piece taking the exact remainder. The same trap caught my own test
  fixture 40 cents high across his 480 fills before it was found here.
- **The import is now marked against his broker end to end.**
  `tests/import-exact.js` pushes both of his real exports through the REAL
  matcher, in the batches a live sync uses, and compares fees, profit
  before fees, profit after fees and the contract count against what
  Schwab charged and paid — $404.73 / −$1,100.73 / 306 and $334.73 /
  −$1,603.73 / 253, all to the penny. Which buy meets which sell can
  differ without changing a single total, so pairing is not what this
  proves; it proves nothing is lost, invented or rounded away between a
  fill and a trade. Any future change to the money path must keep it green.
- **"Silently falls back" is the same as "quietly wrong".** Nothing was
  logged, nothing was flagged, every trade got a price, and the only
  visible sign was one small word — "approx." — that he had to notice
  himself. A fallback that changes the QUALITY of an answer must record
  that it happened, which is what `undPricedWithAlpaca` is for.
- **A rule nothing enforces is a rule that will be broken again.** After
  the crash, thirty-seven async routes needed wrapping — and the first
  hand-audit found only ten of them, because it looked for a missing
  try/catch instead of the real requirement. `guardCheck.js` now reads
  every file and fails on the three shapes that caused the crash, and a
  GitHub Action runs it on every push. It caught a real regression while
  being written (a route wrapped in `wrap()` in a file that never imported
  `wrap` — the server would not start at all).
- **A crash guard is a floor, not a substitute for the code being right.**
  That missing import was caught and survived by `installCrashGuards`, and
  the process stayed alive — but it never reached `app.listen`, so nothing
  answered. "Still running" is not "working". Every change to the server
  gets a smoke test that boots it for real and hits every route.
- **Express 4 does not understand a route handler that fails.** An
  `async (req, res) => {}` that throws produces a promise nobody is
  holding, which ended the whole process — checked directly, not assumed.
  Ten routes had nothing around them, including `/api/trades/pending`,
  which his phone polls every thirty seconds: one hiccup reaching storage
  while the app was open would have taken the server down. Every async
  handler goes through `wrap()` from `asyncRoute.js`, and `errorHandler`
  is mounted last so a failed request answers instead of hanging. Any new
  async route needs the same.
- **A crash nobody can read is the same as no crash report.** Render's
  logs age out and he cannot read them anyway. Each failure is now
  written to storage and reported by `/health` (`uptimeSeconds`,
  `startedAt`, `recentFailures`), and the app's Checks page says in plain
  words whether the server is up, how long it has been up, and whether it
  hit anything recently — so "why did my trades stop" is answered from
  evidence rather than guessed at.
- **A test that reads the source and matches text fails on a comment.**
  `resume-test.js` asserted `/cron\.schedule\([\s\S]{0,300}resumeBackfillIfNeeded/`.
  Adding a comment above the call broke it while the behaviour was
  untouched. The cron callback is now a named `runScheduledTick` the test
  actually runs. Prefer calling the thing over pattern-matching the file.
- **Never bake an instruction into an error message.** `plainErrorText`
  returned "…wait fifteen minutes and tap Get My Trades again" as part of
  the cause, so when the server gained the ability to retry by itself the
  message told him both "nothing for you to do" and "tap this". Errors
  describe what happened; only the caller knows whether he must act.
- **Schwab's sign-in lasts SEVEN DAYS and cannot be extended.** The login
  flow has to be repeated by hand every week. When it lapses,
  `getValidAccessToken()` throws and every sync, history import and the
  live stream all fail at that one point — and because `runBackfill` is
  fired and forgotten by its route, the throw went to a `.catch` that
  logged and returned. The owner spent weeks being told "Schwab had
  nothing new" when nothing had been able to reach Schwab at all. The app
  now has a "Reconnect to Schwab" button; `/auth/status` reports whether
  the SERVER can reach Schwab, which is a different question from whether
  the app can reach the server.
- **A diagnostic that lies is worse than none.** The Details block was
  built while the health check was still in flight, so it printed
  "server up 0m · mem ?MB" every single time, whatever the server had
  actually said. I read that as evidence his server was running old code
  and nearly told him so. Anything that reports a measurement must wait
  for the measurement, and must be able to say "not checked yet".
- **"Did not say" is not "said no".** Treating a missing
  `ftfcRuleVersion` as "the server is behind" would have blocked the
  re-measure for ever with no way out — a worse failure than asking for
  one that turns out not to help. Absent means unknown; only an explicit
  lower number means behind.
- **A warning only counts where he actually looks.** Schwab's seven-day
  sign-in has a countdown, a lapse check and a "Reconnect to Schwab"
  button — all of it on the Journal tab, which he opens roughly never,
  because the whole point of this app is that trades arrive on their own.
  So the first sign of a lapsed sign-in was still a quiet week with no
  trades in it. The countdown now sits at the top of the Home tab, the
  first thing on the first screen: one calm line above two days left, gold
  with a button under two days, red with a button once it has gone. A
  warning placed where the failure gets diagnosed is not a warning; it
  goes where the failure gets NOTICED.
- **A report that hides the successful steps hides the diagnosis.** The
  replay card showed only the FAILED steps, so on a clean run there was no
  way to tell whether the stock price had come from Alpaca or from a
  Schwab daily close — the successful step's own summary says which, and
  it was being filtered out. Every step is shown now, with where its
  answer came from. The passing steps are the evidence; only showing the
  failures leaves the cause unknowable.
- **Marking the app against its own earlier answer is not a check.** The
  replay marks a rebuilt trade against the saved one — right for the times,
  prices, fees and profit, which came from Schwab. But the timeframes on
  file are the app's OWN earlier reading, and were measured under a rule
  since corrected, so a difference there is EXPECTED and was being shown
  as "got yes, should be no". Same for a setup the AI tagged, and for
  replay candles where the saved trade has none either. Each of those is
  now an uncounted line that says what it is. Only a field whose answer
  came from outside the app can be marked right or wrong.
- **A test that chooses the moment by the answer is marking its own
  homework.** The full test was made to FIND a setup and then ask what the
  setup was. Beyond the circularity, it leaked: the direction came from
  the found setup and is handed to the AI in its prompt, and the finder
  read 5-minute bars while the AI reads fifteen one-minute candles — so it
  graded the AI against a chart it never saw. The honest shape is the
  opposite: feed a trade in exactly as Schwab delivers it, let the journal
  derive everything blind, and mark the answers from a key it never saw.
  His own real trades are that key.
- **A test must ask whether the information transferred, not whether the
  market obliged.** The full-test setup step failed whenever the AI named
  no combo — but at a random minute there may be no setup, and the AI
  honestly saying so is the transfer WORKING (candles in, a real answer
  back). "Reached the AI, not confident" and "could not reach the AI" had
  been folded into one null; a rehearsal has to tell them apart, because
  only the second is a fault. Reached-with-nothing is a pass, shown as a
  gold dash and said plainly not to be a fault — never a red cross that
  sends him chasing a bug that is not there.
- **An empty market is not a broken app, and he cannot tell them apart.**
  The rehearsal lets him pick any day, but Schwab throws away
  minute-by-minute data after about a month — so picking a day from
  January returns no timeframes and no replay, which looks exactly like
  two broken features. The choice is allowed and the reason is said up
  front, in the same breath as "that is not a fault". Any input that can
  produce an empty answer for reasons outside the app must say so before
  it runs, not leave him reading a failure.
- **A rehearsal must run the REAL thing, and be unable to reach his
  data.** The full test trade calls the actual matcher and the actual
  enrichment steps, which is how it found that the matcher reads
  `state.pending` as well as `state.openLegs` — a hand-written stand-in
  would have hidden that. And it is kept OUT of the journal rather than
  filtered out of it: 33 places read `loadTrades()`, and a rule needing
  all 33 to remember an exclusion is a rule that will be broken. Separate
  storage cannot be forgotten.
- **A test that can write into his journal is not a test.** The rehearsed
  trade produces real pictures through the real path, and his journal has
  already been polluted once — 161 contracts he never bought. The mark
  travels from the queued moment, through the upload, to the app, and
  every step was tested including that a REAL moment does NOT carry it.
  A label only means something if the other case is checked too.
- **A capture taken late is a capture of the wrong thing.** The laptop
  add-on photographs the screen when the server says a trade opened or
  closed — and stamps the picture with the TRADE's time, which is right.
  But the server holds that instruction for twenty minutes, so a browser
  that was closed at the fill and opened ten minutes later would
  photograph whatever happened to be on screen and file it against the
  trade. An unrelated picture that looks entirely real, with nothing
  anywhere saying so. It now refuses anything older than three minutes.
  A missing picture is recoverable; a wrong one is evidence.
- **Round a countdown DOWN, always.** 40 hours reads as "1 day", not
  "2 days". Overstating time left costs him a day of trades; understating
  it costs him one early sign-in.
- **Never show him a server's raw error text.** A lapsed sign-in reached
  the screen as `{"error":"unsupported_token_type","error_description":
  "400 Bad Request: ..."}`. The whole answer was in there and none of it
  was readable by the only kind of person who uses this app. Translate
  every failure into what happened, whether it is his fault, and what to
  tap.
- **A phone alert has to work with the setup he already has.** The
  sign-in reminder falls back to the notification name already set for
  closed trades rather than requiring a new one. A reminder that needs a
  setting added before it works is a reminder that never arrives — and
  he would never know it had not.
- **A screen that BUILDS a record must not be allowed to REPLACE one.**
  The edit screen assembled a whole trade out of the boxes it shows and put
  that in place of the saved one, so every fact the screen has no box for
  was destroyed. Measured on one imported trade: adding a note wiped
  thirteen of them — the fee Schwab charged, the after-fee figure, both
  halves of the fee, the exact instants of both fills, where each stock
  price came from, the "finished with" mark, the catch-up count, the
  timeframe rule version, the bar sequence the AI read, its reading of the
  formation, and how many contracts were opened. And the damage did not
  stop at losing them: a trade with no fee reads as one still waiting for
  facts, so it went straight back into the catch-up queue and its figures
  moved again. **That is the answer to "why do the trades constantly
  update?" — correcting a trade by hand was the thing that unsettled it,
  which is the exact opposite of what he asked for.** Merged now, so every
  box on the screen still applies (blank ones included) and only the fields
  the screen never asked about are put back. Any editor over a record with
  machine-written fields needs this.
- **An empty box means NOT KNOWN, and `||0` says something untrue.** The
  same screen stored the stop, the planned reward-to-risk and both stock
  prices as zero when their box was empty — a stock price of $0.00 on the
  card, a stop at zero that the realized reward-to-risk silently refused to
  use, and a stop the server could then never work out for him, because
  `saved.stop == null` is false for a zero. Every trade imported before
  those were worked out already carries "not known" there, so null was
  always the shape the rest of the app expected.
- **An identity that includes a field some records lack has a blind spot
  the size of that field.** A trade's identity led with its contract code,
  and a saved copy that never recorded one reads as a COMPLETELY DIFFERENT
  trade from its twin that has one. Measured: his own 254 real trades plus
  50 second copies carrying no code, and "Check for Duplicate Trades" answered
  "no duplicates — all 304 trades are distinct." The same blindness in the
  import meant each of those 50 was written down again on every pass, fee
  and all — which is how a journal ends up holding trades his broker never
  charged for. Identity now has two strengths: the code is compared when
  both copies have one, and left out when either does not. Checked against
  all 254 of his real trades — leaving it out lumps none of them together,
  because two different contracts bought in the same minute at the same
  price and sold in the same minute at the same price does not happen.
  A missing piece of an identity is repaired on the next arrival rather
  than left to recur.
- **Never compare a figure against a set that is not the same set.** His
  journal showed 304 trades and $473.46 of fees; his broker's own file
  rebuilds to 254 and $404.73, and I called the difference "$68.73 of fees
  he never paid". The file covers 2 January to 23 July and only closed
  option trades, and the journal's 304 counts everything it holds. The
  difference is real evidence and worth chasing, but it is not proof on its
  own, and stating it as proof is the same fault as inventing the number.
  The app's own day-by-day comparison is what settles it.
- **A bar that must not move should not be POSITIONED at all.** He reported
  the bottom row of buttons floating in the middle of the screen, and then —
  after my first fix — still moving as he scrolled. It was `position:fixed;
  bottom:0`, which pins it to the bottom of the LAYOUT area, and a phone
  keeps two ideas of where the page ends: the area it is laid out in, and
  the area actually on show. Safari's toolbar sliding in and out as he
  scrolls pulls them apart, so anything pinned to one drifts against the
  other.
  **My first fix measured that gap with `visualViewport` and nudged the bar
  back on every scroll. That was the wrong answer and he was right to report
  it again**: it left the bar chasing a number that moves throughout the
  toolbar's animation, so the bar moved too — I had turned a bar in the
  wrong place into a bar that jitters. Reaching for a correction is the tell
  that the design is wrong.
  There is nothing to correct now. The app is one box exactly the height of
  the screen, the trades scroll INSIDE that box, and the bar is simply its
  last row in normal flow. It cannot move, because nothing is positioning
  it. The scrolling box needs `min-height:0` or flex refuses to shrink it
  and pushes the bar off the bottom.
- **`dvh` is the wrong unit for an app shell, and it cost him another
  round.** Sized at `100dvh`, the box ran on UNDERNEATH Safari's toolbar and
  cut the bottom off the bar — he photographed that too. `dvh` is the
  DYNAMIC height, and on a page that cannot scroll iPhone Safari settles it
  on the toolbar-HIDDEN size, which is taller than what is on show. **`svh`
  is the unit**: the height with the browser's own bars at their biggest,
  which is the smallest the screen ever gets, so nothing can end up beneath
  them. The full-screen replay had the same wrong unit and was fixed with
  it. Sitting at the bottom is not the same as being all there, so the check
  measures the BOTTOM OF THE LABELS, which is the part that disappears
  first.
- **THE SAME "WRONG EDGE" FAULT, a third time — the speed buttons.** He
  reported the playback-speed buttons gone (2026-09-23). Measured first: in
  a simulated phone the row FITS at 844, 740, 664 and 600 tall, with the
  chart shrinking to make room. The arithmetic was never wrong. What was
  wrong is that `.modal-overlay` is `position:fixed; inset:0` with
  `align-items:flex-end` — and a fixed layer on an iPhone is laid out
  against the area the page THINKS it has, which while Safari's toolbar is
  on screen is TALLER than what is visible. So the panel was glued to the
  bottom of that taller area and its last row sat under the toolbar. The
  panel is `overflow:hidden`, so there was no scrolling to it either.
  The panel's HEIGHT was already right (`100svh`); its PLACE was wrong.
  `.fs-overlay` anchors it to the top, so it runs from the visible top down
  and its bottom can never land below the visible bottom. Written as a
  plain class, not `:has()` — his layout must not depend on how new his
  browser is. **A simulated browser has no toolbar that slides away, so
  this class of fault cannot be reproduced here**; say that plainly rather
  than dressing up a passing check as a reproduction. And never fix it by
  measuring the gap and nudging — that is what made the bottom bar jitter.
- **Moving the scroll INTO a box breaks everything listening to the page.**
  The fade-in effect was told about scrolling by `window`, which no longer
  scrolls — so every card below the fold would have stayed invisible for
  ever, and this app has already shown him a blank Journal holding 233
  trades once. Both the box and the page are listened to now. When the thing
  that scrolls changes, sweep every listener, and check with the effect
  turned ON — with it off the fault is invisible.
- **A test that waits for an animation to finish is measuring the clock.**
  The above was caught by asserting `opacity === '1'`, which failed at 0.987
  while the fade was still running — a real check, reported as a real
  failure, for something that was working. Assert the card was RELEASED
  (it carries the mark that lets it appear), and separately that it is not
  sitting at nothing, which is the actual fault.
- **A trade identified by its SHAPE cannot survive being paired twice.** His
  own journal export (2026-09-09) settled months of guessing in one pass.
  Four of its trades do not exist. Two read:
      09:31 -> 09:36   1 contract    1.11 -> 1.22   fee $1.33
      09:31 -> 09:36   2 contracts   1.11 -> 1.22   fee none
  Same purchase, same sale, same two prices, a different SIZE. One real
  trade, paired twice, because the same fills went through the matcher again
  and came out matched up differently. Every identity check the app had —
  including the loosened one — asks about contract, both minutes, both
  prices and size, and a different pairing changes the size. So the phantom
  read as brand new and was written down. It arrived with NO FEE because the
  fee had already been drawn down and handed to the real trade: **those four
  are exactly the "4 trades waiting for a fee" he watched for days, and no
  amount of catching up could ever have given them one.** Six contracts he
  never bought, in his totals.
  A purchase is a purchase whichever sale it is matched to. Every trade now
  carries the broker's own transaction references for its opening and
  closing fills, and an arrival citing a fill already spoken for is refused
  BEFORE the shape is looked at. Identity for anything assembled out of
  smaller records must be the records, never the assembly.
- **Half the "missing" trades were never missing.** His journal holds 48
  real trades from October to December 2025 — proper contract codes, real
  minutes, $1.32 fees — that his year-to-date export simply does not cover.
  I had called the 304-vs-254 gap "50 duplicates". It was 48 real 2025
  trades, 4 phantoms, and about 10 contracts of genuinely missing trades,
  pulling in opposite directions. The app said so on screen the whole time
  ("48 trades sit outside those dates — that is not a fault") and I was
  reading past it.
- **Ask for the data before theorising about it.** Six rounds were spent on
  the 304-vs-254 question: batch sizes, missing contract codes, near-copies.
  His journal was one tap away behind a button he already had (Journal →
  Settings, import & export → Export All Trades), and one look at it named
  the cause exactly. When a fault is in HIS data, ask for his data first.
- **Erasing his journal left it UNRECOVERABLE, and the app called that
  fine.** I told him to erase and re-import. The server keeps its own list
  of which Schwab fills it has already turned into trades
  (`lastProcessedIds`), and erasing the phone never told it to forget that
  list — so the backfill found no fresh fills, queued nothing, and "Get My
  Trades" answered *"Nothing new. Schwab served history back to 2025-10-14
  and every trade in it is already in your journal — still 0."* Every word
  produced correctly; the whole sentence untrue. His entire journal was
  gone with no way back except a button buried inside "Connection
  settings" that he had no reason to know existed.
  Three fixes, and the third is the one that matters: **an empty journal
  and a server saying it already handed everything over cannot both be
  right, so the button settles it itself** — clears the list once, asks
  again, guarded so it can never loop and never fires while a run is still
  going or on a journal that has trades in it. Erasing now clears that list
  at the same time, and the message can no longer say "already in your
  journal" of a journal with nothing in it.
  **The general rule: any state the app can put itself into, it must be
  able to get itself out of.** A recovery that depends on him knowing which
  hidden button to press is not a recovery.
- **A destructive instruction needs the recovery tested BEFORE it is
  given.** I told him to erase 304 trades having never once checked that
  they could come back. The check took twenty minutes to write afterwards
  and would have caught it in one run. Never tell him to destroy something
  until the path back has actually been exercised.
- **Playwright checks the LAST-registered route first.** Registering a
  broad `**/api/**` rule after the exact ones made every exact rule dead,
  and cost a whole test run reading as four real failures. Broad rules
  first, exact ones last. Also: the backfill progress arrives nested inside
  a `backfill` wrapper — a stub that returns it flat makes the app behave
  as though there is no progress to follow at all.
- **THE REAL REASON "GET MY TRADES" IMPORTED NOTHING, for weeks.** The
  server keeps a record of the LAST import — how far Schwab reached,
  whether it finished — and hands that same record out until a new run
  replaces it. `POST /api/trades/backfill` answers `{started:true}` the
  instant it lands and calls `runBackfill()` WITHOUT awaiting, so the
  'running' record is written a moment later. The app's very first poll
  after asking therefore gets the PREVIOUS run's record, marked
  `status:'done'` — and the collect loop breaks on `status === 'done'`.
  **So it stopped on its first look, having collected nothing, and reported
  the previous run's conclusion as this run's.** Every "Nothing new" he
  ever saw was the answer to the question before.
  This hid behind three other real bugs I fixed first, each of which
  produced the same symptom. The loop is now told which run's record was
  sitting there BEFORE it asked, and treats an unchanged record as "not
  started yet" rather than as a finished import. **No clocks are compared**
  — the phone's time and the server's are not the same, and a record is
  simply this run's once it is no longer the one that was there a second
  ago. A server too old to report a start time is taken at face value, as
  before.
  **The general rule: a status endpoint that outlives the run it describes
  must be read with "whose answer is this?", never just "what does it
  say?".** Anything fire-and-forget behind an instant acknowledgement has
  this shape.
- **A grace period is spent TWICE when it sits inside a retry.** The wait
  for this run's record was first written as 45 seconds — which is 90
  seconds of him watching a button say "Collecting" whenever an empty
  journal triggers the rebuild-and-try-again path. The record is written
  the moment the request lands, so it only ever had to cover a round trip.
  20 seconds. Count what a timeout costs on the worst path, not the
  ordinary one.
- **A trade is named by the PAIR of fills, never by either one alone — and
  I shipped "either one alone" and it silently destroyed 24 of his trades.**
  The phantom fix that morning refused any arrival citing a fill another
  trade already cites. But a position bought in one go and sold in three
  pieces is THREE real trades that all cite the same purchase. Measured on
  his own file: 254 trades became 230, 306 contracts became 281, $404.73 of
  fees became $371.66 — and the rule was live on the REAL import path too,
  so every partial close he had ever made was being thrown away.
  It was caught only because the file-import check marked itself against his
  broker's own arithmetic. **Its own test had asserted the bug** ("sharing
  one purchase is enough to refuse it"), which is the third time on this
  project a test has encoded the fault it was meant to prevent. The pair is
  safe because the pairing produces exactly one trade per purchase-and-sale
  combination, so no two real trades can share both.
- **An identity must never be asked about a field deliberately left blank.**
  The file-import path leaves both TIMES empty, because the file carries
  none and a made-up minute would flow into the timeframe reading, the stock
  price and the reward-to-risk figure looking exactly as solid as a real
  one. Then the duplicate check asked for the SHAPE — contract, both dates,
  both times, both prices, size — so three separate trades on one contract,
  one day, same prices, same size, differing only in the minute, collapsed
  into one and two were discarded. The shape is only asked now when there
  are no fill references to go on.
- **The "no backend needed" button did NOTHING for months.** "Import Schwab
  CSV (fallback, no backend needed)" counted the rows, printed "Parsed 499
  rows", and stopped. It sat on his Journal tab advertising itself as the
  path that needs no server — and on 2026-09-09, when the service was
  suspended for going over its free allowance and nothing could import at
  all, it was the one thing that should have saved him. It now runs the
  server's pairing code VERBATIM in the browser, renamed only so the two
  cannot collide, and a check runs both over his real 480 fills and fails if
  they disagree by a single trade or a single cent: 254 / $404.73 /
  −$1,100.73 / 306, and it reaches out to nothing. **A fallback that has
  never been exercised is not a fallback.**
- **A reference built from WHERE a row sits is not a reference to the row.**
  He has two Schwab exports: one covering January to July and a shorter one
  covering March to July. The file-import path had no broker reference
  numbers to work with, so it built one per row — and ended it with the
  row's POSITION in the file. The same fill sits at a different position in
  a shorter export, so it got a different reference in each, and the check
  that refuses a trade already on file never saw the two as the same.
  He imported both. Measured: **459 trades, 559 contracts, $739.46 of fees
  and −$2,704.46 against a real −$1,100.73 — his loss nearly tripled.**
  The reference now describes the ROW and nothing about the file it arrived
  in: date, contract, side, size, price, plus how many identical rows came
  before it. That count is stable because the key contains the DATE and any
  export contains whole days, so the third identical row on 9 June is the
  third one in every file that covers 9 June. Both orders of both files now
  land on 254 / 306 / $404.73 / −$1,100.73, and that is a permanent check.
  **Any identity invented for a record must be derivable from the record
  alone.** Position, arrival order and batch number are properties of the
  reading, not of the thing read.
- **A record with a field left deliberately blank cannot be recognised by
  an identity that asks about that field.** His broker's file has no time
  columns, so a trade read out of it leaves both minutes blank on purpose —
  a made-up minute would flow into the timeframe reading, the stock price
  and Bar Replay looking exactly as solid as a real one. The SAME trade
  arriving from the live connection carries real minutes and the broker's
  own reference numbers for its two fills. Neither check that stops a trade
  being written down twice could see the two as one: the reference check
  compares the fills, and the file had to invent its own; the shape check
  includes both times, and one copy has none. **So all 254 of his trades
  would have been written down a second time, fee and all, the moment the
  connection came back** — the same shape of fault as the row-position
  reference that tripled his loss the day before, found by asking what
  happens when the OTHER path runs, not by anything failing.
  The fix cannot be "ignore the times for everyone": three separate trades
  on one contract, on one day, at the same two prices, for the same size
  differ ONLY in the minute, and ignoring it collapses them into one, which
  is the fault that threw away 24 of his trades. So it is narrow on both
  sides — only a trade that came from the FILE and has never met the live
  connection may be matched without its times, and each arrival claims a
  DIFFERENT saved copy, one for one, so three stay three. Verified on his
  own 254 real trades in both orders: 254 trades, 306 contracts, $404.73,
  −$1,100.73, and every one of them gaining its minute.
- **A second way IN is a second author, and every test written for the
  first one is now wrong.** Reading his broker's file was a new source of
  trades, and eight separate places asked "did this come from the broker?"
  by testing for the one source that existed when they were written. All
  eight quietly answered "he typed this in by hand" for 205 of his trades:
  a plainly wrong label on the card, those trades left out of the count of
  what is still filling in, nothing ever ASKING for their missing details,
  and a duplicate check that would have preferred one of them over the real
  thing. One named test (`fromBroker`) now answers that question in one
  place. This is the same lesson as the play that could never be filled in
  and the timeframes that gained a second author — it keeps recurring
  because the new path passes its own tests while silently changing the
  answer to questions asked elsewhere.
- **THE PROTECTION AGAINST A DUPLICATE SILENTLY BLOCKED EVERY CATCH-UP.**
  A rebuild of a trade cites exactly the same two broker fills as the trade
  it rebuilds — that is what a rebuild IS. The phantom fix refused any
  arrival sharing a fill pair, and refused it BEFORE looking at the shape.
  So from the day trades started carrying their broker's references, every
  catch-up was thrown away at that gate: a trade with no fee stayed without
  one, no stock price ever arrived, the thirteen timeframes were never
  measured, Bar Replay stayed empty, and "Reset & Re-import" did nothing at
  all. Silently, with nothing anywhere saying so — and I had just told him
  the missing details "follow on their own", which they could not.
  **Proven before it was fixed**: a trade missing its fee, handed back with
  the fee, came away still missing it. The two cases are told apart by the
  SHAPE, never by the fills: same fills and the same shape is the trade
  arriving again and must land; same fills and a DIFFERENT shape is the
  same fills paired up twice, which is the phantom, still refused. A rule
  that says "this is not new" has answered only half the question — the
  other half is whether it is an UPDATE, and a discard answers it wrongly.
  Found only by measuring what a queue actually costs; it was not what I
  was looking for.
- **A fixed number for "how far back" is wrong in both directions.** A
  hardcoded 90 days silently cut his journal off at mid-May while he had
  been trading since January. The fix was a flat 365 — and on 2026-09-09,
  having decided to keep only his March-onward trades, that year would have
  pulled January and February back in by itself the first time the
  connection returned, the app undoing his decision while he watched. A
  range must be derived from the data it is protecting: back to the oldest
  trade he actually holds, and no further. An empty journal is the one
  exception, because there is nothing of his to protect and that is a
  recovery.
- **What a poll COSTS has to be measured, not assumed.** The queue of
  waiting trades was asked for every thirty seconds and the answer carried
  every trade with its chart bars. Measured on the real route rather than
  reasoned about: 100 waiting trades is **3,022KB an answer**, 43KB without
  the bars, 11KB for a page of 25. During a re-import nearly every trade is
  already on file, so every one of those bars was downloaded and thrown
  away. His hosting was suspended for going over its free 5GB the same day.
  Ask for what will be KEPT, cap the size of a single answer rather than
  only the number of rounds, and keep both new requests optional on the
  wire so a half-updated pair of sides still works.
- **A stub written for a URL is dead the moment the URL gains a query.**
  Adding `?slim=1&limit=25` made every `'**/api/trades/pending'` route in
  the tests stop matching, so those requests fell through to the broad
  catch-all, which answers `{"ok":true}` — no trades, no error, five checks
  reading as real failures in three different files. Match the path with a
  trailing `*` so a query cannot orphan it.
- **Describing a thing as the wrong KIND of thing is worse than describing
  it vaguely.** Two of his three plays were written into the classifier as
  candle shapes. They are not shapes — one is a location, one is a
  direction — and the prompt asks for the play immediately after listing
  nine candle patterns, so the wrong KIND of definition actively pushed the
  model to pattern-match an answer that cannot be pattern-matched. He spotted
  it the moment the definitions were read back to him in plain words, which
  is the whole argument for reading them back: *"Broadening formation is
  more so about location rather than the actual strat combo."* Before
  writing a definition for a model to use, ask what kind of question it
  answers.
- **Reading the definitions back to him found in one round what no test
  could.** Every check on the classifier passed the entire time those
  definitions were wrong, because a test can only confirm the words reach
  the model — never that the words are true. The source of truth for what
  his strategies ARE is him, and the only way to check is to state it
  plainly and let him correct it. Its own test is now written the same way
  round: it stands in for the network and asserts on the prompt the model
  actually receives, not on the source text, because a description that
  never reaches the far end would pass either way.
- **A CATEGORY WITH NO ROWS IS NOT ABSENT, AND MUST NOT LOOK IT.** He
  photographed his Home tab on 2026-09-13: *"I dont see Broadening Formation
  in the FTFC & Play Performance box."* He was right. That card was built
  only from the trades in his journal, so a play he had not yet taken got no
  row at all and simply vanished — two of his three plays showing and the
  third missing, which reads as "the app is not tracking it" rather than
  "you have not taken one". Those are different facts and must never share
  one answer, exactly like "could not reach it" versus "it answered with
  nothing". Every play is listed now, an untaken one saying "no trades yet"
  with a dash rather than $0.00 — a figure of zero reads as a break-even
  RESULT, which is a third untrue thing. And the three names are read from
  his own picker rather than typed into the card, so there is no fourth copy
  to drift out of sync.
  **The Setup Performance card had the identical fault** — seven of his nine
  combos were missing from it for the same reason. Raised rather than
  decided, because nine rows of mostly nothing is a judgement about his
  screen; he settled it in one line (*"Yes, show all nine combos the same
  way"*) and both cards now behave identically. They are ONE rule and are
  checked together in one file so they cannot drift apart.
- **A job that waits must never save the list it read before waiting.**
  He tapped "Put this right", 50 duplicates were set aside and contracts
  matched Schwab at 151 — and two days later the same 50 were back, SAME
  ids (2026-09-30). The trade collector read the whole journal, waited on
  the server once per waiting trade, then wrote that old list back, every
  thirty seconds, even when it had changed nothing. Anything done in the
  wait was erased: the repair, a deleted trade, a note he typed. Four jobs
  had the shape (trades, pictures, recordings, the one-off picture move).
  Proven in a real browser before any change, and the check was shown to
  fail on the old code. Two worse things turned up in the same place: the
  collector told the server "taken" BEFORE the one save at the end, so
  closing the app mid-run lost the trade at both ends; and a journal that
  could not be read came back from `loadTrades()` as `[]`, so the save at
  the end would have replaced his whole journal with one new trade. Now:
  record each trade as it was before touching it, and hand only the
  changed fields to `commitTradeChanges`, which writes them onto the
  journal as it is at that moment and refuses to write onto one it cannot
  read. The server is told "taken" only after that save succeeds. When
  sweeping for this, look for `loadTrades()` followed by an `await` and
  then `saveTrades` of the same list.
- **A test of a race must prove the race happened.** The first version of
  that check "passed" two cases because the job finished before the change
  was made — nothing was waiting at all. Every case now records that the
  job was still running at the moment of the change, and fails if not.
- **The `/media` and `/ai` routes require the app key.** The frontend has an
  "App Key" field on the Journal tab that must match the backend's
  `APP_SECRET`. A 403 on `/media/pending` means these don't match.

## BEFORE THIS APP GOES PUBLIC — his standing instruction

**His app key is a single ordinary word, and it appeared in a screenshot.**
It is the word that lets anything talk to his journal's service. **It is
never written into any file in this project** — this repository is PUBLIC.
It was written here on 2026-09-28 and published for a day before it was
noticed; it remains in the history, so it must be treated as already known
to anyone who looks.

His decision, 2026-09-28: *"I am not changing my app key, remind me to do
that before we go public."* That is settled — do not nag him about it
again, and do not treat it as an open fault.

**But it MUST be raised the moment anything moves toward other people
being able to reach this app**: sharing the address, a second user, a real
domain, anything leaving his own phone and laptop. At that point it
changes in three places — the service's settings, the App Key box on the
Journal tab, and the shortcut on his phone — and all three must match.

## Which numbers are FACTS, and which are the app's own work

**Read `WHERE-EVERY-NUMBER-COMES-FROM.md` before touching any number he
sees.** It lists every figure in the app, whether anyone outside recorded
it, what settles a dispute, and whether that check is actually running.

His instruction, 2026-09-25, after the 5 and 15 minute bars turned out to
have been wrong for months: *"This app needs to be built off of facts. All
the numbers that are built into the app... are FACTS and should be pulled
from somewhere else to be validated. How do we make sure that this is
correct..now and moving forward?"*

**THE RULE: a number the app works out must be checked against the same
number obtained a different way, or labelled as the app's own
reconstruction. There is no third option.**

Why the bars stayed wrong is the whole argument: every check the app had
compared the app against ITSELF. Two pieces of the app can agree perfectly
and both be wrong — and were. The money is the one figure with a real
outside referee (his broker's own export) and it is the one figure that has
not been wrong since.

- **`barAudit.js` is the referee for bars**, and it was the missing one.
  Alpaca serves 5, 15 and 30-minute and 1-hour bars ITSELF; the app builds
  its own from 1-minute bars; those two must match. Proven to catch the old
  arithmetic — fed the bars that actually shipped, it objects to 69 of 69.
- **He listed the underlying stock price as a fact. IT IS NOT ONE.** Schwab
  never records where SPY was at the fill; it is reconstructed from candles.
  His realized reward-to-risk is built on it and inherits its error. Say so
  whenever it comes up — it had been on this project's record for weeks and
  had still never been said to him next to the things that ARE facts.
- **An INCOMPLETE bar is a third answer, not a wrong one.** A recording
  starting at 10:17 builds a "10:15 bar" holding only 10:17 onwards —
  measured at 100.15 against the provider's 100.09. Counting that as a
  disagreement would cry wolf on every trade. Counted separately.
- **Before writing code that produces a number, ask what outside source
  could contradict it.** If the honest answer is "nothing", it is a
  reconstruction and must be labelled as one on screen.

## What belongs on his screen

He is a discretionary trader, not a developer, and on 2026-08-31 he said
plainly: *"The app shouldn't contain writings that explain the technical
aspect of this app. Everything should be simplified."* He was right, and
the Checks page had become a diagnostics console built for my benefit —
three coloured boxes, memory figures, server uptime, and raw error text
from the server printed on his phone.

The rule from here:

- **One line tells him where he stands.** Up to date, catching up, or
  stuck. Nothing else at the top of a page.
- **Never these words on screen:** server, memory, MB, uptime, rebuild,
  attempt, cooldown, API, endpoint, cache, or any raw error text.
- **Never a number he did not ask for.** Memory in use, uptime and
  attempt counts are mine, not his.
- **"Nothing for you to do" is the default ending.** The app is supposed
  to be automatic; if he has to act, that is a failure worth naming, and
  it gets one button.
- **ASK BEFORE PUTTING ANYTHING NEW ON HIS SCREEN.** His words
  (2026-09-06): *"I dont need the has anything changed your numbers
  button. Everytime we update the app, you tend to add more buttons that
  are unnecessary. Let me know before you build out more buttons."* I had
  built a whole card so he could watch for a figure being refused — for a
  thing that should never happen, that he never asked to see, and that he
  would have had to learn the meaning of. The protection was right; the
  card was mine, not his.
  A new card, button, badge, row or toggle is a REQUEST, not a decision:
  say what it would be and why, in one line, and wait. The exception is
  something he asked for in words. Everything else I want him to see goes
  behind the existing "Details" tap, which exists precisely so I can have
  my diagnostics without them being his problem — and if it never fires,
  he never needs to know it is there.
- **Technical detail still has to exist** — I need it to fix things — but
  it lives behind a "Details" tap he only opens when I ask, and it is
  written to be sent to me, not read by him.

Anything that fails this test is a bug, the same as a wrong number.

## Testing expectations

There is no test suite. Before claiming a change works:
- Run a real JavaScript syntax check on `index.html`'s script block
  (extract it and parse it — brace counting is not sufficient).
- For backend logic changes (matching, date/window math), write a throwaway
  Node script that exercises the actual edge cases and print the results.
  Past bugs would have been caught this way.
- State plainly what you could NOT verify — anything about how the app
  looks or behaves on a physical iPhone is unverifiable from here.

## Deployment

Both repos deploy on commit to `main`:
- Frontend → GitHub Pages (takes a minute or two; verify via the Actions
  tab, not the Settings→Pages "last deployed" text, which caches badly)
- Backend → Render (auto-redeploys)

After backend matching/enrichment changes, the owner needs to tap
**"Reset & Re-import Trades"** on the Journal tab to rebuild existing
trades — old trades keep their stale data otherwise.
