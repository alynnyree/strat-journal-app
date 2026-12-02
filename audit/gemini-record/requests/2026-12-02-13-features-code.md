# Code review: the eight features, the AI analyst fix, the change log

You passed the plan (2026-12-02-12-features-plan.md). This is the code as
built, for the same questions: anything that shows a wrong number,
overwrites something he entered, or loses/duplicates a trade or a log
entry. Differences from the plan:
- The review chips (mistakes/rules/feeling) sit in a "Review" panel on each
  journal card; saving goes through commitTradeChanges (fresh read, only the
  changed fields, refuses to write onto an unreadable journal).
- The change log is worked out INSIDE saveTrades (the one place every
  journal write passes through), compared with the stored journal a moment
  before, and queued only if the write lands. The outbox is re-read before
  removing sent entries, so entries queued meanwhile are kept.
- One fresh re-measure (REMEASURE_GEN 2) for trades whose earlier
  re-measures came back missing day/week/month (the service fix you passed).
Checks: app tests/journal-features.js 34 (hand-computed totals including
closing order and drawdown; review saves leave every other field
byte-identical; log entries for change/add/remove; outbox survives an
unreachable service); service journal-log 7 (real Redis: resend not stored
twice, different content never rewrites, bad entries refused, no delete
paths), ai-ask-and-analysis 14 (prompt receives pnlNet, never pnlDollar;
answers at once and is collected; failures in their own words).

## App diff (index.html, against the Step 1 branch it builds on)
```diff
diff --git a/index.html b/index.html
index 368785b..73b6875 100644
--- a/index.html
+++ b/index.html
@@ -747,6 +747,13 @@
       <div id="classifyRow" style="margin-top:10px;"></div>
     </div>
 
+    <!-- The eight features he chose on 2 Dec 2026 ("All 8"). -->
+    <div class="card" style="margin-top:14px;"><h3>Calendar</h3><div id="fxCalendar"></div></div>
+    <div class="card" style="margin-top:14px;"><h3>Money Over Time</h3><div id="fxEquity"></div></div>
+    <div class="card" style="margin-top:14px;"><h3>Key Numbers</h3><div id="fxKeyNumbers"></div></div>
+    <div class="card" style="margin-top:14px;"><h3>Mistakes, Rules &amp; Feelings</h3><div id="fxBreakdown"></div></div>
+    <div class="card" style="margin-top:14px;"><h3>Daily Notes</h3><div id="fxNotes"></div></div>
+
     <div class="card">
       <h3>Recent Trades</h3>
       <div id="recentTrades"><div class="empty">No trades logged yet. Tap "New" below to add your first one.</div></div>
@@ -1133,6 +1140,13 @@
 
   <!-- AI ANALYST -->
   <div class="view" id="view-ai">
+    <div class="card">
+      <h3>Ask About Your Journal</h3>
+      <div style="font-size:12.5px; color:var(--text-dim); margin-bottom:8px; line-height:1.5;">Ask anything about your own trades, for example "which play loses me the most on Mondays?" The answer comes only from your journal.</div>
+      <textarea id="fxAskBox" placeholder="Your question..."></textarea>
+      <button class="primary" onclick="fxAsk()">Ask</button>
+      <div id="fxAskAnswer" style="margin-top:10px; font-size:13px; line-height:1.55;"></div>
+    </div>
     <div class="card">
       <h3>Backtest</h3>
       <div style="font-size:12.5px; color:var(--text-dim); margin-bottom:12px; line-height:1.5;">
@@ -1453,9 +1467,15 @@ function saveTrades(t){
     noteProblem('saving', reason);
     return { ok:false, reason, blocked:true };
   }
+  // What this save changes, worked out BEFORE it is written and kept only if
+  // the write lands (the permanent change log, audit process 30 Nov 2026).
+  // Its own catch: the log can never stop the journal saving.
+  let logEntries = null;
+  try{ logEntries = journalChangesFor(localStorage.getItem(k), t); }catch(e){ noteProblem('changeLog', 'what changed could not be worked out: ' + ((e && e.message) || e)); }
   try{
     localStorage.setItem(k, JSON.stringify(t));
     roomRefusedAt = null;
+    if(logEntries && logEntries.length) queueChangeLog(logEntries);
     return { ok:true, reason:null };
   }catch(e){
     const full = e && (e.name === 'QuotaExceededError'
@@ -1469,6 +1489,85 @@ function saveTrades(t){
   }
 }
 
+// THE PERMANENT CHANGE LOG (owner's audit process, 30 Nov 2026: "every
+// addition, change or removal to his journal is recorded permanently on the
+// service"). Each save is compared with the journal as stored a moment
+// before; every trade added, removed or changed becomes one entry with its
+// own id, kept in a small outbox on the phone until the service says it has
+// it (the service stores each id once, so a resend is never a duplicate).
+// Pictures, replay bars and drawings are not copied into the log, only that
+// they changed.
+const CHANGE_OUTBOX = 'strat_change_outbox';
+const LOG_ONLY_THAT_IT_CHANGED = new Set(['replayData', 'chartDrawings', 'shotEntry', 'shotMid', 'shotExit', 'video']);
+function logValue(k, v){
+  if(LOG_ONLY_THAT_IT_CHANGED.has(k)) return v == null ? null : '(kept, not copied into the log)';
+  if(typeof v === 'string' && v.length > 2000) return v.slice(0, 2000) + '…';
+  return v === undefined ? null : v;
+}
+function newLogId(){
+  const b = new Uint8Array(8); (window.crypto || crypto).getRandomValues(b);
+  return 'c' + Date.now().toString(36) + '-' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
+}
+function journalChangesFor(oldText, newList){
+  let old = [];
+  try{ old = JSON.parse(oldText || '[]'); if(!Array.isArray(old)) old = []; }catch(e){ old = []; }
+  const at = new Date().toISOString(), out = [];
+  const before = new Map(old.map(x => [String(x && x.id), x]));
+  const after = new Map((newList || []).map(x => [String(x && x.id), x]));
+  for(const [id, t] of after){
+    const o = before.get(id);
+    if(!o){ out.push({ id: newLogId(), at, kind: 'added', tradeId: id, changes: Object.fromEntries(Object.keys(t).map(k => [k, { before: null, after: logValue(k, t[k]) }])) }); continue; }
+    const changes = {};
+    for(const k of new Set(Object.keys(o).concat(Object.keys(t)))){
+      if(JSON.stringify(o[k]) !== JSON.stringify(t[k])) changes[k] = { before: logValue(k, o[k]), after: logValue(k, t[k]) };
+    }
+    if(Object.keys(changes).length) out.push({ id: newLogId(), at, kind: 'changed', tradeId: id, changes });
+  }
+  for(const [id, o] of before) if(!after.has(id)) out.push({ id: newLogId(), at, kind: 'removed', tradeId: id,
+    changes: Object.fromEntries(Object.keys(o).map(k => [k, { before: logValue(k, o[k]), after: null }])) });
+  return out;
+}
+function readChangeOutbox(){ try{ const l = JSON.parse(localStorage.getItem(CHANGE_OUTBOX) || '[]'); return Array.isArray(l) ? l : []; }catch(e){ return []; } }
+function queueChangeLog(entries){
+  try{ localStorage.setItem(CHANGE_OUTBOX, JSON.stringify(readChangeOutbox().concat(entries))); }
+  catch(e){ noteProblem('changeLog', `${entries.length} change(s) could not be kept for the log: there is no room on this phone`); return; }
+  flushChangeLog().catch(() => {});
+}
+let changeLogSending = false;
+async function flushChangeLog(){
+  const url = backendUrl();
+  if(!url || changeLogSending) return;
+  const box = readChangeOutbox();
+  if(!box.length) return;
+  changeLogSending = true;
+  try{
+    const batch = box.slice(0, 100);
+    let r;
+    try{ r = await fetch(url + '/api/journal-log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entries: batch }) }); }
+    catch(e){ noteProblem('changeLog', `could not reach the service to record ${box.length} change(s); they are kept and sent later`); return; }
+    if(r.status === 404){ noteProblem('changeLog', `the service is an older build without the change log; ${box.length} change(s) are kept and sent later`); return; }
+    const j = await r.json().catch(() => null);
+    if(!r.ok || !j){ noteProblem('changeLog', `the service could not record the changes (${r.status}${j && j.error ? ': ' + j.error : ''}); they are kept`); return; }
+    const done = new Set([].concat(j.accepted || [], j.already || []));
+    for(const x of (j.refused || [])) noteProblem('changeLog', `the service refused a change entry (${x.why}); it is kept on the phone`);
+    // Read fresh: entries queued while this was sending stay.
+    const left = readChangeOutbox().filter(e => !done.has(e.id));
+    try{ localStorage.setItem(CHANGE_OUTBOX, JSON.stringify(left)); }catch(e){}
+    lastChangeLogSent = { at: Date.now(), sent: done.size, left: left.length };
+    // Anything queued while this was sending goes next -- AFTER this send
+    // has let go (calling it from in here found "already sending" and
+    // stopped, so later changes waited up to a minute).
+    if(left.length && done.size) setTimeout(() => flushChangeLog().catch(() => {}), 0);
+  }finally{ changeLogSending = false; }
+}
+let lastChangeLogSent = null;
+function changeLogLine(){
+  const box = readChangeOutbox(), p = readProblem('changeLog');
+  return `change log: ${box.length} waiting to be sent`
+    + (lastChangeLogSent ? ` · last sent ${lastChangeLogSent.sent} at ${new Date(lastChangeLogSent.at).toLocaleString()}` : '')
+    + (p ? ` · last problem: ${p.text} (${new Date(p.at).toLocaleString()})` : '');
+}
+
 // A JOB THAT WAITS MUST SAVE INTO THE JOURNAL AS IT IS NOW, NOT AS IT WAS.
 //
 // Measured 2026-09-30, on his own phone and then in a real browser. He tapped
@@ -4915,6 +5014,8 @@ function renderDashboard(){
   refreshSchwabReminder().catch(()=>{});
   refreshPurchasesWaiting().catch(()=>{});
   try{ drawStorageWarning(); }catch(e){}
+  // The eight features (2 Dec 2026). Their own attempt and their own catch.
+  try{ fxRenderHome(); }catch(e){}
   // Newest first, by when each trade CLOSED — the same order the Journal
   // uses. This was `loadTrades()` with no sort at all, which is not an
   // order, it is the order things happen to sit in storage. Imports add at
@@ -5654,9 +5755,11 @@ function renderJournal(){
       <div class="tc-actions">
         ${((t.replayData && t.replayData.candles) || []).length ? `<button class="tc-replay" onclick="openReplayById('${t.id}')">▶ Replay</button>` : ''}
         ${(t.video && t.video.r2Key) ? `<button class="tc-video" onclick="openVideoById('${t.id}')">▶ Recording</button>` : ''}
+        ${t.optExit != null ? `<button onclick="fxToggleReviewPanel(this)">☰ Review</button>` : ''}
         <button onclick="editTrade('${t.id}')">✎ Edit</button>
         <button class="tc-del" onclick="deleteTrade('${t.id}')">🗑 Delete</button>
       </div>
+      ${t.optExit != null ? `<div class="fx-review-wrap" style="display:none;">${fxReviewHtml(t)}</div>` : ''}
     </div>`;
   }).join('');
 }
@@ -5666,6 +5769,315 @@ function openReplayById(id){
   if(trade) openReplay(trade);
 }
 
+// ===== JOURNAL FEATURES (owner, 2 Dec 2026: "All 8") =====================
+// From a review of other journal apps (TradeZella, TraderSync, Edgewonk,
+// Tradervue). Every figure here is worked out on screen from the after-fee
+// profit Schwab's own amounts give (pnlNet, checked daily against the broker
+// ledger). A trade whose pnlNet is not known is LEFT OUT and counted, never
+// treated as $0. The before-fee figure is never mixed in.
+const FX_MISTAKES = [['early', 'Entered early'], ['late', 'Entered late'], ['exitEarly', 'Exited early'],
+  ['heldLong', 'Held too long'], ['noSetup', 'No setup'], ['tooBig', 'Too big'], ['movedStop', 'Moved stop']];
+const FX_FEELINGS = [['calm', 'Calm'], ['confident', 'Confident'], ['rushed', 'Rushed'], ['frustrated', 'Frustrated'], ['fomo', 'Fear of missing out']];
+const FX_NOTES_KEY = 'strat_daily_notes';
+const fxNet = t => (t && t.pnlNet != null && Number.isFinite(Number(t.pnlNet))) ? Math.round(Number(t.pnlNet) * 100) : null;
+const fxMoney = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toFixed(2);
+const fxColour = c => c > 0 ? 'var(--bull)' : c < 0 ? 'var(--bear)' : 'var(--text-dim)';
+const fxCloseDate = t => t.exitDate || t.entryDate || null;
+const fxCloseKey = t => `${fxCloseDate(t) || ''} ${t.exitTime || t.entryTime || ''} ${String(t.id)}`;
+// Closed trades split into those with a known after-fee figure and the rest.
+function fxClosed(trades){
+  const all = (trades || []).filter(t => t && t.optExit != null);
+  const known = all.filter(t => fxNet(t) != null).sort((a, b) => fxCloseKey(a) < fxCloseKey(b) ? -1 : fxCloseKey(a) > fxCloseKey(b) ? 1 : 0);
+  return { all, known, unknown: all.length - known.length };
+}
+// "won 9 of 20 (45%) · $123.45" -- never a bare percentage.
+function fxWonLine(list){
+  const w = list.filter(t => fxNet(t) > 0).length;
+  const tot = list.reduce((s, t) => s + fxNet(t), 0);
+  return `won ${w} of ${list.length} (${list.length ? Math.round(100 * w / list.length) : 0}%) · <span style="color:${fxColour(tot)}">${fxMoney(tot)}</span>`;
+}
+function fxLeftOut(unknown){
+  return unknown ? `<div style="font-size:11px; color:var(--text-dim); margin-top:6px;">${unknown} closed trade${unknown === 1 ? '' : 's'} left out: the money after fees is not known yet.</div>` : '';
+}
+function fxRows(groups){
+  return groups.map(([label, list]) => `<div style="display:flex; justify-content:space-between; gap:8px; font-size:12.5px; padding:4px 0; border-bottom:1px solid var(--border);">
+    <span>${escapeHtml(label)}</span><span class="num">${list.length ? fxWonLine(list) : '<span style="color:var(--text-dim)">no trades yet</span>'}</span></div>`).join('');
+}
+
+// ---- 1. Calendar -----------------------------------------------------------
+let fxCalMonth = null, fxCalDay = null;
+function fxDayTotals(known){
+  const m = new Map();
+  for(const t of known){ const d = fxCloseDate(t); if(!d) continue; const e = m.get(d) || { cents: 0, trades: [] }; e.cents += fxNet(t); e.trades.push(t); m.set(d, e); }
+  return m;
+}
+function fxMonthShift(ym, n){ const [y, mo] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); }
+function fxCalendarHtml(trades){
+  const { known, unknown } = fxClosed(trades);
+  const days = fxDayTotals(known);
+  if(!fxCalMonth){
+    const last = known.length ? fxCloseDate(known[known.length - 1]) : null;
+    fxCalMonth = (last || new Date().toISOString()).slice(0, 7);
+  }
+  const [y, mo] = fxCalMonth.split('-').map(Number);
+  const first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
+  const nDays = new Date(Date.UTC(y, mo, 0)).getUTCDate();
+  const name = new Date(Date.UTC(y, mo - 1, 15)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
+  let monthCents = 0, monthTrades = 0;
+  const cells = [];
+  for(let i = 0; i < first; i++) cells.push('<div></div>');
+  for(let d = 1; d <= nDays; d++){
+    const key = `${fxCalMonth}-${String(d).padStart(2, '0')}`;
+    const e = days.get(key);
+    if(e){ monthCents += e.cents; monthTrades += e.trades.length; }
+    const sel = fxCalDay === key ? 'outline:1px solid var(--gold);' : '';
+    cells.push(`<div onclick="fxPickDay('${key}')" style="cursor:${e ? 'pointer' : 'default'}; ${sel} border-radius:6px; padding:3px 2px; min-height:38px; background:${e ? (e.cents > 0 ? 'var(--bull-dim)' : e.cents < 0 ? 'var(--bear-dim)' : 'var(--panel)') : 'transparent'};">
+      <div style="font-size:10px; color:var(--text-dim);">${d}</div>
+      ${e ? `<div class="num" style="font-size:9.5px; color:${fxColour(e.cents)};">${fxMoney(e.cents).replace('.00', '')}</div>` : ''}</div>`);
+  }
+  const picked = fxCalDay && days.get(fxCalDay);
+  return `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
+      <button class="secondary" style="margin:0; width:auto; padding:4px 10px;" onclick="fxCalMove(-1)">‹</button>
+      <div style="font-size:13px;">${name} · <span class="num" style="color:${fxColour(monthCents)}">${fxMoney(monthCents)}</span> <span style="color:var(--text-dim); font-size:11px;">(${monthTrades} trade${monthTrades === 1 ? '' : 's'})</span></div>
+      <button class="secondary" style="margin:0; width:auto; padding:4px 10px;" onclick="fxCalMove(1)">›</button></div>
+    <div style="display:grid; grid-template-columns:repeat(7,1fr); gap:3px; text-align:center;">
+      ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<div style="font-size:10px; color:var(--text-dim);">${x}</div>`).join('')}${cells.join('')}</div>
+    ${picked ? `<div style="margin-top:10px; font-size:12px;"><b>${fxCalDay}</b> · <span style="color:${fxColour(picked.cents)}">${fxMoney(picked.cents)}</span>${picked.trades.map(t =>
+      `<div style="padding:3px 0; border-bottom:1px solid var(--border);">${escapeHtml(t.ticker || '?')} ${escapeHtml(t.dir || '')} ${escapeHtml(t.entryTime || '')}→${escapeHtml(t.exitTime || '')} · <span class="num" style="color:${fxColour(fxNet(t))}">${fxMoney(fxNet(t))}</span>${t.play ? ' · ' + escapeHtml(t.play) : ''}</div>`).join('')}</div>` : ''}
+    ${fxLeftOut(unknown)}`;
+}
+function fxCalMove(n){ fxCalMonth = fxMonthShift(fxCalMonth, n); fxCalDay = null; fxRenderHome(); }
+function fxPickDay(key){ fxCalDay = fxCalDay === key ? null : key; fxRenderHome(); }
+
+// ---- 2. Money over time ------------------------------------------------------
+// The running after-fee total in closing order, and the largest drop from a
+// high point (peak to the lowest point after it).
+function fxEquity(known){
+  let run = 0, peak = 0, peakAt = null, dd = { cents: 0, from: null, to: null };
+  const pts = [{ cents: 0, t: null }];
+  for(const t of known){
+    run += fxNet(t);
+    pts.push({ cents: run, t });
+    if(run > peak){ peak = run; peakAt = t; }
+    if(peak - run > dd.cents) dd = { cents: peak - run, from: peakAt, to: t };
+  }
+  return { pts, total: run, dd };
+}
+function fxEquityHtml(trades){
+  const { known, unknown } = fxClosed(trades);
+  if(!known.length) return '<div class="empty">Once trades close, your running total after fees shows here.</div>';
+  const { pts, total, dd } = fxEquity(known);
+  const W = 320, H = 120, P = 6;
+  const vals = pts.map(p => p.cents), lo = Math.min(...vals), hi = Math.max(...vals), span = (hi - lo) || 1;
+  const x = i => P + (W - 2 * P) * (pts.length === 1 ? 0 : i / (pts.length - 1));
+  const yv = c => H - P - (H - 2 * P) * (c - lo) / span;
+  const line = pts.map((p, i) => `${x(i).toFixed(1)},${yv(p.cents).toFixed(1)}`).join(' ');
+  const zero = yv(0);
+  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img" aria-label="Running total after fees">
+      <line x1="${P}" x2="${W - P}" y1="${zero}" y2="${zero}" stroke="var(--border)" stroke-dasharray="3 3"/>
+      <polyline points="${line}" fill="none" stroke="${total >= 0 ? 'var(--bull)' : 'var(--bear)'}" stroke-width="2"/></svg>
+    <div style="font-size:12.5px; margin-top:6px;">Running total after fees: <span class="num" style="color:${fxColour(total)}">${fxMoney(total)}</span> over ${known.length} trade${known.length === 1 ? '' : 's'}.</div>
+    <div style="font-size:12.5px; margin-top:2px;">Biggest drop from a high point: ${dd.cents ? `<span class="num" style="color:var(--bear)">${fxMoney(-dd.cents)}</span>${dd.from ? ' from ' + escapeHtml(fxCloseDate(dd.from) || '') : ' from the start'} to ${escapeHtml(fxCloseDate(dd.to) || '')}` : 'none yet'}.</div>
+    ${fxLeftOut(unknown)}`;
+}
+
+// ---- 3. Key numbers ------------------------------------------------------------
+const FX_TIME_BUCKETS = [['9:30–10:00', 570, 600], ['10:00–11:00', 600, 660], ['11:00–12:00', 660, 720], ['12:00–2:00', 720, 840], ['2:00–4:00', 840, 960]];
+function fxMinutes(hhmm){ const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
+function fxKeyNumbers(known){
+  const wins = known.filter(t => fxNet(t) > 0), losses = known.filter(t => fxNet(t) < 0);
+  const won = wins.reduce((s, t) => s + fxNet(t), 0), lost = losses.reduce((s, t) => s + fxNet(t), 0);
+  const days = [...fxDayTotals(known).entries()];
+  const best = days.length ? days.reduce((a, b) => b[1].cents > a[1].cents ? b : a) : null;
+  const worst = days.length ? days.reduce((a, b) => b[1].cents < a[1].cents ? b : a) : null;
+  return {
+    average: known.length ? Math.round(known.reduce((s, t) => s + fxNet(t), 0) / known.length) : null,
+    profitFactor: losses.length ? won / Math.abs(lost) : null, wins: wins.length, losses: losses.length,
+    best, worst,
+  };
+}
+function fxKeyNumbersHtml(trades){
+  const { known, unknown } = fxClosed(trades);
+  if(!known.length) return '<div class="empty">Once trades close, the key numbers show here.</div>';
+  const k = fxKeyNumbers(known);
+  const pf = k.profitFactor == null ? 'no losing trades yet' : `for every $1 lost, $${k.profitFactor.toFixed(2)} won`;
+  const byTime = FX_TIME_BUCKETS.map(([label, a, b]) => [label, known.filter(t => { const m = fxMinutes(t.entryTime); return m != null && m >= a && m < b; })]);
+  const noTime = known.filter(t => { const m = fxMinutes(t.entryTime); return m == null || m < 570 || m >= 960; });
+  if(noTime.length) byTime.push(['Time not known / outside 9:30–4', noTime]);
+  const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
+  const byDay = WD.map((w, i) => [w, known.filter(t => t.entryDate && new Date(t.entryDate + 'T12:00:00Z').getUTCDay() === i + 1)]);
+  return `<div style="font-size:12.5px; line-height:1.6;">
+      Average trade after fees: <span class="num" style="color:${fxColour(k.average)}">${fxMoney(k.average)}</span><br>
+      Wins against losses: ${pf}<br>
+      Best day: ${k.best ? `${escapeHtml(k.best[0])} <span class="num" style="color:${fxColour(k.best[1].cents)}">${fxMoney(k.best[1].cents)}</span>` : '—'} ·
+      Worst day: ${k.worst ? `${escapeHtml(k.worst[0])} <span class="num" style="color:${fxColour(k.worst[1].cents)}">${fxMoney(k.worst[1].cents)}</span>` : '—'}</div>
+    <div style="margin-top:10px; font-size:11px; color:var(--text-dim);">By time you got in (New York)</div>${fxRows(byTime)}
+    <div style="margin-top:10px; font-size:11px; color:var(--text-dim);">By day of the week</div>${fxRows(byDay)}
+    <div style="font-size:11px; color:var(--text-dim); margin-top:6px;">Each line is its own group, so they do not add up to 100%.</div>
+    ${fxLeftOut(unknown)}`;
+}
+
+// ---- 4, 5, 6. Your review of a trade ----------------------------------------
+// His answers only; nothing machine-written ever sets these. Saved through
+// commitTradeChanges, which writes ONLY the changed field onto the journal as
+// it is at that moment and refuses to write onto one it cannot read.
+function fxReviewHtml(t){
+  const id = String(t.id).replace(/'/g, '');
+  const mine = Array.isArray(t.mistakes) ? t.mistakes : [];
+  const chip = (on, label, call) => `<span onclick="${call}" style="display:inline-block; margin:2px 4px 2px 0; padding:3px 8px; border-radius:12px; font-size:11.5px; cursor:pointer; border:1px solid ${on ? 'var(--gold)' : 'var(--border)'}; color:${on ? 'var(--gold-lite)' : 'var(--text-dim)'};">${escapeHtml(label)}</span>`;
+  return `<div class="fx-review" style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border);">
+    <div style="font-size:11px; color:var(--text-dim);">Mistakes (tap any that applied)</div>
+    ${FX_MISTAKES.map(([k, l]) => chip(mine.includes(k), l, `fxToggleMistake('${id}','${k}')`)).join('')}
+    <div style="font-size:11px; color:var(--text-dim); margin-top:6px;">Did you follow your play's rules?</div>
+    ${chip(t.rulesFollowed === true, 'Yes', `fxSetRules('${id}',true)`)}${chip(t.rulesFollowed === false, 'No', `fxSetRules('${id}',false)`)}
+    <div style="font-size:11px; color:var(--text-dim); margin-top:6px;">How did you feel?</div>
+    ${FX_FEELINGS.map(([k, l]) => chip(t.feeling === k, l, `fxSetFeeling('${id}','${k}')`)).join('')}
+    <div class="fx-review-msg" style="font-size:11px; color:var(--bear); margin-top:4px;"></div></div>`;
+}
+function fxSaveReview(id, change){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  if(!t) return { ok: false, reason: 'That trade is no longer in the journal.' };
+  const before = snapshotTrade(t);
+  const after = Object.assign(snapshotTrade(t), change);
+  for(const k of Object.keys(change)) if(change[k] === undefined) delete after[k];
+  const r = commitTradeChanges([{ before, after }], []);
+  if(r && r.ok === false){ try{ alert(r.reason || 'That could not be saved.'); }catch(e){} return r; }
+  try{ renderJournal(); }catch(e){}
+  try{ fxRenderHome(); }catch(e){}
+  return r;
+}
+function fxToggleMistake(id, key){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  if(!t) return;
+  const cur = Array.isArray(t.mistakes) ? t.mistakes.slice() : [];
+  const next = cur.includes(key) ? cur.filter(k => k !== key) : cur.concat([key]);
+  return fxSaveReview(id, { mistakes: next.length ? next : undefined });
+}
+function fxSetRules(id, val){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  if(!t) return;
+  return fxSaveReview(id, { rulesFollowed: t.rulesFollowed === val ? undefined : val });
+}
+function fxSetFeeling(id, key){
+  const t = loadTrades().find(x => String(x.id) === String(id));
+  if(!t) return;
+  return fxSaveReview(id, { feeling: t.feeling === key ? undefined : key });
+}
+function fxToggleReviewPanel(btn){
+  const card = btn.closest('.trade-card');
+  const panel = card && card.querySelector('.fx-review-wrap');
+  if(panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
+}
+function fxBreakdownHtml(trades){
+  const { known, unknown } = fxClosed(trades);
+  if(!known.length) return '<div class="empty">Once trades close and you review them, this shows what each habit costs.</div>';
+  const mistakes = FX_MISTAKES.map(([k, l]) => [l, known.filter(t => Array.isArray(t.mistakes) && t.mistakes.includes(k))]);
+  mistakes.push(['No mistake tagged', known.filter(t => !Array.isArray(t.mistakes) || !t.mistakes.length)]);
+  const rules = [['Followed your rules', known.filter(t => t.rulesFollowed === true)], ['Did not follow them', known.filter(t => t.rulesFollowed === false)], ['Not answered', known.filter(t => t.rulesFollowed !== true && t.rulesFollowed !== false)]];
+  const feel = FX_FEELINGS.map(([k, l]) => [l, known.filter(t => t.feeling === k)]);
+  feel.push(['Not answered', known.filter(t => !FX_FEELINGS.some(([k]) => k === t.feeling))]);
+  return `<div style="font-size:11px; color:var(--text-dim);">What each mistake cost (a trade can carry more than one)</div>${fxRows(mistakes)}
+    <div style="margin-top:10px; font-size:11px; color:var(--text-dim);">Following your rules</div>${fxRows(rules)}
+    <div style="margin-top:10px; font-size:11px; color:var(--text-dim);">How you felt</div>${fxRows(feel)}
+    <div style="font-size:11px; color:var(--text-dim); margin-top:6px;">Tag a trade with "Review" on its card in the Journal.</div>
+    ${fxLeftOut(unknown)}`;
+}
+
+// ---- 7. Daily notes -------------------------------------------------------------
+const FX_NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
+function fxToday(){ return FX_NY.format(new Date()); }
+function fxReadNotes(){ try{ const n = JSON.parse(localStorage.getItem(FX_NOTES_KEY) || '{}'); return n && typeof n === 'object' && !Array.isArray(n) ? n : {}; }catch(e){ return null; } }
+// Saves one day's note into the notes item as it is NOW (read fresh), so two
+// open copies of the app cannot wipe each other's other days. An unreadable
+// notes item is never overwritten.
+function fxSaveNote(field){
+  const box = document.getElementById(field === 'plan' ? 'fxNotePlan' : 'fxNoteReview');
+  const msg = document.getElementById('fxNoteMsg');
+  const notes = fxReadNotes();
+  if(notes === null){ if(msg) msg.textContent = 'Your daily notes could not be read on this phone, so nothing was saved (your earlier notes are untouched).'; return false; }
+  const day = fxToday();
+  const e = Object.assign({}, notes[day] || {});
+  e[field] = box ? box.value : '';
+  e.savedAt = new Date().toISOString();
+  notes[day] = e;
+  try{ localStorage.setItem(FX_NOTES_KEY, JSON.stringify(notes)); if(msg) msg.textContent = 'Saved.'; return true; }
+  catch(err){ if(msg) msg.textContent = 'There is no room on this phone to save that note. Nothing else was changed.'; return false; }
+}
+function fxNotesHtml(){
+  const notes = fxReadNotes();
+  if(notes === null) return '<div class="empty">Your daily notes could not be read on this phone.</div>';
+  const day = fxToday(), e = notes[day] || {};
+  const past = Object.keys(notes).filter(d => d !== day).sort().reverse().slice(0, 14);
+  return `<label style="font-size:11px; color:var(--text-dim);">Plan before the open (${day})</label>
+    <textarea id="fxNotePlan" onblur="fxSaveNote('plan')" placeholder="What you are watching, your levels, what you will and will not take...">${escapeHtml(e.plan || '')}</textarea>
+    <label style="font-size:11px; color:var(--text-dim); margin-top:6px;">Review after the close</label>
+    <textarea id="fxNoteReview" onblur="fxSaveNote('review')" placeholder="What went well, what did not, what to do differently...">${escapeHtml(e.review || '')}</textarea>
+    <div id="fxNoteMsg" style="font-size:11px; color:var(--text-dim); margin-top:4px;"></div>
+    ${past.map(d => `<details style="margin-top:6px; font-size:12px;"><summary>${escapeHtml(d)}</summary>
+      ${notes[d].plan ? `<div style="margin-top:4px;"><b>Plan:</b> ${escapeHtml(notes[d].plan)}</div>` : ''}
+      ${notes[d].review ? `<div style="margin-top:4px;"><b>Review:</b> ${escapeHtml(notes[d].review)}</div>` : ''}</details>`).join('')}`;
+}
+
+// ---- Drawing the Home cards ------------------------------------------------------
+function fxRenderHome(){
+  const trades = loadTrades();
+  const put = (id, fn) => { const el = document.getElementById(id); if(!el) return; try{ el.innerHTML = fn(trades); }catch(e){ el.innerHTML = '<div class="empty">This could not be drawn: ' + escapeHtml((e && e.message) || String(e)) + '</div>'; } };
+  put('fxCalendar', fxCalendarHtml);
+  put('fxEquity', fxEquityHtml);
+  put('fxKeyNumbers', fxKeyNumbersHtml);
+  put('fxBreakdown', fxBreakdownHtml);
+  const n = document.getElementById('fxNotes');
+  // Never redrawn while he is typing in it.
+  if(n && !(document.activeElement && n.contains(document.activeElement))) put('fxNotes', () => fxNotesHtml());
+}
+
+// ---- 8. Ask the AI about your journal -------------------------------------------
+// What the AI is given: the facts of each trade and his own review of it,
+// never pictures or chart bars. Money is the after-fee figure only.
+function fxCompactForAi(trades){
+  return trades.filter(t => t && t.optExit != null).map(t => ({
+    date: t.entryDate, closed: fxCloseDate(t), in: t.entryTime || null, out: t.exitTime || null,
+    ticker: t.ticker, dir: t.dir, play: t.play || null, combo: t.strat || null,
+    ftfcDirection: t.ftfcDirection || null, ftfcRun: t.ftfcRun ?? null, ftfcAgreed: t.ftfcConfirmed ?? null,
+    realizedRR: t.realizedRR ?? null, rrPlanned: t.rrPlanned ?? null, contracts: t.contracts || 1,
+    afterFees: t.pnlNet ?? null, mistakes: Array.isArray(t.mistakes) ? t.mistakes : [],
+    rulesFollowed: t.rulesFollowed ?? null, feeling: t.feeling || null,
+    notes: (t.notes || '').slice(0, 300) || null,
+  }));
+}
+let fxAskBusy = false;
+async function fxAsk(){
+  const q = (document.getElementById('fxAskBox') || {}).value || '';
+  const out = document.getElementById('fxAskAnswer');
+  const url = backendUrl();
+  if(!q.trim()){ out.textContent = 'Type a question first.'; return; }
+  if(!url){ out.textContent = 'The app is not connected to its service, so the AI cannot be asked.'; return; }
+  if(fxAskBusy) return;
+  fxAskBusy = true;
+  out.textContent = 'Asking…';
+  try{
+    const r = await fetch(url + '/ai/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' },
+      body: JSON.stringify({ question: q.trim().slice(0, 1000), trades: fxCompactForAi(loadTrades()) }) });
+    if(r.status === 404){ out.textContent = 'The service is an older build that cannot answer questions yet.'; return; }
+    if(r.status === 401 || r.status === 403){ out.textContent = 'The service refused the app key.'; return; }
+    const j = await r.json().catch(() => null);
+    if(!r.ok || !j || !j.id){ out.textContent = 'The service could not start the question' + (j && j.reason ? ': ' + j.reason : ` (${r.status}).`); return; }
+    // The answer is collected, not waited on: a phone does not hold a
+    // connection open while an AI thinks.
+    for(let i = 0; i < 60; i++){
+      await new Promise(ok => setTimeout(ok, 3000));
+      let s;
+      try{ const rr = await fetch(url + '/ai/ask/' + encodeURIComponent(j.id)); s = await rr.json(); }
+      catch(e){ continue; }
+      if(s.status === 'done'){ out.innerHTML = escapeHtml(s.answer || '').replace(/\n/g, '<br>'); return; }
+      if(s.status === 'failed'){ out.textContent = 'The AI could not answer: ' + (s.reason || 'no reason was given'); return; }
+    }
+    out.textContent = 'The AI is taking longer than three minutes. Try again in a little while.';
+  }catch(e){
+    out.textContent = 'Could not reach the service (' + ((e && e.message) || e) + ').';
+  }finally{ fxAskBusy = false; }
+}
+
 // ---- AI Analyst ----
 async function runAnalysis(){
   // In order, newest first. Handing the AI trades in storage order means
@@ -8283,6 +8695,7 @@ function techText(){
     unpairedLine(),
     stepOneLine(),
     schwabCheckDetailsText(),
+    changeLogLine(),
     `last rebuild ask: ${when(ask)}${ask && ask.forced ? ' (forced)' : ''}`,
     dec ? `rebuild declined: ${dec.text} (${when(dec)})` : 'rebuild not declined',
     rp ? `rebuild problem: ${rp.text} (${when(rp)})` : 'no rebuild problem',
@@ -9459,6 +9872,7 @@ const REBUILD_COOLDOWN_MS = 12 * 60 * 60 * 1000;  // never more than twice a day
 const MAX_AUTO_REBUILDS = 3;                       // then stop, rather than loop for ever
 const REBUILD_SHARE = 0.25;                        // a quarter of trades short is worth a rebuild
 
+const REMEASURE_GEN = 2;
 function rebuildHistory(){
   try{ return JSON.parse(localStorage.getItem(AUTO_REBUILD_KEY) || '{}'); }
   catch(e){ return {}; }
@@ -9684,7 +10098,11 @@ async function maybeAutoRebuild(url){
   // re-measure that a corrected rule has asked for. A new rule version
   // gets one fresh attempt, immediately; after that the usual limits
   // apply again.
-  const newReason = Number(hist.forVersion || 0) !== FTFC_RULE_VERSION;
+  // A fix to WHERE a reading's data comes from is a new reason too, under the
+  // same rule version (2 Dec 2026: the service now answers day, week and
+  // month from daily bars when Schwab gives none -- the reason 35 trades sat
+  // "filling in" after their three tries were spent). One fresh attempt.
+  const newReason = Number(hist.forVersion || 0) !== FTFC_RULE_VERSION || Number(hist.gen || 1) !== REMEASURE_GEN;
 
   // Trades with an actual blank the server can fill, that have not yet
   // used up their own attempts. Counted here so the limits below can tell
@@ -9758,6 +10176,7 @@ async function maybeAutoRebuild(url){
     lastAt: Date.now(),
     attempts: newReason ? 1 : (hist.attempts || 0) + 1,
     forVersion: FTFC_RULE_VERSION,
+    gen: REMEASURE_GEN,
   }));
 
   lastRebuildAsk = { at: Date.now(), stale };
@@ -9827,7 +10246,7 @@ function noteRebuildOutcome(){
     const hist = rebuildHistory();
     if(hist.lastAt){
       try{ localStorage.setItem(AUTO_REBUILD_KEY, JSON.stringify({
-        lastAt: hist.lastAt, attempts: 0, forVersion: hist.forVersion,
+        lastAt: hist.lastAt, attempts: 0, forVersion: hist.forVersion, gen: hist.gen,
       })); }catch(e){}
     } else {
       localStorage.removeItem(AUTO_REBUILD_KEY);
@@ -11328,6 +11747,9 @@ function startAutoPoll(){
 }
 // Only once this copy holds its journal lock (audit Step E).
 journalReady.then(() => startAutoPoll());
+// Changes kept on the phone are sent when the app opens and every minute
+// after, until the service has them all.
+journalReady.then(() => { setTimeout(() => flushChangeLog().catch(() => {}), 5000); setInterval(() => flushChangeLog().catch(() => {}), 60000); });
 
 // The journal put back to the three months he asked for. Its own attempt
 // and its own catch: something that must happen cannot sit downstream of
```
## Service diff (against the Step 1 branch)
```diff
diff --git a/aiClient.js b/aiClient.js
index ea0b3b4..1be1e79 100644
--- a/aiClient.js
+++ b/aiClient.js
@@ -918,29 +918,50 @@ const ANALYSIS_SCHEMA = {
 // The AI Analyst feature — server-side, same as classification, so the key
 // never has to live in the browser.
 async function runPortfolioAnalysis(trades) {
+  // The money is the AFTER-FEE figure (pnlNet, Schwab's own amounts). It used
+  // to be sent pnlDollar -- profit BEFORE fees -- and never the play, the
+  // timeframe direction or the realized reward-to-risk, so it could name the
+  // wrong setup as the most profitable and could not answer which of his
+  // three plays pays (fixed 2 Dec 2026). A trade without an after-fee figure
+  // is sent with afterFees null, and the prompt says to leave it out.
   const compact = trades.map(t => ({
-    ticker: t.ticker, dir: t.dir, strat: t.strat, entryDate: t.entryDate, exitDate: t.exitDate,
-    optEntry: t.optEntry, optExit: t.optExit, undEntry: t.undEntry, undExit: t.undExit,
-    stop: t.stop, rrPlanned: t.rrPlanned, ftfcConfirmed: t.ftfcConfirmed, ftfcRun: t.ftfcRun,
-    pnlDollar: t.pnlDollar != null ? Math.round(t.pnlDollar * 100) / 100 : null,
-    pnlPercent: t.pnlPercent != null ? Math.round(t.pnlPercent * 10) / 10 : null,
+    ticker: t.ticker, dir: t.dir, combo: t.strat, play: t.play || null, entryDate: t.entryDate, exitDate: t.exitDate,
+    entryTime: t.entryTime || null, optEntry: t.optEntry, optExit: t.optExit, undEntry: t.undEntry, undExit: t.undExit,
+    stop: t.stop, rrPlanned: t.rrPlanned, realizedRR: t.realizedRR ?? null,
+    ftfcConfirmed: t.ftfcConfirmed, ftfcRun: t.ftfcRun, ftfcDirection: t.ftfcDirection || null,
+    afterFees: t.pnlNet != null ? Math.round(t.pnlNet * 100) / 100 : null,
+    mistakes: Array.isArray(t.mistakes) ? t.mistakes : [], rulesFollowed: t.rulesFollowed ?? null, feeling: t.feeling || null,
     winLoss: t.winLoss, notes: t.notes,
   }));
 
   const prompt = `You are a trading performance analyst reviewing a trader's Strat-methodology options journal.
 Data (JSON array of trades): ${JSON.stringify(compact)}
 
+Money: use ONLY "afterFees" (profit after fees, from the broker's own records). A trade whose afterFees is null has no known result: leave it out of every money and win-rate figure and say how many were left out.
+"play" is which of his three plays it was (Broadening Formation Scalp, FTFC Direction Play, 2s Turning Into 3s); "combo" is the Strat candle combination. "ftfcDirection" is which way the timeframes agreed at entry (compare it with "dir": Long with bull, Short with bear, is trading with them). "mistakes", "rulesFollowed" and "feeling" are his own review of the trade; null means he did not answer, which is not the same as no.
+
 Analyze for:
-1. Most profitable vs least profitable Strat setup types (by $ and win rate)
-2. Whether FTFC-confirmed trades outperform non-confirmed ones
-3. Signs of late or early entries (infer from notes and stop/entry/exit spread)
-4. Trades taken with planned R:R below 2:1 and how those performed vs trades at/above 2:1
-5. Signs the trader exited before a reasonable target (infer from notes and small realized gains relative to planned R:R)
+1. Which of his three plays pays best and worst (after fees, and wins out of trades)
+2. Most and least profitable Strat combos (by after-fee money and win rate)
+3. Whether trading WITH the timeframes' agreement outperforms trading against it or without it
+4. Signs of late or early entries (from notes, mistakes, stop/entry/exit spread)
+5. What his tagged mistakes, rule-following and feelings cost or earned him, where he has answered
 6. One or two concrete, specific recommendations
 
-Write "summary" as a 2-3 sentence overview, and "insights" as a list of specific, data-grounded findings — not generic advice.`;
+Write "summary" as a 2-3 sentence overview, and "insights" as a list of specific, data-grounded findings with the numbers -- not generic advice. Never invent a figure that is not in the data.`;
 
   return callGeminiJson(prompt, ANALYSIS_SCHEMA, 8000);
 }
 
-module.exports = { classifyStrategy, classifyForTest, readSetup, runClassification, barsBeforeEntry, legacyFrom, storedReading, testClassifyStrategy, runPortfolioAnalysis, interpretBacktest, STRATEGIES, PLAYS };
+// "Ask the AI about your journal" (owner, 2 Dec 2026). Answers ONLY from the
+// trades given, and says so when they cannot answer the question.
+const ASK_SCHEMA = { type: 'OBJECT', properties: { answer: { type: 'STRING' }, couldAnswer: { type: 'BOOLEAN' } }, required: ['answer', 'couldAnswer'] };
+async function answerJournalQuestion(question, trades) {
+  const prompt = `You answer a trader's question about his own options trading journal, using ONLY the data below.
+Rules: money is "afterFees" (after fees, from the broker); a null afterFees means the result is not known -- leave it out and say how many were left out. A null "rulesFollowed" or "feeling" means he did not answer. Quote the numbers you use. If the data cannot answer the question, set couldAnswer false and say exactly what is missing. Plain words, no jargon, at most 8 sentences.
+Question: ${JSON.stringify(String(question).slice(0, 1000))}
+Trades (JSON): ${JSON.stringify(trades)}`;
+  return callGeminiJson(prompt, ASK_SCHEMA, 3000);
+}
+
+module.exports = { classifyStrategy, classifyForTest, readSetup, runClassification, barsBeforeEntry, legacyFrom, storedReading, testClassifyStrategy, runPortfolioAnalysis, answerJournalQuestion, interpretBacktest, STRATEGIES, PLAYS };
diff --git a/aiRoutes.js b/aiRoutes.js
index ba6481d..b33e162 100644
--- a/aiRoutes.js
+++ b/aiRoutes.js
@@ -1,7 +1,7 @@
 const express = require('express');
 const { keyOk, requireAppKey } = require('./appKey');
 const { wrap } = require('./asyncRoute');
-const { runPortfolioAnalysis, classifyStrategy, testClassifyStrategy, interpretBacktest } = require('./aiClient');
+const { runPortfolioAnalysis, answerJournalQuestion, classifyStrategy, testClassifyStrategy, interpretBacktest } = require('./aiClient');
 const { getFtfcForTrade } = require('./ftfcCheck');
 const queue = require('./classifyQueue');
 const { getValidAccessToken } = require('./auth');
@@ -212,4 +212,33 @@ router.post('/backtest', wrap(async (req, res) => {
   }
 }));
 
+// Ask the AI about your journal (owner, 2 Dec 2026). Answers AT ONCE with a
+// job id and the phone collects the answer: a phone does not hold a
+// connection open while an AI thinks (the "Load failed" lesson). Jobs live
+// in memory for 30 minutes; a restart loses them, and the app is told so.
+const askJobs = new Map();
+const ASK_KEEP_MS = 30 * 60 * 1000;
+function sweepAsks() { const now = Date.now(); for (const [id, j] of askJobs) if (now - j.at > ASK_KEEP_MS) askJobs.delete(id); }
+router.post('/ask', wrap(async (req, res) => {
+  const b = req.body || {};
+  const question = typeof b.question === 'string' ? b.question.trim() : '';
+  const trades = Array.isArray(b.trades) ? b.trades.slice(0, 2000) : null;
+  if (!question) return res.status(400).json({ reason: 'there was no question' });
+  if (!trades) return res.status(400).json({ reason: 'no trades came with the question' });
+  sweepAsks();
+  if (askJobs.size >= 50) return res.status(429).json({ reason: 'too many questions are waiting; try again in a few minutes' });
+  const id = require('crypto').randomBytes(9).toString('hex');
+  const job = { at: Date.now(), status: 'working', answer: null, reason: null };
+  askJobs.set(id, job);
+  answerJournalQuestion(question, trades)
+    .then(r => { job.status = 'done'; job.answer = r && r.answer ? r.answer : 'The AI answered with nothing.'; job.couldAnswer = !!(r && r.couldAnswer); })
+    .catch(err => { job.status = 'failed'; job.reason = String((err && err.message) || err).slice(0, 200); });
+  res.json({ id });
+}));
+router.get('/ask/:id', wrap(async (req, res) => {
+  const j = askJobs.get(String(req.params.id));
+  if (!j) return res.status(404).json({ status: 'failed', reason: 'the service no longer has that question (it may have restarted); please ask again' });
+  res.json({ status: j.status, answer: j.answer, couldAnswer: j.couldAnswer ?? null, reason: j.reason });
+}));
+
 module.exports = router;
diff --git a/api.js b/api.js
index 81450a6..1112821 100644
--- a/api.js
+++ b/api.js
@@ -559,4 +559,8 @@ router.get('/ledger/option-fills', wrap(async (req, res) => {
   res.status(out.error ? 503 : 200).json(out);
 }));
 
+// The journal's permanent change log (owner's audit process, 30 Nov 2026).
+// Behind the app key like every route here; append-only.
+router.use(require('./journalLog').router);
+
 module.exports = router;
diff --git a/journalLog.js b/journalLog.js
new file mode 100644
index 0000000..e1ad91d
--- /dev/null
+++ b/journalLog.js
@@ -0,0 +1,67 @@
+// THE JOURNAL'S CHANGE LOG (owner's audit process, 30 Nov 2026: "every
+// addition, change or removal to his journal is recorded permanently on the
+// service"). The app sends each change it makes; the service keeps it.
+// Append-only: an entry is created once (SET NX on its id, so a resend is
+// recognised, never stored twice), its id appended to one list, and there is
+// no route that edits or removes anything. It never reads or writes the
+// trade queue, the broker ledger or anything else.
+const express = require('express');
+const { wrap } = require('./asyncRoute');
+
+const ENTRY = id => `journallog:e:${id}`;
+const LIST = 'journallog:list';
+const ID_RE = /^[A-Za-z0-9-]{8,64}$/;
+const MAX_ENTRY = 20000, MAX_BATCH = 200;
+
+let store = null;
+function redis() {
+  if (store) return store;
+  if (!process.env.UPSTASH_REDIS_REST_URL) return null;
+  const { Redis } = require('@upstash/redis');
+  store = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
+  return store;
+}
+function useStore(r) { store = r; }
+
+async function record(entries) {
+  const r = redis();
+  if (!r) return { error: 'the service has no storage set up' };
+  const out = { accepted: [], already: [], refused: [] };
+  for (const e of entries.slice(0, MAX_BATCH)) {
+    const id = e && e.id;
+    if (!ID_RE.test(String(id || ''))) { out.refused.push({ id: id ?? null, why: 'no valid entry id' }); continue; }
+    if (!['added', 'changed', 'removed'].includes(e.kind)) { out.refused.push({ id, why: 'unknown kind' }); continue; }
+    const body = JSON.stringify({ id, at: e.at || null, kind: e.kind, tradeId: e.tradeId == null ? null : String(e.tradeId),
+      changes: e.changes ?? null, receivedAt: new Date().toISOString() });
+    if (body.length > MAX_ENTRY) { out.refused.push({ id, why: 'entry too large' }); continue; }
+    const created = await r.set(ENTRY(id), body, { nx: true });
+    if (created === 'OK') { await r.rpush(LIST, id); out.accepted.push(id); }
+    else out.already.push(id);
+  }
+  return out;
+}
+
+async function recent(limit) {
+  const r = redis();
+  if (!r) return { error: 'the service has no storage set up' };
+  const n = Math.min(Math.max(Number(limit) || 20, 1), 200);
+  const total = await r.llen(LIST);
+  const ids = await r.lrange(LIST, -n, -1);
+  const vals = ids.length ? await r.mget(...ids.map(ENTRY)) : [];
+  return { total, entries: vals.map(v => (typeof v === 'string' ? JSON.parse(v) : v)).reverse() };
+}
+
+const router = express.Router();
+router.post('/journal-log', wrap(async (req, res) => {
+  const entries = Array.isArray((req.body || {}).entries) ? req.body.entries : null;
+  if (!entries) return res.status(400).json({ reason: 'no entries were sent' });
+  const out = await record(entries);
+  res.status(out.error ? 503 : 200).json(out);
+}));
+router.get('/journal-log', wrap(async (req, res) => {
+  const out = await recent(req.query.limit);
+  res.set('Cache-Control', 'no-store');
+  res.status(out.error ? 503 : 200).json(out);
+}));
+
+module.exports = { router, record, recent, useStore, ENTRY, LIST };
```

(Asked again: the first attempt hit the free plan's daily limit.)
