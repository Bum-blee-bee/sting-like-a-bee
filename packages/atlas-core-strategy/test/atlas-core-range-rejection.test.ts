import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
  type AtlasCoreRangeRejectionInput,
} from "@atlas/contracts";
import { evaluateAtlasCoreRangeRejection } from "@atlas/atlas-core-strategy";

function completeSupportInput(): AtlasCoreRangeRejectionInput {
  return {
    kind: "atlas-core.range-rejection-input",
    schemaVersion: ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
    observationId: "support-range-observation-0001",
    correlationId: "support-range-observation-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-13T12:00:00.000Z",
    configuration: {
      ruleVersion: "0.1",
      structuralInterval: "15m",
      minimumIndependentReferenceCount: 2,
    },
    dataQuality: {
      status: "COMPLETE",
      ageSeconds: 5,
      maximumAgeSeconds: 60,
      missingInputs: [],
    },
    zone: {
      zoneId: "support-zone-s1-and-prior-low-0001",
      definedAt: "2026-08-13T11:45:00.000Z",
      side: "SUPPORT",
      lowerBound: "75.80",
      upperBound: "76.00",
      references: [
        { kind: "R1_OR_S1", level: "75.90" },
        { kind: "PREVIOUS_DAY_EXTREME", level: "76.00" },
      ],
    },
    bar: {
      closed: true,
      high: "76.18",
      low: "75.88",
      close: "76.08",
      previousClosedRelation: "ABOVE_ZONE",
    },
  };
}

function evaluate(rangeInput: AtlasCoreRangeRejectionInput) {
  return evaluateAtlasCoreRangeRejection({
    rangeInput,
    producedAt: "2026-08-13T12:00:01.000Z",
  });
}

describe("Atlas Core Range Rejection v0.1", () => {
  it("observes a closed support rejection without creating a decision", () => {
    const assessment = evaluate(completeSupportInput());

    expect(assessment.disposition).toBe("SUPPORT_REJECTION_OBSERVED");
    expect(assessment.observation).toMatchObject({
      barClosed: true,
      side: "SUPPORT",
      touchedZone: true,
      currentRelation: "ABOVE_ZONE",
    });
    expect(assessment.operationalBoundary).toEqual({
      role: "RESEARCH_CLASSIFICATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    });
    expect(assessment.research.status).toBe("NOT_VALIDATED");
    expect(assessment.risk.status).toBe("NOT_EVALUATED");
    expect(assessment.execution.status).toBe("UNAVAILABLE");
  });

  it("observes the symmetric closed resistance rejection", () => {
    const resistanceInput = {
      ...completeSupportInput(),
      observationId: "resistance-range-observation-0001",
      correlationId: "resistance-range-observation-0001",
      zone: {
        zoneId: "resistance-zone-r1-and-prior-high-0001",
        definedAt: "2026-08-13T11:45:00.000Z",
        side: "RESISTANCE" as const,
        lowerBound: "76.00",
        upperBound: "76.20",
        references: [
          { kind: "R1_OR_S1" as const, level: "76.10" },
          { kind: "PREVIOUS_DAY_EXTREME" as const, level: "76.20" },
        ],
      },
      bar: {
        closed: true,
        high: "76.12",
        low: "75.82",
        close: "75.92",
        previousClosedRelation: "BELOW_ZONE" as const,
      },
    };

    expect(evaluate(resistanceInput).disposition).toBe(
      "RESISTANCE_REJECTION_OBSERVED",
    );
  });

  it("records a closed support failure only after a full close through", () => {
    const closeThrough = {
      ...completeSupportInput(),
      bar: {
        closed: true,
        high: "76.04",
        low: "75.62",
        close: "75.70",
        previousClosedRelation: "ABOVE_ZONE" as const,
      },
    };

    expect(evaluate(closeThrough).disposition).toBe(
      "SUPPORT_CLOSE_THROUGH_OBSERVED",
    );
  });

  it("waits for a closed bar instead of classifying an intrabar wick", () => {
    const openBar = {
      ...completeSupportInput(),
      bar: {
        ...completeSupportInput().bar,
        closed: false,
      },
    };

    expect(evaluate(openBar).disposition).toBe("AWAITING_CLOSED_BAR");
  });

  it("waits when normalized zone or candle values are unavailable", () => {
    const missing = {
      ...completeSupportInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["ZONE_DEFINITION" as const],
      },
      bar: {
        closed: true,
        high: "76.18",
        low: "75.88",
        close: "76.08",
      },
    };
    delete (missing as { zone?: unknown }).zone;

    expect(evaluate(missing).disposition).toBe("AWAITING_DATA");
  });
});
