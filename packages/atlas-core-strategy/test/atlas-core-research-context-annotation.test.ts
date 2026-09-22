import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
  type AtlasCoreResearchContextAnnotationInput,
  type AtlasCoreResearchContextAssemblyInput,
} from "@atlas/contracts";
import {
  annotateAtlasCoreResearchContextAssembly,
  assembleAtlasCoreResearchContexts,
  createAtlasCoreResearchContextAssemblyDigest,
} from "@atlas/atlas-core-strategy";

function completeAssemblyInput(): AtlasCoreResearchContextAssemblyInput {
  return {
    kind: "atlas-core.research-context-assembly-input",
    schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
    assemblyId: "research-context-assembly-0001",
    correlationId: "research-context-assembly-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-13T13:05:05.000Z",
    configuration: {
      assemblyVersion: "0.1",
      structuralInterval: "15m",
      maximumContextAgeSeconds: 900,
      requiredContextFamilies: [
        "DAILY_AVWAP",
        "RANGE_REJECTION",
        "EMA_CLOUD",
        "STOCH_RSI",
      ],
    },
    subject: {
      researchRecordId: "tattoo-research-record-0001",
      assessmentKind: "atlas-core.tattoo-rule-assessment",
      assessmentId: "tattoo-assessment-0001",
      structuralInterval: "15m",
    },
    contextReferences: [
      {
        family: "DAILY_AVWAP",
        inputId: "avwap-input-0001",
        assessmentId: "avwap-assessment-0001",
        observedAt: "2026-08-13T13:00:00.000Z",
        interval: "15m",
        availability: "AVAILABLE",
      },
      {
        family: "RANGE_REJECTION",
        inputId: "range-input-0001",
        assessmentId: "range-assessment-0001",
        observedAt: "2026-08-13T13:00:00.000Z",
        interval: "15m",
        availability: "AVAILABLE",
      },
      {
        family: "EMA_CLOUD",
        inputId: "ema-input-0001",
        assessmentId: "ema-assessment-0001",
        observedAt: "2026-08-13T13:00:00.000Z",
        interval: "15m",
        availability: "AVAILABLE",
      },
      {
        family: "STOCH_RSI",
        inputId: "stoch-input-0001",
        assessmentId: "stoch-assessment-0001",
        observedAt: "2026-08-13T13:05:00.000Z",
        interval: "1m",
        availability: "AVAILABLE",
      },
    ],
  };
}

function completeAnnotationInput(): {
  readonly assembly: ReturnType<typeof assembleAtlasCoreResearchContexts>;
  readonly annotationInput: AtlasCoreResearchContextAnnotationInput;
} {
  const assembly = assembleAtlasCoreResearchContexts({
    assemblyInput: completeAssemblyInput(),
    producedAt: "2026-08-13T13:05:05.000Z",
  });

  return {
    assembly,
    annotationInput: {
      kind: "atlas-core.research-context-annotation-input",
      schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
      annotationId: "research-context-annotation-0001",
      correlationId: assembly.correlationId,
      source: "atlas-research-review",
      mode: "RESEARCH",
      recordedAt: "2026-08-13T13:05:10.000Z",
      reviewer: {
        reviewerId: "research-reviewer-0001",
        role: "RESEARCH_REVIEWER",
      },
      frozenAssembly: {
        assemblyId: assembly.assemblyId,
        causationContextSnapshotId: assembly.causationContextSnapshotId,
        producedAt: assembly.producedAt,
        contentDigest: createAtlasCoreResearchContextAssemblyDigest(assembly),
        disposition: "COMPLETE_FOR_RESEARCH_REVIEW",
        subject: {
          researchRecordId: assembly.subject.researchRecordId,
          assessmentId: assembly.subject.assessmentId,
          structuralInterval: "15m",
        },
      },
      facts: assembly.contextReferences.map((reference) => ({
        factId: `reference-identity-${reference.family.toLowerCase()}`,
        kind: "REFERENCE_IDENTITY_CONFIRMED" as const,
        context: {
          family: reference.family,
          inputId: reference.inputId,
          assessmentId: reference.assessmentId,
          observedAt: reference.observedAt,
          interval: reference.interval,
        },
      })),
    },
  };
}

describe("Atlas Core Research Context Annotation v0.1", () => {
  it("binds fact-only references to the exact frozen assembly digest", () => {
    const { assembly, annotationInput } = completeAnnotationInput();
    const annotation = annotateAtlasCoreResearchContextAssembly({
      assembly,
      annotationInput,
    });

    expect(annotation.recordingState).toBe("FACTS_RECORDED");
    expect(annotation.frozenAssembly.contentDigest).toBe(
      createAtlasCoreResearchContextAssemblyDigest(assembly),
    );
    expect(annotation).not.toHaveProperty("proposedAction");
    expect(annotation).not.toHaveProperty("signal");
    expect(annotation).not.toHaveProperty("pnl");
  });

  it("rejects an annotation whose frozen assembly digest does not match", () => {
    const { assembly, annotationInput } = completeAnnotationInput();

    expect(() =>
      annotateAtlasCoreResearchContextAssembly({
        assembly,
        annotationInput: {
          ...annotationInput,
          frozenAssembly: {
            ...annotationInput.frozenAssembly,
            contentDigest: "b".repeat(64),
          },
        },
      }),
    ).toThrow(
      "Research context annotation frozen assembly digest must match the supplied assembly.",
    );
  });

  it("creates the same digest when object property order differs", () => {
    const { assembly } = completeAnnotationInput();
    const reorderedAssembly = Object.fromEntries(
      Object.entries(assembly).reverse(),
    ) as typeof assembly;

    expect(
      createAtlasCoreResearchContextAssemblyDigest(reorderedAssembly),
    ).toBe(createAtlasCoreResearchContextAssemblyDigest(assembly));
  });
});
