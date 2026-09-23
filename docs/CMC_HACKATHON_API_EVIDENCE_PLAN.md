# Keldavo x CoinMarketCap API: hackathon evidence plan

**Status:** Active implementation and submission plan  
**Track:** Data and Visualisation  
**Product boundary:** Research only; no execution, trade instruction, risk
approval, or performance claim

## One-sentence submission

**Keldavo Evidence Canvas makes live crypto context reviewable before it
becomes a claim.** It turns timestamped CoinMarketCap API facts into bounded,
verifiable research context rather than a price dashboard or trading signal.

## Why CMC belongs in the final product

Keldavo keeps its provider-specific observations separate: Bitstamp spot and
Hyperliquid perpetual evidence cannot be mixed or ranked together.
CoinMarketCap is a distinct market-context provider for BTC, ETH, SOL and the
wider crypto market. It supplies clearly dated, source-named facts including
market breadth, BTC dominance, CMC100, Fear & Greed, and Altcoin Season.

This improves research provenance without letting a macro snapshot change a
provider-specific result or create a recommendation. If CMC is unavailable or
its quota is exhausted, Keldavo still works and reports that the optional
context is unavailable; it does not replace it with stale or invented data.

## Access profile required for the submission

| Profile                      | Intended purpose                          | Credential                            | Visible canvas label                     |
| ---------------------------- | ----------------------------------------- | ------------------------------------- | ---------------------------------------- |
| `LOCAL_PREVIEW`              | Development, tests, safe visual iteration | None                                  | `Local preview · not hackathon evidence` |
| `AUTHENTICATED_CMC_EVIDENCE` | Live demo and CMC-backed evidence capture | Participant campaign key, server-only | `Authenticated API · live evidence`      |

Only the authenticated profile is valid hackathon proof. It requires the
participant's campaign-issued CMC key only in server configuration, together
with a UTC rotation timestamp. The key is never present in browser content,
packets, logs, the evidence ledger, or the public repository.

## Endpoints used deliberately

| Research question                          | CMC endpoint                         | Fact shown                                     |
| ------------------------------------------ | ------------------------------------ | ---------------------------------------------- |
| How are BTC, ETH and SOL situated?         | `/v3/cryptocurrency/quotes/latest`   | USD quote, rank, market cap, volume, timestamp |
| What is the broad market state?            | `/v1/global-metrics/quotes/latest`   | Market cap, volume, BTC dominance, timestamp   |
| What mood does CMC report?                 | `/v3/fear-and-greed/latest`          | Value, classification, update time             |
| What is the broad benchmark doing?         | `/v3/index/cmc100-latest`            | CMC100, 24h change, constituents, timestamps   |
| What is the defined altcoin regime?        | `/v1/altcoin-season-index/latest`    | Index, annual range, timestamp                 |
| Is a fixed universe participating broadly? | `/v3/cryptocurrency/listings/latest` | Top-100 breadth with stablecoin exclusion      |

One fresh packet makes six read-only GET calls. A 30-minute cache exposes its
state, retrieval time and expiry. The normalized facts receive a SHA-256 packet
digest, so the public demo can show a response is identifiable without showing
any credential or raw request header.

## Demo narrative

1. **Research, not prediction.** The short guide explains the product problem:
   dashboards show numbers but lose the source, time, scope and boundary
   required to review a claim. Its single action opens the Evidence Workspace.
2. **Live CMC evidence.** In **Market context**, show the visible
   `Authenticated API · live evidence` label and the 24-hour visual comparison.
   In **Source & freshness**, show the source time, delivery state and cache
   window. A collapsed reviewer section retains the six endpoint names, typed
   fact references, SHA-256 fingerprint and server-only credential boundary
   without exposing a credential, request headers or a wall of JSON.
3. **Factual update comparison.** A packet comparison appears inside those
   reviewer details only after the running server has observed two genuine CMC
   packets. It shows source times, fingerprints and measured deltas; it makes
   no request of its own, retains nothing beyond process memory and never
   labels a direction or forecast.
4. **Guided post-trade review.** A separate review flow offers five temporary
   **Demo testing only** scenarios across BTC, SOL, XRP and DOGE spot and
   perpetual windows, without making a request until the user confirms one.
   They cover positive and negative outcomes, an averaged entry, a partial
   exit and a recorded plan. Entry and exit prices match public provider
   candle opens from 18–21 September 2026, while the trade declarations remain
   illustrative rather than verified executions. A collapsed optional row has
   three same-scope SOL perpetual cases to demonstrate the Journal's
   descriptive comparison after separate human saves, without suggesting a
   statistical edge. The user still reviews every field, completes the human
   check and explicitly confirms the declaration before Keldavo requests the
   bounded market window. The shortcut will be removed from the production
   product. See the [scenario evidence register](CMC_HACKATHON_DEMO_SCENARIOS.md).
5. **Human-labelled historical enrichment.** After the provider-candle review
   is built, bounded historical CMC calls propose asset, global-regime, daily
   sentiment, CMC100 and clearly separated post-exit hindsight packets. Every
   candidate starts unattached. The visitor explicitly chooses a packet,
   labels its role and may challenge it in a private note before saving it to
   the browser-only journal. Missing packets never block the review and current
   facts are never substituted for historical evidence.

## Criteria traceability

The [DoraHacks brief](https://dorahacks.io/hackathon/coinmarketcap-api-202609/detail#judging-criteria)
weights working software (30), usefulness (25), interesting API use (20), code
quality and documentation (15), and presentation (10).

- **Works:** typed, read-only adapter; authenticated profile enforcement; six
  live endpoints; cache; factual in-memory packet comparison; readable packet
  receipt; visual canvas.
- **Useful:** market facts become timestamped, provider-aware evidence beside a
  research case rather than ungoverned dashboard tiles.
- **Interesting API use:** CMC-native reference assets, benchmark, breadth,
  mood and regime are combined as a provenance-preserving evidence packet.
- **Code and documentation:** contract tests, secret hygiene, rotation policy,
  append-only local audit, endpoint table, and this plan.
- **Presentation:** the five-tab narrative explains source → facts → digest →
  bounded packet comparison → scoped case → human review without investment
  promises.

## Submission checklist

- [ ] Deploy with `AUTHENTICATED_CMC_EVIDENCE` and the campaign key only in the
      deployment secret manager.
- [ ] Capture a working demo with a visible authenticated profile, code and a
      real sanitized CMC response.
- [ ] Name the six endpoints in the DoraHacks submission.
- [ ] Confirm the public repository has no key, `.env`, request header,
      dashboard export, or terminal recording with a credential.
- [ ] Run secret hygiene, type checks, tests, formatting and GitHub CI.
- [ ] Include concise CMC API feedback if endpoint coverage, quota or docs
      affected the implementation.

## Related documentation

- [Evidence Canvas specification](KELDAVO_COINMARKETCAP_EVIDENCE_CANVAS_V0_1.md)
- [Credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md)
- [Credential rotation decision](adr/0052-enforce-server-only-coinmarketcap-credential-rotation-policy.md)
