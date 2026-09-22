# Keldavo Post-Trade Review v0.1

## Purpose

Post-Trade Review helps a trader turn a completed trade into a reviewable lesson.
It asks for the minimum factual record: market-data source, token symbol,
closed-bar interval, direction, intended setup, entry, exit, and optionally
the stop loss, take profit and declared leverage. A generated review name
avoids asking the user to invent an identifier.

Entry and exit prices remain trader-entered facts. A provider candle may offer
a useful price reference, but cannot establish the trader's actual fill,
partial fills, or slippage.

The token symbol is an open text field rather than a short asset menu. This
keeps the journal useful for less common tokens and scalping markets. It is
normalised locally and does not make any request while the trader is typing.
When a review is built, Keldavo makes one bounded candle request for the
selected provider-specific USD (or provider-equivalent USD-settled) market. If
that market is unavailable, the review fails rather than silently substituting
another source or price series.

## Paste helper

The optional paste helper recognises common labelled fields from one completed
trade copied from an exchange or DEX: token symbol, side, entry and exit price,
stop loss, take profit, and explicitly-zoned entry and exit timestamps. It runs
only in the browser and does not upload the pasted text, connect an account, or
make a provider or CoinMarketCap request. It never submits the form on the
trader's behalf.

The helper is deliberately conservative with time: it fills a time only when
the copied value contains `UTC`, `Z`, or an explicit numeric offset. A local
timestamp without a zone is left for the trader to enter and verify.

Pasted facts are still declarations. The selected source is a transparent market
reference, not a claim that it is the venue where a trade executed. v0.1 offers
Bitstamp spot, Hyperliquid perpetual and Binance USDⓈ-M perpetual, and labels
their candles as reference data rather than proof of a fill.

The product is a teacher for completed work, not an agent that does the work
for the trader. It does not propose a next trade, place an order, grade the
trader, or claim to know the correct choice in advance.

## Correcting a completed-trade declaration

Every rendered review offers **Modify trade**. It returns the trader to the
form with the recorded fields prefilled, including supported added entries,
actual exits, revised stops and revised targets. The trader corrects the
declaration, confirms it again, and selects **Apply changes** to build a new
read-only review from the corrected record.

The action does not silently overwrite a saved local-journal entry. A corrected
review is independently reviewable first. When it came from a saved entry, its
explicit **Update private journal** action replaces that one local reference;
otherwise it is saved as a new reference. This preserves the boundary between a
trader's changed declaration and the older record until the trader confirms the
update. A saved entry can be explicitly updated at most five times. Thereafter,
the trader must delete the local entry before recording a replacement.

## Evidence boundary

After the user submits a completed trade, Keldavo requests one bounded window
of closed public candles from the selected provider:

- Bitstamp spot, Hyperliquid perpetual and Binance USDⓈ-M perpetual are
  separate sources and never become a blended price series.
- The source window includes up to 60 closed pre-entry candles, a bounded
  post-exit window, and the bars between the declared timestamps.
- The review reports only what the bounded snapshot can support. Its historical
  coverage remains `UNKNOWN` rather than assuming a provider response is a
  complete market record.
- A candle range touching a stop loss or take profit is recorded as a touch. It
  does not prove intrabar fill order, fill quality, slippage, or whether the
  trader's actual order was executed at that level.

The plan summary labels such observations explicitly as **in source**. It also
states whether the trader's declared exit price was before or at/beyond a
declared target, keeping a market-reference observation separate from a claim
about an exchange execution.

The page renders a chart with entry, exit, stop loss and take profit alongside
the source candles. Raw machine data remains an implementation detail rather
than the primary user experience.

## Facts currently shown

The deterministic review can show:

- the declared directional move from entry price to exit price;
- the best and adverse price excursions within complete source bars wholly
  between entry and exit;
- whether each declared stop loss or take profit level was touched by a complete
  source candle range;
- a plain-language comparison between the declared stop distance and the
  adverse candle range, when both are available;
- whether the declared exit price sits before or at/beyond a declared target;
- the declared target distance compared with the declared stop distance, only
  when both levels were supplied;
- for a perpetual review with declared trade amount and leverage, the
  reconstructed gross P&L, declared margin and gross return on declared margin;
- for the **Chart structure** setup only, whether the three latest source bars
  fully closed before entry form strictly higher highs/lows, lower highs/lows,
  or a mixed sequence, plus its factual relation to the declared direction;
- for the **Candle structure** setup only, the direction and body-to-range share
  of the final source candle fully closed before entry, plus its factual
  relation to the declared direction;
- how many complete candles fall between the declared timestamps;
- the provider source identifier and snapshot SHA-256 digest.
- declared leverage as a trader-entered configuration that converts a declared
  perpetual margin or position value into its counterpart;
- documented performance measurements for the completed trade: realized R
  when a stop was declared, entry versus EMA20, realized price movement versus
  ATR14, and a bounded post-exit candle reference; and
- when authenticated CMC100 history is available, the historical CMC100 change
  and raw selected-market change relative to it over the declared interval.

These are labelled evidence-backed observations, not a score or an instruction.
They cannot prove a stop or target fill, intrabar sequence, slippage, or the
reason a trader exited. Any reconstructed P&L is a gross calculation from the
trader's declared fills and exit allocations, not a statement of exchange P&L.

## Spot and perpetual amount model

The form makes the market type explicit before a review is built:

| Selected candle source   | Amount recorded                                                | Leverage               | Review measurement                                                                                    |
| ------------------------ | -------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Bitstamp spot            | Cash position value in USD                                     | Not available          | Gross price movement and, when amounts are supplied, reconstructed gross P&L on the cash position.    |
| Hyperliquid perpetual    | Either margin before leverage or position value after leverage | Required, including 1× | Declared margin, calculated counterpart, reconstructed gross P&L and gross return on declared margin. |
| Binance USDⓈ-M perpetual | Either margin before leverage or position value after leverage | Required, including 1× | Declared margin, calculated counterpart, reconstructed gross P&L and gross return on declared margin. |

For a perpetual review, the trader enters only one amount basis. If **Margin** is
chosen, Keldavo calculates position value as margin × declared leverage. If
**Position value after leverage** is chosen, Keldavo calculates margin as
position value ÷ declared leverage. This avoids asking a trader to reconcile two
independent values. With multiple entries, Keldavo sums the declared values and
uses the weighted average entry; exit allocations are used to reconstruct the
gross outcome.

`Return on declared margin` is reconstructed gross P&L ÷ declared margin. It is
shown only for a perpetual review with usable declared amounts and leverage. It
does not include fees, funding, slippage, liquidation, account capital or
portfolio risk. Binance access in this module is limited to its public USDⓈ-M
candle endpoint: Keldavo never connects an account, reads orders, or needs an
exchange credential.

The chart shades the declared entry-to-exit window inside the bounded provider
snapshot, so the trader can distinguish the trade's own duration from the
surrounding closed-bar context.

The report leads with a compact **At a glance** row and a deterministic
**Trade debrief**. The debrief makes the recorded path, declared price
boundaries, bounded candle range and any historical broad-market reference
legible without turning them into a score, prediction or instruction. It ends
with a single user reflection question, because the trader—not a black box—is
the person who knows the decision context. Detailed observations, technical
measurements, source digest and data limits remain available in expandable
sections for a trader who wants to inspect the evidence.

An optional **Your reflection** note sits beneath the debrief. It is clearly
separate from the measured record and stays only in the browser. It can capture
the trader's own entry or exit rationale without altering facts, calculations,
the evidence snapshot or the review revision count. When the review is saved to
the private journal, the note travels with that local reference; clearing the
private journal also clears its local reflections. A saved note can be opened
from its own journal card without exposing it in the dashboard by default.

An **Evidence enrichment** panel can also propose bounded historical
CoinMarketCap packets for the declared trade window: asset price, rolling
volume and market cap; BTC/ETH dominance and global market totals; daily Fear
& Greed; CMC100; and a separately labelled post-exit reference. Every packet
starts unattached. The trader must select it, label it **Key context**,
**Supporting context**, **Noise**, or **Unexpected**, and may add a challenge
note. Only those human-labelled selections travel into the browser-local
journal record. Missing history never blocks the review or causes current data
to be substituted.

Every demo surface shares the same Keldavo navigation. The private journal is
therefore part of the post-trade flow rather than a disconnected destination:
saved entries can be reopened from the journal and the trader can return to the
demo guide or Evidence Canvas without losing the local reference. In the
journal, a green, red or neutral accent reflects the recorded directional price
movement only. It is not financial PnL, a trade grade or an instruction.

The selected setup is retained as the trader's declaration. Chart structure has
one deliberately narrow, deterministic v0.1 rule over three fully closed bars
before entry; see [the Chart Structure Review Rule](KELDAVO_CHART_STRUCTURE_REVIEW_RULE_V0_1.md).
Candle structure has a separate v0.1 rule over the final fully closed candle
before entry; see [the Candle Structure Review Rule](KELDAVO_CANDLE_STRUCTURE_REVIEW_RULE_V0_1.md).
Both describe only their documented source bars and never score the setup or
judge the trade. Swing trade, EMA bounce, and breakout-retest remain explicitly
`LIMITED` until each has its own transparent and tested review rule.

## Explicit non-goals

Post-Trade Review does **not** collect account capital, portfolio allocation or
account suitability. A trader may declare a trade-only cash position value or
perpetual margin/position value solely to reconstruct a gross completed-trade
outcome; it is not used for risk sizing or personalised suitability. The review
does not calculate fees, funding, slippage, liquidation or exchange-confirmed
P&L. It provides no financial advice and has no execution capability.

It does not reconstruct past context from a current snapshot. Historical
CoinMarketCap facts are requested only from matching historical endpoints and
retain their own observation timestamps. Intraday CMC series use bounded
sampling and never replace the provider candles used for the trade path. If an
hourly series cannot provide distinct entry and exit anchors, the interface
says so instead of reporting a false zero movement.

## Time handling

The form detects the browser's IANA time zone and lets the user change it. The
entered local entry and exit clocks are converted in the browser to UTC before
the provider candle request is made. The server validates that the exit follows
the entry and is not in the future. All rendered candle timestamps are UTC.

The initial bounded limits keep the chart reliable and within provider response
limits:

| Interval   | Maximum declared trade duration |
| ---------- | ------------------------------- |
| 1 minute   | 12 hours                        |
| 5 minutes  | 3 days                          |
| 15 minutes | 7 days                          |

## Private local journal

After a report is generated, the trader can optionally save a compact reference
to it in the browser's local storage. This is deliberately account-free:
Keldavo does not send an email, create a server record, connect a wallet, or
store an API credential. The local list can be cleared from the review page
and is unavailable from another browser or device.

The separate **Private journal** dashboard orders cards by the declared trade
close time, newest first. It provides descriptive totals for saved records:
number of trades, declared market volume where available, reconstructed gross
P&L where available, the share of positive recorded outcomes, and the number
of deliberately attached human-labelled evidence packets. These are
local summaries of declared historical records, not a performance prediction,
trading recommendation or account-level analysis. Cards can be filtered,
reopened, modified, or deleted from this browser.

Below those totals, **Journal patterns** makes the sample quality visible before
it reports a pattern. It counts documented price plans and forms a comparable
set only where at least three saved records share the same asset, market type
and declared setup. Its median result is then shown as a past-record summary:
cash-position return for spot and declared-margin return for perpetuals. The
dashboard explains this method in the interface and never treats it as a
prediction, causal conclusion or instruction.

Each newer local entry carries a green, red or neutral visual accent from its
recorded completed-trade return. For a perpetual review with declared amounts,
the card shows declared leverage, declared margin, calculated position value,
gross return on declared margin and reconstructed gross P&L. For a spot review,
it shows the cash-position return and never displays leverage. Green means the
recorded outcome is positive; red means it is negative. It is not a quality
score or a judgment of the trade. Newer cards also preserve a compact **Plan
evidence** line: whether the source candle range touched the declared stop and
target, plus whether the declared exit was before or at/beyond the declared
target. It does not prove a fill or explain the trade. Older browser-only
entries retain only the facts that were saved at the time and are labelled
accordingly.

## CoinMarketCap role

The wider Keldavo Evidence Canvas uses authenticated CoinMarketCap data as a
cross-asset market-context layer: BTC, ETH, SOL, CMC100 and breadth can be
reviewed as time-stamped facts. Its interface calls this simply **Market
context**, so a user sees the meaning rather than repeated provider branding.

The live context layer remains separate from provider candles and historical
strategy research. The post-trade module uses authenticated historical CMC
endpoints to offer evidence candidates, never automatic causes or conclusions.
The API credential remains server-side; the browser receives only normalized
facts, timestamps and digests. Repeated review requests reuse a bounded cache,
and failure of any enrichment endpoint leaves the provider-backed review
usable.

## Future, separately-gated work

1. Add transparent setup-specific review rules for swing trade, EMA bounce, and
   breakout-retest. Chart structure v0.1 and Candle structure v0.1 are complete
   but intentionally narrow and must not be silently widened.
2. Add a transparent venue adapter only after its historical candle behaviour,
   market mapping and bounds are documented and tested. CMC listings alone are
   not enough to make an exchange selectable.
3. Allow an optional contemporaneous market-context receipt when a trade is
   recorded close to the observation time.
4. Add a plain-language explanation layer only after deterministic facts and
   rule results are present. Any AI layer may explain those results, but may not
   invent evidence, create an instruction, or produce a trade recommendation.
5. Add optional user-controlled persistence and comparison of a user's own
   prior reviews, behind audit and consent boundaries.
