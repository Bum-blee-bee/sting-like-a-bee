import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
  type AtlasCoreResearchContextAssemblyInput,
} from "@atlas/contracts";
import { assembleAtlasCoreResearchContexts } from "@atlas/atlas-core-strategy";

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

function assemble(assemblyInput: AtlasCoreResearchContextAssemblyInput) {
  return assembleAtlasCoreResearchContexts({
    assemblyInput,
    producedAt: "2026-08-13T13:05:05.000Z",
  });
}

describe("Atlas Core Research Context Assembly v0.1", () => {
  it("records complete coverage without interpreting any underlying context", () => {
    const assembly = assemble(completeInput());

    expect(assembly.disposition).toBe("COMPLETE_FOR_RESEARCH_REVIEW");
    expect(assembly.coverage).toEqual({
      availableRequiredFamilies: [
        "DAILY_AVWAP",
        "RANGE_REJECTION",
        "EMA_CLOUD",
        "STOCH_RSI",
      ],
      awaitingRequiredFamilies: [],
    });
    expect(assembly.contextReferences).toEqual(
      completeInput().contextReferences,
    );
    expect(assembly).not.toHaveProperty("proposedAction");
    expect(assembly).not.toHaveProperty("signal");
    expect(assembly).not.toHaveProperty("pnl");
  });

  it("blocks research-review completeness when a required context is awaiting a closed bar", () => {
    const awaitingStoch = {
      ...completeInput(),
      contextReferences: completeInput().contextReferences.map((reference) =>
        reference.family === "STOCH_RSI"
          ? { ...reference, availability: "AWAITING_CLOSED_BAR" as const }
          : reference,
      ),
    };

    const assembly = assemble(awaitingStoch);

    expect(assembly.disposition).toBe("AWAITING_CONTEXT");
    expect(assembly.coverage).toEqual({
      availableRequiredFamilies: [
        "DAILY_AVWAP",
        "RANGE_REJECTION",
        "EMA_CLOUD",
      ],
      awaitingRequiredFamilies: ["STOCH_RSI"],
    });
    expect(assembly.operationalBoundary).toEqual({
      role: "CONTEXT_ASSEMBLY_ONLY",
      canCreateDecisionEvidence: false,
      canCreateResearchVerdict: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    });
  });
});
