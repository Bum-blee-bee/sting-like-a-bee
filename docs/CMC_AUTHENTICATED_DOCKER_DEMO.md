# Authenticated CoinMarketCap Docker demo

**Status:** Local and deployment-ready demo procedure  
**Purpose:** Run the Keldavo Evidence Canvas through a real, server-only CMC
API configuration without placing a credential in the repository.

## What this runtime does

`infra/compose.demo.yaml` runs only the read-only API demo. It does not start
PostgreSQL, accept a research-evidence write, manage an account, place orders,
or expose the CMC key. The container listens on `0.0.0.0` internally so Docker
can publish its port; a normal local API process remains loopback-only by
default.

The file `infra/cmc-demo.env` is intentionally ignored. It exists only on the
operator's machine or is replaced by a deployment platform's secret manager.

For local demonstration, Compose mounts the ignored `.atlas-local` evidence
directory **read-only** into the container. That lets the visual audit display
a card which an operator has already retained with the separate local tool. It
does not give the browser or API a way to add, edit, or delete a record.

## First local preview, without a key

1. Copy `infra/cmc-demo.env.example` to `infra/cmc-demo.env`.
2. Leave `COINMARKETCAP_CONTEXT_ENABLED=false`.
3. Check that the Docker configuration is valid:

   ```powershell
   docker compose --env-file infra/cmc-demo.env -f infra/compose.demo.yaml config
   ```

4. Build and start the demo:

   ```powershell
   docker compose --env-file infra/cmc-demo.env -f infra/compose.demo.yaml up --build
   ```

5. Open `http://127.0.0.1:3000/demo/coinmarketcap-hackathon`. It will state
   that CMC context is not configured, and no outbound CMC request is made.
   Its single **Enter the Evidence Workspace** action opens
   `/demo/evidence-canvas`, where the workflow, scope gate, receipt format and
   audit route remain reviewable without presenting facts as live evidence.

This proves the container and explanatory flow work. It is not the hackathon
evidence run.

## Authenticated evidence run

Only when preparing the real demo, update the **ignored**
`infra/cmc-demo.env` (or deployment secret manager) with:

```text
COINMARKETCAP_CONTEXT_ENABLED=true
COINMARKETCAP_EVIDENCE_PROFILE=AUTHENTICATED_CMC_EVIDENCE
COINMARKETCAP_API_KEY=(your private campaign-issued CMC key)
COINMARKETCAP_KEY_ROTATED_AT=(UTC ISO timestamp of creation or rotation)
COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS=30
```

Never paste the key into chat, source, a terminal recording, an issue, a demo
page, or a file that will be committed. The server deliberately refuses to
label a keyless configuration as authenticated evidence.

Restart the same command after changing the private environment file. Then
verify these URLs in order:

1. `/demo/coinmarketcap-hackathon` — explanation for users and judges.
2. `/demo/evidence-canvas` — must show `API autenticata · evidenza live`.
3. `/v1/market-context/coinmarketcap/evidence-receipt` — compact proof of
   profile, endpoint names, response timestamp, cache state, digest and safety
   boundaries, without a key.
4. `/v1/market-context/coinmarketcap/snapshot-comparison` — a bounded,
   read-only comparison of genuine server-observed packets; initially it should
   report `AWAITING_SECOND_VERIFIED_SNAPSHOT` after a new container starts.
5. `/v1/market-context/coinmarketcap` — the underlying normalized CMC facts.
6. `/v1/research/coinmarketcap/context-evidence/audit` — read-only audit.

If a profile, credential-rotation record, or CMC request is invalid, the API
returns a clear unavailable response rather than falling back silently or
manufacturing a result.

## Evidence Workspace behaviour

The introduction is intentionally brief and leads to one review workspace,
rather than offering a collection of unrelated demo links. The workspace has
five review tabs:

1. **Market context** — authenticated CMC facts, named endpoints, timestamps,
   freshness and digest when the profile is configured.
2. **Case scope** — the provider, market type, instrument, closed-bar rule and
   human-review boundary required before a context fact can accompany a case.
3. **Evidence receipt** — a compact, linkable statement of the source packet;
   it never contains a credential or request header.
4. **Snapshot comparison** — a factual delta view only after the current
   server has observed a second CMC packet following a natural cache refresh.
   It shows packet times and digests, uses no additional CMC request, retains
   nothing beyond process memory and does not synthesize a historical baseline.
5. **Audit trail** — a read-only integrity and coverage view of the optional
   local evidence ledger.

When CMC is disabled, the same workspace stays available but labels facts as
absent. This lets reviewers inspect the product boundary without confusing a
safe local build for a live API demonstration.

If an enabled source cannot be verified, the workspace returns `502` and keeps
the same review structure, explicitly stating that no market fact is shown.
It never mislabels that situation as a keyless preview or serves a stale,
invented fallback.

## Preparing the live comparison view

After a container restart the first authenticated packet establishes the
session baseline. Leave the demo running through one 30-minute cache interval,
then reload the Evidence Canvas once. The second normal retrieval creates the
first valid packet-to-packet comparison. It costs one additional ordinary
six-endpoint CMC packet, not a bespoke comparison request. If the container is
restarted, the in-memory baseline intentionally resets; do not describe the
comparison as a persistent historical series.

## Efficient local rebuilds

The demo image caches the pnpm package store through Docker BuildKit. The cache
is refreshed when `pnpm-lock.yaml` changes; normal application edits reuse the
already downloaded dependency graph and install offline in the image build.
This makes repeated local visual checks lighter on a memory-constrained
machine, while the lockfile remains the reproducible dependency boundary.

## Before recording or deploying

- Run the full repository quality gates and wait for GitHub CI.
- Confirm the evidence canvas and receipt expose `AUTHENTICATED_CMC_EVIDENCE`
  and never `COINMARKETCAP_API_KEY` or `X-CMC_PRO_API_KEY`.
- Record only the browser evidence routes and relevant source code; do not
  record the environment file, secret-manager screen, terminal environment, or
  request headers.
- Stop the local demo when finished:

  ```powershell
  docker compose --env-file infra/cmc-demo.env -f infra/compose.demo.yaml down
  ```

For credential rotation or suspected exposure, follow the
[CMC credential rotation runbook](COINMARKETCAP_CREDENTIAL_ROTATION_RUNBOOK.md).
