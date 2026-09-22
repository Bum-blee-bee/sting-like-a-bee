import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
  createAtlasCoreRangeRejectionAssessment,
  createAtlasCoreRangeRejectionInput,
  type AtlasCoreRangeRejectionInput,
} from "@atlas/contracts";

function completeInput(): AtlasCoreRangeRejectionInput {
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

describe("Atlas Core Range Rejection contract", () => {
  it("accepts a two-reference support zone with closed-bar facts", () => {
    const input = createAtlasCoreRangeRejectionInput(completeInput());

    expect(input.zone).toMatchObject({
      side: "SUPPORT",
      references: [
        { kind: "R1_OR_S1", level: "75.90" },
        { kind: "PREVIOUS_DAY_EXTREME", level: "76.00" },
      ],
    });
  });

  it("rejects a zone that is backed by only one reference kind", () => {
    const unsupportedZone = {
      ...completeInput(),
      zone: {
        ...completeInput().zone,
        references: [{ kind: "R1_OR_S1" as const, level: "75.90" }],
      },
    };

    expect(() => createAtlasCoreRangeRejectionInput(unsupportedZone)).toThrow(
      "A Range Rejection zone requires two independent reference kinds.",
    );
  });

  it("rejects an inverted zone", () => {
    const invertedZone = {
      ...completeInput(),
      zone: {
        ...completeInput().zone,
        lowerBound: "76.10",
        upperBound: "76.00",
      },
    };

    expect(() => createAtlasCoreRangeRejectionInput(invertedZone)).toThrow(
      "zone.lowerBound must not exceed zone.upperBound.",
    );
  });

  it("rejects a zone selected only after its observed bar", () => {
    const postHocZone = {
      ...completeInput(),
      zone: {
        ...completeInput().zone,
        definedAt: "2026-08-13T12:00:01.000Z",
      },
    };

    expect(() => createAtlasCoreRangeRejectionInput(postHocZone)).toThrow(
      "zone.definedAt must not be later than observedAt.",
    );
  });

  it("rejects a reference level outside its declared zone", () => {
    const outOfBoundsReference = {
      ...completeInput(),
      zone: {
        ...completeInput().zone,
        references: [
          { kind: "R1_OR_S1" as const, level: "75.90" },
          { kind: "PREVIOUS_DAY_EXTREME" as const, level: "76.01" },
        ],
      },
    };

    expect(() =>
      createAtlasCoreRangeRejectionInput(outOfBoundsReference),
    ).toThrow(
      "Every Range Rejection reference level must be within its zone bounds.",
    );
  });

  it("rejects an assessment that attempts to confer a decision capability", () => {
    expect(() =>
      createAtlasCoreRangeRejectionAssessment({
        kind: "atlas-core.range-rejection-assessment",
        schemaVersion: ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
        assessmentId: "support-range-assessment-0001",
        correlationId: "support-range-observation-0001",
        causationObservationId: "support-range-observation-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        producedAt: "2026-08-13T12:00:01.000Z",
        configuration: completeInput().configuration,
        observation: {
          barClosed: true,
          zoneId: "support-zone-s1-and-prior-low-0001",
          side: "SUPPORT",
          touchedZone: true,
          currentRelation: "ABOVE_ZONE",
          previousClosedRelation: "BELOW_ZONE",
        },
        disposition: "SUPPORT_REJECTION_OBSERVED",
        rationale: ["Research-only fixture."],
        operationalBoundary: {
          role: "RESEARCH_CLASSIFICATION_ONLY",
          canCreateDecisionEvidence: true,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: { status: "NOT_VALIDATED", reason: "Fixture only." },
        risk: { status: "NOT_EVALUATED", reason: "Not evaluated." },
        execution: { status: "UNAVAILABLE", reason: "Unavailable." },
      }),
    ).toThrow(
      "Range Rejection assessments cannot create decisions, approve risk, or create execution instructions.",
    );
  });
});
