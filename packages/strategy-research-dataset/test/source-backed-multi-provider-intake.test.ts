import { describe, expect, it } from "vitest";

import type {
  AtlasResearchHistoricalCandleSnapshot,
  CanonicalInstrument,
} from "@atlas/contracts";
import { assertAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest } from "@atlas/contracts";
import { sealHistoricalCandleSnapshot } from "@atlas/market-data-research";
import { createSourceBackedReviewPacket } from "@atlas/research-source-backed-review";
import {
  assessSourceBackedMultiProviderReviewEligibility,
  createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput,
  createSourceBackedMultiProviderCaptureProfile,
  createSourceBackedMultiProviderIntakeManifest,
  verifySourceBackedMultiProviderFounderCapturePacketIntegrity,
} from "@atlas/strategy-research-dataset";

const observedAt = "2026-08-20T09:15:00.000Z";
const preparedAt = "2026-08-20T10:01:00.000Z";
const assessedAt = "2026-08-20T10:02:00.000Z";

describe("source-backed multi-provider intake v0.4", () => {
  it("publishes an isolated v0.4 boundary with Hyperliquid primary and Bitstamp secondary", () => {
    const manifest = createSourceBackedMultiProviderIntakeManifest();
    const profile = createSourceBackedMultiProviderCaptureProfile();

    expect(manifest).toMatchObject({
      manifestId: "atlas-core-tattoo-founder-source-backed-multi-provider-v0-4",
      protocol: {
        version: "0.4",
        sourceIsolation: "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET",
        primaryResearchSource: "HYPERLIQUID_SOL_USD_PERP",
        sourceProfiles: [
          {
            profileId: "HYPERLIQUID_SOL_USD_PERP",
            role: "PRIMARY_RESEARCH_SOURCE",
          },
          {
            profileId: "BITSTAMP_SOL_USD_SPOT",
            role: "SECONDARY_RESEARCH_SOURCE",
          },
        ],
      },
      admissionRequirements: {
        forbidChartScreenshots: true,
        providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW",
      },
    });
    expect(profile.corpus).toEqual({
      providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW",
      crossProviderAggregation: "NOT_PERMITTED",
    });
    expect(profile.execution.status).toBe("UNAVAILABLE");
  });

  it("rejects an incomplete source-profile list instead of inferring a provider", () => {
    const manifest = createSourceBackedMultiProviderIntakeManifest();

    expect(() =>
      assertAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest({
        ...manifest,
        protocol: {
          ...manifest.protocol,
          sourceProfiles: [manifest.protocol.sourceProfiles[0]!],
        },
      }),
    ).toThrow("exactly two source profiles");
  });

  it("identifies sealed Hyperliquid and Bitstamp review packets as separate eligible strata", () => {
    const hyperliquid = assessSourceBackedMultiProviderReviewEligibility({
      sourceReviewPacket: reviewPacket(hyperliquidInstrument),
      assessedAt,
    });
    const bitstamp = assessSourceBackedMultiProviderReviewEligibility({
      sourceReviewPacket: reviewPacket(bitstampInstrument),
      assessedAt,
    });

    expect(hyperliquid).toMatchObject({
      state: "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE",
      issues: [],
      sourceScope: { sourceProfileId: "HYPERLIQUID_SOL_USD_PERP" },
    });
    expect(bitstamp).toMatchObject({
      state: "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE",
      issues: [],
      sourceScope: { sourceProfileId: "BITSTAMP_SOL_USD_SPOT" },
    });
    expect(hyperliquid.sourceScope.sourceProfileId).not.toBe(
      bitstamp.sourceScope.sourceProfileId,
    );
  });

  it("fails closed for a source outside the frozen v0.4 profiles without classifying a setup", () => {
    const report = assessSourceBackedMultiProviderReviewEligibility({
      sourceReviewPacket: reviewPacket({
        canonicalSymbol: "BTC-USD-PERP",
        baseAsset: "BTC",
        quoteAsset: "USD",
        venue: "HYPERLIQUID",
        venueSymbol: "BTC",
        marketType: "PERPETUAL",
      }),
      assessedAt,
    });

    expect(report).toMatchObject({
      state: "REQUIRES_SCOPE_CORRECTION",
      issues: ["UNSUPPORTED_SOURCE_INSTRUMENT"],
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(report).not.toHaveProperty("setup");
    expect(report).not.toHaveProperty("outcome");
  });

  it("rejects altered sealed source evidence and a premature eligibility assessment", () => {
    const packet = reviewPacket(hyperliquidInstrument);
    const altered = {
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

    expect(() =>
      assessSourceBackedMultiProviderReviewEligibility({
        sourceReviewPacket: altered,
        assessedAt,
      }),
    ).toThrow("content digest does not match");
    expect(
      assessSourceBackedMultiProviderReviewEligibility({
        sourceReviewPacket: packet,
        assessedAt: "2026-08-20T10:00:30.000Z",
      }),
    ).toMatchObject({
      state: "REQUIRES_SCOPE_CORRECTION",
      issues: ["ASSESSMENT_TIME_PREMATURE"],
    });
  });

  it("binds fact-only founder input to one Hyperliquid stratum without widening the Bitstamp pilot", () => {
    const packet =
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: reviewPacket(hyperliquidInstrument),
        authoringInput: authoringInput(),
      });

    verifySourceBackedMultiProviderFounderCapturePacketIntegrity({
      packet,
      verifiedAt: "2026-08-20T10:03:00.000Z",
    });
    expect(packet).toMatchObject({
      intake: {
        manifestId:
          "atlas-core-tattoo-founder-source-backed-multi-provider-v0-4",
      },
      capture: {
        state: "COMPLETE_FOR_FUTURE_ADMISSION",
        sourceProfileId: "HYPERLIQUID_SOL_USD_PERP",
        correction: { kind: "ORIGINAL" },
      },
      datasetEntry: { researchRecord: { review: { status: "PENDING" } } },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("does not create a v0.4 capture for an unsupported source or an unretained correction", () => {
    const unsupportedPacket = reviewPacket({
      canonicalSymbol: "BTC-USD-PERP",
      baseAsset: "BTC",
      quoteAsset: "USD",
      venue: "HYPERLIQUID",
      venueSymbol: "BTC",
      marketType: "PERPETUAL",
    });

    expect(() =>
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: unsupportedPacket,
        authoringInput: authoringInput(),
      }),
    ).toThrow("requires an eligible source scope");
    expect(() =>
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: reviewPacket(bitstampInstrument),
        authoringInput: {
          ...authoringInput(),
          correction: {
            kind: "SUPERSEDES",
            supersedes: {
              packetId: "earlier-packet-0001",
              contentDigest: "a".repeat(64),
              capturedAt: "2026-08-20T10:01:00.000Z",
              sourceProfileId: "BITSTAMP_SOL_USD_SPOT",
              reason: "FOUNDER_FACT_CORRECTION",
            },
          },
        },
      }),
    ).toThrow("requires an exact earlier retained predecessor");
  });

  it("creates an append-only successor only from an exact earlier predecessor in the same stratum", () => {
    const original =
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: reviewPacket(hyperliquidInstrument),
        authoringInput: authoringInput(),
      });

    const successor =
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: reviewPacket(hyperliquidInstrument),
        authoringInput: {
          ...authoringInput(),
          packetId: "multi-provider-capture-successor-0001",
          capturedAt: "2026-08-20T10:03:00.000Z",
          correction: {
            kind: "SUPERSEDES",
            supersedes: {
              packetId: original.packetId,
              contentDigest: original.integrity.contentDigest,
              capturedAt: original.capturedAt,
              sourceProfileId: "HYPERLIQUID_SOL_USD_PERP",
              reason: "FOUNDER_FACT_CORRECTION",
            },
          },
        },
        retainedPredecessors: [
          {
            packetId: original.packetId,
            contentDigest: original.integrity.contentDigest,
            capturedAt: original.capturedAt,
            sourceProfileId: "HYPERLIQUID_SOL_USD_PERP",
          },
        ],
      });

    expect(successor.capture.correction).toMatchObject({
      kind: "SUPERSEDES",
      supersedes: { packetId: original.packetId },
    });
    expect(() =>
      createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: reviewPacket(bitstampInstrument),
        authoringInput: {
          ...authoringInput(),
          packetId: "multi-provider-capture-cross-stratum-0001",
          capturedAt: "2026-08-20T10:03:00.000Z",
          correction: successor.capture.correction,
        },
        retainedPredecessors: [
          {
            packetId: original.packetId,
            contentDigest: original.integrity.contentDigest,
            capturedAt: original.capturedAt,
            sourceProfileId: "HYPERLIQUID_SOL_USD_PERP",
          },
        ],
      }),
    ).toThrow("same source profile");
  });
});

const hyperliquidInstrument: CanonicalInstrument = {
  canonicalSymbol: "SOL-USD-PERP",
  baseAsset: "SOL",
  quoteAsset: "USD",
  venue: "HYPERLIQUID",
  venueSymbol: "SOL",
  marketType: "PERPETUAL",
};

const bitstampInstrument: CanonicalInstrument = {
  canonicalSymbol: "SOL-USD-SPOT",
  baseAsset: "SOL",
  quoteAsset: "USD",
  venue: "BITSTAMP",
  venueSymbol: "solusd",
  marketType: "SPOT",
};

function authoringInput() {
  return {
    packetId: "multi-provider-capture-0001",
    capturedAt: "2026-08-20T10:02:00.000Z",
    correction: { kind: "ORIGINAL" as const },
    entry: {
      entryId: "multi-provider-entry-0001",
      recordId: "multi-provider-record-0001",
      evaluationId: "multi-provider-evaluation-0001",
      case: "FIRST_ENTRY_CANDIDATE" as const,
      direction: "LONG" as const,
      executionInterval: "5m" as const,
      stages: ["STRUCTURE_OBSERVED", "FIRST_ENTRY_CANDIDATE"] as const,
      stochRsiTiming: "NOT_EVALUATED" as const,
      dataQuality: {
        status: "COMPLETE" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      structure: {
        priorMove: "DECLINE" as const,
        firstPivot: {
          price: "74.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        neckline: {
          price: "75.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        secondPivot: {
          price: "74.30",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        candleConfirmation: "CONFIRMED" as const,
      },
      confirmation: {
        neckline: "NOT_CLOSED" as const,
        retest: "NOT_OBSERVED" as const,
        executionResponse: "NOT_OBSERVED" as const,
      },
      target: {
        identifiedBeforeEntry: true,
        independentReferenceCount: 2,
        minimumRMultiple: "1.5",
      },
    },
  };
}

function reviewPacket(instrument: CanonicalInstrument) {
  return createSourceBackedReviewPacket({
    packetId: `${instrument.venue.toLowerCase()}-multi-provider-review-0001`,
    observedAt,
    preparedAt,
    structureSnapshot: sourceSnapshot(instrument),
  });
}

function sourceSnapshot(
  instrument: CanonicalInstrument,
): AtlasResearchHistoricalCandleSnapshot {
  const startAt = "2026-08-20T08:30:00.000Z";
  return sealHistoricalCandleSnapshot({
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: `${instrument.venue.toLowerCase()}-multi-provider-snapshot-0001`,
    correlationId: `${instrument.venue.toLowerCase()}-multi-provider-correlation-0001`,
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: `${instrument.venue.toLowerCase()}-multi-provider-query-0001`,
      correlationId: `${instrument.venue.toLowerCase()}-multi-provider-correlation-0001`,
      source: "research-data-ingestion",
      mode: "RESEARCH",
      requestedAt: "2026-08-20T10:00:00.000Z",
      instrument,
      interval: "15m",
      startAt,
      endAt: observedAt,
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "LOCAL_SOURCE_BACKED_MULTI_PROVIDER_FIXTURE",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt: "2026-08-20T10:00:00.000Z",
    candles: [0, 1, 2].map((index) => {
      const openedAt = Date.parse(startAt) + index * 900_000;
      return {
        openedAt: new Date(openedAt).toISOString(),
        closedAt: new Date(openedAt + 899_999).toISOString(),
        candle: {
          open: "75.00",
          high: "76.00",
          low: "74.50",
          close: "75.50",
          volume: "100.00",
          interval: "15m",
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
  });
}
