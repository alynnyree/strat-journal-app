# Review (asked again as 34; earlier asks NOT REVIEWED -- Gemini busy) the CODE for plan B, one journal on all his devices (the plan passed in 2026-12-03-27; the owner approved it on 3 Dec)

Built as planned, with these choices:
- The service keeps ONE append-only list (journalSync.js), separate from
  the change log. Order is the service's list order, never device clocks
  (your note in 27). The routes sit behind the app key.
- The app (index.html) is OFF until he taps "Turn on" behind Details,
  after a "Test run" that writes nothing. Every save sends what changed
  (queueSyncChanges); chart bars and pictures are not sent.
- Pull applies EVERY entry in list order, the device's own included,
  through applySyncEntries (pure):
  - Schwab facts are never merged: a blank is filled, a disagreement is
    kept apart;
  - a hand-set field (his) is taken, and the value it replaces is kept
    apart;
  - a machine field only fills a blank;
  - a field changed here and not yet sent is never overwritten;
  - one trade on two devices is matched by its fill pair, never by shape;
  - a remove removes;
  - a change for a trade this device never had is skipped and counted.
- Applying the other devices' changes sends nothing back and adds nothing
  to the change log (the device that made the change logged it).
- Free limits: about 4 storage commands per entry sent and 3 per read. It
  reads when the app opens or comes back, and at most every 5 minutes.

Checks:
- service tests/journal-sync.js, 13 checks, real Redis: kept once, listed
  once even after a failure part-way, in order, read from any position,
  bad entries refused, nothing else touched, behind the key. Listing twice
  fails 7 checks.
- app tests/shared-journal.js, 21 checks: two simulated devices and a
  stand-in service with the same rules. Deliberate faults, each caught:
  - merging money fails J2 and J5;
  - dropping the unsent-change rule fails P1;
  - echoing into the change log fails E3;
  - matching by id only (not fill pair) duplicates a trade, J3.

Questions: can a trade be duplicated, lost, or have its money changed? Can
his hand edit be lost without a record? Can it loop (echo)? Anything over
the free limits?

## Service
```js
// ONE JOURNAL ON ALL HIS DEVICES -- the service's shared copy (owner, 3 Dec
// 2026: "I approve the shared journal plan"; plan B, Gemini PASS
// 2026-12-03-27).
//
// The phone stays the working copy. Each device sends what it changed, and
// fetches what the others changed, from ONE ordered list kept here. It is
// append-only, like the change log: an entry is stored once (SET NX on its
// id), its id appended to the list once, and there is no route that edits
// or removes anything. A removed trade is an entry saying so, never an
// erasure. Order is the LIST's order (the order the service received
// them), never a device's clock (Gemini's note: phone clocks can be wrong).
//
// It never reads or writes the trade queue, the broker ledger or the
// change log. Merging happens on each device, by the rules in the app.
// Free limits (Upstash): about four storage commands per entry sent and
// three per fetch; a device fetches when the app opens or comes back, and
// at most every five minutes while open.
const express = require('express');
const { wrap } = require('./asyncRoute');

const ENTRY = id => `sync:e:${id}`;
const LISTED = id => `sync:l:${id}`;
const LIST = 'sync:list';
const ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const DEVICE_RE = /^[A-Za-z0-9-]{8,64}$/;
const MAX_ENTRY = 20000, MAX_BATCH = 200, MAX_PULL = 200;

let store = null;
function redis() {
  if (store) return store;
  if (!process.env.UPSTASH_REDIS_REST_URL) return null;
  const { Redis } = require('@upstash/redis');
  store = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
  return store;
}
function useStore(r) { store = r; }

function checkEntry(e, device) {
  if (!e || typeof e !== 'object') return 'not an entry';
  if (!ID_RE.test(String(e.id || ''))) return 'no valid entry id';
  if (!['put', 'remove'].includes(e.kind)) return 'unknown kind';
  if (e.tradeId == null || String(e.tradeId).length > 120) return 'no trade id';
  if (e.kind === 'put' && (!e.fields || typeof e.fields !== 'object' || Array.isArray(e.fields))) return 'a put carries no fields';
  if (!DEVICE_RE.test(String(device || ''))) return 'no valid device id';
  return null;
}

async function push(entries, device) {
  const r = redis();
  if (!r) return { error: 'the service has no storage set up' };
  const out = { accepted: [], already: [], refused: [] };
  for (const e of (entries || []).slice(0, MAX_BATCH)) {
    const why = checkEntry(e, device);
    if (why) { out.refused.push({ id: (e && e.id) ?? null, why }); continue; }
    const id = String(e.id);
    const body = JSON.stringify({ id, device: String(device), at: e.at || null, kind: e.kind, tradeId: String(e.tradeId),
      fields: e.kind === 'put' ? e.fields : null, his: Array.isArray(e.his) ? e.his.map(String) : [],
      receivedAt: new Date().toISOString() });
    if (body.length > MAX_ENTRY) { out.refused.push({ id, why: 'entry too large' }); continue; }
    const created = await r.set(ENTRY(id), body, { nx: true });
    // Listed once. A store that kept the entry but lost the append (a
    // restart in between) is finished by the resend, never lost.
    const listed = await r.get(LISTED(id));
    if (!listed) { await r.rpush(LIST, id); await r.set(LISTED(id), '1', { nx: true }); }
    (created === 'OK' ? out.accepted : out.already).push(id);
  }
  out.total = await r.llen(LIST);
  return out;
}

// Entries after position `after` (0 = from the start), in the order the
// service received them. `next` is where to ask from next time.
async function pull(after, limit) {
  const r = redis();
  if (!r) return { error: 'the service has no storage set up' };
  const from = Math.max(0, Math.floor(Number(after) || 0));
  const n = Math.min(Math.max(Number(limit) || MAX_PULL, 1), MAX_PULL);
  const total = await r.llen(LIST);
  if (from >= total) return { total, next: from, entries: [] };
  const ids = await r.lrange(LIST, from, from + n - 1);
  const vals = ids.length ? await r.mget(...ids.map(ENTRY)) : [];
  const entries = [], unreadable = [];
  vals.forEach((v, i) => {
    try { const e = typeof v === 'string' ? JSON.parse(v) : v; if (e && e.id) entries.push(Object.assign(e, { seq: from + i })); else unreadable.push(ids[i]); }
    catch (err) { unreadable.push(ids[i]); }
  });
  return { total, next: from + ids.length, entries, unreadable };
}

const router = express.Router();
router.post('/sync/push', wrap(async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.entries)) return res.status(400).json({ reason: 'no entries were sent' });
  const out = await push(b.entries, b.device);
  res.status(out.error ? 503 : 200).json(out);
}));
router.get('/sync/pull', wrap(async (req, res) => {
  const out = await pull(req.query.after, req.query.limit);
  res.set('Cache-Control', 'no-store');
  res.status(out.error ? 503 : 200).json(out);
}));

module.exports = { router, push, pull, useStore, ENTRY, LIST };
```

## App diff (index.html, the shared-journal change)
```diff
diff --git a/index.html b/index.html
index b464f70..7c7dca0 100644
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
@@ -1575,6 +1579,285 @@ async function flushChangeLog(){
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
+// tradeId -> Set of fields changed here and not yet sent.
+function applySyncEntries(list, entries, pending){
+  const out = list.slice();
+  const byId = new Map(out.map((t, i) => [String(t && t.id), i]));
+  const byPair = new Map();
+  out.forEach((t, i) => { const p = fillPair(t); if(p) byPair.set(p, i); });
+  const res = { added: 0, changed: 0, removed: 0, conflicts: [], orphans: 0 };
+  const touched = new Set();
+  for(const e of entries){
+    const tid = String(e.tradeId);
+    if(e.kind === 'remove'){
+      const i = byId.get(tid);
+      if(i != null && out[i]){ out[i] = null; byId.delete(tid); res.removed++; }
+      continue;
+    }
+    const f = e.fields || {};
+    let i = byId.get(tid);
+    if(i == null){ const p = fillPair(f); if(p && byPair.has(p)) i = byPair.get(p); }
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
+  const res = applySyncEntries(loadTrades(), entries, syncPendingMap());
+  if(dryRun) return Object.assign({ ok: true, entries: entries.length, next: after }, res);
+  if(res.added || res.changed || res.removed){
+    syncApplying = true;
+    let w;
+    try{ w = saveTrades(res.list); }finally{ syncApplying = false; }
+    if(!w.ok) return { ok: false, why: 'the changes from your other devices could not be saved: ' + w.reason };
+  }
+  noteSyncConflicts(res.conflicts);
+  const t = readSync(); t.lastSeq = after; t.lastPullAt = Date.now(); t.lastResult = { added: res.added, changed: res.changed, removed: res.removed, conflicts: res.conflicts.length, orphans: res.orphans }; writeSync(t);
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
@@ -7646,6 +7929,8 @@ function toggleTechDetails(){
   if(sm){ sm.style.display = opening ? 'block' : 'none'; if(opening) renderStorageMoveBox().catch(()=>{}); }
   const mt = document.getElementById('missingTradesBox');
   if(mt){ mt.style.display = opening ? 'block' : 'none'; if(opening){ try{ renderMissingTradesBox(); }catch(e){ mt.textContent = 'The missing trades could not be shown: ' + ((e && e.message) || e); } } }
+  const sb = document.getElementById('syncBox');
+  if(sb){ sb.style.display = opening ? 'block' : 'none'; if(opening){ try{ renderSyncBox(); }catch(e){ sb.textContent = 'The shared journal could not be shown: ' + ((e && e.message) || e); } } }
   if(opening){
     refreshTechDetails();
     if(!techTimer) techTimer = setInterval(refreshTechDetails, 5000);
@@ -8294,7 +8579,8 @@ async function renderChecklist(){
      <div id="techDetails" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:10.5px; color:var(--text-dim); line-height:1.45; white-space:pre-wrap; word-break:break-word;">${escapeHtml(techText())}</div>
      <div id="stepEBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
      <div id="storageMoveBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
-     <div id="missingTradesBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
+     <div id="missingTradesBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>
+     <div id="syncBox" style="display:none; margin-top:8px; padding:10px; border-radius:8px; background:var(--panel); border:1px solid var(--border); font-size:11px; color:var(--text-dim); line-height:1.45;"></div>`;
   // The daily Schwab check: the stored answer at once, a fresh one if it is
   // more than six hours old.
   drawSchwabCheckLine();
@@ -8686,6 +8972,32 @@ async function autoAddAuthorizedMidnightTrades(){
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
@@ -8713,7 +9025,7 @@ function schwabCheckLineFrom(r){
     ? ` · Schwab copy last brought up to date ${x.coveredDate}` : '';
   if(!x.problems){
     return `Matches Schwab through ${x.coveredDate} · no duplicates`
-      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + changeLogPart() + stale;
+      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + changeLogPart() + syncLinePart() + stale;
   }
   const sum = (l, k) => l.reduce((s, i) => s + (i[k] || 0), 0);
   const parts = [];
@@ -8902,6 +9214,7 @@ function techText(){
     stepOneLine(),
     schwabCheckDetailsText(),
     changeLogLine(),
+    syncDetailsLine(),
     `last rebuild ask: ${when(ask)}${ask && ask.forced ? ' (forced)' : ''}`,
     dec ? `rebuild declined: ${dec.text} (${when(dec)})` : 'rebuild not declined',
     rp ? `rebuild problem: ${rp.text} (${when(rp)})` : 'no rebuild problem',
@@ -11956,6 +12269,13 @@ journalReady.then(() => startAutoPoll());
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
