# Review: the goal-list status (TASKS.md) and the Gemini record copied to main

Documentation only. No app or service behaviour changes.

1. TASKS.md: a new "Where each bullet stands -- 2 Dec 2026" section above
   the September one, which is kept and marked as history. Question: does
   any line claim more than the facts below support? The facts:
   - The daily Schwab check is live (#181-#183). It matched 67 contracts
     on his phone on 30 Nov.
   - The two midnight trades were authorized on 2 Dec. The automatic add is
     reviewed (2026-12-02-19 PASS) but not yet published at the time of
     writing.
   - Service #100 adds the timeframe fallback. His Details showed
     "awaiting re-measure 0".
   - Step 1 pop-up: service #101 and app #186 are live. He has not set it
     up on his phone.
   - The backtest check is service #103 (18 checks). He has not run it on
     real history.
   - The analyst uses after-fee money, the play, realized R:R and the
     alignment direction (service #102). Ask the AI is #102/#187.
   - The eight features are app #187. They have not been seen on his phone.
   - The change log is #102/#187. The ledger updates itself every 4 hours
     (#98).
   - Pictures and video wait for the Pi.
2. Branch claude/gemini-audit-trail copies to main:
   - the review pipeline (.github/gemini-review.js, gemini-reviewer.md,
     workflows/gemini-review.yml, which runs only on gemini-review/**
     branches);
   - every request and every answer from all gemini-review/* branches,
     word for word. An answer is named <request>--on-branch-<branch>.md,
     because some requests were asked again on later branches and every
     version is kept, NOT REVIEWED ones included.
   Question: does putting the workflow on main change what runs on main?

## TASKS.md diff
```diff
diff --git a/TASKS.md b/TASKS.md
index 0e56bbd..24ce56c 100644
--- a/TASKS.md
+++ b/TASKS.md
@@ -114,7 +114,60 @@ listed, untraded ones saying "no trades yet" with a dash, traded ones first.
 Both cards are checked in the same file (24 checks) so the two cannot drift
 apart.
 
-### Where each bullet stands (2026-09-09, corrected)
+### Where each bullet stands -- 2 Dec 2026 (the deadline build)
+
+Deadline (his words, 2 Dec 2026): complete by Saturday 5 Dec 2026, 12pm.
+"Complete" = this goal list, with #5 as the pop-up where he picks his play,
+plus the eight researched features ("All 8"). Replaces the 2026-09-09
+status below, which is kept as history. Correct it in place when something
+moves.
+
+1. **Time of entry & exit -- DONE, live.** From Schwab's own fill records.
+2. **Contract price at entry & exit -- DONE, and now checked every day.**
+   The daily Schwab check compares his real journal with the service's
+   permanent copy of his Schwab fills (live on his phone, 30 Nov: 67
+   contracts matched, no duplicates). Two trades Schwab dates at midnight
+   were missing; he authorized adding them (2 Dec) and the app adds them
+   once by itself.
+3. **Underlying price -- DONE, and it is a RECONSTRUCTION, not a fact.**
+   Alpaca's actual trade prints first; Schwab candles only as a fallback,
+   marked "approx.".
+4. **FTFC at entry -- DONE.** Day/week/month now fall back to Alpaca's
+   daily bars when Schwab has none (service #100), and the 35 trades stuck
+   "filling in" cleared (his Details, 2 Dec: awaiting re-measure 0).
+5. **Which of the 3 plays -- BUILT as the pop-up (Step 1), live; NOT YET
+   PROVEN ON HIS PHONE.** When a purchase arrives the service sends a
+   pop-up; he picks one of the three plays (multiple choice) and it is
+   saved on the trade as HIS answer. Needs his one-time setup: open the
+   answer page in Safari, Add to Home Screen, turn on pop-ups. The AI
+   reading stays as a fallback for trades he does not answer.
+6. **Pictures and/or video -- NOT COMPLETE by the deadline.** The laptop
+   add-on is built; the chart camera needs the Raspberry Pi he will buy
+   later (software on branch `claude/chart-camera`). Phone pictures stay
+   one tap per trade.
+7. **Notes -- DONE**, plus daily notes (feature 7 below).
+
+**Additional A -- backtesting: BUILT and checked on hand-made candles**
+(service #103, 18 checks: the nine setups, stop-first when one bar touches
+both, R scoring). Bar Replay plays 8 timeframes. Not yet run by him on real
+market history (a tap on the AI tab).
+
+**Additional B -- AI analyst: FIXED.** It now uses money AFTER fees and is
+sent the play, realized reward-to-risk and alignment direction (service
+#102). "Ask the AI" answers his own question about his journal.
+
+**The eight researched features -- BUILT, live (app #187):** calendar,
+money over time, key numbers, mistake tags, rules followed, how you felt,
+daily notes, ask the AI. Not yet seen on his real phone screen.
+
+**Also live:** every addition, change or removal to his journal is logged
+permanently on the service (append-only); the Schwab copy brings itself up
+to date every 4 hours.
+
+**Score: six of seven core bullets done; #5 built, waiting on his phone
+setup; #6 waits on the Pi. Both additional features built.**
+
+### Where each bullet stands (2026-09-09, corrected) -- HISTORY, superseded above
 
 Kept HERE rather than in a message, so the check-ins read from a record
 instead of from memory. Correct it in place when something moves.
```
