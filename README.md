# Keldavo Journal — CoinMarketCap API Hackathon

**Track 3 · Data & Visualization**  
**Live demo:** [demo.keldavo.com](https://demo.keldavo.com/demo/coinmarketcap-hackathon)  
**Video:** [two-minute product walkthrough](https://youtu.be/dA13Xljsqq4)

Keldavo Journal turns a completed crypto trade and timestamped CoinMarketCap
context into a private, human-labelled review. It keeps facts, sources, time,
scope and limitations visible before interpretation. It is a post-trade research
workspace, not a signal, recommendation, exchange connection or execution service.

This is the focused, public evaluation repository for the CoinMarketCap API
Hackathon. It contains the source used by the deployed Journal demo and the
workspace packages required to build and test it. The broader private Keldavo
research repository and post-hackathon product work are deliberately excluded.

## What to review first

1. Open the [live demo](https://demo.keldavo.com/demo/coinmarketcap-hackathon).
2. Inspect the CMC adapter in
   [`packages/coinmarketcap-market-context/src`](packages/coinmarketcap-market-context/src).
3. Inspect the API composition and public-route boundary in
   [`apps/api/src/server.ts`](apps/api/src/server.ts).
4. Read the [implementation map](docs/CMC_IMPLEMENTATION_MAP.md), which connects
   every CMC endpoint to its source file, test and displayed product evidence.
5. Run `pnpm run verify` and the Docker build described below.

## Judge quick-start

Trade Review has five temporary **Demo testing only** shortcuts across BTC,
SOL, XRP and DOGE spot and perpetual markets. An optional second row contains
three comparable SOL perpetual scenarios for exploring the private Journal.
The prices and times come from public provider candles dated 18–21 September
2026; the trade entries, exits, plans, amounts and leverage are illustrative,
**not verified executions**. Every review and browser-only save requires an
explicit human action. See the [scenario evidence register](docs/CMC_HACKATHON_DEMO_SCENARIOS.md)
for the exact UTC anchors, source methods and retention caveat.

## Product flow

```text
CoinMarketCap read-only APIs
          │
          ▼
bounded server-side fetch + schema validation + cache
          │
          ▼
timestamped evidence packet + digest + source/freshness display
          │
          ├── Evidence Canvas (current market context)
          │
completed trade declaration + provider candles
          │
          ▼
post-trade review + optional historical CMC evidence candidates
          │
          ▼
human selects, labels, challenges or ignores evidence
          │
          ▼
browser-only private journal
```

CMC context never silently changes the reconstructed trade outcome. Current
market context is not presented as historical evidence, and post-exit observations
are marked as hindsight. Every enrichment candidate starts unattached; the human
decides whether it was key context, supporting context, noise or unexpected.

## CoinMarketCap API integration

The implementation uses ten distinct read-only CMC routes: six for a cached live
packet and four for bounded post-trade history.

| Purpose                             | Endpoint                               |
| ----------------------------------- | -------------------------------------- |
| BTC, ETH and SOL market facts       | `/v3/cryptocurrency/quotes/latest`     |
| Market size and BTC dominance       | `/v1/global-metrics/quotes/latest`     |
| Current sentiment                   | `/v3/fear-and-greed/latest`            |
| Current broad benchmark             | `/v3/index/cmc100-latest`              |
| Altcoin regime                      | `/v1/altcoin-season-index/latest`      |
| Stablecoin-excluded top-100 breadth | `/v3/cryptocurrency/listings/latest`   |
| Historical asset context            | `/v3/cryptocurrency/quotes/historical` |
| Historical market regime            | `/v1/global-metrics/quotes/historical` |
| Historical daily sentiment          | `/v3/fear-and-greed/historical`        |
| Historical benchmark                | `/v3/index/cmc100-historical`          |

The live packet has an intentional 30-minute in-process cache. Historical
enrichment is keyed to the completed trade window and cached for 12 hours. The
API credential stays server-side and is sent only in the `X-CMC_PRO_API_KEY`
header. It is never rendered, logged or committed.

See the [hackathon evidence plan](docs/CMC_HACKATHON_API_EVIDENCE_PLAN.md) and
[credential rotation runbook](docs/COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md).

## Run locally

Requirements: Node.js 24+, pnpm 11.21.0 and optionally Docker.

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm run verify
pnpm run build
pnpm start
```

Open `http://127.0.0.1:3000/demo/coinmarketcap-hackathon`.

With CMC disabled, the app runs in local preview mode and makes no CMC request.
For authenticated evidence, copy `infra/cmc-demo.env.example` to the ignored
`infra/cmc-demo.env`, place the campaign key only there, and follow
[`docs/CMC_AUTHENTICATED_DOCKER_DEMO.md`](docs/CMC_AUTHENTICATED_DOCKER_DEMO.md).

```powershell
docker compose --env-file infra/cmc-demo.env -f infra/compose.demo.yaml up --build
```

Never commit the copied environment file. The repository's secret-hygiene check
rejects common credential patterns and forbidden key files.

## Verification

```powershell
pnpm run security:secrets
pnpm run security:dependencies
pnpm run verify
docker build --file infra/Dockerfile.api --tag keldavo-journal-cmc .
```

The test suite uses injected HTTP fixtures: it does not spend CMC credits or need
a real credential. Tests cover response-envelope validation, partial upstream
failure, caching, timestamp provenance, digests, historical alignment, credential
rotation, public-route restrictions, trade review and browser-journal behavior.

## Repository map

- `apps/api` — Fastify server, demo pages and security/public-route boundary.
- `packages/coinmarketcap-market-context` — CMC clients, validation, normalization,
  caches, evidence receipts, historical enrichment and tests.
- `packages/post-trade-review` — deterministic completed-trade reconstruction.
- `packages/*-historical-candles` — bounded provider candle adapters.
- `packages/contracts` and remaining workspace packages — typed dependencies used
  by the running API; internal `@atlas/*` package names are historical module
  namespaces, not a second product.
- `docs` — concise evidence plan, implementation map, deployment and key-rotation
  controls.

## Security and privacy boundaries

- CMC credentials exist only in server configuration.
- Public production mode exposes `/demo/*`, `/assets/*` and `/health`; internal
  research/API routes are withheld.
- Optional Cloudflare Turnstile and an in-process report-build rate limit protect
  the public form.
- Journal entries, evidence labels and challenge notes stay in browser storage.
- The app does not connect wallets or exchange accounts and cannot place orders.
- Gross trade reconstruction excludes fees, funding, slippage and liquidation
  mechanics unless they are explicitly supported and declared.

Please report a suspected secret or vulnerability privately as described in
[`SECURITY.md`](SECURITY.md). Do not place credentials in a public issue.

## Submission scope

The public demo is an early-stage hackathon build. The five editable example
trades exist only to let judges exercise the flow quickly. Their values are
illustrative declarations, not verified executions. The project makes no
performance claim and gives no financial advice.
