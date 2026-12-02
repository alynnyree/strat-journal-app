# Plan review: Step 1 -- the pop-up where he picks his play

## What the owner asked for
After each option PURCHASE, a pop-up on his phone (and laptop) asks him to
pick which of his 3 plays it was (multiple choice: Broadening Formation
Scalp, FTFC Direction Play, 2s Turning Into 3s) and which timeframe he
entered on. His answer is the truth for that trade; the AI no longer guesses
the play on its own. "Not now" asks again the next time he opens the app.
The AI's setup reading (which of 9 Strat combos) may only choose among
candidates actually measured from real bars before the entry second.

## Already built (20 Nov), now brought up to date with main
- Service: purchases.js (a purchase record per opening fill, created before
  the trade is saved and confirmed after; his answers stored with an atomic
  Redis Lua script so two devices answering at once keep exactly one answer;
  web-push 3.6.7 pop-ups per subscribed device; routes behind the app key);
  setupBars.js (pure bar building, New York session-anchored);
  setupReader.js (fetch + referee against the provider's own bars);
  setupSwitch.js (switch-on moment written once; trades before it are not
  re-read); aiClient may only choose a measured candidate.
- App: answer/ page (installable, its service worker shows the pop-up); the
  journal's confirm box ("Saved" only after the journal write lands); a Home
  line "N purchases waiting"; answers joined to trades by the opening fill id.
- NEW today: the service makes its own VAPID key pair once (create-only
  Redis SET NX 'push:vapid', never replaced; Render settings still win), so
  the owner does not have to paste keys into Render.
- Rules kept: nothing here writes the trade queue, money, identity or the
  matcher; his hand-set play is never overwritten (an AI value is).

## Checks (run locally on the merged branches)
- Service: 50 check files, 0 problems (real Redis 7 for the answer script:
  200 simultaneous pairs, never both accepted). New: push-keys-made-once 10
  checks; removing the create-only write fails 2 of them.
- App: full suite running at the time of writing.

## Rollback
Revert the merges (service, then app). Purchase records and answers sit
under their own keys and are inert without the code.

## What to review
Correctness and safety defects that would duplicate, lose or alter his
trades or money, or overwrite something he entered; and anything in the
pop-up/answer flow that would fail on iPhone Safari as a home-screen web
app. The full code changes follow (tests omitted for size).

## Service changes (git diff main..step1, excluding tests and dependencies)
```diff
diff --git a/.github/workflows/guard-check.yml b/.github/workflows/guard-check.yml
index 433e25b..16e4a2c 100644
--- a/.github/workflows/guard-check.yml
+++ b/.github/workflows/guard-check.yml
@@ -16,6 +16,19 @@ on:
 jobs:
   guard-check:
     runs-on: ubuntu-latest
+    # Step 1B: the purchase-answer checks need a REAL Redis server -- an
+    # in-memory stand-in cannot prove that two devices answering at the same
+    # moment never both win.
+    services:
+      redis:
+        image: redis:7.2.5
+        ports:
+          - 6379:6379
+        options: >-
+          --health-cmd "redis-cli ping"
+          --health-interval 5s
+          --health-timeout 3s
+          --health-retries 10
     steps:
       - uses: actions/checkout@v4
       - uses: actions/setup-node@v4
@@ -33,3 +46,6 @@ jobs:
       # as a success.
       - name: Run every check
         run: node tests/run-all.js
+        env:
+          REDIS_TEST_URL: redis://127.0.0.1:6379
+          REQUIRE_REAL_REDIS: '1'
diff --git a/aiClient.js b/aiClient.js
index dd5a154..ea0b3b4 100644
--- a/aiClient.js
+++ b/aiClient.js
@@ -252,7 +252,9 @@ const STRATEGIES = [
   { key: '2-2 Reversal', desc: 'A directional bar (2) in one direction, immediately followed by a directional bar (2) in the OPPOSITE direction (e.g. a "2 down" candle then a "2 up" candle, or vice versa).' },
   { key: '3-2-2 Reversal', desc: 'Played the same as a 2-2 Reversal, but preceded by an outside bar (3). Stop is placed at 50% of the trigger candle.' },
   { key: '1-2-2 Rev Strat', desc: 'Played the same as a 2-2 Reversal, but starting from an inside bar (1) rather than directly from a directional bar — has an extra target because of that. Stop is placed at 50% of the trigger candle.' },
-  { key: '1 Bar Rev Strat', desc: 'One single candle retraces to the 50% (halfway) level of the PREVIOUS candle\'s range, then reverses to take out the OPPOSITE side of that previous candle\'s range. Can occur after either a "2" or a "3" candle. This is the "50% Rule."' },
+  // His rule, in his words (15 Nov 2026): "I take my entry at 50% level of
+  // previous candle and target the high of previous candle."
+  { key: '1 Bar Rev Strat', desc: 'His rule, in his words: "I take my entry at 50% level of previous candle and target the high of previous candle." Bullish: the candle first trades BELOW the previous candle\'s low, then turns and reaches the previous candle\'s 50% level, where he enters; the previous candle\'s high is the TARGET, not something that must already have happened. Bearish is the mirror: first ABOVE the previous high, then down to the 50% level, targeting the previous low.' },
   { key: 'PMG', desc: 'Pivot Machine Gun — a reversal occurring after 5 or more consecutive lower highs, or 5 or more consecutive higher lows.' },
 ];
 
@@ -435,6 +437,147 @@ async function loadTeachingBlock() {
   }
 }
 
+// ---- STEP 1A: the measured reading (authorised 15 Nov 2026) --------------
+const { AUTO_COMBOS, TIMEFRAME_KEYS, RULE_VERSION: SETUP_RULE_VERSION } = require('./setupBars');
+
+// The bars he could have seen: only those that STARTED before the entry
+// minute, the last `max` of them.
+function barsBeforeEntry(trade, max = 30) {
+  const entry = Number(trade && trade.entryTimestamp);
+  if (!Number.isFinite(entry)) return [];
+  const minuteStart = Math.floor(entry / 60000) * 60000;
+  const all = (trade.replayData && Array.isArray(trade.replayData.candles)) ? trade.replayData.candles : [];
+  return all.filter(c => Number.isFinite(c.datetime) && c.datetime < minuteStart).slice(-max);
+}
+
+// What was MEASURED, handed to the model as the only combos it may choose.
+function evidenceBlock(candidates, timeframes) {
+  if (!candidates) {
+    return '\nNo measured bar labels are available for this trade. The only evidence is the one-minute bars that started before his entry, listed below -- the weakest kind. Answer "unclear" unless they plainly show one of the eight.\n';
+  }
+  const lines = [];
+  for (const k of TIMEFRAME_KEYS) {
+    const t = timeframes && timeframes[k];
+    if (!t || !t.bars || !t.bars.length) continue;
+    lines.push(`  ${k} [${t.status}]: ${t.bars.map(b => b.label + (b.borderline ? '(too close to call)' : '')).join(' -> ')} (last = the bar forming at his entry)`);
+  }
+  const cands = candidates.map(c => `  - ${c.timeframe}: ${c.notation} = "${c.combo}" (${c.direction})${c.borderline ? ', too close to call' : ''}${c.orderUnknown ? ', order unknown' : ''}${c.confirmed ? '' : ', unconfirmed'}`);
+  return `
+MEASURED FROM THE PRICES, up to the second he bought and nothing after. Each bar is labelled against the one before it (2U took out the previous high, 2D the previous low, 3 both, 1 neither); the last bar on each line is the one forming at his entry, which is always the last bar of his combo:
+${lines.join('\n') || '  (no timeframe could be measured)'}
+The ONLY combos you may choose are these measured candidates${candidates.length ? '' : ' -- there are none, so the combo answer must be "unclear"'}:
+${cands.join('\n')}
+Pick the one he most likely traded, and name its timeframe in 'timeframe'. Never name a combo that is not in this list.
+`;
+}
+
+function plainError(err) {
+  const status = err && err.response && err.response.status;
+  if (status === 429) return 'the AI is at its daily limit';
+  if (status) return `the AI answered ${status}`;
+  return 'the AI could not be reached' + (err && err.message ? ` (${err.message})` : '');
+}
+
+// THE SETUP READING (Step 1A). Never throws. Returns a reading whose outcome
+// is one of: tagged-by-ai, unsure, unreachable, daily-limit, no-data,
+// outside-candidates, waiting-for-data (confirmed-by-owner is only ever
+// written by the journal when he taps Yes). When he has named the timeframe
+// himself, the AI is not asked: the reading carries the measured candidates
+// and waits for his confirmation (pendingOwner, outcome null).
+// A trade from before the switch-on moment is not read at all.
+async function readSetup(trade, opts = {}) {
+  const now = opts.now ?? Date.now();
+  if (Number.isFinite(opts.switchOnAt) && !(Number(trade && trade.entryTimestamp) >= opts.switchOnAt)) {
+    return { skipped: 'before-switch-on' };
+  }
+  const base = { ruleVersion: SETUP_RULE_VERSION, at: new Date(now).toISOString(), outcome: null,
+                 candidates: [], timeframes: null, aiChoice: null, reasoning: null, dataNotes: [],
+                 sawCandles: barsBeforeEntry(trade).length };
+  const readFacts = opts.readFacts || require('./setupReader').readSetupFacts;
+  let got;
+  try { got = await readFacts(trade, { now }); }
+  catch (e) { got = { ok: false, outcome: 'no-data', reason: 'measuring the bars failed: ' + e.message }; }
+  let facts = null;
+  if (got && got.ok) {
+    facts = got.facts;
+    base.candidates = facts.candidates;
+    base.timeframes = facts.timeframes;
+    base.dataNotes = facts.notes.slice();
+  } else if (got && got.outcome === 'waiting-for-data') {
+    return { ...base, outcome: 'waiting-for-data', dataNotes: [got.reason] };
+  } else {
+    base.dataNotes.push((got && got.reason) || 'the bars could not be measured');
+  }
+
+  const answer = opts.ownerAnswer;
+  if (answer && answer.timeframe && facts) {
+    return { ...base, pendingOwner: true, ownerTimeframe: answer.timeframe };
+  }
+  if (!facts) {
+    if (!barsBeforeEntry(trade).length) return { ...base, outcome: 'no-data' };
+    base.dataNotes.push('weakest evidence: bars from before the entry only, no measured candidates');
+  }
+
+  let parsed;
+  try {
+    parsed = await (opts.run || runClassification)(trade, {
+      candidates: facts ? facts.candidates : null, timeframes: facts ? facts.timeframes : null, examples: opts.examples || [] });
+  } catch (err) {
+    const status = err && err.response && err.response.status;
+    return { ...base, outcome: status === 429 ? 'daily-limit' : 'unreachable',
+             dataNotes: [...base.dataNotes, plainError(err)], error: { status: status ?? null } };
+  }
+
+  const said = parsed.strategy;
+  let outcome, choice = null;
+  if (!said || said === 'unclear' || parsed.confidence !== 'high') {
+    outcome = 'unsure';
+  } else if (facts) {
+    const tf = parsed.timeframe;
+    choice = facts.candidates.find(c => c.combo === said && (!tf || tf === 'unclear' || c.timeframe === tf)) || null;
+    outcome = choice ? 'tagged-by-ai' : 'outside-candidates';
+  } else if (AUTO_COMBOS.includes(said)) {
+    outcome = 'tagged-by-ai';
+    choice = { combo: said, timeframe: null, notation: parsed.notation || null, direction: null, confirmed: false };
+  } else {
+    outcome = 'outside-candidates';
+  }
+  const playOk = parsed.play && parsed.play !== 'unclear' && parsed.playConfidence === 'high' && PLAYS.some(x => x.key === parsed.play);
+  return {
+    ...base, outcome,
+    aiChoice: choice ? { combo: choice.combo, timeframe: choice.timeframe, notation: choice.notation, direction: choice.direction, confirmed: !!choice.confirmed }
+      : (said && said !== 'unclear' ? { combo: said, refused: outcome === 'outside-candidates', confidence: parsed.confidence || null } : null),
+    reasoning: parsed.reasoning || null,
+    play: playOk ? parsed.play : null, playConfidence: playOk ? parsed.playConfidence : null, playReasoning: playOk ? parsed.playReasoning || null : null,
+    broadeningFormation: parsed.broadeningFormation || null, broadeningReasoning: parsed.broadeningReasoning || null,
+    notationDirection: parsed.notationDirection || null,
+    usedScreenshot: !!parsed.usedScreenshot, sawCandles: parsed.sawCandles ?? null, sawCandidates: parsed.sawCandidates ?? null,
+  };
+}
+
+// What is kept on the trade: the reading without anything bulky or private.
+function storedReading(r) {
+  const { prompt, usedScreenshot, ...keep } = r || {};
+  return keep;
+}
+
+// The fields the journal and the rest of the service already read, filled
+// from a reading -- the combo only when the AI chose a MEASURED candidate.
+function legacyFrom(r) {
+  const out = { setupReading: storedReading(r), sawCandles: r.sawCandles ?? null, usedScreenshot: !!r.usedScreenshot,
+                strategy: null, play: r.play || null, playConfidence: r.playConfidence || null, playReasoning: r.playReasoning || null,
+                broadeningFormation: r.broadeningFormation || null, broadeningReasoning: r.broadeningReasoning || null };
+  if (r.outcome === 'tagged-by-ai' && r.aiChoice) {
+    out.strategy = r.aiChoice.combo;
+    out.confidence = 'high';
+    out.reasoning = r.reasoning;
+    out.notation = r.aiChoice.notation || null;
+    out.notationDirection = r.aiChoice.direction ? (r.aiChoice.direction === 'bearish' ? 'Bearish' : 'Bullish') : (r.notationDirection || null);
+    out.stratTimeframe = r.aiChoice.timeframe || null;
+  }
+  return out;
+}
+
 // Classification" tool — builds the same prompt, calls Gemini, and always
 // returns the raw result (never null), so callers decide for themselves
 // whether/how to act on a low-confidence or "unclear" answer. Throws on a
@@ -448,10 +591,23 @@ async function loadTeachingBlock() {
 // screenshot exists (trade.shotEntry, or trade.shotExit as a fallback), or
 // a freeform description (trade.testDescription — only ever set by the
 // test tool, never a real trade), it's included as extra evidence.
-async function runClassification(trade) {
+async function runClassification(trade, { candidates = null, timeframes = null, examples = [] } = {}) {
   const teaching = await loadTeachingBlock();
-  const candles = ((trade.replayData && trade.replayData.candles) || []).slice(-15);
+  // STEP 1: only bars that STARTED before the entry minute. This was the
+  // last fifteen of the replay window, and for 110 of his 111 trades every
+  // one of them was AFTER the entry.
+  const candles = barsBeforeEntry(trade);
   const candleSummary = candles.map(c => `O:${c.open} H:${c.high} L:${c.low} C:${c.close}`).join(' | ');
+  const evidence = evidenceBlock(candidates, timeframes);
+  const allowed = candidates ? [...new Set(candidates.map(c => c.combo))] : AUTO_COMBOS;
+  const schema = JSON.parse(JSON.stringify(CLASSIFY_SCHEMA));
+  schema.properties.strategy.enum = [...allowed, 'unclear'];
+  schema.properties.timeframe = { type: 'STRING', enum: [...TIMEFRAME_KEYS, 'unclear'] };
+  const entryClock = Number.isFinite(Number(trade.entryTimestamp))
+    ? new Date(Number(trade.entryTimestamp)).toLocaleString('en-US', { timeZone: 'America/New_York', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' New York'
+    : 'n/a';
+  const his = (examples || []).filter(e => e && e.play && e.timeframe).slice(0, 10)
+    .map(e => `${e.play} on the ${e.timeframe}${e.formationTimeframe ? ` (formation ${e.formationTimeframe})` : ''}`);
 
   // Entry screenshot preferred — it's the chart at the moment the setup was
   // actually taken, matching what the candle data above already looks at.
@@ -462,10 +618,10 @@ async function runClassification(trade) {
 
   const prompt = `You are classifying a single options trade against a trader's own pre-defined Strat-methodology candle patterns. Each pattern below is defined purely by candle shape (numbered "1"=inside bar, "2"=directional bar, "3"=outside bar, per the trader's own rules). Only classify with high confidence if the evidence clearly matches — if the data is ambiguous or doesn't clearly support any of them, say "unclear" honestly rather than guessing.
 
-Defined patterns:
-${STRATEGIES.map(s => `- "${s.key}": ${s.desc}`).join('\n')}
-
-FTFC alignment and Broadening Formation are still NOT patterns — the nine above remain the only valid answers for the combo. But as of 2026-08-31 the trader has asked that you USE them as supporting evidence when the bars alone leave the combo genuinely ambiguous. The timeframe alignment below was measured from real price data at the minute he entered, so it is evidence, not a guess. Weigh it; never let it override what the bars plainly show.
+Defined patterns (read automatically; PMG is never chosen automatically, by his decision of 15 Nov 2026):
+${STRATEGIES.filter(s => AUTO_COMBOS.includes(s.key)).map(s => `- "${s.key}": ${s.desc}`).join('\n')}
+${evidence}
+FTFC alignment and Broadening Formation are still NOT patterns — the eight above remain the only valid answers for the combo. But as of 2026-08-31 the trader has asked that you USE them as supporting evidence when the bars alone leave the combo genuinely ambiguous. The timeframe alignment below was measured from real price data at the minute he entered, so it is evidence, not a guess. Weigh it; never let it override what the bars plainly show.
 
 ALSO REPORT THE COMBO IN HIS OWN NOTATION. He does not read "2-2 Reversal" or "2-2 Continuation" — he reads the direction of each bar:
   2U = a directional bar that took out the previous bar's HIGH
@@ -479,8 +635,11 @@ Trade data:
 - Direction: ${trade.dir || 'n/a'}
 - FTFC confirmed: ${trade.ftfcConfirmed == null ? 'n/a' : (trade.ftfcConfirmed ? 'Yes' : 'No')} (direction: ${trade.ftfcDirection || 'n/a'}, run: ${(trade.ftfcTimeframesInRun || []).join('→') || 'n/a'})
 - Taken off a Broadening Formation: ${trade.offBroadeningFormation == null ? 'n/a' : (trade.offBroadeningFormation ? 'Yes' : 'No')}
-- Underlying price at entry: ${trade.undEntry ?? 'n/a'}, at exit: ${trade.undExit ?? 'n/a'}
-- Last ~15 one-minute candles into entry: ${candleSummary || 'not available'}
+- Entry (the second he bought): ${entryClock}
+- Underlying price at entry: ${trade.undEntry ?? 'n/a'}
+- His stop on the underlying: ${trade.stop ?? 'n/a'}
+- One-minute bars that started BEFORE his entry minute (nothing after it): ${candleSummary || 'not available'}
+- His own recent answers (play and the timeframe he entered on): ${his.length ? his.join('; ') : 'none yet'}
 
 SECOND QUESTION, answered separately. Which of the trader's three PLAYS was this? The play is HOW he chose the trade; the combo above is WHAT he saw. A trade has both, and they are independent — answer "unclear" for this one if the evidence does not support a choice, even where the combo is obvious.
 
@@ -498,7 +657,7 @@ ${imagePart ? `- An attached screenshot/photo of the trader's own chart at ${scr
   const attachments = [];
   if (imagePart) attachments.push({ ...imagePart, label: 'THE CHART TO CLASSIFY — this trade\'s own screenshot. Your answer is about this one.' });
   attachments.push(...teaching.imageParts);
-  const parsed = await callGeminiJson(prompt, CLASSIFY_SCHEMA, 6000, attachments);
+  const parsed = await callGeminiJson(prompt, schema, 6000, attachments);
   // Everything the model was asked for, not a hand-picked three.
   //
   // This line used to return strategy, confidence and reasoning only. The
@@ -514,7 +673,7 @@ ${imagePart ? `- An attached screenshot/photo of the trader's own chart at ${scr
   // shape this could not open -- and nothing anywhere recorded that, so a
   // blind answer and a properly-read one looked identical on the card and
   // stayed that way for ever. A reading now says what it was given.
-  return { ...parsed, usedScreenshot: !!imagePart, sawCandles: candles.length };
+  return { ...parsed, usedScreenshot: !!imagePart, sawCandles: candles.length, sawCandidates: candidates ? candidates.length : null, prompt };
 }
 
 // Classifies a single newly-matched trade against the trader's own defined
@@ -538,17 +697,17 @@ function applyConfidenceBar(result) {
   return { comboOk, playOk };
 }
 
-async function classifyStrategy(trade) {
-  try {
-    const result = await runClassification(trade);
-    const { comboOk, playOk } = applyConfidenceBar(result);
-    if (comboOk || playOk) return result;
-    console.log(`Strategy classification: not confident enough to auto-tag (confidence=${result.confidence}, strategy=${result.strategy}, usedScreenshot=${result.usedScreenshot}).`);
-    return null;
-  } catch (err) {
-    console.log('Strategy classification failed:', err.response?.data || err.message);
-    return null;
+// STEP 1: every reading comes back with its outcome (setupReading), so
+// "could not reach the AI", "the AI was unsure" and "there were no bars"
+// are never one silent null again. Returns null ONLY for a trade from
+// before the switch-on moment, which is not read at all.
+async function classifyStrategy(trade, opts = {}) {
+  const r = await readSetup(trade, opts);
+  if (r.skipped) return null;
+  if (r.outcome !== 'tagged-by-ai') {
+    console.log(`Setup reading for ${trade && (trade.ticker || trade.id)}: ${r.outcome || 'waiting for his confirmation'}${r.dataNotes && r.dataNotes.length ? ' (' + r.dataNotes.join('; ') + ')' : ''}.`);
   }
+  return legacyFrom(r);
 }
 
 // The full-test rehearsal's version. Unlike classifyStrategy, it must tell
@@ -562,9 +721,14 @@ async function classifyStrategy(trade) {
 // broken. classifyStrategy folds the last two together into null, which
 // made an empty minute look like a broken reader.
 async function classifyForTest(trade) {
-  const result = await runClassification(trade);   // throws only if the AI cannot be reached
-  const { comboOk, playOk } = applyConfidenceBar(result);
-  return { reached: true, tagged: comboOk || playOk, result };
+  const r = await readSetup(trade, {});
+  if (r.outcome === 'unreachable' || r.outcome === 'daily-limit') {
+    const e = new Error(r.outcome === 'daily-limit' ? 'The AI is at its limit for now.' : 'The AI could not be reached.');
+    e.reading = r;
+    throw e;
+  }
+  const result = legacyFrom(r);
+  return { reached: r.outcome !== 'no-data' && r.outcome !== 'waiting-for-data', tagged: !!(result.strategy || result.play), result };
 }
 
 // Sandbox version for the "Test Classification" tool (index.html).
@@ -779,4 +943,4 @@ Write "summary" as a 2-3 sentence overview, and "insights" as a list of specific
   return callGeminiJson(prompt, ANALYSIS_SCHEMA, 8000);
 }
 
-module.exports = { classifyStrategy, classifyForTest, testClassifyStrategy, runPortfolioAnalysis, interpretBacktest, STRATEGIES, PLAYS };
+module.exports = { classifyStrategy, classifyForTest, readSetup, runClassification, barsBeforeEntry, legacyFrom, storedReading, testClassifyStrategy, runPortfolioAnalysis, interpretBacktest, STRATEGIES, PLAYS };
diff --git a/alpacaClient.js b/alpacaClient.js
index 70ef775..ebdbf01 100644
--- a/alpacaClient.js
+++ b/alpacaClient.js
@@ -321,7 +321,9 @@ const ALPACA_TIMEFRAME = {
 // more than anything real, while being roughly 20MB rather than 274MB.
 const MAX_BARS = 150000;
 
-async function fetchBars(symbol, { minutes = 1, startMs, endMs, daily = false }) {
+// `used`, when given, receives the feed that answered: 'iex' if ANY page
+// came from the single-exchange feed (Step 1 marks such a reading).
+async function fetchBars(symbol, { minutes = 1, startMs, endMs, daily = false, used = null }) {
   await ensureKeysLoaded();
   if (!isConfigured()) return null;
   const timeframe = daily ? '1Day' : ALPACA_TIMEFRAME[minutes];
@@ -344,7 +346,9 @@ async function fetchBars(symbol, { minutes = 1, startMs, endMs, daily = false })
         limit: 10000, adjustment: 'raw',
       };
       if (pageToken) params.page_token = pageToken;
-      const data = await alpacaGetFeed(`/stocks/${encodeURIComponent(symbol)}/bars`, params);
+      const pageUsed = {};
+      const data = await alpacaGetFeed(`/stocks/${encodeURIComponent(symbol)}/bars`, params, { used: pageUsed });
+      if (used && pageUsed.feed) used.feed = (used.feed === 'iex' || pageUsed.feed === 'iex') ? 'iex' : pageUsed.feed;
       for (const bar of (data?.bars || [])) {
         out.push({
           datetime: Date.parse(bar.t),
@@ -377,6 +381,36 @@ async function fetchBars(symbol, { minutes = 1, startMs, endMs, daily = false })
   return out;
 }
 
+// Every trade printed between two moments (Step 1: the entry minute, rebuilt
+// only up to the entry second, and a minute whose order matters). Up to 20
+// pages; if more remain the answer would be partial, so it is null rather
+// than a quietly short list. -> { trades: [{t, p}], feed } or null.
+async function tradesBetween(symbol, startMs, endMs) {
+  await ensureKeysLoaded();
+  if (!isConfigured() || !Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
+  const out = [];
+  let pageToken = null, feed = null;
+  try {
+    for (let page = 0; page < 20; page++) {
+      const used = {};
+      const params = { start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString(), limit: 10000 };
+      if (pageToken) params.page_token = pageToken;
+      const data = await alpacaGetFeed(`/stocks/${encodeURIComponent(symbol)}/trades`, params, { onlyFeeds: feedsForMoment(endMs), used });
+      feed = (feed === 'iex' || used.feed === 'iex') ? 'iex' : (used.feed || feed);
+      for (const t of (data?.trades || [])) {
+        const ms = Date.parse(t.t), p = Number(t.p);
+        if (Number.isFinite(ms) && Number.isFinite(p) && ms <= endMs) out.push({ t: ms, p });
+      }
+      pageToken = data?.next_page_token || null;
+      if (!pageToken) return { trades: out.sort((a, b) => a.t - b.t), feed };
+    }
+    return null;
+  } catch (err) {
+    console.log(`Alpaca trades failed for ${symbol}:`, err.response?.status || err.message);
+    return null;
+  }
+}
+
 // The underlying price at a fill, best available source first, along with
 // HOW it was arrived at. The caller stores that alongside the number so a
 // figure is never shown as exact when it is not.
@@ -404,7 +438,7 @@ async function underlyingPriceAt(symbol, timestampMs) {
 
 module.exports = {
   isConfigured, isReady, underlyingPriceAt, lastTradePriceAt, minuteCloseAt, feedsForMoment,
-  tooRecentForFreePlan, FREE_PLAN_DELAY_MS, fetchBars, ALPACA_TIMEFRAME,
+  tooRecentForFreePlan, FREE_PLAN_DELAY_MS, fetchBars, tradesBetween, ALPACA_TIMEFRAME,
   feedState, feedRefused,
   saveKeys, clearKeys, loadSavedKeys, ensureKeysLoaded, keyStatus,
 };
diff --git a/barAudit.js b/barAudit.js
index 198999f..df110a4 100644
--- a/barAudit.js
+++ b/barAudit.js
@@ -29,6 +29,12 @@ function minutesOfDay(ms) {
   let hour = Number(p.hour); if (hour === 24) hour = 0;
   return hour * 60 + Number(p.minute);
 }
+// The New York calendar date of a moment, as YYYY-MM-DD. Built once: an
+// Intl formatter made per candle is the memory fault on this project's record.
+const EASTERN_DATE = new Intl.DateTimeFormat('en-CA', {
+  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
+});
+function easternDateOf(ms) { return EASTERN_DATE.format(new Date(ms)); }
 const SESSION_OPEN_MIN = 9 * 60 + 30;
 const SESSION_CLOSE_MIN = 16 * 60;
 
@@ -36,13 +42,17 @@ const SESSION_CLOSE_MIN = 16 * 60;
 // anchored to the session open and stamped with when they START. This is
 // deliberately the SAME rule ftfcCheck and the replay screen use -- if it
 // drifts from either, that is itself worth finding.
+//
+// Keyed by the DAY as well as the slot (Step 1): with minutes from several
+// days, a half-day's last slot and the next morning's first slot could
+// otherwise carry the same number and be merged into one bar.
 function buildFromMinutes(oneMin, minutes) {
   const out = [];
   let cur = null, curBucket = null;
   for (const c of oneMin) {
     const m = minutesOfDay(c.datetime);
     if (m < SESSION_OPEN_MIN || m >= SESSION_CLOSE_MIN) continue;
-    const bucket = Math.floor((m - SESSION_OPEN_MIN) / minutes);
+    const bucket = easternDateOf(c.datetime) + ':' + Math.floor((m - SESSION_OPEN_MIN) / minutes);
     if (bucket !== curBucket) {
       cur = { datetime: c.datetime - ((m - SESSION_OPEN_MIN) % minutes) * 60000,
               open: c.open, high: c.high, low: c.low, close: c.close };
@@ -146,4 +156,4 @@ async function auditBars(symbol, startMs, endMs, sizes = [5, 15, 30, 60]) {
   };
 }
 
-module.exports = { auditBars, buildFromMinutes, minutesOfDay, SESSION_OPEN_MIN, SESSION_CLOSE_MIN };
+module.exports = { auditBars, buildFromMinutes, minutesOfDay, easternDateOf, SESSION_OPEN_MIN, SESSION_CLOSE_MIN };
diff --git a/classifyQueue.js b/classifyQueue.js
index a9e9f51..3ffdb0e 100644
--- a/classifyQueue.js
+++ b/classifyQueue.js
@@ -95,8 +95,24 @@ async function drain() {
       const trade = parse(row);
       if (!trade || !trade.id) continue;
       try {
-        const result = await classifyStrategy(trade);
-        await recordResult(trade.id, result || { strategy: null, play: null });
+        // Step 1: no switch-on moment, no reading -- put it back and stop.
+        const switchOnAt = await require('./setupSwitch').switchOnAt();
+        if (switchOnAt == null) { await r.lpush(QUEUE_KEY, row); break; }
+        let ownerAnswer = null, examples = [];
+        try {
+          const purchases = require('./purchases');
+          const fill = Array.isArray(trade.fills) ? trade.fills[0] : null;
+          if (fill) ownerAnswer = await purchases.currentAnswer(String(fill));
+          examples = await purchases.recentAnswers(10);
+        } catch (e) { /* answers are help, not a requirement */ }
+        const result = await classifyStrategy(trade, { switchOnAt, ownerAnswer, examples });
+        if (result && result.setupReading && result.setupReading.outcome === 'daily-limit') {
+          await r.lpush(QUEUE_KEY, row);
+          pausedUntil = Date.now() + RATE_PAUSE_MS;
+          console.log('Setup reading paused: the AI is at its limit for now.');
+          break;
+        }
+        await recordResult(trade.id, result || { strategy: null, play: null, skipped: 'before-switch-on' });
         done++;
       } catch (err) {
         const status = err.response?.status;
diff --git a/cron.js b/cron.js
index 4220534..f1a8770 100644
--- a/cron.js
+++ b/cron.js
@@ -246,12 +246,16 @@ function applyClassificationToTrade(trade, result) {
   // answerable for every trade the reading has touched -- not only the
   // ones it managed to name.
   if (result.sawCandles != null) trade.stratSawCandles = result.sawCandles;
+  // Step 1: the reading itself, with its outcome and the measured
+  // candidates, so the journal can show his timeframe's combo to confirm.
+  if (result.setupReading) trade.setupReading = result.setupReading;
   // The combo (WHAT he saw) and the play (HOW he chose it) are two
   // separate answers. Either can be confident while the other is not.
   if (result.strategy) {
     trade.strat = result.strategy;
     trade.stratConfidence = result.confidence;
     trade.stratReasoning = result.reasoning;
+    trade.stratTimeframe = result.stratTimeframe || null;
   }
   if (result.play) {
     trade.play = result.play;
@@ -272,10 +276,23 @@ function applyClassificationToTrade(trade, result) {
   }
 }
 
-async function enrichWithStrategy(trades) {
+// Step 1: read only trades from after the switch-on moment, and with his
+// own pop-up answer when there is one (he named the timeframe: the AI is
+// not asked, the journal asks him to confirm the measured combo). If the
+// switch-on moment cannot be read, nothing is read at all.
+function purchasesModule() { try { return require('./purchases'); } catch (e) { return null; } }
+async function enrichWithStrategy(trades, deps = {}) {
+  const switchOnAt = await (deps.switchOnAt || require('./setupSwitch').switchOnAt)();
+  if (switchOnAt == null) return trades;
+  const purchases = deps.purchases !== undefined ? deps.purchases : purchasesModule();
+  let examples = [];
+  try { if (purchases) examples = await purchases.recentAnswers(10); } catch (e) { examples = []; }
   for (const trade of trades) {
     try {
-      const result = await classifyStrategy(trade);
+      let ownerAnswer = null;
+      const fill = Array.isArray(trade.fills) ? trade.fills[0] : null;
+      try { if (purchases && fill) ownerAnswer = await purchases.currentAnswer(String(fill)); } catch (e) { ownerAnswer = null; }
+      const result = await classifyStrategy(trade, { switchOnAt, ownerAnswer, examples });
       applyClassificationToTrade(trade, result);
     } catch (err) {
       console.log(`Strategy classification failed for ${trade.ticker}:`, err.message);
@@ -546,6 +563,10 @@ async function syncOnce() {
       checkpointKeptAt: store.last_transaction_check || null,
     };
 
+    // Step 1B: the switch-on moment (null = purchase records are not touched).
+    let switchOnAt = null;
+    try { switchOnAt = await require('./setupSwitch').switchOnAt(); } catch (e) { switchOnAt = null; }
+
     const state = await tradeStore.getState();
     // The changeover moment is set once, by the first run of this code, and
     // never moved (Step C).
@@ -566,6 +587,14 @@ async function syncOnce() {
         await enrichWithStopRule(token, trial.newPending);
       }
       for (const t of trial.newPending) enriched.set(tradeKey(t), t);
+      // Step 1B, P0: each new purchase gets its record BEFORE the save that
+      // makes it collectible, so no journal copy can collect (or delete) a
+      // trade whose purchase has no record yet. A failure here never blocks
+      // the import.
+      if (switchOnAt != null) {
+        try { await require('./purchases').beforeSave(trial.newlyOpenedLegs, { switchOnAt }); }
+        catch (err) { console.log('Purchase records (before the save) failed:', err.message); }
+      }
     }
 
     // Then the match is made again ON THE RECORD AS IT IS NOW and only the
@@ -609,6 +638,16 @@ async function syncOnce() {
       return next;
     });
 
+    // Step 1B, P1/P2 then P3: confirm what was saved and send the pop-ups,
+    // then repair anything a failed tick left behind. Read-only on the queue.
+    if (switchOnAt != null) {
+      try {
+        const purchases = require('./purchases');
+        await purchases.afterSave(opened);
+        await purchases.sweep(await tradeStore.getState(), { switchOnAt });
+      } catch (err) { console.log('Purchase records (after the save) failed:', err.message); }
+    }
+
     // Only here, in the live 5-minute/streamer-triggered check — never
     // from runBackfill() below, which can surface a hundred-plus
     // historical trades/legs at once and would spam notifications.
diff --git a/package.json b/package.json
index 73137b5..a402871 100644
--- a/package.json
+++ b/package.json
@@ -8,16 +8,17 @@
     "start": "node server.js"
   },
   "dependencies": {
-    "express": "^4.19.2",
+    "@aws-sdk/client-s3": "^3.1116.0",
+    "@aws-sdk/s3-request-presigner": "^3.1116.0",
+    "@upstash/redis": "^1.34.3",
     "axios": "^1.7.2",
     "cors": "^2.8.5",
     "dotenv": "^16.4.5",
-    "node-cron": "^3.0.3",
-    "@upstash/redis": "^1.34.3",
-    "ws": "^8.18.0",
+    "express": "^4.19.2",
     "multer": "^1.4.5-lts.1",
-    "@aws-sdk/client-s3": "^3.1116.0",
-    "@aws-sdk/s3-request-presigner": "^3.1116.0"
+    "node-cron": "^3.0.3",
+    "web-push": "3.6.7",
+    "ws": "^8.18.0"
   },
   "engines": {
     "node": ">=18"
diff --git a/purchases.js b/purchases.js
new file mode 100644
index 0000000..675aebc
--- /dev/null
+++ b/purchases.js
@@ -0,0 +1,390 @@
+// STEP 1B: HIS POP-UP ANSWERS, KEPT APART FROM THE TRADE QUEUE.
+//
+// Authorised 15 Nov 2026 ("I authorize Step 1 implementation"; plan v4,
+// review closed "B1 yes, B2 yes, B3 yes").
+//
+// When he buys, a PURCHASE RECORD is made for the opening fill, and his
+// phone and laptop get a pop-up asking the play and the timeframe he
+// entered on. His answer is stored under that fill id. The trade queue
+// (kept by tradeStore.js) is never written here: collecting a trade, or deleting a
+// queued one, never touches a purchase record or an answer, and no code that
+// collects or deletes a queued trade ever touches this. The journal joins
+// his answer to the trade later by the trade's opening fill id.
+//
+// The order, inside the five-minute sync (cron.js):
+//   P0 before the save that makes the purchase collectible: the record is
+//      created (SET NX), from the trial match's newly opened legs;
+//   P1 after that save: the record is confirmed, then
+//   P2 one pop-up per device (claimed with SET NX, up to 3 tries; a device
+//      the push service says is gone is removed);
+//   P3 every tick: a purchase still open or queued with no record, or with
+//      an unconfirmed one, is created/confirmed then (read-only on the queue);
+//   P7 an answer asked on the trade card creates its record if none exists.
+//
+// An answer is saved by ONE atomic script, so two devices answering at once
+// can never both win (B24): ACCEPTED, ALREADY (the same answer again: a
+// retry after a lost reply), REUSED (that answer id with other contents),
+// REFUSED (another answer is current; it is handed back), UNKNOWN (no such
+// purchase).
+const express = require('express');
+const { wrap } = require('./asyncRoute');
+const { requireAppKey } = require('./appKey');
+const { validFillId } = require('./matcher');
+const { TIMEFRAME_KEYS } = require('./setupBars');
+
+const PLAY_CHOICES = ['Broadening Formation Scalp', 'FTFC Direction Play', '2s Turning Into 3s', 'None of these'];
+const BF = 'Broadening Formation Scalp';
+const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
+const RECENT = 'purchases:recent';
+const SUBS = 'push:subs';
+const K = f => ({
+  record: `purchase:${f}`, current: `purchase:${f}:current`, history: `purchase:${f}:history`,
+  sigs: `purchase:${f}:sigs`, entries: `purchase:${f}:entries`, skipped: `purchase:${f}:skipped`,
+  push: d => `purchase:${f}:push:${d}`,
+});
+
+// ---- the store and the sender (swappable for the checks) ----------------
+let store = null;
+function redis() {
+  if (store) return store;
+  if (!process.env.UPSTASH_REDIS_REST_URL) return null;
+  const { Redis } = require('@upstash/redis');
+  // Strings in, strings out: the answer script compares exact text.
+  store = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN, automaticDeserialization: false });
+  return store;
+}
+function useStore(r) { store = r; }
+let sender = null;
+function useSender(fn) { sender = fn; }
+// The pop-up's notification keys. Set on Render (VAPID_PUBLIC_KEY /
+// VAPID_PRIVATE_KEY) if he ever chooses to; otherwise the service makes its
+// own pair ONCE and keeps it in its storage (owner, 2 Dec 2026: work the
+// project through without stopping him for anything that is not necessary).
+// Create-only, so two copies of the service starting at once still end up
+// with ONE pair: whichever writes first wins, the other reads it back. A
+// pair is never replaced: a new one would silently cut off every phone that
+// already allowed pop-ups.
+const VAPID_KEY = 'push:vapid';
+// A real https address, not an email: Apple refuses some subjects outright.
+const VAPID_SUBJECT = 'https://alynnyree.github.io/strat-journal-app/';
+let vapidCache = null, vapidWhy = null;
+function vapid() {
+  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
+  if (pub && priv) return { pub, priv, subject: process.env.VAPID_SUBJECT || VAPID_SUBJECT, from: 'settings' };
+  return vapidCache;
+}
+async function loadVapid() {
+  const v = vapid();
+  if (v) return v;
+  const r = redis();
+  if (!r) { vapidWhy = 'the service has no storage set up, so it cannot keep notification keys'; return null; }
+  try {
+    let saved = parse(await r.get(VAPID_KEY));
+    if (!saved || !saved.pub || !saved.priv) {
+      const { publicKey, privateKey } = require('web-push').generateVAPIDKeys();
+      const fresh = { pub: publicKey, priv: privateKey, createdAt: new Date().toISOString() };
+      const created = await r.set(VAPID_KEY, JSON.stringify(fresh), { nx: true });
+      saved = created === 'OK' ? fresh : parse(await r.get(VAPID_KEY));
+    }
+    if (!saved || !saved.pub || !saved.priv) { vapidWhy = 'the saved notification keys could not be read'; return null; }
+    vapidCache = { pub: saved.pub, priv: saved.priv, subject: VAPID_SUBJECT, from: 'storage' };
+    vapidWhy = null;
+    return vapidCache;
+  } catch (e) {
+    vapidWhy = 'the notification keys could not be read or made: ' + String((e && e.message) || e).slice(0, 160);
+    return null;
+  }
+}
+function senderFor(v) {
+  if (!v) return null;
+  const webpush = require('web-push');
+  return (subscription, payload) => webpush.sendNotification(subscription, payload,
+    { TTL: 3600, vapidDetails: { subject: v.subject, publicKey: v.pub, privateKey: v.priv } });
+}
+
+// What happened, for the Details line -- never on his screen.
+const counts = { created: 0, confirmed: 0, noFillId: 0, failed: 0, pushSent: 0, pushFailed: 0, pushGone: 0, pushNotSetUp: 0 };
+const problems = [];
+function note(reason) { problems.unshift({ at: new Date().toISOString(), reason }); problems.length = Math.min(problems.length, 5); }
+function stats() { const v = vapid(); return { ...counts, notificationsSetUp: !!v, notificationKeysFrom: v ? v.from : null, notificationKeysProblem: vapidWhy, recentProblems: problems.slice() }; }
+
+const parse = v => { if (v == null) return null; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } };
+const asObject = h => {
+  if (!h) return {};
+  if (Array.isArray(h)) { const o = {}; for (let i = 0; i + 1 < h.length; i += 2) o[h[i]] = h[i + 1]; return o; }
+  return h;
+};
+
+// ---- records ------------------------------------------------------------
+function recordFromLeg(leg, source) {
+  return { fillId: String(leg.openFillId), occ: leg.occ || null, ticker: leg.ticker || null, dir: leg.dir || null,
+           openTimestamp: Number.isFinite(Number(leg.openTimestamp)) ? Number(leg.openTimestamp) : null,
+           createdAt: new Date().toISOString(), confirmedAt: null, source };
+}
+
+// P0. Never overwrites: SET NX. -> { created, reason }
+async function createPurchase(leg, { source = 'sync', confirmed = false } = {}) {
+  const f = validFillId(leg && leg.openFillId);
+  if (!f) { counts.noFillId++; note('a purchase arrived with no usable fill id, so it gets no record and no pop-up'); return { created: false, reason: 'no fill id' }; }
+  const r = redis();
+  if (!r) return { created: false, reason: 'no store' };
+  const rec = recordFromLeg({ ...leg, openFillId: f }, source);
+  if (confirmed) rec.confirmedAt = rec.createdAt;
+  const ok = await r.set(K(f).record, JSON.stringify(rec), { nx: true });
+  if (ok) { counts.created++; await r.lpush(RECENT, f); await r.ltrim(RECENT, 0, 499); }
+  return { created: !!ok, reason: ok ? null : 'already recorded' };
+}
+async function getPurchase(f) {
+  const r = redis();
+  return r ? parse(await r.get(K(f).record)) : null;
+}
+// P1. Only confirmedAt is ever added to a record after it is made.
+async function confirmPurchase(f) {
+  const r = redis();
+  const rec = await getPurchase(f);
+  if (!r || !rec) return false;
+  if (rec.confirmedAt) return true;
+  rec.confirmedAt = new Date().toISOString();
+  await r.set(K(f).record, JSON.stringify(rec));
+  counts.confirmed++;
+  return true;
+}
+
+// ---- answers ----------------------------------------------------------
+const ANSWER_SCRIPT = `
+if redis.call('EXISTS', KEYS[1]) == 0 then return {'UNKNOWN', ''} end
+local prev = redis.call('HGET', KEYS[4], ARGV[1])
+if prev then local e = redis.call('HGET', KEYS[5], ARGV[1]) or ''
+  if prev == ARGV[4] then return {'ALREADY', e} end return {'REUSED', e} end
+local cur = redis.call('GET', KEYS[2]) or ''
+if cur ~= ARGV[2] then local e = '' if cur ~= '' then e = redis.call('HGET', KEYS[5], cur) or '' end return {'REFUSED', e} end
+redis.call('HSET', KEYS[4], ARGV[1], ARGV[4]) redis.call('HSET', KEYS[5], ARGV[1], ARGV[3])
+redis.call('RPUSH', KEYS[3], ARGV[1]) redis.call('SET', KEYS[2], ARGV[1]) return {'ACCEPTED', ARGV[3]}
+`;
+const sigOf = a => [a.play, a.timeframe, a.formationTimeframe || '', a.replaces || ''].join('|');
+
+function validateAnswer(a) {
+  if (!a || typeof a !== 'object') return 'no answer was sent';
+  if (!validFillId(a.fillId)) return 'that purchase reference is not valid';
+  if (!ID_RE.test(String(a.answerId || ''))) return 'that answer reference is not valid';
+  if (!PLAY_CHOICES.includes(a.play)) return 'that play is not one of the four choices';
+  if (!TIMEFRAME_KEYS.includes(a.timeframe)) return 'that timeframe is not one of the fourteen';
+  if (a.play === BF) {
+    if (!TIMEFRAME_KEYS.includes(a.formationTimeframe)) return 'a Broadening Formation Scalp needs the formation\'s timeframe';
+    if (TIMEFRAME_KEYS.indexOf(a.formationTimeframe) <= TIMEFRAME_KEYS.indexOf(a.timeframe)) return 'the formation\'s timeframe must be larger than the one you entered on';
+  } else if (a.formationTimeframe) return 'a formation timeframe goes only with a Broadening Formation Scalp';
+  if (a.replaces != null && !ID_RE.test(String(a.replaces))) return 'the answer it replaces is not valid';
+  if (a.device != null && !ID_RE.test(String(a.device))) return 'that device reference is not valid';
+  return null;
+}
+
+// -> { code, body }
+async function submitAnswer(a) {
+  const why = validateAnswer(a);
+  if (why) return { code: 400, body: { verdict: 'INVALID', reason: why } };
+  const r = redis();
+  if (!r) return { code: 503, body: { verdict: 'NO-STORE', reason: 'the service has no storage set up' } };
+  const f = String(a.fillId);
+  // P7: asked on the trade card, for a purchase with no record yet.
+  if (a.createFrom && !(await getPurchase(f))) {
+    const c = a.createFrom;
+    await createPurchase({ openFillId: f, occ: typeof c.occ === 'string' ? c.occ.slice(0, 40) : null, ticker: typeof c.ticker === 'string' ? c.ticker.slice(0, 10) : null,
+      dir: c.dir === 'Long' || c.dir === 'Short' ? c.dir : null, openTimestamp: c.entryTimestamp }, { source: 'card', confirmed: true });
+  }
+  const entry = { answerId: String(a.answerId), fillId: f, play: a.play, timeframe: a.timeframe,
+    formationTimeframe: a.play === BF ? a.formationTimeframe : null, replaces: a.replaces || null,
+    device: a.device || null, deviceLabel: a.deviceLabel === 'phone' || a.deviceLabel === 'laptop' ? a.deviceLabel : null,
+    at: new Date().toISOString() };
+  const k = K(f);
+  const out = await r.eval(ANSWER_SCRIPT, [k.record, k.current, k.history, k.sigs, k.entries],
+    [entry.answerId, entry.replaces || '', JSON.stringify(entry), sigOf(entry)]);
+  const [verdict, e] = Array.isArray(out) ? out : [null, null];
+  const stored = parse(e) || null;
+  if (verdict === 'ACCEPTED' || verdict === 'ALREADY') return { code: 200, body: { verdict, entry: stored } };
+  if (verdict === 'REUSED') return { code: 409, body: { verdict, entry: stored, reason: 'answer id reused with other contents' } };
+  if (verdict === 'REFUSED') return { code: 409, body: { verdict, entry: stored, reason: 'another answer is current' } };
+  if (verdict === 'UNKNOWN') return { code: 404, body: { verdict, reason: 'no such purchase' } };
+  return { code: 500, body: { verdict: 'UNEXPECTED', reason: 'the store gave an unexpected answer' } };
+}
+
+async function currentAnswer(f) {
+  const r = redis();
+  if (!r || !validFillId(f)) return null;
+  const cur = await r.get(K(f).current);
+  if (!cur) return null;
+  return parse(await r.hget(K(f).entries, cur));
+}
+async function answerHistory(f) {
+  const r = redis();
+  if (!r || !validFillId(f)) return [];
+  const ids = (await r.lrange(K(f).history, 0, -1)) || [];
+  const all = asObject(await r.hgetall(K(f).entries));
+  return ids.map(id => parse(all[id])).filter(Boolean);
+}
+async function recentAnswers(n = 10) {
+  const r = redis();
+  if (!r) return [];
+  const fills = (await r.lrange(RECENT, 0, n * 3)) || [];
+  const out = [];
+  for (const f of fills) {
+    const a = await currentAnswer(f);
+    if (a) out.push(a);
+    if (out.length >= n) break;
+  }
+  return out;
+}
+// Confirmed purchases with no answer and not skipped ("Not now" asks again).
+async function waitingPurchases(limit = 30) {
+  const r = redis();
+  if (!r) return [];
+  const fills = (await r.lrange(RECENT, 0, 199)) || [];
+  const out = [];
+  for (const f of [...new Set(fills)]) {
+    const rec = await getPurchase(f);
+    if (!rec || !rec.confirmedAt) continue;
+    if (await r.get(K(f).current)) continue;
+    if (await r.get(K(f).skipped)) continue;
+    out.push({ fillId: f, occ: rec.occ, ticker: rec.ticker, dir: rec.dir, openTimestamp: rec.openTimestamp, confirmedAt: rec.confirmedAt });
+    if (out.length >= limit) break;
+  }
+  return out;
+}
+async function skipPurchase(f) {
+  const r = redis();
+  if (!r || !validFillId(f) || !(await getPurchase(f))) return false;
+  await r.set(K(f).skipped, new Date().toISOString());
+  return true;
+}
+
+// ---- the pop-up (P2) ------------------------------------------------------
+function labelOf(rec) {
+  const m = String(rec.occ || '').match(/^(\S+)\s*(\d{6})([CP])(\d{8})$/);
+  if (!m) return rec.ticker || 'a position';
+  const strike = Number(m[4]) / 1000;
+  return `${m[1]} ${strike % 1 ? strike.toFixed(1) : strike} ${m[3] === 'C' ? 'Call' : 'Put'}`;
+}
+async function notifyPurchase(f) {
+  const r = redis();
+  const send = sender || senderFor(await loadVapid());
+  if (!send) { counts.pushNotSetUp++; note('pop-ups could not be sent: ' + (vapidWhy || 'no notification keys')); return { sent: 0, reason: 'not set up' }; }
+  const rec = await getPurchase(f);
+  if (!r || !rec || !rec.confirmedAt) return { sent: 0, reason: 'no confirmed record' };
+  const subs = asObject(await r.hgetall(SUBS));
+  const payload = JSON.stringify({ title: `You bought ${labelOf(rec)}`, body: 'Which play, and which timeframe did you enter on?',
+    url: `./?fill=${encodeURIComponent(f)}`, fill: f });
+  let sent = 0;
+  for (const [device, raw] of Object.entries(subs)) {
+    const saved = parse(raw);
+    const subscription = saved && (saved.subscription || saved);
+    if (!subscription || !subscription.endpoint) continue;
+    // One pop-up per purchase per device, however many ticks see it.
+    const claimed = await r.set(K(f).push(device), new Date().toISOString(), { nx: true, ex: 7 * 86400 });
+    if (!claimed) continue;
+    for (let attempt = 1; attempt <= 3; attempt++) {
+      try { await send(subscription, payload); sent++; counts.pushSent++; break; }
+      catch (err) {
+        const status = err && err.statusCode;
+        if (status === 404 || status === 410) { await r.hdel(SUBS, device); counts.pushGone++; note('a device no longer accepts pop-ups and was removed'); break; }
+        if (attempt === 3) { counts.pushFailed++; note(`a pop-up could not be sent after 3 tries (${status || (err && err.message) || 'no reason given'})`); }
+      }
+    }
+  }
+  return { sent };
+}
+
+// ---- inside the sync ------------------------------------------------------
+const after = (leg, switchOnAt) => Number.isFinite(switchOnAt) && Number(leg && leg.openTimestamp) >= switchOnAt;
+async function beforeSave(legs, { switchOnAt } = {}) {
+  let created = 0, failed = 0;
+  for (const leg of legs || []) {
+    if (!after(leg, switchOnAt)) continue;
+    try { if ((await createPurchase(leg)).created) created++; }
+    catch (err) { failed++; counts.failed++; note('a purchase record could not be made: ' + err.message); }
+  }
+  return { created, failed };
+}
+async function afterSave(legs) {
+  for (const leg of legs || []) {
+    const f = validFillId(leg && leg.openFillId);
+    if (!f) continue;
+    try { if (await confirmPurchase(f)) await notifyPurchase(f); }
+    catch (err) { counts.failed++; note('a purchase could not be confirmed or announced: ' + err.message); }
+  }
+}
+// P3: the queue as it is now, read only. A purchase with no record is
+// given one; an unconfirmed record is confirmed; then its pop-up (claimed,
+// so never twice).
+async function sweep(state, { switchOnAt } = {}) {
+  const legs = [...((state && state.openLegs) || []),
+    ...((state && state.pending) || []).map(t => ({ openFillId: Array.isArray(t.fills) ? t.fills[0] : null, occ: t.occ, ticker: t.ticker, dir: t.dir, openTimestamp: t.entryTimestamp }))];
+  let fixed = 0;
+  for (const leg of legs) {
+    if (!after(leg, switchOnAt)) continue;
+    const f = validFillId(leg.openFillId);
+    if (!f) continue;
+    try {
+      const rec = await getPurchase(f);
+      if (rec && rec.confirmedAt) continue;
+      if (!rec) await createPurchase(leg);
+      await confirmPurchase(f);
+      await notifyPurchase(f);
+      fixed++;
+    } catch (err) { counts.failed++; note('the repair sweep could not finish a purchase: ' + err.message); }
+  }
+  return { fixed };
+}
+
+// ---- routes (every one needs the app key) ------------------------------
+const router = express.Router();
+router.use(requireAppKey);
+
+router.get('/waiting', wrap(async (req, res) => {
+  res.json({ waiting: await waitingPurchases(30) });
+}));
+// Current answers by fill id (any journal copy may ask; reading changes nothing).
+router.get('/', wrap(async (req, res) => {
+  const fills = String(req.query.fills || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 100);
+  const out = {};
+  for (const f of fills) {
+    if (!validFillId(f)) continue;
+    const [answer, record] = await Promise.all([currentAnswer(f), getPurchase(f)]);
+    out[f] = { answer, known: !!record };
+  }
+  res.json({ answers: out });
+}));
+router.post('/answer', wrap(async (req, res) => {
+  const out = await submitAnswer(req.body || {});
+  res.status(out.code).json(out.body);
+}));
+router.post('/skip', wrap(async (req, res) => {
+  const ok = await skipPurchase(String((req.body || {}).fillId || ''));
+  res.status(ok ? 200 : 404).json({ ok });
+}));
+router.get('/history', wrap(async (req, res) => {
+  res.json({ history: await answerHistory(String(req.query.fill || '')) });
+}));
+router.get('/push/key', wrap(async (req, res) => {
+  const v = await loadVapid();
+  res.json({ publicKey: v ? v.pub : null, reason: v ? null : (vapidWhy || 'notifications are not set up on the service yet') });
+}));
+router.post('/push/subscribe', wrap(async (req, res) => {
+  const b = req.body || {};
+  if (!ID_RE.test(String(b.device || '')) || !b.subscription || typeof b.subscription.endpoint !== 'string' || !/^https:\/\//.test(b.subscription.endpoint)) {
+    return res.status(400).json({ ok: false, reason: 'that device or its pop-up address is not valid' });
+  }
+  const r = redis();
+  if (!r) return res.status(503).json({ ok: false, reason: 'the service has no storage set up' });
+  await r.hset(SUBS, { [b.device]: JSON.stringify({ subscription: { endpoint: b.subscription.endpoint, keys: b.subscription.keys || {} },
+    deviceLabel: b.deviceLabel === 'phone' || b.deviceLabel === 'laptop' ? b.deviceLabel : null, at: new Date().toISOString() }) });
+  res.json({ ok: true });
+}));
+router.post('/push/unsubscribe', wrap(async (req, res) => {
+  const r = redis();
+  if (r && ID_RE.test(String((req.body || {}).device || ''))) await r.hdel(SUBS, String(req.body.device));
+  res.json({ ok: true });
+}));
+router.get('/stats', wrap(async (req, res) => { res.json(stats()); }));
+
+module.exports = { loadVapid, VAPID_KEY, router, createPurchase, confirmPurchase, getPurchase, submitAnswer, validateAnswer, currentAnswer, answerHistory,
+  recentAnswers, waitingPurchases, skipPurchase, notifyPurchase, beforeSave, afterSave, sweep, stats, useStore, useSender,
+  ANSWER_SCRIPT, PLAY_CHOICES, K };
diff --git a/server.js b/server.js
index 37a3662..69e3ef9 100644
--- a/server.js
+++ b/server.js
@@ -126,6 +126,8 @@ app.use('/debug', streamerTestRouter);
 app.use('/media', mediaRouter);
 app.use('/ai', aiRoutes);
 app.use('/browser', browserEventsRouter);
+// Step 1B: his pop-up answers (play and entry timeframe), apart from the trade queue.
+app.use('/purchases', require('./purchases').router);
 
 // Mounted last, after every route, or it catches nothing. Turns a request
 // that failed into a plain answer instead of a hung phone.
diff --git a/setupBars.js b/setupBars.js
new file mode 100644
index 0000000..57a7d0b
--- /dev/null
+++ b/setupBars.js
@@ -0,0 +1,227 @@
+// STEP 1A: READ HIS COMBOS FROM THE BARS, WITH NOTHING AFTER THE ENTRY SECOND.
+//
+// Authorised 15 Nov 2026 ("I authorize Step 1 implementation"; plan v4).
+//
+// The old reading handed the AI the last fifteen candles of the replay
+// window -- and for 110 of his 111 trades every one of those was AFTER his
+// entry. It was asked what setup he took while being shown what happened
+// next. This module measures instead, and it is PURE: bars in, labels and
+// candidates out. No network, no storage, no clock. setupReader.js does the
+// fetching; this decides nothing it was not handed.
+//
+// His rules (15 Nov 2026):
+//  - B0, the bar forming when he bought, is ALWAYS the last candle of the
+//    combo (Q3). It is built only from prices up to the entry SECOND.
+//  - Longest combo first (Q4).
+//  - Eight combos are read automatically. PMG is never read automatically
+//    ("Forget about PMG"); he can still pick it by hand.
+//  - 1 Bar Rev Strat, in his words: "I take my entry at 50% level of
+//    previous candle and target the high of previous candle." Bullish: B0
+//    first trades below B-1's low, THEN reaches B-1's midpoint by the entry
+//    second. The high is the target, not a condition. Bearish is the mirror.
+//  - Labels in whole cents: 2U took out the previous high, 2D the previous
+//    low, 3 both, 1 neither. Within 2 cents of a high or low is "too close
+//    to call" (borderline) and says so -- his chart (Cboe One) can differ
+//    from the full tape by about that much.
+//
+// Every timeframe carries a status saying how far its bars can be trusted:
+//   input          the 1-minute bars themselves
+//   confirmed      matched the data provider's own bars (the referee)
+//   derived        built only from confirmed bars (1H/2H/4H from 30m;
+//                  Weekly/Monthly from Daily)
+//   unconfirmed    the referee could not check it, or disagreed
+//   reconstruction 3 Month / 6 Month / Yearly: the app's own grouping
+// A candidate is "confirmed" only on an input/confirmed/derived timeframe,
+// from full-tape prices, with the entry minute rebuilt.
+const { buildFromMinutes, minutesOfDay, easternDateOf, SESSION_OPEN_MIN, SESSION_CLOSE_MIN } = require('./barAudit');
+
+const RULE_VERSION = 1;
+const BORDERLINE_CENTS = 2;
+
+const TIMEFRAMES = [
+  { key: '1m', minutes: 1 }, { key: '3m', minutes: 3 }, { key: '5m', minutes: 5 },
+  { key: '15m', minutes: 15 }, { key: '30m', minutes: 30 }, { key: '1H', minutes: 60 },
+  { key: '2H', minutes: 120 }, { key: '4H', minutes: 240 },
+  { key: 'Daily', period: 'day' }, { key: 'Weekly', period: 'week' }, { key: 'Monthly', period: 'month' },
+  { key: '3 Month', period: 'quarter' }, { key: '6 Month', period: 'half' }, { key: 'Yearly', period: 'year' },
+];
+const TIMEFRAME_KEYS = TIMEFRAMES.map(t => t.key);
+
+// Written bullish, oldest bar first, ending at B0. Bearish swaps U and D.
+const COMBOS = [
+  { id: 'C1', name: '2-1-2 Continuation', bull: ['2U', '1', '2U'] },
+  { id: 'C2', name: '2-1-2 Reversal', bull: ['2D', '1', '2U'] },
+  { id: 'C3', name: '3-1-2 Reversal', bull: ['3', '1', '2U'] },
+  { id: 'C4', name: '2-2 Continuation', bull: ['2U', '2U'] },
+  { id: 'C5', name: '2-2 Reversal', bull: ['2D', '2U'] },
+  { id: 'C6', name: '3-2-2 Reversal', bull: ['3', '2D', '2U'] },
+  { id: 'C7', name: '1-2-2 Rev Strat', bull: ['1', '2D', '2U'] },
+];
+const C8 = { id: 'C8', name: '1 Bar Rev Strat' };
+const AUTO_COMBOS = [...COMBOS.map(c => c.name), C8.name];
+const flip = l => (l === '2U' ? '2D' : l === '2D' ? '2U' : l);
+
+const cents = x => Math.round(Number(x) * 100);
+
+// One bar against the one before it.
+function labelBar(prev, cur) {
+  const hp = cents(prev.high), lp = cents(prev.low), h = cents(cur.high), l = cents(cur.low);
+  const up = h > hp, down = l < lp;
+  return {
+    label: up && down ? '3' : up ? '2U' : down ? '2D' : '1',
+    borderline: Math.abs(h - hp) <= BORDERLINE_CENTS || Math.abs(l - lp) <= BORDERLINE_CENTS,
+  };
+}
+
+// The entry minute, rebuilt ONLY from trades at or before the entry second.
+// null when there is nothing to build it from.
+function entryMinuteBar(entryMs, entryTrades) {
+  const minuteStart = Math.floor(entryMs / 60000) * 60000;
+  const ts = (entryTrades || []).filter(t => Number.isFinite(t.t) && t.t >= minuteStart && t.t <= entryMs && Number.isFinite(t.p))
+    .sort((a, b) => a.t - b.t);
+  if (!ts.length) return null;
+  return { datetime: minuteStart, open: ts[0].p, high: Math.max(...ts.map(t => t.p)), low: Math.min(...ts.map(t => t.p)), close: ts[ts.length - 1].p, rebuilt: true };
+}
+
+// Which calendar period a New York date (YYYY-MM-DD) belongs to.
+function periodKey(date, period) {
+  const [y, m, d] = date.split('-').map(Number);
+  if (period === 'day') return date;
+  if (period === 'week') {
+    const t = Date.UTC(y, m - 1, d), dow = new Date(t).getUTCDay();
+    return 'W' + new Date(t - ((dow + 6) % 7) * 86400000).toISOString().slice(0, 10);   // the Monday
+  }
+  if (period === 'month') return `${y}-${String(m).padStart(2, '0')}`;
+  if (period === 'quarter') return `${y}-Q${Math.ceil(m / 3)}`;
+  if (period === 'half') return `${y}-H${m <= 6 ? 1 : 2}`;
+  return String(y);
+}
+
+function groupDaily(days, period) {
+  const out = [];
+  let cur = null, key = null;
+  for (const d of days) {
+    const k = periodKey(d.date, period);
+    if (k !== key) { cur = { datetime: d.datetime, date: d.date, open: d.open, high: d.high, low: d.low, close: d.close }; out.push(cur); key = k; continue; }
+    cur.high = Math.max(cur.high, d.high); cur.low = Math.min(cur.low, d.low); cur.close = d.close;
+  }
+  return out;
+}
+
+// The 1 Bar Rev Strat path: did B0 break the far side FIRST, and only then
+// reach B-1's midpoint, by the entry second? Read minute by minute; when the
+// break and the midpoint fall in the SAME minute, that minute's trades
+// settle the order, and without them the order is unknown (never guessed).
+function readC8(prev, path, bullish, minuteTrades) {
+  const mid = (cents(prev.high) + cents(prev.low)) / 2;
+  const breaks = c => (bullish ? cents(c.low) < cents(prev.low) : cents(c.high) > cents(prev.high));
+  const reaches = c => (bullish ? cents(c.high) >= mid : cents(c.low) <= mid);
+  const i = path.findIndex(breaks);
+  if (i < 0) return null;
+  const nearMid = path.slice(i).some(c => Math.abs((bullish ? cents(c.high) : cents(c.low)) - mid) <= BORDERLINE_CENTS);
+  const nearBreak = Math.abs((bullish ? cents(path[i].low) - cents(prev.low) : cents(path[i].high) - cents(prev.high))) <= BORDERLINE_CENTS;
+  // A later minute reaching the midpoint: the order is plain.
+  if (path.slice(i + 1).some(reaches)) return { orderUnknown: false, borderline: nearMid || nearBreak, needs: null };
+  if (!reaches(path[i])) return null;
+  // Break and midpoint inside one minute: ask that minute's trades.
+  const trades = minuteTrades && minuteTrades[path[i].datetime];
+  if (!trades) return { orderUnknown: true, borderline: nearMid || nearBreak, needs: path[i].datetime };
+  let broke = false;
+  for (const t of [...trades].sort((a, b) => a.t - b.t)) {
+    const p = cents(t.p);
+    if (!broke && (bullish ? p < cents(prev.low) : p > cents(prev.high))) broke = true;
+    else if (broke && (bullish ? p >= mid : p <= mid)) return { orderUnknown: false, borderline: nearMid || nearBreak, needs: null };
+  }
+  return null;   // the trades show the midpoint came first, or never after the break
+}
+
+// input = { entryMs, direction: 'bullish'|'bearish',
+//           minutesBefore: 1m bars that START before the entry minute,
+//           entryTrades: trades in the entry minute (null = could not fetch),
+//           completedDaily: daily bars of whole sessions before the entry day,
+//           minuteTrades: { [minuteStartMs]: [{t,p}] } (optional, for C8 order),
+//           status: { [timeframe]: 'input'|'confirmed'|'derived'|'unconfirmed'|'reconstruction' },
+//           fullTape: true when every price came from the full market tape }
+function readSetups(input) {
+  const entryMs = Number(input.entryMs);
+  const bullish = input.direction === 'bullish';
+  const status = input.status || {};
+  const notes = [];
+  const minuteStart = Math.floor(entryMs / 60000) * 60000;
+  const before = (input.minutesBefore || []).filter(c => c.datetime < minuteStart).sort((a, b) => a.datetime - b.datetime);
+  const em = input.entryTrades === null ? null : entryMinuteBar(entryMs, input.entryTrades);
+  if (!em) notes.push('entry minute missing');
+  if (input.fullTape === false) notes.push('single-exchange prices');
+  const minutes = em ? [...before, em] : before;
+  const entryDate = easternDateOf(entryMs);
+  const entryMin = minutesOfDay(entryMs);
+  const inSession = entryMin >= SESSION_OPEN_MIN && entryMin < SESSION_CLOSE_MIN;
+
+  const out = { ruleVersion: RULE_VERSION, timeframes: {}, candidates: [], notes, needsMinutes: [] };
+  const needs = new Set();
+
+  for (const tf of TIMEFRAMES) {
+    const st = status[tf.key] || (tf.key === '1m' ? 'input' : 'unconfirmed');
+    const entry = { status: st, bars: [], candidates: [], why: null };
+    out.timeframes[tf.key] = entry;
+    let bars, b0Start;
+    if (tf.minutes) {
+      if (!inSession) { entry.why = 'the entry was outside the regular session'; continue; }
+      bars = buildFromMinutes(minutes, tf.minutes);
+      const last = bars[bars.length - 1];
+      if (!last || easternDateOf(last.datetime) !== entryDate || last.datetime > minuteStart || last.datetime + tf.minutes * 60000 <= minuteStart) {
+        entry.why = 'no bar was forming at the entry'; continue;
+      }
+      b0Start = last.datetime;
+    } else {
+      const today = minutes.filter(c => easternDateOf(c.datetime) === entryDate && minutesOfDay(c.datetime) >= SESSION_OPEN_MIN && minutesOfDay(c.datetime) < SESSION_CLOSE_MIN);
+      if (!today.length) { entry.why = 'no prices from the entry day'; continue; }
+      const days = (input.completedDaily || []).map(d => ({ ...d, date: easternDateOf(d.datetime + 12 * 3600000) }))
+        .filter(d => d.date < entryDate).sort((a, b) => a.datetime - b.datetime);
+      days.push({ datetime: today[0].datetime, date: entryDate, open: today[0].open,
+        high: Math.max(...today.map(c => c.high)), low: Math.min(...today.map(c => c.low)), close: today[today.length - 1].close });
+      bars = groupDaily(days, tf.period);
+      const k = periodKey(entryDate, tf.period);
+      const firstOfB0 = days.find(d => periodKey(d.date, tf.period) === k);
+      b0Start = firstOfB0.datetime;
+    }
+    if (bars.length < 2) { entry.why = 'not enough bars before the entry'; continue; }
+    // Labels for the last four (B0 last).
+    const labelled = [];
+    for (let i = Math.max(1, bars.length - 4); i < bars.length; i++) labelled.push({ ...bars[i], ...labelBar(bars[i - 1], bars[i]) });
+    entry.bars = labelled;
+    const seq = labelled.map(b => b.label);
+    const confirmed = ['input', 'confirmed', 'derived'].includes(st) && input.fullTape !== false && !notes.includes('entry minute missing');
+
+    for (const c of COMBOS) {
+      const want = bullish ? c.bull : c.bull.map(flip);
+      if (seq.length < want.length) continue;
+      const tail = labelled.slice(-want.length);
+      if (!tail.every((b, j) => b.label === want[j])) continue;
+      entry.candidates.push({ timeframe: tf.key, direction: bullish ? 'bullish' : 'bearish', combo: c.name,
+        notation: want.join('-'), length: want.length, borderline: tail.some(b => b.borderline), orderUnknown: false, confirmed });
+    }
+    // C8 needs B0's own path: every minute of it must be on hand.
+    const prev = bars[bars.length - 2];
+    const path = minutes.filter(c => c.datetime >= b0Start && minutesOfDay(c.datetime) >= SESSION_OPEN_MIN && minutesOfDay(c.datetime) < SESSION_CLOSE_MIN);
+    const covered = before.length && before[0].datetime <= b0Start;
+    if (covered && path.length) {
+      const r = readC8(prev, path, bullish, input.minuteTrades);
+      if (r) {
+        if (r.needs != null) needs.add(r.needs);
+        const b0 = labelled[labelled.length - 1];
+        entry.candidates.push({ timeframe: tf.key, direction: bullish ? 'bullish' : 'bearish', combo: C8.name,
+          notation: `${labelled.length > 1 ? labelled[labelled.length - 2].label : '?'}-${b0.label}`,
+          length: 2, borderline: r.borderline, orderUnknown: r.orderUnknown, confirmed: confirmed && !r.orderUnknown });
+      }
+    } else if (!covered) {
+      entry.why = entry.why || '1 Bar Rev Strat not read: the bar\'s whole path is not in the minutes on hand';
+    }
+    entry.candidates.sort((a, b) => b.length - a.length);   // longest first (Q4)
+    out.candidates.push(...entry.candidates);
+  }
+  out.needsMinutes = [...needs].sort((a, b) => a - b);
+  return out;
+}
+
+module.exports = { readSetups, labelBar, entryMinuteBar, periodKey, readC8, TIMEFRAMES, TIMEFRAME_KEYS, COMBOS, AUTO_COMBOS, C8, RULE_VERSION, BORDERLINE_CENTS };
diff --git a/setupReader.js b/setupReader.js
new file mode 100644
index 0000000..16d8c7c
--- /dev/null
+++ b/setupReader.js
@@ -0,0 +1,120 @@
+// STEP 1A: fetch what setupBars.js measures, and referee it.
+//
+// Everything here is ONE question: what were the bars into his entry, up to
+// the second he bought? It fetches from the market-data provider, checks the
+// app's own grouped bars against the provider's own bars (the referee, so
+// the app never marks its own homework), and hands it all to the pure
+// readSetups(). It never writes anything.
+//
+//   readSetupFacts(trade, { alpaca, now })
+//     -> { ok: true, facts, checks, fullTape }
+//     -> { ok: false, outcome, reason }   (outcome: waiting-for-data | no-data)
+//
+// The full market tape is only served 15 minutes after the fact, so a trade
+// younger than that is "waiting-for-data" -- not a failure, and not a try.
+const { readSetups } = require('./setupBars');
+const { buildFromMinutes, minutesOfDay, easternDateOf, SESSION_OPEN_MIN, SESSION_CLOSE_MIN } = require('./barAudit');
+
+const HOLD_BACK_MS = 15 * 60 * 1000;
+const DAY = 86400000;
+
+// The app's bars against the provider's own: open, high, low and close
+// within half a cent. The first and last of ours can be built from part of
+// their period, so they are not marked either way.
+function referee(ours, theirs) {
+  if (!Array.isArray(ours) || !Array.isArray(theirs) || !theirs.length) return { agreed: false, checked: 0, disagreed: 0, why: 'no bars of theirs to compare' };
+  const byTime = new Map(theirs.map(b => [b.datetime, b]));
+  let checked = 0, disagreed = 0;
+  for (const o of ours.slice(1, -1)) {
+    const t = byTime.get(o.datetime);
+    checked++;
+    if (!t || ['open', 'high', 'low', 'close'].some(k => Math.abs(o[k] - t[k]) > 0.005)) disagreed++;
+  }
+  return { agreed: checked > 0 && disagreed === 0, checked, disagreed, why: checked ? null : 'too few bars to compare' };
+}
+
+// Call = bullish, put = bearish: he only ever buys to open.
+function directionOf(trade) {
+  const m = String(trade.occ || '').match(/\d{6}([CP])\d{8}$/);
+  if (m) return m[1] === 'C' ? 'bullish' : 'bearish';
+  if (trade.dir === 'Long') return 'bullish';
+  if (trade.dir === 'Short') return 'bearish';
+  return null;
+}
+
+const inSession = c => { const m = minutesOfDay(c.datetime); return m >= SESSION_OPEN_MIN && m < SESSION_CLOSE_MIN; };
+
+async function readSetupFacts(trade, { alpaca = require('./alpacaClient'), now = Date.now() } = {}) {
+  const entryMs = Number(trade && trade.entryTimestamp);
+  if (!Number.isFinite(entryMs)) return { ok: false, outcome: 'no-data', reason: 'the trade has no entry moment' };
+  if (now - entryMs < HOLD_BACK_MS) return { ok: false, outcome: 'waiting-for-data', reason: 'the full market prices for the entry are not out yet (15 minutes)' };
+  const direction = directionOf(trade);
+  if (!direction) return { ok: false, outcome: 'no-data', reason: 'the trade says neither call nor put' };
+  const symbol = trade.ticker;
+  if (!symbol) return { ok: false, outcome: 'no-data', reason: 'the trade has no ticker' };
+  if (!(await alpaca.isReady())) return { ok: false, outcome: 'no-data', reason: 'no market-data key is saved, so there are no bars to measure' };
+
+  const minuteStart = Math.floor(entryMs / 60000) * 60000;
+  const feeds = [];
+  const used = {};
+  const minutes = await alpaca.fetchBars(symbol, { minutes: 1, startMs: minuteStart - 7 * DAY, endMs: minuteStart - 1, used });
+  if (minutes == null) return { ok: false, outcome: 'no-data', reason: 'the minute bars could not be fetched' };
+  if (!minutes.length) return { ok: false, outcome: 'no-data', reason: 'there were no minute bars before the entry' };
+  feeds.push(used.feed);
+  const before = minutes.filter(c => c.datetime < minuteStart);
+
+  const entry = await alpaca.tradesBetween(symbol, minuteStart, entryMs);
+  if (entry) feeds.push(entry.feed);
+
+  const entryDate = easternDateOf(entryMs);
+  const dUsed = {};
+  const daily = await alpaca.fetchBars(symbol, { daily: true, startMs: entryMs - 4 * 366 * DAY, endMs: minuteStart - 1, used: dUsed });
+  if (daily) feeds.push(dUsed.feed);
+  const completedDaily = (daily || []).filter(d => easternDateOf(d.datetime + 12 * 3600000) < entryDate);
+
+  // The referee: 3, 5, 15 and 30 minutes against the provider's own bars,
+  // over the two days before the entry.
+  const status = { '1m': 'input' };
+  const checks = {};
+  const recent = before.filter(c => c.datetime >= minuteStart - 2 * DAY && inSession(c));
+  for (const size of [3, 5, 15, 30]) {
+    const rUsed = {};
+    const theirs = await alpaca.fetchBars(symbol, { minutes: size, startMs: minuteStart - 2 * DAY, endMs: minuteStart - 1, used: rUsed });
+    const r = theirs ? referee(buildFromMinutes(recent, size), theirs.filter(inSession)) : { agreed: false, checked: 0, disagreed: 0, why: 'their bars could not be fetched' };
+    checks[size + 'm'] = r;
+    status[size + 'm'] = r.agreed ? 'confirmed' : 'unconfirmed';
+  }
+  for (const k of ['1H', '2H', '4H']) status[k] = status['30m'] === 'confirmed' ? 'derived' : 'unconfirmed';
+  // Daily: the last whole session built from minutes against their daily bar.
+  const lastDay = completedDaily[completedDaily.length - 1];
+  if (lastDay) {
+    const date = easternDateOf(lastDay.datetime + 12 * 3600000);
+    const session = before.filter(c => easternDateOf(c.datetime) === date && inSession(c));
+    const ours = session.length ? [{ datetime: lastDay.datetime, open: session[0].open, high: Math.max(...session.map(c => c.high)), low: Math.min(...session.map(c => c.low)), close: session[session.length - 1].close }] : [];
+    const agreed = ours.length && ['open', 'high', 'low', 'close'].every(k => Math.abs(ours[0][k] - lastDay[k]) <= 0.005);
+    checks.Daily = { agreed: !!agreed, checked: ours.length, disagreed: ours.length && !agreed ? 1 : 0, why: ours.length ? null : 'no minutes for the last whole session' };
+    status.Daily = agreed ? 'confirmed' : 'unconfirmed';
+  } else {
+    checks.Daily = { agreed: false, checked: 0, disagreed: 0, why: 'no daily bars' };
+    status.Daily = 'unconfirmed';
+  }
+  for (const k of ['Weekly', 'Monthly']) status[k] = status.Daily === 'confirmed' ? 'derived' : 'unconfirmed';
+  for (const k of ['3 Month', '6 Month', 'Yearly']) status[k] = 'reconstruction';
+
+  const fullTape = feeds.length > 0 && feeds.every(f => f === 'sip');
+  const input = { entryMs, direction, minutesBefore: before, entryTrades: entry ? entry.trades : null, completedDaily, status, fullTape };
+  let facts = readSetups(input);
+  // A 1 Bar Rev Strat whose break and midpoint fell in one minute: that
+  // minute's own trades settle the order (at most five minutes asked).
+  if (facts.needsMinutes.length) {
+    const minuteTrades = {};
+    for (const m of facts.needsMinutes.slice(0, 5)) {
+      const t = await alpaca.tradesBetween(symbol, m, Math.min(m + 59999, entryMs));
+      if (t) minuteTrades[m] = t.trades;
+    }
+    facts = readSetups({ ...input, minuteTrades });
+  }
+  return { ok: true, facts, checks, fullTape };
+}
+
+module.exports = { readSetupFacts, referee, directionOf, HOLD_BACK_MS };
diff --git a/setupSwitch.js b/setupSwitch.js
new file mode 100644
index 0000000..1050adb
--- /dev/null
+++ b/setupSwitch.js
@@ -0,0 +1,32 @@
+// STEP 1: the moment the new setup reading was switched on. Set ONCE, the
+// first time this code runs, and never moved. Only trades whose entry is at
+// or after it are read under the new rule; every older trade is left exactly
+// as it is (re-reading those is its own step, L1-a).
+//
+// If the moment cannot be read, NOTHING is read: an unknown boundary must
+// not be guessed, because guessing low would re-read his old trades.
+const KEY = 'setup:switchOnAt';
+let cached = null;
+
+async function switchOnAt({ redis = null, now = null } = {}) {
+  if (cached != null) return cached;
+  try {
+    let r = redis;
+    if (!r) {
+      if (!process.env.UPSTASH_REDIS_REST_URL) return null;
+      const { Redis } = require('@upstash/redis');
+      r = Redis.fromEnv();
+    }
+    await r.set(KEY, String(now ?? Date.now()), { nx: true });
+    const v = Number(await r.get(KEY));
+    if (!Number.isFinite(v) || v <= 0) return null;
+    cached = v;
+    return v;
+  } catch (err) {
+    console.log('Setup reading: the switch-on moment could not be read, so nothing is read:', err.message);
+    return null;
+  }
+}
+function resetForTests() { cached = null; }
+
+module.exports = { switchOnAt, resetForTests, KEY };
```

## App changes (git diff main..step1, excluding tests)
```diff
diff --git a/answer/answer.js b/answer/answer.js
new file mode 100644
index 0000000..97fd5d7
--- /dev/null
+++ b/answer/answer.js
@@ -0,0 +1,249 @@
+// Strat Setups: his play and timeframe, the moment he buys (Step 1B,
+// authorised 15 Nov 2026). This page talks ONLY to /purchases on his
+// journal's service: it never asks for, collects or removes a trade.
+//
+// One logical answer has ONE answer id, kept as a draft on this device until
+// the service confirms it -- so a reply lost on the way back, or a reload,
+// retries the SAME answer rather than creating a second one (plan v4, B2).
+// A different choice is a different answer and gets a new id. "Saved" is
+// shown only when the service has confirmed this exact answer.
+//
+// The journal itself loads this file too, to save an answer asked on a trade
+// card the same way (configure() hands it the journal's connection).
+(function () {
+  const TIMEFRAMES = ['1m', '3m', '5m', '15m', '30m', '1H', '2H', '4H', 'Daily', 'Weekly', 'Monthly', '3 Month', '6 Month', 'Yearly'];
+  const PLAYS = ['Broadening Formation Scalp', 'FTFC Direction Play', '2s Turning Into 3s', 'None of these'];
+  const BF = 'Broadening Formation Scalp';
+  const LS = { url: 'strat_answer_service', key: 'strat_answer_key', device: 'strat_answer_device', drafts: 'strat_answer_drafts' };
+  const DEFAULT_URL = 'https://strat-journal-backend.onrender.com';
+  const TIMEOUT_MS = 15000;
+
+  const ls = {
+    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
+    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode: still works for this visit */ } },
+  };
+  // The journal uses the same saving code with ITS connection (configure).
+  // On the same site as his journal, the journal's own saved connection is
+  // used when this page has none of its own (opened from the journal's Home
+  // line, nothing has to be typed in again).
+  let over = null;
+  const serviceUrl = () => ((over && over.url && over.url()) || ls.get(LS.url) || ls.get('strat_backend_url') || DEFAULT_URL).replace(/\/+$/, '');
+  const appKey = () => (over && over.key && over.key()) || ls.get(LS.key) || ls.get('strat_app_key') || '';
+  function configure(o) { over = o || null; }
+
+  function newId() {
+    const a = new Uint8Array(14);
+    (self.crypto || window.crypto).getRandomValues(a);
+    return 'a' + Array.from(a, b => (b % 36).toString(36)).join('');
+  }
+  function deviceId() {
+    let d = ls.get(LS.device);
+    if (!d) { d = 'd' + newId().slice(1); ls.set(LS.device, d); }
+    return d;
+  }
+  const deviceLabel = () => (/iPhone|iPad|Android/i.test(navigator.userAgent) ? 'phone' : 'laptop');
+
+  function drafts() { try { return JSON.parse(ls.get(LS.drafts) || '{}') || {}; } catch (e) { return {}; } }
+  function setDraft(fill, d) { const all = drafts(); all[fill] = d; ls.set(LS.drafts, JSON.stringify(all)); }
+  function clearDraft(fill) { const all = drafts(); delete all[fill]; ls.set(LS.drafts, JSON.stringify(all)); }
+  const sigOf = c => [c.play, c.timeframe, c.formationTimeframe || '', c.replaces || ''].join('|');
+
+  // One request. Never throws: a failure comes back as { ok:false, why }.
+  async function call(path, { method = 'GET', body } = {}) {
+    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
+    const timer = ctl ? setTimeout(() => ctl.abort(), TIMEOUT_MS) : null;
+    try {
+      const res = await fetch(serviceUrl() + path, {
+        method, signal: ctl ? ctl.signal : undefined,
+        headers: Object.assign({ Authorization: 'Bearer ' + appKey() }, body ? { 'Content-Type': 'application/json' } : {}),
+        body: body ? JSON.stringify(body) : undefined,
+      });
+      let data = null;
+      try { data = await res.json(); } catch (e) { data = null; }
+      return { ok: res.ok, status: res.status, body: data };
+    } catch (e) {
+      return { ok: false, status: 0, body: null, why: 'could not reach your journal\'s service' };
+    } finally { if (timer) clearTimeout(timer); }
+  }
+
+  // The one way an answer is saved. -> { state: 'saved'|'conflict'|'not-saved', entry, current, why }
+  async function saveAnswer(fill, choices, replaces) {
+    const c = { play: choices.play, timeframe: choices.timeframe, formationTimeframe: choices.play === BF ? (choices.formationTimeframe || null) : null, replaces: replaces || null };
+    const sig = sigOf(c);
+    let d = drafts()[fill];
+    if (!d || d.sig !== sig) { d = { answerId: newId(), sig, c }; }
+    setDraft(fill, d);
+    const r = await call('/purchases/answer', { method: 'POST', body: {
+      fillId: fill, answerId: d.answerId, play: c.play, timeframe: c.timeframe,
+      formationTimeframe: c.formationTimeframe, replaces: c.replaces, device: deviceId(), deviceLabel: deviceLabel(),
+      createFrom: choices.createFrom || undefined,
+    } });
+    const b = r.body || {};
+    if (r.ok && b.entry && b.entry.answerId === d.answerId) { clearDraft(fill); return { state: 'saved', entry: b.entry }; }
+    if (r.status === 409 && b.verdict === 'REFUSED') return { state: 'conflict', current: b.entry || null };
+    if (r.status === 409 && b.verdict === 'REUSED') { clearDraft(fill); return { state: 'not-saved', why: 'that answer changed while it was being saved' }; }
+    if (r.status === 400) return { state: 'not-saved', why: (b.reason || 'the service refused that answer') };
+    if (r.status === 404) return { state: 'not-saved', why: 'your journal\'s service does not know this purchase' };
+    return { state: 'not-saved', why: r.why || 'your journal\'s service did not confirm it' };
+  }
+
+  // ---- pop-ups on this device (Web Push) --------------------------------
+  function urlB64ToBytes(s) {
+    const pad = '='.repeat((4 - s.length % 4) % 4);
+    const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
+    return Uint8Array.from(raw, ch => ch.charCodeAt(0));
+  }
+  async function enablePush() {
+    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
+      return { ok: false, why: 'this browser cannot show pop-ups from a web page (on an iPhone: open this page from its icon on your home screen)' };
+    }
+    const k = await call('/purchases/push/key');
+    if (!k.ok || !k.body || !k.body.publicKey) return { ok: false, why: (k.body && k.body.reason) || k.why || 'your journal\'s service did not hand over its pop-up key' };
+    const perm = await Notification.requestPermission();
+    if (perm !== 'granted') return { ok: false, why: 'pop-ups were not allowed on this device' };
+    const reg = await navigator.serviceWorker.register('sw.js');
+    await navigator.serviceWorker.ready;
+    let sub = await reg.pushManager.getSubscription();
+    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(k.body.publicKey) });
+    const r = await call('/purchases/push/subscribe', { method: 'POST', body: { device: deviceId(), deviceLabel: deviceLabel(), subscription: sub.toJSON() } });
+    return r.ok ? { ok: true } : { ok: false, why: r.why || 'your journal\'s service did not keep it' };
+  }
+
+  function contractLabel(p) {
+    const occ = String(p.occ || '');
+    const m = occ.match(/^(\S+)\s*(\d{6})([CP])(\d{8})$/);
+    if (!m) return (p.ticker || occ || 'Purchase') + (p.dir ? ' · ' + p.dir : '');
+    const strike = Number(m[4]) / 1000;
+    return `${m[1]} ${strike % 1 ? strike.toFixed(1) : strike} ${m[3] === 'C' ? 'Call' : 'Put'}${p.dir ? ' · ' + p.dir : ''}`;
+  }
+  const whenLabel = ms => Number.isFinite(Number(ms))
+    ? 'Bought ' + new Date(Number(ms)).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
+    : '';
+
+  // ---- the screen --------------------------------------------------------
+  const $ = id => document.getElementById(id);
+  let current = null, picked = {}, conflictWith = null;
+
+  function show(view) { ['setupView', 'listView', 'formView'].forEach(v => { $(v).hidden = v !== view; }); }
+  function say(text, kind) { const s = $('status'); s.textContent = text || ''; s.className = 'status ' + (kind || ''); }
+
+  function chips(el, list, selected, onPick) {
+    el.innerHTML = '';
+    for (const v of list) {
+      const b = document.createElement('button');
+      b.type = 'button'; b.className = 'chip' + (v === selected ? ' sel' : ''); b.dataset.v = v; b.textContent = v;
+      b.addEventListener('click', () => onPick(v));
+      el.appendChild(b);
+    }
+  }
+  function drawForm() {
+    chips($('plays'), PLAYS, picked.play, v => { picked.play = v; conflictWith = null; $('replace').hidden = true; drawForm(); });
+    chips($('timeframes'), TIMEFRAMES, picked.timeframe, v => {
+      picked.timeframe = v;
+      if (picked.formationTimeframe && TIMEFRAMES.indexOf(picked.formationTimeframe) <= TIMEFRAMES.indexOf(v)) picked.formationTimeframe = null;
+      conflictWith = null; $('replace').hidden = true; drawForm();
+    });
+    const bf = picked.play === BF;
+    $('formationWrap').hidden = !bf;
+    // The formation is drawn on a LARGER timeframe than the one he entered on.
+    if (bf) chips($('formations'), TIMEFRAMES.slice(Math.max(1, TIMEFRAMES.indexOf(picked.timeframe) + 1)), picked.formationTimeframe, v => { picked.formationTimeframe = v; drawForm(); });
+    $('save').disabled = !(picked.play && picked.timeframe && (!bf || picked.formationTimeframe));
+  }
+  function openForm(p) {
+    current = p; conflictWith = null;
+    const d = drafts()[p.fillId];
+    picked = d && d.c ? { play: d.c.play, timeframe: d.c.timeframe, formationTimeframe: d.c.formationTimeframe } : {};
+    $('tradeLine').textContent = contractLabel(p);
+    $('tradeWhen').textContent = whenLabel(p.openTimestamp);
+    $('replace').hidden = true;
+    say('');
+    show('formView');
+    drawForm();
+  }
+  async function drawList() {
+    show('listView');
+    const list = $('list');
+    list.innerHTML = '<div class="dim">Looking…</div>';
+    const r = await call('/purchases/waiting');
+    if (!r.ok) { list.innerHTML = ''; const d = document.createElement('div'); d.className = 'dim'; d.textContent = 'Could not ask your journal\'s service what is waiting (' + (r.why || 'it answered ' + r.status) + ').'; list.appendChild(d); return []; }
+    const items = (r.body && r.body.waiting) || [];
+    list.innerHTML = '';
+    if (!items.length) { list.innerHTML = '<div class="dim">Nothing waiting. Every purchase has its answer.</div>'; return items; }
+    for (const p of items) {
+      const b = document.createElement('button');
+      b.type = 'button'; b.className = 'row';
+      b.innerHTML = '<b></b><span></span>';
+      b.querySelector('b').textContent = contractLabel(p);
+      b.querySelector('span').textContent = whenLabel(p.openTimestamp);
+      b.addEventListener('click', () => openForm(p));
+      list.appendChild(b);
+    }
+    return items;
+  }
+  async function onSave(replaces) {
+    if (!current) return;
+    $('save').disabled = true; $('replace').hidden = true;
+    say('Saving…', 'warn');
+    const r = await saveAnswer(current.fillId, picked, replaces);
+    drawForm();
+    if (r.state === 'saved') {
+      const e = r.entry;
+      say(`Saved: ${e.play} on the ${e.timeframe}${e.formationTimeframe ? ` (formation ${e.formationTimeframe})` : ''}.`, 'ok');
+    } else if (r.state === 'conflict') {
+      conflictWith = r.current;
+      const c = r.current || {};
+      say(`Already answered on your other device: ${c.play || '?'} on the ${c.timeframe || '?'}${c.formationTimeframe ? ` (formation ${c.formationTimeframe})` : ''}. Nothing was changed. Tap "Replace it" to use this answer instead.`, 'warn');
+      $('replace').hidden = !(c && c.answerId);
+    } else {
+      say(`Not saved -- ${r.why}. Your choices are kept; tap Save again.`, 'bad');
+    }
+  }
+
+  async function start() {
+    if (!appKey()) {
+      $('svc').value = serviceUrl();
+      show('setupView');
+      return;
+    }
+    const fill = new URLSearchParams(location.search).get('fill');
+    const items = await drawList();
+    if (fill) {
+      const p = items.find(x => x.fillId === fill);
+      if (p) openForm(p);
+      else {
+        const a = await call('/purchases/?fills=' + encodeURIComponent(fill));
+        const got = a.ok && a.body && a.body.answers && a.body.answers[fill];
+        if (got && got.answer) say(`That purchase already has an answer: ${got.answer.play} on the ${got.answer.timeframe}.`, 'ok');
+      }
+    }
+    $('pushRow').hidden = typeof Notification !== 'undefined' && Notification.permission === 'granted';
+  }
+
+  function wire() {
+    $('save').addEventListener('click', () => onSave(null));
+    $('replace').addEventListener('click', () => onSave(conflictWith && conflictWith.answerId));
+    $('notNow').addEventListener('click', drawList);
+    $('skip').addEventListener('click', async () => {
+      const r = await call('/purchases/skip', { method: 'POST', body: { fillId: current.fillId } });
+      if (r.ok) drawList(); else say('Not skipped -- could not reach your journal\'s service.', 'bad');
+    });
+    $('saveSetup').addEventListener('click', () => {
+      ls.set(LS.url, $('svc').value.trim() || DEFAULT_URL);
+      ls.set(LS.key, $('key').value.trim());
+      start();
+    });
+    $('enablePush').addEventListener('click', async () => {
+      $('pushMsg').textContent = 'Turning on…';
+      const r = await enablePush().catch(e => ({ ok: false, why: e.message }));
+      $('pushMsg').textContent = r.ok ? 'Pop-ups are on for this device.' : 'Not turned on: ' + r.why;
+      if (r.ok) $('pushRow').hidden = true;
+    });
+  }
+
+  self.StratAnswer = { saveAnswer, sigOf, newId, drafts, deviceId, TIMEFRAMES, PLAYS, start, call, configure, contractLabel };
+  // Only the answer page itself starts the screen; the journal just borrows
+  // the saving code.
+  if (typeof document !== 'undefined') {
+    document.addEventListener('DOMContentLoaded', () => { if (document.getElementById('formView')) { wire(); start(); } });
+  }
+})();
diff --git a/answer/index.html b/answer/index.html
new file mode 100644
index 0000000..7fe3375
--- /dev/null
+++ b/answer/index.html
@@ -0,0 +1,79 @@
+<!doctype html>
+<html lang="en">
+<head>
+<meta charset="utf-8">
+<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
+<title>Strat Setups</title>
+<link rel="manifest" href="manifest.json">
+<meta name="apple-mobile-web-app-capable" content="yes">
+<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
+<meta name="apple-mobile-web-app-title" content="Strat Setups">
+<link rel="apple-touch-icon" href="../icon-180.png">
+<style>
+  :root{ --bg:#080B09; --panel:#0F1411; --panel-2:#151B17; --border:#232C26; --text:#F0EEE6; --text-dim:#8A9189;
+         --bull:#00C776; --bear:#C4453F; --amber:#F7C948; --sans:-apple-system,"Inter","Helvetica Neue",Arial,sans-serif; }
+  *{box-sizing:border-box}
+  html,body{margin:0;background:var(--bg);color:var(--text);font-family:var(--sans);-webkit-font-smoothing:antialiased}
+  main{max-width:640px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 16px 32px}
+  .head{display:flex;gap:10px;align-items:center;margin-bottom:14px}
+  .icon{width:38px;height:38px;border-radius:9px;background:linear-gradient(150deg,#00C776,#F7C948);display:flex;align-items:center;justify-content:center;font-weight:900;color:#04130C}
+  h1{font-size:17px;margin:0} .sub{font-size:12px;color:var(--text-dim)}
+  .card{border:1px solid var(--border);border-radius:10px;padding:11px 12px;background:var(--panel-2)}
+  .q{font-size:12px;font-weight:800;margin:16px 0 8px;text-transform:uppercase;letter-spacing:1.4px;color:var(--text-dim)}
+  .chips{display:flex;flex-wrap:wrap;gap:7px}
+  .chip{border:1px solid var(--border);border-radius:18px;padding:8px 12px;font-size:14px;font-weight:600;color:var(--text);background:var(--bg);font-family:inherit}
+  .chip.sel{border-color:var(--amber);background:#2B2412;color:#F2CE63}
+  .note{margin-top:16px;font-size:12px;color:var(--text-dim);line-height:1.5}
+  .save{width:100%;margin-top:18px;background:var(--bull);color:#04130C;border:none;border-radius:4px;padding:14px;font-weight:800;font-size:13px;text-transform:uppercase;letter-spacing:2px;font-family:inherit}
+  .save:disabled{opacity:.4}
+  .alt{width:100%;margin-top:10px;background:transparent;color:var(--text);border:1px solid var(--amber);border-radius:4px;padding:12px;font-weight:700;font-family:inherit}
+  .foot{display:flex;justify-content:space-between;margin-top:12px}
+  .link{background:none;border:none;color:var(--text-dim);text-decoration:underline;font-size:13px;padding:4px 0;font-family:inherit}
+  .status{margin-top:12px;font-size:13.5px;line-height:1.5;min-height:1em}
+  .status.ok{color:#7FE0B2} .status.warn{color:#F2CE63} .status.bad{color:#FF9A93}
+  .row{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:8px;background:var(--panel-2);color:var(--text);font-size:14px;font-family:inherit}
+  .row span{color:var(--text-dim);font-size:12.5px}
+  .dim{color:var(--text-dim);font-size:13.5px;line-height:1.5}
+  label{display:block;font-size:12px;color:var(--text-dim);margin:12px 0 4px}
+  input{width:100%;padding:11px;border-radius:6px;border:1px solid var(--border);background:var(--panel);color:var(--text);font-size:15px}
+  #pushRow{margin-top:22px;border-top:1px solid var(--border);padding-top:14px}
+</style>
+</head>
+<body>
+<main>
+  <div class="head"><div class="icon">S</div><div><h1>Strat Setups</h1><div class="sub">Your play and timeframe, the moment you buy</div></div></div>
+
+  <section id="setupView" hidden>
+    <div class="dim">This page keeps your answers on your journal's service. It holds no trades. Fill these in once on this device.</div>
+    <label for="svc">Your journal's service address</label>
+    <input id="svc" autocomplete="off" spellcheck="false">
+    <label for="key">App key (the same as on your journal's Journal tab)</label>
+    <input id="key" type="password" autocomplete="off" spellcheck="false">
+    <button type="button" id="saveSetup" class="save">Save</button>
+  </section>
+
+  <section id="listView" hidden>
+    <div class="q">Purchases waiting for an answer</div>
+    <div id="list"></div>
+    <div id="pushRow" hidden>
+      <div class="dim">To get the pop-up on this device when you buy, turn on pop-ups. On an iPhone this works only when this page is opened from its icon on your home screen.</div>
+      <button type="button" id="enablePush" class="alt">Turn on pop-ups on this device</button>
+      <div id="pushMsg" class="dim" style="margin-top:8px"></div>
+    </div>
+  </section>
+
+  <section id="formView" hidden>
+    <div class="card"><div id="tradeLine" style="font-weight:700;font-size:15px"></div><div id="tradeWhen" class="sub" style="margin-top:2px"></div></div>
+    <div class="q">1 · Which play?</div><div id="plays" class="chips"></div>
+    <div class="q">2 · Which timeframe did you enter on?</div><div id="timeframes" class="chips"></div>
+    <div id="formationWrap" hidden><div class="q">Formation drawn on which timeframe?</div><div id="formations" class="chips"></div></div>
+    <div class="note">The setup (like 2D-1-2U) is worked out later from the exact prices. You confirm it on this trade in your journal.</div>
+    <button type="button" id="save" class="save" disabled>Save</button>
+    <button type="button" id="replace" class="alt" hidden>Replace it</button>
+    <div id="status" class="status"></div>
+    <div class="foot"><button type="button" id="notNow" class="link">Not now</button><button type="button" id="skip" class="link">Skip this trade</button></div>
+  </section>
+</main>
+<script src="answer.js"></script>
+</body>
+</html>
diff --git a/answer/manifest.json b/answer/manifest.json
new file mode 100644
index 0000000..04a70b3
--- /dev/null
+++ b/answer/manifest.json
@@ -0,0 +1,14 @@
+{
+  "name": "Strat Setups",
+  "short_name": "Strat Setups",
+  "description": "Your play and timeframe, the moment you buy",
+  "start_url": "./",
+  "scope": "./",
+  "display": "standalone",
+  "background_color": "#080B09",
+  "theme_color": "#080B09",
+  "icons": [
+    { "src": "../icon-192.png", "sizes": "192x192", "type": "image/png" },
+    { "src": "../icon-512.png", "sizes": "512x512", "type": "image/png" }
+  ]
+}
diff --git a/answer/sw.js b/answer/sw.js
new file mode 100644
index 0000000..059b0bc
--- /dev/null
+++ b/answer/sw.js
@@ -0,0 +1,30 @@
+// The Strat Setups pop-up. The service sends one message per purchase; this
+// shows it as a notification, and a tap opens the answer page on that
+// purchase. Nothing here reads or writes trades.
+self.addEventListener('install', () => self.skipWaiting());
+self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
+
+self.addEventListener('push', event => {
+  let d = {};
+  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
+  const title = d.title || 'Strat Setups';
+  const url = d.url || './';
+  event.waitUntil(self.registration.showNotification(title, {
+    body: d.body || 'Which play, and which timeframe did you enter on?',
+    tag: d.fill ? 'purchase-' + d.fill : 'purchase',
+    icon: '../icon-192.png',
+    data: { url },
+  }));
+});
+
+self.addEventListener('notificationclick', event => {
+  event.notification.close();
+  const url = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
+  event.waitUntil((async () => {
+    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
+    for (const c of all) {
+      if (c.url.startsWith(self.registration.scope) && 'navigate' in c) { await c.navigate(url); return c.focus(); }
+    }
+    return self.clients.openWindow(url);
+  })());
+});
diff --git a/index.html b/index.html
index 7bbcade..368785b 100644
--- a/index.html
+++ b/index.html
@@ -379,6 +379,13 @@
   .signin-note.warn{background:#2B2412; border-color:#7A5E14; color:#F2CE63;}
   .signin-note.stop{background:var(--bear-dim); border-color:var(--bear); color:#FF9A93;}
   .signin-note .signin-head{font-weight:700; color:inherit;}
+  .signin-note .signin-link{display:block; margin-top:9px; color:inherit; font-weight:700;}
+  /* Step 1 on the trade card: the setup to confirm, or the play and
+     timeframe question when no pop-up answer arrived. */
+  .s1chip{border:1px solid var(--border); border-radius:16px; padding:6px 11px; font-size:12.5px; font-weight:600;
+    color:var(--text); background:var(--bg); font-family:inherit;}
+  .s1chip.sel{border-color:#F2CE63; background:#2B2412; color:#F2CE63;}
+  .s1chip:disabled{opacity:.4;}
   .signin-note button{margin-top:11px; width:100%;}
   .signin-note .signin-link{margin-top:9px; font-size:11.5px; text-decoration:underline;
     color:var(--text-dim); display:inline-block;}
@@ -686,6 +693,9 @@
          One line at the top of the first screen, and the button that
          fixes it, right there. -->
     <div id="schwabReminder" class="signin-note" style="display:none;"></div>
+    <!-- Step 1B (his answer, 15 Nov 2026: "Not now" asks again next time he
+         opens the app): purchases still waiting for his play and timeframe. -->
+    <div id="purchasesWaiting" class="signin-note" style="display:none;"></div>
     <!-- Shown only when the journal's space on this phone passes 70% (owner,
          27 Nov 2026: "Yes to the home warning line"). -->
     <div id="storageWarning" class="signin-note" style="display:none;"></div>
@@ -1070,6 +1080,12 @@
         <div class="d">One side taken out, then the other. Two ways in: a directional bar (2) expanding into an outside bar (3); or the Rev Strat, where an inside bar breaks one side first — making it a 2 — then fails and reverses through the other side, making it a 3. The failure and the reversal are the trade.</div>
       </div>
       <input type="hidden" id="f_play">
+      <!-- Step 1 (approved 14 Nov 2026): the timeframe he entered on, and for
+           a Broadening Formation Scalp the larger one the formation is drawn on. -->
+      <label for="f_entryTimeframe">Timeframe you entered on</label>
+      <select id="f_entryTimeframe"><option value="">Not named</option><option value="1m">1m</option><option value="3m">3m</option><option value="5m">5m</option><option value="15m">15m</option><option value="30m">30m</option><option value="1H">1H</option><option value="2H">2H</option><option value="4H">4H</option><option value="Daily">Daily</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option><option value="3 Month">3 Month</option><option value="6 Month">6 Month</option><option value="Yearly">Yearly</option></select>
+      <label for="f_formationTimeframe">Formation drawn on (Broadening Formation Scalp)</label>
+      <select id="f_formationTimeframe"><option value="">Not named</option><option value="1m">1m</option><option value="3m">3m</option><option value="5m">5m</option><option value="15m">15m</option><option value="30m">30m</option><option value="1H">1H</option><option value="2H">2H</option><option value="4H">4H</option><option value="Daily">Daily</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option><option value="3 Month">3 Month</option><option value="6 Month">6 Month</option><option value="Yearly">Yearly</option></select>
     </div>
 
     <div class="card">
@@ -1398,6 +1414,7 @@
      reloads. An older copy ignores the colours this app asks for -- and
      a chart that comes up WHITE is exactly what that looks like. Bump
      this whenever the file changes. -->
+<script src="answer/answer.js"></script>
 <script src="lightweight-charts.standalone.production.js?v=4.1.3"></script>
 <script>
 const TIMEFRAMES = ['6M','3M','1M','1W','1D','4H','2H','1H','30m','15m','5m','3m','1m'];
@@ -4503,6 +4520,9 @@ function editTrade(id){
     o.classList.toggle('sel', o.dataset.v === selectedStrat);
   });
 
+  document.getElementById('f_entryTimeframe').value = trade.entryTimeframe || '';
+  document.getElementById('f_formationTimeframe').value = trade.formationTimeframe || '';
+
   const isBroadening = !!trade.offBroadeningFormation;
   document.getElementById('f_broadening').value = isBroadening ? 'true' : 'false';
   document.getElementById('broadeningToggle').classList.toggle('sel', isBroadening);
@@ -4608,6 +4628,8 @@ function saveTrade(){
   const trade = {
     id: editingTradeId || Date.now(),
     ticker, dir, strat: selectedStrat, play: selectedPlay || null,
+    entryTimeframe: document.getElementById('f_entryTimeframe').value || null,
+    formationTimeframe: document.getElementById('f_formationTimeframe').value || null,
     offBroadeningFormation: document.getElementById('f_broadening').value === 'true',
     entryDate: document.getElementById('f_entryDate').value,
     entryTime: document.getElementById('f_entryTime').value,
@@ -4704,6 +4726,8 @@ function saveTrade(){
   selectedStrat = null;
   selectedPlay = null;
   document.getElementById('f_play').value = '';
+  document.getElementById('f_entryTimeframe').value = '';
+  document.getElementById('f_formationTimeframe').value = '';
   document.getElementById('f_broadening').value = 'false';
   document.getElementById('broadeningToggleLabel').textContent = 'Off Broadening Formation: No';
   currentTf = {};
@@ -4889,6 +4913,7 @@ function renderDashboard(){
   // that must happen cannot sit downstream of one that can fail.
   try{ drawSchwabReminder(); }catch(e){}
   refreshSchwabReminder().catch(()=>{});
+  refreshPurchasesWaiting().catch(()=>{});
   try{ drawStorageWarning(); }catch(e){}
   // Newest first, by when each trade CLOSED — the same order the Journal
   // uses. This was `loadTrades()` with no sort at all, which is not an
@@ -5607,11 +5632,13 @@ function renderJournal(){
       <div class="tc-badges">
         ${setupBadge}
         ${playBadge}
+        ${timeframeBadge(t)}
         ${ftfcBadge}
         ${broadeningBadge}
         ${sourceBadge}
         <span class="badge ${String(t.winLoss||'').toLowerCase()}">${escapeHtml(t.winLoss||'')}</span>
       </div>
+      ${stepOneBlock(t)}
       <div class="tc-details">
         <div>Entry: ${t.entryDate||''} ${t.entryTime||''}</div>
         <div>Exit: ${t.exitDate||''} ${t.exitTime||''}</div>
@@ -5710,8 +5737,16 @@ async function runAnalysis(){
 // three plays were added later, and every trade already carrying a combo
 // was quietly treated as finished. Both are now asked for, and each is
 // written on its own.
+// STEP 1: only trades read under the new rule (they carry setupReading) are
+// read again, and only when their reading could not finish. Every older trade
+// is left exactly as it is until re-reading them is authorised (L1-a): the old
+// reading was shown the minutes AFTER the entry.
+const RETRY_OUTCOMES = ['waiting-for-data', 'unreachable', 'daily-limit'];
+function newRuleTrade(t){ return !!(t && t.setupReading); }
 function needsClassifying(t){
-  return !t.strat || !t.play;
+  if(!newRuleTrade(t) || t.setupReading.pendingOwner) return false;
+  if(t.setupReading.outcome === 'confirmed-by-owner') return false;
+  return RETRY_OUTCOMES.includes(t.setupReading.outcome) && (!t.strat || !t.play);
 }
 
 // How many times the AI has already looked at this trade and come back
@@ -5970,8 +6005,13 @@ function readProblem(which){
 // the moment the request is made.
 async function tradeForClassifying(t){
   const trimmed = { ...t };
+  // Step 1: only bars that STARTED before the entry minute. The last fifteen
+  // of the replay window were all after the entry for 110 of his 111 trades.
   const candles = (t.replayData && t.replayData.candles) || [];
-  trimmed.replayData = candles.length ? { candles: candles.slice(-15) } : null;
+  const entry = Number(t.entryTimestamp);
+  const minuteStart = Number.isFinite(entry) ? Math.floor(entry / 60000) * 60000 : null;
+  const before = minuteStart == null ? [] : candles.filter(c => Number.isFinite(c.datetime) && c.datetime < minuteStart).slice(-30);
+  trimmed.replayData = before.length ? { candles: before } : null;
   delete trimmed.chartDrawings;   // his own drawings, never read by the classifier
   for(const field of ['shotEntry','shotMid','shotExit']){
     if(!t[field]){ trimmed[field] = null; continue; }
@@ -6037,11 +6077,18 @@ async function collectReadings(){
     awaitingAnswer.delete(String(id));
     const idx = live.findIndex(t => String(t.id) === String(id));
     if(idx === -1) continue;
+    const reading = result.setupReading || null;
     // Counted as looked at whatever came back, so a trade the AI cannot
-    // call stops being asked about instead of going round for ever.
-    live[idx].classifyTries = classifyTriesOf(live[idx]) + 1;
+    // call stops being asked about instead of going round for ever. Step 1:
+    // "the bars are not out yet" is not a look, and does not use a try.
+    if(!(reading && reading.outcome === 'waiting-for-data')) live[idx].classifyTries = classifyTriesOf(live[idx]) + 1;
     changed = true;
-    if(result.strategy && !live[idx].strat){
+    // Step 1: the new reading is kept on the trade, beside anything he
+    // confirmed -- never over his confirmation.
+    const hisConfirm = live[idx].setupReading && live[idx].setupReading.outcome === 'confirmed-by-owner';
+    if(reading && !hisConfirm) live[idx].setupReading = reading;
+    if(result.strategy && !live[idx].strat && !hisConfirm){
+      live[idx].stratTimeframe = result.stratTimeframe || null;
       live[idx].strat = result.strategy;
       live[idx].stratConfidence = result.confidence;
       live[idx].stratReasoning = result.reasoning;
@@ -6069,6 +6116,247 @@ async function collectReadings(){
   return ids.length;
 }
 
+// ======================================================================
+// STEP 1 ON THE TRADE CARD (authorised 15 Nov 2026: "I authorize Step 1
+// implementation"; design approved 14 Nov). Shown ONLY on trades read under
+// the new rule (they carry setupReading): every older trade looks and stays
+// exactly as it was.
+//  - his timeframe as a label;
+//  - when he named the timeframe: the combo measured on THAT chart, to
+//    confirm (Yes / Pick another);
+//  - when no pop-up answer arrived: the same question the pop-up asks.
+// ======================================================================
+const S1_TIMEFRAMES = ['1m','3m','5m','15m','30m','1H','2H','4H','Daily','Weekly','Monthly','3 Month','6 Month','Yearly'];
+const S1_PLAYS = ['Broadening Formation Scalp','FTFC Direction Play','2s Turning Into 3s','None of these'];
+const S1_COMBOS = ['2-1-2 Continuation','2-1-2 Reversal','3-1-2 Reversal','2-2 Continuation','2-2 Reversal','3-2-2 Reversal','1-2-2 Rev Strat','1 Bar Rev Strat','PMG'];
+const s1Card = {};      // per trade id: { pick:true, msg, kind, play, timeframe, formation }
+if(self.StratAnswer) self.StratAnswer.configure({ url: () => backendUrl(), key: () => appKey() });
+
+function timeframeBadge(t){
+  if(!t.entryTimeframe) return '';
+  return `<span class="badge" style="background:var(--panel); color:var(--text); border:1px solid var(--border);">⏱ ${escapeHtml(t.entryTimeframe)}${t.formationTimeframe ? ' (formation ' + escapeHtml(t.formationTimeframe) + ')' : ''}</span>`;
+}
+
+function s1Chips(id, list, selected, fn){
+  return `<div class="chips" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">` + list.map(v =>
+    `<button type="button" class="s1chip${v === selected ? ' sel' : ''}" onclick="${fn}('${escapeHtml(String(id))}', '${escapeHtml(v)}')">${escapeHtml(v)}</button>`).join('') + `</div>`;
+}
+const s1Color = kind => kind === 'ok' ? '#7FE0B2' : kind === 'warn' ? '#F2CE63' : '#FF9A93';
+function s1Msg(id){
+  const st = s1Card[id];
+  return `<div class="s1msg" style="margin-top:8px; font-size:12.5px; color:${s1Color(st && st.kind)};">${st && st.msg ? escapeHtml(st.msg) : ''}</div>`;
+}
+// A refusal is written into the box already on screen. Redrawing the list
+// could not show it when the journal itself could not be read (the list
+// would come back empty and the message with it).
+function s1Refused(id, reason){
+  s1Card[id] = Object.assign({}, s1Card[id] || {}, { msg: 'Not saved -- ' + (reason || 'the journal could not be written.') + ' Tap again.', kind: 'bad' });
+  const el = document.querySelector('#s1box-' + CSS.escape(String(id)) + ' .s1msg');
+  if(el){ el.textContent = s1Card[id].msg; el.style.color = s1Color('bad'); }
+  else renderJournal();
+}
+
+function stepOneBlock(t){
+  const r = t.setupReading;
+  if(!r) return '';
+  const id = String(t.id);
+  const st = s1Card[id] || {};
+  const box = (inner) => `<div class="s1box" id="s1box-${escapeHtml(id)}" style="margin:10px 0 4px; border:1px solid #7A5E14; border-radius:10px; padding:10px 12px; background:#1a1608; font-size:13px; line-height:1.5;">${inner}${s1Msg(id)}</div>`;
+  // He already confirmed or chose the setup: nothing to ask.
+  if(r.outcome === 'confirmed-by-owner' || his(t, 'strat')) return st.msg ? box('') : '';
+  if(t.entryTimeframe){
+    const tf = t.entryTimeframe;
+    const here = ((r.candidates || []).filter(c => c.timeframe === tf));
+    const c = here[0] || null;
+    const notes = [];
+    if(c && c.borderline) notes.push('too close to call');
+    if(c && c.orderUnknown) notes.push('which came first is not known');
+    const tfStatus = r.timeframes && r.timeframes[tf] && r.timeframes[tf].status;
+    if(c && !c.confirmed && tfStatus && !['input','confirmed','derived'].includes(tfStatus)) notes.push(tfStatus === 'reconstruction' ? "the app's own reconstruction" : 'unconfirmed');
+    (r.dataNotes || []).forEach(n => { if(/single-exchange|entry minute missing/.test(n)) notes.push(n); });
+    const pick = st.pick ? `<div style="margin-top:8px; font-size:12px; color:var(--text-dim);">Pick the setup on your ${escapeHtml(tf)} chart:</div>` + s1Chips(id, S1_COMBOS, null, 's1PickCombo') : '';
+    if(!r.timeframes){
+      return box(`The setup on your <b style="color:#F2CE63">${escapeHtml(tf)}</b> chart could not be measured${r.dataNotes && r.dataNotes[0] ? ' (' + escapeHtml(r.dataNotes[0]) + ')' : ''}. <button type="button" class="s1chip" onclick="s1StartPick('${escapeHtml(id)}')">Pick it</button>${pick}`);
+    }
+    const head = c
+      ? `On your <b style="color:#F2CE63">${escapeHtml(tf)}</b> chart, the bars into your entry read <span style="font-family:var(--mono); font-weight:700; color:${c.direction === 'bearish' ? 'var(--bear)' : 'var(--bull)'};">${escapeHtml(c.notation || '')}</span>: a <b style="color:#F2CE63">${escapeHtml(c.combo)}</b> (${escapeHtml(c.direction)})${notes.length ? ' [' + escapeHtml(notes.join(', ')) + ']' : ''}. Right?`
+      : `No combo of yours finished on your <b style="color:#F2CE63">${escapeHtml(tf)}</b> chart at your entry.`;
+    return box(head
+      + `<div style="display:flex; gap:8px; margin-top:8px;">${c ? `<button type="button" class="s1chip sel" style="flex:1" onclick="s1Confirm('${escapeHtml(id)}')">Yes</button>` : ''}<button type="button" class="s1chip" style="flex:1" onclick="s1StartPick('${escapeHtml(id)}')">Pick another</button></div>`
+      + `<div style="font-size:11px; color:var(--text-dim); margin-top:5px;">Worked out from full-market prices up to the second you bought. Your chart (Cboe One) can differ by a few cents.</div>`
+      + pick);
+  }
+  // No answer from the pop-up: ask here (his answer, 15 Nov: yes).
+  if(!Array.isArray(t.fills) || !t.fills[0]) return box('The play and timeframe cannot be saved for this trade: it has no broker fill reference.');
+  const bf = st.play === 'Broadening Formation Scalp';
+  const larger = S1_TIMEFRAMES.slice(Math.max(1, S1_TIMEFRAMES.indexOf(st.timeframe) + 1));
+  const ready = st.play && st.timeframe && (!bf || st.formation);
+  return box(`<div style="font-weight:700;">Which play, and which timeframe did you enter on?</div>`
+    + s1Chips(id, S1_PLAYS, st.play, 's1SetPlay')
+    + s1Chips(id, S1_TIMEFRAMES, st.timeframe, 's1SetTimeframe')
+    + (bf ? `<div style="margin-top:8px; font-size:12px; color:var(--text-dim);">Formation drawn on:</div>` + s1Chips(id, larger, st.formation, 's1SetFormation') : '')
+    + `<button type="button" class="s1chip sel" style="margin-top:10px; width:100%;" ${ready ? '' : 'disabled'} onclick="s1SaveAnswer('${escapeHtml(id)}')">Save</button>`);
+}
+
+function s1Set(id, patch){ s1Card[id] = Object.assign({}, s1Card[id] || {}, patch); renderJournal(); }
+function s1SetPlay(id, v){ s1Set(id, { play: v, msg: null }); }
+function s1SetTimeframe(id, v){ const st = s1Card[id] || {}; s1Set(id, { timeframe: v, formation: st.formation && S1_TIMEFRAMES.indexOf(st.formation) > S1_TIMEFRAMES.indexOf(v) ? st.formation : null, msg: null }); }
+function s1SetFormation(id, v){ s1Set(id, { formation: v, msg: null }); }
+function s1StartPick(id){ s1Set(id, { pick: true, msg: null }); }
+
+// Writes onto the journal as it is now; "Saved" only when the write landed.
+function s1Write(id, mutate){
+  const live = loadTrades();
+  const cur = live.find(t => String(t.id) === String(id));
+  if(!cur){
+    let readable = false;
+    try{ readable = Array.isArray(JSON.parse(localStorage.getItem(journalKey()) || '[]')); }catch(e){ readable = false; }
+    return { ok:false, reason: readable ? 'That trade is no longer in your journal.' : 'The journal on this phone could not be read just now. Nothing was lost.' };
+  }
+  const before = snapshotTrade(cur);
+  const after = snapshotTrade(cur);
+  mutate(after);
+  return commitTradeChanges([{ before, after }], []);
+}
+function s1ConfirmWith(id, combo, cand){
+  const res = s1Write(id, t => {
+    const tf = t.entryTimeframe || null;
+    t.strat = combo;
+    t.stratConfidence = 'his';
+    t.stratTimeframe = tf;
+    t.stratNotation = cand ? cand.notation : null;
+    t.stratNotationDirection = cand ? (cand.direction === 'bearish' ? 'Bearish' : 'Bullish') : null;
+    t.userSet = Object.assign({}, t.userSet || {}, { strat: true });
+    t.setupReading = Object.assign({}, t.setupReading || {}, { outcome: 'confirmed-by-owner', pendingOwner: false,
+      ownerChoice: { combo, timeframe: tf, measured: !!cand }, ownerConfirmedAt: new Date().toISOString() });
+  });
+  if(!res.ok){ s1Refused(id, res.reason); return res; }
+  s1Card[id] = { msg: 'Saved: ' + combo + '.', kind: 'ok' };
+  renderJournal(); renderDashboard();
+  return res;
+}
+function s1Confirm(id){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  if(!t || !t.setupReading){ s1Refused(id, s1Write(id, () => {}).reason); return; }
+  const c = (t.setupReading.candidates || []).find(x => x.timeframe === t.entryTimeframe);
+  if(c) s1ConfirmWith(id, c.combo, c);
+}
+function s1PickCombo(id, combo){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  const c = t && t.setupReading && (t.setupReading.candidates || []).find(x => x.timeframe === t.entryTimeframe && x.combo === combo);
+  s1ConfirmWith(id, combo, c || null);
+}
+
+// The card's own answer (B15): saved on the service by the purchase's fill
+// id exactly as the pop-up's would be, then put on the trade.
+async function s1SaveAnswer(id){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  const st = s1Card[id] || {};
+  if(!t){ s1Refused(id, s1Write(id, () => {}).reason); return; }
+  if(!self.StratAnswer){ s1Refused(id, 'the answer code did not load. Reload the page.'); return; }
+  s1Set(id, { msg: 'Saving…', kind: 'warn' });
+  const fill = String(t.fills[0]);
+  const choices = { play: st.play, timeframe: st.timeframe, formationTimeframe: st.formation || null,
+                    createFrom: { occ: t.occ, ticker: t.ticker, dir: t.dir, entryTimestamp: t.entryTimestamp } };
+  const r = await self.StratAnswer.saveAnswer(fill, choices, st.replaces || null);
+  if(r.state === 'saved') {
+    const w = s1Apply(id, r.entry);
+    // Kept on the service either way; the journal picks it up again on
+    // its next look if this phone could not write it just now.
+    s1Card[id] = w.ok ? { msg: 'Saved: ' + r.entry.play + ' on the ' + r.entry.timeframe + '.', kind: 'ok' }
+      : { msg: 'Your answer is kept on your service, but this phone could not add it to the trade just now (' + (w.reason || 'not written') + '). It is added on the next try by itself.', kind: 'warn' };
+  }
+  else if(r.state === 'conflict'){
+    const c = r.current || {};
+    s1Card[id] = Object.assign({}, st, { replaces: c.answerId, msg: 'Already answered on your other device: ' + (c.play || '?') + ' on the ' + (c.timeframe || '?') + '. Tap Save to replace it with this answer.', kind: 'warn' });
+  } else s1Card[id] = Object.assign({}, st, { msg: 'Not saved -- ' + r.why + '. Your choices are kept; tap Save again.', kind: 'bad' });
+  renderJournal();
+}
+
+// His answer onto the trade. His answers are his (userSet); a value he set
+// BY HAND that differs is kept, and the difference recorded behind Details.
+function s1Apply(id, a){
+  return s1Write(id, t => {
+    const diff = {};
+    if(a.play){
+      if(his(t, 'play') && t.play && t.play !== a.play) diff.play = a.play;
+      else { t.play = a.play; t.playConfidence = 'his'; }
+    }
+    if(a.timeframe){
+      if(his(t, 'entryTimeframe') && t.entryTimeframe && t.entryTimeframe !== a.timeframe) diff.timeframe = a.timeframe;
+      else t.entryTimeframe = a.timeframe;
+    }
+    if(a.formationTimeframe && !(his(t, 'formationTimeframe') && t.formationTimeframe)) t.formationTimeframe = a.formationTimeframe;
+    t.userSet = Object.assign({}, t.userSet || {}, a.play && !diff.play ? { play: true } : {}, a.timeframe && !diff.timeframe ? { entryTimeframe: true } : {},
+      a.formationTimeframe ? { formationTimeframe: true } : {});
+    t.answerId = a.answerId;
+    if(Object.keys(diff).length) t.answerDifference = Object.assign({ at: new Date().toISOString() }, diff);
+  });
+}
+
+// Joins his pop-up answers to his trades (by the opening fill id). Only
+// trades read under the new rule; answers already on the trade are skipped.
+let s1Joining = false;
+async function joinPurchaseAnswers(){
+  const url = backendUrl();
+  if(!url || s1Joining) return { asked: 0, joined: 0 };
+  s1Joining = true;
+  try{
+    const want = loadTrades().filter(t => t.setupReading && Array.isArray(t.fills) && t.fills[0] && !t.answerId).slice(0, 100);
+    if(!want.length) return { asked: 0, joined: 0 };
+    const fills = [...new Set(want.map(t => String(t.fills[0])))];
+    let body = null;
+    try{
+      const r = await fetch(url + '/purchases/?fills=' + encodeURIComponent(fills.join(',')));
+      if(!r.ok) return { asked: fills.length, joined: 0, reason: 'answered ' + r.status };
+      body = await r.json();
+    }catch(e){ return { asked: fills.length, joined: 0, reason: 'could not reach the service' }; }
+    let joined = 0;
+    for(const t of want){
+      const got = body && body.answers && body.answers[String(t.fills[0])];
+      if(got && got.answer){ const w = s1Apply(t.id, got.answer); if(w.ok) joined++; }
+    }
+    if(joined){ renderJournal(); renderDashboard(); }
+    return { asked: fills.length, joined };
+  } finally { s1Joining = false; }
+}
+
+// The one line on Home (his answer, 15 Nov: yes). Says nothing when the
+// service cannot be asked: that is said by the Schwab line above it.
+// Behind Details only: how the new-rule readings came out, and any answer
+// of his that differed from something he had set by hand.
+function stepOneLine(){
+  const all = loadTrades().filter(t => t.setupReading);
+  if(!all.length) return 'setup readings (new rule): none yet';
+  const n = {};
+  all.forEach(t => { const o = t.setupReading.pendingOwner ? 'waiting-for-his-confirm' : (t.setupReading.outcome || 'none'); n[o] = (n[o] || 0) + 1; });
+  const diffs = all.filter(t => t.answerDifference).length;
+  return 'setup readings (new rule): ' + Object.keys(n).sort().map(k => k + ' ' + n[k]).join(' · ')
+    + ' · answered ' + all.filter(t => t.answerId).length + (diffs ? ' · differs from his hand-set value ' + diffs : '');
+}
+let s1WaitingAskedAt = 0;
+async function refreshPurchasesWaiting(force){
+  const box = document.getElementById('purchasesWaiting');
+  if(!box) return;
+  // Asked at most once a minute (every redraw of Home calls this), and
+  // straight away when he comes back to the app.
+  if(!force && Date.now() - s1WaitingAskedAt < 60000) return;
+  s1WaitingAskedAt = Date.now();
+  const url = backendUrl();
+  let n = 0;
+  if(url){
+    try{
+      const r = await fetch(url + '/purchases/waiting');
+      if(r.ok){ const b = await r.json(); n = ((b && b.waiting) || []).length; }
+    }catch(e){ n = 0; }
+  }
+  if(!n){ box.style.display = 'none'; box.innerHTML = ''; return; }
+  box.className = 'signin-note warn';
+  box.innerHTML = `<div class="signin-head">${n} purchase${n === 1 ? '' : 's'} waiting for your play and timeframe</div>`
+    + `<a class="signin-link" href="answer/">Answer</a>`;
+  box.style.display = 'block';
+}
+
 // ---- Reading the setup on trades, without being asked to ----
 //
 // This used to be a button on the Dashboard saying "Classify 304 Trades
@@ -7993,6 +8281,7 @@ function techText(){
     !techNotes.checked ? '' : `server ftfc rule v${srv.ftfcRuleVersion ?? 'unknown (older build)'}${
       srv.ftfcRuleVersion === FTFC_RULE_VERSION ? ' (matches)' : ' — DOES NOT MATCH app v' + FTFC_RULE_VERSION}`,
     unpairedLine(),
+    stepOneLine(),
     schwabCheckDetailsText(),
     `last rebuild ask: ${when(ask)}${ask && ask.forced ? ' (forced)' : ''}`,
     dec ? `rebuild declined: ${dec.text} (${when(dec)})` : 'rebuild not declined',
@@ -9590,7 +9879,7 @@ async function autoCollectOnOpen(){
     // Started a few seconds in so it is not competing with the first load
     // of the Journal, and left to run itself from there.
     setTimeout(autoClassifyLoop, 5000);
-    collectReadings();
+    collectReadings().then(() => joinPurchaseAnswers()).catch(()=>{});
 
     const auth = await fetchSchwabAuthState(url);
     if(auth && auth.needsReconnect){
@@ -10524,6 +10813,8 @@ const SERVER_ALSO_WRITES = [
   // wrong. If he typed a minute himself, it is his.
   'entryTime', 'exitTime',
   'undEntry', 'undExit', 'stop', 'strat', 'play',
+  // Step 1B: the timeframe he entered on, and the formation's, are his.
+  'entryTimeframe', 'formationTimeframe',
   'optEntry', 'optExit', 'contracts', 'pnlDollar', 'pnlPercent',
   'fees', 'entryFees', 'exitFees', 'pnlNet', 'winLoss',
 ];
@@ -10783,15 +11074,24 @@ function refreshTradeFacts(saved, fresh){
 
   if(fresh.replayData && !saved.replayData){ saved.replayData = fresh.replayData; changed = true; }
 
-  // A setup or play only where he has not chosen one himself.
-  if(!saved.strat && !his(saved, 'strat') && fresh.strat){ saved.strat = fresh.strat; saved.stratConfidence = fresh.stratConfidence || null; changed = true; }
-  if(!saved.play && !his(saved, 'play') && fresh.play){ saved.play = fresh.play; saved.playConfidence = fresh.playConfidence || null; changed = true; }
-  if(!saved.stratNotation && fresh.stratNotation){
+  // A setup or play only where he has not chosen one himself -- and, from
+  // Step 1, only from an arrival read under the new rule (it carries
+  // setupReading). An arrival without one was read from bars after the
+  // entry, so it may no longer fill anything in (re-reading old trades is
+  // its own step, L1-a). His confirmed setup is never replaced.
+  const newRule = !!fresh.setupReading;
+  const hisConfirm = !!(saved.setupReading && saved.setupReading.outcome === 'confirmed-by-owner');
+  if(newRule && !hisConfirm && JSON.stringify(saved.setupReading || null) !== JSON.stringify(fresh.setupReading)){
+    saved.setupReading = fresh.setupReading; changed = true;
+  }
+  if(newRule && !hisConfirm && !saved.strat && !his(saved, 'strat') && fresh.strat){ saved.strat = fresh.strat; saved.stratConfidence = fresh.stratConfidence || null; saved.stratTimeframe = fresh.stratTimeframe || null; changed = true; }
+  if(newRule && !saved.play && !his(saved, 'play') && fresh.play){ saved.play = fresh.play; saved.playConfidence = fresh.playConfidence || null; changed = true; }
+  if(newRule && !hisConfirm && !saved.stratNotation && fresh.stratNotation){
     saved.stratNotation = fresh.stratNotation;
     saved.stratNotationDirection = fresh.stratNotationDirection || null; changed = true;
   }
   // The AI's own reading of the formation. Never his own toggle.
-  if(saved.broadeningDetected == null && fresh.broadeningDetected != null){
+  if(newRule && saved.broadeningDetected == null && fresh.broadeningDetected != null){
     saved.broadeningDetected = fresh.broadeningDetected;
     saved.broadeningReasoning = fresh.broadeningReasoning || null; changed = true;
   }
@@ -11009,8 +11309,10 @@ function startAutoPoll(){
       pollBackend(true); matchPendingScreenshots(); matchPendingVideos(); showRebuildState(backendUrl());
       // Rechecks itself no more than once every five minutes.
       refreshSchwabReminder().catch(()=>{});
-      // Answers the server has finished working out since last time.
-      collectReadings();
+      // Answers the server has finished working out since last time, then
+      // his own pop-up answers (Step 1B).
+      collectReadings().then(() => joinPurchaseAnswers()).catch(()=>{});
+      refreshPurchasesWaiting().catch(()=>{});
       // Picks reading back up after an hour's pause, or after new trades
       // arrive, without him having to reopen the app. Returns immediately
       // if a run is already going or there is nothing left to read.
@@ -11018,7 +11320,7 @@ function startAutoPoll(){
     }
   }, 30000);
   document.addEventListener('visibilitychange', ()=>{
-    if(document.visibilityState==='visible' && backendUrl()){ pollBackend(true); matchPendingScreenshots(); matchPendingVideos(); collectReadings(); autoClassifyLoop(); }
+    if(document.visibilityState==='visible' && backendUrl()){ pollBackend(true); matchPendingScreenshots(); matchPendingVideos(); collectReadings().then(() => joinPurchaseAnswers()).catch(()=>{}); refreshPurchasesWaiting(true).catch(()=>{}); autoClassifyLoop(); }
     // Forced, not the five-minute one: he may have just come back from
     // signing in, and the whole point is that the box changes when he does.
     if(document.visibilityState==='visible') refreshSchwabReminder(true).catch(()=>{});
```
