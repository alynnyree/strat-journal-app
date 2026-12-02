// The storage move against the REAL older versions of the app (Plans v5-v6:
// G3, G4, G8, G9, H1-H5). Each older version's page is taken from git
// history and served in place of today's, exactly as it shipped.
//   G3/G8/G9  an older page, opened with no trade before 1 May in its
//             journal, never writes either set-aside item -- not at start-up
//             and not after a pre-May trade appears later -- and registers no
//             service worker;
//   G4        with a pre-May trade in its journal at start-up, it DOES write
//             strat_before_may (so the gate is needed and G3 is not luck);
//   H1-H3     an older page can put a pre-May trade into strat_trades after
//             start-up (broker file, New Trade screen); its service import
//             refuses one;
//   H4/H5     a second older page starting during a move: a 16 Sep-6 Oct
//             version trims without any lock; a 7 Oct version waits.
// These establish the facts behind the ACCEPTED risk (owner, 28 Nov 2026);
// they are not a safeguard. H6 (the race in one instant) cannot be produced
// on demand by browser automation and is not claimed.
const { launch, serve } = require('./browser.js');
const { execSync } = require('child_process');
const path = require('path');

const VERSIONS = [['16 Sep', 'f368a29'], ['17 Sep', 'afe133b'], ['25 Sep', '4f4ad02'], ['30 Sep', 'fded664'], ['6 Oct', '8dfe889'], ['7 Oct', 'cfd9662']];
const html = {};

(async () => {
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 300)); } };
  for (const [, sha] of VERSIONS) {
    try { html[sha] = execSync(`git show ${sha}:index.html`, { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }).toString(); }
    catch (e) { console.log(`FAIL: the app version ${sha} is not in this checkout's history (the check needs the full history)`); process.exit(1); }
  }
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();

  const trade = (id, date) => ({ id, ticker: 'SPY', dir: 'Long', occ: 'SPY   260604C00755000', entryDate: date, entryTime: '10:20', exitDate: date, exitTime: '10:44',
    optEntry: 0.55, optExit: 0.71, contracts: 1, pnlDollar: 16, winLoss: 'Win', fills: [String(1e11 + id), String(2e11 + id)], source: 'schwab-auto', strat: '2-2 Reversal' });
  const RETIRED = [trade(1, '2026-06-04'), trade(2, '2026-07-01')];
  const PRE_MAY = trade(9, '2026-04-20');

  // An older version's page, with every write to the two items recorded.
  async function oldPage(ctx, sha, { pending = [] } = {}) {
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      window.__writes = [];
      const set = Storage.prototype.setItem, del = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (k, v) { window.__writes.push(['set', k, Date.now()]); return set.call(this, k, v); };
      Storage.prototype.removeItem = function (k) { window.__writes.push(['remove', k, Date.now()]); return del.call(this, k); };
    });
    await p.route(u => u.hostname === 'fake.example.com', r => {
      const u = new URL(r.request().url());
      if (u.pathname.startsWith('/api/trades/pending') && r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ pending }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await p.route(u => u.pathname.endsWith('/index.html'), r => r.fulfill({ status: 200, contentType: 'text/html', body: html[sha] }));
    return { p, errors };
  }
  const seed = (p, items) => p.evaluate(items => { for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v); }, items);
  // Storage is prepared on a neutral page of the same site, so the older app
  // starts ONCE, on the prepared data (a 7 Oct version starts slowly while it
  // waits for its lock; preparing storage under it raced its own start-up).
  const openOld = async (p, items) => { await p.goto(site.base + '/manifest.json'); await seed(p, items); await p.goto(site.base + '/index.html'); };
  const base = { strat_intro: JSON.stringify({ on: false, motion: false }), strat_backend_url: 'https://fake.example.com', strat_app_key: 'k', strat_backfilled: '1' };
  const itemWrites = p => p.evaluate(() => (window.__writes || []).filter(w => w[1] === 'strat_before_may' || w[1] === 'strat_set_aside_extras'));

  // ===== G3 / G8 / G9 all versions at once, 2 minutes of normal checking ==
  {
    const runs = [];
    for (const [label, sha] of VERSIONS) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
      const { p, errors } = await oldPage(ctx, sha);
      await openOld(p, { ...base, strat_trades: JSON.stringify(RETIRED), strat_set_aside_extras: '[]', strat_before_may: '[]' });
      await p.waitForTimeout(3000);
      runs.push({ label, sha, ctx, p, errors });
    }
    for (const r of runs) {
      r.atStart = await itemWrites(r.p);
      r.sw = await r.p.evaluate(async () => navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0);
      // G8: a pre-May trade appears in its journal AFTER start-up.
      await r.p.evaluate(t => { const j = JSON.parse(localStorage.getItem('strat_trades')); j.push(t); localStorage.setItem('strat_trades', JSON.stringify(j)); window.__writes = []; }, PRE_MAY);
    }
    await new Promise(res => setTimeout(res, 125000));
    for (const r of runs) {
      check(`G3 ${r.label}: no pre-May trade at start-up -> neither item written`, r.atStart.length === 0, r.atStart);
      const later = await itemWrites(r.p);
      check(`G8 ${r.label}: a pre-May trade appearing after start-up -> neither item written in 2 minutes of its checking`, later.length === 0, later);
      check(`G9 ${r.label}: no service worker registered`, r.sw === 0, r.sw);
      await r.ctx.close();
    }
  }

  // ===== G4 control: a pre-May trade at start-up IS trimmed ==============
  for (const [label, sha] of VERSIONS) {
    const ctx = await b.newContext();
    const { p } = await oldPage(ctx, sha);
    await openOld(p, { ...base, strat_trades: JSON.stringify([...RETIRED, PRE_MAY]), strat_before_may: '[]' });
    // Versions from 7 Oct start their trim only after their lock and journal
    // record are settled, so wait for the write (up to 10 seconds).
    let w = [];
    for (let i = 0; i < 40 && !w.some(x => x[1] === 'strat_before_may'); i++) { await p.waitForTimeout(250); w = await itemWrites(p); }
    const before = JSON.parse(await p.evaluate(() => localStorage.getItem('strat_before_may')) || '[]');
    check(`G4 ${label}: with a pre-May trade at start-up, strat_before_may IS written (the gate is needed)`, w.some(x => x[1] === 'strat_before_may') && before.some(t => t.id === 9), w);
    await ctx.close();
  }

  // ===== H1-H3 (25 Sep version) ===========================================
  {
    const ctx = await b.newContext();
    const { p } = await oldPage(ctx, '4f4ad02', { pending: [trade(10, '2026-04-10')] });
    await openOld(p, { ...base, strat_trades: JSON.stringify(RETIRED) });
    await p.waitForTimeout(2500);
    const journal = () => p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades') || '[]'));
    check('H3 25 Sep: its service import refuses a trade from before 1 May', !(await journal()).some(t => t.id === 10));
    // H1: his broker file with January fills.
    const csv = ['Date,Action,Symbol,Description,Quantity,Price,Fees & Comm,Amount',
      '01/15/2026,Buy to Open,SPY 01/16/2026 590.00 C,CALL SPY,1,$1.11,$0.66,-$111.66',
      '01/15/2026,Sell to Close,SPY 01/16/2026 590.00 C,CALL SPY,1,$1.22,$0.67,$121.33'].join('\n');
    await p.evaluate(t => { const dt = new DataTransfer(); dt.items.add(new File([t], 'Schwab.csv', { type: 'text/csv' })); const el = document.getElementById('csvInput'); el.files = dt.files; el.dispatchEvent(new Event('change')); }, csv);
    await p.waitForTimeout(3000);
    check('H1 25 Sep: after start-up, his broker file puts a January trade into strat_trades', (await journal()).some(t => t.entryDate === '2026-01-15'));
    // H2: the New Trade screen.
    await p.evaluate(() => {
      document.getElementById('f_ticker').value = 'IWM';
      document.getElementById('f_entryDate').value = '2026-04-02'; document.getElementById('f_exitDate').value = '2026-04-02';
      document.getElementById('f_optEntry').value = '1'; document.getElementById('f_optExit').value = '1.2';
      selectedStrat = '2-2 Reversal'; editingTradeId = null; saveTrade();
    });
    await p.waitForTimeout(500);
    check('H2 25 Sep: after start-up, the New Trade screen puts an April trade into strat_trades', (await journal()).some(t => t.entryDate === '2026-04-02' && t.ticker === 'IWM'));
    await ctx.close();
  }

  // ===== H4 / H5 a second older page starting while a move holds its lock ==
  for (const [label, sha, expectWrite] of [['25 Sep', '4f4ad02', true], ['7 Oct', 'cfd9662', false]]) {
    const ctx = await b.newContext();
    // Today's app, Step E applied, holding the exclusive lock in a paused move.
    const cur = await ctx.newPage();
    await cur.route(u => u.hostname === 'fake.example.com', r => r.fulfill({ status: 200, contentType: 'application/json', body: new URL(r.request().url()).pathname.startsWith('/api/trades/pending') ? '{"pending":[]}' : '{"ok":true}' }));
    await cur.goto(site.base + '/index.html'); await cur.waitForTimeout(600);
    await cur.evaluate(async ({ base, retired, pre }) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(base)) localStorage.setItem(k, v);
      localStorage.setItem('strat_trades_e1', JSON.stringify(retired));
      localStorage.setItem('strat_trades', JSON.stringify([...retired, pre]));
      localStorage.setItem('strat_set_aside_extras', '[]'); localStorage.setItem('strat_before_may', '[]');
      await writeStepEStateToStore({ item: 'strat_trades_e1', rFp: await journalFingerprint(retired), rIds: retired.map(t => String(t.id)) });
    }, { base, retired: RETIRED, pre: PRE_MAY });
    await cur.reload(); await cur.waitForTimeout(1200);
    await cur.evaluate(() => {
      window.__moveSettleMs = 50;
      window.__moveHooks = { S1: () => new Promise(r => { window.__paused = true; window.__resume = r; }) };
      window.__run = runStorageMove(['strat_set_aside_extras']);
    });
    for (let i = 0; i < 60 && !(await cur.evaluate(() => window.__paused)); i++) await cur.waitForTimeout(100);
    const held = await cur.evaluate(() => journalLockState);
    const { p } = await oldPage(ctx, sha);
    await p.goto(site.base + '/index.html'); await p.waitForTimeout(2000);
    const w = await itemWrites(p);
    if (expectWrite) check(`H4 ${label}: while a move holds the exclusive lock (${held}), its start-up trim takes no lock and writes strat_before_may`, held === 'exclusive' && w.some(x => x[1] === 'strat_before_may'), { held, w });
    else check(`H5 ${label}: while a move holds the exclusive lock (${held}), it waits and writes nothing`, held === 'exclusive' && w.length === 0 && await p.evaluate(() => typeof journalLockState !== 'undefined' ? journalLockState : 'n/a') === 'waiting', { held, w });
    await cur.evaluate(() => window.__resume && window.__resume());
    await cur.evaluate(() => window.__run);
    await ctx.close();
  }

  await b.close(); site.stop();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('TEST CRASHED', e); process.exit(1); });
