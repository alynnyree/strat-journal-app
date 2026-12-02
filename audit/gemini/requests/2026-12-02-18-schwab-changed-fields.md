# Review: say WHAT Schwab changed in a record it sent again differently

Context: the service keeps a permanent, append-only copy of the owner's
Schwab records. When Schwab later sends the same record with different
content, the first copy is kept and the new one is stored beside it as a
"revision" (create-only). The app's daily check already names such records
("Schwab changed 2 record(s) after sending them: <ids>"), but not what
changed, so nobody can judge whether it matters.

Change (read-only on both sides; nothing is written, neither copy is
preferred, the daily check keeps using the FIRST copy exactly as before):
- Service ledgerFills.js readOptionFills: for up to 50 revision entries,
  read the revision and the original and list every differing leaf
  (path, old value, new value; absent marked as absent, not null), up to 30
  per record with a "+N more" count. If either copy cannot be read, says
  which, with fields: null -- never an empty list ("nothing changed").
  Served in the existing authenticated read-only route as `revisions`.
- App: Details only (behind the existing Details tap, nothing new on his
  screen): "what Schwab changed (the check keeps using the first copy):
  <id>: status "VALID" -> "CANCELED"; netAmount -42.66 -> (absent)". If the
  service is older and sends no `revisions`: "not told (the service is
  older than this app)".

Checks: service tests/ledger-auto.js C10-C12 (unreadable revision says so;
three changed fields listed with both values; the original copy is still
what the check reads and reading writes nothing). Making the diff return
nothing fails C11. App tests/schwab-check.js P29-P30.

Question: can this change any stored record, or change what the daily check
counts? Is "absent" vs null ever confused?

## Service diff
```diff
diff --git a/ledgerFills.js b/ledgerFills.js
index 4a380e5..70cb05f 100644
--- a/ledgerFills.js
+++ b/ledgerFills.js
@@ -23,6 +23,31 @@ const asObject = v => (typeof v === 'string' ? JSON.parse(v) : v);
 const NY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
 const nyDate = iso => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? null : NY.format(d); };
 
+// Every leaf where two copies of one Schwab record differ: its path, what
+// the first copy said, what the later one says (absent = undefined -> null
+// with present:false, so "missing" is never read as "null").
+function changedFields(a, b, path = '', out = []) {
+  const isObj = v => v !== null && typeof v === 'object';
+  if (isObj(a) && isObj(b)) {
+    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
+    for (const k of keys) {
+      const p = path ? `${path}.${k}` : k;
+      if (!(k in a)) out.push({ path: p, was: null, wasPresent: false, now: shortValue(b[k]), nowPresent: true });
+      else if (!(k in b)) out.push({ path: p, was: shortValue(a[k]), wasPresent: true, now: null, nowPresent: false });
+      else changedFields(a[k], b[k], p, out);
+    }
+    return out;
+  }
+  if (JSON.stringify(a) !== JSON.stringify(b)) out.push({ path: path || '(whole record)', was: shortValue(a), wasPresent: true, now: shortValue(b), nowPresent: true });
+  return out;
+}
+const shortValue = v => {
+  if (v === undefined) return null;
+  if (v === null || typeof v !== 'object') return typeof v === 'string' && v.length > 120 ? v.slice(0, 117) + '...' : v;
+  const t = JSON.stringify(v);
+  return t.length > 120 ? t.slice(0, 117) + '...' : t;
+};
+
 async function readOptionFills(options = {}) {
   const r = options.redis || store();
   const from = /^\d{4}-\d{2}-\d{2}$/.test(options.from || '') ? options.from : '0000-01-01';
@@ -62,16 +87,31 @@ async function readOptionFills(options = {}) {
   // A revision is Schwab handing back the same record with different
   // content: kept beside the original, never over it. Each is a contradiction
   // the check must report, not resolve.
-  const revKeys = await scanKeys(r, `${PREFIX}rev:*`);
+  const revKeys = (await scanKeys(r, `${PREFIX}rev:*`)).sort();
   const revisedIds = [...new Set(revKeys.map(k => k.slice(`${PREFIX}rev:`.length).split(':')[0]))].sort();
+  // What changed, field by field, so a revision can be judged rather than
+  // only counted. Read only; neither copy is touched or preferred.
+  const revisions = [];
+  for (const k of revKeys.slice(0, 50)) {
+    const id = k.slice(`${PREFIX}rev:`.length).split(':')[0];
+    let rev = null, orig = null;
+    try { rev = asObject(await r.get(k)); } catch (e) { rev = null; }
+    try { orig = asObject(await r.get(`${PREFIX}rec:${id}`)); } catch (e) { orig = null; }
+    if (!rev || !rev.raw || !orig || !orig.raw) {
+      revisions.push({ id, fields: null, why: !orig || !orig.raw ? 'the original copy could not be read' : 'the changed copy could not be read' });
+      continue;
+    }
+    const all = changedFields(orig.raw, rev.raw);
+    revisions.push({ id, fields: all.slice(0, 30), more: Math.max(0, all.length - 30) });
+  }
   const cov = await ledgerAuto.coverage({ redis: r });
   fills.sort((a, b) => (a.tradeDate < b.tradeDate ? -1 : a.tradeDate > b.tradeDate ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
   return {
     readOnly: true, schema: 'ledger-option-fills/v1', from,
     coveredThrough: cov.coveredThrough, coverageBasis: cov.basis,
     automatic: cov.state ? { lastAttemptAt: cov.state.lastAttemptAt || null, lastResult: cov.state.lastResult || null } : null,
-    ledgerRecords: records, revisedIds, unreadable, fills,
+    ledgerRecords: records, revisedIds, revisions, unreadable, fills,
   };
 }
 
-module.exports = { readOptionFills, nyDate };
+module.exports = { readOptionFills, nyDate, changedFields };
diff --git a/tests/ledger-auto.js b/tests/ledger-auto.js
index 8bdcb26..c5f19e2 100644
--- a/tests/ledger-auto.js
+++ b/tests/ledger-auto.js
@@ -161,6 +161,19 @@ const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else {
     check('C8 how far the ledger is known complete travels with the fills', out.coveredThrough === '2026-11-30T15:00:00.000Z' && out.coverageBasis === 'automatic');
     const all = await readOptionFills({ redis: r });
     check('C9 with no date given, every option record is returned', all.fills.length === 4);
+    check('C10 a changed copy that cannot be read says so, never "nothing changed"', out.revisions.length === 1 && out.revisions[0].fields === null && /changed copy could not be read/.test(out.revisions[0].why), out.revisions);
+    // Schwab hands the buy back later with a different status and one field gone.
+    const later = JSON.parse(JSON.stringify(buy)); later.status = 'CANCELED'; delete later.netAmount; later.transferItems[0].price = 0.13;
+    r.db.set(brokerLedger.REV('900000000001', 'def'), JSON.stringify(Object.assign(entry(later), { revisionOf: { identity: '900000000001' } })));
+    const w0 = r.writes.length;
+    const out2 = await readOptionFills({ redis: r, from: '2026-05-01' });
+    const rv = out2.revisions.find(x => x.id === '900000000001');
+    const f = rv && rv.fields;
+    check('C11 what Schwab changed is listed field by field, with both values', f && f.length === 3
+      && f.some(x => x.path === 'status' && x.was === buy.status && x.now === 'CANCELED')
+      && f.some(x => x.path === 'netAmount' && x.was === buy.netAmount && x.nowPresent === false && x.now === null)
+      && f.some(x => x.path === 'transferItems.0.price' && x.was === 0.12 && x.now === 0.13), rv);
+    check('C12 the daily check still reads the ORIGINAL copy; reading wrote nothing', out2.fills.find(x => x.id === '900000000001').netAmount === buy.netAmount && r.writes.length === w0);
   }
 
   console.log(`\n${pass} passed, ${fail} failed`);
```

## App diff
```diff
diff --git a/index.html b/index.html
index ce301d0..e87787a 100644
--- a/index.html
+++ b/index.html
@@ -8314,2 +8314,3 @@ function compareJournalToSchwab(trades, ledger, opts = {}){
     revisedIds: ledger.revisedIds || [], unreadable: (ledger.unreadable || []).length,
+    revisions: Array.isArray(ledger.revisions) ? ledger.revisions : null,
   };
@@ -8644,2 +8645,5 @@ function schwabCheckDetailsText(){
     + (x.revisedIds.length ? ` · Schwab changed ${x.revisedIds.length} record(s) after sending them: ${x.revisedIds.slice(0, 5).join(', ')}` : '')
+    + (x.revisedIds.length ? (x.revisions == null ? '\n  what Schwab changed: not told (the service is older than this app)'
+        : list('what Schwab changed (the check keeps using the first copy)', x.revisions, v => v.fields == null ? `${v.id}: ${v.why || 'no reason given'}`
+          : `${v.id}: ` + (v.fields.length ? v.fields.map(f => `${f.path} ${f.wasPresent === false ? '(absent)' : JSON.stringify(f.was)} -> ${f.nowPresent === false ? '(absent)' : JSON.stringify(f.now)}`).join('; ') : 'no field differs') + (v.more ? ` +${v.more} more` : ''))) : '')
     + (x.unreadable ? ` · ${x.unreadable} unreadable ledger entr${x.unreadable === 1 ? 'y' : 'ies'}` : '')
diff --git a/tests/schwab-check.js b/tests/schwab-check.js
index e2c7e08..7c9b23b 100644
--- a/tests/schwab-check.js
+++ b/tests/schwab-check.js
@@ -195,2 +195,11 @@ function trade(o, f1, f2, extra = {}) {
+    // A record Schwab changed after sending it: Details says WHAT changed.
+    const revs = [{ id: '1001', fields: [{ path: 'status', was: 'VALID', wasPresent: true, now: 'CANCELED', nowPresent: true }, { path: 'netAmount', was: -42.66, wasPresent: true, now: null, nowPresent: false }], more: 0 },
+      { id: '1002', fields: null, why: 'the changed copy could not be read' }];
+    r = await compare(p, T, ledger(L, { revisedIds: ['1001', '1002'], revisions: revs }));
+    const detR = await p.evaluate(x => { localStorage.setItem('strat_schwab_check', JSON.stringify({ at: Date.now(), ok: true, result: x })); return schwabCheckDetailsText(); }, r);
+    check('P29 Details lists what Schwab changed, field by field, absent shown as absent', /what Schwab changed \(the check keeps using the first copy\): 1001: status "VALID" -> "CANCELED"; netAmount -42\.66 -> \(absent\) \| 1002: the changed copy could not be read/.test(detR), detR.match(/what Schwab changed.*/));
+    r = await compare(p, T, ledger(L, { revisedIds: ['1001'] }));
+    const detO = await p.evaluate(x => { localStorage.setItem('strat_schwab_check', JSON.stringify({ at: Date.now(), ok: true, result: x })); return schwabCheckDetailsText(); }, r);
+    check('P30 an older service that does not say what changed: "not told", never "nothing changed"', /what Schwab changed: not told \(the service is older than this app\)/.test(detO), detO.match(/what Schwab changed.*/));
```

(Asked again 2 Dec 2026: the first attempt was NOT REVIEWED -- every model busy or out of allowance.)
