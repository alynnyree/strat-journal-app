# Review: the third part of the approved Checks line, "every change logged"

The owner approved (30 Nov 2026) one line on the Checks page, for example
"Matches Schwab · no duplicates · every change logged". The first two parts
are live. This adds the third, said only when true:
- " · every change logged" when the phone's change outbox
  (strat_change_outbox, entries waiting for the service's append-only
  journal log) is empty;
- " · N change(s) not logged yet" while entries wait (service unreachable,
  older service, refusal: each is kept on the phone and re-sent);
- " · some changes could not be logged — see Details" if a change was ever
  lost because the phone had no room to keep it (queueChangeLog records
  that with noteProblem; the record persists).
Shown on the matching line only. After a send lands, the line is redrawn so
"not logged yet" does not linger.

Checks (tests/schwab-check.js): R4 and R13 now expect the third part;
R14: 2 entries waiting -> "2 changes not logged yet", never "every change
logged"; R15: a lost change -> "some changes could not be logged".

Question: can it ever say "every change logged" when a change was not
logged (e.g. a change made while the outbox could not be written)?

```diff
diff --git a/index.html b/index.html
index 0eb0759..e151958 100644
--- a/index.html
+++ b/index.html
@@ -1554,6 +1554,7 @@ async function flushChangeLog(){
     const left = readChangeOutbox().filter(e => !done.has(e.id));
     try{ localStorage.setItem(CHANGE_OUTBOX, JSON.stringify(left)); }catch(e){}
     lastChangeLogSent = { at: Date.now(), sent: done.size, left: left.length };
+    if(done.size){ try{ drawSchwabCheckLine(); }catch(e){} }
     // Anything queued while this was sending goes next -- AFTER this send
     // has let go (calling it from in here found "already sending" and
     // stopped, so later changes waited up to a minute).
@@ -8665,7 +8666,7 @@ function schwabCheckLineFrom(r){
     ? ` · Schwab copy last brought up to date ${x.coveredDate}` : '';
   if(!x.problems){
     return `Matches Schwab through ${x.coveredDate} · no duplicates`
-      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + stale;
+      + (x.stillOpen.length ? ` · ${x.stillOpen.length} still open` : '') + changeLogPart() + stale;
   }
   const sum = (l, k) => l.reduce((s, i) => s + (i[k] || 0), 0);
   const parts = [];
@@ -8680,6 +8681,16 @@ function schwabCheckLineFrom(r){
   if(x.money.differs.length) parts.push(`money differs on ${x.money.differs.length} contract${x.money.differs.length === 1 ? '' : 's'}`);
   return `Does not match Schwab (through ${x.coveredDate}): ` + parts.join(' · ') + ' — see Details' + stale;
 }
+// The third part of the approved line ("Matches Schwab · no duplicates ·
+// every change logged", owner, 30 Nov 2026). Said only when it is true: the
+// phone holds no change still waiting for the service, and no change was
+// ever lost for want of room (that is recorded and never forgotten).
+function changeLogPart(){
+  const p = readProblem('changeLog');
+  if(p && /could not be kept for the log/.test(p.text || '')) return ' · some changes could not be logged — see Details';
+  const n = readChangeOutbox().length;
+  return n ? ` · ${n} change${n === 1 ? '' : 's'} not logged yet` : ' · every change logged';
+}
 function readSchwabCheck(){
   try{ return JSON.parse(localStorage.getItem(SCHWAB_CHECK_KEY) || 'null'); }catch(e){ return null; }
 }
diff --git a/tests/schwab-check.js b/tests/schwab-check.js
index 7c9b23b..42e3c24 100644
--- a/tests/schwab-check.js
+++ b/tests/schwab-check.js
@@ -231,7 +231,7 @@ function trade(o, f1, f2, extra = {}) {
     await p.evaluate(() => showView('checklist'));
     await p.waitForTimeout(800);
     const line = await p.$eval('#schwabCheckLine', e => ({ t: e.textContent, c: e.style.color }));
-    check('R4 one line on the Checks page: "Matches Schwab through 2026-11-30 · no duplicates", in green', line.t === 'Matches Schwab through 2026-11-30 · no duplicates' && /bull/.test(line.c), line);
+    check('R4 one line on the Checks page: "Matches Schwab through 2026-11-30 · no duplicates · every change logged", in green', line.t === 'Matches Schwab through 2026-11-30 · no duplicates · every change logged' && /bull/.test(line.c), line);
     check('R5 in plain words', !BANNED.test(line.t));
     check('R6 not asked again within six hours (the Checks page used the stored answer)', asked.length === 1, asked.length);
     const det = await p.evaluate(() => techText());
@@ -302,7 +302,12 @@ function trade(o, f1, f2, extra = {}) {
     const { p, ctx } = await open({ trades: J, answer: () => ({ status: 200, body: ledger([b1, s1], { coveredThrough: '2026-11-20T15:00:00.000Z' }) }) });
     const r = await p.evaluate(() => runSchwabCheck());
     const t = await p.evaluate(x => schwabCheckLineFrom(x), r);
-    check('R13 a Schwab copy days old: the line says how far it reaches', /^Matches Schwab through 2026-11-20 · no duplicates · Schwab copy last brought up to date 2026-11-20$/.test(t), t);
+    check('R13 a Schwab copy days old: the line says how far it reaches', /^Matches Schwab through 2026-11-20 · no duplicates · every change logged · Schwab copy last brought up to date 2026-11-20$/.test(t), t);
+    // The change-log part is said only when true.
+    const waiting = await p.evaluate(x => { localStorage.setItem('strat_change_outbox', JSON.stringify([{ id: 'a' }, { id: 'b' }])); return schwabCheckLineFrom(x); }, r);
+    check('R14 two changes still on the phone: "2 changes not logged yet", never "every change logged"', /· no duplicates · 2 changes not logged yet ·/.test(waiting) && !/every change logged/.test(waiting), waiting);
+    const lost = await p.evaluate(x => { localStorage.setItem('strat_change_outbox', '[]'); noteProblem('changeLog', '1 change(s) could not be kept for the log: there is no room on this phone'); return schwabCheckLineFrom(x); }, r);
+    check('R15 a change once lost for want of room is never followed by "every change logged"', /some changes could not be logged — see Details/.test(lost) && !/every change logged/.test(lost), lost);
     await ctx.close();
   }
 
```
