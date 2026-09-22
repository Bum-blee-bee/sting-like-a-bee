import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
  createAtlasCoreStochRsiContextAssessment,
  createAtlasCoreStochRsiContextInput,
  type AtlasCoreStochRsiContextInput,
} from "@atlas/contracts";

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

describe("Atlas Core Stoch RSI Context contract", () => {
  it("accepts the sole founder-approved Stoch RSI configuration", () => {
    const input = createAtlasCoreStochRsiContextInput(completeInput());

    expect(input.configuration).toMatchObject({
      interval: "1m",
      source: "CLOSE",
      rsiPeriod: 14,
      stochasticPeriod: 14,
      kSmoothingPeriod: 3,
      dSmoothingPeriod: 3,
      lowerZoneThreshold: 20,
      upperZoneThreshold: 80,
    });
  });

  it("accepts only 1m, 5m, and 15m closed-bar observation intervals", () => {
    const fiveMinute = {
      ...completeInput(),
      configuration: {
        ...completeInput().configuration,
        interval: "5m" as const,
      },
    };
    const fifteenMinute = {
      ...completeInput(),
      configuration: {
        ...completeInput().configuration,
        interval: "15m" as const,
      },
    };

    expect(createAtlasCoreStochRsiContextInput(fiveMinute)).toEqual(fiveMinute);
    expect(createAtlasCoreStochRsiContextInput(fifteenMinute)).toEqual(
      fifteenMinute,
    );
  });

  it("requires missing-input declarations to match absent K and D values", () => {
    const missingK = {
      ...completeInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["K" as const],
      },
      bar: { ...completeInput().bar, k: undefined },
    };

    expect(createAtlasCoreStochRsiContextInput(missingK)).toEqual(missingK);
  });

  it("rejects oscillator values outside the 0-to-100 range", () => {
    const invalidK = {
      ...completeInput(),
      bar: { ...completeInput().bar, k: "100.001" },
    };

    expect(() => createAtlasCoreStochRsiContextInput(invalidK)).toThrow(
      "bar.k must be between 0 and 100.",
    );
  });

  it("rejects an assessment that attempts to confer execution authority", () => {
    expect(() =>
      createAtlasCoreStochRsiContextAssessment({
        kind: "atlas-core.stoch-rsi-context-assessment",
        schemaVersion: ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
        assessmentId: "stoch-rsi-assessment-0001",
        correlationId: "stoch-rsi-observation-0001",
        causationObservationId: "stoch-rsi-observation-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        producedAt: "2026-08-13T13:05:01.000Z",
        configuration: completeInput().configuration,
        observation: {
          barClosed: true,
          kZone: "LOWER",
          dZone: "LOWER",
          currentRelation: "K_ABOVE_D",
          cross: "K_CROSSED_ABOVE_D",
        },
        disposition: "CLOSED_K_LOWER_ZONE",
        rationale: ["Research-only fixture."],
        operationalBoundary: {
          role: "CONTEXT_OBSERVATION_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: true,
        },
        research: { status: "NOT_VALIDATED", reason: "Fixture only." },
        risk: { status: "NOT_EVALUATED", reason: "Not evaluated." },
        execution: { status: "UNAVAILABLE", reason: "Unavailable." },
      }),
    ).toThrow(
      "Stoch RSI context assessments cannot create decisions, approve risk, or create execution instructions.",
    );
  });
});
