# CoinMarketCap implementation map

This page lets a reviewer move from a product claim to the exact source and test.
All CMC calls are read-only and use `https://pro-api.coinmarketcap.com`.

## Live Evidence Canvas

The live packet is assembled by
[`coinmarketcap-market-context-source.ts`](../packages/coinmarketcap-market-context/src/coinmarketcap-market-context-source.ts).
One fresh packet performs six calls in parallel; later views share the same
30-minute cache rather than spending six more requests.

| Endpoint                             | Normalized evidence                         | Tests                                         |
| ------------------------------------ | ------------------------------------------- | --------------------------------------------- |
| `/v3/cryptocurrency/quotes/latest`   | BTC/ETH/SOL price, market cap, volume, rank | `coinmarketcap-market-context-source.test.ts` |
| `/v1/global-metrics/quotes/latest`   | total market cap/volume, BTC dominance      | same test file                                |
| `/v3/fear-and-greed/latest`          | value, label, update time                   | same test file                                |
| `/v3/index/cmc100-latest`            | CMC100 value/change/constituents            | same test file                                |
| `/v1/altcoin-season-index/latest`    | regime index and range                      | same test file                                |
| `/v3/cryptocurrency/listings/latest` | fixed top-100 breadth excluding stablecoins | same test file                                |

The same package produces the content digest, readable evidence receipt and
in-memory packet comparison. Delivery time and cache state are excluded from the
fact digest so serving the same facts later does not change their identity.

## Post-trade historical context

[`coinmarketcap-post-trade-enrichment.ts`](../packages/coinmarketcap-market-context/src/coinmarketcap-post-trade-enrichment.ts)
performs three independently degradable reads keyed by asset, entry and exit.
It labels later observations as post-exit context rather than automatically
attaching them to the decision.

| Endpoint                               | Purpose                                           | Test                                          |
| -------------------------------------- | ------------------------------------------------- | --------------------------------------------- |
| `/v3/cryptocurrency/quotes/historical` | entry/exit and optional later asset context       | `coinmarketcap-post-trade-enrichment.test.ts` |
| `/v1/global-metrics/quotes/historical` | historical market cap and BTC dominance           | same test file                                |
| `/v3/fear-and-greed/historical`        | daily sentiment points available around the trade | same test file                                |

[`coinmarketcap-post-trade-benchmark.ts`](../packages/coinmarketcap-market-context/src/coinmarketcap-post-trade-benchmark.ts)
uses `/v3/index/cmc100-historical` for the same bounded review window and has a
separate test suite. Historical caches last 12 hours and failures do not block
the provider-candle review.

## Credential and transport boundary

- The environment composition is in `apps/api/src/server.ts`.
- The credential is supplied only through the `X-CMC_PRO_API_KEY` request header.
- Response bodies are size-bounded, parsed as JSON and checked for a successful
  CMC status envelope before normalization.
- Upstream messages are not reflected to public users.
- The 30-day rotation policy is implemented in
  `coinmarketcap-credential-rotation-policy.ts` and tested separately.
- `.env`, `infra/cmc-demo.env`, key files and build artifacts are ignored; CI runs
  the repository secret-hygiene scan before installing dependencies.

## Product route composition

`apps/api/src/server.ts` connects the sources to:

- `/demo/evidence-canvas` — current CMC Evidence Canvas;
- `/demo/post-trade-review` — completed-trade input;
- `/demo/post-trade-review/report` — deterministic review plus historical CMC
  candidates;
- `/demo/post-trade-review/journal` — browser-only saved records;
- `/demo/coinmarketcap-hackathon` — judge-oriented walkthrough.

When `KELDAVO_PUBLIC_DEMO_ONLY=true`, requests outside `/demo/*`, `/assets/*` and
`/health` return 404. The JSON research routes remain available only in the local
developer profile. This keeps the public surface small without obscuring the
implementation from repository reviewers.
