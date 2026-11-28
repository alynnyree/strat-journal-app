// The storage move, Stage A (owner, 28 Nov 2026: "I accept the risk for
// both copies"; "I authorize the storage move"; Plans v3-v6). Real browser,
// real IndexedDB, page-error check on. Every fault test records that its
// fault actually fired.
//   M  the move itself      O  another page writing during the move
//   F  failures and interruptions (a real reload stands in for closing Safari)
//   R  backup file and putting back      G  gates and locks      TR  the trim
const { launch, serve } = require('./browser.js');

(async () => {
  const started = await launch();
  if (!started.browser) { console.log('SKIPPED: ' + started.reason); process.exit(0); }
  const b = started.browser;
  const site = await serve();
  let pass = 0, fail = 0;
  const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 400)); } };

  const trade = (id, date, extra) => ({ id, ticker: 'SPY', dir: 'Long', occ: 'SPY   260604C00755000', entryDate: date, entryTime: '10:20', exitDate: date, exitTime: '10:44',
    optEntry: 0.55, optExit: 0.71, contracts: 1, pnlDollar: 16, winLoss: 'Win', fills: [String(1e11 + id), String(2e11 + id)], source: 'schwab-auto', ...extra });
  const JOURNAL = [trade(1, '2026-06-04'), trade(2, '2026-07-01')];
  const RETIRED = [trade(1, '2026-06-04'), trade(2, '2026-07-01'), trade(3, '2026-06-10')];
  const EXTRAS = [trade(50, '2026-06-05'), trade(51, '2026-06-05')];
  const BEFORE = [trade(70, '2026-03-02'), trade(71, '2026-04-15')];

  // A fresh browser profile per case, with the Step E update applied (as on
  // his phone): today's journal is strat_trades_e1, strat_trades is retired.
  async function open({ items = {}, retired = RETIRED, extras = EXTRAS, before = BEFORE, journal = JOURNAL, pad = null } = {}) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(u => u.hostname === 'fake.example.com', r => r.fulfill({ status: 200, contentType: 'application/json',
      body: new URL(r.request().url()).pathname.startsWith('/api/trades/pending') ? '{"pending":[]}' : '{"ok":true}' }));
    await p.goto(site.base + '/index.html');
    await p.waitForTimeout(600);
    await p.evaluate(async ({ journal, retired, extras, before, items, pad }) => {
      localStorage.clear();
      localStorage.setItem('strat_intro', JSON.stringify({ on: false, motion: false }));
      localStorage.setItem('strat_backend_url', 'https://fake.example.com');
      localStorage.setItem('strat_app_key', 'k');
      localStorage.setItem('strat_backfilled', '1');
      const padTo = (list, n) => { if (!n) return JSON.stringify(list); const out = list.slice(); let i = 0; while (JSON.stringify(out).length < n) out.push(Object.assign({}, list[0], { id: 900000 + i++, notes: 'x'.repeat(4000) })); return JSON.stringify(out); };
      localStorage.setItem('strat_trades_e1', JSON.stringify(journal));
      localStorage.setItem('strat_trades', JSON.stringify(retired));
      if (extras) localStorage.setItem('strat_set_aside_extras', padTo(extras, pad && pad.extras));
      if (before) localStorage.setItem('strat_before_may', padTo(before, pad && pad.before));
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
      await writeStepEStateToStore({ item: 'strat_trades_e1', rFp: await journalFingerprint(retired), rIds: retired.map(t => String(t.id)) });
    }, { journal, retired, extras, before, items, pad });
    await p.reload(); await p.waitForTimeout(1200);
    await p.evaluate(() => { window.__moveSettleMs = 50; });
    return { p, ctx, errors };
  }
  const ls = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
  const versions = (p, name) => p.evaluate(n => archiveExists().then(x => x ? archiveVersions(n) : []), name);
  const state = (p, name) => p.evaluate(n => archiveExists().then(x => x ? archiveState(n) : null), name);
  const move = (p, names) => p.evaluate(n => runStorageMove(n), names || null);
  // Pause the move at a stage (for one item), act, then let it go on.
  const pauseAt = (p, stage, name) => p.evaluate(({ stage, name }) => {
    window.__moveHooks = Object.assign(window.__moveHooks || {}, { [stage]: ctx => (ctx.name !== name ? null : new Promise(r => { window.__paused = stage; window.__resume = r; })) });
    window.__paused = null;
  }, { stage, name });
  const startMove = p => p.evaluate(() => { window.__run = runStorageMove(); return true; });
  const waitPaused = async (p, stage) => { for (let i = 0; i < 100; i++) { if (await p.evaluate(() => window.__paused) === stage) return true; await p.waitForTimeout(50); } return false; };
  const release = p => p.evaluate(() => { const r = window.__resume; window.__moveHooks = {}; window.__paused = null; r && r(); });
  const finish = p => p.evaluate(() => window.__run);
  const outcome = (res, name) => ((res.items || []).find(i => i.name === name) || {}).outcome || '';
  // A plain page on the same site that runs no app code: stands in for an
  // older copy, which takes no lock and writes storage directly.
  const olderPage = async ctx => { const q = await ctx.newPage(); await q.goto(site.base + '/manifest.json'); return q; };

  // ===== M1 / G1 the test run writes nothing ============================
  {
    const { p, ctx, errors } = await open({ retired: [...RETIRED, trade(9, '2026-04-20')] });
    const snap = () => p.evaluate(async () => ({ ls: JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])),
      dbs: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name).sort().join(',') : 'n/a' }));
    const before = await snap();
    const dry = await p.evaluate(() => storageMoveDryRun());
    const after = await snap();
    check('M1 the test run writes nothing (small store and databases identical; no archive created)', before.ls === after.ls && before.dbs === after.dbs && !/strat_journal_archive/.test(after.dbs), { before: before.dbs, after: after.dbs });
    check('G1 it reports each item: size, check, list, trades', dry.rows.length === 2 && dry.rows.every(r => r.present && r.isList && r.trades === 2 && /^[0-9a-f]{64}$/.test(r.sha256)), dry.rows);
    check('G1 and the journal kept from before 8 Oct: its trades before 1 May, and whether an older copy wrote it', dry.retiredPreMay === 1 && /CHANGED/.test(dry.olderCopy) === false, dry);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }

  // ===== M2 / M9 the move ==============================================
  let movedSnapshot;
  {
    const { p, ctx, errors } = await open();
    const e1 = await ls(p, 'strat_trades_e1'), retired = await ls(p, 'strat_trades');
    const extras = await ls(p, 'strat_set_aside_extras'), before = await ls(p, 'strat_before_may');
    const res = await move(p);
    check('M2 both items moved and verified', /^moved and verified/.test(outcome(res, 'strat_set_aside_extras')) && /^moved and verified/.test(outcome(res, 'strat_before_may')), res);
    check('M2 both gone from the small store', await ls(p, 'strat_set_aside_extras') === null && await ls(p, 'strat_before_may') === null);
    const ve = await versions(p, 'strat_set_aside_extras'), vb = await versions(p, 'strat_before_may');
    check('M2 the archive holds each, character for character, verified', ve.length === 1 && ve[0].text === extras && ve[0].verifiedAt && vb.length === 1 && vb[0].text === before && vb[0].verifiedAt);
    check('M2 each state record says removed, naming that copy', (await state(p, 'strat_set_aside_extras')).phase === 'removed' && (await state(p, 'strat_before_may')).sha256 === vb[0].sha256);
    check('M9 today\'s journal byte-identical', await ls(p, 'strat_trades_e1') === e1);
    check('the retired journal untouched (Stage B not done)', await ls(p, 'strat_trades') === retired);
    // F11: again.
    const res2 = await move(p);
    check('F11 a second run changes nothing', res2.items.every(i => /not in the small store/.test(i.outcome)) && (await versions(p, 'strat_set_aside_extras')).length === 1);
    // Resume after a clean move: nothing to do.
    await p.reload(); await p.waitForTimeout(1500);
    check('after a clean move, the next start writes nothing back', await ls(p, 'strat_set_aside_extras') === null && await ls(p, 'strat_before_may') === null);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }

  // ===== G2 / G6 / G7 / M4 the gates ====================================
  {
    const { p, ctx } = await open({ retired: [...RETIRED, trade(9, '2026-04-20')] });
    const res = await move(p);
    check('G2 a trade before 1 May in the retired journal: neither item is removed, with the reason', res.items.every(i => /holds 1 trade\(s\) from before 1 May/.test(i.outcome)) && await ls(p, 'strat_set_aside_extras') !== null && await ls(p, 'strat_before_may') !== null, res);
    await ctx.close();
  }
  {
    const { p, ctx } = await open();
    check('G7 Stage B (the retired journal) is refused', /Only the two set-aside copies/.test((await move(p, ['strat_trades'])).reason) && await ls(p, 'strat_trades') !== null);
    await p.evaluate(() => { trimDone = false; });
    check('G6 refused until this copy\'s start-up trim has run', /still starting/.test((await move(p)).reason));
    await p.evaluate(() => { trimDone = true; });
    // M4: another copy of the CURRENT app is open (it holds the shared lock).
    const p2 = await ctx.newPage();
    await p2.goto(site.base + '/index.html'); await p2.waitForTimeout(1500);
    const r = await move(p);
    check('M4 refused while another copy of the app is open; nothing changed', r.refused && /open somewhere else/.test(r.reason) && await ls(p, 'strat_set_aside_extras') !== null, r);
    await p2.close();
    await ctx.close();
  }

  // ===== G5 a current copy opened during the move waits ==================
  {
    const { p, ctx } = await open();
    await pauseAt(p, 'S3', 'strat_set_aside_extras');
    await startMove(p);
    await waitPaused(p, 'S3');
    const p2 = await ctx.newPage();
    const writes = [];
    await p2.addInitScript(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { (window.__writes = window.__writes || []).push(k); return real.call(this, k, v); }; });
    await p2.goto(site.base + '/index.html'); await p2.waitForTimeout(1200);
    const during = await p2.evaluate(() => ({ lock: journalLockState, trim: trimDone, writes: (window.__writes || []).filter(k => /strat_before_may|strat_set_aside_extras|strat_trades/.test(k)) }));
    check('G5 a copy opened during the move waits for its lock; its trim has not run and it wrote nothing', during.lock === 'waiting' && during.trim === false && during.writes.length === 0, during);
    await release(p);
    const res = await finish(p);
    check('G5 and the move completes', /^moved/.test(outcome(res, 'strat_set_aside_extras')), res);
    await p2.waitForTimeout(1500);
    check('G5 the other copy gets its lock afterwards', await p2.evaluate(() => journalLockState) === 'shared');
    await ctx.close();
  }

  // ===== O: another page (an older copy) writes during the move =========
  for (const [label, stage] of [['O1 between reading it and copying it (S1)', 'S1'], ['O2 after the copy is verified, before the removal step (S3)', 'S3']]) {
    const { p, ctx } = await open();
    const older = await olderPage(ctx);
    const T0 = await ls(p, 'strat_set_aside_extras');
    await pauseAt(p, stage, 'strat_set_aside_extras');
    await startMove(p);
    const fired = await waitPaused(p, stage);
    const T1 = JSON.stringify([...EXTRAS, trade(52, '2026-06-06')]);
    await older.evaluate(t => localStorage.setItem('strat_set_aside_extras', t), T1);
    await p.waitForTimeout(200);
    await release(p);
    const res = await finish(p);
    const v = (await versions(p, 'strat_set_aside_extras')).map(x => x.text);
    check(`${label}: the write happened during the move`, fired);
    check(`${label}: not removed; the newer text stays in the small store`, /another page wrote it/.test(outcome(res, 'strat_set_aside_extras')) && await ls(p, 'strat_set_aside_extras') === T1, res);
    check(`${label}: both texts kept in the archive (O5, O7)`, v.includes(T0) && v.includes(T1) && v.length === 2, v.length);
    if (stage === 'S3') {
      // O6: a later run moves the newer text, now a verified copy, when nothing writes it.
      const again = await move(p, ['strat_set_aside_extras']);
      check('O6 retry after a conflict moves it once it equals a verified copy and nothing writes it', /^moved/.test(outcome(again, 'strat_set_aside_extras')) && await ls(p, 'strat_set_aside_extras') === null, again);
    }
    await ctx.close();
  }
  {
    // O4: written again right after the removal.
    const { p, ctx } = await open();
    const older = await olderPage(ctx);
    await pauseAt(p, 'S5', 'strat_before_may');
    await startMove(p);
    const fired = await waitPaused(p, 'S5');
    const T1 = JSON.stringify([trade(80, '2026-04-01')]);
    await older.evaluate(t => localStorage.setItem('strat_before_may', t), T1);
    await release(p);
    const res = await finish(p);
    check('O4 written right after the removal: the write happened', fired);
    check('O4 it is left where it is, and its text is copied to the archive', await ls(p, 'strat_before_may') === T1 && (await versions(p, 'strat_before_may')).some(v => v.text === T1 && v.source === 'reappeared') && /wrote it again/.test(outcome(res, 'strat_before_may')), res);
    await p.reload(); await p.waitForTimeout(1500);
    check('O4 the next start leaves it where it is', await ls(p, 'strat_before_may') === T1);
    await ctx.close();
  }
  {
    // O10: a write that raises no event at all (same page) is still caught at S4.
    const { p, ctx } = await open();
    await p.evaluate(() => { window.__moveHooks = { S3: ctx => { if (ctx.name === 'strat_set_aside_extras') localStorage.setItem('strat_set_aside_extras', '[]'); } }; });
    const res = await move(p);
    check('O10 no event at all: the changed text is still not removed', /another page wrote it/.test(outcome(res, 'strat_set_aside_extras')) && await ls(p, 'strat_set_aside_extras') === '[]', res);
    await ctx.close();
  }

  // ===== F: failures =====================================================
  {
    const { p, ctx } = await open();
    await p.evaluate(() => { window.__moveFaults = { abortAfterPut: true }; });
    const res = await move(p, ['strat_set_aside_extras']);
    const fired = await p.evaluate(() => window.__moveFaults.abortAfterPut === false);
    check('F1/F12 the archive write aborts after its request succeeded: the fault fired', fired);
    check('F1/F12 not counted as done; nothing removed', /did not complete/.test(outcome(res, 'strat_set_aside_extras')) && await ls(p, 'strat_set_aside_extras') !== null, res);
    check('F13 the two archive stores agree: no state without its copy', (await versions(p, 'strat_set_aside_extras')).length === 0 && await state(p, 'strat_set_aside_extras') === null);
    await ctx.close();
  }
  for (const [label, fault, expect] of [['F2/F3 the read-back does not match', 'readBackMismatch', /did not read back identical/], ['F4 the removal throws', 'removeThrows', /refused to remove/], ['F10 the browser database cannot be opened', 'dbUnavailable', /could not be opened/]]) {
    const { p, ctx } = await open();
    const T0 = await ls(p, 'strat_set_aside_extras');
    await p.evaluate(f => { window.__moveFaults = { [f]: true }; }, fault);
    const res = await move(p, ['strat_set_aside_extras']);
    check(`${label}: not moved, the reason given`, expect.test(outcome(res, 'strat_set_aside_extras')), res);
    check(`${label}: the item is exactly as it was`, await ls(p, 'strat_set_aside_extras') === T0);
    await ctx.close();
  }
  {
    // F5: the archive copy fails its check after the removal; item still absent.
    const { p, ctx } = await open();
    const T0 = await ls(p, 'strat_set_aside_extras');
    await p.evaluate(() => { window.__moveHooks = { S6: async ctx => { if (ctx.name !== 'strat_set_aside_extras') return; const v = (await archiveVersions(ctx.name))[0]; await archiveWrite(Object.assign({}, v, { text: v.text + ' ' }), null); window.__damaged = true; } }; });
    const res = await move(p);
    check('F5 damage after removal: it happened', await p.evaluate(() => window.__damaged === true));
    check('F5 the text is written back where it was, identical; every move stopped', await ls(p, 'strat_set_aside_extras') === T0 && /failed its check after removal/.test(outcome(res, 'strat_set_aside_extras')) && res.items.length === 1 && await ls(p, 'strat_before_may') !== null, res);
    await ctx.close();
  }
  {
    // F14: the same, but something wrote the item meanwhile.
    const { p, ctx } = await open();
    const T0 = await ls(p, 'strat_set_aside_extras');
    await p.evaluate(() => { window.__moveHooks = { S6: async ctx => { if (ctx.name !== 'strat_set_aside_extras') return; localStorage.setItem(ctx.name, 'NEWER'); const v = (await archiveVersions(ctx.name)).find(x => x.source === 'move'); await archiveWrite(Object.assign({}, v, { text: v.text + ' ' }), null); } }; });
    await move(p);
    const rec = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('strat_set_aside_extras__recovered_')));
    check('F14 the newer text is never overwritten; the old text goes to a recovered item', await ls(p, 'strat_set_aside_extras') === 'NEWER' && rec.length === 1 && await ls(p, rec[0]) === T0, rec);
    await ctx.close();
  }
  {
    // F7: recording fails after a verified removal.
    const { p, ctx } = await open();
    await p.evaluate(() => { window.__moveFaults = { stateWriteFails: true }; });
    const res = await move(p, ['strat_set_aside_extras']);
    check('F7 the note fails: reported as moved and verified, recorded next start', /^moved and verified; the note saying so did not save/.test(outcome(res, 'strat_set_aside_extras')) && (await state(p, 'strat_set_aside_extras')).phase === 'copied', res);
    await p.evaluate(() => { window.__moveFaults = {}; });
    await p.reload(); await p.waitForTimeout(1500);
    check('F7 the next start records it; nothing written back', (await state(p, 'strat_set_aside_extras')).phase === 'removed' && await ls(p, 'strat_set_aside_extras') === null);
    await ctx.close();
  }
  // F6/F9: a real reload (Safari closed) at each step boundary.
  for (const [stage, expectGone] of [['S1', false], ['S2', true], ['S3', true], ['S5', true]]) {
    const { p, ctx, errors } = await open();
    const T0 = await ls(p, 'strat_set_aside_extras');
    await pauseAt(p, stage, 'strat_set_aside_extras');
    await startMove(p);
    const fired = await waitPaused(p, stage);
    await p.reload();
    // The resumed move waits Safari's settle times too: wait for its result.
    for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); const st = await state(p, 'strat_set_aside_extras'); if (!expectGone || (st && st.phase === 'removed')) break; }
    await p.waitForTimeout(expectGone ? 0 : 2000);
    const item = await ls(p, 'strat_set_aside_extras');
    const v = await versions(p, 'strat_set_aside_extras');
    check(`F9 closed at ${stage}: the interruption happened`, fired);
    check(`F9 closed at ${stage}: the next start ${expectGone ? 'finishes it (moved, verified copy, recorded)' : 'leaves it untouched (not started)'}`,
      expectGone ? (item === null && v.some(x => x.text === T0 && x.verifiedAt) && (await state(p, 'strat_set_aside_extras')).phase === 'removed')
                 : (item === T0), { item: item && item.length, v: v.length });
    check(`F9 closed at ${stage}: today's journal untouched, no page errors`, await ls(p, 'strat_trades_e1') === JSON.stringify(JOURNAL) && errors.length === 0, errors);
    await ctx.close();
  }
  {
    // F8: the decision table, every row.
    const { p, ctx } = await open();
    const rows = await p.evaluate(() => {
      const v = (sha, text, verified, ok = true) => ({ sha256: sha, text, verifiedAt: verified ? 'x' : null, okNow: ok });
      return {
        start: moveDecision('T', 'h', [], null).action,
        unverified: moveDecision('T', 'h', [v('h', 'T', false)], { phase: 'copying', sha256: 'h' }).action,
        resume: moveDecision('T', 'h', [v('h', 'T', true)], { phase: 'copied', sha256: 'h' }).action,
        newer: moveDecision('T2', 'h2', [v('h', 'T', true)], { phase: 'copied', sha256: 'h' }).action,
        recorded: moveDecision(null, null, [v('h', 'T', true)], { phase: 'copied', sha256: 'h' }).action,
        done: moveDecision(null, null, [v('h', 'T', true)], { phase: 'removed', sha256: 'h' }).action,
        damaged: moveDecision(null, null, [v('h', 'T', true, false)], { phase: 'removed', sha256: 'h' }).action,
        nothing: moveDecision(null, null, [], null).action,
        reappeared: moveDecision('T3', 'h3', [v('h', 'T', true)], { phase: 'removed', sha256: 'h' }).action,
        putBack: moveDecision('T', 'h', [v('h', 'T', true)], { phase: 'put-back', sha256: 'h' }).action,
        noState: moveDecision(null, null, [v('h', 'T', true)], null).action,
      };
    });
    check('F8 every row of the state table', JSON.stringify(rows) === JSON.stringify({ start: 'start', unverified: 'verify-then-remove', resume: 'remove', newer: 'newer-text', recorded: 'record-removed', done: 'done', damaged: 'damaged', nothing: 'nothing', reappeared: 'reappeared', putBack: 'nothing', noState: 'record-removed' }), rows);
    await ctx.close();
  }

  // ===== R and M8: backup, restore, putting back =========================
  {
    const { p, ctx } = await open();
    const backup = await p.evaluate(() => makeSetAsideBackup());
    const names = backup.items.map(i => i.name);
    check('R1 the backup holds both items and the retired journal, exactly, with checks', names.join(',') === 'strat_set_aside_extras,strat_before_may,strat_trades'
      && backup.items.every(i => i.text != null) && await p.evaluate(f => checkSetAsideBackup(f), backup) === null);
    const bad = JSON.parse(JSON.stringify(backup)); bad.items[0].text = bad.items[0].text.replace('SPY', 'IWM');
    check('R2 a changed file is refused; nothing written', /does not match/.test((await p.evaluate(f => restoreFromSetAsideBackup(f), bad)).reason));
    await move(p);
    // M8 / R5: put back from the archive.
    const r = await p.evaluate(() => putSetAsideCopiesBack());
    check('M8 put back: both items back, identical to before the move', await ls(p, 'strat_set_aside_extras') === backup.items[0].text && await ls(p, 'strat_before_may') === backup.items[1].text, r);
    await p.reload(); await p.waitForTimeout(1500);
    check('M8 and the next start does NOT move them again', await ls(p, 'strat_set_aside_extras') === backup.items[0].text && await ls(p, 'strat_before_may') === backup.items[1].text);
    const r4 = await p.evaluate(() => putSetAsideCopiesBack());
    check('R4 putting back over an item that is there is refused; nothing overwritten', r4.done.every(x => /already holds it/.test(x)), r4);
    // R3: restore from the file into present items.
    await p.evaluate(() => localStorage.setItem('strat_set_aside_extras', '["changed"]'));
    const r3 = await p.evaluate(f => restoreFromSetAsideBackup(f), backup);
    const rec = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('strat_set_aside_extras__recovered_')));
    check('R3 restore from the file: a present item is never overwritten; the copy goes to a recovered item', await ls(p, 'strat_set_aside_extras') === '["changed"]' && rec.length === 1 && await ls(p, rec[0]) === backup.items[0].text, r3);
    await ctx.close();
  }
  {
    // F15 / R5: several kept texts; the named one is the one put back.
    const { p, ctx } = await open();
    const older = await olderPage(ctx);
    await pauseAt(p, 'S3', 'strat_before_may');
    await startMove(p); await waitPaused(p, 'S3');
    const T1 = JSON.stringify([trade(81, '2026-04-02')]);
    await older.evaluate(t => localStorage.setItem('strat_before_may', t), T1);
    await p.waitForTimeout(200);
    await release(p); await finish(p);
    await move(p, ['strat_before_may']);      // now moves T1 (O6)
    const vs = await versions(p, 'strat_before_may');
    await p.evaluate(() => putSetAsideCopiesBack());
    check('F15/R5 several kept texts: the one the move removed is put back, the other stays in the archive', vs.length === 2 && await ls(p, 'strat_before_may') === T1, vs.length);
    await ctx.close();
  }

  // ===== TR: the trim, unchanged ========================================
  {
    const { p, ctx } = await open();
    await move(p);
    const archived = (await versions(p, 'strat_before_may'))[0].text;
    // C unchanged, D edited, both before 1 May, now in today's journal.
    const C = trade(72, '2026-04-20'), D = trade(73, '2026-04-21', { notes: 'edited by him' });
    await p.evaluate(({ C, D }) => { const j = loadTrades(); j.push(C, D); saveTrades(j); trimDone = false; return trimJournalToFloor(); }, { C, D });
    const item = JSON.parse(await ls(p, 'strat_before_may'));
    check('TR1 after the move, a trim writes ONLY the newly set-aside trades to a new item; the archive is untouched', item.length === 2 && (await versions(p, 'strat_before_may'))[0].text === archived);
    const journalNow = await p.evaluate(() => loadTrades());
    const all = [...JSON.parse(archived), ...item, ...journalNow].map(t => t.id + ':' + JSON.stringify(t));
    const count = id => all.filter(x => x.startsWith(id + ':')).length;
    check('TR2/TR5 every trade appears exactly once across the journal, the archive and the item; D as he edited it', [70, 71, 72, 73, 1, 2].every(id => count(id) === 1) && item.find(t => t.id === 73).notes === 'edited by him', all.length);
    await ctx.close();
  }
  {
    const { p, ctx } = await open({ before: null });
    const res = await p.evaluate(() => {
      const j = loadTrades(); j.push({ id: 74, entryDate: '2026-04-22', ticker: 'SPY', dir: 'Long' }); saveTrades(j);
      const real = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (k === 'strat_before_may') { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } return real.call(this, k, v); };
      trimDone = false; const r = trimJournalToFloor(); Storage.prototype.setItem = real; return { r, n: loadTrades().length };
    });
    check('TR3 the set-aside-first rule is unchanged: a refused set-aside write removes nothing', res.r.removed === 0 && res.n === 3, res);
    await ctx.close();
  }

  // ===== M10 real size ==================================================
  {
    const { p, ctx, errors } = await open({ pad: { extras: 793 * 1024, before: 351 * 1024 } });
    const before = await p.evaluate(() => roomUsed());
    const res = await move(p);
    const after = await p.evaluate(() => roomUsed());
    check('M10 real sizes (793k and 351k): both moved and verified', res.items.every(i => /^moved and verified/.test(i.outcome)), res);
    check(`M10 room used drops by their size (${Math.round(before / 1024)}k -> ${Math.round(after / 1024)}k)`, before - after > 1140 * 1024);
    check('no page errors', errors.length === 0, errors);
    await ctx.close();
  }

  await b.close(); site.stop();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('TEST CRASHED', e); process.exit(1); });
