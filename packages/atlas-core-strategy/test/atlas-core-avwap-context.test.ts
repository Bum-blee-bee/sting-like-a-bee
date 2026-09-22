import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
  type AtlasCoreAvwapContextInput,
} from "@atlas/contracts";
import { evaluateAtlasCoreAvwapContext } from "@atlas/atlas-core-strategy";

function completeAvwapInput(): AtlasCoreAvwapContextInput {
  return {
    kind: "atlas-core.avwap-context-input",
    schemaVersion: ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
    observationId: "daily-avwap-observation-0001",
    correlationId: "daily-avwap-observation-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-13T11:00:00.000Z",
    configuration: {
      contextVersion: "0.1",
      anchor: "DAY",
      source: "HLC3",
      interval: "15m",
    },
    dataQuality: {
      status: "COMPLETE",
      ageSeconds: 5,
      maximumAgeSeconds: 60,
      missingInputs: [],
    },
    bar: {
      closed: true,
      close: "76.250",
      primaryAvwap: "76.100",
      previousClosedRelation: "BELOW",
    },
  };
}

function evaluate(contextInput: AtlasCoreAvwapContextInput) {
  return evaluateAtlasCoreAvwapContext({
    contextInput,
    producedAt: "2026-08-13T11:00:01.000Z",
  });
}

describe("Atlas Core Daily AVWAP Context v0.1", () => {
  it("records a closed transition above as contextual research only", () => {
    const assessment = evaluate(completeAvwapInput());

    expect(assessment.disposition).toBe("TRANSITIONED_ABOVE");
    expect(assessment.observation).toEqual({
      barClosed: true,
      currentRelation: "ABOVE",
      previousClosedRelation: "BELOW",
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

  it("does not retain an open-bar relation as a closed observation", () => {
    const openBar = {
      ...completeAvwapInput(),
      bar: {
        ...completeAvwapInput().bar,
        closed: false,
      },
    };

    expect(evaluate(openBar).disposition).toBe("AWAITING_CLOSED_BAR");
  });

  it("waits when AVWAP inputs are missing or stale", () => {
    const missing = {
      ...completeAvwapInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["PRIMARY_AVWAP" as const],
      },
      bar: {
        closed: true,
        close: "76.250",
      },
    };
    const stale = {
      ...completeAvwapInput(),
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

  it("records a closed relation without inferring a transition", () => {
    const stableBelow = {
      ...completeAvwapInput(),
      bar: {
        closed: true,
        close: "76.000",
        primaryAvwap: "76.100",
        previousClosedRelation: "BELOW" as const,
      },
    };

    expect(evaluate(stableBelow).disposition).toBe("CLOSED_BELOW");
  });

  it("rejects any unsupported anchor, source, or timeframe", () => {
    const unsupportedAnchor = {
      ...completeAvwapInput(),
      configuration: {
        ...completeAvwapInput().configuration,
        anchor: "WEEK" as "DAY",
      },
    };

    expect(() => evaluate(unsupportedAnchor)).toThrow(
      "Atlas Core AVWAP Context v0.1 supports only Daily HLC3 AVWAP on 15-minute bars.",
    );
  });
});
