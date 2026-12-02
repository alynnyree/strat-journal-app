# Review: the Checks page progress list, made accurate (wording only)

The owner's Checks page lists what the app does and how far along each part
is. Four rows had fallen behind what is built. No new row, button or
number; only the words on existing rows change.
- "Which setup and which play it was": the play is now his own answer
  from the purchase pop-up (Step 1, live). joinPurchaseAnswers ->
  s1Apply writes it as t.play with userSet.play. Otherwise it is read from
  the candles, as before.
- "Chart pictures": still one tap per trade today. The chart camera (a
  Raspberry Pi he plans to buy) will take them once set up.
- "Video": "not built / Needs its own iPhone app" was out of date. The
  chart camera records it; its software is written (service branch
  claude/chart-camera-refresh, a 28-check full rehearsal; app branch
  claude/chart-camera-app-refresh, 21 checks), unpublished until the Pi
  exists. Now: "waits for the Pi".
- Times and stock price: the 2 trades whose sale Schwab dates at
  midnight carry no sale time, so these rows read e.g. "115 of 117" for
  ever. The row now adds "Schwab gives no sale time for 2 of them, so those
  stay short — that is not a fault", counted from the trades the reviewed
  add marked (addedBy 'missing-trades-step3', no exitTime). Check A10.

Question: is any sentence untrue, or could the new note appear when it
should not (e.g. count a trade that does have a sale time)?

```diff
diff --git a/index.html b/index.html
index 0eb0759..f330a22 100644
--- a/index.html
+++ b/index.html
@@ -8198,6 +8198,11 @@ async function renderChecklist(){
   const measured = all.filter(t=>t.ftfcRun != null).length;
   const aligned  = all.filter(t=>t.ftfcConfirmed).length;
   const feed     = all.filter(t=>t.fees != null).length;
+  // The trades Schwab dates the sale at midnight carry no sale time, so their
+  // exit time and the stock price at exit can never be filled in. Said on the
+  // row, so a "115 of 117" that never moves is not read as a fault.
+  const noSaleTime = all.filter(t=>t.addedBy === MIDNIGHT_ADDED_BY && !t.exitTime).length;
+  const noSaleNote = noSaleTime ? ` Schwab gives no sale time for ${noSaleTime} of them, so ${noSaleTime === 1 ? 'that one stays' : 'those stay'} short — that is not a fault.` : '';
 
   box.innerHTML = `<div id="schwabCheckLine" style="margin:0 0 12px; font-size:13px; line-height:1.45;"></div>` + [
     checkRow(priced === n ? 'done' : 'part',
@@ -8206,11 +8211,11 @@ async function renderChecklist(){
 
     checkRow(und === n ? (undExact === n ? 'done' : 'part') : 'part',
       'Where the stock was when you got in and out', `${und} of ${n} · ${undExact} exact`,
-      'Schwab does not record this, so it is looked up. "Exact" means the real price at that second. Otherwise it is close, not exact.'),
+      'Schwab does not record this, so it is looked up. "Exact" means the real price at that second. Otherwise it is close, not exact.' + noSaleNote),
 
     checkRow(timed === n ? 'done' : 'part',
       'Your entry and exit times', `${timed} of ${n}`,
-      'New York time. Matched against the order history you sent.'),
+      'New York time. Matched against the order history you sent.' + noSaleNote),
 
     checkRow(dated === n ? 'done' : 'part',
       'Your trade dates', `${dated} of ${n}`,
@@ -8218,15 +8223,15 @@ async function renderChecklist(){
 
     checkRow(shots > 0 ? 'part' : 'todo',
       'Chart pictures taken for you', `${shots} of ${n}`,
-      'Not finished. Still needs one tap per trade, and has never been used on a live trade.'),
+      'Not finished. Today it needs one tap per trade. The chart camera (the Raspberry Pi beside your screen) will take them for you once it is set up.'),
 
     checkRow('todo',
-      'Video of your trade, recorded for you', 'not built',
-      'Not started. Needs its own iPhone app, which has not been written yet.'),
+      'Video of your trade, recorded for you', 'waits for the Pi',
+      'Not finished. The chart camera will record it. Its software is written and waits for the Raspberry Pi.'),
 
     checkRow(combos === n && plays === n ? 'done' : 'part',
       'Which setup and which play it was', `${combos}/${n} setup · ${plays}/${n} play`,
-      'Read from the real candles around your entry. Happens on its own. It leaves a trade blank rather than guess, so some will always need you.'),
+      'The play is your own answer from the pop-up when you buy. Otherwise both are read from the real candles around your entry, and left blank rather than guessed.'),
 
     checkRow(measured === n ? (aligned > 0 ? 'done' : 'part') : 'part',
       'Whether the timeframes agreed', `${measured} of ${n} measured · ${aligned} agreed`,
diff --git a/tests/missing-trades-auto.js b/tests/missing-trades-auto.js
index d7e37e9..45f834f 100644
--- a/tests/missing-trades-auto.js
+++ b/tests/missing-trades-auto.js
@@ -95,6 +95,10 @@ const J = [{ id: 1, ticker: 'SPY', dir: 'Long', occ: 'SPY   260604C00755000', en
   const bad = await p.evaluate(async () => { const r = await autoAddAuthorizedMidnightTrades(); return { r, note: JSON.stringify(readProblem('missingTrades')) }; });
   check('A9 a failure is recorded with its reason, never silent, and adds nothing', bad.r.ok === false && /not added automatically: could not read which of the two were already done/.test(bad.note)
     && (await p.evaluate(() => loadTrades().length)) === 3, bad);
+  // The Checks page says why their sale time stays blank (2 Dec 2026).
+  await p.evaluate(() => renderChecklist());
+  const rows = await p.$eval('#checklistBody', e => e.textContent);
+  check('A10 the Checks page says Schwab gives no sale time for those 2, not a fault', /Schwab gives no sale time for 2 of them, so those stay short — that is not a fault\./.test(rows), rows.slice(0, 400));
   check('no page errors', errors.length === 0, errors);
   site.stop(); await b.close();
   console.log(`\n${pass} passed, ${fail} failed`);
```
