# ADR 0052: Enforce server-only CoinMarketCap credential rotation policy

**Status:** Accepted

## Context

The CoinMarketCap hackathon requires a public repository and explicitly
prohibits committed API credentials. Keldavo can use CMC’s keyless-public API
for the initial Evidence Canvas, but some future research questions may require
an optional Pro credential.

The product must not turn credential management into hidden client behaviour,
mix it with evidence retention, or weaken its public-repository safeguards.

## Decision

- Keep the keyless CMC route as the default and require no rotation metadata in
  that mode.
- Accept a Pro credential only from the server environment.
- Require server-only rotation metadata for any non-empty credential, with a
  default maximum age of 30 days and a configurable range of 1–90 days.
- Fail closed when the metadata is missing, invalid, in the future, or expired.
- Add a CMC-specific literal-assignment rule to the repository secret scanner.
- Document manual dashboard rotation separately. The application never calls a
  credential-management endpoint and never stores a credential fingerprint.

## Consequences

The immediate Evidence Canvas remains usable with no CMC key. A future keyed
deployment needs an operator to rotate in the CMC dashboard and update only the
server environment. This adds a small operational step but prevents an old
credential from silently remaining valid in the application.

Rotation metadata does not prove a credential was never exposed. Any suspected
exposure still requires immediate dashboard rotation and removal from Git
history before public release.
