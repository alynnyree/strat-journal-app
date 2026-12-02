# Code review (second pass): adding the two midnight-dated trades

Your first pass (2026-12-02-14) blocked on: a null entry in the journal made
missingTradesToAdd throw (`t.id` on null) and the Details view stop drawing.
Fixed: the journal is filtered to real objects first; the Details box is
drawn inside its own try with a plain message if it ever fails. Your notes
2 and 3 are also fixed: the same trade listed twice is added once, and a
record without both fill numbers is never added (shown as "Not added" with
the reason). Note 1 (remove uses saveTrades after its own fresh read):
kept, because removal must take out only trades carrying its own marker
and saveTrades is the single write path that also feeds the change log.
New checks S10-S12 (null entry, listed twice, missing fill); 15 pass.

```diff
diff --git a/index.html b/index.html
index 73b6875..77dfdc9 100644
--- a/index.html
+++ b/index.html
@@ -7601,6 +7601,8 @@ function toggleTechDetails(){
   if(se){ se.style.display = opening ? 'block' : 'none'; if(opening) renderStepEBox(); }
   const sm = document.getElementById('storageMoveBox');
   if(sm){ sm.style.display = opening ? 'block' : 'none'; if(opening) renderStorageMoveBox().catch(()=>{}); }
+  const mt = document.getElementById('missingTradesBox');
+  if(mt){ mt.style.display = opening ? 'block' : 'none'; if(opening){ try{ renderMissingTradesBox(); }catch(e){ mt.textContent = 'The missing trades could not be shown: ' + ((e && e.message) || e); } } }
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
@@ -8515,6 +8518,92 @@ function midnightTradeText(m){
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
+  // An empty entry in the journal must not stop this (Gemini, 2 Dec 2026:
+  // `t.id` on a null entry threw and the Details view stopped drawing).
+  const journal = loadTrades().filter(t => t && typeof t === 'object');
+  const have = new Set(journal.map(t => String(t.id)));
+  const pairs = new Set(journal.map(t => (Array.isArray(t.fills) ? t.fills : []).join('+')));
+  const seen = new Set();
+  return { items: list.map(({ m, t }) => {
+    if(!m || !m.buyFill || !m.sellFill) return { m, skip: 'it does not carry both Schwab fill numbers' };
+    if(!t) return { m, skip: m.note || 'Schwab\'s amount on it is not this trade\'s alone' };
+    const id = midnightTradeId(m);
+    if(have.has(id) || pairs.has(m.buyFill + '+' + m.sellFill)) return { m, skip: 'already in your journal' };
+    if(seen.has(id)) return { m, skip: 'listed twice; added once' };
+    seen.add(id);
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
+  const skipped = plan.items ? plan.items.filter(i => i.skip && i.skip !== 'already in your journal') : [];
+  if(!toAdd.length && !added.length && !message){ box.style.display = 'none'; return; }
+  const last = readProblem('missingTrades');
+  box.innerHTML = `<div style="font-weight:600; color:var(--text);">Missing trades (Schwab dates the sale at midnight)</div>
+    ${toAdd.map(i => `<div style="margin-top:4px;">${escapeHtml(midnightTradeText(i.m))}</div>`).join('')}
+    ${skipped.map(i => `<div style="margin-top:4px;">Not added: ${escapeHtml((i.m && i.m.occ) || '?')} — ${escapeHtml(i.skip)}</div>`).join('')}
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
