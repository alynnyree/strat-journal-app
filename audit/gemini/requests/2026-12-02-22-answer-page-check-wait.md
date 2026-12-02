# Review: a check that read the page too early (test only)

tests/answer-page.js tapped Save, waited a fixed 300 ms, and then read the
status line. In GitHub run 46887532960 it read "Saving…" three times. That
happened on code that passed in the other run on the same commit. The
failure detail, read a moment later, already showed the right "Saved: ...".
Reproduced locally: adding a 700 ms delay to the stand-in service's reply
makes the old check fail with "Saving…"; the new check passes (28/28).

Change: after Save or Replace, wait until the status no longer starts with
"Saving" (up to 10 s). If it is still saving then, the next check fails and
shows "Saving…". No app code changes, and no expected answer changes.

Question: can this hide a real fault (e.g. a page stuck on "Saving…", or a
"Not saved" that the old check caught)?

```diff
diff --git a/tests/answer-page.js b/tests/answer-page.js
index 7e37cae..c687d50 100644
--- a/tests/answer-page.js
+++ b/tests/answer-page.js
@@ -62,6 +62,12 @@ const { launch, serve } = require('./browser.js');
   const pick = async (p, label, where) => { await p.click(`${where || (PLAY_NAMES.includes(label) ? '#plays' : '#timeframes')} .chip[data-v="${label}"]`); };
   const status = p => p.$eval('#status', e => e.textContent);
   const answerCalls = svc => svc.requests.filter(r => r.path === '/purchases/answer');
+  // Wait for the save to FINISH, not for a fixed time: on a busy machine
+  // 300ms once read "Saving…" while the page was still waiting for its reply
+  // (GitHub run 46887532960; the same check passed on the same code in the
+  // other run). Still saving after 10 seconds: the check that follows fails,
+  // showing "Saving…".
+  const saved = async p => { await p.waitForFunction(() => !/^Saving/.test(document.getElementById('status').textContent), null, { timeout: 10000 }).catch(() => {}); };
 
   // ===== B6 phone and laptop: the ordinary save ==========================
   for (const [name, w, h] of [['phone', 390, 844], ['laptop', 1366, 800]]) {
@@ -74,7 +80,7 @@ const { launch, serve } = require('./browser.js');
     const offered = await p.$$eval('#formations .chip', els => els.map(e => e.dataset.v));
     check(`B6 ${name}: only LARGER timeframes are offered for the formation`, offered[0] === '15m' && !offered.includes('5m') && !offered.includes('1m'), offered);
     await pick(p, '1H', '#formations');
-    await p.click('#save'); await p.waitForTimeout(300);
+    await p.click('#save'); await saved(p);
     check(`B6 ${name}: Saved, naming what was saved`, /^Saved: Broadening Formation Scalp on the 5m \(formation 1H\)/.test(await status(p)), await status(p));
     check(`B6 ${name}: one answer stored`, svc.history['133716429407'].length === 1);
     check(`B6 ${name}: no page errors`, errors.length === 0, errors);
@@ -87,7 +93,7 @@ const { launch, serve } = require('./browser.js');
     const { p, ctx } = await open(svc);
     await p.click('.row'); await pick(p, 'FTFC Direction Play'); await pick(p, '15m');
     svc.dropNextReply = true;
-    await p.click('#save'); await p.waitForTimeout(300);
+    await p.click('#save'); await saved(p);
     check('B8 the reply is lost: the page says Not saved (never Saved)', /^Not saved/.test(await status(p)), await status(p));
     check('B8 though the service did store it', svc.history['133716429407'].length === 1);
     const firstId = answerCalls(svc)[0].body.answerId;
@@ -99,7 +105,7 @@ const { launch, serve } = require('./browser.js');
     const restored = await p.$$eval('.chip.sel', els => els.map(e => e.dataset.v));
     check('B23 after a reload his choices are still there', restored.includes('FTFC Direction Play') && restored.includes('15m'), restored);
     svc.current['133716429407'] = keep.answerId;                                    // the service still has it
-    await p.click('#save'); await p.waitForTimeout(300);
+    await p.click('#save'); await saved(p);
     const second = answerCalls(svc)[1].body;
     check('B23 the retry carries the SAME answer id and the same contents', second.answerId === firstId && second.play === 'FTFC Direction Play' && second.timeframe === '15m', { firstId, second });
     check('B23 and is confirmed: Saved', /^Saved/.test(await status(p)), await status(p));
@@ -113,7 +119,7 @@ const { launch, serve } = require('./browser.js');
     const { p, ctx } = await open(svc);
     await p.click('.row'); await pick(p, '2s Turning Into 3s'); await pick(p, '3m');
     svc.failNext = 1;
-    await p.click('#save'); await p.waitForTimeout(300);
+    await p.click('#save'); await saved(p);
     check('B9 service error: "Not saved", never "Saved"', /^Not saved/.test(await status(p)) && !/Saved:/.test(await status(p)), await status(p));
     const kept = await p.$$eval('.chip.sel', els => els.map(e => e.dataset.v));
     check('B9 his choices are kept', kept.includes('2s Turning Into 3s') && kept.includes('3m'), kept);
@@ -130,11 +136,11 @@ const { launch, serve } = require('./browser.js');
     const { p, ctx } = await open(svc);
     svc.current['133716429407'] = realCurrent;
     await p.click('.row'); await pick(p, 'None of these'); await pick(p, '30m');
-    await p.click('#save'); await p.waitForTimeout(300);
+    await p.click('#save'); await saved(p);
     check('B10 refused, and shown the other device\'s answer', /Already answered on your other device: FTFC Direction Play on the 5m/.test(await status(p)), await status(p));
     check('B10 nothing changed on the service', svc.history['133716429407'].length === 1);
     check('B10 a Replace button is offered (nothing replaced without a tap)', await p.$eval('#replace', e => !e.hidden));
-    await p.click('#replace'); await p.waitForTimeout(300);
+    await p.click('#replace'); await saved(p);
     const last = answerCalls(svc).slice(-1)[0].body;
     check('B10 Replace names the answer it replaces', last.replaces === 'laptopL0001', last);
     check('B10 replaced: Saved, and history keeps both', /^Saved: None of these on the 30m/.test(await status(p)) && svc.history['133716429407'].length === 2, await status(p));
```
