# CoinMarketCap credential rotation runbook

**Status:** Active release safeguard

## Scope

Keldavo has two deliberately distinct CoinMarketCap profiles:

- `LOCAL_PREVIEW` is keyless and suitable only for development, tests, and a
  clearly labelled local preview. It is **not** presented as proof of the CMC
  API hackathon submission.
- `AUTHENTICATED_CMC_EVIDENCE` uses the participant's campaign-issued Startup
  key, only in the server environment. It is the profile used for a live demo,
  visible CMC response evidence, and any production CMC-backed evidence
  capture.

The credential is never a browser value, an API response field, a log field, a
committed file, or an input to the evidence ledger.

## What the platform enforces

When a non-empty Pro credential is present in the server environment, startup
requires two additional server-only settings:

- `COINMARKETCAP_KEY_ROTATED_AT`: the UTC time when the credential was created
  or last rotated in the CMC dashboard;
- `COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS`: optional whole-number lifetime from
  1 through 90 days, defaulting to 30.

At or after the resulting expiry time, Keldavo fails closed: authenticated CMC
evidence is not started with that credential. It does not expose a fallback
key, attempt a silent rotation, or print a credential value. A separate local
preview remains available only when explicitly labelled as such.

This policy records no key fingerprint. A timestamp is operational metadata,
not proof that a key has been revealed.

## Normal rotation procedure

1. In the authenticated CoinMarketCap API dashboard, rotate or regenerate the
   credential. Do not paste it into chat, source code, an issue, a screenshot,
   or a `.env.example` file.
2. Update the secret only in the deployment or local server environment.
3. Set `COINMARKETCAP_KEY_ROTATED_AT` to the corresponding UTC timestamp in
   that same environment. Leave the maximum age unset to retain the 30-day
   policy unless an explicit shorter period is required.
4. Restart the API and request the read-only CMC evidence endpoint. A fresh
   context packet is the verification; it must still contain source facts and
   boundaries, never the credential.
5. Keep any prior credential revoked. The local append-only ledger does not
   contain credentials and needs no migration or rewrite.

## If a credential is suspected to be exposed

Treat it as compromised even if the repository was private at the time.

1. Rotate it immediately in the CMC dashboard.
2. Replace the server-only value and timestamp using the normal procedure.
3. Remove the value from the working tree and Git history before making a
   repository public. Do not rely solely on a later commit that deletes it.
4. Run `node scripts/check-secret-hygiene.mjs` locally and ensure GitHub CI is
   green before publishing or submitting the repository.
5. Record the incident privately outside the code repository if operational
   follow-up is needed; do not place the old or new value in Keldavo evidence.

The automated scanner blocks forbidden environment files and common secret
patterns, including literal `COINMARKETCAP_API_KEY` assignments. It is a guard,
not a substitute for rotation: a key copied into a public service, terminal
history, screenshot, or past commit must still be rotated.

## Hackathon release checklist

- For the hackathon demo, use the participant's own campaign-issued CMC key
  with `AUTHENTICATED_CMC_EVIDENCE`; do not use a keyless preview as the
  submission proof.
- Do not include any `.env` file, exported terminal environment, credential,
  request header, or full dashboard screenshot in the public repository or
  demo video.
- Show a real CMC response through the Evidence Canvas with provenance and
  digest, endpoint names, and the visible `API autenticata · evidenza live`
  profile — not a credential-bearing request.
- Run the repository secret-hygiene check and wait for CI before sharing the
  public repository URL with DoraHacks.

This runbook implements the hackathon requirement that credentials must never
be committed to the public repository while keeping Keldavo Evidence First and
read-only by design.
