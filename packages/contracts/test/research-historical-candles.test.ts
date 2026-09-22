import { describe, expect, it } from "vitest";

import {
  ATLAS_RESEARCH_HISTORICAL_CANDLE_QUERY_CONTRACT_VERSION,
  ATLAS_RESEARCH_HISTORICAL_CANDLE_SNAPSHOT_CONTRACT_VERSION,
  createAtlasResearchHistoricalCandleQuery,
  createAtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchHistoricalCandleQuery,
  type AtlasResearchHistoricalCandleSnapshot,
} from "@atlas/contracts";

function query(): AtlasResearchHistoricalCandleQuery {
  return {
    kind: "atlas.research-historical-candle-query",
    schemaVersion: ATLAS_RESEARCH_HISTORICAL_CANDLE_QUERY_CONTRACT_VERSION,
    queryId: "historical-query-sol-0001",
    correlationId: "historical-correlation-sol-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    requestedAt: "2026-08-20T09:05:00.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "HYPERLIQUID",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    interval: "1m",
    startAt: "2026-08-20T09:00:00.000Z",
    endAt: "2026-08-20T09:02:00.000Z",
    closedBarsOnly: true,
  };
}

function snapshot(): AtlasResearchHistoricalCandleSnapshot {
  const historicalQuery = query();
  return {
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: ATLAS_RESEARCH_HISTORICAL_CANDLE_SNAPSHOT_CONTRACT_VERSION,
    snapshotId: "historical-snapshot-sol-0001",
    correlationId: historicalQuery.correlationId,
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: historicalQuery,
    provider: {
      sourceId: "PUBLIC_PERPETUAL_CANDLE_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt: "2026-08-20T09:05:01.000Z",
    candles: [
      {
        openedAt: "2026-08-20T09:00:00.000Z",
        closedAt: "2026-08-20T09:00:59.999Z",
        candle: {
          open: "150.00",
          high: "151.00",
          low: "149.50",
          close: "150.50",
          volume: "124.50",
          interval: "1m",
        },
      },
    ],
    coverage: {
      status: "UNKNOWN",
      reason: "A provider snapshot cannot prove complete historical coverage.",
    },
    integrity: {
      algorithm: "SHA-256",
      contentDigest: "0".repeat(64),
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Historical candles are inputs, not strategy validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Historical candles cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Historical candles cannot create execution authority.",
    },
  };
}

describe("research historical candle contracts", () => {
  it("accepts a closed-bar research query and provenance-preserving snapshot", () => {
    const acceptedQuery = createAtlasResearchHistoricalCandleQuery(query());
    const acceptedSnapshot =
      createAtlasResearchHistoricalCandleSnapshot(snapshot());

    expect(acceptedQuery.mode).toBe("RESEARCH");
    expect(acceptedSnapshot.coverage.status).toBe("UNKNOWN");
    expect(acceptedSnapshot.execution.status).toBe("UNAVAILABLE");
  });

  it("rejects a query that extends beyond its request time", () => {
    expect(() =>
      createAtlasResearchHistoricalCandleQuery({
        ...query(),
        endAt: "2026-08-20T09:05:01.000Z",
      }),
    ).toThrow("endAt must not be later than requestedAt");
  });

  it("rejects a snapshot with an unfinished or unordered candle", () => {
    const accepted = snapshot();
    expect(() =>
      createAtlasResearchHistoricalCandleSnapshot({
        ...accepted,
        query: {
          ...accepted.query,
          requestedAt: "2026-08-20T09:06:00.000Z",
          endAt: "2026-08-20T09:06:00.000Z",
        },
        receivedAt: "2026-08-20T09:06:00.000Z",
        candles: [
          ...accepted.candles,
          {
            ...accepted.candles[0]!,
            closedAt: "2026-08-20T09:06:00.000Z",
          },
        ],
      }),
    ).toThrow("not closed at receivedAt");
  });
});
