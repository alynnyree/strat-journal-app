// "No FTFC" only when the timeframes were actually read (3 Dec 2026, plan C,
// Gemini PASS 2026-12-03-27).
//
// A blank timeframe breaks a run of 4, and the service leaves a timeframe
// blank when it has no data -- every intraday one on an old trade (Schwab
// keeps minute bars ~35 days), or a day/week/month one with a reason. Such
// a trade used to read "FTFC 0/4 -- timeframes did not agree" and count on
// the "No FTFC" side of Does Alignment Pay?, which states something nobody
// measured. It is 'unmeasured' now: left out of both sides, counted apart.
// A lone blank 1m stays a real "no" (blank by design, not missing data),
// and his own hand-set timeframes are never called unmeasured.
const { launch, serve } = require('./browser.js');

const ALL = ['6M','3M','1M','1W','1D','4H','2H','1H','30m','15m','5m','3m','1m'];
const INTRA = ['4H','2H','1H','30m','15m','5m','3m','1m'];
// Alternating, so no 4 in a row agree: a full reading with no FTFC.
const choppy = () => Object.fromEntries(ALL.map((tf, i) => [tf, i % 2 ? 'bear' : 'bull']));
const without = (f, tfs) => { const g = Object.assign({}, f); tfs.forEach(tf => { delete g[tf]; }); return g; };

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };

  const T = (id, o) => Object.assign({
    id, ticker: 'SPY', dir: 'Long', occ: 'SPY   260609C00745000',
    entryDate: '2026-06-09', entryTime: '09:40', exitDate: '2026-06-09', exitTime: '09:55',
    optEntry: 1, optExit: 1.2, contracts: 1, pnlDollar: 20, fees: 1.32, pnlNet: 18.68, winLoss: 'Win',
    notes: '', source: 'schwab-auto', settled: true,
  }, o);
  const loss = { optExit: 0.8, pnlDollar: -20, pnlNet: -21.32, winLoss: 'Loss' };
  const bullHigher = Object.fromEntries(['6M','3M','1M','1W','1D'].map(tf => [tf, 'bull']));
  const trades = [
    T('withA', { ftfc: Object.assign(choppy(), bullHigher), ftfcConfirmed: true, ftfcDirection: 'bull', ftfcRun: 5 }),
    T('noneFull', Object.assign({ ftfc: choppy(), ftfcConfirmed: false, ftfcRun: 1 }, loss)),
    T('intraBlank', { ftfc: without(choppy(), INTRA), ftfcConfirmed: false, ftfcRun: 1 }),
    T('only1m', Object.assign({ ftfc: without(choppy(), ['1m']), ftfcConfirmed: false, ftfcRun: 1 }, loss)),
    T('runIntraBlank', { ftfc: without(Object.assign(choppy(), bullHigher), INTRA), ftfcConfirmed: true, ftfcDirection: 'bull', ftfcRun: 5 }),
    T('dayBlank', Object.assign({ ftfc: without(choppy(), ['1D']), ftfcConfirmed: false, ftfcRun: 1 }, loss)),
    T('hisOwn', { ftfc: without(choppy(), INTRA), ftfcConfirmed: false, ftfcRun: 1, userSet: { ftfc: true } }),
    T('never', { ftfc: {}, ftfcConfirmed: false, ftfcRun: null }),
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

  const st = await p.evaluate(() => Object.fromEntries(loadTrades().map(t => [t.id, alignmentOf(t)])));
  check('a full reading with a run of 4 in his direction: "with"', st.withA === 'with', st);
  check('a full reading, no run: still a real "no FTFC"', st.noneFull === 'none', st);
  check('every intraday timeframe blank, no run: NOT MEASURED, never "no FTFC"', st.intraBlank === 'unmeasured', st);
  check('only the 1-minute blank (by design): still a real "no FTFC"', st.only1m === 'none', st);
  check('a run of 4 found despite blank intraday: the run was read, so "with"', st.runIntraBlank === 'with', st);
  check('a day timeframe blank, no run: not measured', st.dayBlank === 'unmeasured', st);
  check('his own hand-set timeframes are his answer, never "not measured"', st.hisOwn === 'none', st);
  check('never measured at all: not measured', st.never === 'unmeasured', st);

  await p.evaluate(() => renderDashboard());
  const card = await p.$eval('#alignmentVerdict', e => e.textContent.replace(/\s+/g, ' '));
  // Not measured: intraBlank (won), dayBlank (lost), never (won) = 2 of 3.
  // No FTFC: noneFull (lost), only1m (lost), hisOwn (won) = 1 of 3.
  check('Does Alignment Pay?: the not-measured trades have their own row, counted apart',
    /Timeframes not fully measured — not counted either side — won 2 of 3 \(67%\)/.test(card), card);
  check('the "No FTFC" row holds only the trades really read without FTFC',
    /No FTFC either way — won 1 of 3 \(33%\)/.test(card), card);
  check('the FTFC row holds the two with a run', /won 2 of 2 \(100%\)/.test(card), card);

  await p.evaluate(() => { showView('journal'); renderJournal(); });
  await p.waitForTimeout(300);
  const badges = await p.evaluate(() => Array.from(document.querySelectorAll('.badge')).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  check('the trade card says "FTFC not fully measured — part of the price data was missing"',
    badges.filter(x => x === 'FTFC not fully measured — part of the price data was missing').length === 2, badges.filter(x => /FTFC/.test(x)));
  check('a never-measured trade says "FTFC not measured yet", not "did not agree"',
    badges.includes('FTFC not measured yet'), badges.filter(x => /FTFC/.test(x)));
  check('a full reading with no run still says the timeframes did not agree',
    badges.filter(x => /timeframes did not agree/.test(x)).length === 3, badges.filter(x => /FTFC/.test(x)));

  const ai = await p.evaluate(() => Object.fromEntries(fxCompactForAi(loadTrades()).map((x, i) => [loadTrades()[i].id, x.ftfcAgreed])));
  check('Ask the AI is told "not known" for a not-measured trade, never "no"', ai.intraBlank === null && ai.noneFull === false && ai.withA === true, ai);

  check('every trade is byte-identical: this only reads', before === await p.evaluate(() => localStorage.getItem('strat_trades')));
  check('no page errors', errors.length === 0, errors);

  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
