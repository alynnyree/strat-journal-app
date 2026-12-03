# Review the CODE for plan C (the plan passed in 2026-12-03-27)

"No FTFC" only when the timeframes were actually read. App only (index.html),
reading and display only; nothing stored changes.

Built as planned, plus one addition: a trade never measured at all (ftfcRun
null) also counts as 'unmeasured'. Its card says "FTFC not measured yet"
instead of "FTFC 0/4 -- timeframes did not agree". The plan's own wording,
"part of the price data was missing", would be untrue for a trade that has
not been tried yet.
Also, the AI analyst and Ask the AI receive "not known" (null) for such a
trade instead of "did not agree" (a copy; nothing stored).

Checks: tests/ftfc-not-fully-measured.js, 17 checks.
- Eight practice trades cover: a full reading with and without a run; all
  intraday blank; only 1m blank (by design: still a real no); a run despite
  blank intraday; 1D blank; his own hand-set timeframes; never measured.
- The card's rows have counts derived from those trades.
- The trade-card wording is checked, the AI payload carries null, and every
  trade is byte-identical.
- Deliberate fault: putting back `return 'none'` fails 9 checks.

Question: can a trade now leave or join the "with FTFC" side wrongly? Is
any "unmeasured" trade still counted on either side anywhere?

```diff
diff --git a/index.html b/index.html
index 905040f..b464f70 100644
--- a/index.html
+++ b/index.html
@@ -5013,6 +5013,7 @@ const FTFC_STANCE = {
   against: 'Traded in the opposite direction of FTFC',
   none:    'No FTFC either way',
   unknown: 'FTFC direction never recorded — not counted either side',
+  unmeasured: 'Timeframes not fully measured — not counted either side',
 };
 // The same vocabulary, shortened only by dropping the repeated verb, for
 // the indented rows under each play where the line already carries a
@@ -5181,7 +5182,7 @@ function renderDashboard(){
     // An unfinished trade has no result to put on either side.
     if(t.pnlDollar == null && t.pnlNet == null) { /* counted in `all` only */ }
     else if(st === 'with') add(bySetup[key].aligned, t);
-    else if(st !== 'unknown') add(bySetup[key].against, t);
+    else if(st !== 'unknown' && st !== 'unmeasured') add(bySetup[key].against, t);
   });
 
   const sb = document.getElementById('setupBreakdown');
@@ -5254,7 +5255,7 @@ function renderDashboard(){
     const stp = alignmentOf(t);
     if(t.pnlDollar == null && t.pnlNet == null) { /* counted in `all` only */ }
     else if(stp === 'with') add(byPlay[key].aligned, t);
-    else if(stp !== 'unknown') add(byPlay[key].against, t);
+    else if(stp !== 'unknown' && stp !== 'unmeasured') add(byPlay[key].against, t);
   });
   const pb = document.getElementById('playBreakdown');
   if(pb){
@@ -5346,10 +5347,10 @@ function renderDashboard(){
   const judged = trades.filter(netKnown);
   const notSettled = trades.length - judged.length;
 
-  const alignedAll = blank(), wrongWayAll = blank(), noneAll = blank(), unknownAll = blank();
+  const alignedAll = blank(), wrongWayAll = blank(), noneAll = blank(), unknownAll = blank(), unmeasuredAll = blank();
   judged.forEach(t => {
     const st = alignmentOf(t);
-    add(st === 'with' ? alignedAll : (st === 'against' ? wrongWayAll : (st === 'none' ? noneAll : unknownAll)), t);
+    add(st === 'with' ? alignedAll : (st === 'against' ? wrongWayAll : (st === 'none' ? noneAll : (st === 'unmeasured' ? unmeasuredAll : unknownAll))), t);
   });
   // What "with" is measured against: everything that can be judged and
   // was not taken with the timeframes. Trades whose direction was never
@@ -5386,6 +5387,7 @@ function renderDashboard(){
         ${rowOf('⚠ ' + FTFC_STANCE.against, wrongWayAll, 'var(--amber)')}
         ${rowOf('✕ ' + FTFC_STANCE.none, noneAll, 'var(--text-dim)')}
         ${rowOf('· ' + FTFC_STANCE.unknown, unknownAll, 'var(--text-dim)')}
+        ${rowOf('· ' + FTFC_STANCE.unmeasured, unmeasuredAll, 'var(--text-dim)')}
         <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border); font-size:12.5px; color:${gap>0?'var(--bull)':(Math.abs(gap)<1?'var(--text-dim)':'var(--bear)')};">${verdict}</div>
         <div style="margin-top:6px; font-size:11px; color:var(--text-dim);">Each line is its own group's win rate — how many of THOSE trades won — so they are not shares of anything and do not add up to 100%. Compared per trade, not as totals — you may have taken far more of one than the other. Counted on ${judged.length} of your ${trades.length} trade${trades.length===1?'':'s'}${notSettled ? ` — ${notSettled} left out because ${notSettled===1?'it has':'they have'} no after-fee figure yet` : ''}. Each timeframe is read at the minute you entered, from real price data.</div>`;
     }
@@ -5494,8 +5496,27 @@ function toggleTradeNotes(el){
 // "did not agree" would be stating something untrue about them. They are
 // left out of the comparison instead, and counted separately, until a
 // refresh fills the direction in.
+// A FIFTH answer (3 Dec 2026, Gemini PASS 2026-12-03-27, plan C):
+//   'unmeasured' — no run of 4 was found, but part of the reading was
+//                  never taken: every intraday timeframe blank (no minute
+//                  data -- Schwab keeps it ~35 days) or any of 1D..6M blank.
+// A blank breaks a run, so such a trade reading "no FTFC" states something
+// nobody measured. Like 'unknown', it is left out of both sides and counted
+// apart. A lone blank 1m is by design (no exact print: left blank rather
+// than guessed) and is still a real "no". His own hand-set timeframes are
+// his answer and are never called unmeasured.
+const FTFC_INTRADAY = ['4H','2H','1H','30m','15m','5m','3m','1m'];
+const FTFC_HIGHER = ['6M','3M','1M','1W','1D'];
+function ftfcReadingIncomplete(t){
+  if(!t) return true;
+  if(t.userSet && t.userSet.ftfc) return false;
+  const f = t.ftfc;
+  if(!f || typeof f !== 'object') return true;
+  return FTFC_INTRADAY.every(tf => !f[tf]) || FTFC_HIGHER.some(tf => !f[tf]);
+}
 function alignmentOf(t){
-  if(!t || !t.ftfcConfirmed) return 'none';
+  if(!t) return 'none';
+  if(!t.ftfcConfirmed) return ftfcReadingIncomplete(t) ? 'unmeasured' : 'none';
   if(!t.ftfcDirection || !t.dir) return 'unknown';
   const bullish = t.ftfcDirection === 'bull';
   const long = String(t.dir).toLowerCase() === 'long';
@@ -5713,6 +5734,10 @@ function renderJournal(){
       // trades from before this was stored. Say that, rather than imply
       // a direction that was never worked out.
       ftfcBadge = `<span class="badge win">✅ FTFC ${(t.ftfcTimeframesInRun||[]).join('→')}<br><span style="opacity:.75;">direction not recorded on this trade</span></span>`;
+    } else if(stance === 'unmeasured'){
+      ftfcBadge = t.ftfcRun != null
+        ? `<span class="badge open">FTFC not fully measured — part of the price data was missing</span>`
+        : `<span class="badge open">FTFC not measured yet</span>`;
     } else {
       ftfcBadge = `<span class="badge open">FTFC ${t.ftfcRun||0}/4 — timeframes did not agree</span>`;
     }
@@ -6054,7 +6079,7 @@ function fxCompactForAi(trades){
   return trades.filter(t => t && t.optExit != null).map(t => ({
     date: t.entryDate, closed: fxCloseDate(t), in: t.entryTime || null, out: t.exitTime || null,
     ticker: t.ticker, dir: t.dir, play: t.play || null, combo: t.strat || null,
-    ftfcDirection: t.ftfcDirection || null, ftfcRun: t.ftfcRun ?? null, ftfcAgreed: t.ftfcConfirmed ?? null,
+    ftfcDirection: t.ftfcDirection || null, ftfcRun: t.ftfcRun ?? null, ftfcAgreed: alignmentOf(t) === 'unmeasured' ? null : (t.ftfcConfirmed ?? null),
     realizedRR: t.realizedRR ?? null, rrPlanned: t.rrPlanned ?? null, contracts: t.contracts || 1,
     afterFees: t.pnlNet ?? null, mistakes: Array.isArray(t.mistakes) ? t.mistakes : [],
     rulesFollowed: t.rulesFollowed ?? null, feeling: t.feeling || null,
@@ -6116,7 +6141,9 @@ async function runAnalysis(){
 
   try{
     const r = await fetch(url+'/ai/analyze?key='+encodeURIComponent(appKey()), {
-      method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ trades })
+      // A reading with part of its data missing is sent as "not known",
+      // never as "did not agree" (plan C, 3 Dec 2026). A copy: nothing stored changes.
+      method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ trades: trades.map(t => alignmentOf(t) === 'unmeasured' ? Object.assign({}, t, { ftfcConfirmed: null }) : t) })
     });
     if(!r.ok){ const e = await r.json().catch(()=>({})); throw new Error(e.error || `Server responded with status ${r.status}`); }
     const parsed = await r.json();
```
