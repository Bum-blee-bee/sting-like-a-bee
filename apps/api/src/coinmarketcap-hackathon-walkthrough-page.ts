export function renderCoinMarketCapHackathonWalkthroughPage(options: {
  readonly contextEnabled: boolean;
}): string {
  const marketContextStatus = options.contextEnabled
    ? `<span class="status-dot" aria-hidden="true"></span><strong>Live market context is connected.</strong> The Evidence Canvas exposes an authenticated, timestamped market snapshot for inspection.`
    : `<span class="status-dot muted" aria-hidden="true"></span><strong>Live market context is unavailable on this server.</strong> The workflow remains explorable, but no market context will be simulated or substituted.`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo · Post-trade evidence demo</title>
    <style>
      :root { color-scheme:dark; font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background:#030504; color:#edfdf5; }
      * { box-sizing:border-box; } body { min-width:320px; margin:0; background:linear-gradient(180deg,#080b0a 0%,#030504 48%,#000 100%); }
      main { width:min(1180px,calc(100% - 32px)); margin:0 auto; padding:clamp(2.5rem,5vw,4.5rem) 0 4.5rem; }
      .eyebrow { margin:0; color:#65dca5; font-size:.76rem; font-weight:850; letter-spacing:.13em; text-transform:uppercase; }
      .hero { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(280px,.75fr); align-items:end; gap:clamp(2rem,6vw,6rem); padding:clamp(1rem,3vw,2rem) 0 clamp(2.25rem,5vw,3.75rem); border-bottom:1px solid rgba(77,175,124,.32); }
      h1 { max-width:13ch; margin:.7rem 0 1.1rem; font-size:clamp(2.65rem,5.8vw,4.85rem); letter-spacing:-.07em; line-height:.92; }
      .lead { max-width:60ch; margin:0; color:#c1ddce; font-size:clamp(1rem,1.4vw,1.12rem); line-height:1.62; }
      .hero-side { display:grid; gap:14px; padding:20px; border:1px solid rgba(38,163,109,.62); border-radius:18px; background:#080e0b; box-shadow:0 20px 55px rgba(0,0,0,.3); }
      .hero-side h2 { margin:0; font-size:1.15rem; letter-spacing:-.025em; } .hero-side p { margin:0; color:#b4d4c3; line-height:1.55; }
      .status { display:flex; align-items:flex-start; gap:9px; margin:0; color:#b9ddca; font-size:.91rem; line-height:1.5; } .status strong { color:#e6fff3; }
      .status-dot { width:9px; height:9px; flex:0 0 9px; margin-top:.38rem; border-radius:50%; background:#58d99b; box-shadow:0 0 0 4px rgba(88,217,155,.12); } .status-dot.muted { background:#c5a466; box-shadow:0 0 0 4px rgba(197,164,102,.12); }
      .actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:1.65rem; } .button { display:inline-flex; min-height:48px; align-items:center; justify-content:center; border:1px solid #38b87b; border-radius:12px; padding:0 18px; background:#19a86b; color:#02140b; font-weight:850; text-decoration:none; } .button:hover { background:#30be7d; } .button.secondary { border-color:#287653; background:#050907; color:#d5f1e1; } .button.secondary:hover { background:#0b1c13; }
      .section-heading { display:flex; align-items:end; justify-content:space-between; gap:20px; margin:clamp(2.5rem,6vw,4.5rem) 0 18px; } .section-heading h2 { margin:.4rem 0 0; font-size:clamp(1.65rem,3vw,2.35rem); letter-spacing:-.05em; } .section-heading p { max-width:46ch; margin:0; color:#a9c9b8; line-height:1.5; text-align:right; }
      .steps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; } .step { min-height:235px; padding:22px; border:1px solid rgba(35,126,83,.72); border-radius:17px; background:radial-gradient(circle at 100% 0,rgba(27,151,99,.17),transparent 42%),#070b09; } .step-number { display:grid; width:32px; height:32px; place-items:center; border:1px solid #3a9a6c; border-radius:50%; color:#73e3ad; font-size:.83rem; font-weight:900; } .step h3 { margin:18px 0 9px; font-size:1.18rem; letter-spacing:-.025em; } .step p { margin:0; color:#b7d5c5; line-height:1.55; }
      .split { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-top:14px; } .panel { padding:24px; border:1px solid rgba(35,126,83,.72); border-radius:17px; background:#070b09; } .panel h2 { margin:.45rem 0 12px; font-size:1.35rem; letter-spacing:-.035em; } .panel p { margin:0; color:#bdd9ca; line-height:1.58; } .panel ul { display:grid; gap:10px; margin:16px 0 0; padding:0; list-style:none; color:#d8eee2; line-height:1.45; } .panel li { position:relative; padding-left:18px; } .panel li::before { position:absolute; left:0; color:#69dba5; content:"•"; } .panel.limit { border-color:#6b5b36; background:#0c0c08; } .panel.limit li::before { color:#e5bc63; }
      .source-line { display:flex; align-items:flex-start; gap:10px; margin-top:14px; padding-top:14px; border-top:1px solid rgba(96,183,136,.24); color:#9fc7b3; font-size:.88rem; line-height:1.5; } .source-line strong { color:#dff8e9; }
      .closing { display:grid; justify-items:center; margin-top:clamp(3rem,7vw,5.5rem); padding:clamp(2rem,5vw,3.3rem); border:1px solid #2d7654; border-radius:22px; background:radial-gradient(ellipse at 50% 0,rgba(39,132,88,.28),transparent 72%),#06130d; text-align:center; } .closing h2 { max-width:18ch; margin:.5rem 0 .8rem; font-size:clamp(1.75rem,3.8vw,3rem); letter-spacing:-.055em; } .closing p { max-width:61ch; margin:0; color:#b8d7c7; line-height:1.58; } .closing .actions { justify-content:center; }
      footer { margin-top:24px; color:#7f9f8e; font-size:.8rem; line-height:1.5; text-align:center; }
      @media (max-width:760px) { main { width:min(100% - 24px,1180px); padding-top:2rem; } .hero,.split { grid-template-columns:1fr; } .hero { align-items:start; } .section-heading { display:block; } .section-heading p { margin-top:10px; text-align:left; } .steps { grid-template-columns:1fr; } .step { min-height:0; } }
    </style>
  </head>
  <body>
    <main>
      <header class="hero">
        <div>
          <p class="eyebrow">Keldavo demo · Post-trade evidence workspace</p>
          <h1>Make a completed trade easier to understand.</h1>
          <p class="lead">Keldavo turns the details of a trade you have already closed into a private, reviewable record. Your declared fills and levels sit beside closed market evidence and timestamped market context, so you can see what happened without turning the result into a prediction.</p>
          <div class="actions"><a class="button" href="/demo/post-trade-review">Review a completed trade <span aria-hidden="true">→</span></a><a class="button secondary" href="/demo/evidence-canvas">Explore the Evidence Canvas</a></div>
        </div>
        <aside class="hero-side" aria-label="What this demo contains">
          <p class="eyebrow">Inside this demo</p>
          <h2>One connected workflow, three clear stages.</h2>
          <p>Reconstruct a completed trade, inspect the evidence behind its review, then keep the result in your private journal.</p>
          <p class="status">${marketContextStatus}</p>
        </aside>
      </header>

      <section aria-labelledby="how-it-works"><div class="section-heading"><div><p class="eyebrow">How it works</p><h2 id="how-it-works">From trade memory to a record you can revisit.</h2></div><p>Start with a trade that is over, reconstruct its path, then decide which evidence and reflection belong in your private record.</p></div>
        <div class="steps">
          <article class="step"><div class="step-number">01</div><h3>Record what happened</h3><p>Enter direction, entry and exit. Add partial fills, stops, targets and leverage only when they were part of the completed trade.</p></article>
          <article class="step"><div class="step-number">02</div><h3>Place it in context</h3><p>Keldavo compares the declared trade window with closed source candles. Its separate Evidence Canvas lets you inspect a timestamped market snapshot without presenting it as a reconstruction of that past window.</p></article>
          <article class="step"><div class="step-number">03</div><h3>Read the review</h3><p>See reconstructed trade metrics, the observed price window and concise limits. Save a private browser-only journal entry if you want to return to it.</p></article>
        </div>
      </section>

      <section class="split" aria-label="What the review can and cannot establish">
        <article class="panel"><p class="eyebrow">What you can inspect</p><h2>Facts with their scope kept intact.</h2><p>The review makes the evidence useful without pretending it knows more than it does.</p><ul><li>Declared entries, exits and a weighted average entry when multiple fills are recorded.</li><li>Historical price movement, declared targets and stops, plus closed-candle context.</li><li>Broader market measures such as BTC, ETH and SOL context, market breadth and benchmark data.</li><li>Source and freshness details: capture time, cache state and packet fingerprint.</li></ul><p class="source-line"><span class="status-dot" aria-hidden="true"></span><span><strong>Market context is powered by CoinMarketCap API.</strong> It is timestamped research evidence, kept separate from the historical trade reconstruction.</span></p></article>
        <article class="panel limit"><p class="eyebrow">What stays outside the record</p><h2>Clear boundaries make the review more useful.</h2><p>Some facts belong to the trader or the execution venue, not to a market-data review.</p><ul><li>It cannot prove where an order was filled, its sequence, fees, funding or slippage.</li><li>It does not access account capital, wallet data or an exchange account.</li><li>It does not grade a person, forecast a market or recommend a future trade.</li><li>If a market packet cannot be retrieved, Keldavo labels that layer unavailable instead of replacing it with invented data.</li></ul></article>
      </section>

      <section class="closing" aria-labelledby="start-review"><p class="eyebrow">Ready when the trade is finished</p><h2 id="start-review">Keep the decision yours. Keep the evidence readable.</h2><p>Begin with one completed trade, then use the report and private journal to notice patterns over time on your own terms.</p><div class="actions"><a class="button" href="/demo/post-trade-review">Open trade review <span aria-hidden="true">→</span></a></div></section>
      <footer><strong>Keldavo Labs presents Keldavo Journal</strong> — a focused post-trade evidence workflow from the wider Keldavo product.</footer>
    </main>
  </body>
</html>`;
}
