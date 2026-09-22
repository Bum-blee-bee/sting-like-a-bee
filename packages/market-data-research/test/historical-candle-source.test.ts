import { describe, expect, it } from "vitest";

import {
  assertHistoricalCandleSnapshotIntegrity,
  createHistoricalCandleSnapshotDigest,
  sealHistoricalCandleSnapshot,
} from "@atlas/market-data-research";
import type { UnsealedHistoricalCandleSnapshot } from "@atlas/market-data-research";

function unsealedSnapshot(): UnsealedHistoricalCandleSnapshot {
  return {
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: "historical-snapshot-sol-0001",
    correlationId: "historical-correlation-sol-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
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
    },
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

describe("historical candle source integrity", () => {
  it("seals a deterministic normalized snapshot and verifies it", () => {
    const snapshot = sealHistoricalCandleSnapshot(unsealedSnapshot());

    expect(snapshot.integrity.contentDigest).toBe(
      createHistoricalCandleSnapshotDigest(snapshot),
    );
    expect(() =>
      assertHistoricalCandleSnapshotIntegrity(snapshot),
    ).not.toThrow();
  });

  it("rejects a snapshot altered after it was sealed", () => {
    const snapshot = sealHistoricalCandleSnapshot(unsealedSnapshot());
    const alteredSnapshot = {
      ...snapshot,
      candles: [
        {
          ...snapshot.candles[0]!,
          candle: { ...snapshot.candles[0]!.candle, close: "150.60" },
        },
      ],
    };

    expect(() =>
      assertHistoricalCandleSnapshotIntegrity(alteredSnapshot),
    ).toThrow("content digest does not match");
  });
});
