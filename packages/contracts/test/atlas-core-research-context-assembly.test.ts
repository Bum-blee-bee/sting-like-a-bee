import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
  createAtlasCoreResearchContextAssembly,
  createAtlasCoreResearchContextAssemblyInput,
  type AtlasCoreResearchContextAssemblyInput,
} from "@atlas/contracts";

function completeInput(): AtlasCoreResearchContextAssemblyInput {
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

describe("Atlas Core Research Context Assembly contract", () => {
  it("accepts independent AVWAP, range, EMA/cloud, and Stoch RSI references", () => {
    const input = createAtlasCoreResearchContextAssemblyInput(completeInput());

    expect(
      input.contextReferences.map((reference) => reference.family),
    ).toEqual(["DAILY_AVWAP", "RANGE_REJECTION", "EMA_CLOUD", "STOCH_RSI"]);
  });

  it("allows Stoch RSI to retain its independent 1m, 5m, or 15m observation interval", () => {
    const fiveMinute = {
      ...completeInput(),
      contextReferences: completeInput().contextReferences.map((reference) =>
        reference.family === "STOCH_RSI"
          ? { ...reference, interval: "5m" as const }
          : reference,
      ),
    };

    expect(createAtlasCoreResearchContextAssemblyInput(fiveMinute)).toEqual(
      fiveMinute,
    );
  });

  it("rejects duplicate references to a context family", () => {
    const duplicateFamily = {
      ...completeInput(),
      contextReferences: [
        ...completeInput().contextReferences,
        {
          ...completeInput().contextReferences[0],
          inputId: "duplicate-avwap-input-0001",
          assessmentId: "duplicate-avwap-assessment-0001",
        },
      ],
    };

    expect(() =>
      createAtlasCoreResearchContextAssemblyInput(duplicateFamily),
    ).toThrow("contextReferences must not contain duplicate context families.");
  });

  it("rejects an interval that changes a fixed contextual protocol", () => {
    const invalidAvwapInterval = {
      ...completeInput(),
      contextReferences: completeInput().contextReferences.map((reference) =>
        reference.family === "DAILY_AVWAP"
          ? { ...reference, interval: "5m" as const }
          : reference,
      ),
    };

    expect(() =>
      createAtlasCoreResearchContextAssemblyInput(invalidAvwapInterval),
    ).toThrow(
      "contextReferences.interval is not permitted for DAILY_AVWAP in Research Context Assembly v0.1.",
    );
  });

  it("rejects a completeness record that attempts to create a research verdict", () => {
    expect(() =>
      createAtlasCoreResearchContextAssembly({
        kind: "atlas-core.research-context-assembly",
        schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
        assemblyId: "research-context-assembly-0001",
        correlationId: "research-context-assembly-0001",
        causationContextSnapshotId: "atlas-core-context-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        producedAt: "2026-08-13T13:05:05.000Z",
        configuration: completeInput().configuration,
        subject: completeInput().subject,
        contextReferences: completeInput().contextReferences,
        coverage: {
          availableRequiredFamilies: [
            "DAILY_AVWAP",
            "RANGE_REJECTION",
            "EMA_CLOUD",
            "STOCH_RSI",
          ],
          awaitingRequiredFamilies: [],
        },
        disposition: "COMPLETE_FOR_RESEARCH_REVIEW",
        rationale: ["Fixture only."],
        operationalBoundary: {
          role: "CONTEXT_ASSEMBLY_ONLY",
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
      "Research context assemblies cannot create decision evidence, research verdicts, risk approvals, or execution instructions.",
    );
  });
});
