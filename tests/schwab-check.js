// THE DAILY SCHWAB CHECK (owner, 30 Nov 2026: the approved audit process,
// layer 2; "I want to continue on with the daily check of the journal
// against Schwab"). Practice trades only -- his real journal never comes
// into this public project.
//   P  the comparison: duplicates, missing, still open, expired, not at
//      Schwab, typed by hand, the broker file's own references, money to the
//      cent from Schwab's own amounts, and nothing judged past the moment the
//      Schwab copy is known complete;
//   R  running it: every way it can fail says "not checked" with its own
//      reason and never "matches"; it reads the journal and writes nothing
//      to it; it runs by itself when the app opens and not again within six
//      hours; one line on the Checks page, the rest behind Details.
const { launch, serve } = require('./browser.js');

const COVERED = '2026-11-30T15:00:00.000Z';
// The page's clock is held at this moment, so the checks never depend on the
// day they happen to run (written on 30 Nov, they failed on 2 Dec when the
// app correctly began saying the Schwab copy was two days old).
const FIXED = Date.parse('2026-11-30T16:00:00.000Z');
let nextId = 300000000000;
// One Schwab TRADE record as the service hands it over (Schwab's own values).
function fill({ id, at, buy, qty = 1, price, occ = 'IWM   261118C00275000', fee = 0.66, type = 'TRADE', open }) {
  const cost = Math.round(price * 100 * qty * 100) / 100 * (buy ? -1 : 1);
  const isOpen = open == null ? buy : open;
  return {
    id: String(id || nextId++), uncertain: false, type, status: 'VALID', tradeDate: at,
    nyDate: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at.replace(/\+0000$/, 'Z'))),
    netAmount: Math.round((cost - fee) * 100) / 100, fee,
    legs: [{ occ, amount: buy ? qty : -qty, price, cost, positionEffect: isOpen ? 'OPENING' : 'CLOSING' }],
  };
}
const ledger = (fills, extra = {}) => Object.assign({ readOnly: true, coveredThrough: COVERED, coverageBasis: 'automatic', revisedIds: [], unreadable: [], fills }, extra);
const cents = x => Math.round(x * 100);
// A journal trade citing its two fills, money from those same fills.
function trade(o, f1, f2, extra = {}) {
  const n = o.contracts || 1;
  const net = f2 ? Math.round((f1.netAmount * (n / Math.abs(f1.legs[0].amount)) + f2.netAmount * (n / Math.abs(f2.legs[0].amount))) * 100) / 100 : null;
  return Object.assign({
    id: o.id, ticker: 'IWM', dir: 'Long', occ: f1.legs[0].occ, source: 'schwab-auto',
    entryDate: f1.nyDate, exitDate: f2 ? f2.nyDate : null, entryTime: '10:00', exitTime: f2 ? '10:02' : null,
    entryTimestamp: Date.parse(f1.tradeDate.replace(/\+0000$/, 'Z')), exitTimestamp: f2 ? Date.parse(f2.tradeDate.replace(/\+0000$/, 'Z')) : null,
    optEntry: f1.legs[0].price, optExit: f2 ? f2.legs[0].price : null, contracts: n,
    pnlNet: net, fills: [f1.id, f2 ? f2.id : null],
  }, extra);
}

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 500)); } };
  const BANNED = /\b(server|memory|MB|uptime|rebuild|attempt|cooldown|API|endpoint|cache)\b/i;

  // answer: (url) => {status, body} | 'abort'
  async function open({ trades = [], answer = () => ({ status: 200, body: ledger([]) }), seedCheck } = {}) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const errors = [], asked = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(u => u.hostname === 'fake.example.com', async route => {
      const u = new URL(route.request().url());
      if (u.pathname === '/api/ledger/option-fills') {
        asked.push(u.search);
        const a = answer(u);
        if (a === 'abort') return route.abort('failed');
        return route.fulfill({ status: a.status, contentType: 'application/json', body: JSON.stringify(a.body) });
      }
      if (u.pathname.startsWith('/api/trades/pending')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await p.clock.setFixedTime(FIXED);
    await p.goto(site.base + '/manifest.json');
    await p.evaluate(({ trades, seedCheck }) => {
      localStorage.clear();
      localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false }));
      localStorage.setItem('strat_backend_url', 'https://fake.example.com');
      localStorage.setItem('strat_app_key', 'SECRETWORD');
      localStorage.setItem('strat_backfilled', '1');
      localStorage.setItem('strat_trades', JSON.stringify(trades));
      if (seedCheck) localStorage.setItem('strat_schwab_check', JSON.stringify(seedCheck));
    }, { trades, seedCheck });
    // Every write the page makes, by item name.
    await p.addInitScript(() => {
      window.__writes = [];
      const real = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { window.__writes.push(k); return real.call(this, k, v); };
    });
    await p.goto(site.base + '/index.html');
    await p.waitForFunction(() => typeof journalKey === 'function' && journalKey(), null, { timeout: 15000 });
    return { p, ctx, errors, asked };
  }
  const compare = (p, trades, l, opts) => p.evaluate(({ trades, l, opts }) => compareJournalToSchwab(trades, l, Object.assign({ today: '2026-11-30' }, opts || {})), { trades, l, opts });

  const { p, ctx, errors } = await open();
  // ---------- P: the comparison ----------
  {
    const b1 = fill({ at: '2026-11-18T15:00:00+0000', buy: true, price: 0.12 });
    const s1 = fill({ at: '2026-11-18T15:02:00+0000', buy: false, price: 0.08 });
    const b2 = fill({ at: '2026-06-04T14:20:00+0000', buy: true, qty: 3, price: 0.55, occ: 'SPY   260604C00755000' });
    const s2a = fill({ at: '2026-06-04T14:30:00+0000', buy: false, qty: 1, price: 0.70, occ: 'SPY   260604C00755000' });
    const s2b = fill({ at: '2026-06-04T14:35:00+0000', buy: false, qty: 1, price: 0.75, occ: 'SPY   260604C00755000' });
    const s2c = fill({ at: '2026-06-04T14:40:00+0000', buy: false, qty: 1, price: 0.60, occ: 'SPY   260604C00755000' });
    const L = [b1, s1, b2, s2a, s2b, s2c];
    // The 3-contract buy's fee is shared by three trades; the journal holds
    // a whole-cent split that adds back up to Schwab's.
    const t1 = trade({ id: 1 }, b1, s1);
    const part = (id, s, share) => trade({ id }, b2, s, { contracts: 1, pnlNet: Math.round((s.netAmount + share) * 100) / 100 });
    const shares = [-55.22, -55.22, -55.22];  // -165.66 / 3
    const T = [t1, part(2, s2a, shares[0]), part(3, s2b, shares[1]), part(4, s2c, shares[2])];
    let r = await compare(p, T, ledger(L));
    check('P1 a journal that is Schwab: no problems, money compared on both contracts', r.problems === 0 && r.money.compared === 2 && r.money.differs.length === 0, r);
    check('P2 one purchase sold in three pieces is three real trades, not duplicates', r.duplicates.length === 0);

    r = await compare(p, T.concat([Object.assign({}, t1, { id: 99 })]), ledger(L));
    check('P3 the same fills used twice: a duplicate, named by its fill', r.duplicates.length === 2 && r.duplicates[0].held === 1 && r.duplicates[0].used === 2 && r.problems >= 2, r.duplicates);
    check('P4 and that contract\'s money is not compared (it is not accounted for exactly once)', r.money.compared === 1);

    r = await compare(p, T.slice(1), ledger(L));
    check('P5 Schwab holds a purchase AND its sale the journal lacks: 1 contract missing', r.missing.length === 1 && r.missing[0].contracts === 1 && r.missing[0].bought === '2026-11-18' && r.missing[0].sold === '2026-11-18', r.missing);

    const fut = fill({ at: '2026-11-30T14:00:00+0000', buy: true, price: 1.2, occ: 'SPY   261205C00700000' });
    r = await compare(p, T, ledger(L.concat([fut])));
    check('P6 a purchase not yet sold, before its expiry: still open, not missing, not a problem', r.stillOpen.length === 1 && r.missing.length === 0 && r.problems === 0, r);

    const gone = fill({ at: '2026-10-01T14:00:00+0000', buy: true, price: 0.3, occ: 'SPY   261001P00650000' });
    r = await compare(p, T, ledger(L.concat([gone])));
    check('P7 a purchase past its expiry with no sale: reported as expired, not missing', r.expired.length === 1 && r.missing.length === 0 && r.problems === 0, r.expired);

    r = await compare(p, T.concat([trade({ id: 50 }, fill({ at: '2026-07-01T14:00:00+0000', buy: true, price: 1 }), fill({ at: '2026-07-01T14:05:00+0000', buy: false, price: 1.1 }))]), ledger(L));
    check('P8 a trade citing fills Schwab never sent: not found at Schwab (two sides)', r.notAtSchwab.length === 2 && r.problems === 2, r.notAtSchwab);

    const wrong = T.map(t => t.id === 1 ? Object.assign({}, t, { pnlNet: t.pnlNet - 0.01 }) : t);
    r = await compare(p, wrong, ledger(L));
    check('P9 money one cent out on a contract: reported, with Schwab\'s own figure', r.money.differs.length === 1 && r.money.differs[0].schwab === '-$5.32' && r.money.differs[0].journal === '-$5.33', r.money);

    // Typed by hand: matches a free fill; a second copy has none left.
    const typed = { id: 70, ticker: 'IWM', dir: 'Long', occ: '', entryDate: '2026-11-18', exitDate: '2026-11-18', optEntry: 0.12, optExit: 0.08, contracts: 1, pnlNet: -5.32, fills: [], source: 'manual' };
    r = await compare(p, T.slice(1).concat([typed]), ledger(L));
    check('P10 a trade typed by hand takes a free Schwab fill of that day, contract kind and price: matches', r.problems === 0 && r.typedMatched === 1, r);
    r = await compare(p, T.concat([typed]), ledger(L));
    check('P11 typed by hand when the live trade already holds those fills: no Schwab fill left for it', r.typedUnmatched.length === 1 && r.problems === 1, r.typedUnmatched);

    // The broker file names fills by row; two identical rows are two fills.
    const c1 = fill({ at: '2026-06-09T14:00:00+0000', buy: true, price: 1.11, occ: 'SPY   260609C00740000' });
    const c2 = fill({ at: '2026-06-09T14:05:00+0000', buy: true, price: 1.11, occ: 'SPY   260609C00740000' });
    const c3 = fill({ at: '2026-06-09T14:10:00+0000', buy: false, price: 1.22, occ: 'SPY   260609C00740000' });
    const c4 = fill({ at: '2026-06-09T14:15:00+0000', buy: false, price: 1.22, occ: 'SPY   260609C00740000' });
    const csvRef = (f, n) => 'csv|' + [f.nyDate, f.legs[0].occ, f.legs[0].amount > 0 ? 'B' : 'S', Math.abs(f.legs[0].amount), f.legs[0].price].join('|') + '|#' + n;
    const csvT = (id, o, c, n) => Object.assign(trade({ id }, o, c), { source: 'schwab-csv', entryTime: null, exitTime: null, entryTimestamp: null, exitTimestamp: null, fills: [csvRef(o, n), csvRef(c, n)] });
    const C = [csvT(80, c1, c3, 1), csvT(81, c2, c4, 2)];
    r = await compare(p, C, ledger([c1, c2, c3, c4]));
    check('P12 trades read from his broker file are tied to Schwab\'s records by their row, two identical rows staying two', r.problems === 0 && r.money.compared === 1, r);
    r = await compare(p, C.concat([trade({ id: 82 }, c1, c3)]), ledger([c1, c2, c3, c4]));
    check('P13 the live copy of a trade already read from the file: a duplicate', r.duplicates.length === 2, r.duplicates);
    r = await compare(p, [csvT(83, c1, c3, 3)], ledger([c1, c2, c3, c4]));
    check('P14 a file reference no Schwab record has: "could not be tied", never matches', r.notTied.length === 2 && r.problems >= 2 && !/^Matches/.test(await p.evaluate(x => schwabCheckLineFrom({ at: Date.now(), ok: true, result: x }), r)), r.notTied);

    const late = fill({ at: '2026-11-30T18:00:00+0000', buy: true, price: 0.5 });
    const lateS = fill({ at: '2026-11-30T18:05:00+0000', buy: false, price: 0.6 });
    r = await compare(p, T.concat([trade({ id: 90 }, late, lateS)]), ledger(L));
    check('P15 a trade after the moment the Schwab copy is complete: too new to check, not "not at Schwab"', r.tooNew === 1 && r.problems === 0, r);
    r = await compare(p, T, ledger(L.concat([late, lateS])));
    check('P16 Schwab records after that moment are not judged either', r.problems === 0 && r.missing.length === 0);

    const april = fill({ at: '2026-04-28T14:00:00+0000', buy: true, price: 2, occ: 'SPY   260501C00700000' });
    const maySale = fill({ at: '2026-05-01T14:00:00+0000', buy: false, price: 2.5, occ: 'SPY   260501C00700000' });
    r = await compare(p, T, ledger(L.concat([april, maySale])));
    check('P17 a sale in May of a purchase before the journal starts (1 May): not missing', r.problems === 0 && r.beforeJournal === 1, r);

    const openT = trade({ id: 95 }, fut, null);
    r = await compare(p, T.concat([openT]), ledger(L.concat([fut])));
    check('P18 an open trade in the journal that Schwab also holds open: matches', r.problems === 0 && r.stillOpen.length === 0);
    const futS = fill({ at: '2026-11-30T14:30:00+0000', buy: false, price: 1.4, occ: 'SPY   261205C00700000' });
    r = await compare(p, T.concat([openT]), ledger(L.concat([fut, futS])));
    check('P19 Schwab sold it but the journal still shows it open: a sale not in the journal', r.unexplainedSales.length === 1 && r.problems === 1, r.unexplainedSales);
    check('P20 the line names it in plain words', /1 sale not in the journal/.test(await p.evaluate(x => schwabCheckLineFrom({ at: Date.now(), ok: true, result: x }), r)));

    // D3: Schwab dates a SALE at exactly midnight in New York (owner, 1 Dec
    // 2026: "I authorize steps 1 and 2 of the missing trades plan"). Reported
    // once, as a missing trade, with Schwab's own amounts; nothing written.
    const mb = fill({ id: 119391364700, at: '2026-05-18T14:12:00+0000', buy: true, price: 0.42, occ: 'SPY   260518P00736000', fee: 0.66 });
    const ms = fill({ id: 119391364748, at: '2026-05-18T04:00:00+0000', buy: false, price: 0.55, occ: 'SPY   260518P00736000', fee: 0.66 });
    r = await compare(p, T, ledger(L.concat([mb, ms])));
    const m = r.midnightMissing[0];
    check('P21 a sale Schwab dates at midnight pairs with that day\'s purchase: one missing trade, not a lone sale and an expired purchase',
      r.midnightMissing.length === 1 && r.unexplainedSales.length === 0 && r.expired.length === 0 && r.missing.length === 0 && r.problems === 1, r);
    check('P22 its money is Schwab\'s own two amounts added up (-$42.66 and +$54.34 = $11.68 after fees)', m.resultCents === 1168 && m.buyTime === '10:12' && m.paid === 0.42 && m.sold === 0.55, m);
    const line = await p.evaluate(x => schwabCheckLineFrom({ at: Date.now(), ok: true, result: x }), r);
    check('P23 the line says it once, in plain words', /1 missing trade \(Schwab dates the sale before the purchase\)/.test(line) && !/sale not in the journal/.test(line), line);
    const det = await p.evaluate(x => { localStorage.setItem('strat_schwab_check', JSON.stringify({ at: Date.now(), ok: true, result: x })); return schwabCheckDetailsText(); }, r);
    check('P24 Details: paid, sold, "time not given", Schwab\'s amounts and the result', /SPY 260518P00736000 2026-05-18 x1: paid 0\.42 at 10:12, sold 0\.55 \(time not given\) · Schwab's own amounts -\$42\.66 and \$54\.34 = \$11\.68 after fees/.test(det), det.match(/missing, Schwab.*/));
    check('P25 the test run shows the exact trade that would be added, sale time "not known"',
      /TEST RUN -- the trades that would be added \(nothing is written\): ticker SPY · dir Short · occ SPY   260518P00736000 · entryDate 2026-05-18 · entryTime 10:12 · exitDate 2026-05-18 · exitTime not known · optEntry 0\.42 · optExit 0\.55 · contracts 1 · pnlDollar 13 · entryFees 0\.66 · exitFees 0\.66 · fees 1\.32 · pnlNet 11\.68 · winLoss Win · fills 119391364700\/119391364748/.test(det), det.match(/TEST RUN.*/));
    // A record Schwab changed after sending it: Details says WHAT changed.
    const revs = [{ id: '1001', fields: [{ path: 'status', was: 'VALID', wasPresent: true, now: 'CANCELED', nowPresent: true }, { path: 'netAmount', was: -42.66, wasPresent: true, now: null, nowPresent: false }], more: 0 },
      { id: '1002', fields: null, why: 'the changed copy could not be read' }];
    r = await compare(p, T, ledger(L, { revisedIds: ['1001', '1002'], revisions: revs }));
    const detR = await p.evaluate(x => { localStorage.setItem('strat_schwab_check', JSON.stringify({ at: Date.now(), ok: true, result: x })); return schwabCheckDetailsText(); }, r);
    check('P29 Details lists what Schwab changed, field by field, absent shown as absent', /what Schwab changed \(the check keeps using the first copy\): 1001: status "VALID" -> "CANCELED"; netAmount -42\.66 -> \(absent\) \| 1002: the changed copy could not be read/.test(detR), detR.match(/what Schwab changed.*/));
    r = await compare(p, T, ledger(L, { revisedIds: ['1001'] }));
    const detO = await p.evaluate(x => { localStorage.setItem('strat_schwab_check', JSON.stringify({ at: Date.now(), ok: true, result: x })); return schwabCheckDetailsText(); }, r);
    check('P30 an older service that does not say what changed: "not told", never "nothing changed"', /what Schwab changed: not told \(the service is older than this app\)/.test(detO), detO.match(/what Schwab changed.*/));
    const ms2 = fill({ id: 119391364749, at: '2026-05-18T13:00:00+0000', buy: false, price: 0.55, occ: 'SPY   260518P00736000' });
    r = await compare(p, T, ledger(L.concat([mb, ms2])));
    check('P26 a sale before its purchase that is NOT at midnight is still not paired by this rule', r.midnightMissing.length === 0 && r.unexplainedSales.length === 1, r);
    const msOther = fill({ id: 119391364750, at: '2026-05-19T04:00:00+0000', buy: false, price: 0.55, occ: 'SPY   260518P00736000' });
    r = await compare(p, T, ledger(L.concat([mb, msOther])));
    check('P27 a midnight sale pairs only with a purchase of the SAME day', r.midnightMissing.length === 0, r.midnightMissing);
    r = await compare(p, T.concat([trade({ id: 300 }, mb, ms)]), ledger(L.concat([mb, ms])));
    check('P28 once the journal holds that trade, nothing is reported', r.problems === 0 && r.midnightMissing.length === 0, r);
  }

  // ---------- R: running it ----------
  check('page started without errors', errors.length === 0, errors);
  await ctx.close();
  const b1 = fill({ id: 1001, at: '2026-11-18T15:00:00+0000', buy: true, price: 0.12 });
  const s1 = fill({ id: 1002, at: '2026-11-18T15:02:00+0000', buy: false, price: 0.08 });
  const J = [trade({ id: 1 }, b1, s1)];
  {
    const { p, ctx, errors, asked } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1]) }) });
    const before = await p.evaluate(() => localStorage.getItem('strat_trades'));
    await p.waitForFunction(() => { try { return !!JSON.parse(localStorage.getItem('strat_schwab_check')); } catch (e) { return false; } }, null, { timeout: 20000 });
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_schwab_check')));
    check('R1 it runs by itself when the app opens', asked.length === 1 && saved.ok && saved.result.problems === 0, saved);
    check('R2 it asks for Schwab\'s fills from 60 days before the journal starts', asked[0] === '?from=2026-03-02', asked);
    const after = await p.evaluate(() => localStorage.getItem('strat_trades'));
    const writes = await p.evaluate(() => window.__writes.filter(k => /^strat_trades/.test(k)));
    check('R3 the journal is byte-identical and was never written', before === after && writes.length === 0, writes);
    await p.evaluate(() => showView('checklist'));
    await p.waitForTimeout(800);
    const line = await p.$eval('#schwabCheckLine', e => ({ t: e.textContent, c: e.style.color }));
    check('R4 one line on the Checks page: "Matches Schwab through 2026-11-30 · no duplicates · every change logged", in green', line.t === 'Matches Schwab through 2026-11-30 · no duplicates · every change logged' && /bull/.test(line.c), line);
    check('R5 in plain words', !BANNED.test(line.t));
    check('R6 not asked again within six hours (the Checks page used the stored answer)', asked.length === 1, asked.length);
    const det = await p.evaluate(() => techText());
    check('R7 the detail is behind Details', /schwab check \(.*\): covered through 2026-11-30T15:00:00.000Z · journal 1 · problems 0/.test(det), det.match(/schwab check.*/));
    check('R8 the app key is never shown', !/SECRETWORD/.test(det) && !/SECRETWORD/.test(line.t));
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  {
    // An answer older than six hours is replaced when the app opens.
    const { p, ctx, asked } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1]) }), seedCheck: { at: FIXED - 7 * 3600000, ok: false, why: 'old' } });
    await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('strat_schwab_check')).ok; } catch (e) { return false; } }, null, { timeout: 20000 });
    check('R9 an answer more than six hours old is checked again', asked.length === 1);
    await ctx.close();
  }
  {
    // The retry fix (owner, 30 Nov 2026): "not checked" is tried again after
    // ten minutes; a good answer is still kept for six hours.
    let up = false;
    const answer = () => up ? { status: 200, body: ledger([b1, s1]) } : 'abort';
    const { p, ctx, asked } = await open({ trades: J, answer, seedCheck: { at: FIXED - 9 * 60000, ok: false, why: 'could not reach the service (Load failed)' } });
    await p.waitForTimeout(9500);
    check('R14 a "not checked" answer 9 minutes old is not asked again yet', asked.length === 0, asked.length);
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('strat_schwab_check')); r.at = Date.now() - 11 * 60000; localStorage.setItem('strat_schwab_check', JSON.stringify(r)); });
    up = true;
    await p.evaluate(() => showView('checklist'));
    await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('strat_schwab_check')).ok; } catch (e) { return false; } }, null, { timeout: 15000 });
    check('R15 after 10 minutes it is asked again, and the line recovers to "Matches"', asked.length === 1);
    await p.waitForTimeout(400);
    check('R15 the line shows the new answer', /^Matches Schwab/.test(await p.$eval('#schwabCheckLine', e => e.textContent)));
    await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('strat_schwab_check')); r.at = Date.now() - 3 * 3600000; localStorage.setItem('strat_schwab_check', JSON.stringify(r)); });
    await p.evaluate(() => maybeRunSchwabCheck());
    check('R16 a good answer 3 hours old is still kept (six hours)', asked.length === 1, asked.length);
    await ctx.close();
  }
  const failures = [
    ['could not reach the service', () => 'abort'],
    ['refused the app key', () => ({ status: 401, body: { error: 'wrong key' } })],
    ['older build', () => ({ status: 404, body: { error: 'Not found' } })],
    ['could not read its Schwab copy: Could not read the ledger: storage hiccup', () => ({ status: 503, body: { error: 'Could not read the ledger: storage hiccup' } })],
    ['never been completed', () => ({ status: 200, body: ledger([b1, s1], { coveredThrough: null }) })],
  ];
  for (const [want, answer] of failures) {
    const { p, ctx, errors } = await open({ trades: J, answer });
    const r = await p.evaluate(() => runSchwabCheck());
    await p.evaluate(() => showView('checklist'));
    await p.waitForTimeout(500);
    const line = await p.$eval('#schwabCheckLine', e => ({ t: e.textContent, c: e.style.color }));
    check(`R10 ${want}: "not checked", in its own words, never "matches"`, !r.ok && r.why.includes(want) && /^Schwab check: not checked — /.test(line.t) && !/Matches/.test(line.t) && /gold/.test(line.c), { r, line });
    check(`R10 ${want}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
  {
    // A difference turns the line red and names it.
    const dup = J.concat([Object.assign({}, J[0], { id: 2 })]);
    const { p, ctx } = await open({ trades: dup, answer: () => ({ status: 200, body: ledger([b1, s1]) }) });
    await p.evaluate(() => runSchwabCheck());
    await p.evaluate(() => showView('checklist'));
    await p.waitForTimeout(500);
    const line = await p.$eval('#schwabCheckLine', e => ({ t: e.textContent, c: e.style.color }));
    check('R11 a duplicate: "Does not match Schwab", named, in red', /^Does not match Schwab \(through 2026-11-30\): 2 fills counted twice — see Details$/.test(line.t) && /bear/.test(line.c), line);
    const det = await p.evaluate(() => techText());
    check('R12 Details names the fill and both trades', /counted twice: .*fill 1001 holds 1, used 2 by 1,2/.test(det), det.match(/counted twice.*/));
    await ctx.close();
  }
  {
    // A Schwab copy not brought up to date for days says so on the line.
    const { p, ctx } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1], { coveredThrough: '2026-11-20T15:00:00.000Z' }) }) });
    const r = await p.evaluate(() => runSchwabCheck());
    const t = await p.evaluate(x => schwabCheckLineFrom(x), r);
    check('R13 a Schwab copy days old: the line says how far it reaches', /^Matches Schwab through 2026-11-20 · no duplicates · every change logged · Schwab copy last brought up to date 2026-11-20$/.test(t), t);
    // The change-log part is said only when true.
    const waiting = await p.evaluate(x => { localStorage.setItem('strat_change_outbox', JSON.stringify([{ id: 'a' }, { id: 'b' }])); return schwabCheckLineFrom(x); }, r);
    check('R14 two changes still on the phone: "2 changes not logged yet", never "every change logged"', /· no duplicates · 2 changes not logged yet ·/.test(waiting) && !/every change logged/.test(waiting), waiting);
    const lost = await p.evaluate(x => {
      localStorage.setItem('strat_change_outbox', '[]');
      const real = localStorage.setItem.bind(localStorage);
      localStorage.setItem = (k, v) => { if (k === 'strat_change_outbox') throw new DOMException('full', 'QuotaExceededError'); return real(k, v); };
      queueChangeLog([{ id: 'x' }]);                       // the phone has no room: this change is lost
      localStorage.setItem = real;
      noteProblem('changeLog', 'could not reach the service to record 0 change(s)');   // a later, different problem
      return { line: schwabCheckLineFrom(x), det: changeLogLine() };
    }, r);
    check('R15 a change once lost is never followed by "every change logged", even after a later problem', /some changes could not be logged — see Details/.test(lost.line) && !/every change logged/.test(lost.line) && /1 never reached the log/.test(lost.det), lost);
    await ctx.close();
  }

  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
