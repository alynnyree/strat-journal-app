# Review the CODE for plan A, FTFC at the exit (asked again as 30; 29 was NOT REVIEWED -- Gemini busy)

One correction to the plan, found while building. The plan said the exit
reading needed a new Alpaca one-minute fallback. It does not:
fetchCandles already asks the provider (Alpaca) first for minute bars and
Schwab second, for every reading. So the reading needed no new data
path. It also found that fetchCandles did not check that the provider's
bars stop at the moment asked for. A filter is added (b.datetime <=
endMs). It applies to the entry reading too, and it can only remove a bar
that starts after the moment.

SERVICE (strat-journal-backend)
- cron.enrichWithFtfcExit: getFtfcForTrade at trade.exitTimestamp, with
  the exact exit print when undExitExact. Stored as ftfcExit
  {timeframes, run, confirmed, direction, timeframesInRun, priceAtExit,
  higherFrom, higherWhy, ruleVersion}. Runs after enrichWithFtfc in both
  pipelines. A trade with no exitTimestamp gets none.
- tests/ftfc-at-exit.js (8 checks):
  - provider first, two days ending AT the exit;
  - Schwab when the provider is off, with the same answers;
  - a bar AFTER the exit never answers (the 1m bar is missing and the
    next bar opens far away: 1m stays blank). Removing the filter fails
    this;
  - no minute bars anywhere: intraday blank;
  - the entry reading is untouched;
  - no sale time: no reading.
  Full service run: 56 files, 0 problems.

APP (index.html, on top of plan C)
- A new arrival carries ftfcExit.
- refreshTradeFacts writes ftfcExit only when there is none, or when a
  higher ruleVersion arrives, and never over his own (his()). Money is
  untouched.
- REMEASURE_GEN 2 -> 3: one fresh catch-up so the trades on file get
  their exit reading. The same mechanism was used on 2 Dec.
- ftfcExitLine(t): his wording, compared with the entry reading:
  - held, flipped, gone, formed, still none, exit-only;
  - not measured: no sale time, no data, or part of the data missing
    (the same rule as alignmentOf's 'unmeasured');
  - not read yet: nothing shown.
- Trade card: one added line; the direction word is coloured.
- Does Alignment Pay?: for trades with FTFC at entry, "FTFC still the
  same direction at your exit" against "FTFC flipped or gone by your
  exit", with "Not measured at your exit: N" counted apart. The note says
  it compares two moments only.
- tests/ftfc-at-exit-card.js (23 checks): every sentence, the colour,
  the card counts derived from the trades, taken once, his own never
  replaced, money untouched, and the catch-up asked for. Removing the
  missing-data rule fails 3 checks.

Questions: can the exit reading ever use a bar after the sale? Can it
overwrite the entry reading or money? Can a not-measured exit count on
either side?

## Service diff
```diff
diff --git a/cron.js b/cron.js
index a831036..c95c47c 100644
--- a/cron.js
+++ b/cron.js
@@ -100,6 +100,33 @@ async function enrichWithFtfc(token, trades) {
   return trades;
 }
 
+// FTFC AT THE EXIT (owner, 2-3 Dec 2026: "I still want did FTFC still hold
+// at my exit"; plan A, Gemini PASS 2026-12-03-27). The same thirteen-
+// timeframe reading, taken at the moment of the SALE, stored BESIDE the
+// entry reading (ftfcExit) and never over it. Nothing after the exit is
+// used. Measured once per rule version; a trade with no sale time gets no
+// reading. Minute bars come from the provider first (years deep) and Schwab
+// second, exactly as for the entry reading (fetchCandles).
+async function enrichWithFtfcExit(token, trades) {
+  for (const trade of trades) {
+    try {
+      if (!trade.exitTimestamp) continue;
+      const exactExitPrice = trade.undExitExact === true ? trade.undExit : null;
+      const r = await getFtfcForTrade(token, trade.ticker, trade.exitTimestamp, exactExitPrice);
+      trade.ftfcExit = {
+        timeframes: r.timeframes, run: r.runLength, confirmed: r.confirmed, direction: r.direction,
+        timeframesInRun: r.timeframesInRun, priceAtExit: r.priceAtEntry ?? null,
+        higherFrom: r.higherFrom || null,
+        higherWhy: r.higherWhy && Object.keys(r.higherWhy).length ? r.higherWhy : null,
+        ruleVersion: FTFC_RULE_VERSION,
+      };
+    } catch (err) {
+      console.log(`FTFC-at-exit enrichment failed for ${trade.ticker}:`, err.message);
+    }
+  }
+  return trades;
+}
+
 // Looks up the underlying stock's actual price at entry and exit for each
 // newly-matched trade, since Schwab's option data never includes it. Runs
 // one at a time (not in parallel) to stay comfortably within Schwab's rate
@@ -586,6 +613,7 @@ async function syncOnce() {
       if (trial.newPending.length) {
         await enrichWithUnderlyingPrices(token, trial.newPending);
         await enrichWithFtfc(token, trial.newPending);
+        await enrichWithFtfcExit(token, trial.newPending);
         await enrichWithReplayData(token, trial.newPending);
         await enrichWithStrategy(trial.newPending);
         await enrichWithStopRule(token, trial.newPending);
@@ -843,6 +871,7 @@ async function backfillOnce(daysBack) {
         const batch = newPending.slice(i, i + ENRICH_BATCH);
         await enrichWithUnderlyingPrices(token, batch);
         await enrichWithFtfc(token, batch);
+        await enrichWithFtfcExit(token, batch);
         await enrichWithReplayData(token, batch);
         await enrichWithStrategy(batch);
         await enrichWithStopRule(token, batch);
@@ -985,5 +1014,5 @@ function startAutoSync(intervalCron = '*/5 * * * *') {
 module.exports = { FTFC_RULE_VERSION, startAutoSync, runScheduledTick, runSyncCheck, runBackfill, resumeBackfillIfNeeded,
                    resetSyncState, jobRunning, withExceptions, withoutQueueCollisions,
                    enrichWithUnderlyingPrices, priceWithProvenance,
-                   enrichWithFtfc, enrichWithReplayData, enrichWithStopRule, enrichWithStrategy,
+                   enrichWithFtfc, enrichWithFtfcExit, enrichWithReplayData, enrichWithStopRule, enrichWithStrategy,
                    applyClassificationToTrade };
diff --git a/ftfcCheck.js b/ftfcCheck.js
index 3385333..2c4cedd 100644
--- a/ftfcCheck.js
+++ b/ftfcCheck.js
@@ -41,7 +41,10 @@ async function fetchCandles(accessToken, symbol, { periodType, period, frequency
       startMs: endMs - days * 24 * 60 * 60 * 1000,
       endMs,
     });
-    if (bars && bars.length) return bars;
+    // Nothing after the moment asked about: a bar starting later must never
+    // answer for it (the provider is asked to stop there; this makes sure).
+    const upTo = (bars || []).filter(b => b && b.datetime <= endMs);
+    if (upTo.length) return upTo;
   }
   const data = await schwabMarketGet('/pricehistory', accessToken, {
     symbol, periodType, period, frequencyType, frequency, endDate, needExtendedHoursData: false,
```

## App diff (against plan C)
```diff
diff --git a/index.html b/index.html
index b464f70..9212a68 100644
--- a/index.html
+++ b/index.html
@@ -5379,6 +5379,24 @@ function renderDashboard(){
           <span>${label} — won ${b.wins} of ${b.count} (${Math.round(b.wins/b.count*100)}%)</span>
           <span><b>${fmtMoney(b.pnl)}</b> · ${fmtMoney(b.pnl/b.count)}/trade</span>
         </div>`;
+      // Did FTFC HOLD to the exit? (plan A, 3 Dec 2026). Only trades that
+      // had FTFC at entry, compared by what it was at the exit. A trade with
+      // no exit reading yet, or one not fully measured, is counted apart.
+      const heldAll = blank(), lostAll = blank();
+      let exitUnmeasured = 0;
+      judged.forEach(t => {
+        const st = alignmentOf(t);
+        if(st !== 'with' && st !== 'against') return;
+        const x = ftfcExitLine(t);
+        if(x && x.kind === 'held') add(heldAll, t);
+        else if(x && (x.kind === 'flipped' || x.kind === 'gone')) add(lostAll, t);
+        else exitUnmeasured++;
+      });
+      const exitBlock = (heldAll.count || lostAll.count) ? `
+        <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border); font-size:11px; color:var(--text-dim);">Trades that had FTFC when you got in:</div>
+        ${rowOf('FTFC still the same direction at your exit', heldAll, 'var(--bull)')}
+        ${rowOf('FTFC flipped or gone by your exit', lostAll, 'var(--amber)')}
+        ${exitUnmeasured ? `<div style="font-size:11px; color:var(--text-dim); margin-top:4px;">Not measured at your exit: ${exitUnmeasured} — not counted either side.</div>` : ''}` : '';
       av.innerHTML = `
         <div style="display:flex; justify-content:space-between; gap:10px; font-size:12.5px; color:var(--bull);">
           <span>✅ ${FTFC_STANCE.with} — won ${alignedAll.wins} of ${alignedAll.count} (${rateA}%)</span>
@@ -5388,8 +5406,9 @@ function renderDashboard(){
         ${rowOf('✕ ' + FTFC_STANCE.none, noneAll, 'var(--text-dim)')}
         ${rowOf('· ' + FTFC_STANCE.unknown, unknownAll, 'var(--text-dim)')}
         ${rowOf('· ' + FTFC_STANCE.unmeasured, unmeasuredAll, 'var(--text-dim)')}
+        ${exitBlock}
         <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border); font-size:12.5px; color:${gap>0?'var(--bull)':(Math.abs(gap)<1?'var(--text-dim)':'var(--bear)')};">${verdict}</div>
-        <div style="margin-top:6px; font-size:11px; color:var(--text-dim);">Each line is its own group's win rate — how many of THOSE trades won — so they are not shares of anything and do not add up to 100%. Compared per trade, not as totals — you may have taken far more of one than the other. Counted on ${judged.length} of your ${trades.length} trade${trades.length===1?'':'s'}${notSettled ? ` — ${notSettled} left out because ${notSettled===1?'it has':'they have'} no after-fee figure yet` : ''}. Each timeframe is read at the minute you entered, from real price data.</div>`;
+        <div style="margin-top:6px; font-size:11px; color:var(--text-dim);">Each line is its own group's win rate — how many of THOSE trades won — so they are not shares of anything and do not add up to 100%. Compared per trade, not as totals — you may have taken far more of one than the other. Counted on ${judged.length} of your ${trades.length} trade${trades.length===1?'':'s'}${notSettled ? ` — ${notSettled} left out because ${notSettled===1?'it has':'they have'} no after-fee figure yet` : ''}. Each timeframe is read at the minute you entered, from real price data${exitBlock ? ', and again at the minute you sold. The exit lines compare those two moments only: a flip and back in between does not show' : ''}.</div>`;
     }
   }
 
@@ -5522,6 +5541,36 @@ function alignmentOf(t){
   const long = String(t.dir).toLowerCase() === 'long';
   return bullish === long ? 'with' : 'against';
 }
+// FTFC AT YOUR EXIT -- his wording (3 Dec 2026: "FTFC was still in the
+// same direction at your exit point, etc"), compared with the reading at
+// ENTRY. Answers { before, dir, after, kind } or null (not read yet: nothing
+// shown). A reading with part of its data missing is "not measured", never
+// "no FTFC" (the same rule as alignmentOf).
+function ftfcExitLine(t){
+  if(!t || t.optExit == null) return null;
+  if(!t.exitTime) return { before: 'At your exit: not measured — Schwab did not record when you sold', kind: 'unmeasured' };
+  const x = t.ftfcExit;
+  if(!x || !x.timeframes) return null;
+  const tf = x.timeframes;
+  if(!x.confirmed){
+    if(!FTFC_INTRADAY.concat(FTFC_HIGHER).some(k => tf[k])) return { before: 'At your exit: not measured — no price data for that moment', kind: 'unmeasured' };
+    if(FTFC_INTRADAY.every(k => !tf[k]) || FTFC_HIGHER.some(k => !tf[k])) return { before: 'At your exit: not measured — part of the data was missing', kind: 'unmeasured' };
+  }
+  const d = x.confirmed && (x.direction === 'bull' || x.direction === 'bear') ? x.direction : null;
+  if(x.confirmed && !d) return { before: 'At your exit: not measured — part of the data was missing', kind: 'unmeasured' };
+  const entry = alignmentOf(t);
+  const entryDir = t.ftfcConfirmed && (t.ftfcDirection === 'bull' || t.ftfcDirection === 'bear') ? t.ftfcDirection : null;
+  if(entryDir && (entry === 'with' || entry === 'against')){
+    if(!d) return { before: 'At your exit: there was no longer FTFC', kind: 'gone' };
+    return d === entryDir
+      ? { before: 'At your exit: FTFC was still ', dir: d, after: ' — the same direction as when you got in', kind: 'held' }
+      : { before: 'At your exit: FTFC had flipped to ', dir: d, after: ' — the opposite of when you got in', kind: 'flipped' };
+  }
+  if(entry === 'none') return d ? { before: 'At your exit: FTFC had formed, ', dir: d, kind: 'formed' } : { before: 'At your exit: still no FTFC', kind: 'none' };
+  // The entry reading itself was not fully measured (or its direction was
+  // never recorded): nothing to compare with, so only the exit is stated.
+  return d ? { before: 'At your exit: FTFC was ', dir: d, kind: 'exitOnly' } : { before: 'At your exit: no FTFC', kind: 'exitOnly' };
+}
 function ftfcDirectionWord(t){
   if(!t || !t.ftfcDirection) return null;
   return t.ftfcDirection === 'bull' ? 'BULLISH' : (t.ftfcDirection === 'bear' ? 'BEARISH' : null);
@@ -5741,6 +5790,11 @@ function renderJournal(){
     } else {
       ftfcBadge = `<span class="badge open">FTFC ${t.ftfcRun||0}/4 — timeframes did not agree</span>`;
     }
+    const exitLine = ftfcExitLine(t);
+    if(exitLine){
+      const word = exitLine.dir ? `<span style="color:${exitLine.dir === 'bull' ? 'var(--bull)' : 'var(--bear)'}; font-weight:700;">${exitLine.dir === 'bull' ? 'bullish' : 'bearish'}</span>` : '';
+      ftfcBadge += `<span class="badge" style="background:var(--panel); color:var(--text-dim); border:1px solid var(--border);">${escapeHtml(exitLine.before)}${word}${escapeHtml(exitLine.after || '')}</span>`;
+    }
     // His own toggle first. If he has not answered, the AI's own reading
     // is shown and marked as such -- never dressed up as his answer.
     const broadeningBadge = t.offBroadeningFormation
@@ -10078,7 +10132,9 @@ const REBUILD_COOLDOWN_MS = 12 * 60 * 60 * 1000;  // never more than twice a day
 const MAX_AUTO_REBUILDS = 3;                       // then stop, rather than loop for ever
 const REBUILD_SHARE = 0.25;                        // a quarter of trades short is worth a rebuild
 
-const REMEASURE_GEN = 2;
+// 3 (3 Dec 2026): the service now also reads the timeframes at the EXIT
+// (ftfcExit). One fresh catch-up so the trades already on file get it.
+const REMEASURE_GEN = 3;
 function rebuildHistory(){
   try{ return JSON.parse(localStorage.getItem(AUTO_REBUILD_KEY) || '{}'); }
   catch(e){ return {}; }
@@ -11359,6 +11415,8 @@ async function autoImportPendingTrades(url, pending){
       stop: null, rrPlanned: null, // requires the trader's own risk plan — not derivable from Schwab data
       ftfc: t.ftfc || {}, ftfcRun: t.ftfcRun||0, ftfcConfirmed: !!t.ftfcConfirmed,
       ftfcDirection: t.ftfcDirection||null, ftfcTimeframesInRun: t.ftfcTimeframesInRun||[],
+      // The same reading at the SALE (plan A, 3 Dec 2026), beside the entry one.
+      ftfcExit: t.ftfcExit && t.ftfcExit.timeframes ? t.ftfcExit : null,
       replayData: t.replayData || null,
       // Why there is no chart to replay, in the server's own words. A blank
       // with no reason is the dead end that cost three rounds of guessing.
@@ -11697,6 +11755,14 @@ function refreshTradeFacts(saved, fresh){
     if((fresh.ftfcTimeframesInRun||[]).length && !sameRun){ saved.ftfcTimeframesInRun = fresh.ftfcTimeframesInRun; changed = true; }
   }
 
+  // FTFC AT THE EXIT (plan A, 3 Dec 2026): taken once, like the entry
+  // reading -- written when there is none yet, or when the rule itself was
+  // corrected (a higher ruleVersion), never over one he set by hand.
+  if(fresh.ftfcExit && fresh.ftfcExit.timeframes && !his(saved, 'ftfcExit')){
+    const had = saved.ftfcExit;
+    if(!had || Number(had.ruleVersion || 0) < Number(fresh.ftfcExit.ruleVersion || 0)){ saved.ftfcExit = fresh.ftfcExit; changed = true; }
+  }
+
   if(fresh.replayData && !saved.replayData){ saved.replayData = fresh.replayData; changed = true; }
 
   // A setup or play only where he has not chosen one himself -- and, from
```
