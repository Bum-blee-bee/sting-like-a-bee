import { describe, expect, it } from "vitest";

import {
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  DECISION_CONTRACT_VERSION,
  MARKET_DATA_CONTRACT_VERSION,
  type AtlasStrategyResearchRecord,
  type MarketObservation,
  type StrategyEvidence,
} from "@atlas/contracts";
import {
  assessAtlasCoreResearchRecord,
  createReadOnlyDecisionTrace,
} from "@atlas/decision-engine";

const observation: MarketObservation = {
  kind: "market.observation",
  schemaVersion: MARKET_DATA_CONTRACT_VERSION,
  eventId: "market-event-sol-0001",
  correlationId: "simulation-sol-0001",
  source: "atlas-simulator",
  mode: "SIMULATION",
  occurredAt: "2026-08-10T09:00:00.000Z",
  ingestedAt: "2026-08-10T09:00:00.001Z",
  instrument: {
    canonicalSymbol: "SOL-USD-PERP",
    baseAsset: "SOL",
    quoteAsset: "USD",
    venue: "SIMULATOR",
    venueSymbol: "SOL",
    marketType: "PERPETUAL",
  },
  candle: {
    open: "150.000",
    high: "151.200",
    low: "149.800",
    close: "150.900",
    volume: "1245.80",
    interval: "1m",
  },
};

const bullishEvidence: StrategyEvidence = {
  kind: "strategy.evidence",
  schemaVersion: DECISION_CONTRACT_VERSION,
  evidenceId: "evidence-market-event-sol-0001",
  correlationId: observation.correlationId,
  causationEventId: observation.eventId,
  strategyId: "simulation-candle-momentum",
  strategyVersion: "v1",
  signal: "BULLISH",
  confidence: 65,
  rationale: ["Simulation test evidence."],
  producedAt: "2026-08-10T09:00:00.001Z",
};

describe("read-only Decision Engine", () => {
  it("creates a proposed decision without risk approval or execution", () => {
    const trace = createReadOnlyDecisionTrace({
      observation,
      evidence: [bullishEvidence],
      producedAt: "2026-08-10T09:00:00.002Z",
    });

    expect(trace.proposedAction).toBe("CONSIDER_LONG");
    expect(trace.risk.status).toBe("NOT_EVALUATED");
    expect(trace.execution.status).toBe("UNAVAILABLE");
  });

  it("holds when no evidence clears the confidence threshold", () => {
    const trace = createReadOnlyDecisionTrace({
      observation,
      evidence: [{ ...bullishEvidence, signal: "NEUTRAL", confidence: 55 }],
      producedAt: "2026-08-10T09:00:00.002Z",
    });

    expect(trace.proposedAction).toBe("HOLD");
  });

  it("classifies a complete reviewed Tattoo Long as research only", () => {
    const record: AtlasStrategyResearchRecord = {
      kind: "atlas.strategy-research-record",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
      recordId: "tattoo-long-0001",
      correlationId: "tattoo-long-0001",
      causationEventId: "atlas-core-context-0001",
      source: "atlas-research",
      mode: "RESEARCH",
      recordedAt: "2026-08-12T09:00:00.000Z",
      instrument: observation.instrument,
      strategy: {
        strategyId: "atlas-core",
        setup: "TATTOO_LONG",
        specificationVersion: "0.1",
      },
      timeframes: { structure: "15m", execution: "1m" },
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
            reference: "research/tattoo-long-0001.png",
          },
        ],
      },
      review: {
        status: "SUPPORTED",
        reviewedAt: "2026-08-12T09:05:00.000Z",
      },
    };

    const assessment = assessAtlasCoreResearchRecord({
      record,
      producedAt: "2026-08-12T09:06:00.000Z",
    });

    expect(assessment.disposition).toBe("RESEARCH_LONG_CANDIDATE");
    expect(assessment.risk.status).toBe("NOT_EVALUATED");
    expect(assessment.execution.status).toBe("UNAVAILABLE");
  });

  it("keeps an invalidated Tattoo Short out of a decision candidate", () => {
    const record = {
      kind: "atlas.strategy-research-record" as const,
      schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
      recordId: "tattoo-short-0001",
      correlationId: "tattoo-short-0001",
      causationEventId: "atlas-core-context-0001",
      source: "atlas-research" as const,
      mode: "RESEARCH" as const,
      recordedAt: "2026-08-12T09:00:00.000Z",
      instrument: observation.instrument,
      strategy: {
        strategyId: "atlas-core" as const,
        setup: "TATTOO_SHORT" as const,
        specificationVersion: "0.1" as const,
      },
      timeframes: { structure: "15m" as const, execution: "5m" as const },
      observations: {
        stages: ["STRUCTURE_OBSERVED" as const],
        stochRsiTiming: "CONTRADICTING" as const,
      },
      evidence: {
        contextSnapshotIds: ["atlas-core-context-0001"],
        artifacts: [
          {
            kind: "CHART_SCREENSHOT" as const,
            reference: "research/tattoo-short-0001.png",
          },
        ],
      },
      review: {
        status: "INVALIDATED" as const,
        reviewedAt: "2026-08-12T09:05:00.000Z",
      },
    };

    expect(
      assessAtlasCoreResearchRecord({
        record,
        producedAt: "2026-08-12T09:06:00.000Z",
      }).disposition,
    ).toBe("SETUP_INVALIDATED");
  });
});
