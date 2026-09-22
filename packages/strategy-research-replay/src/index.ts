import {
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION,
  createAtlasStrategyResearchRecord,
  createAtlasStrategyResearchReplayReport,
  summarizeResearchAssessments,
  type AtlasStrategyResearchReplayReport,
  type AtlasStrategyResearchRecord,
} from "@atlas/contracts";
import { assessAtlasCoreResearchRecord } from "@atlas/decision-engine";

/**
 * Replays immutable research records against the current research assessment
 * rules. It receives records only; it does not request market data or contact
 * a provider, venue, or charting platform.
 */
export function replayAtlasStrategyResearch(input: {
  readonly replayId: string;
  readonly correlationId: string;
  readonly records: readonly AtlasStrategyResearchRecord[];
  readonly replayedAt: string;
}): AtlasStrategyResearchReplayReport {
  if (input.records.length === 0) {
    throw new Error("Strategy research replay requires at least one record.");
  }

  const records = input.records.map(createAtlasStrategyResearchRecord);
  const assessments = records.map((record) =>
    assessAtlasCoreResearchRecord({ record, producedAt: input.replayedAt }),
  );

  return createAtlasStrategyResearchReplayReport({
    kind: "atlas.strategy-research-replay-report",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION,
    replayId: input.replayId,
    correlationId: input.correlationId,
    source: "strategy-research-replay",
    mode: "RESEARCH",
    replayedAt: input.replayedAt,
    inputs: { recordIds: records.map((record) => record.recordId) },
    assessments,
    summary: summarizeResearchAssessments(assessments),
    risk: {
      status: "NOT_EVALUATED",
      reason: "Risk Engine approval is outside Strategy Research replay.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Strategy Research replay cannot create executable instructions.",
    },
  });
}

/**
 * Technical fixtures for exercising the Replay Lab boundary. They are not
 * chart-derived evidence and must never be reported as founder trading data.
 */
export function createTechnicalReplayFixtures(): readonly AtlasStrategyResearchRecord[] {
  return [
    createFixture({
      recordId: "fixture-supported-tattoo-long-0001",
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
    createFixture({
      recordId: "fixture-no-trade-0001",
      setup: "NO_TRADE",
      reviewStatus: "NO_TRADE",
      stages: ["STRUCTURE_OBSERVED"],
    }),
    createFixture({
      recordId: "fixture-invalidated-tattoo-short-0001",
      setup: "TATTOO_SHORT",
      reviewStatus: "INVALIDATED",
      stages: ["STRUCTURE_OBSERVED"],
    }),
  ];
}

function createFixture(input: {
  readonly recordId: string;
  readonly setup: AtlasStrategyResearchRecord["strategy"]["setup"];
  readonly reviewStatus: AtlasStrategyResearchRecord["review"]["status"];
  readonly stages: AtlasStrategyResearchRecord["observations"]["stages"];
}): AtlasStrategyResearchRecord {
  return createAtlasStrategyResearchRecord({
    kind: "atlas.strategy-research-record",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
    recordId: input.recordId,
    correlationId: "technical-replay-fixture-0001",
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
    observations: {
      stages: input.stages,
      stochRsiTiming: "NOT_EVALUATED",
    },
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
  });
}
