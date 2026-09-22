import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
  createAtlasCoreEmaCloudContextAssessment,
  createAtlasCoreEmaCloudContextInput,
  type AtlasCoreEmaCloudContextInput,
} from "@atlas/contracts";

function completeInput(): AtlasCoreEmaCloudContextInput {
  return {
    kind: "atlas-core.ema-cloud-context-input",
    schemaVersion: ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
    observationId: "ema-cloud-observation-0001",
    correlationId: "ema-cloud-observation-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-13T13:00:00.000Z",
    configuration: {
      contextVersion: "0.1",
      interval: "15m",
      fastEmaPeriod: 5,
      signalEmaPeriod: 13,
      cloudCenterEmaPeriod: 50,
      baselineEmaPeriod: 200,
      cloudVolatilityPeriod: 100,
      cloudWidthDivisor: 4,
      cloudCalculation: "PINE_TA_STDEV_CLOSE_DIV_4",
    },
    dataQuality: {
      status: "COMPLETE",
      ageSeconds: 5,
      maximumAgeSeconds: 60,
      missingInputs: [],
    },
    bar: {
      closed: true,
      close: "76.300",
      ema5: "76.250",
      ema13: "76.200",
      ema50: "76.000",
      ema200: "75.800",
      cloudUpper: "76.100",
      cloudLower: "75.900",
    },
  };
}

describe("Atlas Core EMA/Cloud Context contract", () => {
  it("accepts the sole 15-minute EMA and symmetric 50-cloud configuration", () => {
    const input = createAtlasCoreEmaCloudContextInput(completeInput());

    expect(input.configuration).toMatchObject({
      interval: "15m",
      fastEmaPeriod: 5,
      signalEmaPeriod: 13,
      cloudCenterEmaPeriod: 50,
      baselineEmaPeriod: 200,
      cloudVolatilityPeriod: 100,
      cloudWidthDivisor: 4,
    });
  });

  it("rejects asymmetric 50-cloud bounds", () => {
    const asymmetricCloud = {
      ...completeInput(),
      bar: { ...completeInput().bar, cloudUpper: "76.120" },
    };

    expect(() => createAtlasCoreEmaCloudContextInput(asymmetricCloud)).toThrow(
      "EMA 50 cloud bounds must be symmetric around bar.ema50.",
    );
  });

  it("requires missing-input declarations to match the absent EMA values", () => {
    const incomplete = {
      ...completeInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["EMA_200" as const],
      },
      bar: {
        ...completeInput().bar,
        ema200: undefined,
      },
    };

    expect(createAtlasCoreEmaCloudContextInput(incomplete)).toEqual(incomplete);
  });

  it("rejects an assessment that attempts to confer execution authority", () => {
    expect(() =>
      createAtlasCoreEmaCloudContextAssessment({
        kind: "atlas-core.ema-cloud-context-assessment",
        schemaVersion: ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
        assessmentId: "ema-cloud-assessment-0001",
        correlationId: "ema-cloud-observation-0001",
        causationObservationId: "ema-cloud-observation-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        producedAt: "2026-08-13T13:00:01.000Z",
        configuration: completeInput().configuration,
        observation: {
          barClosed: true,
          closeVsCloud: "ABOVE_CLOUD",
          closeVsEma50: "ABOVE",
          closeVsEma200: "ABOVE",
          fastPairRelation: "ABOVE",
          baselinePairRelation: "ABOVE",
        },
        disposition: "CLOSED_ABOVE_CLOUD",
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
      "EMA/cloud context assessments cannot create decisions, approve risk, or create execution instructions.",
    );
  });
});
