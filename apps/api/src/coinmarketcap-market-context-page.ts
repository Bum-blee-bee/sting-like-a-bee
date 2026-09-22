import type {
  CoinMarketCapMarketContext,
  CoinMarketCapMarketContextSnapshotComparison,
  CoinMarketCapMarketContextSnapshotMetricChange,
  CoinMarketCapResearchContextCard,
  CoinMarketCapResearchContextEvidenceLedgerAudit,
} from "@atlas/coinmarketcap-market-context";

export function renderCoinMarketCapMarketContextPage(
  context: CoinMarketCapMarketContext,
  snapshotComparison: CoinMarketCapMarketContextSnapshotComparison,
): string {
  const sourceProfile = describeSourceProfile(context.source.evidenceProfile);
  const verifiedFactLabel =
    context.evidence.facts.length === 1
      ? "1 verifiable fact"
      : `${context.evidence.facts.length} verifiable facts`;
  const assetCards = context.assets
    .map(
      (asset) => `<article class="asset-card">
        <div class="eyebrow">CMC rank #${asset.rank}</div>
        <h2>${escapeHtml(asset.symbol)} <span>${escapeHtml(asset.name)}</span></h2>
        <div class="price">${formatUsd(asset.quote.price)}</div>
        <dl>
          <div><dt>24h</dt><dd class="${changeClass(asset.quote.percentChange24h)}">${formatPercent(asset.quote.percentChange24h)}</dd></div>
          <div><dt>7d</dt><dd class="${changeClass(asset.quote.percentChange7d)}">${formatPercent(asset.quote.percentChange7d)}</dd></div>
          <div><dt>Market cap</dt><dd>${formatUsdCompact(asset.quote.marketCap)}</dd></div>
          <div><dt>Volume 24h</dt><dd>${formatUsdCompact(asset.quote.volume24h)}</dd></div>
        </dl>
        <p class="as-of">Source timestamp: ${formatDate(asset.quote.lastUpdated)}</p>
      </article>`,
    )
    .join("\n");

  const factRows = context.evidence.facts
    .map(
      (fact) =>
        `<li><code>${escapeHtml(fact.kind)}</code><span>${escapeHtml(fact.endpoint)}</span><time>${formatDate(fact.observedAt)}</time></li>`,
    )
    .join("\n");
  const marketPulse = renderMarketPulse(context);
  const marketContextLens = renderMarketContextLens(context);
  const technicalSnapshotDelta =
    snapshotComparison.state === "FACTUAL_CHANGE_AVAILABLE"
      ? renderSnapshotComparison(snapshotComparison)
      : "";
  const apiProof = renderApiProof(context);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo Evidence Workspace · Market Context</title>
    <style>${evidenceWorkspaceStyles()}</style>
  </head>
  <body>
    <header>
      <div>
        <div class="eyebrow">Keldavo · Evidence Workspace · CoinMarketCap API</div>
        <h1>Read the market<br />before interpreting it.</h1>
        <p class="lead">A reviewable fact packet for BTC, ETH, SOL and market breadth. Source, time, scope and limits remain visible before any human judgment.</p>
      </div>
      <div class="tag">${verifiedFactLabel} · ${sourceProfile.label}</div>
    </header>

    <main class="workspace" aria-label="Keldavo Evidence Workspace">
      <input class="tab-input" type="radio" name="workspace-tab" id="market-tab" checked />
      <input class="tab-input" type="radio" name="workspace-tab" id="source-tab" />
      <div class="workspace-tabs" aria-label="Evidence Workspace sections">
        <label for="market-tab">Market context</label>
        <label for="source-tab">Source &amp; freshness</label>
      </div>

      <div class="workspace-panels">
        <section class="workspace-panel market-panel" role="tabpanel">
          <div class="panel-intro"><div><div class="eyebrow">Live source</div><h2>Facts, kept distinct</h2></div><p>Price, participation, sentiment and benchmark facts from one verified CoinMarketCap packet.</p></div>
          <section class="chain" aria-label="Evidence chain">
            <article class="chain-step"><div class="eyebrow">01 · Source</div><strong>${sourceProfile.title}</strong><p>${sourceProfile.description}</p></article>
            <article class="chain-step"><div class="eyebrow">02 · Normalization</div><strong>Facts with provenance</strong><p>Assets, macro, benchmark, sentiment and breadth remain distinct.</p></article>
            <article class="chain-step"><div class="eyebrow">03 · Boundary</div><strong>Human review</strong><p>The workspace does not provide signals, risk approval or execution instructions.</p></article>
          </section>
          <section class="assets" aria-label="Reference assets">${assetCards}</section>
           ${marketContextLens}
           ${marketPulse}
           <section class="panel review-bridge"><div class="eyebrow">Completed trade</div><h2>Review what you actually did</h2><p>Use the provider and timestamps from a completed trade to place your entry, exit and planned levels on a bounded historical chart. The current market context above remains a current snapshot; Keldavo does not attach it retroactively to an older trade.</p><p class="action-link"><a href="/demo/post-trade-review">Open post-trade review <span aria-hidden="true">→</span></a></p></section>
           <section class="metric-grid" aria-label="Market-wide context">
            <article class="panel metric"><div class="label">Crypto market cap</div><div class="value">${formatUsdCompact(context.globalMarket.totalMarketCap)}</div><div class="detail">Current market-wide value · ${formatDate(context.globalMarket.lastUpdated)}</div></article>
            <article class="panel metric"><div class="label">BTC dominance</div><div class="value">${formatLevelPercent(context.globalMarket.btcDominancePercent)}</div><div class="detail">Share of total crypto market cap</div></article>
            <article class="panel metric"><div class="label">CMC100 change · 24h</div><div class="value ${changeClass(context.benchmark.percentChange24h)}">${formatPercent(context.benchmark.percentChange24h)}</div><div class="detail">Index at ${formatNumber(context.benchmark.value)} · ${context.benchmark.constituentCount} constituents</div></article>
            <article class="panel metric"><div class="label">Fear &amp; Greed</div><div class="value">${context.marketMood.fearAndGreedValue}/100</div><div class="detail">Current reading · ${escapeHtml(context.marketMood.classification)} · ${formatDate(context.marketMood.updatedAt)}</div></article>
          </section>
          <section class="evidence-grid">
            <article class="panel"><div class="eyebrow">Breadth, not selection</div><h2>CMC top 100 excluding stablecoins</h2><p>${context.breadth.advancing24hCount} advancing, ${context.breadth.declining24hCount} declining and ${context.breadth.unchanged24hCount} unchanged in the last 24 hours. Equal-weight average: <strong class="${changeClass(context.breadth.equalWeightedAverageChange24h)}">${formatPercent(context.breadth.equalWeightedAverageChange24h)}</strong>.</p><p class="boundary">The universe is fixed to the top ${context.breadth.requestedAssetCount} CMC assets at snapshot time; ${context.breadth.excludedStablecoinCount} stablecoins are excluded.</p><hr /><div class="eyebrow">Altcoin Season Index</div><h2>${context.altcoinSeason.indexValue}/100</h2><p>Observed yearly range: ${context.altcoinSeason.yearlyLow}–${context.altcoinSeason.yearlyHigh}. Reported altcoin market cap: ${formatUsdCompact(context.altcoinSeason.altcoinMarketCap)}.</p></article>
            <article class="panel"><div class="eyebrow">Provider separation</div><h2>Context does not erase provenance</h2><p>This aggregated CMC context does not enter Keldavo's provider-stratified historical censuses. It is not merged with Bitstamp or Hyperliquid and does not alter existing research measurements.</p><p class="boundary">Source meaning stays intact from retrieval to human review.</p></article>
          </section>
        </section>

        <section class="workspace-panel source-panel" id="source-freshness" role="tabpanel" tabindex="-1">
          <div class="panel-intro"><div><div class="eyebrow">Source &amp; freshness</div><h2>Know where the context came from.</h2></div><p>A compact record of the source, time, coverage and delivery state behind this market context.</p></div>
          <section class="scope-grid" aria-label="Source and freshness summary"><article><span>Data source</span><strong>${escapeHtml(sourceProfile.title)}</strong><p>Verified market data stays separate from trade declarations.</p></article><article><span>Source time · UTC</span><strong>${formatDate(context.cache.sourceRetrievedAt)}</strong><p>The packet was ${context.cache.state === "FRESH_FETCH" ? "fetched from the source" : "served from its intentional cache"} at this time.</p></article><article><span>Freshness</span><strong>${context.cache.state === "FRESH_FETCH" ? "Live delivery" : "Verified cached delivery"}</strong><p>Cache window: ${context.cache.ttlSeconds / 60} minutes. No extra call is made while it remains valid.</p></article><article><span>Coverage</span><strong>Market-wide context</strong><p>BTC, ETH, SOL, breadth, benchmark and sentiment from one packet.</p></article></section>
          <section class="panel source-explainer"><div class="eyebrow">How to use it</div><h2>Context for the market. Review for your trade.</h2><p>Use <strong>Trade review</strong> to record entries, exits and plan from a completed trade. Use Market context to understand the current wider market. The two are intentionally kept separate.</p><p class="boundary">This snapshot does not recreate an older market moment, calculate a trade outcome or recommend an action.</p></section>
          <details class="technical-details"><summary>Technical details for reviewers</summary><p>Endpoint references, fingerprints and any verified update comparison stay available here without filling the main workspace with implementation data.</p>${apiProof}<section class="evidence-grid"><article class="panel"><div class="eyebrow">Fact references</div><h2>Readable provenance</h2><ul>${factRows}</ul></article><article class="panel"><div class="eyebrow">Technical fingerprint</div><h2>Packet digest</h2><div class="digest">SHA-256 · ${escapeHtml(context.evidence.contentDigest)}</div><p class="boundary">The fingerprint identifies this normalized packet. It helps a reviewer compare deliveries; it does not assess the market or the trade.</p></article></section>${technicalSnapshotDelta}</details>
        </section>
      </div>
    </main>
    <footer>Data source: <a href="https://coinmarketcap.com/api/">CoinMarketCap API</a>. Profile: ${sourceProfile.label}. Delivery state: ${context.cache.state}; cache expires ${formatDate(context.cache.expiresAt)}.</footer>
    <script>${workspaceTabNavigationScript()}</script>
  </body>
</html>`;
}

export function renderCoinMarketCapResearchContextCardPage(
  card: CoinMarketCapResearchContextCard,
): string {
  const jsonUrl = createResearchContextCardUrl(card.observation);
  const dataUrl = createResearchContextCardDataUrl(card.observation);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo Evidence Workspace · Research Context Card</title>
    <style>${evidenceWorkspaceStyles()}</style>
  </head>
  <body>
    <header>
      <div>
        <div class="eyebrow">Keldavo · Evidence Workspace · Research Context Card</div>
        <h1>Scope recorded.<br />Conclusion withheld.</h1>
        <p class="lead">This review card keeps a verified CoinMarketCap fact packet beside one closed market observation. It makes the source, time and scope easy to inspect without turning them into a prediction or order.</p>
      </div>
      <div class="tag">Read-only · human review</div>
    </header>
    <main class="workspace" aria-label="Keldavo Research Context Card">
      <section class="evidence-grid">
        <article class="panel">
          <div class="eyebrow">Observation selected</div>
          <h2>${escapeHtml(card.observation.caseId)}</h2>
          <dl class="card-details">
            <div><dt>Provider</dt><dd>${escapeHtml(card.observation.provider)}</dd></div>
            <div><dt>Market</dt><dd>${escapeHtml(card.observation.marketType)}</dd></div>
            <div><dt>Instrument</dt><dd>${escapeHtml(card.observation.canonicalInstrument)}</dd></div>
            <div><dt>Interval</dt><dd>${escapeHtml(card.observation.interval)}</dd></div>
            <div><dt>Recorded time</dt><dd>${formatDate(card.observation.observedAt)}</dd></div>
            <div><dt>Time zone selected</dt><dd>${escapeHtml(card.observation.timeZone)}</dd></div>
            <div><dt>Observation status</dt><dd>Closed</dd></div>
          </dl>
        </article>
        <article class="panel">
          <div class="eyebrow">Context attached</div>
          <h2>CoinMarketCap facts</h2>
          <dl class="card-details">
            <div><dt>Source</dt><dd>${escapeHtml(card.marketContext.provider)}</dd></div>
            <div><dt>Facts included</dt><dd>${card.marketContext.facts.length}</dd></div>
            <div><dt>Retrieved</dt><dd>${formatDate(card.marketContext.sourceRetrievedAt)}</dd></div>
            <div><dt>Source update time</dt><dd>${formatDate(card.marketContext.responseStatusTimestamp)}</dd></div>
          </dl>
          <p class="boundary">${escapeHtml(card.temporalIntegrity.reason)}</p>
        </article>
      </section>
      <section class="evidence-grid card-integrity">
        <article class="panel"><div class="eyebrow">Context identity</div><h2>Fact packet fingerprint</h2><div class="digest">SHA-256 · ${escapeHtml(card.marketContext.evidenceDigest)}</div></article>
        <article class="panel"><div class="eyebrow">Card identity</div><h2>Review card fingerprint</h2><div class="digest">SHA-256 · ${escapeHtml(card.integrity.contentDigest)}</div><p class="boundary">This card records facts and scope only. It does not record an outcome, assess performance, recommend an action or enable execution.</p></article>
      </section>
      <section class="panel card-actions"><div><div class="eyebrow">Next review step</div><h2>Inspect the structured record</h2><p>This page has not saved or changed a research record. You can inspect the structured card in a readable data view, or open its raw JSON when integrating it with another tool. Retention remains a separate local workflow.</p></div><p class="action-link"><a href="${escapeHtml(dataUrl)}">View structured card <span aria-hidden="true">→</span></a><a class="secondary-action" href="${escapeHtml(jsonUrl)}">Open raw JSON</a><a class="secondary-action" href="/demo/evidence-canvas">Back to Evidence Workspace</a></p></section>
    </main>
    <footer>CoinMarketCap context is provider-distinct, time-bounded evidence for human review. It is not a historical alignment or trading recommendation.</footer>
  </body>
</html>`;
}

export function renderCoinMarketCapResearchContextCardDataPage(
  card: CoinMarketCapResearchContextCard,
): string {
  const jsonUrl = createResearchContextCardUrl(card.observation);
  const cardJson = escapeHtml(JSON.stringify(card, null, 2));
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Keldavo Evidence Workspace · Structured Card</title><style>${evidenceWorkspaceStyles()}</style></head>
  <body>
    <header><div><div class="eyebrow">Keldavo · Evidence Workspace · Structured card</div><h1>Data you can<br />inspect or reuse.</h1><p class="lead">This is the same read-only review card in a structured format. It keeps the source references, scope and fingerprints intact for inspection or integration.</p></div><div class="tag">Read-only · no retention</div></header>
    <main class="workspace" aria-label="Keldavo structured research context card">
      <section class="evidence-grid"><article class="panel"><div class="eyebrow">Card</div><h2>${escapeHtml(card.cardId)}</h2><p>Provider: <strong>${escapeHtml(card.observation.provider)}</strong></p><p>Instrument: <strong>${escapeHtml(card.observation.canonicalInstrument)}</strong></p><p>Recorded time: <strong>${formatDate(card.observation.observedAt)}</strong></p></article><article class="panel"><div class="eyebrow">How to read it</div><h2>Fields remain explicit</h2><p>The JSON below is deliberately complete: it exposes the fact references and integrity digests without exposing credentials, creating a trade instruction or retaining the card.</p><p class="boundary">A current CMC packet sits beside the observation; it does not make a historical reconstruction claim.</p></article></section>
      <section class="panel structured-data"><div class="eyebrow">Machine-readable JSON</div><h2>Structured review card</h2><pre>${cardJson}</pre><p class="action-link"><a href="${escapeHtml(jsonUrl)}">Open raw JSON <span aria-hidden="true">↗</span></a><a class="secondary-action" href="/demo/evidence-canvas">Back to Evidence Workspace</a></p></section>
    </main>
    <footer>Structured data is read-only evidence context for review. It is not a prediction, performance report or execution instruction.</footer>
  </body>
</html>`;
}

export function renderCoinMarketCapResearchContextEvidenceAuditPage(
  audit: CoinMarketCapResearchContextEvidenceLedgerAudit,
): string {
  const isEmpty = audit.state === "EMPTY";
  const headline = isEmpty
    ? "No cards retained<br />yet."
    : "Audit trail<br />verified.";
  const lead = isEmpty
    ? "The review workspace is working as read-only. A card appears here only after it is deliberately retained through the separate local workflow."
    : "This local record confirms the stored cards, their source references and their integrity fingerprints without exposing credentials or enabling browser writes.";
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Keldavo Evidence Workspace · Audit Trail</title><style>${evidenceWorkspaceStyles()}</style></head>
  <body>
    <header><div><div class="eyebrow">Keldavo · Evidence Workspace · Audit trail</div><h1>${headline}</h1><p class="lead">${lead}</p></div><div class="tag">Integrity ${escapeHtml(audit.integrity.status.toLowerCase())}</div></header>
    <main class="workspace" aria-label="Keldavo research context audit trail">
      <section class="metric-grid"><article class="panel metric"><div class="label">Cards retained</div><div class="value">${audit.coverage.storedCards}</div><div class="detail">Local, explicit retention only</div></article><article class="panel metric"><div class="label">Fact references</div><div class="value">${audit.coverage.sourceFactReferences}</div><div class="detail">Source references across retained cards</div></article><article class="panel metric"><div class="label">Provider scopes</div><div class="value">${audit.coverage.distinctProviderScopes}</div><div class="detail">Kept provider-specific</div></article><article class="panel metric"><div class="label">Integrity checks</div><div class="value">${audit.integrity.verifiedEntries}</div><div class="detail">Verified ledger entries</div></article></section>
      <section class="evidence-grid"><article class="panel"><div class="eyebrow">What this confirms</div><h2>Record integrity</h2><p>The audit checks that retained records still match their fingerprints. It is a factual record check, not a verdict on a strategy or market outcome.</p><p class="boundary">Risk remains unevaluated and execution is unavailable. This browser cannot add or change a retained record.</p></article><article class="panel"><div class="eyebrow">Current state</div><h2>${isEmpty ? "Ready when a record is retained" : "Records are available for review"}</h2><p>${isEmpty ? "There is nothing to audit yet. That is expected until a record is deliberately retained through the separate local workflow." : "The verified totals above summarize the retained evidence. The public demo keeps technical audit data out of the browsing experience."}</p><p class="action-link"><a href="/demo/evidence-canvas">Back to Evidence Workspace <span aria-hidden="true">→</span></a></p></article></section>
    </main>
    <footer>The audit verifies source and scope records only. It does not create a conclusion, recommendation or execution path.</footer>
  </body>
</html>`;
}

export function renderCoinMarketCapResearchContextCardInputErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Keldavo Evidence Workspace · Snapshot unavailable</title><style>${evidenceWorkspaceStyles()}</style></head>
  <body>
    <header><div><div class="eyebrow">Keldavo · Evidence Workspace</div><h1>Scope required<br />before facts attach.</h1><p class="lead">The card was not prepared. Provide a lowercase case identifier, one provider, market, instrument, 1m/5m/15m interval, a valid non-future UTC time, time zone and explicit closed-bar confirmation.</p></div><div class="tag">No external read made</div></header>
    <main class="workspace"><section class="empty-state"><div class="empty-mark">!</div><div><h2>Nothing was inferred or retained</h2><p>The requested snapshot could not be prepared. Return to the Evidence Canvas to inspect the current verified packet.</p><p class="action-link"><a href="/demo/evidence-canvas">Return to Market snapshot <span aria-hidden="true">←</span></a></p></div></section></main>
  </body>
</html>`;
}

export function renderCoinMarketCapMarketContextUnavailablePage(options?: {
  readonly sourceState?: "NOT_CONFIGURED" | "UNAVAILABLE";
}): string {
  const sourceIsUnavailable = options?.sourceState === "UNAVAILABLE";
  const sourceStatus = sourceIsUnavailable
    ? "Live source temporarily unavailable"
    : "Live source not configured";
  const headline = sourceIsUnavailable
    ? "Keep the boundary<br />when the source fails."
    : "Review the workflow<br />before the facts.";
  const lead = sourceIsUnavailable
    ? "Keldavo could not verify a current CoinMarketCap fact packet. It keeps the workspace reviewable, but presents no market fact, signal or recommendation."
    : "This local workspace shows how Keldavo makes market context reviewable without inventing a number, a signal or a recommendation.";
  const availabilityDetail = sourceIsUnavailable
    ? "The configured source did not return a packet that Keldavo could verify. Retry only after the server connection and credential configuration have been reviewed privately."
    : "When the server is configured, this panel will show separately sourced context for BTC, ETH, SOL, breadth and market-wide measures — each with its time, endpoint and cache status.";
  const availabilityBoundary = sourceIsUnavailable
    ? "No market fact is displayed while source verification is incomplete."
    : "No external request has been made in this preview. No live or simulated market fact is being shown.";
  const receiptDetail = sourceIsUnavailable
    ? "A receipt is intentionally withheld because Keldavo cannot verify the source packet. Credentials remain server-side and are never displayed in the workspace, packet or audit."
    : "It will be populated only from an authenticated CoinMarketCap response. Credentials remain server-side and are never displayed in the workspace, packet or audit.";
  const footer = sourceIsUnavailable
    ? "Source verification is unavailable: no CoinMarketCap market fact or credential is present in this workspace. Resolve the server-side configuration privately before retrying."
    : "Safe local preview: no CoinMarketCap request, market data or credential is present. Configure an authenticated source on the server to activate live evidence.";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo Evidence Workspace</title>
    <style>${evidenceWorkspaceStyles()}</style>
  </head>
  <body>
    <header>
      <div>
        <div class="eyebrow">Keldavo · Evidence Workspace</div>
        <h1>${headline}</h1>
        <p class="lead">${lead}</p>
      </div>
      <div class="tag">${sourceStatus}</div>
    </header>
    <main class="workspace" aria-label="Keldavo Evidence Workspace preview">
      <input class="tab-input" type="radio" name="workspace-tab" id="market-tab" checked aria-label="Market context" />
      <input class="tab-input" type="radio" name="workspace-tab" id="source-tab" aria-label="Source and freshness" />
      <div class="workspace-tabs" aria-label="Evidence Workspace sections">
        <label for="market-tab">Market context</label>
        <label for="source-tab">Source &amp; freshness</label>
      </div>
      <div class="workspace-panels">
        <section class="workspace-panel market-panel"><div class="panel-intro"><div><div class="eyebrow">Live source</div><h2>Facts are deliberately absent</h2></div><p>Keyless mode never contacts CoinMarketCap and never substitutes sample market values.</p></div><section class="empty-state"><div class="empty-mark">—</div><div><h2>Market context waits for a verified source</h2><p>${availabilityDetail}</p><p class="boundary">${availabilityBoundary}</p></div></section></section>
        <section class="workspace-panel source-panel"><div class="panel-intro"><div><div class="eyebrow">Source &amp; freshness</div><h2>Source details wait for a verified packet.</h2></div><p>When a source is configured, this is where its time, delivery state and reviewer details appear.</p></div><section class="scope-grid" aria-label="Source and freshness preview"><article><span>Data source</span><strong>Not configured</strong><p>No market request has been made in this safe preview.</p></article><article><span>Source time · UTC</span><strong>Unavailable</strong><p>A source time appears only with a verified packet.</p></article><article><span>Freshness</span><strong>No delivery yet</strong><p>Cache state is shown only after market facts are available.</p></article><article><span>Coverage</span><strong>Market-wide context</strong><p>BTC, ETH, SOL, breadth, benchmark and sentiment from one packet.</p></article></section><section class="panel source-explainer"><div class="eyebrow">How to use it</div><h2>Context for the market. Review for your trade.</h2><p>Use <strong>Trade review</strong> to record a completed trade. Market context remains separate, so it never turns a current snapshot into a judgement on a past trade.</p><p class="boundary">${receiptDetail}</p></section></section>
      </div>
    </main>
    <footer>${footer}</footer>
  </body>
</html>`;
}

function renderMarketPulse(context: CoinMarketCapMarketContext): string {
  const series = [
    {
      label: "BTC",
      value: findAssetChange(context, "BTC"),
    },
    {
      label: "ETH",
      value: findAssetChange(context, "ETH"),
    },
    {
      label: "SOL",
      value: findAssetChange(context, "SOL"),
    },
    {
      label: "CMC100",
      value: context.benchmark.percentChange24h,
    },
    {
      label: "Breadth",
      value: context.breadth.equalWeightedAverageChange24h,
    },
  ].map(({ label, value }) => ({
    label,
    value: Number.isFinite(value) ? value : 0,
  }));
  const scale = Math.max(1, ...series.map(({ value }) => Math.abs(value)));
  const bars = series
    .map(({ label, value }) => {
      const width = (Math.abs(value) / scale) * 50;
      const left = value >= 0 ? 50 : 50 - width;
      return `<div class="pulse-row"><span>${escapeHtml(label)}</span><div class="pulse-track" aria-hidden="true"><i class="pulse-zero"></i><i class="pulse-bar ${changeClass(value)}" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%"></i></div><strong class="${changeClass(value)}">${formatPercent(value)}</strong></div>`;
    })
    .join("\n");

  return `<section class="panel market-pulse" aria-label="24-hour market pulse chart"><div class="pulse-heading"><div><div class="eyebrow">Market pulse</div><h2>One packet, visualized</h2></div><p>Five 24-hour measures from the same verified CMC packet, with no additional API request.</p></div><div class="pulse-chart">${bars}</div></section>`;
}

function renderMarketContextLens(context: CoinMarketCapMarketContext): string {
  const benchmarkChange = context.benchmark.percentChange24h;
  const breadthChange = context.breadth.equalWeightedAverageChange24h;
  const alignment = describeMarketBreadthAlignment(
    benchmarkChange,
    breadthChange,
  );
  const marketPosition = scaleToPercentage(benchmarkChange);
  const breadthPosition = 100 - scaleToPercentage(breadthChange);
  const assetComparisons = ["BTC", "ETH", "SOL"]
    .map((symbol) => {
      const assetChange = findAssetChange(context, symbol);
      const relativeChange = assetChange - benchmarkChange;
      const relation =
        relativeChange > 0
          ? "above CMC100"
          : relativeChange < 0
            ? "below CMC100"
            : "matching CMC100";
      return `<article class="lens-asset"><span>${escapeHtml(symbol)} · 24h</span><strong class="${changeClass(assetChange)}">${formatPercent(assetChange)}</strong><small class="${changeClass(relativeChange)}">${formatSignedNumber(relativeChange)} pp ${relation}</small></article>`;
    })
    .join("\n");

  return `<section class="panel context-lens" aria-label="Market context lens"><div class="lens-heading"><div><div class="eyebrow">Evidence lens</div><h2>Is the market moving together?</h2></div><p>A one-glance view of market direction and participation, calculated only from the verified CMC packet already on this page.</p></div><div class="lens-layout"><section class="alignment-map" aria-label="CMC100 and top-100 breadth relationship"><div class="map-axis map-axis-top">Top-100 breadth · positive</div><div class="map-axis map-axis-bottom">Top-100 breadth · negative</div><div class="map-axis map-axis-left">CMC100 · negative</div><div class="map-axis map-axis-right">CMC100 · positive</div><i class="map-cross-horizontal" aria-hidden="true"></i><i class="map-cross-vertical" aria-hidden="true"></i><i class="map-point ${alignment.className}" style="left:${marketPosition.toFixed(2)}%;top:${breadthPosition.toFixed(2)}%" aria-hidden="true"></i><div class="map-caption"><strong>${escapeHtml(alignment.title)}</strong><span>CMC100 ${formatPercent(benchmarkChange)} · breadth ${formatPercent(breadthChange)}</span></div></section><section class="lens-summary"><div class="eyebrow">What the label means</div><h3>${escapeHtml(alignment.title)}</h3><p>${escapeHtml(alignment.description)}</p><p class="boundary">This describes two 24-hour facts from the same packet. It is not a forecast, a trade signal or a risk assessment.</p><p class="action-link"><a href="#source-freshness" data-workspace-tab="source-tab">Inspect source &amp; freshness <span aria-hidden="true">→</span></a></p></section></div><section class="lens-assets" aria-label="Asset movement relative to CMC100">${assetComparisons}</section></section>`;
}

function renderApiProof(context: CoinMarketCapMarketContext): string {
  const endpointCount = new Set(context.source.endpoints).size;
  const delivery =
    context.cache.state === "FRESH_FETCH"
      ? {
          label: "Live source response",
          detail: "Fetched from CoinMarketCap for this verified packet.",
        }
      : {
          label: "Verified cached delivery",
          detail:
            "The original source response is retained unchanged for the cache window.",
        };

  return `<section class="api-proof" aria-label="CoinMarketCap API proof">
    <div class="proof-intro"><div><div class="eyebrow">API proof</div><h2>One verified packet, made inspectable</h2></div><p>This view makes the real server-side API integration legible without exposing request headers, credentials or a wall of raw data.</p></div>
    <div class="proof-grid">
      <article><span>Source call set</span><strong>${endpointCount} CMC endpoints</strong><small>Assets, market-wide measures, sentiment, benchmark, regime and breadth.</small></article>
      <article><span>Response retained</span><strong>${context.evidence.facts.length} verifiable facts</strong><small>Each fact keeps its endpoint and observed time after typed normalization.</small></article>
      <article><span>Delivery state</span><strong>${delivery.label}</strong><small>${delivery.detail}</small></article>
      <article><span>Credential boundary</span><strong>Server-only</strong><small>No browser credential, request header or API key is included in this packet.</small></article>
    </div>
    <div class="proof-flow" aria-label="API evidence flow"><span>CMC API call set</span><i aria-hidden="true">→</i><span>Typed source facts</span><i aria-hidden="true">→</i><span>SHA-256 packet digest</span></div>
    <details class="proof-details"><summary>How this response stays reviewable</summary><ul><li><strong>Source:</strong> the server requests the named CMC endpoints and records their source timestamps.</li><li><strong>Normalization:</strong> Keldavo retains only the reviewed facts needed by the canvas, with their endpoint references.</li><li><strong>Integrity:</strong> the digest identifies this exact normalized packet; a cache delivery never pretends to be a new observation.</li><li><strong>Boundary:</strong> the packet describes market context only. It does not produce a signal, trade instruction or execution request.</li></ul></details>
  </section>`;
}

function describeMarketBreadthAlignment(
  benchmarkChange: number,
  breadthChange: number,
): {
  title: string;
  description: string;
  className: "positive" | "negative" | "neutral";
} {
  if (benchmarkChange > 0 && breadthChange > 0) {
    return {
      title: "Broad participation",
      description:
        "CMC100 and the equal-weighted top-100 breadth are both above zero over the same 24-hour window.",
      className: "positive",
    };
  }
  if (benchmarkChange < 0 && breadthChange < 0) {
    return {
      title: "Broad pullback",
      description:
        "CMC100 and the equal-weighted top-100 breadth are both below zero over the same 24-hour window.",
      className: "negative",
    };
  }
  if (benchmarkChange === 0 || breadthChange === 0) {
    return {
      title: "Balanced at the threshold",
      description:
        "At least one of the two 24-hour measures is exactly at the zero threshold, so the view does not force a directional label.",
      className: "neutral",
    };
  }
  return {
    title: "Uneven participation",
    description:
      "CMC100 and the equal-weighted top-100 breadth are on opposite sides of zero over the same 24-hour window.",
    className: "neutral",
  };
}

function scaleToPercentage(value: number): number {
  const scale = 12;
  return Math.max(8, Math.min(92, 50 + (value / scale) * 42));
}

function renderSnapshotComparison(
  comparison: CoinMarketCapMarketContextSnapshotComparison,
): string {
  if (comparison.state === "AWAITING_SECOND_VERIFIED_SNAPSHOT") {
    return `<section class="empty-state"><div class="empty-mark">Δ</div><div><div class="eyebrow">Evidence Delta started</div><h2>One verified packet is ready</h2><p>The server now holds ${comparison.session.retainedSnapshotCount} genuine CMC packet for this running session. A second, naturally later cache refresh will unlock a factual difference view. Keldavo does not invent an earlier value, count cached delivery as a new observation or request a packet just to fill this panel.</p><p class="boundary">Retention: process memory only. Historical reconstruction: not provided. Interpretation, risk and execution remain unavailable.</p><div class="snapshot-digest"><span>First packet</span><code>${escapeHtml(comparison.latest.evidenceDigest)}</code><time>${formatDate(comparison.latest.sourceRetrievedAt)}</time></div></div></section>`;
  }

  const reference = comparison.reference;
  const observationWindow = comparison.observationWindow;
  const metricChanges = comparison.metricChanges ?? [];
  const changedMetricCount = metricChanges.filter(
    (change) => change.absoluteChange !== 0,
  ).length;
  const metricRows = metricChanges
    .map(
      (change) =>
        `<article class="snapshot-metric"><div><span>${snapshotMetricLabel(change.metricId)}</span><strong>${formatSnapshotMetricValue(change, change.latestValue)}</strong></div><div><span>Earlier packet</span><strong>${formatSnapshotMetricValue(change, change.referenceValue)}</strong></div><div><span>Observed difference</span><strong class="${changeClass(change.absoluteChange)}">${formatSnapshotMetricDifference(change)}</strong>${change.relativeChangePercent === undefined ? "" : `<small>${formatPercent(change.relativeChangePercent)} relative to earlier value</small>`}</div></article>`,
    )
    .join("\n");

  return `<section class="snapshot-comparison" aria-label="CoinMarketCap Evidence Delta"><section class="evidence-delta-flow" aria-label="Verified packet timeline"><article><div class="eyebrow">01 · Reference packet</div><strong>${formatDate(reference?.sourceRetrievedAt ?? comparison.latest.sourceRetrievedAt)}</strong><span>CMC status ${formatDate(reference?.responseStatusTimestamp ?? comparison.latest.responseStatusTimestamp)}</span></article><div class="delta-window"><span aria-hidden="true">→</span><strong>${observationWindow === undefined ? "Verified packets" : formatDuration(observationWindow.elapsedSeconds)}</strong><small>${changedMetricCount} of ${metricChanges.length} displayed facts changed</small></div><article><div class="eyebrow">02 · Latest packet</div><strong>${formatDate(comparison.latest.sourceRetrievedAt)}</strong><span>CMC status ${formatDate(comparison.latest.responseStatusTimestamp)}</span></article></section><section class="snapshot-packets"><article class="panel"><div class="eyebrow">Reference identity</div><div class="snapshot-digest"><span>Evidence digest</span><code>${escapeHtml(reference?.evidenceDigest ?? comparison.latest.evidenceDigest)}</code></div></article><article class="panel"><div class="eyebrow">Latest identity</div><div class="snapshot-digest"><span>Evidence digest</span><code>${escapeHtml(comparison.latest.evidenceDigest)}</code></div></article></section><section class="panel snapshot-results"><div class="eyebrow">Evidence Delta ledger</div><h2>Factual differences, held separate</h2><p>Each number is the latest normalized CMC fact minus the corresponding fact in the verified reference packet. Colours communicate mathematical sign only; they do not evaluate the market or propose an action.</p><div class="snapshot-metrics">${metricRows}</div><p class="boundary">The server retained ${comparison.session.retainedSnapshotCount} session packets in process memory. This panel makes no additional CMC API request, persists no snapshot and cannot reconstruct values before the reference packet.</p></section></section>`;
}

function snapshotMetricLabel(
  metricId: CoinMarketCapMarketContextSnapshotMetricChange["metricId"],
): string {
  const labels: Record<
    CoinMarketCapMarketContextSnapshotMetricChange["metricId"],
    string
  > = {
    BTC_USD_QUOTE: "BTC quote · USD",
    ETH_USD_QUOTE: "ETH quote · USD",
    SOL_USD_QUOTE: "SOL quote · USD",
    TOTAL_MARKET_CAP_USD: "Total market cap · USD",
    CMC100_INDEX: "CMC100 index",
    FEAR_AND_GREED_INDEX: "Fear & Greed index",
    ALTCOIN_SEASON_INDEX: "Altcoin Season index",
    TOP_100_ADVANCING_ASSET_COUNT: "Top-100 advancing assets",
    TOP_100_DECLINING_ASSET_COUNT: "Top-100 declining assets",
    TOP_100_EQUAL_WEIGHTED_CHANGE_24H: "Top-100 equal-weighted 24h change",
  };
  return labels[metricId];
}

function formatSnapshotMetricValue(
  change: CoinMarketCapMarketContextSnapshotMetricChange,
  value: number,
): string {
  if (change.unit === "USD") {
    return change.metricId === "TOTAL_MARKET_CAP_USD"
      ? formatUsdCompact(value)
      : formatUsd(value);
  }
  if (change.unit === "PERCENTAGE_POINTS") {
    return formatPercent(value);
  }
  return formatNumber(value);
}

function formatSnapshotMetricDifference(
  change: CoinMarketCapMarketContextSnapshotMetricChange,
): string {
  if (change.unit === "USD") {
    return change.metricId === "TOTAL_MARKET_CAP_USD"
      ? formatUsdCompact(change.absoluteChange)
      : formatUsd(change.absoluteChange);
  }
  if (change.unit === "PERCENTAGE_POINTS") {
    return `${formatSignedNumber(change.absoluteChange)} pp`;
  }
  return formatSignedNumber(change.absoluteChange);
}

function formatSignedNumber(value: number): string {
  return `${value > 0 ? "+" : ""}${formatNumber(value)}`;
}

function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds} seconds`;
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"} ${minutes % 60} minutes`;
}

function findAssetChange(
  context: CoinMarketCapMarketContext,
  symbol: string,
): number {
  return (
    context.assets.find((asset) => asset.symbol === symbol)?.quote
      .percentChange24h ?? 0
  );
}

function workspaceTabNavigationScript(): string {
  return `(() => {
    const sourceTriggers = document.querySelectorAll('[data-workspace-tab="source-tab"]');
    const sourceTab = document.getElementById('source-tab');
    const sourcePanel = document.getElementById('source-freshness');
    if (sourceTriggers.length === 0 || !(sourceTab instanceof HTMLInputElement) || !(sourcePanel instanceof HTMLElement)) return;

    function openSource(options) {
      sourceTab.checked = true;
      if (options.focus) {
        requestAnimationFrame(() => sourcePanel.focus());
      }
    }

    sourceTriggers.forEach((sourceTrigger) => {
      if (!(sourceTrigger instanceof HTMLAnchorElement)) return;
      sourceTrigger.addEventListener('click', (event) => {
        event.preventDefault();
        history.replaceState(undefined, '', '#source-freshness');
        openSource({ focus: true });
      });
    });

    if (location.hash === '#source-freshness') {
      openSource({ focus: false });
    }
  })();`;
}

function researchScopeFormScript(): string {
  return `(() => {
    const form = document.querySelector('[data-scope-form]');
    if (!(form instanceof HTMLFormElement)) return;
    const provider = form.querySelector('[data-provider]');
    const marketType = form.querySelector('[data-market-type]');
    const marketTypeLabel = form.querySelector('[data-market-type-label]');
    const marketLabel = form.querySelector('[data-market-label]');
    const instrument = form.querySelector('[data-instrument]');
    const interval = form.querySelector('[name="interval"]');
    const timeZone = form.querySelector('[data-time-zone]');
    const timeZoneStatus = form.querySelector('[data-time-zone-status]');
    const observedLocal = form.querySelector('[data-observed-local]');
    const observedAt = form.querySelector('[data-observed-at]');
    const observedUtc = form.querySelector('[data-observed-utc]');
    const caseId = form.querySelector('[data-case-id]');
    const caseIdInput = form.querySelector('[data-case-id-input]');
    if (!(provider instanceof HTMLSelectElement) || !(marketType instanceof HTMLInputElement) || !(marketTypeLabel instanceof HTMLInputElement) || !(marketLabel instanceof HTMLElement) || !(instrument instanceof HTMLSelectElement) || !(interval instanceof HTMLSelectElement) || !(timeZone instanceof HTMLSelectElement) || !(timeZoneStatus instanceof HTMLElement) || !(observedLocal instanceof HTMLInputElement) || !(observedAt instanceof HTMLInputElement) || !(observedUtc instanceof HTMLInputElement) || !(caseId instanceof HTMLElement) || !(caseIdInput instanceof HTMLInputElement)) return;

    function providerScope() {
      return provider.value === 'HYPERLIQUID'
        ? { marketType: 'PERPETUAL', label: 'Hyperliquid · perpetual', casePart: 'hyperliquid' }
        : { marketType: 'SPOT', label: 'Bitstamp · spot', casePart: 'bitstamp' };
    }

    function supportedTimeZones() {
      const fallback = ['UTC', 'Europe/Rome', 'Europe/London', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'];
      return typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : fallback;
    }

    function deviceTimeZone() {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return detected && isTimeZone(detected) ? detected : 'UTC';
    }

    function isTimeZone(value) {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
        return true;
      } catch {
        return false;
      }
    }

    function populateTimeZones() {
      const detected = deviceTimeZone();
      const values = Array.from(new Set([detected, 'UTC', ...supportedTimeZones()]));
      timeZone.replaceChildren(...values.map((value) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value === detected ? value + ' · detected on this device' : value;
        return option;
      }));
      timeZone.value = detected;
      timeZoneStatus.textContent = 'Detected on this device: ' + detected + '. You can select another IANA time zone.';
    }

    function zonedParts(date, zone) {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
      return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
    }

    function localDateTimeForZone(date, zone) {
      const parts = zonedParts(date, zone);
      return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
    }

    function zonedDateTimeToUtc(value, zone) {
      const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$/u.exec(value);
      if (match === null) return undefined;
      const requested = { year: match[1], month: match[2], day: match[3], hour: match[4], minute: match[5], second: '00' };
      const nominal = Date.UTC(Number(requested.year), Number(requested.month) - 1, Number(requested.day), Number(requested.hour), Number(requested.minute), 0);
      let candidate = nominal;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const observed = zonedParts(new Date(candidate), zone);
        const observedAsUtc = Date.UTC(Number(observed.year), Number(observed.month) - 1, Number(observed.day), Number(observed.hour), Number(observed.minute), Number(observed.second));
        candidate += nominal - observedAsUtc;
      }
      const resolved = zonedParts(new Date(candidate), zone);
      if (Object.keys(requested).some((key) => resolved[key] !== requested[key])) return undefined;
      const matchingInstants = new Set();
      for (let minutes = -120; minutes <= 120; minutes += 15) {
        const alternate = candidate + minutes * 60_000;
        const alternateParts = zonedParts(new Date(alternate), zone);
        if (Object.keys(requested).every((key) => alternateParts[key] === requested[key])) matchingInstants.add(alternate);
      }
      return matchingInstants.size === 1 ? new Date(candidate).toISOString() : undefined;
    }

    function currentObservationUtc() {
      if (observedLocal.value === '') return undefined;
      return zonedDateTimeToUtc(observedLocal.value, timeZone.value);
    }

    function update() {
      const scope = providerScope();
      const utc = currentObservationUtc();
      const asset = instrument.value.split('/')[0].toLowerCase();
      const timestampPart = utc === undefined ? undefined : utc.replace(/[-:.TZ]/g, '').slice(0, 12);
      const generatedCaseId = timestampPart === undefined ? undefined : asset + '-' + scope.casePart + '-' + timestampPart + '-' + interval.value;
      marketType.value = scope.marketType;
      marketTypeLabel.value = scope.marketType === 'SPOT' ? 'Spot' : 'Perpetual';
      marketLabel.textContent = scope.label;
      observedLocal.max = localDateTimeForZone(new Date(), timeZone.value);
      observedAt.value = utc ?? '';
      observedUtc.value = utc ?? 'Choose a closed-bar time';
      caseIdInput.value = generatedCaseId ?? '';
      caseId.textContent = generatedCaseId ?? 'Choose a closed observation to generate the case identifier.';
    }

    provider.addEventListener('change', update);
    instrument.addEventListener('change', update);
    interval.addEventListener('change', update);
    timeZone.addEventListener('change', update);
    observedLocal.addEventListener('input', update);
    form.addEventListener('submit', (event) => {
      update();
      if (caseIdInput.value === '' || observedAt.value === '') {
        event.preventDefault();
        observedLocal.setCustomValidity('Choose an already-closed time that exists unambiguously in the selected time zone. Future times are not eligible.');
        observedLocal.reportValidity();
        observedLocal.setCustomValidity('');
      }
    });
    populateTimeZones();
    update();
  })();`;
}

function evidenceWorkspaceStyles(): string {
  return `
    :root { color-scheme:dark; font-family:Inter,ui-sans-serif,system-ui,sans-serif; background:linear-gradient(180deg,#080b0a 0%,#030504 43%,#000 100%); background-attachment:fixed; color:#e8f6ef; }
    * { box-sizing:border-box; }
    body { max-width:1280px; min-height:100vh; margin:0 auto; padding:48px 24px 72px; }
    header { display:grid; grid-template-columns:1fr auto; gap:24px; align-items:start; margin-bottom:30px; }
    h1 { max-width:13ch; margin:8px 0 12px; font-size:clamp(2.15rem,5vw,3.9rem); line-height:.98; letter-spacing:-.055em; }
    h2 { margin:8px 0 14px; font-size:1.25rem; } h2 span { color:#a7c9b8; font-size:.92rem; font-weight:500; }
    .eyebrow,.tag { color:#3da875; font-size:.72rem; font-weight:750; letter-spacing:.12em; text-transform:uppercase; }
    .lead { max-width:62ch; margin:0; color:#c5dfd2; font-size:1.05rem; line-height:1.55; }
    .tag { align-self:start; border:1px solid #1f5e42; border-radius:999px; background:#041b12; padding:9px 12px; white-space:nowrap; }
    .workspace { position:relative; }
    .tab-input { position:absolute; width:1px; height:1px; opacity:0; }
    .workspace-tabs { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:0 0 22px; border-bottom:1px solid #173d2c; padding-bottom:12px; }
    .workspace-tabs label { cursor:pointer; border:1px solid transparent; border-radius:10px; padding:11px 12px; color:#94b5a4; font-size:.84rem; font-weight:700; text-align:center; }
    .workspace-tabs label:hover { background:rgba(25,76,53,.32); color:#d8ede1; }
    .tab-input:focus-visible ~ .workspace-tabs label { outline:2px solid transparent; outline-offset:2px; }
    #market-tab:checked ~ .workspace-tabs label[for="market-tab"], #source-tab:checked ~ .workspace-tabs label[for="source-tab"] { border-color:#287151; background:#07321f; color:#dff5e8; box-shadow:inset 0 -2px #3da875; }
    .workspace-panel { display:none; } #market-tab:checked ~ .workspace-panels .market-panel, #source-tab:checked ~ .workspace-panels .source-panel { display:block; }
    .panel-intro { display:flex; align-items:end; justify-content:space-between; gap:24px; margin:0 0 22px; } .panel-intro h2 { margin-bottom:0; } .panel-intro p { max-width:52ch; margin:0; color:#aac7b8; font-size:.91rem; line-height:1.5; }
    .chain,.metric-grid,.assets,.evidence-grid,.scope-grid { display:grid; gap:14px; }
    .chain { grid-template-columns:repeat(3,1fr); margin:0 0 14px; }
    .chain-step,.panel,.asset-card,.scope-grid article,.empty-state { border:1px solid #1c4d37; border-radius:16px; background:#070b09; box-shadow:0 12px 30px rgba(0,0,0,.25); }
    .chain-step:first-child,.asset-card:first-child { background:radial-gradient(circle at 100% 0,rgba(27,151,99,.15),transparent 44%),#070b09; }
    .chain-step { position:relative; min-height:120px; padding:19px; } .chain-step:not(:last-child)::after { content:"→"; position:absolute; z-index:2; right:-17px; top:42px; color:#3da875; font-size:1.5rem; font-weight:900; }
    .chain-step strong { display:block; margin:7px 0; font-size:1.05rem; } .chain-step p,.panel p,.asset-card p,.scope-grid p { margin:0; color:#b8d6c7; font-size:.91rem; line-height:1.48; }
    .assets { grid-template-columns:repeat(3,1fr); } .asset-card { padding:20px; }
    .price { margin-bottom:16px; font-size:2rem; font-weight:760; letter-spacing:-.04em; }
    dl { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; margin:0; } dl div { border-top:1px solid #1c4d37; padding-top:8px; } dt { color:#a3c4b4; font-size:.73rem; } dd { margin:2px 0 0; font-weight:650; } .positive { color:#67c998; } .negative { color:#ff909d; } .neutral { color:#d5e9df; }
    .as-of { margin:16px 0 0; color:#8fac9d; font-size:.75rem; }
    .context-lens { margin:14px 0; padding:22px; overflow:hidden; } .lens-heading { display:flex; align-items:end; justify-content:space-between; gap:18px; margin-bottom:18px; } .lens-heading h2 { margin-bottom:0; } .lens-heading p { max-width:51ch; margin:0; color:#aac7b8; font-size:.83rem; line-height:1.45; text-align:right; } .lens-layout { display:grid; grid-template-columns:1.05fr .95fr; gap:14px; } .alignment-map { position:relative; min-height:238px; overflow:hidden; border:1px solid #1c4d37; border-radius:13px; background:linear-gradient(135deg,rgba(146,62,75,.13),rgba(4,27,17,.92) 47%,rgba(44,132,91,.17)); } .map-cross-horizontal,.map-cross-vertical { position:absolute; background:#2a5b45; opacity:.85; } .map-cross-horizontal { top:50%; right:0; left:0; height:1px; } .map-cross-vertical { top:0; bottom:0; left:50%; width:1px; } .map-axis { position:absolute; z-index:2; color:#8eb09e; font-size:.68rem; font-weight:760; letter-spacing:.04em; text-transform:uppercase; } .map-axis-top { top:12px; left:14px; } .map-axis-bottom { bottom:12px; left:14px; } .map-axis-left { bottom:12px; right:14px; } .map-axis-right { top:12px; right:14px; } .map-point { position:absolute; z-index:3; width:18px; height:18px; border:4px solid #e8f6ef; border-radius:50%; box-shadow:0 0 0 7px rgba(232,246,239,.08),0 0 25px currentColor; transform:translate(-50%,-50%); } .map-point.positive { color:#63c894; background:#43b982; } .map-point.negative { color:#ff909d; background:#db6879; } .map-point.neutral { color:#d8a94c; background:#d8a94c; } .map-caption { position:absolute; z-index:2; right:14px; bottom:38px; left:14px; display:grid; gap:4px; border:1px solid #276548; border-radius:10px; background:rgba(2,15,9,.78); padding:11px 12px; backdrop-filter:blur(8px); } .map-caption strong { color:#dff5e8; font-size:.9rem; } .map-caption span { color:#a9cbbb; font-size:.76rem; } .lens-summary { border:1px solid #1c4d37; border-radius:13px; background:#041b11; padding:19px; } .lens-summary h3 { margin:7px 0 9px; font-size:1.25rem; } .lens-summary p { margin:0; color:#b8d6c7; font-size:.9rem; line-height:1.5; } .lens-summary .action-link { margin-bottom:0; } .lens-assets { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:14px; } .lens-asset { display:grid; gap:5px; border:1px solid #1c4d37; border-radius:11px; background:#041b11; padding:13px; } .lens-asset span { color:#8eb09e; font-size:.69rem; font-weight:750; letter-spacing:.06em; text-transform:uppercase; } .lens-asset strong { font-size:1.05rem; } .lens-asset small { font-size:.73rem; }
    .market-pulse { margin:14px 0; padding:22px; } .pulse-heading { display:flex; align-items:end; justify-content:space-between; gap:18px; margin-bottom:18px; } .pulse-heading h2 { margin-bottom:0; } .pulse-heading p { max-width:48ch; margin:0; color:#aac7b8; font-size:.83rem; line-height:1.45; text-align:right; } .pulse-chart { display:grid; gap:12px; } .pulse-row { display:grid; grid-template-columns:88px 1fr 76px; align-items:center; gap:12px; } .pulse-row > span { color:#c8e3d4; font-size:.79rem; font-weight:760; } .pulse-row strong { text-align:right; font-size:.79rem; } .pulse-track { position:relative; height:12px; overflow:hidden; border-radius:999px; background:#041d12; } .pulse-zero { position:absolute; z-index:1; top:0; bottom:0; left:50%; width:1px; background:#4a7861; } .pulse-bar { position:absolute; top:2px; bottom:2px; border-radius:999px; } .pulse-bar.positive { background:#43b982; } .pulse-bar.negative { background:#db6879; } .pulse-bar.neutral { background:#9bb6a7; }
    .metric-grid { grid-template-columns:repeat(4,1fr); margin:14px 0; } .metric { padding:18px; background:radial-gradient(circle at 100% 0,rgba(27,151,99,.13),transparent 46%),#070b09; } .metric .label { color:#a7c9b8; font-size:.76rem; } .metric .value { margin:7px 0; font-size:1.55rem; font-weight:730; letter-spacing:-.035em; } .metric .detail { color:#85aa99; font-size:.76rem; }
    .evidence-grid { grid-template-columns:1.15fr .85fr; margin-top:14px; } .panel { padding:22px; } .panel h2 { margin-top:0; }
    ul { margin:16px 0 0; padding:0; list-style:none; } li { display:grid; grid-template-columns:1.15fr 1.5fr 1.1fr; align-items:center; gap:8px; border-top:1px solid #1c4d37; padding:11px 0; font-size:.78rem; } code { color:#62c996; overflow-wrap:anywhere; } time { color:#a7c9b8; text-align:right; }
    .digest { border-radius:8px; background:#020f09; padding:12px; color:#c5ded1; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.77rem; line-height:1.45; word-break:break-all; } .api-proof { margin-top:14px; padding:22px; border:1px solid #287654; border-radius:16px; background:linear-gradient(125deg,rgba(8,55,37,.86),rgba(2,19,12,.92)); } .proof-intro { display:flex; align-items:end; justify-content:space-between; gap:20px; } .proof-intro h2 { margin:4px 0 0; } .proof-intro p { max-width:52ch; margin:0; color:#b8d6c7; font-size:.89rem; line-height:1.48; } .proof-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin-top:18px; } .proof-grid article { display:grid; align-content:start; gap:7px; min-height:126px; padding:14px; border:1px solid #225d44; border-radius:12px; background:rgba(2,18,11,.68); } .proof-grid span { color:#84caaa; font-size:.68rem; font-weight:800; letter-spacing:.09em; text-transform:uppercase; } .proof-grid strong { color:#e4f8ec; font-size:.96rem; line-height:1.28; } .proof-grid small { color:#a6c9b8; font-size:.75rem; line-height:1.42; } .proof-flow { display:flex; align-items:center; justify-content:center; gap:12px; margin-top:14px; padding:12px; border:1px dashed #317d5a; border-radius:12px; background:rgba(1,12,7,.34); color:#d5efe0; font-size:.8rem; font-weight:750; text-align:center; } .proof-flow i { color:#62d8a0; font-size:1rem; font-style:normal; } .proof-details { margin-top:14px; border-top:1px solid #245b42; } .proof-details summary { padding-top:14px; color:#d6f1e1; font-size:.84rem; font-weight:800; cursor:pointer; } .proof-details ul { display:grid; gap:8px; margin:12px 0 0; padding:0; list-style:none; } .proof-details li { color:#afcfbf; font-size:.8rem; line-height:1.45; } .proof-details li::before { color:#63d8a1; content:"✓"; margin-right:8px; } .proof-details strong { color:#e4f8ec; }
    .snapshot-comparison { display:grid; gap:14px; } .evidence-delta-flow { display:grid; grid-template-columns:1fr 180px 1fr; align-items:stretch; gap:12px; border:1px solid #1d553c; border-radius:16px; background:linear-gradient(105deg,rgba(6,41,27,.95),rgba(3,19,12,.95) 47%,rgba(5,36,24,.95)); padding:14px; } .evidence-delta-flow article { display:grid; gap:7px; border:1px solid #245b42; border-radius:12px; background:rgba(2,16,10,.78); padding:15px; } .evidence-delta-flow article strong { color:#e2f4e9; font-size:.93rem; line-height:1.35; } .evidence-delta-flow article span { color:#91b6a2; font-size:.73rem; line-height:1.4; } .delta-window { display:grid; place-content:center; gap:4px; border:1px dashed #327e5b; border-radius:12px; padding:12px; text-align:center; } .delta-window > span { color:#55bd88; font-size:1.5rem; font-weight:850; } .delta-window strong { color:#dff5e8; font-size:.85rem; } .delta-window small { color:#91b6a2; font-size:.69rem; line-height:1.35; } .snapshot-packets { display:grid; grid-template-columns:repeat(2,1fr); gap:14px; } .snapshot-packets .panel { padding:20px; } .snapshot-packets h2 { font-size:1rem; } .snapshot-digest { display:grid; gap:6px; margin-top:12px; } .snapshot-digest span { color:#8eb09e; font-size:.72rem; font-weight:750; letter-spacing:.08em; text-transform:uppercase; } .snapshot-digest code { display:block; border-radius:8px; background:#020f09; padding:10px; color:#c5ded1; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.7rem; line-height:1.4; overflow-wrap:anywhere; } .snapshot-digest time { color:#8eb09e; font-size:.74rem; text-align:left; } .snapshot-results { margin:0; } .snapshot-results > p { max-width:72ch; } .snapshot-metrics { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-top:18px; } .snapshot-metric { display:grid; grid-template-columns:1fr 1fr 1.18fr; gap:9px; border:1px solid #1c4d37; border-radius:11px; background:#041b11; padding:13px; } .snapshot-metric > div { display:grid; gap:5px; min-width:0; } .snapshot-metric span { color:#8eb09e; font-size:.69rem; line-height:1.25; } .snapshot-metric strong { color:#dff5e8; font-size:.82rem; overflow-wrap:anywhere; } .snapshot-metric small { color:#8eb09e; font-size:.67rem; line-height:1.3; }
    .boundary { margin-top:16px !important; border-left:3px solid #d8a94c; padding-left:14px; color:#ddcfaa !important; }
    .scope-grid { grid-template-columns:repeat(4,1fr); margin-top:14px; } .scope-grid article { padding:20px; } .scope-grid span { display:block; margin-bottom:8px; color:#3da875; font-size:.72rem; font-weight:750; letter-spacing:.12em; text-transform:uppercase; } .scope-grid strong { display:block; margin-bottom:8px; font-size:1rem; }
    .source-explainer { margin-top:14px; } .technical-details { margin-top:14px; border:1px solid #245b42; border-radius:14px; background:#04150d; padding:0 18px 18px; } .technical-details summary { cursor:pointer; padding:17px 0; color:#dff5e8; font-size:.92rem; font-weight:800; } .technical-details > p { max-width:70ch; margin:0; color:#aac7b8; font-size:.86rem; line-height:1.5; }
    .scope-form { margin-top:14px; border:1px solid #287151; border-radius:16px; background:#070b09; padding:22px; } .form-intro { display:flex; align-items:end; justify-content:space-between; gap:24px; margin-bottom:20px; } .form-intro h2 { margin-bottom:0; } .form-intro p { max-width:52ch; margin:0; color:#aac7b8; font-size:.91rem; line-height:1.5; } .scope-auto-card { display:grid; grid-template-columns:1.2fr .8fr; gap:14px; margin:0 0 18px; } .scope-auto-card > div { border:1px solid #1e593f; border-radius:12px; background:#050907; padding:14px; } .scope-auto-card strong { display:block; margin:7px 0 5px; color:#dff5e8; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:.84rem; overflow-wrap:anywhere; } .scope-auto-card p,.field-hint { margin:0; color:#8eb09e; font-size:.75rem; font-weight:500; line-height:1.42; } .form-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:13px; } .form-grid label,.confirmation { display:grid; gap:7px; color:#b9d6c8; font-size:.79rem; font-weight:750; } input,select { width:100%; border:1px solid #245b42; border-radius:9px; background:#03170e; color:#e8f6ef; padding:10px 11px; font:inherit; } input[readonly] { color:#b5d2c2; background:#041b11; } input::placeholder { color:#729684; } input:focus,select:focus { outline:2px solid #3da875; outline-offset:1px; } .confirmation { display:flex; align-items:center; margin:16px 0; font-weight:600; } .confirmation input { width:16px; height:16px; accent-color:#3da875; } button { cursor:pointer; border:1px solid #63c894; border-radius:10px; background:#3da875; color:#02120b; padding:12px 15px; font:inherit; font-size:.9rem; font-weight:850; } button:hover { background:#55bd88; } .card-details { grid-template-columns:repeat(2,1fr); } .card-details dd { overflow-wrap:anywhere; } .card-integrity { margin-top:14px; } .card-actions { display:flex; align-items:end; justify-content:space-between; gap:24px; margin-top:14px; } .card-actions > div { max-width:62ch; } .card-actions h2 { margin-bottom:8px; } .card-actions .action-link { display:flex; flex-wrap:wrap; gap:9px; margin:0 !important; } .secondary-action { display:inline-block; border:1px solid #245b42; border-radius:9px; background:#03170e; padding:10px 12px; color:#c8e3d4; font-size:.86rem; font-weight:800; text-decoration:none; }
    .action-link { margin-top:20px !important; } a { color:#62c996; } .action-link a { display:inline-block; border:1px solid #287151; border-radius:9px; background:#07321f; padding:10px 12px; color:#dff5e8; font-size:.86rem; font-weight:800; text-decoration:none; } .action-link a:hover { background:#0a442b; } .structured-data { margin-top:14px; } .structured-data pre { max-height:620px; margin:16px 0 0; overflow:auto; border:1px solid #1c4d37; border-radius:12px; background:#020f09; padding:16px; color:#c5ded1; font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace; white-space:pre-wrap; overflow-wrap:anywhere; }
    .empty-state { display:grid; grid-template-columns:auto 1fr; gap:20px; padding:28px; } .empty-state h2 { margin-top:0; } .empty-mark { display:grid; place-items:center; width:42px; height:42px; border:1px solid #287151; border-radius:50%; color:#3da875; font-size:1.35rem; font-weight:800; }
    footer { margin-top:28px; color:#78978a; font-size:.78rem; } footer a { color:#62c996; }
    @media (max-width:820px) { body { padding:32px 18px 56px; } header,.panel-intro,.form-intro,.pulse-heading,.lens-heading,.card-actions,.proof-intro { grid-template-columns:1fr; display:grid; } header > div { min-width:0; } .workspace-tabs,.chain,.assets,.metric-grid,.evidence-grid,.scope-grid,.scope-auto-card,.form-grid,.card-details,.snapshot-packets,.snapshot-metrics,.lens-layout,.lens-assets,.evidence-delta-flow,.proof-grid { grid-template-columns:1fr; } .workspace-tabs { border-bottom:0; padding-bottom:0; } .proof-flow { align-items:stretch; flex-direction:column; } .snapshot-metric { grid-template-columns:1fr; } .chain-step:not(:last-child)::after { content:"↓"; top:auto; right:50%; bottom:-22px; } .pulse-heading p,.lens-heading p { text-align:left; } li { grid-template-columns:1fr; } time { text-align:left; } .tag { justify-self:start; max-width:100%; white-space:normal; text-align:center; } }
  `;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 10 ? 4 : 2,
  }).format(value);
}

function formatUsdCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number): string {
  return `${value > 0 ? "+" : ""}${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)}%`;
}

function formatLevelPercent(value: number): string {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)}%`;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    value,
  );
}

function formatDate(value: string): string {
  return (
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(new Date(value)) + " UTC"
  );
}

function changeClass(value: number): "positive" | "negative" | "neutral" {
  return value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
}

function describeSourceProfile(
  profile: CoinMarketCapMarketContext["source"]["evidenceProfile"],
): { label: string; title: string; description: string } {
  if (profile === "AUTHENTICATED_CMC_EVIDENCE") {
    return {
      label: "Authenticated API · live evidence",
      title: "Authenticated CoinMarketCap API",
      description:
        "Six CMC endpoints fetched by the server; the credential never leaves the server.",
    };
  }
  return {
    label: "Local preview · not a hackathon demonstration",
    title: "CoinMarketCap API local preview",
    description:
      "Six CMC endpoints in no-key mode, useful for development but not presented as submission evidence.",
  };
}

function createResearchContextCardUrl(
  observation: CoinMarketCapResearchContextCard["observation"],
): string {
  const query = new URLSearchParams({
    caseId: observation.caseId,
    provider: observation.provider,
    marketType: observation.marketType,
    canonicalInstrument: observation.canonicalInstrument,
    interval: observation.interval,
    observedAt: observation.observedAt,
    timeZone: observation.timeZone,
    closedBarOnly: "true",
  });
  return `/v1/market-context/coinmarketcap/research-card?${query.toString()}`;
}

function createResearchContextCardDataUrl(
  observation: CoinMarketCapResearchContextCard["observation"],
): string {
  const query = new URLSearchParams({
    caseId: observation.caseId,
    provider: observation.provider,
    marketType: observation.marketType,
    canonicalInstrument: observation.canonicalInstrument,
    interval: observation.interval,
    observedAt: observation.observedAt,
    timeZone: observation.timeZone,
    closedBarOnly: "true",
  });
  return `/demo/evidence-card/data?${query.toString()}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
