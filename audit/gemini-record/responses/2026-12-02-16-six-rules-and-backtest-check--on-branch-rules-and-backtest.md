<!-- request 2026-12-02-16-six-rules-and-backtest-check.md sha256 1e96e545c16271454beceb395383d3d1a0ef4a053295ad6737b55772d50856c4 · asked 2026-12-02T09:22:35.959Z -->
<!-- model gemini-3-flash-preview -->

VERDICT: PASS

BLOCKING FINDINGS: none

NON-BLOCKING NOTES:
1. PMG Strictness: The PMG (Pivot Machine Gun) detector requires strictly lower highs or higher lows. If the broker data contains two identical highs in a row (a double top), the 5-bar count will reset. This is a conservative "honest" calculation but may differ from a visual interpretation of a chart.
2. Outside Bar Direction: The `stratNumber` function assigns a direction to Outside Bars (3s) based on the candle body (close vs open). While the current setup detectors do not rely on the direction of a 3, this is a convention rather than a market rule.
3. Simulation "Max Bars": In the `simulate` function, `maxBars` acts as an "additional bars" count rather than a total bar limit (e.g., `maxBars: 1` allows the trigger bar plus one more). The tests in `S4` correctly account for this behavior.
4. Stop-First Priority: The `simulate` function correctly implements the "honest assumption" by checking the stop-loss condition before the target condition within the same bar. This prevents the backtester from over-reporting wins in volatile candles.
