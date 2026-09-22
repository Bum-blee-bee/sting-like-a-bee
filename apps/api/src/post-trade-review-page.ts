export function renderPostTradeReviewFormPage(
  input: {
    readonly error?: string;
    readonly turnstileSiteKey?: string;
    readonly editReviewId?: string;
  } = {},
): string {
  const error =
    input.error === undefined
      ? ""
      : `<p class="error" role="alert">${escapeHtml(input.error)}</p>`;
  const turnstileSiteKey = input.turnstileSiteKey?.trim();
  const requestedEditReviewId = input.editReviewId?.trim() ?? "";
  const editReviewId = /^[a-z0-9-]{1,240}$/i.test(requestedEditReviewId)
    ? requestedEditReviewId
    : "";
  const turnstileScript =
    turnstileSiteKey === undefined || turnstileSiteKey === ""
      ? ""
      : `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;
  const humanCheck =
    turnstileSiteKey === undefined || turnstileSiteKey === ""
      ? ""
      : `<section class="human-check" aria-label="Human verification"><div><strong>Quick human check</strong><p>This helps protect public evidence requests from automated traffic. It does not inspect your trade details. After verification, the review opens with a clean address; declared fields are held only briefly to render it and are not added to the link.</p></div><div class="cf-turnstile" data-sitekey="${escapeHtml(turnstileSiteKey)}" data-action="post-trade-review" data-callback="keldavoTurnstileComplete" data-expired-callback="keldavoTurnstileExpired"></div><input type="hidden" name="turnstileToken" id="turnstile-token" required /></section>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo · Post-trade review</title>
    ${turnstileScript}
    <style>
      :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      body { min-width: 320px; margin: 0; background: linear-gradient(180deg, #080b0a 0, #030504 46%, #000 100%); color: #edfff8; }
      main { width: min(1120px, calc(100% - 32px)); margin: 0 auto; padding: 42px 0 64px; }
      .eyebrow { margin: 0; color: #5ee2ad; font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
      h1 { max-width: 740px; margin: 10px 0 12px; font-size: clamp(34px, 5vw, 58px); line-height: .98; letter-spacing: -.055em; }
      .lead { max-width: 720px; margin: 0; color: #b8d8ca; font-size: 17px; line-height: 1.58; }
      .guide { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 28px 0 22px; }
      .guide article { padding: 16px; border: 1px solid #205d47; border-radius: 14px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .13), transparent 48%), #070b09; }
      .guide-index { color: #60e3ad; font-size: 12px; font-weight: 850; letter-spacing: .1em; }
      .guide h2 { margin: 8px 0 6px; font-size: 16px; letter-spacing: -.02em; }
      .guide p { margin: 0; color: #a9ccbc; font-size: 14px; line-height: 1.45; }
      .guided-walkthrough { margin: 0 0 22px; padding: 16px 18px; border: 1px solid #2a7a59; border-radius: 14px; background: #08110d; }
      .guided-walkthrough h2 { margin: 5px 0 4px; font-size: 17px; letter-spacing: -.025em; }
      .guided-walkthrough p { max-width: 700px; margin: 0; color: #a9ccbc; font-size: 14px; line-height: 1.46; }
      .guided-button { flex: 0 0 auto; min-height: 44px; border: 1px solid #4cc88d; border-radius: 10px; padding: 0 14px; background: #dffbea; color: #06311e; font-size: 14px; }
      .guided-button:hover { background: #f0fff6; filter: none; }
      .test-scenario-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-top: 15px; }
      .test-scenario { display: grid; min-height: 128px; align-content: start; gap: 7px; border: 1px solid #236c50; border-radius: 12px; padding: 14px; background: radial-gradient(circle at 100% 0, rgba(43, 180, 119, .13), transparent 52%), #06100b; color: #e8fff3; text-align: left; font: inherit; cursor: pointer; }
      .test-scenario:hover { border-color: #59d79c; background: radial-gradient(circle at 100% 0, rgba(43, 180, 119, .22), transparent 56%), #08160f; filter: none; }
      .test-scenario[data-example-outcome="negative"] { background: radial-gradient(circle at 100% 0, rgba(210, 87, 105, .12), transparent 52%), #10090a; border-color: #6b3440; }
      .test-scenario[data-example-outcome="negative"]:hover { border-color: #da7180; background: radial-gradient(circle at 100% 0, rgba(210, 87, 105, .2), transparent 56%), #160b0d; }
      .test-scenario span { color: #7ee3b3; font-size: 11px; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
      .test-scenario[data-example-outcome="negative"] span { color: #f1a1ad; }
      .test-scenario strong { color: #f1fff7; font-size: 14px; line-height: 1.25; }
      .test-scenario small { color: #a1c5b2; font-size: 12px; line-height: 1.35; }
      .import { margin: 0 0 22px; border: 1px solid #205d47; border-radius: 14px; background: #070b09; }
      .import summary { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 16px 18px; color: #e8fff3; font-weight: 800; cursor: pointer; list-style: none; }
      .import summary::-webkit-details-marker { display: none; }
      .import summary::after { content: "+"; color: #6ae2af; font-size: 21px; line-height: 1; }
      .import[open] summary::after { content: "−"; }
      .import-badge { border: 1px solid #2d7557; border-radius: 999px; padding: 4px 8px; color: #86d7af; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
      .import-content { padding: 0 18px 18px; border-top: 1px solid #1b503b; }
      .import-content > p { max-width: 780px; margin: 14px 0; color: #a9ccbc; font-size: 14px; line-height: 1.48; }
      textarea { width: 100%; min-height: 142px; resize: vertical; border: 1px solid #276d51; border-radius: 11px; background: #061b12; color: #f0fff8; padding: 12px 13px; font: 14px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; outline: none; }
      textarea:focus { border-color: #63dfad; box-shadow: 0 0 0 3px rgba(91, 225, 168, .15); }
      .import-actions { display: flex; align-items: center; gap: 14px; margin-top: 14px; }
      .import-button { min-height: 44px; border: 1px solid #2b7556; border-radius: 10px; padding: 0 14px; background: #0b3624; color: #e1f9ec; font-size: 14px; }
      .import-button:hover { background: #10442c; filter: none; }
      .import-status { margin: 0; color: #9bcbb5; font-size: 13px; line-height: 1.4; }
      .timezone-warning { margin: 12px 0 0; padding: 10px 12px; border-left: 3px solid #d85e6d; background: rgba(112, 24, 36, .2); color: #ffd1d8; font-size: 13px; line-height: 1.45; }
      .venue-boundary { margin: 14px 0 0; color: #e3c982; font-size: 13px; line-height: 1.45; }
      form { padding: 26px; border: 1px solid #247254; border-radius: 18px; background: #050806; box-shadow: 0 24px 80px rgba(0, 0, 0, .35); }
      .form-header { display: flex; gap: 20px; justify-content: space-between; align-items: start; margin-bottom: 22px; }
      .form-header h2 { margin: 0; font-size: 23px; letter-spacing: -.035em; }
      .form-header p { max-width: 430px; margin: 5px 0 0; color: #a9ccbc; line-height: 1.45; }
      .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: 18px; }
      .trade-grid { display: grid; grid-template-columns: 1.1fr .8fr .8fr; gap: 18px; }
      .exit-grid { display: grid; grid-template-columns: 1.15fr .85fr .65fr .9fr; gap: 18px; }
      .amount-basis { display: grid; grid-template-columns: minmax(260px, .9fr) minmax(0, 1.5fr); align-items: end; gap: 18px; margin-top: 20px; padding: 14px; border: 1px solid #1e5d46; border-radius: 12px; background: rgba(3, 20, 13, .55); }
      .amount-preview { margin: 0; color: #abd6c0; font-size: 13px; line-height: 1.45; }
      .amount-preview strong { color: #7ee3b3; }
      label { display: grid; gap: 8px; color: #d8f5e7; font-size: 14px; font-weight: 700; }
      .optional { color: #8eb5a3; font-weight: 550; }
      input, select { width: 100%; min-height: 48px; border: 1px solid #276d51; border-radius: 11px; background: #061b12; color: #f0fff8; padding: 11px 13px; font: inherit; outline: none; }
      input:focus, select:focus { border-color: #63dfad; box-shadow: 0 0 0 3px rgba(91, 225, 168, .15); }
      .asset-input { display: flex; align-items: stretch; }
      .asset-input > span { display: grid; min-width: 48px; place-items: center; border: 1px solid #276d51; border-right: 0; border-radius: 11px 0 0 11px; background: #08291b; color: #79d9a9; font-size: 19px; font-weight: 850; }
      .asset-input input { margin: 0; border-radius: 0 11px 11px 0; }
      .automatic-detail { display: grid; align-content: start; gap: 8px; color: #d8f5e7; font-size: 14px; font-weight: 700; }
      .automatic-detail > span { display: block; min-height: 48px; padding: 13px; border: 1px solid #276d51; border-radius: 11px; background: #07160f; color: #b9dccb; font-size: 13px; font-weight: 550; line-height: 1.4; }
      .automatic-detail strong { color: #82e6b7; }
      .section { margin-top: 26px; padding-top: 22px; border-top: 1px solid #1e533f; }
      .section h3 { margin: 0 0 14px; font-size: 16px; letter-spacing: -.02em; }
      .help { margin: 9px 0 0; color: #91b9a5; font-size: 13px; line-height: 1.4; }
      .time-zone { display: flex; align-items: center; gap: 9px; margin-top: 10px; color: #9bcbb5; font-size: 13px; }
      .time-zone strong { color: #d8f5e7; }
      .consent { display: flex; align-items: start; gap: 10px; margin: 22px 0; color: #cdebdc; line-height: 1.45; font-size: 14px; }
      .consent input { width: 18px; min-height: 18px; margin: 1px 0 0; accent-color: #57d69d; }
      .human-check { display: flex; align-items: center; justify-content: space-between; gap: 18px; margin: 18px 0; padding: 15px 16px; border: 1px solid #2a7a59; border-radius: 13px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .14), transparent 46%), #08110d; }
      .human-check strong { color: #e4fff0; font-size: 14px; }
      .human-check p { max-width: 520px; margin: 5px 0 0; color: #a7cdb9; font-size: 13px; line-height: 1.44; }
      button { min-height: 52px; border: 0; border-radius: 12px; padding: 0 20px; background: linear-gradient(180deg, #5cdba4, #2fa978); color: #02150d; font: 800 16px/1 inherit; letter-spacing: -.01em; cursor: pointer; }
      button:hover { filter: brightness(1.06); }
      .journal { margin-top: 22px; padding: 22px; border: 1px solid #205d47; border-radius: 18px; background: rgba(4, 27, 18, .78); }
      .journal-header { display: flex; align-items: start; justify-content: space-between; gap: 18px; }
      .journal h2 { margin: 7px 0 6px; font-size: 20px; letter-spacing: -.03em; }
      .journal p { max-width: 700px; margin: 0; color: #a9ccbc; line-height: 1.48; }
      .journal-list { display: grid; gap: 10px; margin-top: 18px; }
      .journal-entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 14px; padding: 13px 14px; border: 1px solid #1d5c44; border-radius: 12px; background: #041b12; }
      .journal-entry[data-outcome="positive"] { border-color: #2b9c68; background: radial-gradient(circle at 100% 0, rgba(42, 190, 125, .16), transparent 42%), linear-gradient(90deg, rgba(23, 104, 68, .52), #070b09 62%); box-shadow: inset 3px 0 0 #55d898; }
      .journal-entry[data-outcome="negative"] { border-color: #a95261; background: radial-gradient(circle at 100% 0, rgba(237, 127, 142, .13), transparent 42%), linear-gradient(90deg, rgba(113, 37, 49, .5), #070b09 62%); box-shadow: inset 3px 0 0 #ed7f8e; }
      .journal-entry[data-outcome="neutral"] { border-color: #5b806d; }
      .journal-entry strong, .journal-entry span { display: block; }
      .journal-entry strong { color: #e7fff3; font-size: 14px; }
      .journal-entry span { margin-top: 3px; color: #90b9a5; font-size: 12px; }
      .journal-amounts { color: #bfe7d4 !important; font-weight: 720; }
      .journal-outcome { margin-top: 7px !important; color: #d5f4e4 !important; font-size: 12px !important; font-weight: 750; }
      .journal-side { display: grid; justify-items: end; gap: 9px; }
      .journal-result { margin: 0; color: #d5f4e4; font-size: 19px; font-weight: 850; letter-spacing: -.04em; line-height: 1; white-space: nowrap; }
      .journal-gross { margin: 0 !important; color: #a6cfba !important; font-size: 11px !important; font-weight: 750; white-space: nowrap; }
      .journal-entry[data-outcome="positive"] .journal-result { color: #7ce8b6; }
      .journal-entry[data-outcome="negative"] .journal-result { color: #ffadb7; }
      .journal-empty { padding: 14px; border: 1px dashed #276d51; border-radius: 12px; color: #9ac6b1; font-size: 14px; }
      .journal-action { flex: 0 0 auto; min-height: 40px; border: 1px solid #2b7556; border-radius: 9px; padding: 0 12px; background: #08291b; color: #dff9ea; font: 750 13px/1 inherit; cursor: pointer; }
      .journal-action:hover { background: #0d3b26; }
      .journal-clear { margin-top: 14px; min-height: auto; border: 0; padding: 0; background: transparent; color: #9ac6b1; font-size: 13px; font-weight: 700; }
      .journal-clear:hover { color: #e0f7e9; text-decoration: underline; filter: none; }
      .boundary { margin: 16px 2px 0; color: #8fb5a3; font-size: 13px; line-height: 1.5; }
      .level-records { display: grid; gap: 12px; margin-top: 12px; }
      .level-record { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) auto; gap: 12px; align-items: end; padding: 14px; border: 1px solid #1e5d46; border-radius: 12px; background: rgba(3, 20, 13, .55); }
      .exit-record { grid-template-columns: 1.1fr .8fr .65fr .9fr auto; }
      .allocation-status { margin: 9px 0 0; color: #9bcbb5; font-size: 13px; line-height: 1.4; }
      .allocation-status[data-state="complete"] { color: #83e5ba; }
      .allocation-status[data-state="incomplete"] { color: #f3c969; }
      .level-action { min-height: 42px; border: 1px solid #2b7556; border-radius: 10px; padding: 0 13px; background: #08291b; color: #dff9ea; font: 800 13px/1 inherit; cursor: pointer; }
      .level-action:hover { background: #0d3b26; filter: none; }
      .level-add { margin-top: 12px; }
      .error { margin: 0 0 18px; padding: 13px 15px; border: 1px solid #b95a67; border-radius: 12px; background: rgba(112, 24, 36, .28); color: #ffdce1; }
      @media (max-width: 980px) { .test-scenario-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 780px) { main { width: min(100% - 24px, 1120px); padding-top: 28px; } .guide, .grid, .trade-grid, .exit-grid, .amount-basis, .level-record, .exit-record, .test-scenario-grid { grid-template-columns: 1fr; } .form-header, .journal-header, .import-actions, .guided-walkthrough, .human-check { display: block; } .form-header p { margin-top: 8px; } form { padding: 18px; } .import-status, .guided-button, .human-check .cf-turnstile { margin-top: 12px; } }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">Keldavo · post-trade review</p>
      <h1>Turn a completed trade into a reviewable lesson.</h1>
      <p class="lead">Enter the trade you already completed. Keldavo reconstructs the declared fills you provide, then places them beside a bounded set of closed public candles from the market-data source you select.</p>
      <section class="guide" aria-label="How the review works">
        <article><span class="guide-index">01</span><h2>Describe the trade</h2><p>Direction, entry and exit are required. Stop loss and take profit are optional.</p></article>
        <article><span class="guide-index">02</span><h2>Review closed evidence</h2><p>The selected market-data source is queried only after submission. No live order, account or wallet data is used.</p></article>
        <article><span class="guide-index">03</span><h2>Add the missing context</h2><p>Label relevant market evidence and add the decision context only you know.</p></article>
      </section>
      <section class="guided-walkthrough" aria-label="Temporary testing scenarios">
        <div><p class="eyebrow">Demo testing only</p><h2>Try five distinct completed examples without entering data.</h2><p>Each scenario uses a separate historical market window, asset or market type. Trade values are illustrative declarations, not verified executions. Choose one, review every field, then decide whether to build a read-only review. This panel will be removed from the production product.</p></div>
        <div class="test-scenario-grid">
          <button class="test-scenario" id="load-guided-example" data-test-scenario="btc-spot-long" data-example-outcome="positive" type="button"><span>01 · BTC spot</span><strong>Positive BTC long</strong><small>10 minutes · one manual exit</small></button>
          <button class="test-scenario" data-test-scenario="eth-spot-long" data-example-outcome="negative" type="button"><span>02 · ETH spot</span><strong>Three-hour losing long</strong><small>One cash entry · recorded loss</small></button>
          <button class="test-scenario" data-test-scenario="sol-spot-average" data-example-outcome="positive" type="button"><span>03 · SOL spot</span><strong>Averaged long</strong><small>Two declared cash entries</small></button>
          <button class="test-scenario" data-test-scenario="sol-perp-partial" data-example-outcome="negative" type="button"><span>04 · SOL perpetual · 5×</span><strong>Partial short exit</strong><small>Margin basis · 75 / 25 closes</small></button>
          <button class="test-scenario" data-test-scenario="eth-perp-planned" data-example-outcome="positive" type="button"><span>05 · ETH perpetual · 10×</span><strong>One-day planned long</strong><small>Margin basis · plan recorded</small></button>
        </div>
      </section>
      ${error}
      <details class="import" id="paste-trade-import">
        <summary><span>Paste a completed trade</span><span class="import-badge">Optional · stays in browser</span></summary>
        <div class="import-content">
          <p>Paste one completed order or trade-history row from an exchange or DEX. Keldavo can recognise common labels such as symbol, side, entry, exit, stop loss and take profit, then fills only the fields it can identify. Nothing is uploaded or sent while you paste.</p>
          <label>Copied trade details
            <textarea id="pasted-trade" placeholder="Symbol: SOL\nSide: SHORT\nEntry price: 103.95\nExit price: 104.29\nOpened at: 2026-09-04T14:19:54Z\nClosed at: 2026-09-04T14:30:07Z\nStop loss: 104.52"></textarea>
          </label>
          <p class="timezone-warning"><strong>Time zone check.</strong> Verify that the timestamps from your provider use the same time zone selected below. A mismatch changes the evidence window.</p>
          <div class="import-actions"><button class="import-button" id="apply-pasted-trade" type="button">Fill detected fields</button><p class="import-status" id="import-status" role="status">You will review every value before anything is requested.</p></div>
          <p class="venue-boundary">Choose Bitstamp spot or Hyperliquid perpetual as a transparent candle source. The source is a reference market window for your review; it does not prove where your order executed or how it filled.</p>
        </div>
      </details>
      <form method="post" action="/demo/post-trade-review/report" id="post-trade-review-form">
        <div class="form-header"><div><h2 id="form-title">Record the completed trade</h2><p id="form-introduction">Choose the source and record the times exactly as shown by your provider. Chart detail is selected automatically from the completed trade duration.</p></div></div>
        <div class="grid">
          <label>Market-data source
            <select name="provider" id="provider">
              <option value="BITSTAMP">Bitstamp · USD spot</option>
              <option value="HYPERLIQUID">Hyperliquid · USDC perpetual</option>
            </select>
          </label>
          <label id="asset-label">Token symbol · USD spot market
            <span class="asset-input"><span aria-hidden="true">$</span><input name="asset" id="asset" type="text" value="BTC" placeholder="BTC" pattern="[A-Za-z0-9-]{2,15}" maxlength="15" autocomplete="off" autocapitalize="characters" spellcheck="false" required aria-describedby="asset-help" /></span>
            <span class="help" id="asset-help">Enter the token without <code>$</code>. The selected source fixes the quoted or collateral currency; Keldavo checks the matching market only when you build the review.</span>
          </label>
          <div class="automatic-detail" aria-label="Automatically selected chart detail">Chart detail
            <span><strong>Chosen after exit.</strong> 1-minute bars for short trades; then 5-minute, 15-minute or hourly bars as the recorded window grows.</span>
            <input type="hidden" name="interval" id="interval" value="AUTO" />
          </div>
        </div>
        <section class="section">
          <h3>Trade facts</h3>
          <div class="grid">
            <label id="direction-label" hidden>Direction
              <select name="direction" id="direction"><option value="LONG">Long</option><option value="SHORT">Short</option></select>
            </label>
            <label>Setup you intended
              <select name="setup" id="setup"><option value="CHART_STRUCTURE" selected>Chart structure</option><option value="CANDLE_STRUCTURE">Candle structure</option><option value="SWING_TRADE">Swing trade</option><option value="EMA_BOUNCE">EMA bounce</option><option value="BREAKOUT_RETEST">Breakout and retest</option><option value="DISCRETIONARY">Discretionary context</option></select>
              <span class="help" id="setup-help">Chart structure is checked with a transparent three closed-bar rule. The other setup labels are recorded, not scored, until their own rule is ready.</span>
            </label>
            <label>Time zone used for both times
              <select id="time-zone-choice"><option value="BROWSER">Detected by this browser</option><option value="UTC">UTC</option><option value="Europe/Rome">Europe/Rome</option><option value="Europe/London">Europe/London</option><option value="America/New_York">America/New_York</option><option value="America/Los_Angeles">America/Los_Angeles</option><option value="Asia/Singapore">Asia/Singapore</option><option value="Asia/Tokyo">Asia/Tokyo</option></select>
            </label>
          </div>
          <p class="time-zone">Detected zone: <strong id="detected-time-zone">checking…</strong>. Keldavo converts the selected local clock time to UTC before it requests evidence.</p>
          <div class="amount-basis" id="amount-basis-section" hidden>
            <label>Amount shown by your provider
              <select name="entryAmountMode" id="entry-amount-mode"><option value="POSITION_VALUE" selected>Position value after leverage</option><option value="MARGIN">Margin before leverage</option></select>
            </label>
            <p class="amount-preview" id="amount-basis-help"><strong>Spot cash mode.</strong> Enter the cash value used for each fill. Spot reviews never apply leverage.</p>
          </div>
          <div class="trade-grid section">
            <label>Entry time · local
              <input name="entryLocal" id="entry-local" type="datetime-local" required />
            </label>
            <label>Actual entry price
              <input name="entryPrice" id="entry-price" type="number" min="0.00000001" step="any" inputmode="decimal" placeholder="Your executed fill, e.g. 103.25" required />
            </label>
            <label id="entry-amount-label">Position value after leverage · USD
              <input name="entryAmountUsd" id="entry-amount-usd" type="number" min="0.01" step="any" inputmode="decimal" placeholder="e.g. 20" required />
            </label>
          </div>
          <div id="additional-entries" class="level-records"></div>
          <button class="level-action level-add" id="add-entry" type="button">+ Add entry</button>
          <p class="help">Keldavo calculates the weighted average entry from your declared values. For perpetuals, you enter either margin or position value once; Keldavo calculates the other value using the declared leverage.</p>
          <div class="exit-grid section">
            <label>Actual exit time · local
              <input name="exitLocal" id="exit-local" type="datetime-local" required />
            </label>
            <label>Actual exit price
              <input name="exitPrice" id="exit-price" type="number" min="0.00000001" step="any" inputmode="decimal" placeholder="Your executed fill, e.g. 106.10" required />
            </label>
            <label>Position closed · %
              <input name="exitSharePercent" id="exit-share-percent" type="number" min="0.01" max="100" step="any" inputmode="decimal" value="100" required />
            </label>
            <label>How it closed
              <select name="exitKind" id="exit-kind"><option value="MANUAL" selected>Manual close</option><option value="TAKE_PROFIT">Take profit</option><option value="STOP_LOSS">Stop loss</option></select>
            </label>
          </div>
          <div id="additional-exits" class="level-records"></div>
          <button class="level-action level-add" id="add-exit" type="button">+ Add actual exit</button>
          <p class="allocation-status" id="exit-allocation" role="status">Exit allocation: 100% of the declared position.</p>
          <p class="help">For partial closes, add every actual exit. Their shares must add up to 100%. A planned target or stop is kept separate from an actual close.</p>
          <input type="hidden" name="entryAt" id="entry-at" />
          <input type="hidden" name="exitAt" id="exit-at" />
          <input type="hidden" name="timeZone" id="time-zone" />
          <input type="hidden" name="editReviewId" id="edit-review-id" value="${escapeHtml(editReviewId)}" />
        </section>
        <section class="section">
          <h3>Planned levels <span class="optional">optional</span></h3>
          <div class="grid">
            <label>Stop loss <span class="optional">if declared before entry</span>
              <input name="stopLoss" type="number" min="0.00000001" step="any" inputmode="decimal" placeholder="Leave blank if none" />
            </label>
            <label>Take profit <span class="optional">if declared before entry</span>
              <input name="takeProfit" type="number" min="0.00000001" step="any" inputmode="decimal" placeholder="Leave blank if none" />
            </label>
            <label id="declared-leverage-label" hidden>Declared leverage <span class="optional">required for perpetuals</span>
              <input name="declaredLeverage" id="declared-leverage" type="number" min="1" step="any" inputmode="decimal" placeholder="e.g. 3 for 3×" disabled />
            </label>
          </div>
          <div id="additional-stops" class="level-records"></div>
          <button class="level-action level-add" id="add-stop" type="button">+ Add revised stop</button>
          <div id="additional-targets" class="level-records"></div>
          <button class="level-action level-add" id="add-target" type="button">+ Add revised target</button>
          <p class="help">A candle touching a level does not prove the intrabar fill sequence. For perpetuals, leverage converts your one declared margin or position value into its counterpart; gross P&amp;L is reconstructed from declared fills and actual exit shares, and excludes fees, funding, slippage, liquidation and account-level risk.</p>
        </section>
        <label class="consent"><input type="checkbox" required /> <span>I confirm this is a completed, already-closed trade and that the times and prices are my own declaration. I understand the selected market-data source is a read-only reference, not proof of my execution venue or fill, and that this review is not a recommendation.</span></label>
        ${humanCheck}
        <button type="submit" id="review-submit">Build the factual review →</button>
        <p class="boundary">Chart detail is chosen automatically from the completed duration: up to 2 hours at 1 minute, 12 hours at 5 minutes, 3 days at 15 minutes, or 30 days at 1 hour. It uses closed public candles from the selected source and keeps spot and perpetual markets separate.</p>
      </form>
      <section class="journal" id="private-journal" aria-label="Private local journal">
        <div class="journal-header"><div><p class="eyebrow">Private local journal</p><h2>Your reviews, on this browser</h2><p>After a result is generated, you may choose to save a small reference here. No account, email, persistent server record or wallet connection is created.</p></div><a class="journal-action" href="/demo/post-trade-review/journal">Open journal dashboard</a></div>
        <div class="journal-list" id="journal-list" aria-live="polite"></div>
        <button class="journal-clear" id="journal-clear" type="button" hidden>Clear private journal</button>
      </section>
    </main>
      <script>
        (() => {
        window.keldavoTurnstileComplete = (token) => { const field = document.getElementById("turnstile-token"); if (field !== null) field.value = token; };
        window.keldavoTurnstileExpired = () => { const field = document.getElementById("turnstile-token"); if (field !== null) field.value = ""; };
        const form = document.getElementById("post-trade-review-form");
        const zoneChoice = document.getElementById("time-zone-choice");
        const detectedZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const detected = document.getElementById("detected-time-zone");
        const entry = document.getElementById("entry-local");
        const exit = document.getElementById("exit-local");
        const entryAt = document.getElementById("entry-at");
        const exitAt = document.getElementById("exit-at");
        const timeZone = document.getElementById("time-zone");
        const asset = document.getElementById("asset");
        const interval = document.getElementById("interval");
        detected.textContent = detectedZone;
        zoneChoice.value = detectedZone === "UTC" ? "UTC" : "BROWSER";
        const localMax = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        entry.max = localMax;
        exit.max = localMax;
        function zoneForSubmission() { return zoneChoice.value === "BROWSER" ? detectedZone : zoneChoice.value; }
        function localClockToUtc(value, zone) {
          const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$/.exec(value);
          if (!match) throw new Error("Enter a complete local date and time.");
          const target = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
          let estimate = target;
          const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
          for (let pass = 0; pass < 3; pass += 1) {
            const parts = Object.fromEntries(formatter.formatToParts(new Date(estimate)).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
            const observed = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
            estimate += target - observed;
          }
          return new Date(estimate).toISOString();
        }
        const pastedTrade = document.getElementById("pasted-trade");
        const applyPastedTrade = document.getElementById("apply-pasted-trade");
        const importStatus = document.getElementById("import-status");
        const provider = document.getElementById("provider");
        const assetLabel = document.getElementById("asset-label");
        const direction = document.getElementById("direction");
        const setup = document.getElementById("setup");
        const setupHelp = document.getElementById("setup-help");
        const entryPrice = document.getElementById("entry-price");
        const entryAmountUsd = document.getElementById("entry-amount-usd");
        const entryAmountMode = document.getElementById("entry-amount-mode");
        const amountBasisSection = document.getElementById("amount-basis-section");
        const directionLabel = document.getElementById("direction-label");
        const entryAmountLabel = document.getElementById("entry-amount-label");
        const amountBasisHelp = document.getElementById("amount-basis-help");
        const exitPrice = document.getElementById("exit-price");
        const exitSharePercent = document.getElementById("exit-share-percent");
        const stopLoss = document.querySelector('input[name="stopLoss"]');
        const takeProfit = document.querySelector('input[name="takeProfit"]');
        const declaredLeverage = document.getElementById("declared-leverage");
        const declaredLeverageLabel = document.getElementById("declared-leverage-label");
        const loadGuidedExample = document.getElementById("load-guided-example");
        const testScenarioButtons = Array.from(document.querySelectorAll("[data-test-scenario]"));
        const declaration = form.querySelector('input[type="checkbox"][required]');
        const levelGroups = [
          { kind: "entry", container: document.getElementById("additional-entries"), button: document.getElementById("add-entry"), label: "Entry" },
          { kind: "stopLoss", container: document.getElementById("additional-stops"), button: document.getElementById("add-stop"), label: "Revised stop" },
          { kind: "takeProfit", container: document.getElementById("additional-targets"), button: document.getElementById("add-target"), label: "Revised target" },
        ];
        function addLevel(group) {
          const index = group.container.children.length + 2;
          if (index > 3) return;
          const label = group.label + " " + index;
          const record = document.createElement("div");
          record.className = "level-record";
          const priceFieldName = group.kind === "entry" ? "entry" + index + "Price" : group.kind + index;
          const valueField = group.kind === "entry" ? '<label class="additional-entry-amount">Cash value used · USD<input name="entry' + index + 'AmountUsd" type="number" min="0.01" step="any" inputmode="decimal" required /></label>' : '';
          record.innerHTML = '<label>' + label + ' time · local<input class="additional-level-local" data-level-at-name="' + group.kind + index + 'At" name="' + group.kind + index + 'Local" type="datetime-local" max="' + localMax + '" required /></label><label>' + label + ' price<input name="' + priceFieldName + '" type="number" min="0.00000001" step="any" inputmode="decimal" required /></label>' + valueField + '<button class="level-action" type="button">Remove</button>';
          record.querySelector("button").addEventListener("click", () => {
            record.remove();
            group.button.disabled = group.container.children.length >= 2;
          });
          group.container.append(record);
          group.button.disabled = group.container.children.length >= 2;
          if (group.kind === "entry") updateEntryAmountMode();
        }
        for (const group of levelGroups) group.button.addEventListener("click", () => addLevel(group));
        function updateEntryAmountMode() {
          const isSpot = provider.value === "BITSTAMP";
          const isMargin = entryAmountMode.value === "MARGIN";
          assetLabel.firstChild.textContent =
            provider.value === "HYPERLIQUID"
                ? "Token symbol · USD-quoted, USDC-collateral perpetual"
                : "Token symbol · USD spot market";
          amountBasisSection.hidden = isSpot;
          directionLabel.hidden = isSpot;
          declaredLeverageLabel.hidden = isSpot;
          declaredLeverage.disabled = isSpot;
          declaredLeverage.required = !isSpot;
          if (isSpot) {
            entryAmountMode.value = "POSITION_VALUE";
            direction.value = "LONG";
            declaredLeverage.value = "";
            entryAmountLabel.firstChild.textContent = "Cash value used · USD";
            entryAmountUsd.placeholder = "e.g. 100";
            for (const label of form.querySelectorAll(".additional-entry-amount")) label.firstChild.textContent = "Cash value used · USD";
            amountBasisHelp.innerHTML = "<strong>Spot cash mode.</strong> Enter the cash value used for each fill. Keldavo does not apply leverage to spot reviews.";
            return;
          }
          entryAmountLabel.firstChild.textContent = isMargin ? "Declared margin · USD value" : "Position value after leverage · USD value";
          entryAmountUsd.placeholder = isMargin ? "e.g. 10" : "e.g. 100";
          for (const label of form.querySelectorAll(".additional-entry-amount")) {
            label.firstChild.textContent = isMargin ? "Declared margin · USD value" : "Position value after leverage · USD value";
          }
          if (isMargin) {
            const leverage = Number(declaredLeverage.value);
            const margin = Number(entryAmountUsd.value);
            const positionValue = Number.isFinite(leverage) && leverage >= 1 && Number.isFinite(margin) && margin > 0 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(margin * leverage) : "available after you enter margin and leverage";
            amountBasisHelp.innerHTML = "<strong>Margin mode.</strong> Enter the margin shown by your provider. Keldavo uses the single declared leverage to calculate a read-only position value: " + positionValue + ".";
            return;
          }
          const leverage = Number(declaredLeverage.value);
          const positionValue = Number(entryAmountUsd.value);
          const margin = Number.isFinite(leverage) && leverage >= 1 && Number.isFinite(positionValue) && positionValue > 0 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(positionValue / leverage) : "available after you enter position value and leverage";
          amountBasisHelp.innerHTML = "<strong>Position-value mode.</strong> Enter the exposure shown by your provider. Keldavo uses the declared leverage to calculate a read-only margin: " + margin + ".";
        }
        provider.addEventListener("change", updateEntryAmountMode);
        entryAmountMode.addEventListener("change", updateEntryAmountMode);
        entryAmountUsd.addEventListener("input", updateEntryAmountMode);
        declaredLeverage.addEventListener("input", updateEntryAmountMode);
        const additionalExits = document.getElementById("additional-exits");
        const addExit = document.getElementById("add-exit");
        const exitAllocation = document.getElementById("exit-allocation");
        function updateExitAllocation() {
          const shares = [exitSharePercent, ...additionalExits.querySelectorAll('input[name$="SharePercent"]')];
          const total = shares.reduce((sum, field) => sum + (Number(field.value) || 0), 0);
          const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(total);
          if (Math.abs(total - 100) < .0001) {
            exitAllocation.dataset.state = "complete";
            exitAllocation.textContent = "Exit allocation: 100% of the declared position.";
          } else {
            exitAllocation.dataset.state = "incomplete";
            exitAllocation.textContent = "Exit allocation: " + formatted + "%. Add or adjust actual exits until this reaches 100%.";
          }
        }
        function addActualExit() {
          const index = additionalExits.children.length + 2;
          if (index > 3) return;
          const record = document.createElement("div");
          record.className = "level-record exit-record";
          record.innerHTML = '<label>Actual exit ' + index + ' time · local<input class="additional-level-local" data-level-at-name="exit' + index + 'At" name="exit' + index + 'Local" type="datetime-local" max="' + localMax + '" required /></label><label>Actual exit ' + index + ' price<input name="exit' + index + 'Price" type="number" min="0.00000001" step="any" inputmode="decimal" required /></label><label>Position closed · %<input name="exit' + index + 'SharePercent" type="number" min="0.01" max="100" step="any" inputmode="decimal" required /></label><label>How it closed<select name="exit' + index + 'Kind"><option value="MANUAL" selected>Manual close</option><option value="TAKE_PROFIT">Take profit</option><option value="STOP_LOSS">Stop loss</option></select></label><button class="level-action" type="button">Remove</button>';
          record.querySelector("button").addEventListener("click", () => {
            record.remove();
            addExit.disabled = additionalExits.children.length >= 2;
            updateExitAllocation();
          });
          record.querySelector('input[name$="SharePercent"]').addEventListener("input", updateExitAllocation);
          additionalExits.append(record);
          addExit.disabled = additionalExits.children.length >= 2;
          updateExitAllocation();
        }
        addExit.addEventListener("click", addActualExit);
        exitSharePercent.addEventListener("input", updateExitAllocation);
        const editParams = new URLSearchParams(window.location.search);
        const serverEditReviewId = String(document.getElementById("edit-review-id")?.value || "");
        const activeEditReviewId = editParams.get("editReviewId") || serverEditReviewId;
        const editDraftKey = "keldavo.post-trade-review.edit-draft.v1";
        function readEditDraft() {
          try {
            const stored = JSON.parse(window.localStorage.getItem(editDraftKey) || "null");
            if (!stored || typeof stored !== "object" || String(stored.reviewId || "") !== activeEditReviewId || !stored.draft || typeof stored.draft !== "object") return undefined;
            return stored.draft;
          } catch { return undefined; }
        }
        const editDraft = readEditDraft();
        function draftValue(name) {
          if (name === "editReviewId") return activeEditReviewId || null;
          const value = editDraft?.[name];
          return typeof value === "string" ? value : editParams.get(name);
        }
        function hasDraftValue(name) {
          return draftValue(name) !== null;
        }
        function restoreField(name) {
          const value = draftValue(name);
          const field = form.elements.namedItem(name);
          if (value === null || field === null || !('value' in field)) return;
          field.value = value;
        }
        function restoreAdditionalRecords() {
          for (let index = 2; index <= 3; index += 1) {
            if (hasDraftValue("entry" + index + "Local")) {
              addLevel(levelGroups[0]);
              restoreField("entry" + index + "Local");
              restoreField("entry" + index + "Price");
              if (!hasDraftValue("entry" + index + "Price") && hasDraftValue("entry" + index)) {
                setFieldValue("entry" + index + "Price", draftValue("entry" + index));
              }
              restoreField("entry" + index + "AmountUsd");
            }
            if (hasDraftValue("stopLoss" + index + "Local")) {
              addLevel(levelGroups[1]);
              restoreField("stopLoss" + index + "Local");
              restoreField("stopLoss" + index);
            }
            if (hasDraftValue("takeProfit" + index + "Local")) {
              addLevel(levelGroups[2]);
              restoreField("takeProfit" + index + "Local");
              restoreField("takeProfit" + index);
            }
            if (hasDraftValue("exit" + index + "Local")) {
              addActualExit();
              restoreField("exit" + index + "Local");
              restoreField("exit" + index + "Price");
              restoreField("exit" + index + "SharePercent");
              restoreField("exit" + index + "Kind");
            }
          }
        }
        function restoreEditDraft() {
          if (editParams.get("edit") !== "1" && activeEditReviewId === "") return;
          for (const name of ["provider", "asset", "interval", "direction", "setup", "entryAmountMode", "entryLocal", "entryPrice", "entryAmountUsd", "exitLocal", "exitPrice", "exitSharePercent", "exitKind", "stopLoss", "takeProfit", "declaredLeverage", "editReviewId"]) restoreField(name);
          const savedZone = draftValue("timeZone");
          if (savedZone !== null && Array.from(zoneChoice.options).some((option) => option.value === savedZone)) zoneChoice.value = savedZone;
          updateEntryAmountMode();
          restoreAdditionalRecords();
          updateEntryAmountMode();
          updateExitAllocation();
          declaration.checked = false;
          document.getElementById("form-title").textContent = "Modify the completed trade";
          document.getElementById("form-introduction").textContent = "Your previous declaration is loaded below. Correct the fields you need, confirm it again, then apply the changes to build an updated read-only review.";
          document.getElementById("review-submit").textContent = "Apply changes →";
          setFieldValue("editReviewId", activeEditReviewId);
        }
        function readLabeledValue(text, labels) {
          for (const rawLine of text.split(/\\r?\\n/)) {
            const matched = /^([^:=,;\\t]+?)(?:\\s{2,}|[:=,;\\t])\\s*(.+?)\\s*$/.exec(rawLine.trim());
            if (matched === null) continue;
            const label = matched[1].trim().toLowerCase().replace(/\\s+/g, " ");
            if (labels.includes(label)) return matched[2].trim();
          }
          return undefined;
        }
        function numericValue(value) {
          if (value === undefined) return undefined;
          const matched = /(?:^|[^0-9.])(\\d+(?:\\.\\d+)?)/.exec(value.replaceAll(",", ""));
          return matched === null ? undefined : matched[1];
        }
        function tokenValue(value) {
          if (value === undefined) return undefined;
          const paired = /\\$?([a-z0-9-]{2,15})\\s*\\/\\s*(?:usd|usdc|usdt)\\b/i.exec(value);
          const plain = /^\\s*\\$?([a-z0-9-]{2,15})\\b/i.exec(value);
          return (paired === null ? plain?.[1] : paired[1])?.toUpperCase();
        }
        function explicitTimestamp(value) {
          if (value === undefined || !/(?:\\bUTC\\b|Z\\b|[+-]\\d{2}:?\\d{2}\\b)/i.test(value)) return undefined;
          const parsed = Date.parse(value.replace(/\\bUTC\\b/i, "Z"));
          return Number.isFinite(parsed) ? new Date(parsed) : undefined;
        }
        function dayMonthLocalTimestamp(value) {
          if (value === undefined) return undefined;
          const matched = /^(\\d{2})[-/.](\\d{2})[-/.](\\d{4})\\s+(\\d{2}):(\\d{2})(?::\\d{2})?$/.exec(value.trim());
          if (matched === null) return undefined;
          const [, day, month, year, hour, minute] = matched;
          const candidate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)));
          if (candidate.getUTCFullYear() !== Number(year) || candidate.getUTCMonth() !== Number(month) - 1 || candidate.getUTCDate() !== Number(day) || candidate.getUTCHours() !== Number(hour) || candidate.getUTCMinutes() !== Number(minute)) return undefined;
          return year + "-" + month + "-" + day + "T" + hour + ":" + minute;
        }
        function compactCompletedTrade(text) {
          const matched = /(?<entryTime>\\d{2}[-/.]\\d{2}[-/.]\\d{4}\\s+\\d{2}:\\d{2}(?::\\d{2})?)\\s+(?<symbol>[a-z0-9-]{2,15})\\s*(?:[x×]\\s*(?<leverage>\\d+(?:[.,]\\d+)?))?\\s+open\\s+(?<entryDirection>long|short)\\s+\\$?(?<entryPrice>\\d+(?:[.,]\\d+)?)\\s+(?<exitTime>\\d{2}[-/.]\\d{2}[-/.]\\d{4}\\s+\\d{2}:\\d{2}(?::\\d{2})?)\\s+close\\s+(?<exitDirection>long|short)\\s+\\$?(?<exitPrice>\\d+(?:[.,]\\d+)?)/i.exec(text);
          return matched?.groups;
        }
        function formatLocalDatetime(value, zone) {
          const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
          const parts = Object.fromEntries(formatter.formatToParts(value).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
          return parts.year + "-" + parts.month + "-" + parts.day + "T" + parts.hour + ":" + parts.minute;
        }
        function applyDetectedValue(element, value, label, fields) {
          if (value === undefined || value === "") return;
          element.value = value;
          fields.push(label);
        }
        function updateSetupHelp() {
          if (setup.value === "CHART_STRUCTURE") {
            setupHelp.textContent = "Chart structure v1 checks the three latest provider candles fully closed before entry for a rising, falling or mixed sequence. It does not score the setup or judge the trade.";
            return;
          }
          if (setup.value === "CANDLE_STRUCTURE") {
            setupHelp.textContent = "Candle structure v1 reads the final provider candle closed before entry: its direction and how much of its range is body. It does not turn it into a signal or score.";
            return;
          }
          setupHelp.textContent = "This setup is saved as your declaration. Its own transparent review rule is not available yet, so Keldavo will not infer or score it.";
        }
        function setFieldValue(name, value) {
          const field = form.elements.namedItem(name);
          if (field !== null && "value" in field) field.value = value;
        }
        function clearScenarioRecords() {
          for (const group of levelGroups) {
            group.container.replaceChildren();
            group.button.disabled = false;
          }
          additionalExits.replaceChildren();
          addExit.disabled = false;
        }
        function loadScenarioBase(input) {
          clearScenarioRecords();
          provider.value = input.provider;
          asset.value = input.asset;
          interval.value = "AUTO";
          direction.value = input.direction;
          setup.value = input.setup;
          zoneChoice.value = "Europe/Rome";
          entry.value = input.entryLocal;
          entryPrice.value = input.entryPrice;
          entryAmountMode.value = input.entryAmountMode || "POSITION_VALUE";
          entryAmountUsd.value = input.entryAmountUsd;
          exit.value = input.exitLocal;
          exitPrice.value = input.exitPrice;
          exitSharePercent.value = "100";
          setFieldValue("exitKind", input.exitKind || "MANUAL");
          stopLoss.value = input.stopLoss || "";
          takeProfit.value = input.takeProfit || "";
          declaredLeverage.value = input.declaredLeverage || "";
          setFieldValue("editReviewId", "");
        }
        function finishScenarioLoad(name) {
          updateEntryAmountMode();
          updateExitAllocation();
          declaration.checked = false;
          updateSetupHelp();
          importStatus.textContent = name + " loaded for demo testing. Review or change every field, then confirm the declaration before you build the review. Nothing has been requested or saved.";
          document.getElementById("post-trade-review-form").scrollIntoView({ behavior: "smooth", block: "start" });
          entry.focus({ preventScroll: true });
        }
        function loadTestScenario(scenario) {
          if (scenario === "btc-spot-long") {
            loadScenarioBase({ provider: "BITSTAMP", asset: "BTC", direction: "LONG", setup: "CHART_STRUCTURE", entryLocal: "2026-09-13T00:55", entryPrice: "77227.59", entryAmountUsd: "250", exitLocal: "2026-09-13T01:05", exitPrice: "77243.81", stopLoss: "77180", takeProfit: "77260" });
            finishScenarioLoad("BTC spot positive-long example");
            return;
          }
          if (scenario === "eth-spot-long") {
            loadScenarioBase({ provider: "BITSTAMP", asset: "ETH", direction: "LONG", setup: "CANDLE_STRUCTURE", entryLocal: "2026-09-12T19:00", entryPrice: "2531.10", entryAmountUsd: "180", exitLocal: "2026-09-12T22:00", exitPrice: "2519.07", stopLoss: "2515", takeProfit: "2538" });
            finishScenarioLoad("ETH spot losing-long example");
            return;
          }
          if (scenario === "sol-spot-average") {
            loadScenarioBase({ provider: "BITSTAMP", asset: "SOL", direction: "LONG", setup: "EMA_BOUNCE", entryLocal: "2026-09-12T23:45", entryPrice: "101.498", entryAmountUsd: "50", exitLocal: "2026-09-13T01:15", exitPrice: "101.698", stopLoss: "101.42", takeProfit: "101.75" });
            addLevel(levelGroups[0]);
            setFieldValue("entry2Local", "2026-09-13T00:35");
            setFieldValue("entry2Price", "101.583");
            setFieldValue("entry2AmountUsd", "75");
            finishScenarioLoad("SOL spot averaged-long example");
            return;
          }
          if (scenario === "sol-perp-partial") {
            loadScenarioBase({ provider: "HYPERLIQUID", asset: "SOL", direction: "SHORT", setup: "BREAKOUT_RETEST", entryLocal: "2026-09-13T01:00", entryPrice: "101.62", entryAmountMode: "MARGIN", entryAmountUsd: "20", exitLocal: "2026-09-13T01:15", exitPrice: "101.68", exitKind: "MANUAL", stopLoss: "101.82", takeProfit: "101.45", declaredLeverage: "5" });
            exitSharePercent.value = "75";
            addActualExit();
            setFieldValue("exit2Local", "2026-09-13T01:40");
            setFieldValue("exit2Price", "101.78");
            setFieldValue("exit2SharePercent", "25");
            setFieldValue("exit2Kind", "TAKE_PROFIT");
            finishScenarioLoad("SOL 5× perpetual partial-short example");
            return;
          }
          if (scenario === "eth-perp-planned") {
            loadScenarioBase({ provider: "HYPERLIQUID", asset: "ETH", direction: "LONG", setup: "SWING_TRADE", entryLocal: "2026-09-12T01:00", entryPrice: "2509.90", entryAmountMode: "MARGIN", entryAmountUsd: "15", exitLocal: "2026-09-13T01:00", exitPrice: "2525.40", stopLoss: "2488", takeProfit: "2530", declaredLeverage: "10" });
            finishScenarioLoad("ETH 10× perpetual planned-long example");
            return;
          }
          loadTestScenario("btc-spot-long");
        }
        loadGuidedExample.addEventListener("click", () => {
          loadTestScenario("btc-spot-long");
        });
        for (const button of testScenarioButtons) {
          if (button === loadGuidedExample) continue;
          button.addEventListener("click", () => loadTestScenario(button.dataset.testScenario));
        }
        applyPastedTrade.addEventListener("click", () => {
          const text = pastedTrade.value.trim();
          if (text === "") {
            importStatus.textContent = "Paste one completed trade first.";
            return;
          }
          const fields = [];
          const compact = compactCompletedTrade(text);
          const token = tokenValue(readLabeledValue(text, ["symbol", "asset", "coin", "token", "pair", "market"])) ?? compact?.symbol?.toUpperCase();
          applyDetectedValue(asset, token, "token", fields);
          const pastedProvider = readLabeledValue(text, ["provider", "exchange", "venue"]);
          const providerText = (pastedProvider === undefined ? text : pastedProvider).toLowerCase();
          if (providerText.includes("binance")) {
            importStatus.textContent = "This demo currently supports Bitstamp spot and Hyperliquid perpetual. Binance fields were not applied, so the trade stays unchanged.";
            return;
          }
          if (providerText.includes("hyperliquid")) applyDetectedValue(provider, "HYPERLIQUID", "provider", fields);
          else if (providerText.includes("bitstamp")) applyDetectedValue(provider, "BITSTAMP", "provider", fields);
          const side = readLabeledValue(text, ["side", "direction", "position"]);
          const directionMatch = /\\b(long|short)\\b/i.exec(side === undefined ? (compact?.entryDirection ?? text) : side);
          applyDetectedValue(direction, directionMatch?.[1]?.toUpperCase(), "direction", fields);
          applyDetectedValue(entryPrice, numericValue(readLabeledValue(text, ["entry", "entry price", "open", "open price", "opened price", "fill price"])) ?? compact?.entryPrice?.replace(",", "."), "entry price", fields);
          applyDetectedValue(exitPrice, numericValue(readLabeledValue(text, ["exit", "exit price", "close", "close price", "closed price"])) ?? compact?.exitPrice?.replace(",", "."), "exit price", fields);
          applyDetectedValue(entryAmountUsd, numericValue(readLabeledValue(text, ["position value", "notional", "position size usd", "trade value", "value usd", "margin"])), "entry amount", fields);
          applyDetectedValue(stopLoss, numericValue(readLabeledValue(text, ["stop loss", "sl", "stop"])), "stop loss", fields);
          applyDetectedValue(takeProfit, numericValue(readLabeledValue(text, ["take profit", "tp", "target"])), "take profit", fields);
          applyDetectedValue(declaredLeverage, numericValue(readLabeledValue(text, ["leverage", "lev"])) ?? compact?.leverage?.replace(",", "."), "leverage", fields);
          if (/\bmargin\b/i.test(text) && !/\b(?:position value|notional|position size)\b/i.test(text)) entryAmountMode.value = "MARGIN";
          updateEntryAmountMode();
          const zone = zoneForSubmission();
          const importedEntryTime = explicitTimestamp(readLabeledValue(text, ["entry time", "entry at", "opened at", "open time", "opened time"]));
          const importedExitTime = explicitTimestamp(readLabeledValue(text, ["exit time", "exit at", "closed at", "close time", "closed time"]));
          const compactEntryTime = dayMonthLocalTimestamp(compact?.entryTime);
          const compactExitTime = dayMonthLocalTimestamp(compact?.exitTime);
          applyDetectedValue(entry, importedEntryTime === undefined ? compactEntryTime : formatLocalDatetime(importedEntryTime, zone), "entry time", fields);
          applyDetectedValue(exit, importedExitTime === undefined ? compactExitTime : formatLocalDatetime(importedExitTime, zone), "exit time", fields);
          if (fields.length === 0) {
            importStatus.textContent = "No supported labels were recognised. Use lines such as Symbol: SOL, Side: LONG, Entry price: 100 and Exit price: 104.";
            return;
          }
          const missingTimes = (importedEntryTime === undefined && compactEntryTime === undefined) || (importedExitTime === undefined && compactExitTime === undefined);
          const compactTimeNotice = compactEntryTime !== undefined && compactExitTime !== undefined ? " Compact day-month timestamps were read in the selected " + zone + " time zone; check them before you build the review." : "";
          importStatus.textContent = "Filled " + fields.join(", ") + ". Check every field" + (missingTimes ? "; times need an explicit UTC or offset timestamp before they can be filled." : ".") + compactTimeNotice + " Nothing has been requested or saved.";
        });
        form.addEventListener("submit", (event) => {
          try {
            if (editDraft !== undefined && activeEditReviewId !== "") setFieldValue("editReviewId", activeEditReviewId);
            const turnstileToken = document.getElementById("turnstile-token");
            if (turnstileToken !== null && turnstileToken.value.trim() === "") {
              throw new Error("Complete the quick human check before building the review.");
            }
            asset.value = asset.value.trim().toUpperCase();
            if (!/^[A-Z0-9-]{2,15}$/.test(asset.value)) {
              throw new Error("Enter a token symbol using 2–15 letters, numbers or hyphens.");
            }
            const zone = zoneForSubmission();
            const entryUtc = localClockToUtc(entry.value, zone);
            const exitUtc = localClockToUtc(exit.value, zone);
            if (Date.parse(exitUtc) <= Date.parse(entryUtc)) throw new Error("An actual exit time must be after the first entry time.");
            if (Date.parse(exitUtc) > Date.now()) throw new Error("Exit time must not be in the future.");
            for (const localField of form.querySelectorAll(".additional-level-local")) {
              const levelAt = localClockToUtc(localField.value, zone);
              if (Date.parse(levelAt) <= Date.parse(entryUtc) || Date.parse(levelAt) > Date.now()) throw new Error("Each added entry, exit or revised level must fall after the first entry and cannot be in the future.");
              const hiddenName = localField.dataset.levelAtName;
              let hidden = form.querySelector('[data-level-hidden="' + hiddenName + '"]');
              if (hidden === null) {
                hidden = document.createElement("input");
                hidden.type = "hidden";
                hidden.name = hiddenName;
                hidden.dataset.levelHidden = hiddenName;
                form.append(hidden);
              }
              hidden.value = levelAt;
            }
            entryAt.value = entryUtc;
            exitAt.value = exitUtc;
            timeZone.value = zone;
            const totalExitShare = [exitSharePercent, ...additionalExits.querySelectorAll('input[name$="SharePercent"]')].reduce((sum, field) => sum + (Number(field.value) || 0), 0);
            if (Math.abs(totalExitShare - 100) > .0001) throw new Error("Actual exit shares must add up to 100%.");
          } catch (error) {
            event.preventDefault();
            window.alert(error instanceof Error ? error.message : "The review times could not be read.");
          }
        });
        setup.addEventListener("change", updateSetupHelp);
        updateSetupHelp();
         updateEntryAmountMode();
         updateExitAllocation();
         restoreEditDraft();
         if (activeEditReviewId !== "" && editDraft !== undefined) {
           window.history.replaceState(null, "", "/demo/post-trade-review");
         }
         updateSetupHelp();

        const journalKey = "keldavo.post-trade-review.private-journal.v1";
        const journalList = document.getElementById("journal-list");
        const journalClear = document.getElementById("journal-clear");
        function readJournal() {
          try {
            const parsed = JSON.parse(window.localStorage.getItem(journalKey) || "[]");
            return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry === "object") : [];
          } catch { return []; }
        }
        function writeJournal(entries) {
          try { window.localStorage.setItem(journalKey, JSON.stringify(entries)); return true; }
          catch { return false; }
        }
        function localReviewUrl(value) {
          try {
            const url = new URL(String(value || ""), window.location.origin);
            if (url.origin !== window.location.origin || url.pathname !== "/demo/post-trade-review/report") return undefined;
            if (url.searchParams.get("provider") === "BITSTAMP") {
              url.searchParams.delete("declaredLeverage");
              url.searchParams.set("entryAmountMode", "POSITION_VALUE");
            }
            return url;
          } catch { return undefined; }
        }
        function savedDraft(entry) {
          return entry?.draft && typeof entry.draft === "object" && !Array.isArray(entry.draft) ? entry.draft : undefined;
        }
        function hasReviewSnapshot(entry) {
          return typeof entry?.reviewSnapshot === "string" && entry.reviewSnapshot.length > 0;
        }
        function reopenDraft(entry) {
          const saved = savedDraft(entry);
          if (saved === undefined) return false;
          const reviewId = String(entry.reviewId || "");
          const draft = { ...saved, editReviewId: reviewId };
          try {
            window.localStorage.setItem(editDraftKey, JSON.stringify({ reviewId, draft }));
            window.location.assign("/demo/post-trade-review?edit=1&editReviewId=" + encodeURIComponent(reviewId));
            return true;
          } catch { return false; }
        }
        function recordedOutcome(value, detail) {
          const percentage = Number(value);
          if (!Number.isFinite(percentage)) {
            return { tone: "neutral", value: "—", detail: "Result unavailable from this earlier journal entry.", accessibleLabel: "Recorded trade result unavailable" };
          }
          const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(percentage);
          return {
            tone: percentage > 0 ? "positive" : percentage < 0 ? "negative" : "neutral",
            value: (percentage > 0 ? "+" : "") + formatted + "%",
            detail,
            accessibleLabel: "Recorded trade result " + (percentage > 0 ? "+" : "") + formatted + "%",
          };
        }
        function finiteNumber(value) {
          const parsed = Number(value);
          return Number.isFinite(parsed) ? parsed : undefined;
        }
        function directionalResultFromReport(reportUrl) {
          if (reportUrl === undefined) return undefined;
          const entryPrice = finiteNumber(reportUrl.searchParams.get("entryPrice"));
          const exitPrice = finiteNumber(reportUrl.searchParams.get("exitPrice"));
          const direction = String(reportUrl.searchParams.get("direction") || "").toUpperCase();
          if (entryPrice === undefined || exitPrice === undefined || entryPrice <= 0) return undefined;
          if (direction === "LONG") return ((exitPrice - entryPrice) / entryPrice) * 100;
          if (direction === "SHORT") return ((entryPrice - exitPrice) / entryPrice) * 100;
          return undefined;
        }
        function leverageLabel(value) {
          const leverage = finiteNumber(value);
          if (leverage === undefined || leverage < 1) return undefined;
          const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(leverage);
          return formatted + "×";
        }
        function isSpotJournalEntry(entry, reportUrl) {
          if (String(entry.marketType || "").toUpperCase() === "SPOT") return true;
          if (String(entry.instrument || "").toUpperCase().includes("-SPOT")) return true;
          return String(entry.provider || "").toLowerCase().includes("bitstamp spot") || reportUrl?.searchParams.get("provider") === "BITSTAMP";
        }
        function journalOutcome(entry, reportUrl, isSpot) {
          const marginReturn = finiteNumber(entry.returnOnDeclaredMarginPercent);
          if (!isSpot && marginReturn !== undefined) return recordedOutcome(marginReturn, "Gross return on declared margin, based on the recorded fills and exit allocations.");
          const savedOutcome = finiteNumber(entry.recordedDirectionalPercentChange);
          if (savedOutcome !== undefined) {
            return recordedOutcome(savedOutcome, isSpot ? "Completed-trade return on the declared cash position." : "Completed-trade result from this earlier journal entry. Margin-return details were not retained.");
          }
          return recordedOutcome(directionalResultFromReport(reportUrl), isSpot ? "Completed-trade price move from the saved review." : "Completed-trade price move from this earlier journal entry.");
        }
        function amountLabel(value, label) {
          const amount = finiteNumber(value);
          if (amount === undefined || amount <= 0) return undefined;
          return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + " " + label;
        }
        function grossPnlLabel(value) {
          const amount = finiteNumber(value);
          if (amount === undefined) return undefined;
          const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(amount));
          return (amount > 0 ? "+" : amount < 0 ? "−" : "") + formatted + " gross";
        }
        function journalChronology(entry) {
          const completedAt = Date.parse(String(entry.exitAt || entry.entryAt || entry.savedAt || ""));
          return Number.isFinite(completedAt) ? completedAt : 0;
        }
        function revisionLabel(entry) {
          const updates = Math.max(0, Math.min(5, Math.floor(finiteNumber(entry.revisionCount) || 0)));
          return updates === 0 ? "Original record." : "Updated " + updates + " of 5 allowed times.";
        }
        function renderJournal() {
          const entries = readJournal().sort((left, right) => journalChronology(right) - journalChronology(left)).slice(0, 12);
          journalList.replaceChildren();
          journalClear.hidden = entries.length === 0;
          if (entries.length === 0) {
            const empty = document.createElement("p");
            empty.className = "journal-empty";
            empty.textContent = "No reviews saved in this browser yet.";
            journalList.append(empty);
            return;
          }
          for (const entry of entries) {
            const row = document.createElement("article");
            row.className = "journal-entry";
             const reportUrl = localReviewUrl(entry.reportUrl);
             const draft = savedDraft(entry);
            const isSpot = isSpotJournalEntry(entry, reportUrl);
            const outcome = journalOutcome(entry, reportUrl, isSpot);
            const leverage = isSpot ? undefined : leverageLabel(entry.declaredLeverage ?? reportUrl?.searchParams.get("declaredLeverage"));
            const grossPnl = grossPnlLabel(entry.declaredGrossPnlUsd);
            const margin = !isSpot ? amountLabel(entry.totalDeclaredMarginUsd, "declared margin") : undefined;
            const savedPositionValue = entry.totalEntryNotionalUsd ?? (isSpot ? reportUrl?.searchParams.get("entryAmountUsd") : undefined);
            const position = amountLabel(savedPositionValue, isSpot ? "cash position" : "position value");
            row.dataset.outcome = outcome.tone;
            const description = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = String(entry.instrument || "Trade review") + " · " + String(entry.direction || "") + (leverage === undefined ? "" : " · " + leverage);
            const detail = document.createElement("span");
            detail.textContent = String(entry.provider || "Market-data source") + " · " + String(entry.setup || "Declared setup") + " · saved " + new Date(String(entry.savedAt || "")).toLocaleString();
            const amounts = document.createElement("span");
            amounts.className = "journal-amounts";
            amounts.textContent = margin === undefined ? (position === undefined ? "Recorded amounts unavailable from this earlier journal entry." : "Declared " + position + ".") : "Declared " + margin + " → Calculated " + (position || "position value unavailable") + ".";
            const outcomeLabel = document.createElement("span");
            outcomeLabel.className = "journal-outcome";
            outcomeLabel.textContent = outcome.detail + " " + revisionLabel(entry);
            description.append(title, detail, amounts, outcomeLabel);
            row.append(description);
            const side = document.createElement("div");
            side.className = "journal-side";
            const outcomeValue = document.createElement("strong");
            outcomeValue.className = "journal-result";
            outcomeValue.textContent = outcome.value;
            outcomeValue.setAttribute("aria-label", outcome.accessibleLabel);
            side.append(outcomeValue);
            if (grossPnl !== undefined) {
              const gross = document.createElement("span");
              gross.className = "journal-gross";
              gross.textContent = grossPnl;
              side.append(gross);
            }
             if (hasReviewSnapshot(entry) || draft !== undefined) {
               const open = document.createElement("button");
               open.type = "button";
               open.className = "journal-action";
               if (hasReviewSnapshot(entry)) {
                 open.textContent = "Open review";
                 open.addEventListener("click", () => window.location.assign("/demo/post-trade-review/saved?reviewId=" + encodeURIComponent(String(entry.reviewId || ""))));
               } else {
                 open.textContent = "Review unavailable";
                 open.disabled = true;
                 open.title = "This earlier entry was saved before local review copies were available. Modify it and update the journal once to add one.";
               }
               side.append(open);
               if (draft !== undefined) {
                 const modify = document.createElement("button");
                 modify.type = "button";
                 modify.className = "journal-action";
                 modify.textContent = "Modify trade";
                 modify.addEventListener("click", () => reopenDraft(entry));
                 side.append(modify);
               }
            }
            row.append(side);
            journalList.append(row);
          }
        }
        journalClear.addEventListener("click", () => { if (writeJournal([])) renderJournal(); });
        renderJournal();
      })();
    </script>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
