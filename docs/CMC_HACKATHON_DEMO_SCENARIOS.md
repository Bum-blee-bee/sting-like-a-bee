# Demo scenario evidence register

The Trade Review includes five judge shortcuts and three optional SOL comparison
shortcuts. Checked against public provider candle APIs on **23 September 2026**.
These are **hypothetical completed-trade declarations anchored to real market
candles**, not real user fills, order records or verified executions. A price
below is the _open_ of the source candle beginning at the stated UTC time; it
does not prove that an order could or did fill at that price. Amounts, leverage,
stop and target are illustrative. Fees, funding and slippage are not inferred.

| Shortcut | Reference market           | Candle | Entry UTC / open         | Final exit UTC / open    | Illustrative result            |
| -------- | -------------------------- | ------ | ------------------------ | ------------------------ | ------------------------------ |
| 01       | Bitstamp BTC/USD spot      | 1m     | 18 Sep 13:10 / 77,968.49 | 18 Sep 14:40 / 80,595.10 | long, positive                 |
| 02       | Bitstamp XRP/USD spot      | 5m     | 19 Sep 16:55 / 1.43370   | 19 Sep 21:45 / 1.40731   | averaged long, negative        |
| 03       | Hyperliquid SOL perpetual  | 15m    | 20 Sep 01:45 / 110.2     | 20 Sep 14:00 / 108.24    | short, positive                |
| 04       | Hyperliquid DOGE perpetual | 15m    | 19 Sep 13:00 / 0.089066  | 20 Sep 01:30 / 0.087016  | long, negative                 |
| 05       | Hyperliquid XRP perpetual  | 15m    | 20 Sep 23:45 / 1.4157    | 21 Sep 12:00 / 1.4871    | partial-exit long, positive    |
| A        | Hyperliquid SOL perpetual  | 15m    | 18 Sep 02:00 / 102.45    | 18 Sep 14:30 / 109.38    | chart-structure long, positive |
| B        | Hyperliquid SOL perpetual  | 15m    | 18 Sep 19:30 / 113.94    | 19 Sep 08:00 / 111.64    | chart-structure long, negative |
| C        | Hyperliquid SOL perpetual  | 15m    | 20 Sep 14:30 / 108.2     | 21 Sep 03:00 / 111.25    | chart-structure long, positive |

Additional price anchors: shortcut 02's second Bitstamp XRP/USD cash entry is
19 Sep 19:00 UTC / 1.42970. Shortcut 05's first Hyperliquid XRP partial exit
is 21 Sep 09:15 UTC / 1.4748 (65% of the illustrative position); its final
exit closes the remaining 35%. All display times in the form use
`Europe/Rome` (UTC+02:00 on these dates).

## Reproduction and retention

- Bitstamp: public [`GET /api/v2/ohlc/{market_symbol}/`](https://www.bitstamp.net/api/)
  with the named `btcusd` or `xrpusd` symbol, `step=60` or `step=300`, `start`
  and `end` bracketing the UTC anchor, and `exclude_current_candle=true`.
- Hyperliquid: public [`POST /info` candleSnapshot](https://hyperliquid.gitbook.io/Hyperliquid-docs/for-developers/api/info-endpoint)
  with `{"type":"candleSnapshot","req":{"coin":"SOL","interval":"15m","startTime":...,"endTime":...}}`
  (substitute `DOGE` or `XRP`). All three coins were present in the public
  perpetual market metadata at verification.
- The application requests 60 pre-entry and 15 post-exit bars. Each of these
  eight full windows returned candles covering both anchors when checked.
  Hyperliquid documents a **most recent 5,000 candles** limit, so the
  perpetual shortcuts use a 15-minute interval selected by their >12-hour
  duration; 1-minute Hyperliquid windows from 18–19 September were already
  unavailable when checked. The 15-minute window should span the October
  judging period at the documented retention rate, but provider availability
  must be rechecked before and during judging. The review remains dependent
  on provider availability; historical CMC enrichment degrades separately.

## What the Journal comparison demonstrates

Only A, B and C share the **same asset, perpetual market type, declared setup
and direction**. Save each individually after reviewing and confirming the
editable form; saving is never automatic. The private browser-only Journal
then has a three-record comparable group and shows a descriptive median of
recorded returns. These deliberately chosen scenarios do **not** demonstrate
statistical significance, a repeatable edge, decision quality, or a prediction.
The five main shortcuts remain separate examples of how individual reviews
handle different markets, directions, outcomes, an additional entry and a
partial exit.
