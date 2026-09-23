import { afterEach, describe, expect, it } from "vitest";

import {
  createCoinMarketCapMarketContextSnapshotComparison,
  type CoinMarketCapMarketContext,
  type CoinMarketCapPostTradeBenchmark,
  type CoinMarketCapPostTradeEnrichment,
  type CoinMarketCapResearchContextEvidenceLedger,
} from "@atlas/coinmarketcap-market-context";
import type {
  AtlasResearchHistoricalCandleQuery,
  ResearchCandleInterval,
} from "@atlas/contracts";
import {
  sealHistoricalCandleSnapshot,
  type HistoricalCandleSource,
} from "@atlas/market-data-research";
import { buildServer } from "./server.js";

const servers = [] as ReturnType<typeof buildServer>[];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
});

describe("Atlas read-only API", () => {
  it("reports execution as disabled", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      execution: "disabled",
      status: "ok",
    });
  });

  it("can expose only the public demo and health check", async () => {
    const server = buildServer({ publicDemoOnly: true });
    servers.push(server);

    const health = await server.inject({ method: "GET", url: "/health" });
    const landing = await server.inject({ method: "GET", url: "/" });
    const demo = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review",
    });
    const journal = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/journal",
    });
    const savedReview = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/saved?reviewId=example-review",
    });
    const brandAsset = await server.inject({
      method: "GET",
      url: "/assets/keldavo-k-emerald.png",
    });
    const internalResearch = await server.inject({
      method: "GET",
      url: "/v1/simulations/sol-usdc/decision-trace",
    });
    const rawMarketContext = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap",
    });

    expect(health.statusCode).toBe(200);
    expect(landing.statusCode).toBe(302);
    expect(landing.headers.location).toBe("/demo/coinmarketcap-hackathon");
    expect(demo.statusCode).toBe(200);
    expect(demo.headers["cache-control"]).toBe("no-store, max-age=0");
    expect(demo.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(journal.statusCode).toBe(200);
    expect(journal.headers["cache-control"]).toBe("no-store, max-age=0");
    expect(journal.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(journal.body).toContain("Your completed trades, in one place.");
    expect(journal.body).toContain("Journal patterns");
    expect(journal.body).toContain("Comparable groups");
    expect(journal.body).toContain("View private reflection");
    expect(journal.body).toContain("Plan evidence:");
    expect(journal.body).toContain("newest completed trade first");
    expect(journal.body).toContain("Update limit reached");
    expect(journal.body).toContain("Positive margin return");
    expect(journal.body).toContain("Labelled evidence");
    expect(journal.body).toContain('View " + entry.evidenceAttachments.length');
    expect(journal.body).toContain("Trader note:");
    expect(savedReview.statusCode).toBe(200);
    expect(savedReview.headers["cache-control"]).toBe("no-store, max-age=0");
    expect(savedReview.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(savedReview.body).toContain("Saved review unavailable");
    expect(savedReview.body).toContain("reviewSnapshot");
    expect(savedReview.body).toContain("textarea, select, option");
    expect(savedReview.body).toContain("document.body.replaceChildren");
    for (const page of [journal.body, savedReview.body]) {
      const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        (match) => match[1] ?? "",
      );
      expect(scripts).not.toHaveLength(0);
      for (const script of scripts)
        expect(() => new Function(script)).not.toThrow();
    }
    expect(brandAsset.statusCode).toBe(200);
    expect(brandAsset.headers["content-type"]).toContain("image/png");
    expect(internalResearch.statusCode).toBe(404);
    expect(rawMarketContext.statusCode).toBe(404);
  });

  it("keeps every top-level demo destination available in public mode", async () => {
    const server = buildServer({ publicDemoOnly: true });
    servers.push(server);

    const responses = await Promise.all(
      [
        "/demo/coinmarketcap-hackathon",
        "/demo/evidence-canvas",
        "/demo/post-trade-review",
        "/demo/post-trade-review/journal",
        "/demo/evidence-audit",
      ].map((url) => server.inject({ method: "GET", url })),
    );

    for (const response of responses) {
      expect(response.statusCode).toBe(200);
      expect(response.headers["content-type"]).toContain("text/html");
      expect(response.body).toContain('aria-label="Keldavo demo navigation"');
      expect(response.body).toContain("Keldavo Journal");
      expect(response.body).toContain("Post-trade review");
    }
  });

  it("sets a conservative browser security baseline for public demo pages", async () => {
    const server = buildServer({ publicDemoOnly: true });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review",
    });

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
    expect(response.headers["strict-transport-security"]).toContain(
      "max-age=31536000",
    );
    expect(response.headers["permissions-policy"]).toContain("camera=()");
    expect(response.headers["cross-origin-resource-policy"]).toBe(
      "same-origin",
    );
    expect(response.headers["origin-agent-cluster"]).toBe("?1");
    expect(response.headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(response.headers["content-security-policy"]).toContain(
      "worker-src 'none'",
    );
    expect(response.headers["cache-control"]).toBe("no-store, max-age=0");
    expect(response.headers["x-robots-tag"]).toBe("noindex, nofollow");
  });

  it("limits repeated public report requests without affecting the local product", async () => {
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      publicDemoOnly: true,
      reportRequestRateLimit: { maxRequests: 1, windowMs: 60_000 },
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const url =
      "/demo/post-trade-review/report?provider=BITSTAMP&asset=SOL&interval=5m&direction=LONG&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104";
    const first = await server.inject({ method: "GET", url });
    const limited = await server.inject({ method: "GET", url });

    expect(first.statusCode).toBe(200);
    expect(limited.statusCode).toBe(429);
    expect(limited.headers["retry-after"]).toBe("60");
    expect(limited.body).toContain("To protect this public demo");
  });

  it("requires a verified Turnstile token only when the public widget is configured", async () => {
    const verificationRequests: Array<{
      readonly token: string;
      readonly remoteIp: string;
      readonly action: string;
    }> = [];
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      turnstile: {
        siteKey: "0x-test-site-key",
        async verify(input) {
          verificationRequests.push(input);
          return input.token === "verified-token";
        },
      },
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const url =
      "/demo/post-trade-review/report?provider=BITSTAMP&asset=SOL&interval=5m&direction=LONG&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104";
    const form = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review",
    });
    const missing = await server.inject({ method: "GET", url });
    const verified = await server.inject({
      method: "POST",
      url: "/demo/post-trade-review/report",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams({
        provider: "BITSTAMP",
        asset: "SOL",
        interval: "5m",
        direction: "LONG",
        setup: "CHART_STRUCTURE",
        entryAt: "2026-08-24T10:00:00.000Z",
        entryPrice: "100",
        exitAt: "2026-08-24T10:20:00.000Z",
        exitPrice: "104",
        editReviewId: "earlier-local-review",
        turnstileToken: "verified-token",
        "cf-turnstile-response":
          "cloudflare-token-which-must-not-reach-the-url",
      }).toString(),
    });
    const replay = await server.inject({
      method: "GET",
      url: String(verified.headers.location),
      headers: { cookie: String(verified.headers["set-cookie"]) },
    });

    expect(form.body).toContain("Quick human check");
    expect(form.body).toContain("0x-test-site-key");
    expect(form.body).toContain('method="post"');
    expect(missing.statusCode).toBe(403);
    expect(missing.body).toContain("human check has expired");
    expect(verified.statusCode).toBe(303);
    expect(verified.headers.location).toBe("/demo/post-trade-review/report");
    expect(verified.headers.location).not.toContain("turnstileReplay=");
    expect(verified.headers.location).not.toContain("turnstileToken");
    expect(verified.headers.location).not.toContain("cf-turnstile-response");
    expect(verified.headers["set-cookie"]).toContain(
      "__Host-keldavo-human-review=",
    );
    expect(verified.headers["set-cookie"]).toContain("HttpOnly");
    expect(verified.headers["set-cookie"]).toContain("Secure");
    expect(verified.headers["set-cookie"]).toContain("SameSite=Lax");
    expect(replay.statusCode).toBe(200);
    expect(replay.headers["cache-control"]).toBe("no-store, max-age=0");
    expect(replay.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(verificationRequests.at(-1)).toMatchObject({
      action: "post-trade-review",
      token: "verified-token",
    });
    expect(replay.body).toContain("const record =");
    expect(replay.body).toContain('"draft"');
    expect(replay.body).toContain('"editReviewId":"earlier-local-review"');
    expect(replay.body).toContain("const draftEditReviewId");
    expect(replay.body).toContain(
      "const draft = { ...record.draft, editReviewId: record.reviewId }",
    );
    expect(replay.body).not.toContain(
      "cloudflare-token-which-must-not-reach-the-url",
    );
  });

  it("keeps CoinMarketCap outbound context disabled until the server opts in", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap",
    });
    const receiptResponse = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/evidence-receipt",
    });
    const comparisonResponse = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/snapshot-comparison",
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      status: "COINMARKETCAP_CONTEXT_DISABLED",
      boundaries: {
        historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(receiptResponse.statusCode).toBe(503);
    expect(receiptResponse.json()).toMatchObject({
      status: "COINMARKETCAP_CONTEXT_DISABLED",
      boundaries: { execution: "UNAVAILABLE" },
    });
    expect(comparisonResponse.statusCode).toBe(503);
    expect(comparisonResponse.json()).toMatchObject({
      status: "COINMARKETCAP_CONTEXT_DISABLED",
      boundaries: { execution: "UNAVAILABLE" },
    });
  });

  it("provides a product-led demo overview without fetching market data", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/coinmarketcap-hackathon",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain('aria-label="Keldavo demo navigation"');
    expect(response.body).toContain(
      "grid-template-columns:repeat(2,minmax(0,1fr))",
    );
    expect(response.body).toContain("width: min(calc(100% - 24px), 1180px)");
    expect(response.body).toContain('href="/demo/post-trade-review/journal"');
    expect(response.body).toContain(
      "Keldavo demo · Post-trade evidence workspace",
    );
    expect(response.body).toContain(
      "Make a completed trade easier to understand.",
    );
    expect(response.body).toContain("Review a completed trade");
    expect(response.body).toContain(
      "From trade memory to a record you can revisit.",
    );
    expect(response.body).toContain(
      "Market context is powered by CoinMarketCap API.",
    );
    expect(response.body).toContain("What stays outside the record");
    expect(response.body).toContain('href="/demo/evidence-canvas"');
    expect(response.body).not.toContain(
      'href="/v1/market-context/coinmarketcap/evidence-receipt"',
    );
  });

  it("guides a completed trade into a read-only provider-backed review", async () => {
    const queries: AtlasResearchHistoricalCandleQuery[] = [];
    const benchmarkRequests: Array<{
      readonly entryAt: string;
      readonly exitAt: string;
      readonly reviewInterval: ResearchCandleInterval;
    }> = [];
    const enrichmentRequests: Array<{
      readonly asset: string;
      readonly entryAt: string;
      readonly exitAt: string;
    }> = [];
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        queries.push(query);
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
      coinMarketCapPostTradeBenchmarkSource: {
        async fetchHistoricalBenchmark(input) {
          benchmarkRequests.push(input);
          return postTradeBenchmarkFixture();
        },
      },
      coinMarketCapPostTradeEnrichmentSource: {
        async fetchHistoricalEnrichment(input) {
          enrichmentRequests.push(input);
          return postTradeEnrichmentFixture();
        },
      },
    });
    servers.push(server);

    const formResponse = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review?editReviewId=earlier-local-review",
    });
    const reportResponse = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=HYPERLIQUID&asset=SOL&interval=5m&direction=LONG&setup=EMA_BOUNCE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&entryAmountMode=MARGIN&entryAmountUsd=50&entry2At=2026-08-24T10%3A05%3A00.000Z&entry2Price=99&entry2AmountUsd=50&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104&stopLoss=98&stopLoss2At=2026-08-24T10%3A10%3A00.000Z&stopLoss2=99.5&takeProfit=103&takeProfit2At=2026-08-24T10%3A15%3A00.000Z&takeProfit2=105&declaredLeverage=3&editReviewId=earlier-local-review",
    });

    expect(formResponse.statusCode).toBe(200);
    expect(formResponse.body).toContain("Chart structure");
    expect(formResponse.body).not.toContain("Tattoo structure");
    expect(formResponse.body).toContain("Token symbol · USD spot market");
    expect(formResponse.body).toContain("USDC-collateral perpetual");
    expect(formResponse.body).not.toContain("USDT perpetual market");
    expect(formResponse.body).toContain('name="asset"');
    expect(formResponse.body).toContain(
      'name="asset" id="asset" type="text" value="BTC"',
    );
    expect(formResponse.body).toContain('id="declared-leverage-label" hidden');
    expect(formResponse.body).toContain('id="declared-leverage" type="number"');
    expect(formResponse.body).toContain('placeholder="e.g. 3 for 3×" disabled');
    expect(formResponse.body).toContain("Private local journal");
    expect(formResponse.body).toContain("Modify the completed trade");
    expect(formResponse.body).toContain("Apply changes →");
    expect(formResponse.body).toContain("restoreEditDraft");
    expect(formResponse.body).toContain(
      'if (name === "editReviewId") return activeEditReviewId || null',
    );
    expect(formResponse.body).toContain(
      'setFieldValue("editReviewId", activeEditReviewId)',
    );
    expect(formResponse.body).toContain("const serverEditReviewId");
    expect(formResponse.body).toContain('name="editReviewId"');
    expect(formResponse.body).toContain(
      'name="editReviewId" id="edit-review-id" value="earlier-local-review"',
    );
    expect(formResponse.body).toContain(
      "const draft = { ...saved, editReviewId: reviewId }",
    );
    expect(formResponse.body).toContain('data-outcome="positive"');
    expect(formResponse.body).toContain('data-outcome="negative"');
    expect(formResponse.body).toContain("journal-result");
    expect(formResponse.body).toContain("isSpotJournalEntry");
    expect(formResponse.body).toContain(
      'url.searchParams.delete("declaredLeverage")',
    );
    expect(formResponse.body).toContain("Declared margin");
    expect(formResponse.body).not.toContain("USD / USDT");
    expect(formResponse.body).toContain("directionalResultFromReport");
    expect(formResponse.body).toContain("Paste a completed trade");
    expect(formResponse.body).toContain(
      "Try five market-backed trade scenarios without entering data.",
    );
    expect(formResponse.body).toContain('id="load-guided-example"');
    expect(formResponse.body).toContain(
      'document.querySelectorAll("[data-test-scenario]")',
    );
    expect(formResponse.body).not.toContain(
      "document.querySelectorAll<HTMLButtonElement>",
    );
    const inlineScripts = [
      ...formResponse.body.matchAll(/<script>([\s\S]*?)<\/script>/g),
    ].map((match) => match[1] ?? "");
    expect(inlineScripts).not.toHaveLength(0);
    for (const script of inlineScripts) {
      expect(() => new Function(script)).not.toThrow();
    }
    expect(formResponse.body).toContain("Demo testing only");
    expect(formResponse.body).toContain("BTC spot rising-long scenario");
    expect(formResponse.body).toContain(
      "SOL comparison reversal-window scenario",
    );
    expect(formResponse.body).toContain("Explore Journal comparison");
    expect(formResponse.body).toContain('data-test-scenario="doge-perp-long"');
    expect(formResponse.body).toContain(
      'data-test-scenario="xrp-perp-partial"',
    );
    expect(formResponse.body).toContain(
      'const priceFieldName = group.kind === "entry" ? "entry" + index + "Price"',
    );
    expect(formResponse.body).toContain(
      'setFieldValue("entry" + number + "Price", extra.price)',
    );
    expect(formResponse.body).toContain('"price":"1.42970"');
    expect(formResponse.body).toContain("XRP perpetual partial-exit scenario");
    expect(formResponse.body).toContain("Chart structure v1 checks");
    expect(formResponse.body).toContain("Candle structure v1 reads");
    expect(formResponse.body).toContain("Fill detected fields");
    expect(formResponse.body).toContain("Time zone check.");
    expect(formResponse.body).toContain("compactCompletedTrade");
    expect(formResponse.body).toContain(
      "Compact day-month timestamps were read",
    );
    expect(formResponse.body).toContain("Market-data source");
    expect(formResponse.body).toContain("Chart detail");
    expect(formResponse.body).toContain("Chosen after exit.");
    expect(formResponse.body).toContain("not proof of my execution venue");
    expect(formResponse.body).toContain(
      "Turn a completed trade into a reviewable lesson.",
    );
    expect(formResponse.body).toContain("Detected zone");
    expect(formResponse.body).toContain("Stop loss");
    expect(formResponse.body).toContain("Declared leverage");
    expect(formResponse.body).toContain('id="amount-basis-section" hidden');
    expect(formResponse.body).toContain(
      "[hidden] { display: none !important; }",
    );
    expect(formResponse.body).toContain("Margin before leverage");
    expect(formResponse.body).not.toContain("Binance USDⓈ-M · USDT perpetual");
    expect(formResponse.body).toContain("+ Add entry");
    expect(formResponse.body).toContain("+ Add revised stop");
    expect(formResponse.body).toContain("+ Add revised target");
    expect(formResponse.body).not.toContain("CoinMarketCap");
    expect(reportResponse.statusCode).toBe(200);
    expect(reportResponse.headers["content-type"]).toContain("text/html");
    expect(reportResponse.body).toContain(
      "Review the trade. Keep the judgment yours.",
    );
    expect(reportResponse.body).toContain(
      "post-trade-hyperliquid-sol-long-1787565600000-1787566800000",
    );
    expect(reportResponse.body).toContain(
      'aria-label="Keldavo demo navigation"',
    );
    expect(reportResponse.body).toContain(
      'href="/demo/post-trade-review/journal"',
    );
    expect(reportResponse.body).toContain("createReviewSnapshot");
    expect(reportResponse.body).toContain(
      "reviewSnapshot: createReviewSnapshot(evidenceAttachments)",
    );
    expect(reportResponse.body).toContain("No private reflection was saved");
    expect(reportResponse.body).toContain(".review-actions");
    expect(reportResponse.body).toContain(
      "const draft = { ...record.draft, editReviewId: record.reviewId }",
    );
    const reportScripts = [
      ...reportResponse.body.matchAll(/<script>([\s\S]*?)<\/script>/g),
    ].map((match) => match[1] ?? "");
    for (const script of reportScripts) {
      expect(() => new Function(script)).not.toThrow();
    }
    expect(reportResponse.body).toContain("Declared leverage");
    expect(reportResponse.body).toContain("Return on declared margin");
    expect(reportResponse.body).toContain("Declared gross P&amp;L");
    expect(reportResponse.body).toContain(
      "Declared trade over selected market-data-source candles",
    );
    expect(reportResponse.body).toContain("Stop loss");
    expect(reportResponse.body).toContain("Take profit");
    expect(reportResponse.body).toContain("Trade debrief");
    expect(reportResponse.body).toContain("A measured reading of the trade");
    expect(reportResponse.body).toContain(
      "Final result versus the route taken",
    );
    expect(reportResponse.body).toContain(
      "This is the raw move in the direction you declared.",
    );
    expect(reportResponse.body).not.toContain(
      "Did your stated reason for exit match the reason you entered?",
    );
    expect(reportResponse.body).toContain("Your reflection");
    expect(reportResponse.body).toContain("Evidence enrichment");
    expect(reportResponse.body).toContain("Choose what belongs in the record");
    expect(reportResponse.body).toContain("SOL around entry and exit");
    expect(reportResponse.body).toContain("collectEvidenceAttachments");
    expect(reportResponse.body).toContain("What the data observed");
    expect(reportResponse.body).toContain("Price and market references");
    expect(reportResponse.body).toContain("Broad market during trade");
    expect(reportResponse.body).toContain("This market vs broad market");
    expect(reportResponse.body).toContain(
      "Historical market reference attached",
    );
    expect(reportResponse.body).toContain("Reported exit at or beyond target");
    expect(reportResponse.body).toContain(
      "Target distance is 1.5× stop distance",
    );
    expect(reportResponse.body).toContain('data-trade-window="declared"');
    expect(reportResponse.body).toContain("Added entry");
    expect(reportResponse.body).toContain("Revised stop");
    expect(reportResponse.body).toContain("Revised target");
    expect(reportResponse.body).toContain("About this review");
    expect(reportResponse.body).toContain("Save to private journal");
    expect(reportResponse.body).toContain('id="modify-trade"');
    expect(reportResponse.body).toContain("Spotted an error?");
    expect(reportResponse.body).toContain("Update private journal");
    expect(reportResponse.body).toContain("editReviewId");
    expect(reportResponse.body).toContain("recordedDirectionalPercentChange");
    expect(reportResponse.body).toContain("returnOnDeclaredMarginPercent");
    expect(reportResponse.body).toContain("totalDeclaredMarginUsd");
    expect(reportResponse.body).toContain(
      "No email, account, persistent server record",
    );
    expect(reportResponse.body).toContain("PUBLIC_SPOT_OHLC_SNAPSHOT");
    expect(reportResponse.body).not.toContain("proposedAction");
    expect(queries).toHaveLength(1);
    expect(queries[0]).toMatchObject({
      instrument: {
        venue: "HYPERLIQUID",
        marketType: "PERPETUAL",
        canonicalSymbol: "SOL-USD-PERP",
      },
      interval: "1m",
      closedBarsOnly: true,
    });
    expect(benchmarkRequests).toEqual([
      {
        entryAt: "2026-08-24T10:00:00.000Z",
        exitAt: "2026-08-24T10:20:00.000Z",
        reviewInterval: "1m",
      },
    ]);
    expect(enrichmentRequests).toEqual([
      {
        asset: "SOL",
        entryAt: "2026-08-24T10:00:00.000Z",
        exitAt: "2026-08-24T10:20:00.000Z",
      },
    ]);
  });

  it("fails closed before contacting a provider when completed-trade facts are invalid", async () => {
    let fetches = 0;
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        fetches += 1;
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BITSTAMP&asset=SOL&interval=5m&direction=LONG&setup=EMA_BOUNCE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104&stopLoss=101",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain(
      "long review stop loss must be below entry",
    );
    expect(fetches).toBe(0);
  });

  it("accepts a provider-specific token symbol without fetching while the form is filled", async () => {
    const queries: AtlasResearchHistoricalCandleQuery[] = [];
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        queries.push(query);
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=HYPERLIQUID&asset=hype&interval=5m&direction=LONG&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=40&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=42&declaredLeverage=1",
    });

    expect(response.statusCode).toBe(200);
    expect(queries).toHaveLength(1);
    expect(queries[0]).toMatchObject({
      instrument: {
        venue: "HYPERLIQUID",
        marketType: "PERPETUAL",
        canonicalSymbol: "HYPE-USD-PERP",
        venueSymbol: "HYPE",
      },
    });
  });

  it("chooses hourly closed bars for a multi-day completed trade", async () => {
    const queries: AtlasResearchHistoricalCandleQuery[] = [];
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        queries.push(query);
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BITSTAMP&asset=BTC&interval=1m&direction=LONG&setup=SWING_TRADE&entryAt=2026-08-20T10%3A00%3A00.000Z&entryPrice=100&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104",
    });

    expect(response.statusCode).toBe(200);
    expect(queries).toHaveLength(1);
    expect(queries[0]?.interval).toBe("1h");
    expect(response.body).toContain("1h closed bars");
  });

  it("fails closed for the temporarily unavailable Binance source without calling a candle provider", async () => {
    let fetches = 0;
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        fetches += 1;
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BINANCE_USDSM&asset=sol&interval=5m&direction=LONG&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&entryAmountMode=MARGIN&entryAmountUsd=10&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=102&declaredLeverage=10",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain(
      "Binance USDⓈ-M is temporarily unavailable",
    );
    expect(fetches).toBe(0);
  });

  it("fails closed for a short cash-spot review without calling a candle provider", async () => {
    let fetches = 0;
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        fetches += 1;
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BITSTAMP&asset=eth&interval=5m&direction=SHORT&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&entryAmountUsd=10&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=102",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain(
      "Cash spot reviews can only record long trades.",
    );
    expect(fetches).toBe(0);
  });

  it("fails closed before contacting a provider when a token symbol is malformed", async () => {
    let fetches = 0;
    const source: HistoricalCandleSource = {
      async fetchClosedCandles(query) {
        fetches += 1;
        return postTradeSnapshotFixture(query);
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: source,
        hyperliquid: source,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BITSTAMP&asset=%24SOL&interval=5m&direction=LONG&setup=EMA_BOUNCE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=100&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=104",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain("Do not include the $ sign.");
    expect(fetches).toBe(0);
  });

  it("explains an unavailable provider market without saving a review", async () => {
    const unavailableSource: HistoricalCandleSource = {
      async fetchClosedCandles() {
        throw new Error("provider market unavailable");
      },
    };
    const server = buildServer({
      postTradeReviewHistoricalCandleSources: {
        bitstamp: unavailableSource,
        hyperliquid: unavailableSource,
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/post-trade-review/report?provider=BITSTAMP&asset=JUP&interval=5m&direction=LONG&setup=CHART_STRUCTURE&entryAt=2026-08-24T10%3A00%3A00.000Z&entryPrice=1&exitAt=2026-08-24T10%3A20%3A00.000Z&exitPrice=1.2",
    });

    expect(response.statusCode).toBe(502);
    expect(response.body).toContain(
      "could not retrieve closed JUP candles from Bitstamp spot",
    );
    expect(response.body).toContain(
      "No review was produced and nothing was saved.",
    );
  });

  it("unlocks the evidence links in a CMC-configured demo", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/coinmarketcap-hackathon",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Live market context is connected.");
    expect(response.body).toContain('href="/demo/evidence-canvas"');
    expect(response.body).toContain("Explore the Evidence Canvas");
    expect(response.body).not.toContain(
      'href="/v1/market-context/coinmarketcap/evidence-receipt"',
    );
  });

  it("keeps the Evidence Workspace reviewable in a safe no-key demo", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Live source not configured");
    expect(response.body).toContain("Facts are deliberately absent");
    expect(response.body).toContain("Source &amp; freshness");
    expect(response.body).toContain(
      "Source details wait for a verified packet.",
    );
    expect(response.body).not.toContain("Audit trail");
    expect(response.body).toContain(
      "max-width:100%; white-space:normal; text-align:center;",
    );
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("keeps the Evidence Workspace clear when an enabled CMC source cannot be verified", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          throw new Error("source unavailable");
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(response.statusCode).toBe(502);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Live source temporarily unavailable");
    expect(response.body).toContain(
      "No market fact is displayed while source verification is incomplete.",
    );
    expect(response.body).not.toContain(
      "No external request has been made in this preview.",
    );
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("renders an injected CoinMarketCap evidence packet without creating a decision", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const packetResponse = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap",
    });
    const receiptResponse = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/evidence-receipt",
    });
    const pageResponse = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(packetResponse.statusCode).toBe(200);
    expect(packetResponse.json()).toMatchObject({
      kind: "atlas.coinmarketcap-market-context",
      source: { provider: "COINMARKETCAP" },
      evidence: {
        state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
        contentDigest: "a".repeat(64),
      },
      boundaries: {
        historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
        use: "FACTS_REQUIRE_HUMAN_REVIEW",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(packetResponse.json()).not.toHaveProperty("proposedAction");
    expect(receiptResponse.statusCode).toBe(200);
    expect(receiptResponse.json()).toMatchObject({
      kind: "atlas.coinmarketcap-api-evidence-receipt",
      source: {
        provider: "COINMARKETCAP",
        evidenceProfile: "LOCAL_PREVIEW",
      },
      evidence: {
        factReferenceCount: 1,
        state: "REVIEWABLE_FACT_PACKET",
      },
      credential: { value: "NOT_EXPOSED" },
      boundaries: {
        historicalResearch: "NO_RETROSPECTIVE_RECONSTRUCTION",
        execution: "UNAVAILABLE",
      },
    });
    expect(receiptResponse.json()).not.toHaveProperty("proposedAction");
    expect(pageResponse.statusCode).toBe(200);
    expect(pageResponse.headers["content-type"]).toContain("text/html");
    expect(pageResponse.body).toContain("Keldavo Evidence Workspace");
    expect(pageResponse.body).toContain("verifiable fact");
    expect(pageResponse.body).toContain(
      "Local preview · not a hackathon demonstration",
    );
    expect(pageResponse.body).toContain(
      "Read the market<br />before interpreting it.",
    );
    expect(pageResponse.body).toContain("Know where the context came from.");
    expect(pageResponse.body).toContain("Evidence lens");
    expect(pageResponse.body).toContain("Is the market moving together?");
    expect(pageResponse.body).toContain('id="source-freshness"');
    expect(pageResponse.body).toContain(
      'href="#source-freshness" data-workspace-tab="source-tab"',
    );
    expect(pageResponse.body).toContain("Inspect source &amp; freshness");
    expect(pageResponse.body).not.toContain("Open the evidence receipt");
    expect(pageResponse.body).not.toContain("Open raw evidence receipt");
    expect(pageResponse.body).not.toContain(
      'href="/v1/market-context/coinmarketcap/evidence-receipt"',
    );
    expect(pageResponse.body).toContain(
      "One verified packet, made inspectable",
    );
    expect(pageResponse.body).toContain("Source call set");
    expect(pageResponse.body).toContain("Credential boundary");
    expect(pageResponse.body).toContain("No browser credential");
    expect(pageResponse.body).toContain("58.8%");
    expect(pageResponse.body).not.toContain("+58.8%");
    expect(pageResponse.body).toContain("Share of total crypto market cap");
    expect(pageResponse.body).toContain("CMC100 change · 24h");
    expect(pageResponse.body).toContain("Review what you actually did");
    expect(pageResponse.body).toContain('href="/demo/post-trade-review"');
    expect(pageResponse.body).toContain("This describes two 24-hour facts");
    expect(pageResponse.body).toContain(
      "Context for the market. Review for your trade.",
    );
    expect(pageResponse.body).toContain("Technical details for reviewers");
    expect(pageResponse.body).not.toContain('action="/demo/evidence-card"');
  });

  it("labels an authenticated CMC packet as live evidence in the canvas", async () => {
    const preview = coinMarketCapContextFixture();
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return {
            ...preview,
            source: {
              ...preview.source,
              access: "SERVER_SIDE_PRO_API_KEY",
              evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
            },
          };
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Authenticated API · live evidence");
    expect(response.body).toContain("Authenticated CoinMarketCap API");
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("exposes a bounded CMC snapshot baseline without inferring a market action", async () => {
    let fetchCount = 0;
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          fetchCount += 1;
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/snapshot-comparison",
    });

    expect(response.statusCode).toBe(200);
    expect(fetchCount).toBe(1);
    expect(response.json()).toMatchObject({
      kind: "atlas.coinmarketcap-market-context-snapshot-comparison",
      state: "AWAITING_SECOND_VERIFIED_SNAPSHOT",
      session: {
        retainedSnapshotCount: 1,
        retrieval: "NO_ADDITIONAL_CMC_REQUEST",
      },
      boundaries: {
        historicalReconstruction: "NOT_PROVIDED",
        interpretation: "FACTS_REQUIRE_HUMAN_REVIEW",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(response.json()).not.toHaveProperty("proposedAction");
    expect(response.json()).not.toHaveProperty("recommendation");
  });

  it("builds a non-persistent CMC research context card only for a closed provider observation", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/research-card?caseId=sol-bitstamp-20260909-1530&provider=BITSTAMP&marketType=SPOT&canonicalInstrument=SOL%2FUSD&interval=5m&observedAt=2026-09-09T15%3A30%3A00.000Z&closedBarOnly=true",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      kind: "atlas.coinmarketcap-research-context-card",
      observation: {
        provider: "BITSTAMP",
        marketType: "SPOT",
        canonicalInstrument: "SOL/USD",
        interval: "5m",
        closedBarOnly: true,
      },
      review: {
        outcome: "NOT_RECORDED",
        recommendation: "UNAVAILABLE",
      },
      boundaries: {
        providerTreatment: "SINGLE_PROVIDER_ONLY",
        performance: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(response.json()).not.toHaveProperty("proposedAction");
  });

  it("renders a reviewable, non-persistent CMC context card from declared scope", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-card?caseId=sol-bitstamp-20260909-0830&provider=BITSTAMP&marketType=SPOT&canonicalInstrument=SOL%2FUSD&interval=5m&observedAt=2026-09-09T08%3A30%3A00.000Z&closedBarOnly=true",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Scope recorded.");
    expect(response.body).toContain("Conclusion withheld.");
    expect(response.body).toContain("sol-bitstamp-20260909-0830");
    expect(response.body).toContain("CoinMarketCap context");
    expect(response.body).toContain("Time zone selected");
    expect(response.body).toContain(
      "has not saved or changed a research record",
    );
    expect(response.body).toContain("View structured card");
    expect(response.body).toContain("Open raw JSON");
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("renders readable structured-card and audit views while preserving JSON endpoints", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
      coinMarketCapResearchContextEvidenceLedger: {
        async load() {
          return coinMarketCapEvidenceLedgerFixture();
        },
      },
    });
    servers.push(server);

    const dataCardResponse = await server.inject({
      method: "GET",
      url: "/demo/evidence-card/data?caseId=sol-bitstamp-20260909-0830&provider=BITSTAMP&marketType=SPOT&canonicalInstrument=SOL%2FUSD&interval=5m&observedAt=2026-09-09T08%3A30%3A00.000Z&closedBarOnly=true",
    });
    const auditResponse = await server.inject({
      method: "GET",
      url: "/demo/evidence-audit",
    });

    expect(dataCardResponse.statusCode).toBe(200);
    expect(dataCardResponse.headers["content-type"]).toContain("text/html");
    expect(dataCardResponse.body).toContain("Data you can");
    expect(dataCardResponse.body).toContain("Machine-readable JSON");
    expect(dataCardResponse.body).toContain("Open raw JSON");
    expect(dataCardResponse.body).not.toContain("X-CMC_PRO_API_KEY");

    expect(auditResponse.statusCode).toBe(200);
    expect(auditResponse.headers["content-type"]).toContain("text/html");
    expect(auditResponse.body).toContain("No cards retained");
    expect(auditResponse.body).toContain("Record integrity");
    expect(auditResponse.body).toContain("Back to Evidence Workspace");
    expect(auditResponse.body).not.toContain("Open raw audit JSON");
    expect(auditResponse.body).not.toContain("Machine-readable audit");
  });

  it("renders a guided market snapshot and a no-extra-request market pulse from the fact packet", async () => {
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Market pulse");
    expect(response.body).toContain("One packet, visualized");
    expect(response.body).toContain("with no additional API request");
    expect(response.body).toContain("Know where the context came from.");
    expect(response.body).toContain(
      "source, time, coverage and delivery state",
    );
    expect(response.body).toContain("Market-wide context");
    expect(response.body).not.toContain("Generated research identity");
    expect(response.body).not.toContain("Evidence Delta ledger");
    expect(response.body).toContain("Technical fingerprint");
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("renders a source-timed Evidence Delta only after two verified packets", async () => {
    const reference = coinMarketCapContextFixture();
    const latest: CoinMarketCapMarketContext = {
      ...reference,
      source: {
        ...reference.source,
        responseStatusTimestamp: "2026-09-09T16:01:00.000Z",
      },
      assets: reference.assets.map((asset) =>
        asset.symbol === "BTC"
          ? {
              ...asset,
              quote: {
                ...asset.quote,
                price: 78_300,
              },
            }
          : asset,
      ),
      evidence: {
        ...reference.evidence,
        contentDigest: "b".repeat(64),
      },
      cache: {
        ...reference.cache,
        sourceRetrievedAt: "2026-09-09T16:01:00.000Z",
        deliveredAt: "2026-09-09T16:01:00.000Z",
        expiresAt: "2026-09-09T16:31:00.000Z",
      },
    };
    const comparison = createCoinMarketCapMarketContextSnapshotComparison({
      latest,
      reference,
      retainedSnapshotCount: 2,
    });
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          return latest;
        },
        getSessionSnapshotComparison() {
          return comparison;
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-canvas",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Verified packet timeline");
    expect(response.body).toContain("Evidence Delta ledger");
    expect(response.body).toContain(
      "Colours communicate mathematical sign only",
    );
    expect(response.body).toContain("31 minutes");
    expect(response.body).not.toContain("X-CMC_PRO_API_KEY");
  });

  it("rejects an incomplete visual CMC context-card request before requesting facts", async () => {
    let fetchCount = 0;
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          fetchCount += 1;
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-card?caseId=bad",
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Scope required");
    expect(response.body).toContain("No external read made");
    expect(fetchCount).toBe(0);
  });

  it("rejects a future CMC context-card request before requesting facts", async () => {
    let fetchCount = 0;
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          fetchCount += 1;
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/demo/evidence-card?caseId=sol-bitstamp-20990101-0000&provider=BITSTAMP&marketType=SPOT&canonicalInstrument=SOL%2FUSD&interval=5m&observedAt=2099-01-01T00%3A00%3A00.000Z&timeZone=Europe%2FRome&closedBarOnly=true",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain("No external read made");
    expect(fetchCount).toBe(0);
  });

  it("rejects an incomplete CMC research context card request", async () => {
    let fetchCount = 0;
    const server = buildServer({
      coinMarketCapMarketContextSource: {
        async fetchLatestMarketContext() {
          fetchCount += 1;
          return coinMarketCapContextFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/market-context/coinmarketcap/research-card?caseId=bad",
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      status: "INVALID_RESEARCH_CONTEXT_CARD_REQUEST",
      boundaries: {
        providerTreatment: "SINGLE_PROVIDER_ONLY",
        performance: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(fetchCount).toBe(0);
  });

  it("audits CMC context retention without admitting a web write path", async () => {
    const server = buildServer({
      coinMarketCapResearchContextEvidenceLedger: {
        async load() {
          return coinMarketCapEvidenceLedgerFixture();
        },
      },
    });
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/coinmarketcap/context-evidence/audit",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      kind: "atlas.coinmarketcap-research-context-evidence-ledger-audit",
      state: "EMPTY",
      coverage: { storedCards: 0, sourceFactReferences: 0 },
      integrity: { status: "VERIFIED", verifiedEntries: 0 },
      research: { status: "EVIDENCE_LOG_ONLY" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(response.json()).not.toHaveProperty("writeUrl");

    const writeAttempt = await server.inject({
      method: "POST",
      url: "/v1/research/coinmarketcap/context-evidence/audit",
      payload: {},
    });
    expect(writeAttempt.statusCode).toBe(404);
  });

  it("returns an explainable simulation trace with no execution path", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/simulations/sol-usdc/decision-trace",
    });
    const trace = response.json();

    expect(response.statusCode).toBe(200);
    expect(trace).toMatchObject({
      mode: "SIMULATION",
      proposedAction: "CONSIDER_LONG",
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("returns an Atlas Core research assessment without a trade decision", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/tattoo-long/assessment",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      disposition: "AWAITING_REVIEW",
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
  });

  it("returns a deterministic Tattoo rule research classification without execution", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/tattoo-long/rule-assessment",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      rule: { ruleId: "atlas-core-tattoo", ruleVersion: "0.1" },
      disposition: "CONFIRMED_ADD_CANDIDATE",
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("returns Daily HLC3 AVWAP context without a standalone decision", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/avwap-context",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      configuration: { anchor: "DAY", source: "HLC3", interval: "15m" },
      disposition: "TRANSITIONED_ABOVE",
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("returns EMA/cloud context without a standalone decision", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/ema-cloud-context",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      configuration: {
        interval: "15m",
        fastEmaPeriod: 5,
        signalEmaPeriod: 13,
        cloudCenterEmaPeriod: 50,
        baselineEmaPeriod: 200,
        cloudVolatilityPeriod: 100,
        cloudWidthDivisor: 4,
      },
      observation: {
        closeVsCloud: "ABOVE_CLOUD",
        closeVsEma50: "ABOVE",
        closeVsEma200: "ABOVE",
      },
      disposition: "CLOSED_ABOVE_CLOUD",
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("returns Stoch RSI context without a standalone decision", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/stoch-rsi-context",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      configuration: {
        interval: "1m",
        source: "CLOSE",
        rsiPeriod: 14,
        stochasticPeriod: 14,
        kSmoothingPeriod: 3,
        dSmoothingPeriod: 3,
        lowerZoneThreshold: 20,
        upperZoneThreshold: 80,
      },
      observation: {
        kZone: "LOWER",
        dZone: "LOWER",
        currentRelation: "K_ABOVE_D",
        cross: "K_CROSSED_ABOVE_D",
      },
      disposition: "CLOSED_K_LOWER_ZONE",
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("assembles independent research contexts without creating an opinion", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/context-assembly",
    });
    const assembly = response.json();

    expect(response.statusCode).toBe(200);
    expect(assembly).toMatchObject({
      mode: "RESEARCH",
      disposition: "COMPLETE_FOR_RESEARCH_REVIEW",
      coverage: {
        availableRequiredFamilies: [
          "DAILY_AVWAP",
          "RANGE_REJECTION",
          "EMA_CLOUD",
          "STOCH_RSI",
        ],
        awaitingRequiredFamilies: [],
      },
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canCreateResearchVerdict: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assembly).not.toHaveProperty("proposedAction");
    expect(assembly).not.toHaveProperty("signal");
    expect(assembly).not.toHaveProperty("pnl");
  });

  it("returns a digest-bound, fact-only context annotation without a verdict", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/context-annotation",
    });
    const annotation = response.json();

    expect(response.statusCode).toBe(200);
    expect(annotation).toMatchObject({
      mode: "RESEARCH",
      recordingState: "FACTS_RECORDED",
      frozenAssembly: { disposition: "COMPLETE_FOR_RESEARCH_REVIEW" },
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canCreateResearchVerdict: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(annotation.facts).toHaveLength(4);
    expect(annotation).not.toHaveProperty("proposedAction");
    expect(annotation).not.toHaveProperty("signal");
    expect(annotation).not.toHaveProperty("pnl");
  });

  it("audits only local context-annotation provenance without an API write path", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/context-annotations/audit",
    });
    const audit = response.json();

    expect(response.statusCode).toBe(200);
    expect(audit).toMatchObject({
      mode: "RESEARCH",
      state: "EMPTY",
      coverage: {
        recordedAnnotations: 0,
        reviewedAssemblies: 0,
        recordedFacts: 0,
      },
      integrity: {
        status: "VERIFIED",
        verifiedLedgerEntries: 0,
        verifiedContentDigests: 0,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(audit).not.toHaveProperty("signal");
    expect(audit).not.toHaveProperty("pnl");

    const writeResponse = await server.inject({
      method: "POST",
      url: "/v1/research/atlas-core/context-annotations/audit",
    });
    expect(writeResponse.statusCode).toBe(404);
  });

  it("returns a two-reference range observation without a standalone decision", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/range-rejection",
    });
    const assessment = response.json();

    expect(response.statusCode).toBe(200);
    expect(assessment).toMatchObject({
      mode: "RESEARCH",
      configuration: {
        ruleVersion: "0.1",
        structuralInterval: "15m",
        minimumIndependentReferenceCount: 2,
      },
      observation: { side: "SUPPORT", touchedZone: true },
      disposition: "SUPPORT_REJECTION_OBSERVED",
      operationalBoundary: {
        canCreateDecisionEvidence: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("reports only research-dataset integrity and coverage", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/dataset-quality",
    });
    const report = response.json();

    expect(response.statusCode).toBe(200);
    expect(report).toMatchObject({
      source: "TECHNICAL_FIXTURE",
      mode: "RESEARCH",
      coverage: { totalEntries: 7, longDirections: 4, shortDirections: 3 },
      integrity: { status: "VERIFIED", verifiedTechnicalExpectations: 7 },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(report).not.toHaveProperty("pnl");
    expect(report).not.toHaveProperty("proposedAction");
  });

  it("publishes founder-evidence requirements without admitting market data", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/founder-intake",
    });
    const intake = response.json();

    expect(response.statusCode).toBe(200);
    expect(intake).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      state: "OPEN_FOR_CAPTURE",
      datasetId: "atlas-core-tattoo-founder-v0-1",
      admissionRequirements: {
        structureTimeframe: "15m",
        requireChartArtifactForStructure: true,
        forbidTechnicalFixtures: true,
      },
    });
    expect(intake).not.toHaveProperty("entries");
    expect(intake).not.toHaveProperty("pnl");
  });

  it("publishes a read-only founder capture profile without accepting evidence", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/founder-capture-profile",
    });
    const profile = response.json();

    expect(response.statusCode).toBe(200);
    expect(profile).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      intake: { datasetId: "atlas-core-tattoo-founder-v0-1" },
      packet: {
        state: "COMPLETE_FOR_ADMISSION",
        artifactIntegrity: {
          requiredForChartScreenshots: true,
          algorithm: "SHA-256",
        },
        requiredArtifacts: {
          structure: "15m",
          executionWhenObserved: ["1m", "5m"],
        },
        pendingReviewRequired: true,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(profile).not.toHaveProperty("entries");
    expect(profile).not.toHaveProperty("pnl");

    const writeResponse = await server.inject({
      method: "POST",
      url: "/v1/research/atlas-core/founder-capture-profile",
    });
    expect(writeResponse.statusCode).toBe(404);
  });

  it("publishes a requirements-only founder capture draft template", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/founder-capture-draft",
    });
    const draft = response.json();

    expect(response.statusCode).toBe(200);
    expect(draft).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      targetPacket: {
        schemaVersion: "v2",
        captureState: "COMPLETE_FOR_ADMISSION",
      },
      captureRequirements: {
        structureInterval: "15m",
        screenshotDigestAlgorithm: "SHA-256",
      },
      safeguards: {
        templateContainsEvidence: false,
        preflightRequiredBeforeAssembly: true,
        researchStatus: "NOT_VALIDATED",
        riskStatus: "NOT_EVALUATED",
        executionStatus: "UNAVAILABLE",
      },
    });
    expect(draft.sections).toHaveLength(4);
    expect(draft).not.toHaveProperty("entries");
    expect(draft).not.toHaveProperty("pnl");

    const writeResponse = await server.inject({
      method: "POST",
      url: "/v1/research/atlas-core/founder-capture-draft",
    });
    expect(writeResponse.statusCode).toBe(404);
  });

  it("publishes a separate, screenshot-free v0.3 founder-capture pilot without accepting evidence", async () => {
    const server = buildServer();
    servers.push(server);

    const intakeResponse = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/source-backed-founder-intake",
    });
    const profileResponse = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/source-backed-founder-capture-profile",
    });
    const draftResponse = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/source-backed-founder-capture-draft",
    });

    expect(intakeResponse.statusCode).toBe(200);
    expect(intakeResponse.json()).toMatchObject({
      pilot: {
        protocolVersion: "0.3",
        provider: "BITSTAMP",
        instrument: { canonicalSymbol: "SOL-USD-SPOT" },
      },
      admissionRequirements: {
        forbidChartScreenshots: true,
        correctionPolicy: "APPEND_ONLY_SUPERSESSION",
        retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG",
      },
    });
    expect(profileResponse.statusCode).toBe(200);
    expect(profileResponse.json()).toMatchObject({
      packet: { provenance: "PUBLIC_CLOSED_BAR_SOURCE" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(draftResponse.statusCode).toBe(200);
    expect(draftResponse.json()).toMatchObject({
      safeguards: {
        screenshotsRequired: false,
        automaticPersistence: false,
      },
    });

    const writeResponse = await server.inject({
      method: "POST",
      url: "/v1/research/atlas-core/source-backed-founder-capture-profile",
    });
    expect(writeResponse.statusCode).toBe(404);
  });

  it("reports an empty local research archive without reading market data", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/evidence-archive/status",
    });
    const status = response.json();

    expect(response.statusCode).toBe(200);
    expect(status).toMatchObject({
      mode: "RESEARCH",
      state: "EMPTY",
      admittedDatasetCount: 0,
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(status).not.toHaveProperty("entries");
    expect(status).not.toHaveProperty("pnl");
  });

  it("audits the empty research archive without creating a strategy verdict", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/evidence-archive/audit",
    });
    const audit = response.json();

    expect(response.statusCode).toBe(200);
    expect(audit).toMatchObject({
      mode: "RESEARCH",
      state: "EMPTY",
      coverage: { admittedDatasets: 0, evidenceRecords: 0 },
      integrity: {
        status: "VERIFIED",
        verifiedArchiveEntries: 0,
        verifiedContentDigests: 0,
      },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(audit).not.toHaveProperty("pnl");
    expect(audit).not.toHaveProperty("proposedAction");
  });

  it("reports research protocol coverage without validating a strategy", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/protocol-readiness",
    });
    const readiness = response.json();

    expect(response.statusCode).toBe(200);
    expect(readiness).toMatchObject({
      mode: "RESEARCH",
      state: "CAPTURE_IN_PROGRESS",
      gates: {
        evidenceRecords: { minimum: 24, observed: 0, status: "PENDING" },
        longDirections: { minimum: 8, observed: 0, status: "PENDING" },
        shortDirections: { minimum: 8, observed: 0, status: "PENDING" },
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(readiness).not.toHaveProperty("pnl");
    expect(readiness).not.toHaveProperty("proposedAction");
  });

  it("audits an empty evidence-review ledger without a strategy verdict", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/evidence-reviews/audit",
    });
    const audit = response.json();

    expect(response.statusCode).toBe(200);
    expect(audit).toMatchObject({
      mode: "RESEARCH",
      state: "EMPTY",
      coverage: { reviewedEvidence: 0 },
      integrity: {
        status: "VERIFIED",
        verifiedLedgerEntries: 0,
        verifiedContentDigests: 0,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(audit).not.toHaveProperty("pnl");
    expect(audit).not.toHaveProperty("proposedAction");
  });

  it("fails closed before a frozen review sample can be created", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/review-session-eligibility",
    });
    const eligibility = response.json();

    expect(response.statusCode).toBe(200);
    expect(eligibility).toMatchObject({
      mode: "RESEARCH",
      state: "CAPTURE_IN_PROGRESS",
      coverage: {
        archivedEvidence: 0,
        reviewedEvidence: 0,
        unreviewedEvidence: 0,
      },
      gates: {
        protocolReadiness: { status: "PENDING" },
        archiveIntegrity: { status: "PENDING" },
        reviewLedgerIntegrity: { status: "PENDING" },
        fullReviewCoverage: { status: "PENDING" },
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(eligibility).not.toHaveProperty("pnl");
    expect(eligibility).not.toHaveProperty("proposedAction");
  });

  it("exposes a read-only catalogue of unvalidated research hypotheses", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/hypothesis-catalogue",
    });
    const catalogue = response.json();

    expect(response.statusCode).toBe(200);
    expect(catalogue).toMatchObject({
      mode: "RESEARCH",
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(catalogue.hypotheses).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hypothesisId: "atlas-core-tattoo-long",
          category: "SETUP_CANDIDATE",
          stage: "EVIDENCE_CAPTURE",
        }),
        expect.objectContaining({
          hypothesisId: "atlas-core-wyckoff-annotation",
          category: "DISCRETIONARY_ANNOTATION",
          stage: "DOCUMENTED",
        }),
      ]),
    );
    expect(catalogue).not.toHaveProperty("pnl");
    expect(catalogue).not.toHaveProperty("proposedAction");
  });

  it("replays technical research fixtures without reporting performance", async () => {
    const server = buildServer();
    servers.push(server);

    const response = await server.inject({
      method: "GET",
      url: "/v1/research/atlas-core/replay-report",
    });
    const report = response.json();

    expect(response.statusCode).toBe(200);
    expect(report).toMatchObject({
      mode: "RESEARCH",
      summary: {
        totalRecords: 3,
        researchLongCandidates: 1,
        noTrade: 1,
        invalidated: 1,
      },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(report).not.toHaveProperty("pnl");
  });
});

function coinMarketCapEvidenceLedgerFixture(): CoinMarketCapResearchContextEvidenceLedger {
  return {
    kind: "atlas.coinmarketcap-research-context-evidence-ledger",
    schemaVersion: "v1",
    mode: "RESEARCH",
    ledgerId: "atlas-local-coinmarketcap-research-context-evidence-ledger-v1",
    createdAt: "2026-09-09T00:00:00.000Z",
    updatedAt: "2026-09-09T00:00:00.000Z",
    entries: [],
    boundaries: {
      writeMode: "EXPLICIT_LOCAL_APPEND_ONLY",
      sourceSnapshotRetention: "PRESERVE_CARD_AND_SOURCE_FACTS",
      performance: "NOT_EVALUATED",
      execution: "UNAVAILABLE",
    },
  };
}

function coinMarketCapContextFixture(): CoinMarketCapMarketContext {
  return {
    kind: "atlas.coinmarketcap-market-context",
    schemaVersion: "v1",
    mode: "MARKET_CONTEXT",
    contextId: "coinmarketcap-market-canvas-btc-eth-sol-usd",
    source: {
      provider: "COINMARKETCAP",
      access: "KEYLESS_PUBLIC_API",
      evidenceProfile: "LOCAL_PREVIEW",
      endpoints: ["/v3/cryptocurrency/quotes/latest"],
      responseStatusTimestamp: "2026-09-09T15:30:00.000Z",
    },
    assets: [
      assetFixture(1, "BTC", "Bitcoin", 1, 78_100),
      assetFixture(1027, "ETH", "Ethereum", 2, 2_470),
      assetFixture(5426, "SOL", "Solana", 7, 102),
    ],
    globalMarket: {
      totalMarketCap: 2_680_000_000_000,
      totalVolume24h: 80_000_000_000,
      altcoinMarketCap: 1_100_000_000_000,
      btcDominancePercent: 58.8,
      activeCryptocurrencies: 8_100,
      activeExchanges: 976,
      lastUpdated: "2026-09-09T15:29:00.000Z",
    },
    marketMood: {
      fearAndGreedValue: 72,
      classification: "Greed",
      updatedAt: "2026-09-09T15:28:00.000Z",
    },
    benchmark: {
      index: "CMC100",
      value: 155.68,
      percentChange24h: -0.4,
      lastUpdated: "2026-09-09T15:25:00.000Z",
      nextUpdate: "2026-09-09T15:30:00.000Z",
      constituentCount: 100,
    },
    altcoinSeason: {
      indexValue: 45,
      altcoinMarketCap: 1_100_000_000_000,
      snapshotTime: "2026-09-09T15:15:00.000Z",
      yearlyHigh: 78,
      yearlyLow: 14,
    },
    breadth: {
      sourceUniverse: "CMC_TOP_100_BY_MARKET_CAP",
      requestedAssetCount: 100,
      returnedAssetCount: 100,
      excludedStablecoinCount: 5,
      eligibleNonStablecoinCount: 95,
      advancing24hCount: 51,
      declining24hCount: 43,
      unchanged24hCount: 1,
      equalWeightedAverageChange24h: 0.25,
      lastUpdated: "2026-09-09T15:29:00.000Z",
    },
    evidence: {
      state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
      retention: "TRANSIENT_UNLESS_EXPLICITLY_RETAINED_ELSEWHERE",
      contentDigest: "a".repeat(64),
      facts: [
        {
          factId: "coinmarketcap-asset-quote-btc-usd",
          kind: "ASSET_QUOTE",
          endpoint: "/v3/cryptocurrency/quotes/latest",
          observedAt: "2026-09-09T15:29:00.000Z",
        },
      ],
    },
    cache: {
      state: "FRESH_FETCH",
      sourceRetrievedAt: "2026-09-09T15:30:00.000Z",
      deliveredAt: "2026-09-09T15:30:00.000Z",
      expiresAt: "2026-09-09T16:00:00.000Z",
      ttlSeconds: 1_800,
    },
    boundaries: {
      historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
      use: "FACTS_REQUIRE_HUMAN_REVIEW",
      risk: "NOT_EVALUATED",
      execution: "UNAVAILABLE",
    },
  };
}

function assetFixture(
  cmcId: number,
  symbol: "BTC" | "ETH" | "SOL",
  name: string,
  rank: number,
  price: number,
): CoinMarketCapMarketContext["assets"][number] {
  return {
    cmcId,
    symbol,
    name,
    rank,
    quote: {
      currency: "USD",
      price,
      marketCap: 10_000_000,
      volume24h: 1_000_000,
      percentChange1h: 0.1,
      percentChange24h: 0.25,
      percentChange7d: 3,
      lastUpdated: "2026-09-09T15:29:00.000Z",
    },
  };
}

function postTradeSnapshotFixture(query: AtlasResearchHistoricalCandleQuery) {
  return sealHistoricalCandleSnapshot({
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: `${query.queryId}-fixture-snapshot`,
    correlationId: query.correlationId,
    source: "test-provider",
    mode: "RESEARCH",
    query,
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt: new Date(Date.parse(query.requestedAt) + 1).toISOString(),
    candles: [
      postTradeCandle(
        query,
        "2026-08-24T09:55:00.000Z",
        "99.5",
        "100.3",
        "99.1",
        "100.0",
      ),
      postTradeCandle(
        query,
        "2026-08-24T10:00:00.000Z",
        "100.0",
        "101.8",
        "99.7",
        "101.5",
      ),
      postTradeCandle(
        query,
        "2026-08-24T10:05:00.000Z",
        "101.5",
        "103.2",
        "101.0",
        "102.8",
      ),
      postTradeCandle(
        query,
        "2026-08-24T10:10:00.000Z",
        "102.8",
        "105.0",
        "102.4",
        "104.5",
      ),
      postTradeCandle(
        query,
        "2026-08-24T10:15:00.000Z",
        "104.5",
        "104.7",
        "103.8",
        "104.0",
      ),
    ],
    coverage: {
      status: "UNKNOWN",
      reason: "Fixture is a bounded provider response.",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Fixture supplies evidence only.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Fixture does not evaluate risk.",
    },
    execution: { status: "UNAVAILABLE", reason: "Fixture cannot execute." },
  });
}

function postTradeBenchmarkFixture(): CoinMarketCapPostTradeBenchmark {
  return {
    kind: "atlas.coinmarketcap-post-trade-benchmark",
    schemaVersion: "v1",
    mode: "POST_TRADE_BENCHMARK",
    benchmark: "CMC100",
    source: {
      provider: "COINMARKETCAP",
      access: "SERVER_SIDE_PRO_API_KEY",
      evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
      endpoint: "/v3/index/cmc100-historical",
      responseStatusTimestamp: "2026-08-24T10:25:00.000Z",
    },
    interval: "5m",
    entry: {
      observedAt: "2026-08-24T10:00:00.000Z",
      value: 100,
      anchor: "LATEST_AT_OR_BEFORE_DECLARED_ENTRY",
    },
    exit: {
      observedAt: "2026-08-24T10:20:00.000Z",
      value: 101,
      anchor: "EARLIEST_AT_OR_AFTER_DECLARED_EXIT",
    },
    percentChange: 1,
    evidence: {
      contentDigest: "a".repeat(64),
      state: "HISTORICAL_BENCHMARK_FACTS_AVAILABLE",
    },
    cache: {
      state: "FRESH_FETCH",
      sourceRetrievedAt: "2026-08-24T10:25:00.000Z",
      expiresAt: "2026-08-24T22:25:00.000Z",
    },
    boundaries: {
      scope: "DECLARED_TRADE_INTERVAL_ONLY",
      benchmarkUse: "DESCRIPTIVE_COMPARISON_ONLY",
      risk: "NOT_EVALUATED",
      execution: "UNAVAILABLE",
    },
  };
}

function postTradeEnrichmentFixture(): CoinMarketCapPostTradeEnrichment {
  return {
    kind: "atlas.coinmarketcap-post-trade-enrichment",
    schemaVersion: "v1",
    asset: "SOL",
    entryAt: "2026-08-24T10:00:00.000Z",
    exitAt: "2026-08-24T10:20:00.000Z",
    generatedAt: "2026-08-24T10:25:00.000Z",
    candidates: [
      {
        candidateId: "sol-asset-window",
        kind: "ASSET_WINDOW",
        title: "SOL around entry and exit",
        description: "Historical asset observations.",
        scope: "AVAILABLE_DURING_TRADE",
        facts: [
          {
            key: "trade_window_change",
            label: "CMC asset change during trade",
            value: 4,
            unit: "PERCENT",
            observedAt: "2026-08-24T10:20:00.000Z",
          },
        ],
        source: {
          provider: "COINMARKETCAP",
          access: "SERVER_SIDE_PRO_API_KEY",
          evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
          endpoint: "/v3/cryptocurrency/quotes/historical",
          responseStatusTimestamp: "2026-08-24T10:25:00.000Z",
        },
        evidenceDigest: "b".repeat(64),
      },
    ],
    unavailableKinds: [
      "MARKET_REGIME",
      "DAILY_SENTIMENT",
      "POST_EXIT_HINDSIGHT",
    ],
    cache: {
      state: "FRESH_FETCH",
      expiresAt: "2026-08-24T22:25:00.000Z",
    },
    boundaries: {
      selection: "HUMAN_REQUIRED",
      advice: "NOT_PROVIDED",
      currentDataSubstitution: "FORBIDDEN",
    },
  };
}

function postTradeCandle(
  query: AtlasResearchHistoricalCandleQuery,
  openedAt: string,
  open: string,
  high: string,
  low: string,
  close: string,
) {
  return {
    openedAt,
    closedAt: new Date(
      Date.parse(openedAt) +
        { "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000 }[
          query.interval
        ],
    ).toISOString(),
    candle: { open, high, low, close, volume: "100", interval: query.interval },
  };
}
