import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
  createAtlasCoreAvwapContextAssessment,
  createAtlasCoreAvwapContextInput,
  type AtlasCoreAvwapContextInput,
} from "@atlas/contracts";

function completeInput(): AtlasCoreAvwapContextInput {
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

describe("Atlas Core AVWAP Context contract", () => {
  it("accepts the sole Daily HLC3 15-minute research configuration", () => {
    const input = createAtlasCoreAvwapContextInput(completeInput());

    expect(input.configuration).toEqual({
      contextVersion: "0.1",
      anchor: "DAY",
      source: "HLC3",
      interval: "15m",
    });
  });

  it("requires missing-input declarations to match the absent source values", () => {
    const incomplete = {
      ...completeInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["CLOSE" as const],
      },
      bar: {
        closed: true,
        primaryAvwap: "76.100",
      },
    };

    expect(createAtlasCoreAvwapContextInput(incomplete)).toEqual(incomplete);
  });

  it("rejects a declaration that misrepresents missing AVWAP inputs", () => {
    const inconsistent = {
      ...completeInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["CLOSE" as const],
      },
      bar: {
        closed: true,
      },
    };

    expect(() => createAtlasCoreAvwapContextInput(inconsistent)).toThrow(
      "AVWAP context missing-input declarations must match absent bar values.",
    );
  });

  it("rejects an assessment that attempts to confer execution authority", () => {
    expect(() =>
      createAtlasCoreAvwapContextAssessment({
        kind: "atlas-core.avwap-context-assessment",
        schemaVersion: ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
        assessmentId: "daily-avwap-assessment-0001",
        correlationId: "daily-avwap-observation-0001",
        causationObservationId: "daily-avwap-observation-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        producedAt: "2026-08-13T11:00:01.000Z",
        configuration: completeInput().configuration,
        observation: {
          barClosed: true,
          currentRelation: "ABOVE",
          previousClosedRelation: "BELOW",
        },
        disposition: "TRANSITIONED_ABOVE",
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
      "AVWAP context assessments cannot create decisions, approve risk, or create execution instructions.",
    );
  });
});
