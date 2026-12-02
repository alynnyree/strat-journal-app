// Step 3 of the missing trades plan: adding the trades whose sale Schwab
// dates at midnight (the add needs the owner's words, then his tap). Practice
// records only. Checked: the trade added is exactly the test run's, built
// from Schwab's own records; every other trade byte-identical; a second tap
// adds nothing; afterwards the daily check matches Schwab, money compared to
// the cent; it never waits on a catch-up; removing puts the journal back
// exactly; both are in the change log.
const { launch, serve } = require('./browser.js');
const NY = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d.replace(/\+0000$/, 'Z')));
function fill({ id, at, buy, price, occ, fee = 0.66 }) {
  const cost = Math.round(price * 100 * 100) / 100 * (buy ? -1 : 1);
  return { id: String(id), uncertain: false, type: 'TRADE', status: 'VALID', tradeDate: at, nyDate: NY(at), netAmount: Math.round((cost - fee) * 100) / 100, fee,
    legs: [{ occ, amount: buy ? 1 : -1, price, cost, positionEffect: buy ? 'OPENING' : 'CLOSING' }] };
}
const OK1 = fill({ id: 501, at: '2026-06-04T14:20:00+0000', buy: true, price: 0.55, occ: 'SPY   260604C00755000' });
const OK2 = fill({ id: 502, at: '2026-06-04T14:44:00+0000', buy: false, price: 0.71, occ: 'SPY   260604C00755000' });
const MB = fill({ id: 119391364700, at: '2026-05-18T14:12:00+0000', buy: true, price: 0.42, occ: 'SPY   260518P00736000' });
const MS = fill({ id: 119391364748, at: '2026-05-18T04:00:00+0000', buy: false, price: 0.55, occ: 'SPY   260518P00736000' });
const LEDGER = { readOnly: true, coveredThrough: '2026-11-30T15:00:00.000Z', revisedIds: [], unreadable: [], fills: [OK1, OK2, MB, MS] };
const J = [{ id: 1, ticker: 'SPY', dir: 'Long', occ: 'SPY   260604C00755000', entryDate: '2026-06-04', exitDate: '2026-06-04', entryTime: '10:20', exitTime: '10:44',
  entryTimestamp: Date.parse('2026-06-04T14:20:00Z'), exitTimestamp: Date.parse('2026-06-04T14:44:00Z'), optEntry: 0.55, optExit: 0.71, contracts: 1,
  pnlDollar: 16, pnlNet: 14.68, fees: 1.32, winLoss: 'Win', fills: ['501', '502'], source: 'schwab-auto', settled: true }];

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser; const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };
  const ctx = await b.newContext(); const p = await ctx.newPage();
  const errors = [], logged = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.clock.setFixedTime(Date.parse('2026-11-30T16:00:00Z'));
  await p.route(u => u.hostname === 'fake.example.com', async rt => {
    const u = new URL(rt.request().url());
    if (u.pathname === '/api/ledger/option-fills') return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LEDGER) });
    if (u.pathname === '/api/journal-log') { const e = JSON.parse(rt.request().postData()).entries; logged.push(...e); return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ accepted: e.map(x => x.id), already: [], refused: [] }) }); }
    if (u.pathname.startsWith('/api/trades/pending')) return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
    return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await p.goto(site.base + '/manifest.json');
  await p.evaluate(j => { localStorage.clear(); localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false })); localStorage.setItem('strat_backend_url', 'https://fake.example.com'); localStorage.setItem('strat_app_key', 'K'); localStorage.setItem('strat_backfilled', '1'); localStorage.setItem('strat_trades', JSON.stringify(j)); }, J);
  await p.goto(site.base + '/index.html');
  await p.waitForFunction(() => typeof journalKey === 'function' && journalKey(), null, { timeout: 15000 });
  const r0 = await p.evaluate(() => runSchwabCheck());
  check('S0 the check reports the one missing trade first', r0.ok && r0.result.midnightMissing.length === 1 && r0.result.problems === 1, r0.result && r0.result.problems);
  const original = await p.evaluate(() => localStorage.getItem('strat_trades'));
  const add = await p.evaluate(() => addMissingTrades());
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades')));
  const t = after.find(x => String(x.id) === 'ledger-119391364700-119391364748');
  check('S1 one trade added', add.ok && add.added === 1 && after.length === 2, add);
  check('S2 built only from Schwab: prices, contracts, Schwab\'s own amounts, sale time not known',
    t && t.optEntry === 0.42 && t.optExit === 0.55 && t.contracts === 1 && t.pnlNet === 11.68 && t.fees === 1.32 && t.pnlDollar === 13 && t.entryTime === '10:12' && t.exitTime === null
    && t.dir === 'Short' && JSON.stringify(t.fills) === '["119391364700","119391364748"]', t);
  check('S3 every other trade is byte-identical', JSON.stringify(after.find(x => x.id === 1)) === JSON.stringify(J[0]));
  check('S4 it never waits on a catch-up that cannot come', await p.evaluate(id => !tradeIsStale(loadTrades().find(x => String(x.id) === id)), t && String(t.id)));
  const again = await p.evaluate(() => addMissingTrades());
  check('S5 a second tap adds nothing', again.ok && again.added === 0 && (await p.evaluate(() => loadTrades().length)) === 2, again);
  const r1 = await p.evaluate(() => runSchwabCheck());
  check('S6 afterwards the daily check matches Schwab, money compared on both contracts to the cent',
    r1.ok && r1.result.problems === 0 && r1.result.money.compared === 2 && r1.result.money.differs.length === 0, r1.result);
  const rem = await p.evaluate(() => missingTradesTap('remove'));
  check('S7 remove puts the journal back exactly', rem.ok && rem.removed === 1 && (await p.evaluate(() => localStorage.getItem('strat_trades'))) === original, rem);
  check('S7 and the check runs again at once: the trade is reported missing again', (await p.evaluate(() => readSchwabCheck().result.midnightMissing.length)) === 1);
  await p.waitForTimeout(1500);
  const kinds = logged.filter(e => e.tradeId === 'ledger-119391364700-119391364748').map(e => e.kind);
  check('S8 both are in the change log', JSON.stringify(kinds) === '["added","removed"]', kinds);
  await p.evaluate(() => { showView('checklist'); });
  await p.waitForTimeout(500);
  await p.evaluate(() => toggleTechDetails());
  const box = await p.$eval('#missingTradesBox', e => e.textContent.replace(/\s+/g, ' '));
  check('S9 behind Details: the test run and one "Add the 1 missing trade" button', /Missing trades \(Schwab dates the sale at midnight\)/.test(box) && /Add the 1 missing trade/.test(box) && /exitTime not known/.test(box), box.slice(0, 300));
  // Gemini's finding (2 Dec): an empty entry in the journal must not stop it.
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('strat_trades')); l.push(null); localStorage.setItem('strat_trades', JSON.stringify(l)); });
  const withNull = await p.evaluate(() => { try{ const r = missingTradesToAdd(); renderMissingTradesBox(); return { ok: true, n: (r.items || []).filter(i => i.trade).length }; }catch(e){ return { ok: false, why: e.message }; } });
  check('S10 an empty entry in the journal does not stop it', withNull.ok && withNull.n === 1, withNull);
  const twice = await p.evaluate(() => { const r = readSchwabCheck(); r.result.midnightMissing = r.result.midnightMissing.concat(r.result.midnightMissing); localStorage.setItem('strat_schwab_check', JSON.stringify(r)); return missingTradesToAdd().items.filter(i => i.trade).length; });
  check('S11 the same trade listed twice is added once', twice === 1, twice);
  const noFill = await p.evaluate(() => { const r = readSchwabCheck(); r.result.midnightMissing = [Object.assign({}, r.result.midnightMissing[0], { sellFill: undefined })]; localStorage.setItem('strat_schwab_check', JSON.stringify(r)); return missingTradesToAdd().items; });
  check('S12 a record missing a fill number is never added', noFill.length === 1 && !noFill[0].trade && /both Schwab fill numbers/.test(noFill[0].skip), noFill);
  check('no page errors', errors.length === 0, errors);
  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
