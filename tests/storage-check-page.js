// The read-only storage check page (owner, 30 Nov 2026: "I authorize the
// storage check page"). It shows the storage move's test-run report for his
// phone BEFORE the move's code is published, so his order of steps is kept
// (build -> he sees the test run -> his words to apply -> his words to merge).
//
// Being published at the same address as his journal is what lets it read
// his saved items -- and is exactly why it must be proved to write nothing.
// Checked here:
//   S  the page's source holds no writing call at all, and the functions it
//      copied from the app are still word for word the app's own;
//   W  opened over a filled-in store, it calls no write of any kind (saved
//      items, the browser database, the network, a lock, a service worker),
//      and every saved item and every database is identical afterwards;
//   V  every figure it shows equals one worked out here independently;
//   N  with no journal-update database, none is created; a browser that
//      cannot list its databases never opens one and says "not checked".
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { launch, serve } = require('./browser.js');

const ROOT = path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(ROOT, 'storage-check.html'), 'utf8');
const APP = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let pass = 0, fail = 0;
const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };

// ---------- S: the source ----------
const script = (PAGE.match(/<script>([\s\S]*)<\/script>/) || [])[1] || '';
try { new vm.Script(script); check('S1 the page\'s program reads as valid', true); } catch (e) { check('S1 the page\'s program reads as valid', false, e.message); }
const BANNED = [
  ['setItem', /\bsetItem\b/], ['removeItem', /\bremoveItem\b/], ['.clear(', /\.clear\s*\(/],
  ['fetch(', /\bfetch\s*\(/], ['XMLHttpRequest', /XMLHttpRequest/], ['sendBeacon', /sendBeacon/], ['WebSocket', /WebSocket/],
  ['"readwrite"', /readwrite/], ['versionchange', /versionchange/], ['deleteDatabase', /deleteDatabase/],
  ['a database opened with a version', /indexedDB\.open\s*\([^)]*,/], ['.put(', /\.put\s*\(/], ['.add(', /\.add\s*\(/],
  ['.delete(', /\.delete\s*\(/], ['createObjectStore', /createObjectStore/], ['navigator.locks', /navigator\.locks/],
  ['serviceWorker', /serviceWorker/], ['document.cookie', /document\.cookie/], ['sessionStorage', /sessionStorage/],
  ['an outside script', /<script[^>]+src=/i], ['an outside stylesheet or link', /<link[^>]+href=/i], ['strat_app_key', /strat_app_key/],
];
for (const [name, re] of BANNED) check(`S2 the page never contains ${name}`, !re.test(PAGE), (PAGE.match(re) || [])[0]);
const grab = (src, start) => { const i = src.indexOf(start); if (i < 0) return null; return src.slice(i, src.indexOf('\n}\n', i) + 2); };
for (const start of ['function canonicalJson(v){', 'async function sha256Hex(s){', 'async function journalFingerprint(trades){', 'function beforeTheFloor(t){']) {
  const a = grab(APP, start), p = grab(PAGE, start);
  check(`S3 ${start.replace(/\(.*/, '')} is word for word the app's own`, a && p && a === p);
}
for (const line of ["const PICTURE_FIELDS = ['shotEntry', 'shotMid', 'shotExit'];", "const JOURNAL_FLOOR = '2026-05-01';", "const JOURNAL_FLOOR_MS = Date.parse(JOURNAL_FLOOR + 'T00:00:00');"])
  check(`S3 "${line.slice(6, 26)}..." is the app's own`, APP.includes(line) && PAGE.includes(line));
check('S4 the page is not linked from the app', !/storage-check/.test(APP));

// ---------- independent expectations ----------
const sha = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const canon = (() => { const ctx = {}; vm.createContext(ctx); vm.runInContext(grab(APP, 'function canonicalJson(v){') + ';this.c=canonicalJson;', ctx); return ctx.c; })();
const fingerprint = trades => sha(canon(trades.map(t => { const o = Object.assign({}, t); for (const f of ['shotEntry', 'shotMid', 'shotExit']) if (f in o) o[f] = !!o[f]; return o; })
  .sort((a, b) => { const x = String(a.id), y = String(b.id); return x < y ? -1 : x > y ? 1 : 0; })));
const T = (id, d, extra = {}) => Object.assign({ id, ticker: 'SPY', dir: 'Long', entryDate: d, exitDate: d, entryTime: '10:00', exitTime: '10:20', optEntry: 1.1, optExit: 1.3, contracts: 1, pnlDollar: 20 }, extra);
const SET_ASIDE = [T(1, '2026-06-02'), T(2, '2026-06-03', { shotEntry: 'data:image/png;base64,AAAA' }), T(3, '2026-07-01')];
const BEFORE_MAY = [T(4, '2026-01-05'), T(5, '2026-03-11')];
const RETIRED = [T(7, '2026-05-04'), T(8, '2026-06-10', { shotExit: 'data:image/png;base64,BBBB' })];
const TODAY = [T(9, '2026-11-18')];
const BASE = {
  strat_set_aside_extras: JSON.stringify(SET_ASIDE), strat_before_may: JSON.stringify(BEFORE_MAY),
  strat_trades: JSON.stringify(RETIRED), strat_trades_e1: JSON.stringify(TODAY), strat_app_key: 'SECRETWORD', strat_backend_url: 'https://fake.example.com',
};

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();

  // Opens the page over a given store. stepE: the journal-update record to
  // seed, or null for no database at all. noList: a browser that cannot list
  // its databases.
  async function open({ items, stepE, noList = false }) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const errors = [], requests = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('request', r => requests.push(r.url()));
    // Seed on a plain file at the same address, so nothing of the app runs.
    await p.goto(site.base + '/manifest.json');
    await p.evaluate(async ({ items, stepE }) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
      if (stepE) await new Promise((ok, no) => {
        const r = indexedDB.open('strat_journal_state', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('state');
        r.onsuccess = () => { const tx = r.result.transaction('state', 'readwrite'); tx.objectStore('state').put(stepE, 'stepE'); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = no; };
        r.onerror = no;
      });
    }, { items, stepE });
    const snap = () => p.evaluate(async () => {
      const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
      const dbs = (await (window.__realDatabases || indexedDB.databases).call(indexedDB)).map(d => d.name + '@' + d.version).sort();
      let rec = null;
      if (dbs.some(d => d.startsWith('strat_journal_state@'))) rec = await new Promise(ok => { const r = indexedDB.open('strat_journal_state'); r.onsuccess = () => { const q = r.result.transaction('state', 'readonly').objectStore('state').get('stepE'); q.onsuccess = () => { r.result.close(); ok(JSON.stringify(q.result)); }; }; });
      return { ls, dbs, rec };
    });
    const before = await snap();
    // Every way of writing anything is wrapped, counted, and refused.
    await p.addInitScript(noList => {
      if (!location.pathname.endsWith('/storage-check.html')) return;
      const calls = window.__writes = [];
      const trap = (obj, name, label, when) => { const orig = obj[name]; if (typeof orig !== 'function') return;
        obj[name] = function (...a) { if (!when || when(a)) { calls.push(label); if (label !== 'indexedDB.open (no version)') throw new Error('write refused by the test: ' + label); } return orig.apply(this, a); }; };
      trap(Storage.prototype, 'setItem', 'setItem'); trap(Storage.prototype, 'removeItem', 'removeItem'); trap(Storage.prototype, 'clear', 'clear');
      trap(IDBFactory.prototype, 'open', 'indexedDB.open with a version', a => a.length > 1);
      trap(IDBFactory.prototype, 'deleteDatabase', 'deleteDatabase');
      for (const m of ['put', 'add', 'delete', 'clear', 'createIndex']) trap(IDBObjectStore.prototype, m, 'store.' + m);
      trap(IDBDatabase.prototype, 'createObjectStore', 'createObjectStore'); trap(IDBDatabase.prototype, 'deleteObjectStore', 'deleteObjectStore');
      trap(IDBDatabase.prototype, 'transaction', 'a writing transaction', a => a[1] && a[1] !== 'readonly');
      trap(IDBObjectStore.prototype, 'openCursor', 'a cursor (could update)', () => false);
      trap(window, 'fetch', 'fetch'); trap(XMLHttpRequest.prototype, 'open', 'XMLHttpRequest');
      trap(navigator, 'sendBeacon', 'sendBeacon');
      if (navigator.locks) trap(navigator.locks, 'request', 'a lock');
      if (navigator.serviceWorker) trap(navigator.serviceWorker, 'register', 'a service worker');
      window.__opens = 0; const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...a) { window.__opens++; return o.apply(this, a); };
      if (noList) { window.__realDatabases = IDBFactory.prototype.databases; Object.defineProperty(IDBFactory.prototype, 'databases', { value: undefined, configurable: true }); }
    }, noList);
    await p.goto(site.base + '/storage-check.html');
    await p.waitForFunction(() => window.__report || /could not finish/.test(document.body.innerText), null, { timeout: 15000 });
    await p.waitForTimeout(300);
    const got = await p.evaluate(() => ({ report: window.__report, writes: window.__writes, opens: window.__opens, text: document.body.innerText }));
    const after = await snap();
    await ctx.close();
    return Object.assign(got, { before, after, errors, requests: requests.filter(u => !u.endsWith('/manifest.json')) });
  }
  const untouched = (label, r) => {
    check(`${label}: no write of any kind was attempted`, Array.isArray(r.writes) && r.writes.length === 0, r.writes);
    check(`${label}: every saved item is identical afterwards`, JSON.stringify(r.before.ls) === JSON.stringify(r.after.ls));
    check(`${label}: the databases are identical afterwards`, JSON.stringify(r.before.dbs) === JSON.stringify(r.after.dbs) && r.before.rec === r.after.rec, { before: r.before.dbs, after: r.after.dbs });
    check(`${label}: no storage-move archive was created`, !r.after.dbs.some(d => d.startsWith('strat_journal_archive')));
    check(`${label}: it asked for nothing but the page itself`, r.requests.length === 1 && r.requests[0].endsWith('/storage-check.html'), r.requests);
    check(`${label}: no error on the page`, r.errors.length === 0, r.errors);
    check(`${label}: says nothing was changed`, /Nothing was changed/.test(r.text));
    check(`${label}: never shows a value of a saved item (the app key least of all)`, !/SECRETWORD|fake\.example/.test(r.text));
  };

  // W1 / V1: everything present; the retired journal unchanged since 8 Oct.
  const rec = { item: 'strat_trades_e1', rFp: fingerprint(RETIRED), rIds: RETIRED.map(t => t.id) };
  const r1 = await open({ items: BASE, stepE: rec });
  untouched('W1 full store', r1);
  const rows = r1.report.rows;
  for (const [i, name, list] of [[0, 'strat_set_aside_extras', SET_ASIDE], [1, 'strat_before_may', BEFORE_MAY]]) {
    const txt = BASE[name];
    check(`V1 ${name}: size, check code and trade count are right`, rows[i].name === name && rows[i].present && rows[i].chars === txt.length && rows[i].sha256 === sha(txt) && rows[i].isList && rows[i].trades === list.length, rows[i]);
  }
  const frees = BASE.strat_set_aside_extras.length + 'strat_set_aside_extras'.length + BASE.strat_before_may.length + 'strat_before_may'.length;
  check('V1 the room freed is right', r1.report.frees === frees, [r1.report.frees, frees]);
  const used = Object.entries(BASE).reduce((n, [k, v]) => n + k.length + v.length, 0);
  check('V1 the room in use is right', r1.report.used === used, [r1.report.used, used]);
  check('V1 no trade before 1 May in the retired journal', r1.report.retiredPreMay === 0);
  check('V1 older copy: none seen since 8 Oct', r1.report.olderCopy === 'none seen since 8 Oct', r1.report.olderCopy);
  check('V1 the screen says it', /none seen since 8 Oct/.test(r1.text) && /no trades before 1 May/.test(r1.text) && /3 trades/.test(r1.text) && /2 trades/.test(r1.text));

  // W2 / V2: the retired journal changed, and holds a pre-May trade.
  const changed = RETIRED.concat([T(10, '2026-04-20')]);
  const r2 = await open({ items: Object.assign({}, BASE, { strat_trades: JSON.stringify(changed) }), stepE: rec });
  untouched('W2 changed retired journal', r2);
  check('V2 one trade before 1 May is counted', r2.report.retiredPreMay === 1, r2.report.retiredPreMay);
  check('V2 older copy: CHANGED is reported', r2.report.olderCopy === 'the journal kept from before 8 Oct has CHANGED since', r2.report.olderCopy);

  // W3 / N1: no journal-update database, one item absent, one unreadable.
  const r3 = await open({ items: { strat_set_aside_extras: '{not a list', strat_trades: JSON.stringify(RETIRED) }, stepE: null });
  untouched('W3 no database', r3);
  check('N1 no database was created by opening the page', !r3.after.dbs.some(d => d.startsWith('strat_journal_state')), r3.after.dbs);
  check('N1 the database was never opened', r3.opens === 0, r3.opens);
  check('N1 says there is no journal update on this device', r3.report.olderCopy === 'no journal update on this device', r3.report.olderCopy);
  check('N1 an unreadable item is reported as such', r3.report.rows[0].present && !r3.report.rows[0].isList && r3.report.rows[0].trades === null && /not a readable list/.test(r3.text));
  check('N1 an absent item is "not on this device"', !r3.report.rows[1].present && /strat_before_may: not on this device/.test(r3.text));

  // W4 / N2: a browser that cannot list its databases.
  const r4 = await open({ items: BASE, stepE: rec, noList: true });
  untouched('W4 no database list', r4);
  check('N2 the database is never opened', r4.opens === 0, r4.opens);
  check('N2 the older-copy line says "not checked", never "none seen"', /^not checked/.test(r4.report.olderCopy) && !/none seen/.test(r4.text), r4.report.olderCopy);

  // W5: a page that WRITES is caught -- proves the traps above are live.
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.addInitScript(() => { if (!location.pathname.endsWith('/storage-check.html')) return; const c = window.__writes = []; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (...a) { c.push('setItem'); return o.apply(this, a); }; });
  await p.goto(site.base + '/storage-check.html');
  await p.waitForFunction(() => window.__report, null, { timeout: 15000 });
  await p.evaluate(() => localStorage.setItem('x', 'y'));
  check('W5 control: a write made on the page IS recorded by the trap', (await p.evaluate(() => window.__writes)).length === 1);
  await ctx.close();

  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
