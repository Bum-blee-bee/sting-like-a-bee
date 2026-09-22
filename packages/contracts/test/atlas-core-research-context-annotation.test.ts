import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
  createAtlasCoreResearchContextAnnotation,
  createAtlasCoreResearchContextAnnotationInput,
  type AtlasCoreResearchContextAnnotationInput,
} from "@atlas/contracts";

function completeInput(): AtlasCoreResearchContextAnnotationInput {
  return {
    kind: "atlas-core.research-context-annotation-input",
    schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
    annotationId: "research-context-annotation-0001",
    correlationId: "research-context-assembly-0001",
    source: "atlas-research-review",
    mode: "RESEARCH",
    recordedAt: "2026-08-13T13:05:10.000Z",
    reviewer: {
      reviewerId: "research-reviewer-0001",
      role: "RESEARCH_REVIEWER",
    },
    frozenAssembly: {
      assemblyId: "research-context-assembly-0001",
      causationContextSnapshotId: "atlas-core-context-0001",
      producedAt: "2026-08-13T13:05:05.000Z",
      contentDigest: "a".repeat(64),
      disposition: "COMPLETE_FOR_RESEARCH_REVIEW",
      subject: {
        researchRecordId: "tattoo-research-record-0001",
        assessmentId: "tattoo-assessment-0001",
        structuralInterval: "15m",
      },
    },
    facts: ["DAILY_AVWAP", "RANGE_REJECTION", "EMA_CLOUD", "STOCH_RSI"].map(
      (family, index) => ({
        factId: `reference-identity-${index + 1}`,
        kind: "REFERENCE_IDENTITY_CONFIRMED" as const,
        context: {
          family,
          inputId: `${family.toLowerCase()}-input-0001`,
          assessmentId: `${family.toLowerCase()}-assessment-0001`,
          observedAt: "2026-08-13T13:00:00.000Z",
          interval: family === "STOCH_RSI" ? ("1m" as const) : ("15m" as const),
        },
      }),
    ),
  };
}

describe("Atlas Core Research Context Annotation contract", () => {
  it("accepts only structured fact references for a complete frozen assembly", () => {
    const input =
      createAtlasCoreResearchContextAnnotationInput(completeInput());

    expect(input.facts).toHaveLength(4);
    expect(input.facts.map((fact) => fact.context.family)).toEqual([
      "DAILY_AVWAP",
      "RANGE_REJECTION",
      "EMA_CLOUD",
      "STOCH_RSI",
    ]);
  });

  it("rejects an annotation before its referenced assembly was frozen", () => {
    expect(() =>
      createAtlasCoreResearchContextAnnotationInput({
        ...completeInput(),
        recordedAt: "2026-08-13T13:05:04.000Z",
      }),
    ).toThrow(
      "Research context annotation recordedAt must not precede its frozen assembly.",
    );
  });

  it("rejects a record that attempts to create a research verdict", () => {
    const input = completeInput();

    expect(() =>
      createAtlasCoreResearchContextAnnotation({
        kind: "atlas-core.research-context-annotation",
        schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
        annotationId: input.annotationId,
        correlationId: input.correlationId,
        source: input.source,
        mode: input.mode,
        recordedAt: input.recordedAt,
        reviewer: input.reviewer,
        frozenAssembly: input.frozenAssembly,
        facts: input.facts,
        recordingState: "FACTS_RECORDED",
        rationale: ["Fixture only."],
        operationalBoundary: {
          role: "FACT_ONLY_CONTEXT_ANNOTATION",
          canCreateDecisionEvidence: false,
          canCreateResearchVerdict: true,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: { status: "NOT_VALIDATED", reason: "Fixture only." },
        risk: { status: "NOT_EVALUATED", reason: "Not evaluated." },
        execution: { status: "UNAVAILABLE", reason: "Unavailable." },
      }),
    ).toThrow(
      "Research context annotations cannot create decision evidence, research verdicts, risk approvals, or execution instructions.",
    );
  });
});
