import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
  type AtlasCoreStochRsiContextInput,
} from "@atlas/contracts";
import { evaluateAtlasCoreStochRsiContext } from "@atlas/atlas-core-strategy";

function completeInput(): AtlasCoreStochRsiContextInput {
  return {
    kind: "atlas-core.stoch-rsi-context-input",
    schemaVersion: ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
    observationId: "stoch-rsi-observation-0001",
    correlationId: "stoch-rsi-observation-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-13T13:05:00.000Z",
    configuration: {
      contextVersion: "0.1",
      interval: "1m",
      source: "CLOSE",
      rsiPeriod: 14,
      stochasticPeriod: 14,
      kSmoothingPeriod: 3,
      dSmoothingPeriod: 3,
      smoothing: "SMA",
      lowerZoneThreshold: 20,
      upperZoneThreshold: 80,
      calculation: "TRADINGVIEW_STOCH_RSI_RSI_STOCH_SMA",
    },
    dataQuality: {
      status: "COMPLETE",
      ageSeconds: 5,
      maximumAgeSeconds: 60,
      missingInputs: [],
    },
    bar: {
      closed: true,
      k: "18.000",
      d: "15.000",
      previousK: "12.000",
      previousD: "14.000",
    },
  };
}

function evaluate(contextInput: AtlasCoreStochRsiContextInput) {
  return evaluateAtlasCoreStochRsiContext({
    contextInput,
    producedAt: "2026-08-13T13:05:01.000Z",
  });
}

describe("Atlas Core Stoch RSI Context v0.1", () => {
  it("records a lower-zone K/D cross as research context only", () => {
    const assessment = evaluate(completeInput());

    expect(assessment.disposition).toBe("CLOSED_K_LOWER_ZONE");
    expect(assessment.observation).toEqual({
      barClosed: true,
      kZone: "LOWER",
      dZone: "LOWER",
      currentRelation: "K_ABOVE_D",
      cross: "K_CROSSED_ABOVE_D",
    });
    expect(assessment.operationalBoundary).toEqual({
      role: "CONTEXT_OBSERVATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("records an upper-zone cross without treating it as a short instruction", () => {
    const upperZone = {
      ...completeInput(),
      configuration: {
        ...completeInput().configuration,
        interval: "5m" as const,
      },
      bar: {
        ...completeInput().bar,
        k: "82.000",
        d: "85.000",
        previousK: "88.000",
        previousD: "87.000",
      },
    };
    const assessment = evaluate(upperZone);

    expect(assessment.disposition).toBe("CLOSED_K_UPPER_ZONE");
    expect(assessment.observation).toMatchObject({
      kZone: "UPPER",
      dZone: "UPPER",
      currentRelation: "K_BELOW_D",
      cross: "K_CROSSED_BELOW_D",
    });
    expect(assessment).not.toHaveProperty("proposedAction");
  });

  it("marks a relationship without prior values as not observed rather than inventing a cross", () => {
    const noPriorPair = {
      ...completeInput(),
      bar: {
        ...completeInput().bar,
        previousK: undefined,
        previousD: undefined,
      },
    };

    expect(evaluate(noPriorPair).observation.cross).toBe("NOT_OBSERVED");
  });

  it("waits for a closed bar or complete timely values", () => {
    const openBar = {
      ...completeInput(),
      bar: { ...completeInput().bar, closed: false },
    };
    const stale = {
      ...completeInput(),
      dataQuality: {
        status: "STALE" as const,
        ageSeconds: 61,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
    };

    expect(evaluate(openBar).disposition).toBe("AWAITING_CLOSED_BAR");
    expect(evaluate(stale).disposition).toBe("AWAITING_DATA");
  });
});
