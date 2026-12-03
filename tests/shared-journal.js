// ONE JOURNAL ON ALL HIS DEVICES (owner, 3 Dec 2026: "I approve the shared
// journal plan"; plan B, Gemini PASS 2026-12-03-27).
//
// Two simulated devices -- a phone and a MacBook, each with its own storage
// -- and one stand-in service that keeps the shared list exactly as the real
// one does (append-only, entries kept once, read back in the order received).
// Practice journals only. Checked:
//  - the test run writes nothing; turning on joins without duplicating a
//    trade both devices hold (the same fill pair under two ids);
//  - his hand edit on one device reaches the other; a Schwab fact that
//    disagrees is never merged (kept apart); a machine field only fills a
//    blank;
//  - a change made here and not yet sent is never overwritten by an older
//    one from the other device; the value it replaces is kept apart;
//  - a removal on one device removes it on the other;
//  - applying the other device's changes sends nothing back and logs nothing
//    twice; a device with it off sends and reads nothing;
//  - a trade both devices hold under their own ids: later notes and removals
//    land both ways (Gemini 2026-12-03-34).
const { launch, serve } = require('./browser.js');

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 500)); } };

  // The stand-in service: the same rules as journalSync.js.
  const svc = { entries: new Map(), list: [], pushDown: false, asked: [], logged: [] };
  const push = (body) => {
    const out = { accepted: [], already: [], refused: [] };
    for (const e of body.entries) {
      if (!svc.entries.has(e.id)) { svc.entries.set(e.id, Object.assign({}, e, { device: body.device })); svc.list.push(e.id); out.accepted.push(e.id); }
      else out.already.push(e.id);
    }
    out.total = svc.list.length; return out;
  };
  const pull = (after) => {
    const from = Math.max(0, Number(after) || 0);
    const ids = svc.list.slice(from, from + 200);
    return { total: svc.list.length, next: from + ids.length, entries: ids.map((id, i) => Object.assign({}, svc.entries.get(id), { seq: from + i })) };
  };

  const T = (id, o) => Object.assign({
    id, ticker: 'SPY', dir: 'Long', occ: 'SPY   260609C00745000', entryDate: '2026-06-09', entryTime: '09:40', exitDate: '2026-06-09', exitTime: '09:55',
    optEntry: 1, optExit: 1.2, contracts: 1, pnlDollar: 20, fees: 1.32, pnlNet: 18.68, winLoss: 'Win', notes: '', source: 'schwab-auto', settled: true,
  }, o);
  const EXIT = { timeframes: { '1D': 'bull' }, confirmed: false, ruleVersion: 3 };

  async function device(name, trades) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(u => u.hostname === 'fake.example.com', async rt => {
      const u = new URL(rt.request().url());
      svc.asked.push(name + ' ' + u.pathname);
      if (u.pathname === '/api/sync/push') {
        if (svc.pushDown) return rt.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"down"}' });
        return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(push(JSON.parse(rt.request().postData()))) });
      }
      if (u.pathname === '/api/sync/pull') return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pull(u.searchParams.get('after'))) });
      if (u.pathname === '/api/journal-log') { const e = JSON.parse(rt.request().postData() || '{}').entries || []; e.forEach(x => svc.logged.push(name + ':' + x.tradeId)); return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ accepted: e.map(x => x.id), already: [], refused: [] }) }); }
      if (u.pathname.startsWith('/api/trades/pending')) return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
      return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await p.goto(site.base + '/manifest.json');
    await p.evaluate(ts => { localStorage.clear(); localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false })); localStorage.setItem('strat_backend_url', 'https://fake.example.com'); localStorage.setItem('strat_app_key', 'K'); localStorage.setItem('strat_backfilled', '1'); localStorage.setItem('strat_trades', JSON.stringify(ts)); }, trades);
    await p.goto(site.base + '/index.html');
    await p.waitForTimeout(1200);
    return { p, ctx, errors };
  }
  const journal = d => d.p.evaluate(() => loadTrades());
  const byPair = l => l.reduce((m, t) => { const k = (t.fills || []).join('+') || 'none:' + t.id; m[k] = (m[k] || 0) + 1; return m; }, {});

  const phone = await device('phone', [
    T('a-phone', { fills: ['1', '2'], notes: 'phone note', userSet: { notes: true }, pnlNet: 18.68, ftfcExit: EXIT }),
    T('b-phone', { fills: ['3', '4'] }),
    T('c-typed', { source: 'manual', notes: 'typed by hand' }),
  ]);
  const mac = await device('mac', [
    T('a-mac', { fills: ['1', '2'], pnlNet: 5 }),
    T('d-mac', { fills: ['7', '8'] }),
  ]);

  // A device with it off sends and reads nothing.
  await phone.p.evaluate(() => runSync(true));
  check('O1 off: nothing is sent to or read from the shared list', !svc.asked.some(x => /\/api\/sync\//.test(x)), svc.asked);

  // The test run writes nothing.
  const phoneBefore = JSON.stringify(await journal(phone));
  let r = await phone.p.evaluate(() => syncTestRun());
  check('T1 test run on the first device: "the shared journal is empty ... sending its 3 trades"', r.ok && /empty, so this device would start it by sending its 3 trades/.test(r.text), r);
  check('T2 the test run wrote nothing, here or on the service', JSON.stringify(await journal(phone)) === phoneBefore && svc.list.length === 0 && (await phone.p.evaluate(() => readSyncOutbox().length)) === 0);

  // The phone starts it.
  r = await phone.p.evaluate(() => syncTurnOn());
  check('J1 turned on: the phone\'s 3 trades are in the shared list', r.ok && new Set([...svc.entries.values()].map(e => e.tradeId)).size === 3, r);

  // The MacBook's test run, then it joins.
  r = await mac.p.evaluate(() => syncTestRun());
  check('J2 the MacBook\'s test run: would add 2, update 1 (the same fill pair), keep the money disagreement apart', r.ok && r.result.added === 2 && r.result.changed === 1 && r.result.conflicts.some(c => c.field === 'pnlNet'), r);
  r = await mac.p.evaluate(() => syncTurnOn());
  let m = await journal(mac);
  check('J3 after joining, the MacBook holds 4 trades and NO fill pair twice', m.length === 4 && Object.values(byPair(m)).every(n => n === 1), byPair(m));
  const aMac = m.find(t => (t.fills || []).join() === '1,2');
  check('J4 his note from the phone reached the MacBook (a hand edit beats nothing)', aMac.notes === 'phone note' && aMac.userSet && aMac.userSet.notes, aMac);
  check('J5 money is never merged: the MacBook keeps its own figure, the disagreement kept apart', aMac.pnlNet === 5 && (await mac.p.evaluate(() => readSyncConflicts())).some(c => c.kind === 'fact' && c.field === 'pnlNet'), aMac.pnlNet);
  check('J6 a machine field fills a blank: the exit reading arrived', aMac.ftfcExit && aMac.ftfcExit.timeframes['1D'] === 'bull', aMac.ftfcExit);

  // The phone reads the MacBook's trades.
  await phone.p.evaluate(() => runSync(true));
  let ph = await journal(phone);
  check('J7 the phone now holds the MacBook\'s trade too: 4 trades, no fill pair twice', ph.length === 4 && Object.values(byPair(ph)).every(n => n === 1), byPair(ph));
  const aPhone = ph.find(t => t.id === 'a-phone');
  check('J8 and keeps its own money figure for the shared trade', aPhone.pnlNet === 18.68, aPhone.pnlNet);

  // A hand edit on the MacBook reaches the phone; nothing echoes back.
  await mac.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => (x.fills || []).join() === '3,4'); t.notes = 'mac note'; t.userSet = Object.assign({}, t.userSet || {}, { notes: true }); saveTrades(l); return runSync(true); });
  await phone.p.waitForTimeout(500);
  const logBefore = svc.logged.filter(x => x.startsWith('phone:')).length;
  const outBefore = await phone.p.evaluate(() => readChangeOutbox().length);
  await phone.p.evaluate(() => runSync(true));
  await phone.p.waitForTimeout(800);
  ph = await journal(phone);
  check('E1 his note written on the MacBook is on the phone', ph.find(t => t.id === 'b-phone').notes === 'mac note');
  check('E2 applying it sent nothing back to the shared list', (await phone.p.evaluate(() => readSyncOutbox().length)) === 0);
  check('E3 and logged nothing twice: the phone sent no change-log entry for a change made on the MacBook',
    svc.logged.filter(x => x.startsWith('phone:')).length === logBefore && (await phone.p.evaluate(() => readChangeOutbox().length)) === outBefore, svc.logged.slice(-5));

  // A change made here and not yet sent is never overwritten.
  svc.pushDown = true;
  await mac.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => (x.fills || []).join() === '3,4'); t.notes = 'mac second'; saveTrades(l); return runSync(true); });
  svc.pushDown = false;
  await phone.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => x.id === 'b-phone'); t.notes = 'phone second'; saveTrades(l); return runSync(true); });
  svc.pushDown = true;
  await mac.p.evaluate(() => runSync(true));
  m = await journal(mac);
  check('P1 the MacBook\'s unsent note is not overwritten by the phone\'s', m.find(t => (t.fills || []).join() === '3,4').notes === 'mac second');
  svc.pushDown = false;
  await mac.p.evaluate(() => runSync(true));
  await phone.p.evaluate(() => runSync(true));
  ph = await journal(phone);
  check('P2 once sent it comes later in the list, so it wins on both devices', ph.find(t => t.id === 'b-phone').notes === 'mac second' && (await journal(mac)).find(t => (t.fills || []).join() === '3,4').notes === 'mac second');
  check('P3 the note it replaced is kept apart on the phone, never dropped', (await phone.p.evaluate(() => readSyncConflicts())).some(c => c.kind === 'replaced' && c.replaced === 'phone second'));

  // Gemini 2026-12-03-34: the same trade got in on BOTH devices under their
  // own ids (a-phone / a-mac). A later note on one must land on the other.
  await phone.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => x.id === 'a-phone'); t.notes = 'phone later'; saveTrades(l); return runSync(true); });
  await mac.p.evaluate(() => runSync(true));
  m = await journal(mac);
  check('G1 a later note on the phone reaches the MacBook\'s own copy of the same trade (different ids, same fill pair)', m.find(t => t.id === 'a-mac').notes === 'phone later', m.find(t => t.id === 'a-mac'));
  await mac.p.evaluate(() => { const l = loadTrades(); const t = l.find(x => x.id === 'a-mac'); t.notes = 'mac later'; t.userSet = Object.assign({}, t.userSet || {}, { notes: true }); saveTrades(l); return runSync(true); });
  await phone.p.evaluate(() => runSync(true));
  check('G2 and the other way: a later note on the MacBook reaches the phone\'s copy', (await journal(phone)).find(t => t.id === 'a-phone').notes === 'mac later');
  const g3 = await phone.p.evaluate(() => {
    const local = [{ id: 'x', fills: ['1', '2'], notes: '' }];
    const bare = [{ kind: 'put', tradeId: 'y', fields: { notes: 'n' }, his: ['notes'] }];
    return { withAlias: applySyncEntries(local, bare, new Map(), { y: 'x' }), without: applySyncEntries(local, bare, new Map(), {}),
      learned: applySyncEntries(local, [{ kind: 'put', tradeId: 'y', fields: { id: 'y', fills: ['1', '2'] } }], new Map(), {}).aliases };
  });
  check('G3 a change naming only the other device\'s id lands through the kept link; the link is learned from the fill pair',
    g3.withAlias.list[0].notes === 'n' && g3.withAlias.orphans === 0 && g3.without.orphans === 1 && g3.learned.y === 'x', g3);
  check('G4 the link is kept on the device between reads', (await mac.p.evaluate(() => readSync().aliases || {}))['a-phone'] === 'a-mac' && (await phone.p.evaluate(() => readSync().aliases || {}))['a-mac'] === 'a-phone');

  // A removal on one device removes it on the other.
  await phone.p.evaluate(() => { saveTrades(loadTrades().filter(t => t.id !== 'c-typed')); return runSync(true); });
  await mac.p.evaluate(() => runSync(true));
  m = await journal(mac);
  check('R1 removed on the phone, removed on the MacBook', !m.some(t => t.id === 'c-typed') && m.length === 3, m.map(t => t.id));

  await mac.p.evaluate(() => { saveTrades(loadTrades().filter(t => t.id !== 'a-mac')); return runSync(true); });
  await phone.p.evaluate(() => runSync(true));
  ph = await journal(phone);
  check('G5 removed on the MacBook under its own id, removed on the phone under the phone\'s id', !ph.some(t => t.id === 'a-phone') && ph.length === 2, ph.map(t => t.id));

  check('L1 the Checks line phrase: "same on all your devices"', (await mac.p.evaluate(() => syncLinePart())) === ' · same on all your devices');
  await phone.p.evaluate(() => { localStorage.setItem('strat_sync_outbox', JSON.stringify([{ id: 'x' }, { id: 'y' }])); });
  check('L2 with 2 changes still on this device: "2 changes not yet on your other devices"', (await phone.p.evaluate(() => syncLinePart())) === ' · 2 changes not yet on your other devices');

  check('no page errors on either device', phone.errors.length === 0 && mac.errors.length === 0, phone.errors.concat(mac.errors));
  site.stop(); await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack); process.exit(1); });
