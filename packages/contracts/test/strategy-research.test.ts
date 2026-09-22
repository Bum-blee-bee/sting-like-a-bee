import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CONTRACT_VERSION,
  createAtlasCoreResearchAssessment,
  createAtlasStrategyResearchHypothesis,
  createAtlasStrategyResearchRecord,
  createAtlasStrategyResearchReplayReport,
  summarizeResearchAssessments,
  type AtlasStrategyResearchRecord,
} from "@atlas/contracts";

function completeTattooLongRecord(): AtlasStrategyResearchRecord {
  return {
    kind: "atlas.strategy-research-record",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
    recordId: "tattoo-long-research-0001",
    correlationId: "sol-structure-0001",
    causationEventId: "atlas-core-context-0001",
    source: "atlas-research",
    mode: "RESEARCH",
    recordedAt: "2026-08-11T08:30:00.000Z",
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
      setup: "TATTOO_LONG",
      specificationVersion: "0.1",
    },
    timeframes: {
      structure: "15m",
      execution: "1m",
    },
    observations: {
      stages: [
        "STRUCTURE_OBSERVED",
        "FIRST_ENTRY_CANDIDATE",
        "NECKLINE_CONFIRMED",
        "RETEST_HELD",
        "CONFIRMED_ADD_CANDIDATE",
      ],
      stochRsiTiming: "SUPPORTING",
    },
    evidence: {
      contextSnapshotIds: ["atlas-core-context-0001"],
      artifacts: [
        {
          kind: "CHART_SCREENSHOT",
          reference: "research/tattoo-long-0001-15m.png",
          capturedAt: "2026-08-11T08:15:00.000Z",
          timeframe: "15m",
          integrity: { algorithm: "SHA-256", contentDigest: "a".repeat(64) },
        },
        {
          kind: "CHART_SCREENSHOT",
          reference: "research/tattoo-long-0001-1m.png",
          capturedAt: "2026-08-11T08:30:00.000Z",
          timeframe: "1m",
          integrity: { algorithm: "SHA-256", contentDigest: "b".repeat(64) },
        },
      ],
    },
    review: {
      status: "PENDING",
    },
  };
}

describe("Atlas strategy research record contract", () => {
  it("rejects a research hypothesis that could create a decision or execution effect", () => {
    const completeHypothesis = {
      kind: "atlas.strategy-research-hypothesis" as const,
      schemaVersion: ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CONTRACT_VERSION,
      hypothesisId: "test-ema-context",
      hypothesisVersion: "0.1",
      name: "Test EMA context",
      category: "CONTEXT_FILTER_CANDIDATE" as const,
      stage: "DOCUMENTED" as const,
      source: "atlas-core-strategy" as const,
      mode: "RESEARCH" as const,
      documentedAt: "2026-08-13T10:30:00.000Z",
      scope: {
        direction: "BIDIRECTIONAL" as const,
        structuralTimeframes: ["15m" as const],
        executionTimeframes: ["1m" as const],
      },
      evidence: {
        requiredFamilies: ["EMA_CONTEXT" as const],
        documentationReferences: ["docs/test.md"],
      },
      operationalBoundary: {
        role: "CONTEXT_FILTER_ONLY" as const,
        canCreateDecisionEvidence: false,
        canApproveRisk: false,
        canCreateExecutionInstruction: false,
      },
      research: { status: "NOT_VALIDATED" as const, reason: "Research only." },
      risk: { status: "NOT_EVALUATED" as const, reason: "Research only." },
      execution: { status: "UNAVAILABLE" as const, reason: "Research only." },
    };

    expect(
      createAtlasStrategyResearchHypothesis(completeHypothesis),
    ).toMatchObject({
      mode: "RESEARCH",
      operationalBoundary: { role: "CONTEXT_FILTER_ONLY" },
    });
    expect(() =>
      createAtlasStrategyResearchHypothesis({
        ...completeHypothesis,
        operationalBoundary: {
          ...completeHypothesis.operationalBoundary,
          canCreateDecisionEvidence: true,
        },
      }),
    ).toThrow(
      "cannot create decisions, approve risk, or create execution instructions",
    );
  });

  it("accepts a Tattoo Long observation in research mode", () => {
    const record = createAtlasStrategyResearchRecord(
      completeTattooLongRecord(),
    );

    expect(record.strategy.setup).toBe("TATTOO_LONG");
    expect(record.timeframes.execution).toBe("1m");
  });

  it("rejects malformed artifact integrity without changing research scope", () => {
    const malformedArtifactRecord = {
      ...completeTattooLongRecord(),
      evidence: {
        ...completeTattooLongRecord().evidence,
        artifacts: [
          {
            ...completeTattooLongRecord().evidence.artifacts[0],
            integrity: {
              algorithm: "SHA-256" as const,
              contentDigest: "not-a-sha256-digest",
            },
          },
        ],
      },
    };

    expect(() =>
      createAtlasStrategyResearchRecord(malformedArtifactRecord),
    ).toThrow("Research artifact integrity requires a lowercase SHA-256");
  });

  it("accepts the symmetric Tattoo Short candidate", () => {
    const shortRecord = {
      ...completeTattooLongRecord(),
      recordId: "tattoo-short-research-0001",
      strategy: {
        strategyId: "atlas-core" as const,
        setup: "TATTOO_SHORT" as const,
        specificationVersion: "0.1" as const,
      },
      timeframes: { structure: "15m" as const, execution: "5m" as const },
      observations: {
        stages: ["STRUCTURE_OBSERVED", "FIRST_ENTRY_CANDIDATE"],
        stochRsiTiming: "NOT_EVALUATED" as const,
      },
      review: {
        status: "INVALIDATED" as const,
        reviewedAt: "2026-08-11T09:00:00.000Z",
        notes: "Neckline was not confirmed on a closed bar.",
      },
    };

    expect(createAtlasStrategyResearchRecord(shortRecord).review.status).toBe(
      "INVALIDATED",
    );
  });

  it("accepts a reviewed no-trade observation without entry stages", () => {
    const noTradeRecord = {
      ...completeTattooLongRecord(),
      recordId: "no-trade-research-0001",
      strategy: {
        strategyId: "atlas-core" as const,
        setup: "NO_TRADE" as const,
        specificationVersion: "0.1" as const,
      },
      observations: {
        stages: ["STRUCTURE_OBSERVED" as const],
        stochRsiTiming: "CONTRADICTING" as const,
      },
      review: {
        status: "NO_TRADE" as const,
        reviewedAt: "2026-08-11T09:15:00.000Z",
        notes: "The target zone did not offer sufficient room.",
      },
    };

    expect(
      createAtlasStrategyResearchRecord(noTradeRecord).strategy.setup,
    ).toBe("NO_TRADE");
  });

  it("accepts a pending no-trade observation before separate evidence review", () => {
    const pendingNoTradeRecord = {
      ...completeTattooLongRecord(),
      recordId: "pending-no-trade-research-0001",
      strategy: {
        strategyId: "atlas-core" as const,
        setup: "NO_TRADE" as const,
        specificationVersion: "0.1" as const,
      },
      observations: {
        stages: ["STRUCTURE_OBSERVED" as const],
        stochRsiTiming: "CONTRADICTING" as const,
      },
      review: {
        status: "PENDING" as const,
      },
    };

    expect(
      createAtlasStrategyResearchRecord(pendingNoTradeRecord).review.status,
    ).toBe("PENDING");
  });

  it("rejects a non-research operating mode", () => {
    const liveRecord = {
      ...completeTattooLongRecord(),
      mode: "LIVE" as "RESEARCH",
    };

    expect(() => createAtlasStrategyResearchRecord(liveRecord)).toThrow(
      "Strategy research records are restricted to RESEARCH mode.",
    );
  });

  it("rejects no-trade evidence that contains an entry candidate", () => {
    const malformedNoTradeRecord = {
      ...completeTattooLongRecord(),
      strategy: {
        strategyId: "atlas-core" as const,
        setup: "NO_TRADE" as const,
        specificationVersion: "0.1" as const,
      },
      review: {
        status: "NO_TRADE" as const,
        reviewedAt: "2026-08-11T09:15:00.000Z",
      },
    };

    expect(() =>
      createAtlasStrategyResearchRecord(malformedNoTradeRecord),
    ).toThrow(
      "NO_TRADE research records may not contain entry candidate stages.",
    );
  });

  it("accepts a replay report only when its summary matches each assessment", () => {
    const record = completeTattooLongRecord();
    const assessment = createAtlasCoreResearchAssessment({
      kind: "atlas-core.research-assessment",
      schemaVersion: ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION,
      assessmentId: "assessment-tattoo-long-research-0001",
      correlationId: record.correlationId,
      causationRecordId: record.recordId,
      source: "decision-engine",
      mode: "RESEARCH",
      producedAt: "2026-08-11T08:31:00.000Z",
      strategy: record.strategy,
      disposition: "AWAITING_REVIEW",
      rationale: ["The evidence is awaiting review."],
      risk: { status: "NOT_EVALUATED", reason: "Research only." },
      execution: { status: "UNAVAILABLE", reason: "Research only." },
    });

    const report = createAtlasStrategyResearchReplayReport({
      kind: "atlas.strategy-research-replay-report",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION,
      replayId: "replay-0001",
      correlationId: "replay-0001",
      source: "strategy-research-replay",
      mode: "RESEARCH",
      replayedAt: "2026-08-11T08:32:00.000Z",
      inputs: { recordIds: [record.recordId] },
      assessments: [assessment],
      summary: summarizeResearchAssessments([assessment]),
      risk: { status: "NOT_EVALUATED", reason: "Research only." },
      execution: { status: "UNAVAILABLE", reason: "Research only." },
    });

    expect(report.summary.awaitingReview).toBe(1);
  });

  it("rejects a replay report with a summary that does not match its assessments", () => {
    const record = completeTattooLongRecord();
    const assessment = createAtlasCoreResearchAssessment({
      kind: "atlas-core.research-assessment",
      schemaVersion: ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION,
      assessmentId: "assessment-tattoo-long-research-0001",
      correlationId: record.correlationId,
      causationRecordId: record.recordId,
      source: "decision-engine",
      mode: "RESEARCH",
      producedAt: "2026-08-11T08:31:00.000Z",
      strategy: record.strategy,
      disposition: "AWAITING_REVIEW",
      rationale: ["The evidence is awaiting review."],
      risk: { status: "NOT_EVALUATED", reason: "Research only." },
      execution: { status: "UNAVAILABLE", reason: "Research only." },
    });

    expect(() =>
      createAtlasStrategyResearchReplayReport({
        kind: "atlas.strategy-research-replay-report",
        schemaVersion: ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION,
        replayId: "replay-0001",
        correlationId: "replay-0001",
        source: "strategy-research-replay",
        mode: "RESEARCH",
        replayedAt: "2026-08-11T08:32:00.000Z",
        inputs: { recordIds: [record.recordId] },
        assessments: [assessment],
        summary: { ...summarizeResearchAssessments([assessment]), noTrade: 1 },
        risk: { status: "NOT_EVALUATED", reason: "Research only." },
        execution: { status: "UNAVAILABLE", reason: "Research only." },
      }),
    ).toThrow("summary.noTrade does not match the assessments.");
  });
});
