// FTFC AT YOUR EXIT, on his screen (owner, 2-3 Dec 2026: "I still want did
// FTFC still hold at my exit", worded "FTFC was still in the same direction
// at your exit point, etc"; plan A, Gemini PASS 2026-12-03-27).
// Checked: each of his sentences for each case; the direction word in its
// colour; "not measured" for a missing sale time or missing data, never
// "no FTFC"; the Does Alignment Pay? rows held-versus-lost, with the
// not-measured counted apart; the reading is taken ONCE, never over his own
// and never touching money; and one fresh catch-up is asked for.
const { launch, serve } = require('./browser.js');

const ALL = ['6M','3M','1M','1W','1D','4H','2H','1H','30m','15m','5m','3m','1m'];
const INTRA = ['4H','2H','1H','30m','15m','5m','3m','1m'];
const every = d => Object.fromEntries(ALL.map(tf => [tf, d]));
const choppy = () => Object.fromEntries(ALL.map((tf, i) => [tf, i % 2 ? 'bear' : 'bull']));
const without = (f, tfs) => { const g = Object.assign({}, f); tfs.forEach(tf => { delete g[tf]; }); return g; };
const exitOf = (tf, confirmed, direction) => ({ timeframes: tf, confirmed, direction: confirmed ? direction : null, run: confirmed ? 13 : 1, ruleVersion: 3 });

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 500)); } };

  const T = (id, o) => Object.assign({
    id, ticker: 'SPY', dir: 'Long', occ: 'SPY   260609C00745000',
    entryDate: '2026-06-09', entryTime: '09:40', exitDate: '2026-06-09', exitTime: '09:55',
    optEntry: 1, optExit: 1.2, contracts: 1, pnlDollar: 20, fees: 1.32, pnlNet: 18.68, winLoss: 'Win',
    notes: '', source: 'schwab-auto', settled: true,
  }, o);
  const loss = { optExit: 0.8, pnlDollar: -20, pnlNet: -21.32, winLoss: 'Loss' };
  const bullEntry = { ftfc: every('bull'), ftfcConfirmed: true, ftfcDirection: 'bull', ftfcRun: 13 };
  const noneEntry = { ftfc: choppy(), ftfcConfirmed: false, ftfcRun: 1 };
  const trades = [
    T('held', Object.assign({ ftfcExit: exitOf(every('bull'), true, 'bull') }, bullEntry)),
    T('flipped', Object.assign({ ftfcExit: exitOf(every('bear'), true, 'bear') }, bullEntry, loss)),
    T('gone', Object.assign({ ftfcExit: exitOf(choppy(), false) }, bullEntry, loss)),
    T('partial', Object.assign({ ftfcExit: exitOf(without(choppy(), INTRA), false) }, bullEntry)),
    T('formed', Object.assign({ ftfcExit: exitOf(every('bull'), true, 'bull') }, noneEntry)),
    T('stillNone', Object.assign({ ftfcExit: exitOf(choppy(), false) }, noneEntry)),
    T('noSaleTime', Object.assign({ exitTime: null }, bullEntry)),
    T('notYet', Object.assign({}, bullEntry)),
    T('entryUnmeasured', { ftfc: without(choppy(), INTRA), ftfcConfirmed: false, ftfcRun: 1, ftfcExit: exitOf(every('bear'), true, 'bear') }),
    T('nothing', Object.assign({ ftfcExit: exitOf({}, false) }, bullEntry)),
  ];

  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', r => r.request().url().startsWith(site.base) ? r.continue() : r.abort());
  await p.goto(site.base + '/index.html');
  await p.evaluate(ts => {
    localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false }));
    localStorage.setItem('strat_backfilled', '1');
    localStorage.removeItem('strat_backend_url');
    localStorage.setItem('strat_trades', JSON.stringify(ts));
  }, trades);
  await p.reload(); await p.waitForTimeout(900);
  const before = await p.evaluate(() => localStorage.getItem('strat_trades'));

  const lines = await p.evaluate(() => Object.fromEntries(loadTrades().map(t => { const x = ftfcExitLine(t); return [t.id, x ? x.before + (x.dir ? (x.dir === 'bull' ? 'bullish' : 'bearish') : '') + (x.after || '') : null]; })));
  check('held: "FTFC was still bullish — the same direction as when you got in"', lines.held === 'At your exit: FTFC was still bullish — the same direction as when you got in', lines);
  check('flipped: "FTFC had flipped to bearish — the opposite of when you got in"', lines.flipped === 'At your exit: FTFC had flipped to bearish — the opposite of when you got in', lines);
  check('gone: "there was no longer FTFC"', lines.gone === 'At your exit: there was no longer FTFC', lines);
  check('part of the exit data missing: "not measured", never "no longer FTFC"', lines.partial === 'At your exit: not measured — part of the data was missing', lines);
  check('none at entry, some at exit: "FTFC had formed, bullish"', lines.formed === 'At your exit: FTFC had formed, bullish', lines);
  check('none at either: "still no FTFC"', lines.stillNone === 'At your exit: still no FTFC', lines);
  check('no sale time from Schwab: "not measured — Schwab did not record when you sold"', lines.noSaleTime === 'At your exit: not measured — Schwab did not record when you sold', lines);
  check('not read yet: nothing shown', lines.notYet === null, lines);
  check('entry not fully measured: only the exit is stated', lines.entryUnmeasured === 'At your exit: FTFC was bearish', lines);
  check('no price data at all for the exit: "not measured — no price data for that moment"', lines.nothing === 'At your exit: not measured — no price data for that moment', lines);

  await p.evaluate(() => { showView('journal'); renderJournal(); });
  await p.waitForTimeout(300);
  const colour = await p.evaluate(() => {
    const el = Array.from(document.querySelectorAll('.badge')).find(e => /flipped to/.test(e.textContent));
    const w = el && Array.from(el.querySelectorAll('span')).find(s => s.textContent === 'bearish');
    return w ? w.getAttribute('style') : null;
  });
  check('on the card, the direction word is coloured by its direction (bearish in red)', /var\(--bear\)/.test(colour || ''), colour);

  await p.evaluate(() => renderDashboard());
  const card = await p.$eval('#alignmentVerdict', e => e.textContent.replace(/\s+/g, ' '));
  // FTFC at entry ("with", all Long with a bull run): held (won), flipped
  // (lost), gone (lost), partial (won), noSaleTime (won), notYet (won),
  // nothing (won). Held 1 of 1; lost 0 of 2; not measured at exit: 4.
  check('Does Alignment Pay?: "FTFC still the same direction at your exit — won 1 of 1"', /FTFC still the same direction at your exit — won 1 of 1 \(100%\)/.test(card), card);
  check('"FTFC flipped or gone by your exit — won 0 of 2"', /FTFC flipped or gone by your exit — won 0 of 2 \(0%\)/.test(card), card);
  check('the not-measured exits are counted apart, never on either side', /Not measured at your exit: 4 — not counted either side\./.test(card), card);
  check('the note says it compares two moments only', /compare those two moments only/.test(card), card);
  check('drawing the screens changed no trade', before === await p.evaluate(() => localStorage.getItem('strat_trades')));

  // Taken ONCE, never over his own, never touching money.
  const merge = await p.evaluate(() => {
    const base = { id: 'm', ticker: 'SPY', optEntry: 1, optExit: 1.2, contracts: 1, pnlDollar: 20, fees: 1.32, pnlNet: 18.68, settled: true, fills: ['1', '2'] };
    const fresh = Object.assign({}, base, { ftfcExit: { timeframes: { '1D': 'bull' }, confirmed: false, ruleVersion: 3 }, pnlNet: 999 });
    const a = Object.assign({}, base); refreshTradeFacts(a, fresh);
    const keep = { timeframes: { '1D': 'bear' }, confirmed: false, ruleVersion: 3 };
    const b = Object.assign({}, base, { ftfcExit: keep }); refreshTradeFacts(b, fresh);
    const c = Object.assign({}, base, { ftfcExit: keep, userSet: { ftfcExit: true } }); refreshTradeFacts(c, Object.assign({}, fresh, { ftfcExit: Object.assign({}, fresh.ftfcExit, { ruleVersion: 4 }) }));
    const d = Object.assign({}, base, { ftfcExit: keep }); refreshTradeFacts(d, Object.assign({}, fresh, { ftfcExit: Object.assign({}, fresh.ftfcExit, { ruleVersion: 4 }) }));
    return { a: a.ftfcExit, aMoney: a.pnlNet, b: b.ftfcExit, c: c.ftfcExit, d: d.ftfcExit, gen: REMEASURE_GEN };
  });
  check('a trade with no exit reading takes the first one', merge.a && merge.a.timeframes['1D'] === 'bull', merge);
  check('and its money is untouched (a later figure is never taken)', merge.aMoney === 18.68, merge);
  check('a reading already on file is never replaced under the same rule (measured once)', merge.b.timeframes['1D'] === 'bear', merge);
  check('one he set himself is never replaced, even by a corrected rule', merge.c.timeframes['1D'] === 'bear', merge);
  check('a corrected rule (higher version) does replace a machine reading', merge.d.timeframes['1D'] === 'bull' && merge.d.ruleVersion === 4, merge);
  check('one fresh catch-up is asked for, so trades on file get their exit reading', merge.gen === 3, merge.gen);

  check('no page errors', errors.length === 0, errors);
  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
