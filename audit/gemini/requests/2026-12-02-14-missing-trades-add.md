# Code review: adding the two trades whose sale Schwab dates at midnight

Background: the daily journal check compares his journal with the service's
append-only copy of his Schwab records. Two real trades (bought and sold
the same day, 18 May and 10 Jun) are missing from the journal because
Schwab's record of each SALE carries tradeDate exactly 00:00 New York --
nothing trades at midnight, so it means "time not given" -- and the live
import cannot pair a sale dated before its purchase. The owner approved the
rule (a midnight-dated sale pairs with an unpaired purchase of the same
contract on the same New York day) and steps 1-2 (show them, and a test run
of the exact trades), which are published. This is step 3: a button behind
the Details view that adds them, and one that removes what it added. The
ADD needs the owner's own words before he taps it; publishing the button
adds nothing.

How it adds: only from Schwab's own records (both prices, contracts,
Schwab's own netAmounts for the after-fee money; sale time left blank);
a fixed id from the two Schwab fill ids, so a second tap adds nothing; skips
anything whose fill pair is already in the journal; marked settled with its
catch-up attempts spent (the live service can never send it, so it must
not sit "waiting"); added through commitTradeChanges (fresh read, refuses an
unreadable journal); the daily check runs again at once after either tap.
Remove takes out exactly the trades it marked, nothing else.

Checks (tests/missing-trades-add.js, 12): the trade is exactly the test
run's; every other trade byte-identical; second tap adds nothing; afterwards
the daily check matches Schwab with money compared to the cent on both
contracts; not "stale"; remove restores the journal byte for byte; both in
the change log; the Details box shows the test run and one button.

What to review: any way this could add a duplicate, a wrong amount, or
remove anything other than what it added.

```diff
diff --git a/index.html b/index.html
index 73b6875..496c4e9 100644
--- a/index.html
+++ b/index.html
@@ -7601,6 +7601,8 @@ function toggleTechDetails(){
   if(se){ se.style.display = opening ? 'block' : 'none'; if(opening) renderStepEBox(); }
   const sm = document.getElementById('storageMoveBox');
   if(sm){ sm.style.display = opening ? 'block' : 'none'; if(opening) renderStorageMoveBox().catch(()=>{}); }
+  const mt = document.getElementById('missingTradesBox');
+  if(mt){ mt.style.display = opening ? 'block' : 'none'; if(opening) renderMissingTradesBox(); }
   if(opening){
     refreshTechDetails();
     if(!techTimer) techTimer = setInterval(refreshTechDetails, 5000);
@@ -8243,7 +8245,8 @@ async function renderChecklist(){
      </div>
      <div id="techDetails" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:10.5px; color:var(--text-dim); line-height:1.45; white-space:pre-wrap; word-break:break-word;">${escapeHtml(techText())}</div>
      <div id="stepEBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
-     <div id="storageMoveBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
+     <div id="storageMoveBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
+     <div id="missingTradesBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
   // The daily Schwab check: the stored answer at once, a fresh one if it is
   // more than six hours old.
   drawSchwabCheckLine();
@@ -8515,6 +8518,83 @@ function midnightTradeText(m){
   if(!t) return `${m.occ} ${m.date}: not built (${m.note})`;
   return Object.entries(t).map(([k, v]) => `${k} ${v == null ? 'not known' : Array.isArray(v) ? v.join('/') : v}`).join(' · ');
 }
+// STEP 3 OF THE MISSING TRADES PLAN: adding them (owner, 1 Dec 2026, plan
+// steps 1-2 authorized; this step needs his own words, then his tap). Only
+// the trades the daily Schwab check reports as missing because Schwab dates
+// the sale at midnight, built ONLY from Schwab's own records (both prices,
+// contracts, Schwab's own amounts); the sale time is left blank. Each
+// carries its two Schwab fill numbers, so the duplicate guards apply, and a
+// fixed id made from them, so a second tap adds nothing. Added through
+// commitTradeChanges (a fresh read; never onto an unreadable journal).
+const MIDNIGHT_ADDED_BY = 'missing-trades-step3';
+function midnightTradeId(m){ return 'ledger-' + m.buyFill + '-' + m.sellFill; }
+function missingTradesToAdd(){
+  const r = readSchwabCheck();
+  if(!r || !r.ok) return { reason: 'the daily Schwab check has no answer yet' };
+  const list = (r.result.midnightMissing || []).map(m => ({ m, t: midnightTradeFor(m) }));
+  const have = new Set(loadTrades().map(t => String(t.id)));
+  const pairs = new Set(loadTrades().map(t => (t.fills || []).join('+')));
+  return { items: list.map(({ m, t }) => {
+    if(!t) return { m, skip: m.note || 'Schwab\'s amount on it is not this trade\'s alone' };
+    const id = midnightTradeId(m);
+    if(have.has(id) || pairs.has(m.buyFill + '+' + m.sellFill)) return { m, skip: 'already in your journal' };
+    return { m, trade: Object.assign({ id, source: 'schwab-auto', addedBy: MIDNIGHT_ADDED_BY, addedAt: new Date().toISOString(),
+      // The live service can never send this trade (its pairing cannot pair a
+      // sale dated before its purchase), so it must not wait on a catch-up
+      // that cannot come: it is complete as Schwab recorded it.
+      entryTimestamp: null, exitTimestamp: null, settled: true, fillAttempts: MAX_FILL_ATTEMPTS, notes: '',
+      saleTimeNote: 'Schwab dates this sale at midnight, so the time it happened is not known.' }, t) };
+  }) };
+}
+function addMissingTrades(){
+  const plan = missingTradesToAdd();
+  if(plan.reason) return { ok: false, reason: plan.reason };
+  const adding = plan.items.filter(i => i.trade).map(i => i.trade);
+  if(!adding.length) return { ok: true, added: 0, reason: 'nothing to add' };
+  const r = commitTradeChanges([], adding);
+  noteProblem('missingTrades', r.ok ? `added ${r.added} missing trade(s): ${adding.map(t => t.id).join(', ')}` : 'not added: ' + (r.reason || 'the save was refused'));
+  return r;
+}
+function removeAddedMissingTrades(){
+  const jk = journalKey();
+  if(!jk) return { ok: false, reason: 'the journal is not open yet' };
+  let fresh;
+  try{ fresh = JSON.parse(localStorage.getItem(jk) || '[]'); if(!Array.isArray(fresh)) throw new Error('not a list'); }
+  catch(e){ return { ok: false, reason: 'the journal could not be read, so nothing was removed' }; }
+  const keep = fresh.filter(t => !(t && t.addedBy === MIDNIGHT_ADDED_BY));
+  const n = fresh.length - keep.length;
+  if(!n) return { ok: true, removed: 0 };
+  const w = saveTrades(keep);
+  noteProblem('missingTrades', w.ok ? `removed the ${n} trade(s) added for the midnight-dated sales` : 'not removed: ' + w.reason);
+  return Object.assign({ removed: w.ok ? n : 0 }, w);
+}
+// After either tap the daily Schwab check runs again at once, so the Checks
+// line never goes on describing the journal as it was before the tap.
+async function missingTradesTap(which){
+  const r = which === 'add' ? addMissingTrades() : removeAddedMissingTrades();
+  const said = r.ok ? (which === 'add' ? `Added ${r.added || 0}.` : `Removed ${r.removed || 0}.`) : (which === 'add' ? 'Not added: ' : 'Not removed: ') + (r.reason || 'the save was refused');
+  try{ await runSchwabCheck(); }catch(e){}
+  try{ drawSchwabCheckLine(); }catch(e){}
+  renderMissingTradesBox(said);
+  return r;
+}
+function renderMissingTradesBox(message){
+  const box = document.getElementById('missingTradesBox');
+  if(!box) return;
+  const plan = missingTradesToAdd();
+  const added = loadTrades().filter(t => t && t.addedBy === MIDNIGHT_ADDED_BY);
+  const toAdd = plan.items ? plan.items.filter(i => i.trade) : [];
+  if(!toAdd.length && !added.length && !message){ box.style.display = 'none'; return; }
+  const last = readProblem('missingTrades');
+  box.innerHTML = `<div style="font-weight:600; color:var(--text);">Missing trades (Schwab dates the sale at midnight)</div>
+    ${toAdd.map(i => `<div style="margin-top:4px;">${escapeHtml(midnightTradeText(i.m))}</div>`).join('')}
+    ${added.length ? `<div style="margin-top:4px;">Added earlier: ${added.length} (${added.map(t => escapeHtml(t.ticker + ' ' + t.entryDate)).join(', ')})</div>` : ''}
+    ${toAdd.length ? `<button class="secondary" style="margin-top:8px;" onclick="missingTradesTap('add')">Add the ${toAdd.length} missing trade${toAdd.length === 1 ? '' : 's'}</button>` : ''}
+    ${added.length ? `<button class="secondary" style="margin-top:6px;" onclick="missingTradesTap('remove')">Remove the ${added.length} added trade${added.length === 1 ? '' : 's'}</button>` : ''}
+    ${message ? `<div style="margin-top:6px; color:var(--text);">${escapeHtml(message)}</div>` : ''}
+    ${last ? `<div style="margin-top:4px;">Last: ${escapeHtml(last.text)}</div>` : ''}`;
+  box.style.display = 'block';
+}
 function schwabCheckLineFrom(r){
   if(!r) return 'Schwab check: not checked yet';
   if(!r.ok) return 'Schwab check: not checked — ' + r.why;
```
