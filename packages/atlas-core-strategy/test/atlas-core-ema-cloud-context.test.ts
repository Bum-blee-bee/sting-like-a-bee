import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
  type AtlasCoreEmaCloudContextInput,
} from "@atlas/contracts";
import { evaluateAtlasCoreEmaCloudContext } from "@atlas/atlas-core-strategy";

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

function evaluate(contextInput: AtlasCoreEmaCloudContextInput) {
  return evaluateAtlasCoreEmaCloudContext({
    contextInput,
    producedAt: "2026-08-13T13:00:01.000Z",
  });
}

describe("Atlas Core EMA/Cloud Context v0.1", () => {
  it("records a closed relation above the cloud as contextual research only", () => {
    const assessment = evaluate(completeInput());

    expect(assessment.disposition).toBe("CLOSED_ABOVE_CLOUD");
    expect(assessment.observation).toEqual({
      barClosed: true,
      closeVsCloud: "ABOVE_CLOUD",
      closeVsEma50: "ABOVE",
      closeVsEma200: "ABOVE",
      fastPairRelation: "ABOVE",
      baselinePairRelation: "ABOVE",
    });
    expect(assessment.operationalBoundary).toEqual({
      role: "CONTEXT_OBSERVATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    });
    expect(assessment.research.status).toBe("NOT_VALIDATED");
    expect(assessment.risk.status).toBe("NOT_EVALUATED");
    expect(assessment.execution.status).toBe("UNAVAILABLE");
  });

  it("records a closed relation within the 50-cloud without inferring direction", () => {
    const withinCloud = {
      ...completeInput(),
      bar: { ...completeInput().bar, close: "76.000" },
    };

    expect(evaluate(withinCloud).disposition).toBe("CLOSED_WITHIN_CLOUD");
  });

  it("records a closed relation below the cloud without creating a short instruction", () => {
    const belowCloud = {
      ...completeInput(),
      bar: {
        ...completeInput().bar,
        close: "75.700",
        ema5: "75.800",
        ema13: "75.900",
        ema200: "76.200",
      },
    };
    const assessment = evaluate(belowCloud);

    expect(assessment.disposition).toBe("CLOSED_BELOW_CLOUD");
    expect(assessment.observation).toMatchObject({
      closeVsCloud: "BELOW_CLOUD",
      closeVsEma50: "BELOW",
      closeVsEma200: "BELOW",
      fastPairRelation: "BELOW",
      baselinePairRelation: "BELOW",
    });
    expect(assessment).not.toHaveProperty("proposedAction");
    expect(assessment).not.toHaveProperty("pnl");
  });

  it("waits for a closed bar instead of retaining an intrabar relation", () => {
    const openBar = {
      ...completeInput(),
      bar: { ...completeInput().bar, closed: false },
    };

    expect(evaluate(openBar).disposition).toBe("AWAITING_CLOSED_BAR");
  });

  it("waits when EMA/cloud values are missing or stale", () => {
    const missing = {
      ...completeInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["CLOUD_UPPER" as const],
      },
      bar: { ...completeInput().bar, cloudUpper: undefined },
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

    expect(evaluate(missing).disposition).toBe("AWAITING_DATA");
    expect(evaluate(stale).disposition).toBe("AWAITING_DATA");
  });
});
