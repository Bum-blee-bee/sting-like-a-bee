# Keldavo Post-Trade Performance Analytics v0.1

## Purpose

This module measures a completed, user-declared trade against bounded historical
facts. It is a retrospective learning aid: it shows what occurred in the
declared window and makes each calculation inspectable. It does not score a
trader, rank a setup, forecast price, recommend an action, assess account risk,
or place an order.

## Inputs and source boundary

The module receives only:

- declared direction, entry time and price, exit time and price;
- optional declared stop loss, take profit and leverage;
- up to 60 closed pre-entry candles plus a bounded set of closed candles
  covering and following the trade from one selected market-data source; and
- when the server is configured with an authenticated CoinMarketCap credential,
  a narrow CMC100 historical packet for the declared interval.

The selected candle source is a market reference, not a claim that it was the
execution venue. It cannot prove fill price, partial fills, intrabar order,
slippage, liquidation, fees or account outcome. Declared leverage is displayed
as configuration only. When it is declared, Keldavo also displays the recorded
directional price percentage multiplied by that leverage as **price exposure at
declared leverage**. This is never monetary PnL and does not use position size,
capital at risk, fees, funding, slippage or liquidation risk.

## Measured fields

### Price move at declared leverage

When leverage is declared, the reference is:

`directional price percentage × declared leverage`

It is a compact way to see how the recorded price move scales at the leverage
the trader reported. It is not a cash return or a personal risk result: no
position size, capital, fees, funding, slippage, liquidation or execution data
is collected.

### Realized R

When a stop loss was declared, the measure is:

`directional (exit price − entry price) / absolute(entry price − stop loss)`

where the directional multiplier is `+1` for long and `−1` for short. It is a
price-distance ratio, not cash PnL or an account-level risk result. It remains
unavailable when the user did not declare a stop loss.

### Entry versus EMA20

EMA20 uses closed source candles strictly before the declared entry. At least
20 are required. The first value is the simple mean of the first 20 retained
closes; every subsequent retained close applies the standard multiplier
`2 / (20 + 1)`. The reported value is:

`(declared entry price − EMA20) / EMA20 × 100`

It states a past distance from a documented moving average. It does not call an
entry good or bad, establish support or resistance, or imply a future move.

### Realized move versus ATR14

ATR14 needs 15 closed pre-entry bars. For each of the latest 14 transitions,
true range is `max(high − low, |high − previous close|, |low − previous close|)`;
ATR14 is their simple mean. The displayed value is:

`directional (exit price − entry price) / ATR14`

This normalizes a completed price movement by the source's pre-entry range. It
does not model volatility after entry, fill quality, or a stop execution.

### Post-exit reference

In the bounded returned candles that open at or after the declared exit, the
module records the most favourable high for a long or low for a short. It shows
the opening time of that candle, minutes after exit, and—when ATR14 exists—the
extension from declared exit in ATR units.

This is an explicitly bounded reference, **not** an assertion that an exit was
late or early, that the extreme was executable, or that it was a local peak.

### CMC100 comparison

For a completed review, the server requests the authenticated
`/v3/index/cmc100-historical` endpoint once for the review's narrow CMC100
window. The review interval maps to CMC100 5-minute points for 1m/5m reviews
and 15-minute points for 15m reviews. Keldavo anchors the entry at the latest
CMC100 point at or before the declared entry and the exit at the earliest point
at or after the declared exit.

It displays:

- CMC100 percent change between these two source anchors;
- raw market change of the selected instrument between the declared entry and
  exit; and
- the difference between those two raw changes.

These are descriptive market comparisons only. A missing CMC100 packet is
shown as missing: the application never replaces it with current, simulated or
reconstructed historical context.

The endpoint and interval are documented by CoinMarketCap in its
[CMC Index API reference](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-index).

## Cost, caching and credentials

Each distinct completed review can make one historical CMC100 request. Results
are retained only in process memory for 12 hours; an identical review during
that window reuses the packet. The endpoint cost is one CMC API call per
request according to the official API reference. The server sends the credential
only as its request header and never includes it in HTML, a report, an audit
record, test fixture or repository file.

CMC100 benchmarking is enabled only with the authenticated evidence profile.
Local preview mode deliberately does not substitute a keyless result into a
demo intended to show authenticated evidence.

## Limits and non-goals

- No price point is evidence of a trade recommendation.
- No output gives a buy, sell, hold, exit, target or stop instruction.
- No output creates an overall grade or a quality score.
- No output measures capital, size, fees, funding, taxes, PnL, liquidity or
  personal suitability.
- CMC100 is an index reference, not the user’s exchange feed and not a proof of
  execution.
- A future venue adapter must be independently documented and tested before it
  becomes a selectable market-data source.
