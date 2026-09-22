# Security policy

Do not open a public issue containing an API key, Turnstile secret, environment
dump, request header, private trade record or other sensitive data.

For the hackathon evaluation period, report a suspected vulnerability privately
to the repository owner through GitHub's private vulnerability reporting feature.
Include the affected route or file, reproduction steps and impact, but replace
all credentials and personal data with fixtures.

CoinMarketCap and Turnstile credentials must remain in the deployment secret
manager or an ignored local `infra/cmc-demo.env`. They must never be sent to the
browser, placed in a URL, committed, included in screenshots or copied into an
issue. Rotate and revoke a credential immediately if exposure is suspected.

The supported evaluation version is the current `main` branch. This repository
is an early-stage research demo, not a custody, wallet, exchange or execution
system.
