# Review: a record of the six GitHub rules, and a check for the backtester

Both are documentation/test-only; no app or service behaviour changes.
1. audit/six-rules.md maps each of the six things the owner's audit
   process says GitHub must check (duplicates refused, money to the cent,
   his edits never overwritten, past bugs re-tested, the app opens without
   errors, the service cannot crash itself) to the existing checks, and
   states plainly what is skipped on GitHub (real-data checks) and that
   "every past bug" means every bug a check was written for.
   Question: is any rule claimed as covered when the named checks do not
   cover it?
2. tests/backtest-counts-honestly.js (service): hand-made candles with
   known answers for the backtester's nine setup detectors, the
   stop-first rule when one bar touches both stop and target, R scoring
   for target/stop/timeout, and the summary's counts. 18 checks; making the
   target count first on purpose fails S1.
   Question: is any expected answer wrong for the Strat definitions given
   in the detectors?

## 1. audit/six-rules.md
# The six things GitHub checks on every change

The owner's audit process (approved 30 Nov 2026), layer 1: GitHub's automatic
checks run on every proposed change in both projects, and a change whose
checks fail cannot be published (`main` is locked: app ruleset 24242244,
service ruleset 24242754). This page says which check covers which rule.
Every check uses practice trades: his real journal never comes into these
public projects. His REAL journal is checked every day by the app against
Schwab (layer 2, the "Matches Schwab" line on the Checks page).

| Rule | App checks (`tests/`) | Service checks (`tests/`) |
|---|---|---|
| 1. Duplicates refused | look-alike-trades, trade-id-collision, phantom-trades, why-was-this-treated-as-new, counted-against-his-broker, schwab-check (a fill used twice is reported), missing-trades-add (a second tap adds nothing) | trade-ids, fill-identity, close-quantity, unpaired-fills, purchases (two answers at once keep one), journal-log (a resend is not stored twice) |
| 2. Money to the cent | what-a-trade-is-worth, same-money-same-window, rounding-is-not-a-disagreement, counted-against-his-broker, schwab-check (one cent out is reported), journal-features (every total hand-computed), missing-trades-add (Schwab's own amounts) | trade-rebuild (82 checks, ledger to the cent), broker-ledger, ledger-auto (Schwab's values untouched) |
| 3. His edits never overwritten | edit-keeps-facts, a-job-that-waits-cannot-undo-him, rollback-keeps-one-trade, journal-features (a review changes only its own field), step-one-journal (a play he set by hand is kept) | writer-fence, writer-fence-callers, sync-state-safety |
| 4. Past bugs re-tested | each file is named after the fault it guards against (e.g. bars-sit-on-the-clock, the-overlay-doubles-itself, empty-journal-recovers, a-full-journal-is-not-a-lost-one); `tests/ci/known-failures.json` lists the 7 known failures that predate the audit | the same (e.g. timeframes-anchor-to-the-clock, the-referee-catches-a-wrong-bar, rebuild-memory, alpaca-cold-start) |
| 5. The app opens without errors | ci/syntax.js parses every script block; the browser checks fail on any error thrown on the page | (not applicable) |
| 6. The service cannot crash itself | (not applicable) | guardCheck.js on every push (the shapes that crashed it on 30 Aug), private-doors-are-locked (every route), tick-calls-signin and tick-updates-ledger (a failing step cannot escape the scheduled tick), memory-limits |

## Stated plainly

- Four checks need his real files and are skipped on GitHub by design
  (app: real-journal, duplicate-blind-spot, the-repair-keeps-the-real-trade;
  service: import-exact's real-data half). Their rules are covered above by
  practice-trade checks, and his real journal is covered by the daily check.
- "Every past bug" is covered only where a check was written for it. The
  project's record (CLAUDE.md, "Known traps") is longer than the list of
  checks; a fault found later gets its check in the same change.

## 2. The detectors under test (backtest.js, unchanged) and the new check
```js
// ---- Strat bar classification ---------------------------------------
// Each bar is numbered by how it relates to the one before it:
//   1 = inside      (high lower AND low higher — neither side taken)
//   2 = directional (exactly ONE side taken out)
//   3 = outside     (BOTH sides taken out)
function stratNumber(bar, prev) {
  if (!prev) return { n: null, dir: null };
  const tookHigh = bar.high > prev.high;
  const tookLow = bar.low < prev.low;
  if (tookHigh && tookLow) return { n: 3, dir: bar.close >= bar.open ? 'up' : 'down' };
  if (tookHigh) return { n: 2, dir: 'up' };
  if (tookLow) return { n: 2, dir: 'down' };
  return { n: 1, dir: null };
}

function numberBars(bars) {
  return bars.map((b, i) => ({ ...b, strat: stratNumber(b, bars[i - 1]) }));
}

const opposite = d => (d === 'up' ? 'down' : 'up');

// ---- Setup detectors -------------------------------------------------
// Each returns the index of the TRIGGER bar (the one whose break is the
// entry) and the direction taken. Named exactly as the app's own setup
// list, so results line up with the trades in the Journal.
//
// The combos are read literally from their names — a "2-1-2" is a 2, then
// an inside bar, then a 2 — which is the standard Strat reading and the
// only one the name supports.
const DETECTORS = {
  '2-1-2 Continuation': (b, i) =>
    b[i - 2]?.strat.n === 2 && b[i - 1]?.strat.n === 1 && b[i].strat.n === 2 &&
    b[i].strat.dir === b[i - 2].strat.dir ? b[i].strat.dir : null,

  '2-1-2 Reversal': (b, i) =>
    b[i - 2]?.strat.n === 2 && b[i - 1]?.strat.n === 1 && b[i].strat.n === 2 &&
    b[i].strat.dir === opposite(b[i - 2].strat.dir) ? b[i].strat.dir : null,

  '3-1-2 Reversal': (b, i) =>
    b[i - 2]?.strat.n === 3 && b[i - 1]?.strat.n === 1 && b[i].strat.n === 2
      ? b[i].strat.dir : null,

  '2-2 Continuation': (b, i) =>
    b[i - 1]?.strat.n === 2 && b[i].strat.n === 2 &&
    b[i].strat.dir === b[i - 1].strat.dir ? b[i].strat.dir : null,

  '2-2 Reversal': (b, i) =>
    b[i - 1]?.strat.n === 2 && b[i].strat.n === 2 &&
    b[i].strat.dir === opposite(b[i - 1].strat.dir) ? b[i].strat.dir : null,

  '3-2-2 Reversal': (b, i) =>
    b[i - 2]?.strat.n === 3 && b[i - 1]?.strat.n === 2 && b[i].strat.n === 2 &&
    b[i].strat.dir === opposite(b[i - 1].strat.dir) ? b[i].strat.dir : null,

  '1-2-2 Rev Strat': (b, i) =>
    b[i - 2]?.strat.n === 1 && b[i - 1]?.strat.n === 2 && b[i].strat.n === 2 &&
    b[i].strat.dir === opposite(b[i - 1].strat.dir) ? b[i].strat.dir : null,

  // The 50% Rule: one candle trades back into the halfway point of the
  // previous candle's range, then reverses to take out its opposite side.
  '1 Bar Rev Strat': (b, i) => {
    const prev = b[i - 1];
    if (!prev) return null;
    const mid = (prev.high + prev.low) / 2;
    const bar = b[i];
    if (bar.low <= mid && bar.high > prev.high) return 'up';
    if (bar.high >= mid && bar.low < prev.low) return 'down';
    return null;
  },

  // Pivot Machine Gun: a reversal after 5+ consecutive lower highs (then a
  // break upward), or 5+ consecutive higher lows (then a break downward).
  PMG: (b, i) => {
    const RUN = 5;
    if (i < RUN + 1) return null;
    let lowerHighs = true, higherLows = true;
    for (let k = i - RUN; k < i; k++) {
      if (!(b[k].high < b[k - 1].high)) lowerHighs = false;
      if (!(b[k].low > b[k - 1].low)) higherLows = false;
    }
    if (lowerHighs && b[i].high > b[i - 1].high) return 'up';
    if (higherLows && b[i].low < b[i - 1].low) return 'down';
    return null;
  },
};

const SETUP_KEYS = Object.keys(DETECTORS);

// ---- Playing a setup forward ----------------------------------------
// Entry is the level the trigger bar breaks — the previous bar's high for
// a long, its low for a short — which is where a Strat entry actually
// fires. The trade is then walked bar by bar until the stop or the target
// is reached.
//
// WHERE A SINGLE BAR CONTAINS BOTH the stop and the target, the stop is
// counted as hit first. Open/high/low/close cannot say which came first
// within a bar, and assuming the good outcome is exactly how a backtest
// flatters itself into uselessness.
function simulate(bars, triggerIdx, dir, entry, stop, targetR, maxBars) {
  const risk = Math.abs(entry - stop);
  if (!(risk > 0)) return null;
  const isLong = dir === 'up';
  const target = isLong ? entry + risk * targetR : entry - risk * targetR;
  const lastIdx = Math.min(bars.length - 1, triggerIdx + maxBars);

  for (let i = triggerIdx; i <= lastIdx; i++) {
    const bar = bars[i];
    const hitStop = isLong ? bar.low <= stop : bar.high >= stop;
    const hitTarget = isLong ? bar.high >= target : bar.low <= target;
    if (hitStop) return { outcome: 'stop', r: -1, exit: stop, barsHeld: i - triggerIdx + 1 };
    if (hitTarget) return { outcome: 'target', r: targetR, exit: target, barsHeld: i - triggerIdx + 1 };
  }

  // Ran out of room without reaching either. Closed at the last price seen
  // and scored at whatever it was actually worth, rather than thrown away.
  const close = bars[lastIdx].close;
  const r = (isLong ? close - entry : entry - close) / risk;
  return { outcome: 'timeout', r: Math.round(r * 100) / 100, exit: close, barsHeld: lastIdx - triggerIdx + 1 };
}

function summarise(trades, targetR) {
  const n = trades.length;
  if (!n) return { occurrences: 0, wins: 0, losses: 0, winRate: null, totalR: 0, avgR: null, expectancy: null };
  const wins = trades.filter(t => t.r > 0).length;
  const losses = trades.filter(t => t.r < 0).length;
  const totalR = trades.reduce((s, t) => s + t.r, 0);
  const round = v => Math.round(v * 100) / 100;
  return {
    occurrences: n,
    wins, losses,
    scratches: n - wins - losses,
    winRate: Math.round((wins / n) * 100),
    totalR: round(totalR),
    avgR: round(totalR / n),
    hitTarget: trades.filter(t => t.outcome === 'target').length,
    stoppedOut: trades.filter(t => t.outcome === 'stop').length,
    ranOut: trades.filter(t => t.outcome === 'timeout').length,
    targetR,
  };
}

// Runs one setup on one timeframe over a set of bars.
function backtestOne(rawBars, { setup, timeframe, targetR, largeMultiple, lookback, maxBars }) {
  const bars = numberBars(rawBars);
  const detect = DETECTORS[setup];
  const trades = [];
```
```js
// Backtesting (his goal list, "Additional A"). Nothing checked it before
// 2 Dec 2026. Hand-made candles with known answers, so every count can be
// worked out by hand:
//   B1-B9  each of his nine setups is found where it is, and only there;
//   S1     a bar that touches both the stop and the target counts as STOPPED
//          (the honest assumption: a candle cannot say which came first);
//   S2-S4  target, stop and running out of bars are scored in R as stated;
//   U1     the summary's counts add up.
const { stratNumber, numberBars, DETECTORS, SETUP_KEYS, simulate, summarise } = require('../backtest');
let pass = 0, fail = 0;
const check = (l, c, d) => { if (c) { pass++; console.log('PASS:', l); } else { fail++; console.log('FAIL:', l, d === undefined ? '' : JSON.stringify(d).slice(0, 300)); } };
const bar = (o, h, l, c, i = 0) => ({ datetime: Date.parse('2026-06-04T14:00:00Z') + i * 300000, open: o, high: h, low: l, close: c });
// Build bars from a compact list of [high, low] (open/close mid unless given).
const seq = list => numberBars(list.map((x, i) => bar(x[2] ?? (x[0] + x[1]) / 2, x[0], x[1], x[3] ?? (x[0] + x[1]) / 2, i)));
const found = (name, b) => { const out = []; for (let i = 2; i < b.length; i++) { const d = DETECTORS[name](b, i); if (d) out.push([i, d]); } return out; };

check('B0 the nine setups, by his names', SETUP_KEYS.length === 9 && ['2-1-2 Continuation', '2-1-2 Reversal', '3-1-2 Reversal', '2-2 Continuation', '2-2 Reversal', '3-2-2 Reversal', '1-2-2 Rev Strat', '1 Bar Rev Strat', 'PMG'].every(k => SETUP_KEYS.includes(k)), SETUP_KEYS);
check('B0 bar numbers: inside 1, one side 2 (up/down), both sides 3', stratNumber(bar(0, 10, 5, 0), bar(0, 11, 4, 0)).n === 1 && stratNumber(bar(0, 12, 5, 0), bar(0, 11, 4, 0)).dir === 'up' && stratNumber(bar(0, 10, 3, 0), bar(0, 11, 4, 0)).dir === 'down' && stratNumber(bar(0, 12, 3, 0), bar(0, 11, 4, 0)).n === 3);
// 2U, 1, 2U  -> 2-1-2 Continuation up at index 3
let b = seq([[10, 9], [11, 9.5], [10.8, 9.8], [11.5, 10]]);
check('B1 2U-1-2U is a 2-1-2 Continuation, long, at the third bar', JSON.stringify(found('2-1-2 Continuation', b)) === '[[3,"up"]]' && !found('2-1-2 Reversal', b).length, found('2-1-2 Continuation', b));
b = seq([[10, 9], [11, 9.5], [10.8, 9.8], [10.5, 9.5]]);
check('B2 2U-1-2D is a 2-1-2 Reversal, short', JSON.stringify(found('2-1-2 Reversal', b)) === '[[3,"down"]]', found('2-1-2 Reversal', b));
b = seq([[10, 9], [11, 8], [10.5, 8.5], [11.2, 9]]);
check('B3 3-1-2U is a 3-1-2 Reversal', JSON.stringify(found('3-1-2 Reversal', b)) === '[[3,"up"]]', found('3-1-2 Reversal', b));
b = seq([[10, 9], [11, 9.5], [12, 10]]);
check('B4 2U-2U is a 2-2 Continuation', JSON.stringify(found('2-2 Continuation', b)) === '[[2,"up"]]', found('2-2 Continuation', b));
b = seq([[10, 9], [11, 9.5], [10.8, 9.2]]);
check('B5 2U-2D is a 2-2 Reversal, short', JSON.stringify(found('2-2 Reversal', b)) === '[[2,"down"]]', found('2-2 Reversal', b));
b = seq([[10, 9], [11, 8], [11.5, 8.5], [11.2, 8.2]]);
check('B6 3-2U-2D is a 3-2-2 Reversal', JSON.stringify(found('3-2-2 Reversal', b)) === '[[3,"down"]]', found('3-2-2 Reversal', b));
b = seq([[10, 9], [9.8, 9.2], [9.7, 9.0], [10.2, 9.3]]);
check('B7 1-2D-2U is a 1-2-2 Rev Strat, long', JSON.stringify(found('1-2-2 Rev Strat', b)) === '[[3,"up"]]', found('1-2-2 Rev Strat', b));
b = seq([[10, 9], [10, 9], [10.5, 9.4]]);
check('B8 1 Bar Rev Strat: trades back to the halfway point, then takes out the high', found('1 Bar Rev Strat', b).some(x => x[0] === 2 && x[1] === 'up'), found('1 Bar Rev Strat', b));
b = seq([[20, 15], [19, 14], [18, 13], [17, 12], [16, 11], [15, 10], [15.5, 10.5]]);
check('B9 PMG: five lower highs, then a higher high, is long', found('PMG', b).some(x => x[0] === 6 && x[1] === 'up'), found('PMG', b));

// Simulation: long from 100, stop 99 (1 R = 1), target 2R = 102.
const bars = [bar(100, 100.5, 99.5, 100, 0)];
let r = simulate([bar(100, 102.5, 98.5, 100, 0)], 0, 'up', 100, 99, 2, 5);
check('S1 one bar touching both stop and target counts as STOPPED (-1R)', r.outcome === 'stop' && r.r === -1, r);
r = simulate([bar(100, 100.5, 99.5, 100, 0), bar(100, 102.2, 99.6, 102, 1)], 0, 'up', 100, 99, 2, 5);
check('S2 the target reached first: +2R', r.outcome === 'target' && r.r === 2 && r.barsHeld === 2, r);
r = simulate([bar(100, 100.5, 99.5, 100, 0), bar(100, 100.4, 98.9, 99, 1)], 0, 'up', 100, 99, 2, 5);
check('S3 the stop reached first: -1R', r.outcome === 'stop' && r.r === -1, r);
r = simulate([bar(100, 100.5, 99.5, 100.3, 0), bar(100, 100.8, 99.6, 100.5, 1)], 0, 'up', 100, 99, 2, 1);
check('S4 running out of bars: scored at the last close (+0.5R), not thrown away', r.outcome === 'timeout' && r.r === 0.5, r);
r = simulate([bar(100, 101, 96.9, 97, 0)], 0, 'down', 100, 101.5, 2, 5);
check('S5 a short: risk 1.5, target 3 below at 97, reached: +2R', r.outcome === 'target' && r.r === 2, r);
check('S6 no risk (stop at entry): not a trade', simulate(bars, 0, 'up', 100, 100, 2, 5) === null);
const s = summarise([{ r: 2, outcome: 'target' }, { r: -1, outcome: 'stop' }, { r: -1, outcome: 'stop' }, { r: 0.5, outcome: 'timeout' }, { r: 0, outcome: 'timeout' }], 2);
check('U1 the summary adds up: 2 wins, 2 losses, 1 scratch, total +0.5R, average +0.1R', s.occurrences === 5 && s.wins === 2 && s.losses === 2 && s.scratches === 1 && s.totalR === 0.5 && s.avgR === 0.1 && s.hitTarget === 1 && s.stoppedOut === 2 && s.ranOut === 2, s);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
```
