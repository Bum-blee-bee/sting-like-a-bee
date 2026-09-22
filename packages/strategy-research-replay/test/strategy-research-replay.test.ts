import { describe, expect, it } from "vitest";

import {
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  type AtlasStrategyResearchRecord,
} from "@atlas/contracts";
import { replayAtlasStrategyResearch } from "@atlas/strategy-research-replay";

function record(input: {
  readonly recordId: string;
  readonly setup: "TATTOO_LONG" | "TATTOO_SHORT" | "NO_TRADE";
  readonly reviewStatus: "PENDING" | "SUPPORTED" | "INVALIDATED" | "NO_TRADE";
  readonly stages: AtlasStrategyResearchRecord["observations"]["stages"];
}): AtlasStrategyResearchRecord {
  return {
    kind: "atlas.strategy-research-record",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
    recordId: input.recordId,
    correlationId: "replay-fixture-0001",
    causationEventId: `context-${input.recordId}`,
    source: "atlas-research",
    mode: "RESEARCH",
    recordedAt: "2026-08-12T10:00:00.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "SIMULATOR",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    strategy: {
      strategyId: "atlas-core",
      setup: input.setup,
      specificationVersion: "0.1",
    },
    timeframes: { structure: "15m", execution: "1m" },
    observations: { stages: input.stages, stochRsiTiming: "NOT_EVALUATED" },
    evidence: {
      contextSnapshotIds: [`context-${input.recordId}`],
      artifacts: [
        {
          kind: "REPLAY_FIXTURE",
          reference: `fixtures/${input.recordId}.json`,
        },
      ],
    },
    review:
      input.reviewStatus === "PENDING"
        ? { status: "PENDING" }
        : {
            status: input.reviewStatus,
            reviewedAt: "2026-08-12T10:01:00.000Z",
          },
  };
}

describe("Strategy Research Replay Lab", () => {
  it("replays candidate, no-trade, and invalidated fixtures without execution", () => {
    const report = replayAtlasStrategyResearch({
      replayId: "replay-fixture-0001",
      correlationId: "replay-fixture-0001",
      replayedAt: "2026-08-12T10:02:00.000Z",
      records: [
        record({
          recordId: "supported-long",
          setup: "TATTOO_LONG",
          reviewStatus: "SUPPORTED",
          stages: [
            "STRUCTURE_OBSERVED",
            "FIRST_ENTRY_CANDIDATE",
            "NECKLINE_CONFIRMED",
            "RETEST_HELD",
            "CONFIRMED_ADD_CANDIDATE",
          ],
        }),
        record({
          recordId: "deliberate-no-trade",
          setup: "NO_TRADE",
          reviewStatus: "NO_TRADE",
          stages: ["STRUCTURE_OBSERVED"],
        }),
        record({
          recordId: "invalidated-short",
          setup: "TATTOO_SHORT",
          reviewStatus: "INVALIDATED",
          stages: ["STRUCTURE_OBSERVED"],
        }),
      ],
    });

    expect(report.summary).toEqual({
      totalRecords: 3,
      awaitingReview: 0,
      researchLongCandidates: 1,
      researchShortCandidates: 0,
      noTrade: 1,
      invalidated: 1,
      insufficientEvidence: 0,
    });
    expect(report.risk.status).toBe("NOT_EVALUATED");
    expect(report.execution.status).toBe("UNAVAILABLE");
  });

  it("rejects an empty replay", () => {
    expect(() =>
      replayAtlasStrategyResearch({
        replayId: "empty-replay",
        correlationId: "empty-replay",
        replayedAt: "2026-08-12T10:02:00.000Z",
        records: [],
      }),
    ).toThrow("Strategy research replay requires at least one record.");
  });
});
