import { describe, expect, it } from "vitest";

import type { AtlasResearchHistoricalCandleSnapshot } from "@atlas/contracts";
import { sealHistoricalCandleSnapshot } from "@atlas/market-data-research";
import {
  assessKeldavoPostTradeReview,
  createKeldavoPostTradeReview,
  renderKeldavoPostTradeReviewHtml,
  type KeldavoPostTradeReview,
} from "../src/index.js";

function review(
  overrides: Partial<KeldavoPostTradeReview> = {},
): KeldavoPostTradeReview {
  return {
    kind: "keldavo.post-trade-review",
    schemaVersion: "v1",
    reviewId: "sol-bitstamp-post-trade-001",
    mode: "POST_TRADE_REVIEW",
    instrument: {
      canonicalSymbol: "SOL/USD",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "BITSTAMP",
      venueSymbol: "solusd",
      marketType: "SPOT",
    },
    interval: "5m",
    direction: "LONG",
    setup: "EMA_BOUNCE",
    entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 100 },
    exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 104 },
    plan: { stopLoss: 98, takeProfit: 103 },
    boundaries: {
      accountCapital: "NOT_COLLECTED",
      positionSize: "NOT_COLLECTED",
      financialAdvice: "NOT_PROVIDED",
      execution: "UNAVAILABLE",
    },
    ...overrides,
  };
}

function snapshot(
  instrument = review().instrument,
): AtlasResearchHistoricalCandleSnapshot {
  return sealHistoricalCandleSnapshot({
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: "sol-bitstamp-window-001",
    correlationId: "sol-bitstamp-window-001",
    source: "test",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: "sol-bitstamp-window-001",
      correlationId: "sol-bitstamp-window-001",
      source: "test",
      mode: "RESEARCH",
      requestedAt: "2026-09-09T10:30:00.000Z",
      instrument,
      interval: "5m",
      startAt: "2026-09-09T09:45:00.000Z",
      endAt: "2026-09-09T10:25:00.000Z",
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "test",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt: "2026-09-09T10:30:00.000Z",
    candles: [
      candle("2026-09-09T09:45:00.000Z", "99", "100", "98", "99.5"),
      candle("2026-09-09T09:50:00.000Z", "99.5", "101", "99", "100"),
      candle("2026-09-09T09:55:00.000Z", "100", "101", "99.5", "100.5"),
      candle("2026-09-09T10:00:00.000Z", "100.5", "102", "99.7", "101"),
      candle("2026-09-09T10:05:00.000Z", "101", "103.2", "100.8", "103"),
      candle("2026-09-09T10:10:00.000Z", "103", "105", "102.5", "104"),
      candle("2026-09-09T10:15:00.000Z", "104", "104.5", "103", "104"),
      candle("2026-09-09T10:20:00.000Z", "104", "104.2", "103.5", "103.8"),
    ],
    coverage: {
      status: "UNKNOWN",
      reason:
        "A bounded public provider response cannot prove complete coverage.",
    },
    research: { status: "NOT_VALIDATED", reason: "Evidence only." },
    risk: { status: "NOT_EVALUATED", reason: "No risk approval." },
    execution: { status: "UNAVAILABLE", reason: "No execution." },
  });
}

function candle(
  openedAt: string,
  open: string,
  high: string,
  low: string,
  close: string,
) {
  return {
    openedAt,
    closedAt: new Date(Date.parse(openedAt) + 5 * 60_000).toISOString(),
    candle: { open, high, low, close, volume: "100", interval: "5m" as const },
  };
}

function analyticsSnapshot(): AtlasResearchHistoricalCandleSnapshot {
  const startedAt = Date.parse("2026-09-09T07:55:00.000Z");
  const preEntryCandles = Array.from({ length: 25 }, (_value, index) => {
    const openedAt = new Date(startedAt + index * 5 * 60_000).toISOString();
    const open = 90 + index * 0.4;
    const close = open + 0.2;
    return candle(
      openedAt,
      String(open),
      String(close + 1),
      String(open - 1),
      String(close),
    );
  });
  return sealHistoricalCandleSnapshot({
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: "sol-bitstamp-analytics-window-001",
    correlationId: "sol-bitstamp-analytics-window-001",
    source: "test",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: "sol-bitstamp-analytics-window-001",
      correlationId: "sol-bitstamp-analytics-window-001",
      source: "test",
      mode: "RESEARCH",
      requestedAt: "2026-09-09T10:30:00.000Z",
      instrument: review().instrument,
      interval: "5m",
      startAt: "2026-09-09T07:55:00.000Z",
      endAt: "2026-09-09T10:25:00.000Z",
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "test",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt: "2026-09-09T10:30:00.000Z",
    candles: [
      ...preEntryCandles,
      candle("2026-09-09T10:00:00.000Z", "100", "102", "99", "101"),
      candle("2026-09-09T10:05:00.000Z", "101", "105", "100", "104"),
      candle("2026-09-09T10:10:00.000Z", "104", "107", "103", "106"),
      candle("2026-09-09T10:15:00.000Z", "106", "106.5", "103", "104"),
    ],
    coverage: {
      status: "UNKNOWN",
      reason: "A bounded provider response cannot prove complete coverage.",
    },
    research: { status: "NOT_VALIDATED", reason: "Evidence only." },
    risk: { status: "NOT_EVALUATED", reason: "No risk approval." },
    execution: { status: "UNAVAILABLE", reason: "No execution." },
  });
}

describe("Keldavo post-trade review", () => {
  it("reviews only declared trade facts against a matching provider snapshot", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review(),
      snapshot: snapshot(),
    });

    expect(assessment.facts).toMatchObject({
      realizedDirectionalPriceChange: 4,
      realizedDirectionalPercentChange: 4,
      maximumFavourablePriceMove: 5,
      maximumAdversePriceMove: expect.closeTo(0.3, 6),
      stopLoss: "NOT_REACHED_IN_FULL_BARS",
      takeProfit: "TOUCHED_IN_FULL_BARS",
    });
    expect(assessment.source.fullBarsBetweenEntryAndExit).toBe(4);
    expect(assessment.observations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "DECLARED_OUTCOME",
          status: "DECLARED",
          directionalPriceChange: 4,
          directionalPercentChange: 4,
        }),
        expect.objectContaining({
          kind: "STOP_CONTEXT",
          status: "OBSERVED",
          levelTouch: "NOT_REACHED_IN_FULL_BARS",
          declaredDistance: 2,
          maximumAdversePriceMove: expect.closeTo(0.3, 6),
        }),
        expect.objectContaining({
          kind: "TARGET_CONTEXT",
          status: "OBSERVED",
          levelTouch: "TOUCHED_IN_FULL_BARS",
          reportedExitRelativeToTarget: "AT_OR_BEYOND",
        }),
        expect.objectContaining({
          kind: "PLAN_GEOMETRY",
          status: "DECLARED",
          stopDistance: 2,
          targetDistance: 3,
          targetToStopDistance: 1.5,
        }),
        expect.objectContaining({
          kind: "SETUP_SCOPE",
          status: "LIMITED",
          setup: "EMA_BOUNCE",
        }),
      ]),
    );
    expect(assessment.reviewChecks).toContainEqual(
      expect.objectContaining({ label: "Setup", status: "LIMITED" }),
    );
    expect(assessment.boundaries).toMatchObject({
      accountCapital: "NOT_COLLECTED",
      positionSize: "NOT_COLLECTED",
      financialAdvice: "NOT_PROVIDED",
      execution: "UNAVAILABLE",
    });
  });

  it("accepts a generic chart-structure declaration without naming a private method", () => {
    const declaredReview = createKeldavoPostTradeReview(
      review({ setup: "CHART_STRUCTURE" }),
      new Date("2026-09-10T00:00:00.000Z"),
    );

    expect(declaredReview.setup).toBe("CHART_STRUCTURE");
  });

  it("describes a three-bar chart structure strictly before the declared entry", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        setup: "CHART_STRUCTURE",
        entry: { occurredAt: "2026-09-09T10:15:00.000Z", price: 104 },
        additionalEntries: [
          { occurredAt: "2026-09-09T10:16:00.000Z", price: 103.8 },
        ],
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 104.1 },
        plan: {
          stopLoss: 102,
          takeProfit: 107,
          additionalStopLosses: [
            { occurredAt: "2026-09-09T10:17:00.000Z", price: 103 },
          ],
          additionalTakeProfits: [
            { occurredAt: "2026-09-09T10:18:00.000Z", price: 106 },
          ],
        },
      }),
      snapshot: snapshot(),
    });

    expect(assessment.source.fullBarsBeforeEntry).toBe(6);
    expect(assessment.observations).toContainEqual({
      kind: "CHART_STRUCTURE",
      status: "OBSERVED",
      ruleVersion: "v1",
      preEntryClosedBarCount: 3,
      structure: "HIGHER_HIGHS_AND_LOWS",
      directionRelation: "CONSISTENT_WITH_DECLARED_DIRECTION",
    });
    expect(assessment.reviewChecks).toContainEqual(
      expect.objectContaining({ label: "Setup", status: "VERIFIED" }),
    );
    expect(assessment.boundaries.setupAssessment).toBe(
      "CHART_STRUCTURE_V1_ONLY",
    );
  });

  it("marks chart structure limited when fewer than three source bars closed before entry", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        setup: "CHART_STRUCTURE",
        entry: { occurredAt: "2026-09-09T09:55:00.000Z", price: 100 },
        exit: { occurredAt: "2026-09-09T10:00:00.000Z", price: 101 },
        plan: {},
      }),
      snapshot: snapshot(),
    });

    expect(assessment.observations).toContainEqual({
      kind: "CHART_STRUCTURE",
      status: "LIMITED",
      ruleVersion: "v1",
      preEntryClosedBarCount: 2,
    });
  });

  it("describes the final fully closed candle before entry without calling it a signal", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        setup: "CANDLE_STRUCTURE",
        entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 100 },
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 104 },
      }),
      snapshot: snapshot(),
    });

    const observation = assessment.observations.find(
      (value) => value.kind === "CANDLE_STRUCTURE",
    );
    expect(observation).toMatchObject({
      kind: "CANDLE_STRUCTURE",
      status: "OBSERVED",
      ruleVersion: "v1",
      preEntryClosedBarCount: 1,
      direction: "BULLISH",
      bodyParticipation: "BALANCED",
      directionRelation: "CONSISTENT_WITH_DECLARED_DIRECTION",
    });
    expect(
      observation?.kind === "CANDLE_STRUCTURE" &&
        observation.bodyRangeRatioPercent,
    ).toBeCloseTo(33.333333, 4);
    expect(assessment.reviewChecks).toContainEqual(
      expect.objectContaining({ label: "Setup", status: "VERIFIED" }),
    );
    expect(assessment.boundaries.setupAssessment).toBe(
      "CANDLE_STRUCTURE_V1_ONLY",
    );
  });

  it("marks candle structure limited without a closed source candle before entry", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        setup: "CANDLE_STRUCTURE",
        entry: { occurredAt: "2026-09-09T09:45:00.000Z", price: 99 },
        exit: { occurredAt: "2026-09-09T09:50:00.000Z", price: 99.5 },
        plan: {},
      }),
      snapshot: snapshot(),
    });

    expect(assessment.observations).toContainEqual({
      kind: "CANDLE_STRUCTURE",
      status: "LIMITED",
      ruleVersion: "v1",
      preEntryClosedBarCount: 0,
    });
  });

  it("renders the declared trade as a readable chart rather than raw data", () => {
    const html = renderKeldavoPostTradeReviewHtml({
      review: review({
        setup: "CHART_STRUCTURE",
        entry: { occurredAt: "2026-09-09T10:15:00.000Z", price: 104 },
        additionalEntries: [
          { occurredAt: "2026-09-09T10:16:00.000Z", price: 103.8 },
        ],
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 104.1 },
        plan: {
          stopLoss: 102,
          takeProfit: 107,
          additionalStopLosses: [
            { occurredAt: "2026-09-09T10:17:00.000Z", price: 103 },
          ],
          additionalTakeProfits: [
            { occurredAt: "2026-09-09T10:18:00.000Z", price: 106 },
          ],
        },
      }),
      snapshot: snapshot(),
    });

    expect(html).toContain(
      "Declared trade over selected market-data-source candles",
    );
    expect(html).toContain("Review the trade. Keep the judgment yours.");
    expect(html).toContain("Entry");
    expect(html).toContain("Exit");
    expect(html).toContain('data-price-marker="ENTRY"');
    expect(html).toContain('data-price-marker="EXIT"');
    expect(html).not.toContain(">Entry 104</text>");
    expect(html).not.toContain(">Exit 104.1</text>");
    expect(html).toContain("Stop loss");
    expect(html).toContain("Take profit");
    expect(html).toContain("At a glance");
    expect(html).toContain("Trade debrief");
    expect(html).toContain("A measured reading of the trade");
    expect(html).toContain("Your reflection");
    expect(html).toContain("Save reflection");
    expect(html).toContain("planEvidence");
    expect(html).toContain("Show measured details and data notes");
    expect(html).toContain("What the data observed");
    expect(html).toContain("Reported exit before target");
    expect(html).toContain("Target distance is 1.5× stop distance");
    expect(html).toContain("Chart structure before entry");
    expect(html).toContain("Higher highs and higher lows");
    expect(html).toContain('data-trade-window="declared"');
    expect(html).toContain("Added entry");
    expect(html).toContain("Revised stop");
    expect(html).toContain("Revised target");
    expect(html).toContain("About this review");
    expect(html).toContain("PUBLIC_SPOT_OHLC_SNAPSHOT");
    expect(html).toContain('data-render-version="v1"');
    expect(html).not.toContain("proposedAction");
  });

  it("reconstructs weighted entries and partial actual exits from declared fill values", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        entry: {
          occurredAt: "2026-09-09T10:00:00.000Z",
          price: 100,
          notionalUsd: 20,
        },
        additionalEntries: [
          {
            occurredAt: "2026-09-09T10:05:00.000Z",
            price: 80,
            notionalUsd: 80,
          },
        ],
        additionalExits: [
          {
            occurredAt: "2026-09-09T10:10:00.000Z",
            price: 90,
            closedSharePercent: 25,
            kind: "TAKE_PROFIT",
          },
        ],
        exit: {
          occurredAt: "2026-09-09T10:20:00.000Z",
          price: 100,
          closedSharePercent: 75,
          kind: "MANUAL",
        },
      }),
      snapshot: snapshot(),
    });

    expect(assessment.facts.declaredPosition).toMatchObject({
      totalEntryNotionalUsd: 100,
      averageEntryPrice: expect.closeTo(83.333333, 4),
      averageExitPrice: 97.5,
      declaredGrossPnlUsd: expect.closeTo(17, 4),
      declaredGrossPnlPercent: expect.closeTo(17, 4),
    });
    const html = renderKeldavoPostTradeReviewHtml({
      review: assessment.review,
      snapshot: snapshot(),
    });
    expect(html).toContain("Declared gross P&amp;L");
    expect(html).toContain("Weighted entry / exit");
    expect(html).toContain("Partial exit");
  });

  it("renders a plain-language candle-structure observation", () => {
    const html = renderKeldavoPostTradeReviewHtml({
      review: review({ setup: "CANDLE_STRUCTURE" }),
      snapshot: snapshot(),
    });

    expect(html).toContain("Candle before entry");
    expect(html).toContain("Bullish candle · 33.3% body of range");
    expect(html).toContain("not prove a candlestick pattern");
  });

  it("separates a source-candle target touch from the trader's declared exit", () => {
    const html = renderKeldavoPostTradeReviewHtml({
      review: review({
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 106 },
        plan: { takeProfit: 106 },
      }),
      snapshot: snapshot(),
    });

    expect(html).toContain("TP not touched in source");
    expect(html).toContain(
      "Your declared exit price is at or beyond the declared take profit.",
    );
    expect(html).toContain("does not prove an order fill or explain the exit");
  });

  it("keeps the direction math symmetric for a short review", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        direction: "SHORT",
        entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 104 },
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 100 },
        plan: { stopLoss: 106, takeProfit: 101 },
      }),
      snapshot: snapshot(),
    });

    expect(assessment.facts.realizedDirectionalPriceChange).toBe(4);
    expect(assessment.facts.takeProfit).toBe("TOUCHED_IN_FULL_BARS");
  });

  it("reconstructs a perpetual margin return while rejecting leverage on spot", () => {
    const derivativeReview = review({
      instrument: {
        canonicalSymbol: "SOL-USD-PERP",
        baseAsset: "SOL",
        quoteAsset: "USD",
        venue: "HYPERLIQUID",
        venueSymbol: "SOL",
        marketType: "PERPETUAL",
      },
      declaredLeverage: 3,
      entryAmountBasis: "MARGIN",
      entry: {
        occurredAt: "2026-09-09T10:00:00.000Z",
        price: 100,
        declaredAmountUsd: 50,
        notionalUsd: 150,
      },
      exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 104 },
    });
    const assessment = assessKeldavoPostTradeReview({
      review: derivativeReview,
      snapshot: snapshot(derivativeReview.instrument),
    });
    const html = renderKeldavoPostTradeReviewHtml({
      review: derivativeReview,
      snapshot: snapshot(derivativeReview.instrument),
    });

    expect(assessment.facts.declaredLeverage).toBe(3);
    expect(assessment.facts.declaredPosition).toMatchObject({
      totalEntryNotionalUsd: 150,
      totalDeclaredMarginUsd: 50,
      declaredGrossPnlUsd: 6,
      returnOnDeclaredMarginPercent: 12,
    });
    expect(assessment.boundaries).toMatchObject({
      accountCapital: "NOT_COLLECTED",
      positionSize: "NOT_COLLECTED",
      financialAdvice: "NOT_PROVIDED",
    });
    expect(html).toContain("Declared leverage");
    expect(html).toContain("Declared gross P&amp;L / margin");
    expect(html).toContain("Return on declared margin");
    expect(html).toContain("+12%");
    expect(html).toContain("relative to declared margin; costs excluded.");
    expect(html).toContain('"declaredLeverage":3');
    expect(() =>
      createKeldavoPostTradeReview(
        review({ declaredLeverage: 2 }),
        new Date("2026-09-09T11:00:00.000Z"),
      ),
    ).toThrow("Spot reviews cannot declare leverage");
  });

  it("measures completed-trade context without producing a score or next action", () => {
    const benchmark = {
      provider: "COINMARKETCAP" as const,
      benchmark: "CMC100" as const,
      endpoint: "/v3/index/cmc100-historical" as const,
      interval: "5m" as const,
      entryObservedAt: "2026-09-09T10:00:00.000Z",
      entryValue: 100,
      exitObservedAt: "2026-09-09T10:10:00.000Z",
      exitValue: 101,
      percentChange: 1,
      evidenceDigest: "a".repeat(64),
    };
    const assessedReview = review({
      entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 100 },
      exit: { occurredAt: "2026-09-09T10:10:00.000Z", price: 104 },
      plan: { stopLoss: 98 },
    });
    const assessment = assessKeldavoPostTradeReview({
      review: assessedReview,
      snapshot: analyticsSnapshot(),
      benchmark,
    });
    const html = renderKeldavoPostTradeReviewHtml({
      review: assessedReview,
      snapshot: analyticsSnapshot(),
      benchmark,
    });

    expect(assessment.analytics).toMatchObject({
      state: "OBSERVED",
      preEntryClosedBarCount: 25,
      realizedRMultiple: 2,
      benchmark: {
        benchmark: "CMC100",
        percentChange: 1,
        venuePercentChange: 4,
        venueMinusBenchmarkPercent: 3,
      },
      postExitReference: {
        observedAt: "2026-09-09T10:10:00.000Z",
        minutesAfterExit: 0,
      },
    });
    expect(assessment.analytics.ema20).toBeDefined();
    expect(assessment.analytics.atr14).toBeDefined();
    expect(assessment.analytics.realizedMoveInAtr14).toBeDefined();
    expect(
      assessment.analytics.postExitReference?.favorableExtensionInAtr14,
    ).toBeDefined();
    expect(assessment.boundaries.performanceAnalytics).toBe(
      "PAST_PRICE_AND_BENCHMARK_FACTS_ONLY",
    );
    expect(html).toContain("Measured past trade analytics");
    expect(html).toContain("Realized R");
    expect(html).toContain("Entry vs EMA20");
    expect(html).toContain("Realized move / ATR14");
    expect(html).toContain("Broad market during trade");
    expect(html).toContain("This market vs broad market");
    expect(html).toContain("Historical market reference attached");
    expect(html).toContain("CoinMarketCap API · CMC100 historical benchmark");
    expect(html).not.toContain("next action");
  });

  it("keeps excursions at zero when the complete bars never move in the favourable direction", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({
        entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 106 },
        exit: { occurredAt: "2026-09-09T10:20:00.000Z", price: 100 },
        plan: { stopLoss: 98, takeProfit: 108 },
      }),
      snapshot: snapshot(),
    });

    expect(assessment.facts.maximumFavourablePriceMove).toBe(0);
    expect(assessment.facts.maximumAdversePriceMove).toBeCloseTo(6.3, 6);
  });

  it("shows small ATR values without rounding them to zero and names a missing CMC100 benchmark", () => {
    const { integrity: _integrity, ...source } = analyticsSnapshot();
    const scaledSnapshot = sealHistoricalCandleSnapshot({
      ...source,
      candles: source.candles.map((item) => ({
        ...item,
        candle: {
          ...item.candle,
          open: String(Number(item.candle.open) / 1000),
          high: String(Number(item.candle.high) / 1000),
          low: String(Number(item.candle.low) / 1000),
          close: String(Number(item.candle.close) / 1000),
        },
      })),
    });
    const html = renderKeldavoPostTradeReviewHtml({
      review: review({
        entry: { occurredAt: "2026-09-09T10:00:00.000Z", price: 0.1 },
        exit: { occurredAt: "2026-09-09T10:10:00.000Z", price: 0.104 },
        plan: { stopLoss: 0.098 },
      }),
      snapshot: scaledSnapshot,
    });

    expect(html).toMatch(
      /ATR14 of 0\.\d+ from closed pre-entry source candles/,
    );
    expect(html).not.toContain("ATR14 of 0 from closed pre-entry");
    expect(html).toContain("No historical CMC100 benchmark was available");
  });

  it("renders market evidence as an explicit human selection instead of an automatic conclusion", () => {
    const html = renderKeldavoPostTradeReviewHtml({
      review: review(),
      snapshot: snapshot(),
      evidenceEnrichment: {
        generatedAt: "2026-09-10T00:00:00.000Z",
        cache: { state: "FRESH_FETCH" },
        candidates: [
          {
            candidateId: "sol-asset-window",
            kind: "ASSET_WINDOW",
            title: "SOL around entry and exit",
            description: "Historical observations nearest to the trade window.",
            scope: "AVAILABLE_DURING_TRADE",
            facts: [
              {
                key: "trade_window_change",
                label: "CMC asset change during trade",
                value: 2.5,
                unit: "PERCENT",
                observedAt: "2026-09-09T10:20:00.000Z",
              },
            ],
            source: {
              provider: "COINMARKETCAP",
              endpoint: "/v3/cryptocurrency/quotes/historical",
              responseStatusTimestamp: "2026-09-10T00:00:00.000Z",
            },
            evidenceDigest: "b".repeat(64),
          },
        ],
      },
    });

    expect(html).toContain("Evidence enrichment");
    expect(html).toContain("Choose what belongs in the record");
    expect(html).toContain("Every candidate starts unattached");
    expect(html).toContain('data-candidate-id="sol-asset-window"');
    expect(html).toContain("Key context");
    expect(html).toContain("Noise");
    expect(html).toContain("Unexpected");
    expect(html).toContain("collectEvidenceAttachments");
    expect(html).toContain("evidenceAttachments");
    expect(html).not.toContain(
      'class="evidence-check" type="checkbox" checked',
    );
  });

  it("marks undeclared plan context as limited instead of inferring a boundary", () => {
    const assessment = assessKeldavoPostTradeReview({
      review: review({ plan: {} }),
      snapshot: snapshot(),
    });

    expect(assessment.observations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "STOP_CONTEXT",
          status: "LIMITED",
          levelTouch: "NOT_DECLARED",
        }),
        expect.objectContaining({
          kind: "TARGET_CONTEXT",
          status: "LIMITED",
          levelTouch: "NOT_DECLARED",
        }),
        expect.objectContaining({
          kind: "PLAN_GEOMETRY",
          status: "LIMITED",
        }),
      ]),
    );
  });

  it("rejects invalid stop geometry and future exits", () => {
    expect(() =>
      createKeldavoPostTradeReview(
        review({ plan: { stopLoss: 101 } }),
        new Date("2026-09-10T00:00:00.000Z"),
      ),
    ).toThrow("below entry");
    expect(() =>
      createKeldavoPostTradeReview(
        review({
          exit: { occurredAt: "2026-09-11T10:20:00.000Z", price: 104 },
        }),
        new Date("2026-09-10T00:00:00.000Z"),
      ),
    ).toThrow("future exit");
  });
});
