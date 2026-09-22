import { describe, expect, it } from "vitest";

import {
  createCoinMarketCapResearchContextCard,
  reviewCoinMarketCapResearchContextPair,
  type CoinMarketCapMarketContext,
} from "../src/index.js";

describe("CoinMarketCap research context cards", () => {
  it("records fact provenance beside one closed provider observation without an outcome", () => {
    const card = createCoinMarketCapResearchContextCard({
      caseId: "sol-btsp-20260909-1530",
      provider: "BITSTAMP",
      marketType: "SPOT",
      canonicalInstrument: "SOL/USD",
      interval: "5m",
      observedAt: "2026-09-09T15:30:00.000Z",
      timeZone: "Europe/Rome",
      closedBarOnly: true,
      marketContext: marketContextFixture(),
    });

    expect(card).toMatchObject({
      kind: "atlas.coinmarketcap-research-context-card",
      observation: {
        provider: "BITSTAMP",
        marketType: "SPOT",
        canonicalInstrument: "SOL/USD",
        interval: "5m",
        timeZone: "Europe/Rome",
        closedBarOnly: true,
      },
      marketContext: {
        provider: "COINMARKETCAP",
        evidenceDigest: "a".repeat(64),
        facts: [{ kind: "ASSET_QUOTE" }],
      },
      temporalIntegrity: {
        status: "RECORDED_WITHOUT_RETROSPECTIVE_ALIGNMENT_CLAIM",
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
    expect(card.integrity.contentDigest).toHaveLength(64);
    expect(JSON.stringify(card)).not.toContain("proposedAction");
  });

  it("rejects a provider observation before its bar has closed", () => {
    expect(() =>
      createCoinMarketCapResearchContextCard({
        caseId: "sol-btsp-20260909-1530",
        provider: "BITSTAMP",
        marketType: "SPOT",
        canonicalInstrument: "SOL/USD",
        interval: "5m",
        observedAt: "2026-09-09T15:30:00.000Z",
        closedBarOnly: false,
        marketContext: marketContextFixture(),
      }),
    ).toThrow("already-closed provider bar");
  });

  it("rejects a future observation before it can attach market facts", () => {
    expect(() =>
      createCoinMarketCapResearchContextCard({
        caseId: "sol-btsp-20990101-0000",
        provider: "BITSTAMP",
        marketType: "SPOT",
        canonicalInstrument: "SOL/USD",
        interval: "5m",
        observedAt: "2099-01-01T00:00:00.000Z",
        timeZone: "UTC",
        closedBarOnly: true,
        marketContext: marketContextFixture(),
      }),
    ).toThrow("must not be in the future");
  });

  it("blocks aggregation when provider scope differs", () => {
    const left = createCoinMarketCapResearchContextCard({
      caseId: "sol-btsp-20260909-1530",
      provider: "BITSTAMP",
      marketType: "SPOT",
      canonicalInstrument: "SOL/USD",
      interval: "5m",
      observedAt: "2026-09-09T15:30:00.000Z",
      closedBarOnly: true,
      marketContext: marketContextFixture(),
    });
    const right = createCoinMarketCapResearchContextCard({
      caseId: "sol-hl-20260909-1530",
      provider: "HYPERLIQUID",
      marketType: "PERPETUAL",
      canonicalInstrument: "SOL/USD",
      interval: "5m",
      observedAt: "2026-09-09T15:30:00.000Z",
      closedBarOnly: true,
      marketContext: marketContextFixture(),
    });

    const review = reviewCoinMarketCapResearchContextPair({
      reviewId: "sol-provider-scope-review",
      left,
      right,
    });

    expect(review).toMatchObject({
      scopeCheck: { provider: "MISMATCH", marketType: "MISMATCH" },
      result: {
        status: "SCOPE_MISMATCH_NOT_COMPARABLE",
        performance: "NOT_EVALUATED",
        recommendation: "UNAVAILABLE",
      },
    });
  });

  it("makes a matching scope available only for a later human protocol review", () => {
    const left = createCoinMarketCapResearchContextCard({
      caseId: "sol-btsp-20260909-1530",
      provider: "BITSTAMP",
      marketType: "SPOT",
      canonicalInstrument: "SOL/USD",
      interval: "5m",
      observedAt: "2026-09-09T15:30:00.000Z",
      closedBarOnly: true,
      marketContext: marketContextFixture(),
    });
    const right = createCoinMarketCapResearchContextCard({
      caseId: "sol-btsp-20260909-1600",
      provider: "BITSTAMP",
      marketType: "SPOT",
      canonicalInstrument: "SOL/USD",
      interval: "5m",
      observedAt: "2026-09-09T16:00:00.000Z",
      closedBarOnly: true,
      marketContext: marketContextFixture(),
    });

    const review = reviewCoinMarketCapResearchContextPair({
      reviewId: "sol-same-scope-review",
      left,
      right,
    });

    expect(review.result).toEqual({
      status: "SCOPE_MATCHES_REQUIRES_HUMAN_PROTOCOL_REVIEW",
      reason:
        "Provider scope matches. A human research protocol must still assess temporal alignment, evidence quality, and any outcome definition.",
      performance: "NOT_EVALUATED",
      recommendation: "UNAVAILABLE",
    });
  });
});

function marketContextFixture(): CoinMarketCapMarketContext {
  return {
    kind: "atlas.coinmarketcap-market-context",
    schemaVersion: "v1",
    mode: "MARKET_CONTEXT",
    contextId: "coinmarketcap-market-canvas-btc-eth-sol-usd",
    source: {
      provider: "COINMARKETCAP",
      access: "KEYLESS_PUBLIC_API",
      endpoints: ["/v3/cryptocurrency/quotes/latest"],
      responseStatusTimestamp: "2026-09-09T15:30:00.000Z",
    },
    assets: [],
    globalMarket: {
      totalMarketCap: 0,
      totalVolume24h: 0,
      altcoinMarketCap: 0,
      btcDominancePercent: 0,
      activeCryptocurrencies: 0,
      activeExchanges: 0,
      lastUpdated: "2026-09-09T15:30:00.000Z",
    },
    marketMood: {
      fearAndGreedValue: 0,
      classification: "fixture",
      updatedAt: "2026-09-09T15:30:00.000Z",
    },
    benchmark: {
      index: "CMC100",
      value: 0,
      percentChange24h: 0,
      lastUpdated: "2026-09-09T15:30:00.000Z",
      nextUpdate: "2026-09-09T15:35:00.000Z",
      constituentCount: 0,
    },
    altcoinSeason: {
      indexValue: 0,
      altcoinMarketCap: 0,
      snapshotTime: "2026-09-09T15:30:00.000Z",
      yearlyHigh: 0,
      yearlyLow: 0,
    },
    breadth: {
      sourceUniverse: "CMC_TOP_100_BY_MARKET_CAP",
      requestedAssetCount: 100,
      returnedAssetCount: 100,
      excludedStablecoinCount: 0,
      eligibleNonStablecoinCount: 100,
      advancing24hCount: 50,
      declining24hCount: 50,
      unchanged24hCount: 0,
      equalWeightedAverageChange24h: 0,
      lastUpdated: "2026-09-09T15:30:00.000Z",
    },
    evidence: {
      state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
      retention: "TRANSIENT_UNLESS_EXPLICITLY_RETAINED_ELSEWHERE",
      contentDigest: "a".repeat(64),
      facts: [
        {
          factId: "coinmarketcap-asset-quote-sol-usd",
          kind: "ASSET_QUOTE",
          endpoint: "/v3/cryptocurrency/quotes/latest",
          observedAt: "2026-09-09T15:30:00.000Z",
        },
      ],
    },
    cache: {
      state: "FRESH_FETCH",
      sourceRetrievedAt: "2026-09-09T15:30:00.000Z",
      deliveredAt: "2026-09-09T15:30:00.000Z",
      expiresAt: "2026-09-09T16:00:00.000Z",
      ttlSeconds: 1800,
    },
    boundaries: {
      historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
      use: "FACTS_REQUIRE_HUMAN_REVIEW",
      risk: "NOT_EVALUATED",
      execution: "UNAVAILABLE",
    },
  };
}
