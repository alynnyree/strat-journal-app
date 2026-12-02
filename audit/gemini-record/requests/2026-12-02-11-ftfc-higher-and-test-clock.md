# Plan review: two small fixes

## A. Timeframe reading: day/week/month blank after a re-measure (service)
Evidence (owner's phone, 30 Nov): 41 trades were re-measured under the
current rule (version 3) and the service's new reading came back with 1D,
1W, 1M, 3M and 6M blank while the intraday timeframes were present. The app
correctly refused to replace a complete old reading with a partial one, so
those trades stay "waiting to be re-measured" for ever. The service caught
and discarded Schwab's answers for the daily/weekly/monthly price history
(`.catch(() => [])`), so nothing recorded why.
Change: keep each failure in Schwab's own words on the reading
(`ftfcHigherWhy`, behind the owner's Details view only), and when Schwab
gives no candles for a series, build it from Alpaca's DAILY bars (the free
data plan already in use): a week's or month's bar takes the OPEN of its
first trading day (New York calendar); only the open is used by the rule.
The rule itself (direction = price at entry vs the open of the bar forming
at that moment) is unchanged; the version stays 3. Money, dates and trade
identity are not touched. Checks: 9 (Schwab answering; Schwab refusing ->
reason kept + Alpaca answers, identical directions to Schwab's own series;
week opens Monday; quarter/half-year open on the first trading day; nothing
anywhere -> blanks with reasons; Alpaca off -> said so). Removing the
fallback fails 6 of them. Full service suite: 47 files, 0 problems.

## B. A test that depended on the date (app, test-only)
tests/schwab-check.js was written on 30 Nov with a Schwab copy "covered
through" that morning; on 2 Dec the app correctly began adding "Schwab copy
last brought up to date 2026-11-30" to the line, so two checks failed and
every app change now fails its checks. Change: the test holds the page's
clock at 30 Nov 16:00 UTC (Playwright page.clock.setFixedTime); seeded
answers are dated relative to that fixed moment. App code unchanged.
56 checks pass.

## Diff A (service)
```diff
diff --git a/cron.js b/cron.js
index 4220534..975f9ee 100644
--- a/cron.js
+++ b/cron.js
@@ -88,6 +88,10 @@ async function enrichWithFtfc(token, trades) {
         // way a timeframe is read changes.
         trade.ftfcVersion = FTFC_RULE_VERSION;
         trade.ftfcPriceAtEntry = result.priceAtEntry ?? null;
+        // Where day/week/month came from, and why any is blank (behind
+        // Details only).
+        trade.ftfcHigherFrom = result.higherFrom || null;
+        trade.ftfcHigherWhy = result.higherWhy && Object.keys(result.higherWhy).length ? result.higherWhy : null;
       }
     } catch (err) {
       console.log(`FTFC enrichment failed for ${trade.ticker}:`, err.message);
diff --git a/ftfcCheck.js b/ftfcCheck.js
index 466e11e..3385333 100644
--- a/ftfcCheck.js
+++ b/ftfcCheck.js
@@ -368,18 +368,40 @@ async function getFtfcForTrade(accessToken, ticker, entryTimestampMs, exactPrice
     console.log('FTFC minute-data fetch failed (trade may be too old for Schwab\'s minute-data retention):', err.message);
   }
 
-  try {
-    daily = await fetchCandles(accessToken, ticker, {
-      periodType: 'year', period: 2, frequencyType: 'daily', frequency: 1, endDate: entryTimestampMs,
-    }).catch(() => []);
-    weekly = await fetchCandles(accessToken, ticker, {
-      periodType: 'year', period: 5, frequencyType: 'weekly', frequency: 1, endDate: entryTimestampMs,
-    }).catch(() => []);
-    monthly = await fetchCandles(accessToken, ticker, {
-      periodType: 'year', period: 20, frequencyType: 'monthly', frequency: 1, endDate: entryTimestampMs,
-    }).catch(() => []);
-  } catch (err) {
-    console.log('FTFC daily/weekly/monthly fetch failed:', err.message);
+  // Day, week and month. Each failure is KEPT, with Schwab's own words, and
+  // goes back on the reading (higherWhy) -- it used to be caught and thrown
+  // away, so 41 of his trades came back from a re-measure with 1D, 1W, 1M,
+  // 3M and 6M blank and nothing anywhere said why (seen 30 Nov 2026).
+  const higherWhy = {};
+  const schwabSeries = async (name, params) => {
+    try {
+      const c = await fetchCandles(accessToken, ticker, Object.assign({ endDate: entryTimestampMs }, params));
+      if (!c || !c.length) higherWhy[name] = 'Schwab answered with no candles';
+      return c || [];
+    } catch (err) {
+      const st = err && err.response && err.response.status;
+      higherWhy[name] = `Schwab refused${st ? ' (' + st + ')' : ''}: ${String((err && err.message) || err).slice(0, 120)}`;
+      return [];
+    }
+  };
+  daily = await schwabSeries('daily', { periodType: 'year', period: 2, frequencyType: 'daily', frequency: 1 });
+  weekly = await schwabSeries('weekly', { periodType: 'year', period: 5, frequencyType: 'weekly', frequency: 1 });
+  monthly = await schwabSeries('monthly', { periodType: 'year', period: 20, frequencyType: 'monthly', frequency: 1 });
+  let higherFrom = daily.length && weekly.length && monthly.length ? 'schwab' : null;
+  // When Schwab gives none of one, the provider's own DAILY bars (Alpaca,
+  // the free plan the app already uses) answer it: a week's or a month's
+  // OPEN is the open of its first trading day, and only the open is used.
+  if (!higherFrom) {
+    const fromAlpaca = await alpacaHigherSeries(ticker, entryTimestampMs);
+    if (fromAlpaca.daily) {
+      if (!daily.length) daily = fromAlpaca.daily;
+      if (!weekly.length) weekly = fromAlpaca.weekly;
+      if (!monthly.length) monthly = fromAlpaca.monthly;
+      higherFrom = 'alpaca daily bars where Schwab gave none';
+    } else {
+      higherWhy.alpaca = fromAlpaca.why;
+      higherFrom = 'none';
+    }
   }
 
   // The one price every timeframe is judged against — the last price he
@@ -413,7 +435,38 @@ async function getFtfcForTrade(accessToken, ticker, entryTimestampMs, exactPrice
   result['3M'] = directionFrom(monthGroupOpen(monthly, entryTimestampMs, 3), price);
   result['6M'] = directionFrom(monthGroupOpen(monthly, entryTimestampMs, 6), price);
 
-  return { timeframes: result, priceAtEntry: price, ...computeFtfcConfirmation(result) };
+  return { timeframes: result, priceAtEntry: price, higherFrom, higherWhy, ...computeFtfcConfirmation(result) };
+}
+
+// Day, week and month series built from the provider's own daily bars,
+// grouped by the New York calendar: each week's and month's candle carries
+// the open of its first trading day. Covers from the start of the previous
+// year, enough for the half-year (6M) bar. Answers with a reason, never a
+// bare nothing.
+const NY_PARTS = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' });
+async function alpacaHigherSeries(ticker, entryMs) {
+  try {
+    if (!(await alpaca.isReady())) return { why: 'Alpaca is not connected' };
+    const startMs = Date.UTC(new Date(entryMs).getUTCFullYear() - 1, 0, 1);
+    const bars = await alpaca.fetchBars(ticker, { daily: true, startMs, endMs: entryMs });
+    if (!bars || !bars.length) return { why: 'Alpaca answered with no daily bars' };
+    const daily = bars.filter(b => b.datetime <= entryMs).sort((a, b) => a.datetime - b.datetime);
+    const group = keyOf => {
+      const out = [], seen = new Map();
+      for (const b of daily) {
+        const k = keyOf(b.datetime);
+        if (!seen.has(k)) { const c = { datetime: b.datetime, open: b.open }; seen.set(k, c); out.push(c); }
+      }
+      return out;
+    };
+    const parts = ms => Object.fromEntries(NY_PARTS.formatToParts(new Date(ms)).map(p => [p.type, p.value]));
+    const DOW = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
+    const weekKey = ms => { const p = parts(ms); const d = Date.UTC(+p.year, +p.month - 1, +p.day) - DOW[p.weekday] * 86400000; return d; };
+    const monthKey = ms => { const p = parts(ms); return p.year + '-' + p.month; };
+    return { daily, weekly: group(weekKey), monthly: group(monthKey) };
+  } catch (err) {
+    return { why: 'Alpaca refused: ' + String((err && err.message) || err).slice(0, 120) };
+  }
 }
 
-module.exports = { getFtfcForTrade, getUnderlyingPriceAt, fetchCandles, TIMEFRAMES };
+module.exports = { getFtfcForTrade, getUnderlyingPriceAt, fetchCandles, TIMEFRAMES, alpacaHigherSeries };
```

## Diff B (app test)
```diff
diff --git a/tests/schwab-check.js b/tests/schwab-check.js
index 68da5a6..e2c7e08 100644
--- a/tests/schwab-check.js
+++ b/tests/schwab-check.js
@@ -13,6 +13,10 @@
 const { launch, serve } = require('./browser.js');
 
 const COVERED = '2026-11-30T15:00:00.000Z';
+// The page's clock is held at this moment, so the checks never depend on the
+// day they happen to run (written on 30 Nov, they failed on 2 Dec when the
+// app correctly began saying the Schwab copy was two days old).
+const FIXED = Date.parse('2026-11-30T16:00:00.000Z');
 let nextId = 300000000000;
 // One Schwab TRADE record as the service hands it over (Schwab's own values).
 function fill({ id, at, buy, qty = 1, price, occ = 'IWM   261118C00275000', fee = 0.66, type = 'TRADE', open }) {
@@ -66,6 +70,7 @@ function trade(o, f1, f2, extra = {}) {
       if (u.pathname.startsWith('/api/trades/pending')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"pending":[]}' });
       return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
     });
+    await p.clock.setFixedTime(FIXED);
     await p.goto(site.base + '/manifest.json');
     await p.evaluate(({ trades, seedCheck }) => {
       localStorage.clear();
@@ -228,7 +233,7 @@ function trade(o, f1, f2, extra = {}) {
   }
   {
     // An answer older than six hours is replaced when the app opens.
-    const { p, ctx, asked } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1]) }), seedCheck: { at: Date.now() - 7 * 3600000, ok: false, why: 'old' } });
+    const { p, ctx, asked } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1]) }), seedCheck: { at: FIXED - 7 * 3600000, ok: false, why: 'old' } });
     await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('strat_schwab_check')).ok; } catch (e) { return false; } }, null, { timeout: 20000 });
     check('R9 an answer more than six hours old is checked again', asked.length === 1);
     await ctx.close();
@@ -238,7 +243,7 @@ function trade(o, f1, f2, extra = {}) {
     // ten minutes; a good answer is still kept for six hours.
     let up = false;
     const answer = () => up ? { status: 200, body: ledger([b1, s1]) } : 'abort';
-    const { p, ctx, asked } = await open({ trades: J, answer, seedCheck: { at: Date.now() - 9 * 60000, ok: false, why: 'could not reach the service (Load failed)' } });
+    const { p, ctx, asked } = await open({ trades: J, answer, seedCheck: { at: FIXED - 9 * 60000, ok: false, why: 'could not reach the service (Load failed)' } });
     await p.waitForTimeout(9500);
     check('R14 a "not checked" answer 9 minutes old is not asked again yet', asked.length === 0, asked.length);
     await p.evaluate(() => { const r = JSON.parse(localStorage.getItem('strat_schwab_check')); r.at = Date.now() - 11 * 60000; localStorage.setItem('strat_schwab_check', JSON.stringify(r)); });
```
