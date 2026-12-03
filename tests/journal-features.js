// The eight journal features (owner, 2 Dec 2026: "All 8") and the permanent
// change log. Practice trades only.
//   F  calendar, money over time, key numbers: every figure equals a sum
//      worked out here by hand; a trade with no after-fee figure is left out
//      and counted, never treated as $0;
//   R  his review (mistakes, rules, feeling): only that field changes, every
//      other field byte-identical, and clearing removes it;
//   N  daily notes kept per day; an unreadable notes item is never replaced;
//   A  ask the AI: the answer is collected; an older service says so;
//   L  the change log: each change becomes one entry, kept until the service
//      has it, never lost when the service cannot be reached.
const { launch, serve } = require('./browser.js');

const T = (id, closeDate, net, extra = {}) => Object.assign({
  id, ticker: 'SPY', dir: 'Long', strat: '2-2 Reversal', play: 'FTFC Direction Play', occ: 'SPY   260604C00755000',
  entryDate: closeDate, exitDate: closeDate, entryTime: '10:20', exitTime: '10:40', optEntry: 1, optExit: 1.2, contracts: 1,
  pnlDollar: net == null ? 20 : net + 1.32, pnlNet: net, fees: net == null ? null : 1.32, winLoss: net > 0 ? 'Win' : 'Loss',
  fills: [String(9000 + id), String(9100 + id)], source: 'schwab-auto', settled: true,
}, extra);
// Hand-made journal: 2 Jun +18.68 (closed 10:40) and -5.32 (closed 09:50,
// so it comes first), day +13.36; 3 Jun -21.32; 5 Jun +40.00 (a Friday,
// entered 14:05); 8 Jun unknown money. Total 32.04 over 4 trades.
// Running total in closing order: -5.32, 13.36, -7.96, 32.04, so the
// biggest drop is from 13.36 to -7.96 = 21.32.
const J = [
  T(1, '2026-06-02', 18.68), T(2, '2026-06-02', -5.32, { entryTime: '09:45', exitTime: '09:50' }),
  T(3, '2026-06-03', -21.32, { entryTime: '11:10' }), T(4, '2026-06-05', 40, { entryTime: '14:05' }),
  T(5, '2026-06-08', null),
];

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };

  async function open({ trades = J, notes, route } = {}) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const errors = [], logPosts = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(u => u.hostname === 'fake.example.com', async rt => {
      const u = new URL(rt.request().url());
      if (route && await route(u, rt, logPosts)) return;
      if (u.pathname === '/api/journal-log') {
        const body = JSON.parse(rt.request().postData() || '{}');
        logPosts.push(body.entries);
        return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ accepted: body.entries.map(e => e.id), already: [], refused: [] }) });
      }
      if (u.pathname.startsWith('/api/trades/pending')) return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
      return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await p.goto(site.base + '/manifest.json');
    await p.evaluate(({ trades, notes }) => {
      localStorage.clear();
      localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false }));
      localStorage.setItem('strat_backend_url', 'https://fake.example.com');
      localStorage.setItem('strat_app_key', 'SECRETWORD');
      localStorage.setItem('strat_backfilled', '1');
      localStorage.setItem('strat_trades', JSON.stringify(trades));
      if (notes !== undefined) localStorage.setItem('strat_daily_notes', notes);
    }, { trades, notes });
    await p.goto(site.base + '/index.html');
    await p.waitForFunction(() => typeof journalKey === 'function' && journalKey(), null, { timeout: 15000 });
    await p.waitForTimeout(600);
    return { p, ctx, errors, logPosts };
  }

  // ---------- F ----------
  {
    const { p, ctx, errors } = await open();
    await p.evaluate(() => { fxCalMonth = '2026-06'; fxRenderHome(); });
    const cal = await p.$eval('#fxCalendar', e => e.textContent.replace(/\s+/g, ' '));
    check('F1 the month total is the after-fee sum of trades closed in it ($32.04, 4 trades)', /June 2026 · \$32\.04 \(4 trades\)/.test(cal), cal.slice(0, 200));
    check('F1 the day with two trades shows their sum ($13.36)', /2 \$13\.36/.test(cal), cal);
    check('F2 the trade with no after-fee figure is left out, and said so', /1 closed trade left out: the money after fees is not known yet/.test(cal));
    await p.evaluate(() => fxPickDay('2026-06-02'));
    const day = await p.$eval('#fxCalendar', e => e.textContent.replace(/\s+/g, ' '));
    check('F3 tapping a day lists its trades with their after-fee results', /2026-06-02 · \$13\.36/.test(day) && /\$18\.68/.test(day) && /-\$5\.32/.test(day), day.slice(-300));
    const eq = await p.$eval('#fxEquity', e => e.textContent.replace(/\s+/g, ' '));
    check('F4 running total after fees $32.04 over 4 trades', /Running total after fees: \$32\.04 over 4 trades/.test(eq), eq);
    check('F5 biggest drop from a high point: -$21.32, from 2026-06-02 to 2026-06-03', /Biggest drop from a high point: -\$21\.32 from 2026-06-02 to 2026-06-03/.test(eq), eq);
    const k = await p.$eval('#fxKeyNumbers', e => e.textContent.replace(/\s+/g, ' '));
    check('F6 average trade after fees $8.01 (32.04 / 4)', /Average trade after fees: \$8\.01/.test(k), k.slice(0, 200));
    check('F7 wins against losses: 58.68 won / 26.64 lost = $2.20 per $1', /for every \$1 lost, \$2\.20 won/.test(k), k.slice(0, 300));
    check('F8 best day 2026-06-05 $40.00, worst 2026-06-03 -$21.32', /Best day: 2026-06-05 \$40\.00/.test(k) && /Worst day: 2026-06-03 -\$21\.32/.test(k));
    check('F9 by time of day: 9:30–10:00 won 0 of 1', /9:30–10:00\s*won 0 of 1 \(0%\) · -\$5\.32/.test(k), k);
    check('F10 by weekday: Friday won 1 of 1 $40.00; Tuesday won 1 of 2 $13.36', /Friday\s*won 1 of 1 \(100%\) · \$40\.00/.test(k) && /Tuesday\s*won 1 of 2 \(50%\) · \$13\.36/.test(k), k);
    check('F11 the rows say they do not add up to 100%', /do not add up to 100%/.test(k));
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  {
    const { p, ctx } = await open({ trades: [T(1, '2026-06-02', 10), T(2, '2026-06-03', 5)] });
    const k = await p.$eval('#fxKeyNumbers', e => e.textContent);
    const eq = await p.$eval('#fxEquity', e => e.textContent);
    check('F12 no losses: "no losing trades yet", and no drop: "none yet" (never a division by zero)', /no losing trades yet/.test(k) && /Biggest drop from a high point: none yet/.test(eq));
    await ctx.close();
  }

  // ---------- R and L ----------
  {
    const { p, ctx, logPosts } = await open();
    const before = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades')).find(t => t.id === 3));
    await p.evaluate(() => { fxToggleMistake('3', 'early'); fxToggleMistake('3', 'tooBig'); fxSetRules('3', false); fxSetFeeling('3', 'rushed'); });
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades')).find(t => t.id === 3));
    const others = Object.keys(before).every(k => JSON.stringify(before[k]) === JSON.stringify(after[k]));
    check('R1 his review is saved: mistakes, rules, feeling', JSON.stringify(after.mistakes) === '["early","tooBig"]' && after.rulesFollowed === false && after.feeling === 'rushed', after);
    check('R2 every other field is byte-identical (money untouched)', others);
    await p.evaluate(() => { fxToggleMistake('3', 'early'); fxToggleMistake('3', 'tooBig'); fxSetRules('3', false); fxSetFeeling('3', 'rushed'); });
    const cleared = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_trades')).find(t => t.id === 3));
    check('R3 tapping again clears each answer (not stored as "no")', !('mistakes' in cleared) && !('rulesFollowed' in cleared) && !('feeling' in cleared), cleared);
    await p.evaluate(() => { fxToggleMistake('3', 'early'); fxSetRules('1', true); });
    await p.evaluate(() => fxRenderHome());
    const bd = await p.$eval('#fxBreakdown', e => e.textContent.replace(/\s+/g, ' '));
    check('R4 the Home card shows what a mistake cost: Entered early won 0 of 1 -$21.32', /Entered early\s*won 0 of 1 \(0%\) · -\$21\.32/.test(bd), bd.slice(0, 300));
    check('R5 "Not answered" is its own group, never folded into no', /Followed your rules\s*won 1 of 1/.test(bd) && /Did not follow them\s*no trades yet/.test(bd) && /Not answered\s*won 1 of 3/.test(bd), bd);
    await p.waitForTimeout(1500);
    const entries = logPosts.flat();
    const ch = entries.filter(e => e.kind === 'changed' && e.tradeId === '3');
    check('L1 every review change was sent to the change log, one entry each, with before and after', ch.length >= 8 && ch.some(e => e.changes.mistakes && e.changes.mistakes.after && e.changes.mistakes.after.includes('early')), ch.slice(0, 2));
    check('L2 each entry carries only what changed', ch.every(e => Object.keys(e.changes).every(k => ['mistakes', 'rulesFollowed', 'feeling'].includes(k))));
    check('L3 once the service has them, nothing waits on the phone', await p.evaluate(() => readChangeOutbox().length) === 0);
    await ctx.close();
  }
  {
    let down = true;
    const { p, ctx, logPosts } = await open({ route: async (u, rt) => {
      if (u.pathname === '/api/journal-log' && down) { await rt.abort('failed'); return true; }
      return false;
    } });
    await p.evaluate(() => fxSetFeeling('2', 'calm'));
    await p.waitForTimeout(800);
    check('L4 the service unreachable: the change is kept on the phone, not lost', await p.evaluate(() => readChangeOutbox().length) === 1);
    check('L4 and the reason is behind Details', /change log: 1 waiting to be sent .*could not reach the service/.test(await p.evaluate(() => changeLogLine())));
    down = false;
    await p.evaluate(() => flushChangeLog());
    check('L5 when the service is back, it is sent and leaves the phone', logPosts.flat().length === 1 && await p.evaluate(() => readChangeOutbox().length) === 0);
    // Add and remove through the ordinary save.
    await p.evaluate(() => { const l = loadTrades(); l.push(Object.assign({}, l[0], { id: 77, fills: ['1', '2'] })); saveTrades(l); });
    await p.evaluate(() => { saveTrades(loadTrades().filter(t => t.id !== 77)); });
    await p.waitForTimeout(800);
    const kinds = logPosts.flat().filter(e => e.tradeId === '77').map(e => e.kind);
    check('L6 an added trade and a removed trade are each one entry', JSON.stringify(kinds) === '["added","removed"]', kinds);
    const added = logPosts.flat().find(e => e.tradeId === '77' && e.kind === 'added');
    check('L7 money fields are logged like any other', added && added.changes.pnlNet && added.changes.pnlNet.after === 18.68);
    const big = await p.evaluate(() => journalChangesFor(JSON.stringify([{ id: 1, replayData: { candles: [1, 2, 3] } }]), [{ id: 1, replayData: { candles: [1, 2, 3, 4] } }]));
    check('L8 replay bars are not copied into the log, only that they changed', big[0].changes.replayData.after === '(kept, not copied into the log)');
    await ctx.close();
  }

  // ---------- N ----------
  {
    const { p, ctx } = await open({ notes: JSON.stringify({ '2026-06-01': { plan: 'old plan', review: 'old review' } }) });
    await p.evaluate(() => { fxRenderHome(); document.getElementById('fxNotePlan').value = 'Watch SPY 740'; fxSaveNote('plan'); });
    const n = await p.evaluate(() => JSON.parse(localStorage.getItem('strat_daily_notes')));
    const today = await p.evaluate(() => fxToday());
    check('N1 today\'s plan is saved under today\'s New York date, earlier days kept', n[today].plan === 'Watch SPY 740' && n['2026-06-01'].plan === 'old plan', n);
    await ctx.close();
    const o = await open({ notes: '{broken' });
    await o.p.evaluate(() => { fxRenderHome(); });
    const ok = await o.p.evaluate(() => { const b = document.getElementById('fxNotePlan'); if (b) { b.value = 'x'; return fxSaveNote('plan'); } return 'no box'; });
    check('N2 an unreadable notes item is never overwritten', await o.p.evaluate(() => localStorage.getItem('strat_daily_notes')) === '{broken' && ok !== true);
    await o.ctx.close();
  }

  // ---------- A ----------
  {
    const asked = [];
    const { p, ctx } = await open({ route: async (u, rt) => {
      if (u.pathname === '/ai/ask') { asked.push(JSON.parse(rt.request().postData())); await rt.fulfill({ status: 200, contentType: 'application/json', body: '{"id":"abc123abc123abc123"}' }); return true; }
      if (u.pathname === '/ai/ask/abc123abc123abc123') { await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'done', answer: 'FTFC Direction Play made $31.04 after fees.' }) }); return true; }
      return false;
    } });
    await p.evaluate(() => { showView('ai'); document.getElementById('fxAskBox').value = 'Which play pays?'; });
    await p.evaluate(() => fxAsk());
    const a = await p.$eval('#fxAskAnswer', e => e.textContent);
    check('A1 the question is sent with the after-fee money and his review, and the answer collected', /\$31\.04 after fees/.test(a) && asked[0].trades[0].afterFees === 18.68 && !('pnlDollar' in asked[0].trades[0]), { a, t: asked[0] && asked[0].trades[0] });
    check('A2 pictures and chart bars are never sent', asked[0] && !JSON.stringify(asked[0]).includes('replayData'));
    await ctx.close();
    const o = await open({ route: async (u, rt) => { if (u.pathname === '/ai/ask') { await rt.fulfill({ status: 404, body: 'no' }); return true; } return false; } });
    await o.p.evaluate(() => { document.getElementById('fxAskBox').value = 'x'; });
    await o.p.evaluate(() => fxAsk());
    check('A3 an older service says so in plain words', /older build/.test(await o.p.$eval('#fxAskAnswer', e => e.textContent)));
    await o.ctx.close();
  }

  // ---------- the stuck re-measure ----------
  {
    const { p, ctx } = await open();
    const r = await p.evaluate(() => { localStorage.setItem(AUTO_REBUILD_KEY, JSON.stringify({ lastAt: Date.now() - 86400000, attempts: 3, forVersion: FTFC_RULE_VERSION })); return { gen: REMEASURE_GEN, hist: rebuildHistory() }; });
    // Any generation above the one the spent tries were made under (none
    // recorded = 1) is a new reason and gets one fresh try. Raised to 3 on
    // 3 Dec 2026 for the exit reading; the rule, not the number, is checked.
    check('M1 three tries spent under the old data source still allow one fresh try now', r.gen > 1 && !r.hist.gen && Number(r.hist.gen || 1) !== r.gen);
    await ctx.close();
  }

  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
