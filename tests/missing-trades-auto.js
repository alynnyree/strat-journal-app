// The two midnight-dated trades he authorized on 2 Dec ("I authorize adding
// the 2 missing trades"), added by the app itself when it opens -- once,
// only those two fill pairs. Checked: added without a tap; an unauthorized
// midnight-dated trade is NOT added; after he removes them they are not
// added again; nothing else in the journal changes.
// (Built on the step-3 check:) adding the trades whose sale Schwab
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
// Two practice pairs standing in for the two he authorized (his real Schwab
// numbers are never put in this public project: the page is served with the
// fingerprints of these two in their place), and one pair he did NOT authorize.
const MB = fill({ id: 900000000101, at: '2026-05-18T13:42:00+0000', buy: true, price: 0.9, occ: 'SPY   260518P00736000' });
const MS = fill({ id: 900000000102, at: '2026-05-18T04:00:00+0000', buy: false, price: 1.12, occ: 'SPY   260518P00736000' });
const NB = fill({ id: 900000000201, at: '2026-06-10T13:55:00+0000', buy: true, price: 1.16, occ: 'SPY   260610C00740000' });
const NS = fill({ id: 900000000202, at: '2026-06-10T04:00:00+0000', buy: false, price: 1.03, occ: 'SPY   260610C00740000' });
const XB = fill({ id: 777000000001, at: '2026-07-01T14:00:00+0000', buy: true, price: 2, occ: 'SPY   260701C00750000' });
const XS = fill({ id: 777000000002, at: '2026-07-01T04:00:00+0000', buy: false, price: 2.5, occ: 'SPY   260701C00750000' });
const LEDGER = { readOnly: true, coveredThrough: '2026-11-30T15:00:00.000Z', revisedIds: [], unreadable: [], fills: [OK1, OK2, MB, MS, NB, NS, XB, XS] };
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
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.clock.setFixedTime(Date.parse('2026-11-30T16:00:00Z'));
  let served = LEDGER;
  await p.route(u => u.hostname === 'fake.example.com', async rt => {
    const u = new URL(rt.request().url());
    if (u.pathname === '/api/ledger/option-fills') return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(served) });
    if (u.pathname === '/api/journal-log') { const e = JSON.parse(rt.request().postData()).entries; return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ accepted: e.map(x => x.id), already: [], refused: [] }) }); }
    if (u.pathname.startsWith('/api/trades/pending')) return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
    return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  // The page as published carries the fingerprints of his two real pairs.
  // Served here with the fingerprints of the two practice pairs instead --
  // the only difference from the published page (checked: exactly one line).
  const crypto = require('crypto');
  const fp = x => crypto.createHash('sha256').update(x).digest('hex');
  const shipped = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  const decl = shipped.match(/const AUTHORIZED_MIDNIGHT_PAIRS = new Set\(\[([^\]]*)\]\);/);
  const listed = decl ? decl[1].match(/'[0-9a-f]{64}'/g) || [] : [];
  check('A0 the published page names exactly two authorized pairs, as fingerprints only', decl && listed.length === 2 && decl[1].replace(/'[0-9a-f]{64}'/g, '').replace(/[\s,]/g, '') === '', decl && decl[0]);
  const practice = shipped.replace(decl[0], `const AUTHORIZED_MIDNIGHT_PAIRS = new Set(['${fp('900000000101+900000000102')}', '${fp('900000000201+900000000202')}']);`);
  await p.route(u => u.pathname.endsWith('/index.html'), rt => rt.fulfill({ status: 200, contentType: 'text/html', body: practice }));
  await p.goto(site.base + '/manifest.json');
  await p.evaluate(j => { localStorage.clear(); localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false })); localStorage.setItem('strat_backend_url', 'https://fake.example.com'); localStorage.setItem('strat_app_key', 'K'); localStorage.setItem('strat_backfilled', '1'); localStorage.setItem('strat_trades', JSON.stringify(j)); }, J);
  await p.goto(site.base + '/index.html');
  await p.waitForFunction(() => { try { const r = JSON.parse(localStorage.getItem('strat_midnight_auto_added') || 'null'); return !!(r && r.pairs && Object.keys(r.pairs).length === 2); } catch (e) { return false; } }, null, { timeout: 25000 }).catch(() => {});
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades')));
  const ids = after.map(t => String(t.id)).sort();
  check('A1 when the app opens, the two authorized trades are added without a tap', ids.includes('ledger-900000000101-900000000102') && ids.includes('ledger-900000000201-900000000202'), ids);
  check('A2 a midnight-dated trade he did NOT authorize is not added', !ids.some(i => i.includes('777000000001')) && after.length === 3, ids);
  check('A3 the trade already in the journal is byte-identical', JSON.stringify(after.find(x => x.id === 1)) === JSON.stringify(J[0]));
  const t = after.find(x => String(x.id) === 'ledger-900000000101-900000000102');
  check('A4 built from Schwab\'s records: 0.90 -> 1.12, +$20.68 after fees, sale time not known', t && t.optEntry === 0.9 && t.optExit === 1.12 && t.pnlNet === 20.68 && t.exitTime === null, t);
  const chk = await p.evaluate(() => readSchwabCheck());
  check('A5 the check ran again: only the unauthorized one is still reported', chk.ok && chk.result.midnightMissing.length === 1 && chk.result.midnightMissing[0].buyFill === '777000000001', chk.result && chk.result.midnightMissing);
  await p.evaluate(() => removeAddedMissingTrades());
  await p.evaluate(() => autoAddAuthorizedMidnightTrades());
  check('A6 after he removes them, they are NOT added again', (await p.evaluate(() => loadTrades().length)) === 1);
  // Schwab's copy shows only ONE of the two at first: that one is added, and
  // the other is still added once it appears (never lost to a "done" flag).
  await p.evaluate(j => { localStorage.removeItem('strat_midnight_auto_added'); localStorage.setItem(journalKey(), JSON.stringify(j)); }, J);
  served = Object.assign({}, LEDGER, { fills: [OK1, OK2, MB, MS, XB, XS] });
  await p.evaluate(() => runSchwabCheck());
  await p.evaluate(() => autoAddAuthorizedMidnightTrades());
  const one = await p.evaluate(() => loadTrades().map(t => String(t.id)));
  check('A7 only one of the two in Schwab\'s copy: that one is added, nothing else', one.length === 2 && one.includes('ledger-900000000101-900000000102'), one);
  served = LEDGER;
  await p.evaluate(() => runSchwabCheck());
  await p.evaluate(() => autoAddAuthorizedMidnightTrades());
  const two = await p.evaluate(() => loadTrades().map(t => String(t.id)).sort());
  check('A8 when the other appears later, it is added too, and the first is not added twice', two.length === 3 && two.includes('ledger-900000000201-900000000202'), two);
  await p.evaluate(() => localStorage.setItem('strat_midnight_auto_added', '{not json'));
  const bad = await p.evaluate(async () => { const r = await autoAddAuthorizedMidnightTrades(); return { r, note: JSON.stringify(readProblem('missingTrades')) }; });
  check('A9 a failure is recorded with its reason, never silent, and adds nothing', bad.r.ok === false && /not added automatically: could not read which of the two were already done/.test(bad.note)
    && (await p.evaluate(() => loadTrades().length)) === 3, bad);
  // The Checks page says why their sale time stays blank (2 Dec 2026).
  await p.evaluate(() => renderChecklist());
  const rows = await p.$eval('#checklistBody', e => e.textContent);
  check('A10 the Checks page says Schwab gives no sale time for those 2, not a fault', /Schwab gives no sale time for 2 of them, so those stay short — that is not a fault\./.test(rows), rows.slice(0, 400));
  check('no page errors', errors.length === 0, errors);
  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
