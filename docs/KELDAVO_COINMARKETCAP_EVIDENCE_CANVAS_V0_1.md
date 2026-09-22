# Keldavo CoinMarketCap Evidence Canvas v0.1

## Status and purpose

`v0.1` is a read-only, hackathon-oriented evidence surface. It does **not**
select assets, forecast prices, validate a strategy, evaluate risk, or make an
execution instruction.

Its purpose is to demonstrate the Keldavo principle **evidence first** with
live CoinMarketCap facts: a human can see what was observed, when it was
observed, which official endpoint supplied it, and how the delivered packet can
be verified. A price dashboard without that chain of evidence is not the
product.

## Product thesis

The Evidence Canvas turns six CMC API responses into one time-bounded,
machine-readable packet:

```text
CoinMarketCap API → normalized source facts → SHA-256 packet identity → provider-scoped card → human review
```

The packet has eight fact references: one asset-quote fact each for BTC, ETH,
and SOL, plus one each for global market metrics, Fear & Greed, CMC100, Altcoin
Season, and top-100 non-stablecoin breadth. Its SHA-256 digest excludes delivery
time and cache status, so a cached delivery of unchanged facts has the same
identity as the original response.

The JSON route is intended for inspection and future evidence workflows. The
HTML route is a clear, public demo of the same packet; it presents provenance,
integrity, and boundaries before it presents values.

### Evidence Lens: market movement and participation

The Market context tab includes an **Evidence Lens** that makes a bounded,
source-backed relationship legible at a glance. It places the CMC100 24-hour
change against the equal-weighted 24-hour change of the fixed top-100
non-stablecoin universe. The point is labelled as one of:

- **Broad participation** — both values are above zero;
- **Broad pullback** — both values are below zero;
- **Uneven participation** — the two values are on opposite sides of zero;
- **Balanced at the threshold** — either value is exactly zero.

BTC, ETH and SOL are also shown relative to CMC100 in percentage points. The
Lens uses only the current packet already displayed on the page; it creates no
extra CMC request. Its labels are descriptive facts with a visible source
receipt, never a forecast, recommendation, risk assessment or execution cue.

### Access profiles and hackathon proof

The adapter has two explicit access profiles. `LOCAL_PREVIEW` uses CMC's
keyless-public path for development only; the canvas labels it **“Anteprima
locale · non dimostrazione hackathon.”** `AUTHENTICATED_CMC_EVIDENCE` uses the
participant's campaign-issued CMC Startup key only in the server environment;
the canvas labels it **“API autenticata · evidenza live.”**

The latter is the required submission profile. DoraHacks requires a real API
call, named endpoints, and visible code-and-response evidence; it also requires
the participant's own campaign key and prohibits sharing or committing that
key. See the [hackathon evidence plan](CMC_HACKATHON_API_EVIDENCE_PLAN.md) and
the [credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md).

### Research Context Card

A second, non-persistent route can attach the packet to **one already-closed
provider observation**. The caller must name the research case, provider,
market type, instrument, timeframe, and observation time. The resulting card
records the CMC digest and its source facts beside that scope; it records no
outcome and produces no recommendation.

This is deliberately stricter than decorating a chart with live values:

```text
closed provider observation + live CMC fact packet → scope-recorded research card
```

The card says that a live CMC packet is **not** a historical reconstruction. A
future historical study must use separately retained CMC snapshots whose source
time is explicitly matched to the observation. If two cards have different
provider, market type, instrument, or timeframe, Keldavo declares them
non-comparable instead of aggregating them. Matching scope merely permits a
later human protocol review; it never establishes a result.

### Readable data and audit views

The review-card page offers a **View structured card** action before its raw
JSON endpoint. The structured view shows the same complete card in a readable
layout and retains the unmodified JSON for inspection or a future integration.
It does not save the card or create a browser write path.

The Canvas Audit trail opens a human-readable audit view. An `EMPTY` audit is
an expected state, not an error: it means no card has yet passed through the
separate explicit local retention workflow. The raw audit JSON remains linked
from that view for programmatic inspection.

### Explicit evidence retention

The optional local evidence ledger is intentionally narrower than a database
or a “save” button in the web API. It accepts only a verified context card
through an explicit local append operation, stores the card together with its
source facts and digest, and verifies both the card and ledger-entry SHA-256
digests on every load. Duplicate cards and out-of-order appends are rejected.

The public API exposes only a read-only audit of that ledger. It has no route
that accepts a CMC response, an observation, a review, or any write request.
This preserves a useful hackathon demonstration of retention without silently
collecting market evidence or creating a new source of historical claims.

## Fixed initial market canvas

| Evidence lens    | CMC endpoint                                                       | What is exposed                                                                           | Why it is in v0.1                                                                                  |
| ---------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Reference assets | `/v3/cryptocurrency/quotes/latest?id=1,1027,5426&convert=USD`      | BTC, ETH, SOL USD quote, rank, market cap, volume, 1h/24h/7d changes                      | Three transparent, stable reference assets; no rotating token watchlist.                           |
| Whole market     | `/v1/global-metrics/quotes/latest?convert=USD`                     | Total and altcoin market caps, 24h volume, BTC dominance, active assets/exchanges         | Places an individual asset in market-wide context without treating an exchange quote as universal. |
| Broad benchmark  | `/v3/index/cmc100-latest`                                          | CMC100 value, 24h change, constituent count and timestamps                                | A CMC-native broad-market reference, instead of inventing a proprietary benchmark.                 |
| Market mood      | `/v3/fear-and-greed/latest`                                        | CMC’s current value and classification                                                    | Transparent, separately sourced market-mood fact.                                                  |
| Altcoin regime   | `/v1/altcoin-season-index/latest`                                  | CMC’s 0–100 index, yearly range, altcoin market cap                                       | Uses a CMC-native index rather than an undefined “altseason” label.                                |
| Breadth          | `/v3/cryptocurrency/listings/latest?start=1&limit=100&convert=USD` | Advances, declines, unchanged count and equal-weight 24h change in fixed top-100 universe | Measures broad participation with an explicit universe and a stablecoin exclusion.                 |

CoinMarketCap documents the current quote, global metrics, Fear & Greed,
Altcoin Season and CMC100 endpoints, including a keyless-public path for
development. The implementation supports both profiles: it uses the public
base path in a clearly labelled local preview, or the Pro base path through a
server-side `COINMARKETCAP_API_KEY` for authenticated evidence. The latter is
the hackathon demonstration path. See the
[official CMC keyless API guide](https://coinmarketcap.com/api/documentation/pro-api-reference/keyless-public-api),
[CMC100 reference](https://coinmarketcap.com/api/documentation/pro-api-reference/cmc-index),
and [global metrics reference](https://coinmarketcap.com/api/documentation/pro-api-reference/global-metrics).
For authenticated server-side evidence, see the
[credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md).

## Why these assets, and why not a sprawling token list

BTC, ETH, and SOL are deliberately the only individual v0.1 cards. They are
not a ranking, recommendation, or candidate list. The breadth measure supplies
the general-altcoin view without allowing whatever happens to be trending now
to dictate the product’s scope.

CMC100 is preferred to adding both CMC100 and CMC20: it gives a wider,
first-party benchmark without duplicating the same visual function. CMC
categories, trending lists, and Solana DEX data are retained as possible
evidence modules only after a fixed question and a reviewer protocol exist;
using them now would produce an attractive but ungoverned feed.

## Evidence and safety boundary

- The normalized packet and the API-created research card are transient. Only
  the separately authorized local append-only ledger can retain a verified
  card; it preserves the card’s source facts and digest and rejects tampering.
  The API does not expose a write path to that ledger.
- The context is aggregate CMC data. It is never merged with Bitstamp SOL/USD
  spot or Hyperliquid SOL/USD perpetual historical evidence, and it cannot
  change provider-stratified census results.
- Every output declares `FACTS_REQUIRE_HUMAN_REVIEW`, `NOT_EVALUATED` risk, and
  `UNAVAILABLE` execution. It has no trade action, P&L, risk limit, or order
  capability.
- The optional API key remains server-side and is excluded from packets, API
  responses, error messages, and the repository. `.env` files are ignored.
- The local keyless preview is deliberately separate from authenticated CMC
  evidence. If a Pro credential is configured, the server requires local
  rotation metadata and fails closed after its 30-day default lifetime; the
  manual procedure is documented in the
  [credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md).

## API budget and refresh policy

One fresh packet makes six HTTP GET calls. A shared in-memory cache lasts 30
minutes. In a continuously accessed single server process, the conservative
upper bound is `6 × 48 × 30 = 8,640` calls in 30 days. Before deployment, this
must be compared with the actual CMC plan quota and the application must keep
the visible cache state and expiry; normal use is lower because a packet is
requested only when the evidence route or demo page is viewed.

This is intentional: visible freshness must not mean polling every few seconds.
The source and delivery timestamps, cache state, and expiry are included in the
packet so a reviewer knows exactly how fresh each observation is.

## Running the local demo

The API remains fail-closed until explicitly enabled. For a **local preview**,
after the API package and its workspace dependencies have been built:

```powershell
$env:COINMARKETCAP_CONTEXT_ENABLED = "true"
node .\apps\api\dist\index.js
```

For the **hackathon or deployed demonstration**, configure the secret manager
or server environment — never the repository — with all of the following:

```text
COINMARKETCAP_CONTEXT_ENABLED=true
COINMARKETCAP_EVIDENCE_PROFILE=AUTHENTICATED_CMC_EVIDENCE
COINMARKETCAP_API_KEY=(participant's private campaign key)
COINMARKETCAP_KEY_ROTATED_AT=(UTC ISO timestamp)
```

Do not paste the actual key in a terminal recording, documentation, issue,
browser page, or chat. The server returns the profile, endpoint names,
timestamps, facts, and digest, but never the credential.

For the Docker-based local or deployment-ready path, use the
[authenticated CMC Docker demo procedure](CMC_AUTHENTICATED_DOCKER_DEMO.md).

Then open:

- `http://127.0.0.1:3000/demo/coinmarketcap-hackathon` — a concise
  introduction for users and judges. Its single action opens the Evidence
  Workspace; it makes no CMC call itself.
- `http://127.0.0.1:3000/demo/evidence-canvas` — a human review surface with
  five tabs: Market context, Case scope, Evidence receipt, Evidence Delta
  and Audit trail. The tabs expose either the authenticated packet or an
  explicit no-facts state; neither path creates a recommendation. Its Case scope tab contains the
  non-persistent **Prepare the Review Card** form: it requires a declared,
  closed provider observation before it attaches the current CMC packet.
- `http://127.0.0.1:3000/demo/evidence-card?...` — the human-readable result
  of that scope declaration. The route validates every field before reading
  CMC, including a valid IANA time zone and a non-future UTC observation time.
  The Canvas detects the browser's IANA time zone, allows an explicit override,
  disables future times in the native picker and records both the selected zone
  and normalized UTC time. It exposes both the context and card SHA-256
  identities, and never writes the card to a ledger or turns it into a
  conclusion.
- `http://127.0.0.1:3000/demo/evidence-card/data?...` — the same card in a
  readable structured-data view. It links to the corresponding raw JSON but
  makes no extra write or retention action.
- `http://127.0.0.1:3000/demo/evidence-audit` — a human-readable view of the
  local ledger’s integrity and coverage. `EMPTY` means no card has been
  explicitly retained yet; it does not mean that the workspace or audit route
  failed.
- `http://127.0.0.1:3000/v1/market-context/coinmarketcap` — the corresponding
  machine-readable evidence packet.
- `http://127.0.0.1:3000/v1/market-context/coinmarketcap/evidence-receipt` —
  a compact reviewer receipt: access profile, named endpoints, timestamps,
  cache delivery, packet digest, fact count, and safety boundaries. It makes
  no additional CMC request beyond the shared packet cache.
- `http://127.0.0.1:3000/v1/market-context/coinmarketcap/snapshot-comparison`
  — the machine-readable data behind the Evidence Delta view: a read-only
  comparison of the two latest genuine packets observed by the running server.
  It is `AWAITING_SECOND_VERIFIED_SNAPSHOT` until a naturally later cache
  refresh provides a second packet. The visual makes the two source times,
  digest identities, observed window and the count of displayed changed facts
  explicit. It never invents a baseline, treats cached delivery as a fresh
  observation, persists a packet, reconstructs history or requests CMC data
  specifically for the comparison. Its colours communicate mathematical sign,
  not market quality or an action.
- `http://127.0.0.1:3000/v1/market-context/coinmarketcap/research-card?caseId=sol-bitstamp-20260909-1530&provider=BITSTAMP&marketType=SPOT&canonicalInstrument=SOL%2FUSD&interval=5m&observedAt=2026-09-09T15%3A30%3A00.000Z&closedBarOnly=true`
  — a non-persistent, closed-bar research card. Replace the example facts with
  the provider-scoped observation actually being reviewed.
- `http://127.0.0.1:3000/v1/research/coinmarketcap/context-evidence/audit` —
  read-only integrity and coverage audit of the optional local ledger. It
  reports `EMPTY` until an explicit local append has retained a verified card.

### Explicit local retention

The browser never saves a card. After opening the raw JSON from a structured
review-card page, a local operator may save that JSON file and run the
repository's explicit local tool **after** `pnpm build`:

```powershell
node scripts/coinmarketcap-research-context-evidence.mjs append --card C:\path\to\review-card.json
node scripts/coinmarketcap-research-context-evidence.mjs audit
```

The tool is deliberately not a server route. It verifies the card's SHA-256
identity before atomically appending it only to the ignored local file
`.atlas-local/coinmarketcap-research-context-evidence-ledger.json`. Its audit
verifies every retained card and entry digest. Neither command requests CMC,
evaluates an outcome or performance, produces a recommendation, or exposes a
credential. `--entry-id`, `--recorded-at`, `--audit-id`, and `--audited-at`
are optional explicit metadata overrides; when omitted, the command creates a
safe local identifier and uses the current UTC time.

With `COINMARKETCAP_CONTEXT_ENABLED` unset or not equal to `true`, neither
route makes an external request and both clearly report the disabled state.

## Hackathon quality narrative

The proposed submission is **Keldavo Evidence Canvas: make live crypto context
reviewable before it becomes a claim**.

- **Works:** a read-only backend adapter, authenticated CMC evidence profile,
  cache, bounded session snapshot comparison, tests, and a visual demo use live
  CMC responses without exposing the key.
- **Useful:** it makes time, source, breadth universe, and data boundaries
  explicit for researchers and operators, then attaches them to an explicit
  provider-scoped research case rather than leaving them as dashboard tiles.
- **Interesting API use:** it combines CMC-native indexes and breadth with
  individual asset facts, rather than displaying one price feed.
- **Code and documentation:** deterministic packet identity, no exposed key,
  strict parsing of CMC response envelopes, append-only card retention, and
  tests cover cache, provenance, disabled operation, server-side-key
  containment, tamper detection, and failure handling.
- **Presentation:** the first screen explains source → facts → packet comparison
  → research card → human review, which is legible in a short demo video without
  promising investment results.
