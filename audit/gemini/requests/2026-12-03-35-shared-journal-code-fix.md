# Review the FIX for your BLOCK in 2026-12-03-34 (plan B, one journal on all his devices; plan passed in 2026-12-03-27)

Your finding 1 was right, and it was reproduced before fixing. Suppose the
same trade got in on two devices under different local ids (trade_A and
trade_B, same fill pair). A later partial change naming only trade_A was
skipped as an orphan on device B, and a removal of trade_A did not remove
trade_B there. Five new checks (G1-G5) fail on the old code exactly this
way: 21 passed, 5 failed.

The fix does two independent things (diff below):
1. Every change now carries the trade's fill pair (`fills`) next to its
   changed fields, whenever the trade has one. A device can therefore
   always find its own copy by fill pair, even with no other information.
   `fills` is a Schwab fact: equal values are skipped, and it is never
   merged over a different value.
2. Each device keeps a permanent link, "the other device's id X is my
   trade Y". It is learned the first time an entry naming X matches local
   trade Y by fill pair, and stored with the device's sync position (never
   during the test run). Lookups by id try the local id, then the link.
   A removal uses the same lookup, and removes the local trade's id and
   pair from the indexes.
   Your non-blocking note suggested this. Ids are not unified: renaming a
   local trade's id would touch every place that refers to it (pictures,
   the change log), so a link is used instead.

Checks, app tests/shared-journal.js, now 26, all passing:
- G1/G2: a later note on either device reaches the other device's own copy
  (different ids, same fill pair).
- G3: a bare change (no fills) naming only the other id lands through the
  link (without the link it is counted as skipped), and the link is learned
  from the fill pair.
- G4: the link is kept on each device between reads.
- G5: a removal under the MacBook's id removes the phone's copy.
- All earlier checks still pass (no duplicates by fill pair; money never
  merged; unsent changes kept; nothing echoed; nothing logged twice).
- The full app check set is green.

The service is unchanged from 34.

Questions: does this close your finding? Can a trade now be duplicated,
lost, or have its money changed? Can his hand edit be lost without a
record? Can it loop?

## The fix (diff on top of the code you reviewed in 34)
```diff
diff --git a/index.html b/index.html
index 2eb007e..4220256 100644
--- a/index.html
+++ b/index.html
@@ -1669,6 +1669,10 @@ function queueSyncChanges(oldText, newList){
     const keys = o ? Object.keys(Object.assign({}, o, t)).filter(k => JSON.stringify(o[k]) !== JSON.stringify(t[k])) : Object.keys(t);
     const fields = syncFieldsOf(t, keys);
     if(!o) fields.id = t.id;
+    // Every change names the trade's two broker fills as well as its id, so
+    // a device holding the same trade under its own id still finds it
+    // (Gemini 2026-12-03-34).
+    if(Object.keys(fields).length && fillPair(t)) fields.fills = t.fills;
     if(Object.keys(fields).length) entries.push(...syncEntriesFor('put', id, fields, Object.keys(t.userSet || {}).filter(k => t.userSet[k])));
   }
   for(const [id] of before) if(!after.has(id)) entries.push(...syncEntriesFor('remove', id));
@@ -1680,24 +1684,30 @@ const blankVal = v => v == null || v === '' || (Array.isArray(v) && !v.length) |
 const fillPair = t => Array.isArray(t && t.fills) && t.fills.length >= 2 ? String(t.fills[0]) + '+' + String(t.fills[1]) : null;
 // Pure: the journal and the entries in, the journal after them out, with
 // what was added, changed, removed and kept apart. `pending` maps
-// tradeId -> Set of fields changed here and not yet sent.
-function applySyncEntries(list, entries, pending){
+// tradeId -> Set of fields changed here and not yet sent. `aliases` maps
+// another device's id for a trade to this device's id for the same trade
+// (found once by its fill pair, then kept), so a later change or removal
+// that names only the other device's id still lands (Gemini 2026-12-03-34).
+function applySyncEntries(list, entries, pending, aliases){
   const out = list.slice();
+  const alias = Object.assign({}, aliases || {});
   const byId = new Map(out.map((t, i) => [String(t && t.id), i]));
   const byPair = new Map();
   out.forEach((t, i) => { const p = fillPair(t); if(p) byPair.set(p, i); });
   const res = { added: 0, changed: 0, removed: 0, conflicts: [], orphans: 0 };
   const touched = new Set();
+  const find = tid => { let i = byId.get(tid); if(i == null && alias[tid] != null) i = byId.get(String(alias[tid])); return i; };
   for(const e of entries){
     const tid = String(e.tradeId);
     if(e.kind === 'remove'){
-      const i = byId.get(tid);
-      if(i != null && out[i]){ out[i] = null; byId.delete(tid); res.removed++; }
+      const i = find(tid);
+      if(i != null && out[i]){ const p = fillPair(out[i]); byId.delete(String(out[i].id)); if(p) byPair.delete(p); out[i] = null; res.removed++; }
       continue;
     }
     const f = e.fields || {};
-    let i = byId.get(tid);
+    let i = find(tid);
     if(i == null){ const p = fillPair(f); if(p && byPair.has(p)) i = byPair.get(p); }
+    if(i != null && out[i] && String(out[i].id) !== tid) alias[tid] = String(out[i].id);
     if(i == null || !out[i]){
       if(f.id == null){ res.orphans++; continue; }       // a change for a trade this device never had
       const t = Object.assign({}, f);
@@ -1736,6 +1746,7 @@ function applySyncEntries(list, entries, pending){
     if(did){ out[i] = t; if(!touched.has(i)){ touched.add(i); res.changed++; } }
   }
   res.list = out.filter(Boolean);
+  res.aliases = alias;
   return res;
 }
 function syncPendingMap(){
@@ -1785,7 +1796,7 @@ async function syncPull({ dryRun } = {}){
     if(r.body.next === after || !(r.body.entries || []).length) break;
     after = r.body.next;
   }
-  const res = applySyncEntries(loadTrades(), entries, syncPendingMap());
+  const res = applySyncEntries(loadTrades(), entries, syncPendingMap(), s.aliases || {});
   if(dryRun) return Object.assign({ ok: true, entries: entries.length, next: after }, res);
   if(res.added || res.changed || res.removed){
     syncApplying = true;
@@ -1794,7 +1805,7 @@ async function syncPull({ dryRun } = {}){
     if(!w.ok) return { ok: false, why: 'the changes from your other devices could not be saved: ' + w.reason };
   }
   noteSyncConflicts(res.conflicts);
-  const t = readSync(); t.lastSeq = after; t.lastPullAt = Date.now(); t.lastResult = { added: res.added, changed: res.changed, removed: res.removed, conflicts: res.conflicts.length, orphans: res.orphans }; writeSync(t);
+  const t = readSync(); t.aliases = res.aliases; t.lastSeq = after; t.lastPullAt = Date.now(); t.lastResult = { added: res.added, changed: res.changed, removed: res.removed, conflicts: res.conflicts.length, orphans: res.orphans }; writeSync(t);
   if(res.added || res.changed || res.removed){ try{ renderJournal(); fxRenderHome(); }catch(e){} }
   return Object.assign({ ok: true, entries: entries.length }, res);
 }
diff --git a/tests/shared-journal.js b/tests/shared-journal.js
index 966fc84..d670bfd 100644
--- a/tests/shared-journal.js
+++ b/tests/shared-journal.js
@@ -14,7 +14,9 @@
 //    one from the other device; the value it replaces is kept apart;
 //  - a removal on one device removes it on the other;
 //  - applying the other device's changes sends nothing back and logs nothing
-//    twice; a device with it off sends and reads nothing.
+//    twice; a device with it off sends and reads nothing;
+//  - a trade both devices hold under their own ids: later notes and removals
+//    land both ways (Gemini 2026-12-03-34).
 const { launch, serve } = require('./browser.js');
 
 (async () => {
@@ -144,12 +146,36 @@ const { launch, serve } = require('./browser.js');
   check('P2 once sent it comes later in the list, so it wins on both devices', ph.find(t => t.id === 'b-phone').notes === 'mac second' && (await journal(mac)).find(t => (t.fills || []).join() === '3,4').notes === 'mac second');
   check('P3 the note it replaced is kept apart on the phone, never dropped', (await phone.p.evaluate(() => readSyncConflicts())).some(c => c.kind === 'replaced' && c.replaced === 'phone second'));
 
+  // Gemini 2026-12-03-34: the same trade got in on BOTH devices under their
+  // own ids (a-phone / a-mac). A later note on one must land on the other.
+  await phone.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => x.id === 'a-phone'); t.notes = 'phone later'; saveTrades(l); return runSync(true); });
+  await mac.p.evaluate(() => runSync(true));
+  m = await journal(mac);
+  check('G1 a later note on the phone reaches the MacBook\'s own copy of the same trade (different ids, same fill pair)', m.find(t => t.id === 'a-mac').notes === 'phone later', m.find(t => t.id === 'a-mac'));
+  await mac.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => x.id === 'a-mac'); t.notes = 'mac later'; t.userSet = Object.assign({}, t.userSet || {}, { notes: true }); saveTrades(l); return runSync(true); });
+  await phone.p.evaluate(() => runSync(true));
+  check('G2 and the other way: a later note on the MacBook reaches the phone\'s copy', (await journal(phone)).find(t => t.id === 'a-phone').notes === 'mac later');
+  const g3 = await phone.p.evaluate(() => {
+    const local = [{ id: 'x', fills: ['1', '2'], notes: '' }];
+    const bare = [{ kind: 'put', tradeId: 'y', fields: { notes: 'n' }, his: ['notes'] }];
+    return { withAlias: applySyncEntries(local, bare, new Map(), { y: 'x' }), without: applySyncEntries(local, bare, new Map(), {}),
+      learned: applySyncEntries(local, [{ kind: 'put', tradeId: 'y', fields: { id: 'y', fills: ['1', '2'] } }], new Map(), {}).aliases };
+  });
+  check('G3 a change naming only the other device\'s id lands through the kept link; the link is learned from the fill pair',
+    g3.withAlias.list[0].notes === 'n' && g3.withAlias.orphans === 0 && g3.without.orphans === 1 && g3.learned.y === 'x', g3);
+  check('G4 the link is kept on the device between reads', (await mac.p.evaluate(() => readSync().aliases || {}))['a-phone'] === 'a-mac' && (await phone.p.evaluate(() => readSync().aliases || {}))['a-mac'] === 'a-phone');
+
   // A removal on one device removes it on the other.
   await phone.p.evaluate(() => { saveTrades(loadTrades().filter(t => t.id !== 'c-typed')); return runSync(true); });
   await mac.p.evaluate(() => runSync(true));
   m = await journal(mac);
   check('R1 removed on the phone, removed on the MacBook', !m.some(t => t.id === 'c-typed') && m.length === 3, m.map(t => t.id));
 
+  await mac.p.evaluate(() => { saveTrades(loadTrades().filter(t => t.id !== 'a-mac')); return runSync(true); });
+  await phone.p.evaluate(() => runSync(true));
+  ph = await journal(phone);
+  check('G5 removed on the MacBook under its own id, removed on the phone under the phone\'s id', !ph.some(t => t.id === 'a-phone') && ph.length === 2, ph.map(t => t.id));
+
   check('L1 the Checks line phrase: "same on all your devices"', (await mac.p.evaluate(() => syncLinePart())) === ' · same on all your devices');
   await phone.p.evaluate(() => { localStorage.setItem('strat_sync_outbox', JSON.stringify([{ id: 'x' }, { id: 'y' }])); });
   check('L2 with 2 changes still on this device: "2 changes not yet on your other devices"', (await phone.p.evaluate(() => syncLinePart())) === ' · 2 changes not yet on your other devices');
```

## The whole app change after the fix (index.html, against main)
```diff
diff --git a/index.html b/index.html
index 9212a68..4220256 100644
--- a/index.html
+++ b/index.html
@@ -1470,12 +1470,16 @@ function saveTrades(t){
   // What this save changes, worked out BEFORE it is written and kept only if
   // the write lands (the permanent change log, audit process 30 Nov 2026).
   // Its own catch: the log can never stop the journal saving.
-  let logEntries = null;
-  try{ logEntries = journalChangesFor(localStorage.getItem(k), t); }catch(e){ noteChangeLogLost(1); noteProblem('changeLog', 'what changed could not be worked out: ' + ((e && e.message) || e)); }
+  let logEntries = null, oldText = null;
+  try{ oldText = localStorage.getItem(k); logEntries = journalChangesFor(oldText, t); }catch(e){ noteChangeLogLost(1); noteProblem('changeLog', 'what changed could not be worked out: ' + ((e && e.message) || e)); }
   try{
     localStorage.setItem(k, JSON.stringify(t));
     roomRefusedAt = null;
-    if(logEntries && logEntries.length) queueChangeLog(logEntries);
+    // Changes read in FROM his other devices were logged where they were
+    // made, and are not sent back (no echo).
+    const fromOtherDevice = typeof syncApplying !== 'undefined' && syncApplying;
+    if(logEntries && logEntries.length && !fromOtherDevice) queueChangeLog(logEntries);
+    if(!fromOtherDevice){ try{ queueSyncChanges(oldText, t); }catch(e){ try{ noteProblem('sync', 'what changed could not be kept for your other devices: ' + ((e && e.message) || e)); }catch(e2){} } }
     return { ok:true, reason:null };
   }catch(e){
     const full = e && (e.name === 'QuotaExceededError'
@@ -1575,6 +1579,296 @@ async function flushChangeLog(){
   }finally{ changeLogSending = false; }
 }
 let lastChangeLogSent = null;
+
+// ===== ONE JOURNAL ON ALL YOUR DEVICES =====================================
+// Owner, 3 Dec 2026: "I approve the shared journal plan" (plan B, Gemini PASS
+// 2026-12-03-27). The phone stays the working copy and works with no signal.
+// Each device sends what it changed to ONE append-only list on the service
+// and reads back everything in that list, in the order the service received
+// it, so "later wins" never depends on a device's clock.
+//
+// The rules, as approved:
+//  - a field he set by hand (userSet) beats anything machine-written, from
+//    any device; two hand edits of one field: the later in the list wins,
+//    and the one it replaced is KEPT (strat_sync_conflicts, behind Details);
+//  - Schwab facts (money, prices, times, fills) are never merged: a
+//    disagreement is recorded, the trade on this device keeps its own;
+//  - a machine-written field only fills a blank;
+//  - a field changed on this device and not yet sent is never overwritten
+//    (it is sent next, and so comes later in the list);
+//  - one trade on two devices is recognised by its fill PAIR, never by its
+//    shape;
+//  - a trade removed on one device is removed on the other;
+//  - nothing is sent or read until he turns it on (behind Details), after a
+//    test run that writes nothing.
+// Not sent: chart bars (fetched again) and pictures (kept on the phone that
+// took them; a later step).
+const SYNC_KEY = 'strat_sync';
+const SYNC_OUTBOX = 'strat_sync_outbox';
+const SYNC_CONFLICTS = 'strat_sync_conflicts';
+const SYNC_NOT_SENT = new Set(['replayData', 'shotEntry', 'shotMid', 'shotExit', 'video', 'duringShots']);
+const SYNC_FACTS = new Set(['ticker', 'dir', 'occ', 'fills', 'entryDate', 'entryTime', 'exitDate', 'exitTime', 'entryTimestamp', 'exitTimestamp',
+  'optEntry', 'optExit', 'contracts', 'pnlDollar', 'pnlPercent', 'fees', 'entryFees', 'exitFees', 'pnlNet', 'winLoss']);
+const SYNC_MAX_ENTRY = 18000;
+const SYNC_EVERY_MS = 5 * 60 * 1000;
+let syncApplying = false;        // while true, saving the journal sends nothing and logs nothing (no echo)
+let syncRunning = null;
+
+function readSync(){
+  try{ const s = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null'); return s && typeof s === 'object' ? s : { on: false }; }
+  catch(e){ return { on: false, unreadable: true }; }
+}
+function writeSync(s){ try{ localStorage.setItem(SYNC_KEY, JSON.stringify(s)); return true; }catch(e){ return false; } }
+function syncDevice(){
+  const s = readSync();
+  if(s.device) return s.device;
+  const b = new Uint8Array(12); (window.crypto || crypto).getRandomValues(b);
+  s.device = 'dev-' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
+  writeSync(s);
+  return s.device;
+}
+function readSyncOutbox(){ try{ const l = JSON.parse(localStorage.getItem(SYNC_OUTBOX) || '[]'); return Array.isArray(l) ? l : []; }catch(e){ return []; } }
+function readSyncConflicts(){ try{ const l = JSON.parse(localStorage.getItem(SYNC_CONFLICTS) || '[]'); return Array.isArray(l) ? l : []; }catch(e){ return []; } }
+function noteSyncConflicts(list){
+  if(!list.length) return;
+  try{ localStorage.setItem(SYNC_CONFLICTS, JSON.stringify(readSyncConflicts().concat(list).slice(-300))); }
+  catch(e){ noteProblem('sync', `${list.length} replaced value(s) could not be kept: there is no room on this phone`); }
+}
+function syncFieldsOf(t, keys){
+  const f = {};
+  for(const k of keys){ if(!SYNC_NOT_SENT.has(k) && k !== 'id') f[k] = t[k] === undefined ? null : t[k]; }
+  return f;
+}
+// One trade's fields as entries no larger than the service keeps. A field
+// too large on its own is not sent, and that is recorded, never silent.
+function syncEntriesFor(kind, tradeId, fields, his){
+  const at = new Date().toISOString(), out = [];
+  if(kind === 'remove') return [{ id: 's' + newLogId().slice(1), at, kind, tradeId }];
+  let cur = {}, size = 0;
+  const flush = () => { if(Object.keys(cur).length) out.push({ id: 's' + newLogId().slice(1), at, kind: 'put', tradeId, fields: cur, his }); cur = {}; size = 0; };
+  for(const [k, v] of Object.entries(fields)){
+    const n = JSON.stringify(v).length + k.length + 8;
+    if(n > SYNC_MAX_ENTRY){ noteProblem('sync', `the ${k} of trade ${tradeId} is too large to share and was not sent`); continue; }
+    if(size + n > SYNC_MAX_ENTRY) flush();
+    cur[k] = v; size += n;
+  }
+  flush();
+  return out;
+}
+// Called by saveTrades after a write lands: what changed, as entries to send.
+function queueSyncChanges(oldText, newList){
+  if(syncApplying || !readSync().on) return;
+  let old = [];
+  try{ old = JSON.parse(oldText || '[]'); if(!Array.isArray(old)) old = []; }catch(e){ old = []; }
+  const before = new Map(old.map(x => [String(x && x.id), x]));
+  const after = new Map((newList || []).map(x => [String(x && x.id), x]));
+  const entries = [];
+  for(const [id, t] of after){
+    if(!t) continue;
+    const o = before.get(id);
+    const keys = o ? Object.keys(Object.assign({}, o, t)).filter(k => JSON.stringify(o[k]) !== JSON.stringify(t[k])) : Object.keys(t);
+    const fields = syncFieldsOf(t, keys);
+    if(!o) fields.id = t.id;
+    // Every change names the trade's two broker fills as well as its id, so
+    // a device holding the same trade under its own id still finds it
+    // (Gemini 2026-12-03-34).
+    if(Object.keys(fields).length && fillPair(t)) fields.fills = t.fills;
+    if(Object.keys(fields).length) entries.push(...syncEntriesFor('put', id, fields, Object.keys(t.userSet || {}).filter(k => t.userSet[k])));
+  }
+  for(const [id] of before) if(!after.has(id)) entries.push(...syncEntriesFor('remove', id));
+  if(!entries.length) return;
+  try{ localStorage.setItem(SYNC_OUTBOX, JSON.stringify(readSyncOutbox().concat(entries))); }
+  catch(e){ noteProblem('sync', `${entries.length} change(s) could not be kept for your other devices: there is no room on this phone`); }
+}
+const blankVal = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
+const fillPair = t => Array.isArray(t && t.fills) && t.fills.length >= 2 ? String(t.fills[0]) + '+' + String(t.fills[1]) : null;
+// Pure: the journal and the entries in, the journal after them out, with
+// what was added, changed, removed and kept apart. `pending` maps
+// tradeId -> Set of fields changed here and not yet sent. `aliases` maps
+// another device's id for a trade to this device's id for the same trade
+// (found once by its fill pair, then kept), so a later change or removal
+// that names only the other device's id still lands (Gemini 2026-12-03-34).
+function applySyncEntries(list, entries, pending, aliases){
+  const out = list.slice();
+  const alias = Object.assign({}, aliases || {});
+  const byId = new Map(out.map((t, i) => [String(t && t.id), i]));
+  const byPair = new Map();
+  out.forEach((t, i) => { const p = fillPair(t); if(p) byPair.set(p, i); });
+  const res = { added: 0, changed: 0, removed: 0, conflicts: [], orphans: 0 };
+  const touched = new Set();
+  const find = tid => { let i = byId.get(tid); if(i == null && alias[tid] != null) i = byId.get(String(alias[tid])); return i; };
+  for(const e of entries){
+    const tid = String(e.tradeId);
+    if(e.kind === 'remove'){
+      const i = find(tid);
+      if(i != null && out[i]){ const p = fillPair(out[i]); byId.delete(String(out[i].id)); if(p) byPair.delete(p); out[i] = null; res.removed++; }
+      continue;
+    }
+    const f = e.fields || {};
+    let i = find(tid);
+    if(i == null){ const p = fillPair(f); if(p && byPair.has(p)) i = byPair.get(p); }
+    if(i != null && out[i] && String(out[i].id) !== tid) alias[tid] = String(out[i].id);
+    if(i == null || !out[i]){
+      if(f.id == null){ res.orphans++; continue; }       // a change for a trade this device never had
+      const t = Object.assign({}, f);
+      out.push(t); byId.set(String(t.id), out.length - 1);
+      const p = fillPair(t); if(p) byPair.set(p, out.length - 1);
+      res.added++;
+      continue;
+    }
+    const t = Object.assign({}, out[i]);
+    const his = new Set(e.his || []);
+    const mine = pending.get(String(t.id)) || new Set();
+    let did = false;
+    for(const [k, v] of Object.entries(f)){
+      if(k === 'id') continue;
+      if(mine.has(k)) continue;                          // changed here, not sent yet: this one goes later
+      const local = t[k];
+      if(JSON.stringify(local) === JSON.stringify(v)) continue;
+      if(k === 'userSet'){
+        const u = Object.assign({}, local || {});
+        for(const [kk, vv] of Object.entries(v || {})) if(vv) u[kk] = true;
+        if(JSON.stringify(u) !== JSON.stringify(local || {})){ t.userSet = u; did = true; }
+        continue;
+      }
+      if(SYNC_FACTS.has(k)){
+        if(blankVal(local)){ t[k] = v; did = true; }
+        else if(!blankVal(v)) res.conflicts.push({ at: new Date().toISOString(), tradeId: String(t.id), field: k, kind: 'fact', kept: local, other: v, device: e.device || null });
+        continue;
+      }
+      if(his.has(k)){
+        if(t.userSet && t.userSet[k] && !blankVal(local)) res.conflicts.push({ at: new Date().toISOString(), tradeId: String(t.id), field: k, kind: 'replaced', kept: v, replaced: local, device: e.device || null });
+        t[k] = v; t.userSet = Object.assign({}, t.userSet || {}, { [k]: true }); did = true;
+        continue;
+      }
+      if(blankVal(local)){ t[k] = v; did = true; }        // a machine-written field only fills a blank
+    }
+    if(did){ out[i] = t; if(!touched.has(i)){ touched.add(i); res.changed++; } }
+  }
+  res.list = out.filter(Boolean);
+  res.aliases = alias;
+  return res;
+}
+function syncPendingMap(){
+  const m = new Map();
+  for(const e of readSyncOutbox()){
+    if(e.kind !== 'put') continue;
+    const s = m.get(String(e.tradeId)) || new Set();
+    Object.keys(e.fields || {}).forEach(k => s.add(k));
+    m.set(String(e.tradeId), s);
+  }
+  return m;
+}
+async function syncFetch(path, opts){
+  const url = backendUrl();
+  if(!url) return { ok: false, why: 'no service address on this device' };
+  let r;
+  try{ r = await fetch(url + path, opts); }catch(e){ return { ok: false, why: 'could not reach the service' }; }
+  if(r.status === 404) return { ok: false, why: 'the service is an older build without the shared journal' };
+  const j = await r.json().catch(() => null);
+  if(!r.ok || !j) return { ok: false, why: `the service answered ${r.status}${j && (j.error || j.reason) ? ': ' + (j.error || j.reason) : ''}` };
+  return { ok: true, body: j };
+}
+async function syncPush(){
+  let box = readSyncOutbox();
+  const device = syncDevice();
+  while(box.length){
+    const batch = box.slice(0, 100);
+    const r = await syncFetch('/api/sync/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device, entries: batch }) });
+    if(!r.ok) return r;
+    const done = new Set([].concat(r.body.accepted || [], r.body.already || []));
+    for(const x of (r.body.refused || [])){ done.add(x.id); noteProblem('sync', `the service refused a change for your other devices (${x.why})`); }
+    box = readSyncOutbox().filter(e => !done.has(e.id));
+    try{ localStorage.setItem(SYNC_OUTBOX, JSON.stringify(box)); }catch(e){}
+    if(!done.size) return { ok: false, why: 'the service took none of the changes' };
+  }
+  return { ok: true };
+}
+// Everything after this device's last position. Applied in one write.
+async function syncPull({ dryRun } = {}){
+  const s = readSync();
+  let after = dryRun ? 0 : (s.lastSeq || 0);
+  const entries = [];
+  for(let page = 0; page < 50; page++){
+    const r = await syncFetch('/api/sync/pull?after=' + after);
+    if(!r.ok) return r;
+    entries.push(...(r.body.entries || []));
+    if(r.body.next === after || !(r.body.entries || []).length) break;
+    after = r.body.next;
+  }
+  const res = applySyncEntries(loadTrades(), entries, syncPendingMap(), s.aliases || {});
+  if(dryRun) return Object.assign({ ok: true, entries: entries.length, next: after }, res);
+  if(res.added || res.changed || res.removed){
+    syncApplying = true;
+    let w;
+    try{ w = saveTrades(res.list); }finally{ syncApplying = false; }
+    if(!w.ok) return { ok: false, why: 'the changes from your other devices could not be saved: ' + w.reason };
+  }
+  noteSyncConflicts(res.conflicts);
+  const t = readSync(); t.aliases = res.aliases; t.lastSeq = after; t.lastPullAt = Date.now(); t.lastResult = { added: res.added, changed: res.changed, removed: res.removed, conflicts: res.conflicts.length, orphans: res.orphans }; writeSync(t);
+  if(res.added || res.changed || res.removed){ try{ renderJournal(); fxRenderHome(); }catch(e){} }
+  return Object.assign({ ok: true, entries: entries.length }, res);
+}
+// Send, then read. One at a time; at most every five minutes unless forced.
+async function runSync(force){
+  const s = readSync();
+  if(!s.on) return { ok: true, skipped: 'off' };
+  if(syncRunning) return syncRunning;
+  if(!force && s.lastPullAt && Date.now() - s.lastPullAt < SYNC_EVERY_MS) return { ok: true, skipped: 'recent' };
+  syncRunning = (async () => {
+    const p = await syncPush();
+    if(!p.ok){ noteProblem('sync', 'changes not sent yet: ' + p.why); }
+    const r = await syncPull();
+    if(!r.ok) noteProblem('sync', 'could not read your other devices\' changes: ' + r.why);
+    try{ drawSchwabCheckLine(); }catch(e){}
+    return r;
+  })().finally(() => { syncRunning = null; });
+  return syncRunning;
+}
+// THE TEST RUN: what turning it on would do here. Writes nothing.
+async function syncTestRun(){
+  const r = await syncPull({ dryRun: true });
+  if(!r.ok) return { ok: false, text: 'Test run could not finish: ' + r.why };
+  const n = loadTrades().length;
+  const text = r.entries === 0
+    ? `Test run (nothing written): the shared journal is empty, so this device would start it by sending its ${n} trade${n === 1 ? '' : 's'}.`
+    : `Test run (nothing written): the shared journal holds ${r.entries} change${r.entries === 1 ? '' : 's'}. Turning it on here would add ${r.added} trade${r.added === 1 ? '' : 's'}, update ${r.changed}, remove ${r.removed}, and keep ${r.conflicts.length} value${r.conflicts.length === 1 ? '' : 's'} apart (Details)${r.orphans ? `; ${r.orphans} change${r.orphans === 1 ? '' : 's'} for trades this device never had would be skipped` : ''}. Then this device's own trades go into the shared journal.`;
+  return { ok: true, text, result: { added: r.added, changed: r.changed, removed: r.removed, conflicts: r.conflicts, orphans: r.orphans, entries: r.entries } };
+}
+// TURN IT ON: read the shared journal into this one, then send this
+// device's whole journal (a trade already there by id or fill pair is
+// merged, never duplicated, by the same rules on every device).
+async function syncTurnOn(){
+  syncDevice();
+  const t0 = readSync(); t0.on = true; t0.lastSeq = 0; t0.joinedAt = new Date().toISOString(); writeSync(t0);
+  const r = await syncPull();
+  if(!r.ok){ const t = readSync(); t.on = false; writeSync(t); return { ok: false, text: 'Not turned on: ' + r.why }; }
+  const all = loadTrades();
+  const entries = [];
+  for(const t of all) entries.push(...syncEntriesFor('put', String(t.id), Object.assign(syncFieldsOf(t, Object.keys(t)), { id: t.id }), Object.keys(t.userSet || {}).filter(k => t.userSet[k])));
+  try{ localStorage.setItem(SYNC_OUTBOX, JSON.stringify(readSyncOutbox().concat(entries))); }
+  catch(e){ return { ok: false, text: 'Turned on, but this device\'s trades could not be queued: there is no room on this phone' }; }
+  const p = await syncPush();
+  try{ drawSchwabCheckLine(); }catch(e){}
+  return { ok: true, text: `Turned on. Read ${r.entries} change${r.entries === 1 ? '' : 's'} from your other devices (added ${r.added}, updated ${r.changed}, removed ${r.removed}); this device's ${all.length} trade${all.length === 1 ? '' : 's'} ${p.ok ? 'sent' : 'kept to send: ' + p.why}.` };
+}
+// The phrase on the Checks line, only while it is on.
+function syncLinePart(){
+  const s = readSync();
+  if(!s.on) return '';
+  const n = readSyncOutbox().length;
+  if(n) return ` · ${n} change${n === 1 ? '' : 's'} not yet on your other devices`;
+  if(!s.lastPullAt || Date.now() - s.lastPullAt > 24 * 3600 * 1000) return ' · your other devices not checked today';
+  return ' · same on all your devices';
+}
+function syncDetailsLine(){
+  const s = readSync(), p = readProblem('sync'), c = readSyncConflicts();
+  return `shared journal: ${s.on ? 'on' : 'off'}${s.device ? ' · device ' + s.device.slice(-6) : ''} · position ${s.lastSeq || 0} · waiting to send ${readSyncOutbox().length}`
+    + (s.lastPullAt ? ` · last read ${new Date(s.lastPullAt).toLocaleString()}` : '')
+    + (s.lastResult ? ` · last: +${s.lastResult.added} added, ${s.lastResult.changed} updated, ${s.lastResult.removed} removed, ${s.lastResult.conflicts} kept apart${s.lastResult.orphans ? ', ' + s.lastResult.orphans + ' skipped' : ''}` : '')
+    + (c.length ? `\n  kept apart (${c.length}): ` + c.slice(-5).map(x => `${x.tradeId} ${x.field} ${x.kind === 'fact' ? 'kept ' + JSON.stringify(x.kept) + ', other device has ' + JSON.stringify(x.other) : 'now ' + JSON.stringify(x.kept) + ', was ' + JSON.stringify(x.replaced)}`).join(' | ') : '')
+    + (p ? ` · last problem: ${p.text} (${new Date(p.at).toLocaleString()})` : '');
+}
 function changeLogLine(){
   const box = readChangeOutbox(), p = readProblem('changeLog');
   let lost = null; try{ lost = JSON.parse(localStorage.getItem(CHANGE_LOG_LOST) || 'null'); }catch(e){}
@@ -7700,6 +7994,8 @@ function toggleTechDetails(){
   if(sm){ sm.style.display = opening ? 'block' : 'none'; if(opening) renderStorageMoveBox().catch(()=>{}); }
   const mt = document.getElementById('missingTradesBox');
   if(mt){ mt.style.display = opening ? 'block' : 'none'; if(opening){ try{ renderMissingTradesBox(); }catch(e){ mt.textContent = 'The missing trades could not be shown: ' + ((e && e.message) || e); } } }
+  const sb = document.getElementById('syncBox');
+  if(sb){ sb.style.display = opening ? 'block' : 'none'; if(opening){ try{ renderSyncBox(); }catch(e){ sb.textContent = 'The shared journal could not be shown: ' + ((e && e.message) || e); } } }
   if(opening){
     refreshTechDetails();
     if(!techTimer) techTimer = setInterval(refreshTechDetails, 5000);
@@ -8348,7 +8644,8 @@ async function renderChecklist(){
      <div id="techDetails" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:10.5px; color:var(--text-dim); line-height:1.45; white-space:pre-wrap; word-break:break-word;">${escapeHtml(techText())}</div>
      <div id="stepEBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
      <div id="storageMoveBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
-     <div id="missingTradesBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
+     <div id="missingTradesBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
+     <div id="syncBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
   // The daily Schwab check: the stored answer at once, a fresh one if it is
   // more than six hours old.
   drawSchwabCheckLine();
@@ -8740,6 +9037,32 @@ async function autoAddAuthorizedMidnightTrades(){
   }
   return r;
 }
+// Behind Details only (plan B): the shared journal's test run, turning it
+// on, and turning it off. Each tap is his, after his words.
+function renderSyncBox(message){
+  const box = document.getElementById('syncBox');
+  if(!box) return;
+  const s = readSync();
+  box.innerHTML = `<div style="font-weight:600; color:var(--text);">One journal on all your devices</div>`
+    + `<div style="margin-top:4px;">${s.on ? 'On on this device.' : 'Off on this device. Export your journal first (Journal → Settings, import &amp; export).'}</div>`
+    + (message ? `<div style="margin-top:6px; color:var(--text);">${escapeHtml(message)}</div>` : '')
+    + `<div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">`
+    + (s.on ? `<button class="secondary" onclick="syncTap('off')">Turn off on this device</button>`
+            : `<button class="secondary" onclick="syncTap('test')">Test run</button><button class="secondary" onclick="syncTap('on')">Turn on</button>`)
+    + `</div>`;
+}
+async function syncTap(which){
+  renderSyncBox(which === 'test' ? 'Running the test…' : 'Working…');
+  let r;
+  try{
+    if(which === 'test') r = await syncTestRun();
+    else if(which === 'on') r = await syncTurnOn();
+    else { const s = readSync(); s.on = false; writeSync(s); r = { ok: true, text: 'Turned off on this device. Your journal here is unchanged.' }; }
+  }catch(e){ r = { ok: false, text: 'Stopped: ' + ((e && e.message) || e) }; }
+  noteProblem('sync', (which === 'test' ? 'test run: ' : which + ': ') + r.text);
+  renderSyncBox(r.text);
+  try{ drawSchwabCheckLine(); }catch(e){}
+}
 function renderMissingTradesBox(message){
   const box = document.getElementById('missingTradesBox');
   if(!box) return;
@@ -8767,7 +9090,7 @@ function schwabCheckLineFrom(r){
     ? ` · Schwab copy last brought up to date ${x.coveredDate}` : '';
   if(!x.problems){
     return `Matches Schwab through ${x.coveredDate} · no duplicates`
-      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + changeLogPart() + stale;
+      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + changeLogPart() + syncLinePart() + stale;
   }
   const sum = (l, k) => l.reduce((s, i) => s + (i[k] || 0), 0);
   const parts = [];
@@ -8956,6 +9279,7 @@ function techText(){
     stepOneLine(),
     schwabCheckDetailsText(),
     changeLogLine(),
+    syncDetailsLine(),
     `last rebuild ask: ${when(ask)}${ask && ask.forced ? ' (forced)' : ''}`,
     dec ? `rebuild declined: ${dec.text} (${when(dec)})` : 'rebuild not declined',
     rp ? `rebuild problem: ${rp.text} (${when(rp)})` : 'no rebuild problem',
@@ -12022,6 +12346,13 @@ journalReady.then(() => startAutoPoll());
 // Changes kept on the phone are sent when the app opens and every minute
 // after, until the service has them all.
 journalReady.then(() => { setTimeout(() => flushChangeLog().catch(() => {}), 5000); setInterval(() => flushChangeLog().catch(() => {}), 60000); });
+// The shared journal, only once he has turned it on: when the app opens,
+// when it comes back, and at most every five minutes while open.
+journalReady.then(() => {
+  setTimeout(() => runSync(true).catch(() => {}), 7000);
+  setInterval(() => runSync(false).catch(() => {}), 60000);
+  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') runSync(true).catch(() => {}); });
+});
 
 // The journal put back to the three months he asked for. Its own attempt
 // and its own catch: something that must happen cannot sit downstream of
```
