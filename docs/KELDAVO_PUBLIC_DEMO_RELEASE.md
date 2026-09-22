# Keldavo public demo release guide

**Status:** Deployment-ready release boundary  
**Public target:** `https://demo.keldavo.com`  
**Purpose:** Publish the read-only Keldavo demo with authenticated
CoinMarketCap evidence while keeping the campaign credential outside the
repository and browser.

## What is being deployed

The public demo is one Dockerized Node.js API serving these browser routes:

| Route                           | Purpose                                                                  |
| ------------------------------- | ------------------------------------------------------------------------ |
| `/demo/coinmarketcap-hackathon` | Concise product introduction and guided entry point                      |
| `/demo/evidence-canvas`         | Authenticated CMC evidence packet, readable receipt and audit boundary   |
| `/demo/post-trade-review`       | User-declared, completed-trade review and optional private local journal |
| `/health`                       | Non-sensitive service health check                                       |

It has no authentication, execution, wallet connection, database write path or
connected account data. Keldavo can reconstruct a gross historical outcome
only from the user-declared fills, margin or position value and leverage; it
does not collect account capital or claim exchange-confirmed P&L. The optional
journal remains in the visitor's browser storage.

The trade entry, report and private-journal pages send `no-store` and
`noindex, nofollow` headers. This keeps user-declared trade details out of
shared HTTP caches and search indexing; it does not turn the browser-local
journal into a server record.

## Hosting boundary

Use a managed container host that supports all of the following:

- build from this repository's `infra/Dockerfile.api`;
- server-side environment secrets and custom domain TLS;
- an HTTP health check at `/health`;
- a single public service listening on the platform-provided `PORT`;
- an operator-controlled deployment log that does not print environment
  variables or request headers.

The host is intentionally not prescribed in the repository. The operator must
choose the account that controls `keldavo.com`, the DNS record for
`demo.keldavo.com`, and the platform's server-secret manager. That keeps the
credential and domain authority with Keldavo rather than with source code.

## Required server-only configuration

Set the following six release and CMC values in the host environment. Keep the
CMC key in the host's protected secret storage:

```text
COINMARKETCAP_CONTEXT_ENABLED=true
COINMARKETCAP_EVIDENCE_PROFILE=AUTHENTICATED_CMC_EVIDENCE
COINMARKETCAP_API_KEY=(private campaign-issued key)
COINMARKETCAP_KEY_ROTATED_AT=(UTC ISO-8601 creation or rotation time)
COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS=30
KELDAVO_PUBLIC_DEMO_ONLY=true
```

The public Trade Review also requires the following Cloudflare Turnstile
values. The site key is intentionally public; the secret must remain in the
host's protected secret storage:

```text
KELDAVO_TURNSTILE_SITE_KEY=(public widget site key for demo.keldavo.com)
KELDAVO_TURNSTILE_SECRET=(private server verification secret)
```

Never create a production `.env` file in the repository. Do not add either
secret to the service URL, image build arguments, client JavaScript, browser
storage, screenshots, terminal recordings, GitHub Actions configuration or
DoraHacks submission.

## Pre-release verification

Before assigning the custom domain, confirm all of the following against the
candidate deployment URL:

1. `GET /health` returns `status: "ok"` without a credential or configuration
   value.
2. A non-demo path such as `/v1/market-context/coinmarketcap` returns `404`;
   raw API routes and historical research routes are not public.
3. `/demo/evidence-canvas` shows **Authenticated API · live evidence** and a
   real source timestamp.
4. **Source & freshness** shows a delivery state and source time. Its collapsed
   reviewer details expose **API Proof**, six CMC endpoints, a SHA-256 packet
   fingerprint and the **Server-only** credential boundary without raw JSON or
   internal API links. Market snapshots remain visibly separate from the
   historical candle reconstruction in a trade review.
5. The Trade Review accepts a completed past trade and produces only
   retrospective facts; it never displays a trade instruction.
6. Navigation works between the guide, Evidence Canvas, Trade Review and
   Private Journal on desktop and mobile widths.
7. A repository scan, formatter, type checks, tests and GitHub CI are green.

## CMC request discipline

One fresh Evidence Canvas packet performs six read-only CMC calls. A
30-minute server cache serves the same verified packet without another call.
The adapter retries only one transient network, rate-limit or 5xx failure; it
does not retry authentication or other configuration failures. If a source
packet remains unavailable, Keldavo withholds market facts rather than showing
invented or stale data.

## Railway and Cloudflare cutover checklist

- [ ] Confirm Railway is building the latest `main` commit with
      `infra/Dockerfile.api` and listening on its platform-provided `PORT`.
- [ ] Confirm all six release and CMC values above are present in Railway; keep
      the CMC key private.
- [ ] Confirm both Turnstile values are present in Railway; keep its secret
      private and restrict the widget hostname to `demo.keldavo.com` in
      Cloudflare.
- [ ] Configure Railway's health check as `GET /health`.
- [ ] Keep `demo.keldavo.com` attached to Railway through the intended
      Cloudflare DNS record with HTTPS enabled.
- [ ] Repeat the pre-release verification on the TLS-enabled public URL.
- [ ] Record the demo only after authenticated evidence is visible.
- [ ] Immediately before the final submission, rotate or regenerate the CMC
      campaign key, replace only the Railway secret, update
      `COINMARKETCAP_KEY_ROTATED_AT`, redeploy, and revoke the previous key.
- [ ] After rotation, confirm the Evidence Canvas still shows
      **Authenticated API · live evidence** and rerun the public-route checks.
- [ ] Follow the
      [credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md)
      whenever the key is changed, aged out or suspected to be exposed.
