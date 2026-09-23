# Keldavo x CoinMarketCap API: submission copy

**Proposed track:** Data and Visualisation  
**Public demo:** https://demo.keldavo.com/demo/coinmarketcap-hackathon
**Repository:** https://github.com/nexoriatlas/keldavo-journal-cmc-hackathon
**Submission deadline:** 30 September 2026, 23:59 UTC

## Title

Keldavo Journal — human-labelled evidence for completed trades

## One-line description

Keldavo turns a completed trade and timestamped CoinMarketCap context into a
private, human-labelled review whose source, time, scope and limits remain
visible before judgment.

## Submission description

Crypto market data is easy to see and hard to review later. A number copied
from a dashboard can lose its source, timestamp, scope and the distinction
between a fact and an interpretation.

Keldavo Evidence Canvas makes that provenance visible. It collects a bounded
live market-context packet from six CoinMarketCap API endpoints, normalizes the
facts without merging their meanings, records source timestamps and cache
state, and gives the packet a SHA-256 identity. The result is a readable
evidence workspace for BTC, ETH, SOL, CMC100, market breadth, BTC dominance,
Fear & Greed and Altcoin Season — not a trading signal or recommendation.

The connected Post-trade Review lets a person declare a completed trade:
instrument, direction, entry, exit, optional stop loss, take profit and
leverage. Keldavo draws only the bounded historical window and reports factual
retrospective measurements in plain language. It neither connects an exchange
account nor places an order. The local Private Journal helps a visitor keep
those reviews in their own browser. Historical CMC packets are proposed beside
the review, but every packet starts unattached: the visitor decides what was
key context, supporting context, noise or unexpected and may record why.

## How CoinMarketCap API is used

One verified packet uses six read-only endpoints:

- cryptocurrency quotes for BTC, ETH and SOL;
- global metrics for market size and BTC dominance;
- Fear & Greed;
- CMC100 index data;
- Altcoin Season Index; and
- top-100 listings for stablecoin-excluded breadth.

The server groups those facts into one packet with source timestamps, a
30-minute cache, delivery status and digest. The browser sees the fact packet
and readable receipt, never the API credential or raw request headers. CMC
context remains separate from provider-specific historical trade evidence, so
a current market snapshot is never presented as a reconstruction of the past.

For a completed trade, four bounded historical reads add asset quote context,
global market regime, daily Fear & Greed and the CMC100 benchmark. They retain
their observation times, use a 12-hour cache, and degrade independently. A CMC
failure cannot block the provider-candle review or the private journal. Later
price observations are visibly labelled post-exit hindsight and are never
selected automatically.

## Suggested two-minute demo path

1. Open **Overview** and state the product boundary: evidence before
   interpretation, not advice.
2. Open **Evidence Canvas**. Point out the authenticated live-evidence label,
   24-hour visual comparison, then **Source & freshness**: source time, cache
   state and the collapsed reviewer details with the six endpoint references.
3. Open **Trade review**. Use one of the five market-backed testing scenarios
   across BTC, SOL, XRP and DOGE spot/perpetual markets and show the bounded
   chart, declared levels and retrospective explanation. Candle prices are
   real provider observations; trade declarations are illustrative, not
   verified fills. The optional second row contains three comparable SOL
   perpetual examples for a longer Journal walkthrough.
4. In **Evidence enrichment**, select one historical packet, label its role and
   add a short challenge note. Emphasise that every packet starts unattached.
5. Open **Private journal** to show the label and note stored only in that
   browser, with no account data, exchange connection or trade execution.
   For the optional comparison walkthrough, save SOL cases A, B and C
   individually. The three-record median is descriptive, not a trading edge
   or a decision-quality score. See the
   [scenario evidence register](CMC_HACKATHON_DEMO_SCENARIOS.md).

## What makes it different

- It uses market data as evidence with provenance, rather than as a screen of
  isolated price tiles.
- It is clear about limits: current context is not retroactively attached to a
  completed trade, and no screen becomes a forecast or execution instruction.
- It is practical for reviewing a real completed decision, with an accessible
  explanation alongside the measurable facts.
- It protects the CMC credential: it remains server-only, is excluded from the
  public repository and browser, and is covered by a documented rotation
  policy.

## API feedback draft

CMC's historical quote, global-metrics, sentiment and benchmark endpoints made
it possible to add timestamped context to a completed trade without scraping
pages or substituting current data for the past. The main implementation
friction was aligning endpoints with different historical sampling intervals
and response shapes. Historical rank and category context were not reliable
enough for the same timestamped claim, so Keldavo deliberately omitted them
rather than infer them. More uniform historical response examples and clearer
timestamp-alignment guidance across endpoint families would make this workflow
easier to build and audit.

## Verification before submission

- Confirm the public demo shows `Authenticated API · live evidence` with a
  current source timestamp.
- Confirm **Source & freshness** names the six sources in its reviewer details
  without exposing raw API responses or internal endpoints.
- Confirm the public deployment returns `404` for non-demo and internal API
  routes.
- Record a short screen demonstration only after the authenticated profile is
  visible.
- Run formatting, tests, type checks, secret hygiene and GitHub CI.
- Rotate the campaign key immediately before the final submission, update its
  server-only Railway timestamp, redeploy and revoke the previous key.
- Confirm Turnstile completes on `demo.keldavo.com` without exposing its secret
  or retaining the submitted trade on the server.
- Record and upload a short demo video showing the running workflow plus one
  sanitized CMC request in the source and its rendered response evidence.
- Select **Data and Visualisation**, link the public repository and deployed
  demo, and name every CMC endpoint used.
- Include the API feedback note above.
- Publish the required X/Twitter post with the DoraHacks submission link, demo
  video and `#BuildwithCMC` only after the submission page is ready.

## Supporting material

- [Hackathon evidence plan](CMC_HACKATHON_API_EVIDENCE_PLAN.md)
- [Public demo release guide](KELDAVO_PUBLIC_DEMO_RELEASE.md)
- [Credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md)
