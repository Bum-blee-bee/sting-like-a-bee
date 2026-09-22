import { describe, expect, it } from "vitest";

import type { AtlasResearchHistoricalCandleSnapshot } from "@atlas/contracts";
import {
  sealHistoricalCandleSnapshot,
  type UnsealedHistoricalCandleSnapshot,
} from "@atlas/market-data-research";
import {
  assertSourceBackedReviewPacketIntegrity,
  createSourceBackedReviewPacket,
  deriveSourceBackedReviewEmaCloudContext,
  renderSourceBackedReviewPacketHtml,
} from "@atlas/research-source-backed-review";

const observedAt = "2026-08-20T09:15:00.000Z";
const receivedAt = "2026-08-20T10:00:00.000Z";
const preparedAt = "2026-08-20T10:01:00.000Z";

function snapshot(input: {
  readonly interval: "5m" | "15m";
  readonly endAt?: string;
  readonly baseAsset?: string;
  readonly venueSymbol?: string;
}): AtlasResearchHistoricalCandleSnapshot {
  const intervalMilliseconds =
    input.interval === "15m" ? 15 * 60_000 : 5 * 60_000;
  const startAt =
    input.interval === "15m"
      ? "2026-08-20T08:30:00.000Z"
      : "2026-08-20T09:00:00.000Z";
  const baseAsset = input.baseAsset ?? "SOL";
  const venueSymbol = input.venueSymbol ?? "solusd";
  const unsealed: UnsealedHistoricalCandleSnapshot = {
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: `source-backed-${input.interval}-${baseAsset.toLowerCase()}-snapshot`,
    correlationId: "source-backed-review-correlation-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: `source-backed-${input.interval}-${baseAsset.toLowerCase()}-query`,
      correlationId: "source-backed-review-correlation-0001",
      source: "research-data-ingestion",
      mode: "RESEARCH",
      requestedAt: receivedAt,
      instrument: {
        canonicalSymbol: `${baseAsset}-USD-SPOT`,
        baseAsset,
        quoteAsset: "USD",
        venue: "BITSTAMP",
        venueSymbol,
        marketType: "SPOT",
      },
      interval: input.interval,
      startAt,
      endAt: input.endAt ?? observedAt,
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt,
    candles: [0, 1, 2].map((index) => {
      const openedAt = Date.parse(startAt) + index * intervalMilliseconds;
      return {
        openedAt: new Date(openedAt).toISOString(),
        closedAt: new Date(openedAt + intervalMilliseconds - 1).toISOString(),
        candle: {
          open: "75.00",
          high: "76.00",
          low: "74.50",
          close: "75.50",
          volume: "100.00",
          interval: input.interval,
        },
      };
    }),
    coverage: {
      status: "UNKNOWN",
      reason: "Technical fixture cannot establish complete provider coverage.",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Technical fixture is not research validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Technical fixture does not evaluate risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Technical fixture cannot create execution authority.",
    },
  };
  return sealHistoricalCandleSnapshot(unsealed);
}

function packetInput() {
  return {
    packetId: "source-backed-review-packet-0001",
    observedAt,
    preparedAt,
    structureSnapshot: snapshot({ interval: "15m" }),
    executionSnapshot: snapshot({ interval: "5m" }),
  };
}

function contextSnapshot(): AtlasResearchHistoricalCandleSnapshot {
  const startAt = "2026-08-18T06:00:00.000Z";
  const intervalMilliseconds = 15 * 60_000;
  const unsealed: UnsealedHistoricalCandleSnapshot = {
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: "source-backed-15m-context-snapshot",
    correlationId: "source-backed-review-correlation-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: "source-backed-15m-context-query",
      correlationId: "source-backed-review-correlation-0001",
      source: "research-data-ingestion",
      mode: "RESEARCH",
      requestedAt: receivedAt,
      instrument: {
        canonicalSymbol: "SOL-USD-SPOT",
        baseAsset: "SOL",
        quoteAsset: "USD",
        venue: "BITSTAMP",
        venueSymbol: "solusd",
        marketType: "SPOT",
      },
      interval: "15m",
      startAt,
      endAt: observedAt,
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt,
    candles: Array.from({ length: 205 }, (_, index) => {
      const openedAt = Date.parse(startAt) + index * intervalMilliseconds;
      const close = 75 + index / 100;
      return {
        openedAt: new Date(openedAt).toISOString(),
        closedAt: new Date(openedAt + intervalMilliseconds - 1).toISOString(),
        candle: {
          open: (close - 0.03).toFixed(2),
          high: (close + 0.05).toFixed(2),
          low: (close - 0.06).toFixed(2),
          close: close.toFixed(2),
          volume: "100.00",
          interval: "15m" as const,
        },
      };
    }),
    coverage: {
      status: "UNKNOWN",
      reason: "Technical fixture cannot establish complete provider coverage.",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Technical fixture is not research validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Technical fixture does not evaluate risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Technical fixture cannot create execution authority.",
    },
  };
  return sealHistoricalCandleSnapshot(unsealed);
}

describe("source-backed review preparation", () => {
  it("creates a screenshot-free packet from verified, aligned closed-bar snapshots", () => {
    const packet = createSourceBackedReviewPacket(packetInput());

    expect(packet).toMatchObject({
      source: "PUBLIC_MARKET_DATA",
      mode: "RESEARCH",
      observedAt,
      review: { status: "REQUIRES_HUMAN_FACT_REVIEW" },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(packet.snapshots.structure.query.interval).toBe("15m");
    expect(packet.snapshots.execution?.query.interval).toBe("5m");
    expect(() => assertSourceBackedReviewPacketIntegrity(packet)).not.toThrow();
  });

  it("rejects a snapshot whose sealed content was changed", () => {
    const input = packetInput();
    const tamperedStructure = {
      ...input.structureSnapshot,
      candles: input.structureSnapshot.candles.map((candle, index) =>
        index === 0
          ? { ...candle, candle: { ...candle.candle, close: "99.00" } }
          : candle,
      ),
    };

    expect(() =>
      createSourceBackedReviewPacket({
        ...input,
        structureSnapshot: tamperedStructure,
      }),
    ).toThrow("content digest does not match");
  });

  it("rejects an execution snapshot for another instrument", () => {
    const input = packetInput();

    expect(() =>
      createSourceBackedReviewPacket({
        ...input,
        executionSnapshot: snapshot({
          interval: "5m",
          baseAsset: "BTC",
          venueSymbol: "btcusd",
        }),
      }),
    ).toThrow("must use the same instrument");
  });

  it("rejects a source query that reaches beyond the observation boundary", () => {
    const input = packetInput();

    expect(() =>
      createSourceBackedReviewPacket({
        ...input,
        structureSnapshot: snapshot({
          interval: "15m",
          endAt: "2026-08-20T09:30:00.000Z",
        }),
      }),
    ).toThrow("must not include bars after observedAt");
  });

  it("renders a deterministic derived review view with both verified digests and no verdict", () => {
    const packet = createSourceBackedReviewPacket(packetInput());

    const first = renderSourceBackedReviewPacketHtml(packet);
    const second = renderSourceBackedReviewPacketHtml(packet);

    expect(first).toBe(second);
    expect(first).toContain("DERIVED SOURCE-BACKED REVIEW VIEW");
    expect(first).toContain("Not a provider chart");
    expect(first).toContain(packet.snapshots.structure.integrity.contentDigest);
    expect(first).toContain(
      packet.snapshots.execution!.integrity.contentDigest,
    );
    expect(first).toContain("REQUIRES_HUMAN_FACT_REVIEW");
    expect(first).not.toContain("TATTOO_");
  });

  it("derives fixed EMA/cloud context only from sufficient contiguous sealed 15m bars", () => {
    const context = deriveSourceBackedReviewEmaCloudContext({
      structureSnapshot: contextSnapshot(),
      focusStartAt: "2026-08-20T08:30:00.000Z",
    });

    expect(context).toMatchObject({
      status: "AVAILABLE",
      sourceBarCount: 205,
      requiredBarCount: 200,
      focusStartAt: "2026-08-20T08:30:00.000Z",
    });
    if (context.status === "AVAILABLE") {
      expect(context.points).toHaveLength(3);
      expect(context.points[0]).toMatchObject({
        openedAt: "2026-08-20T08:30:00.000Z",
        close: 77.02,
      });
      expect(context.points[0]!.cloudUpper).toBeGreaterThan(
        context.points[0]!.cloudLower,
      );
      expect(Number.isFinite(context.points[0]!.ema200)).toBe(true);
    }
  });

  it("does not expose EMA/cloud context from a short sealed source snapshot", () => {
    const context = deriveSourceBackedReviewEmaCloudContext({
      structureSnapshot: snapshot({ interval: "15m" }),
      focusStartAt: "2026-08-20T08:30:00.000Z",
    });

    expect(context).toMatchObject({
      status: "UNAVAILABLE",
      sourceBarCount: 3,
      requiredBarCount: 200,
    });
  });

  it("does not expose EMA/cloud context from gapped sealed 15m history", () => {
    const sealedContext = contextSnapshot();
    const { integrity: _integrity, ...unsealedContext } = sealedContext;
    const gappedContext = sealHistoricalCandleSnapshot({
      ...unsealedContext,
      candles: unsealedContext.candles.map((candle, index) =>
        index === 200
          ? {
              ...candle,
              openedAt: "2026-08-20T08:05:00.000Z",
              closedAt: "2026-08-20T08:19:59.999Z",
            }
          : candle,
      ),
    });
    const context = deriveSourceBackedReviewEmaCloudContext({
      structureSnapshot: gappedContext,
      focusStartAt: "2026-08-20T08:30:00.000Z",
    });

    expect(context).toMatchObject({ status: "UNAVAILABLE" });
    expect(context.reason).toContain("not contiguous");
  });

  it("renders a focused structure window with fixed EMA/cloud only when the source context is sufficient", () => {
    const packet = createSourceBackedReviewPacket({
      ...packetInput(),
      structureSnapshot: contextSnapshot(),
    });

    const html = renderSourceBackedReviewPacketHtml(packet, {
      structureFocusStartAt: "2026-08-20T08:30:00.000Z",
    });

    expect(html).toContain(
      'data-ema-cloud="fixed-ema50-plus-minus-stdev100-quarter"',
    );
    expect(html).toContain('data-ema-period="200"');
    expect(html).toContain("support/resistance context is not supplied");
    expect(html).not.toContain("TATTOO_");
  });

  it("reports unavailable EMA/cloud context rather than estimating it", () => {
    const packet = createSourceBackedReviewPacket(packetInput());

    const html = renderSourceBackedReviewPacketHtml(packet, {
      structureFocusStartAt: "2026-08-20T08:30:00.000Z",
    });

    expect(html).toContain("EMA/cloud context unavailable");
    expect(html).not.toContain('data-ema-period="200"');
  });

  it("rejects rendering when a sealed embedded candle has been changed", () => {
    const packet = createSourceBackedReviewPacket(packetInput());
    const tamperedPacket = {
      ...packet,
      snapshots: {
        ...packet.snapshots,
        structure: {
          ...packet.snapshots.structure,
          candles: packet.snapshots.structure.candles.map((candle, index) =>
            index === 0
              ? { ...candle, candle: { ...candle.candle, close: "99.00" } }
              : candle,
          ),
        },
      },
    };

    expect(() => renderSourceBackedReviewPacketHtml(tamperedPacket)).toThrow(
      "content digest does not match",
    );
  });

  it("renders a structure-only packet without inventing lower-timeframe data", () => {
    const { executionSnapshot: _executionSnapshot, ...structureOnlyInput } =
      packetInput();
    const packet = createSourceBackedReviewPacket(structureOnlyInput);

    const html = renderSourceBackedReviewPacketHtml(packet);

    expect(html).toContain('data-panel-interval="15m"');
    expect(html).not.toContain('data-panel-interval="5m"');
    expect(html).toContain("LOWER_TIMEFRAME_RESPONSE");
  });

  it("rejects a digest-valid source candle with inconsistent OHLC geometry", () => {
    const input = packetInput();
    const { integrity: _integrity, ...unsealedStructure } =
      input.structureSnapshot;
    const malformedStructure = sealHistoricalCandleSnapshot({
      ...unsealedStructure,
      candles: unsealedStructure.candles.map((candle, index) =>
        index === 0
          ? { ...candle, candle: { ...candle.candle, high: "70.00" } }
          : candle,
      ),
    });
    const packet = createSourceBackedReviewPacket({
      ...input,
      structureSnapshot: malformedStructure,
    });

    expect(() => renderSourceBackedReviewPacketHtml(packet)).toThrow(
      "OHLC values are internally inconsistent",
    );
  });
});
