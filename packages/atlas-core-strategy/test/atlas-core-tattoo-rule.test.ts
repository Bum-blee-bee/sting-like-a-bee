import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  type AtlasCoreTattooRuleInput,
} from "@atlas/contracts";
import {
  createAtlasCoreStrategyResearchHypothesisCatalogue,
  evaluateAtlasCoreTattooRule,
} from "@atlas/atlas-core-strategy";

function completeLongInput(): AtlasCoreTattooRuleInput {
  return {
    kind: "atlas-core.tattoo-rule-input",
    schemaVersion: ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
    evaluationId: "tattoo-long-evaluation-0001",
    correlationId: "tattoo-long-evaluation-0001",
    causationContextSnapshotId: "atlas-core-context-0001",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-12T12:00:00.000Z",
    direction: "LONG",
    configuration: {
      ruleVersion: "0.1",
      structureInterval: "15m",
      executionInterval: "1m",
      pivotConfirmationBars: 2,
      minimumTargetReferenceCount: 2,
      minimumRMultiple: "1.5",
    },
    dataQuality: {
      status: "COMPLETE",
      ageSeconds: 5,
      maximumAgeSeconds: 60,
      missingInputs: [],
    },
    structure: {
      priorMove: "DECLINE",
      firstPivot: {
        price: "74.00",
        confirmedOnClosedBar: true,
        barsConfirmedAfterPivot: 2,
      },
      neckline: {
        price: "75.00",
        confirmedOnClosedBar: true,
        barsConfirmedAfterPivot: 2,
      },
      secondPivot: {
        price: "74.30",
        confirmedOnClosedBar: true,
        barsConfirmedAfterPivot: 2,
      },
      candleConfirmation: "CONFIRMED",
    },
    confirmation: {
      neckline: "CLOSED_IN_DIRECTION",
      retest: "HELD",
      executionResponse: "CLOSED_IN_DIRECTION",
    },
    target: {
      identifiedBeforeEntry: true,
      independentReferenceCount: 2,
      minimumRMultiple: "1.5",
    },
  };
}

function evaluate(ruleInput: AtlasCoreTattooRuleInput) {
  return evaluateAtlasCoreTattooRule({
    ruleInput,
    producedAt: "2026-08-12T12:00:01.000Z",
  });
}

describe("Atlas Core Tattoo Rule v0.1", () => {
  it("keeps the wider Atlas Core research portfolio separate from execution", () => {
    const catalogue = createAtlasCoreStrategyResearchHypothesisCatalogue();

    expect(catalogue.hypotheses).toHaveLength(7);
    expect(catalogue.hypotheses).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          hypothesisId: "atlas-core-tattoo-long",
          stage: "EVIDENCE_CAPTURE",
          operationalBoundary: expect.objectContaining({
            canCreateDecisionEvidence: false,
            canApproveRisk: false,
            canCreateExecutionInstruction: false,
          }),
        }),
        expect.objectContaining({
          hypothesisId: "atlas-core-range-rejection",
          stage: "EVIDENCE_CAPTURE",
        }),
        expect.objectContaining({
          hypothesisId: "atlas-core-ema-cloud-context",
          stage: "EVIDENCE_CAPTURE",
          scope: {
            direction: "BIDIRECTIONAL",
            structuralTimeframes: ["15m"],
            executionTimeframes: ["1m", "5m"],
          },
          evidence: expect.objectContaining({
            requiredFamilies: ["EMA_CONTEXT"],
          }),
        }),
      ]),
    );
    expect(catalogue.research.status).toBe("NOT_VALIDATED");
    expect(catalogue.risk.status).toBe("NOT_EVALUATED");
    expect(catalogue.execution.status).toBe("UNAVAILABLE");
  });

  it("recognizes a fully confirmed long research add candidate", () => {
    const assessment = evaluate(completeLongInput());

    expect(assessment.disposition).toBe("CONFIRMED_ADD_CANDIDATE");
    expect(assessment.risk.status).toBe("NOT_EVALUATED");
    expect(assessment.execution.status).toBe("UNAVAILABLE");
  });

  it("recognizes the symmetric short structure", () => {
    const shortInput = {
      ...completeLongInput(),
      evaluationId: "tattoo-short-evaluation-0001",
      direction: "SHORT" as const,
      structure: {
        priorMove: "RISE" as const,
        firstPivot: {
          price: "76.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        neckline: {
          price: "75.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        secondPivot: {
          price: "75.70",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        candleConfirmation: "CONFIRMED" as const,
      },
    };

    expect(evaluate(shortInput).disposition).toBe("CONFIRMED_ADD_CANDIDATE");
  });

  it("permits only the first research stage before a neckline close", () => {
    const earlyInput = {
      ...completeLongInput(),
      confirmation: {
        neckline: "NOT_CLOSED" as const,
        retest: "NOT_OBSERVED" as const,
        executionResponse: "NOT_OBSERVED" as const,
      },
    };

    expect(evaluate(earlyInput).disposition).toBe("FIRST_ENTRY_CANDIDATE");
  });

  it("waits when pivot confirmation bars are incomplete", () => {
    const unconfirmedPivots = {
      ...completeLongInput(),
      structure: {
        ...completeLongInput().structure,
        secondPivot: {
          price: "74.30",
          confirmedOnClosedBar: false,
          barsConfirmedAfterPivot: 0,
        },
      },
    };

    expect(evaluate(unconfirmedPivots).disposition).toBe(
      "AWAITING_CONFIRMATION",
    );
  });

  it("rejects a long that lacks a higher-low pair", () => {
    const invalidStructure = {
      ...completeLongInput(),
      structure: {
        ...completeLongInput().structure,
        secondPivot: {
          price: "73.90",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
      },
    };

    expect(evaluate(invalidStructure).disposition).toBe("NO_TRADE");
  });

  it("rejects a setup with insufficient target quality", () => {
    const poorTarget = {
      ...completeLongInput(),
      target: {
        identifiedBeforeEntry: true,
        independentReferenceCount: 1,
        minimumRMultiple: "1.2",
      },
    };

    expect(evaluate(poorTarget).disposition).toBe("NO_TRADE");
  });

  it("invalidates a closed neckline failure", () => {
    const necklineFailure = {
      ...completeLongInput(),
      confirmation: {
        neckline: "CLOSED_AGAINST_DIRECTION" as const,
        retest: "NOT_OBSERVED" as const,
        executionResponse: "NOT_OBSERVED" as const,
      },
    };

    expect(evaluate(necklineFailure).disposition).toBe("SETUP_INVALIDATED");
  });

  it("blocks missing or stale data", () => {
    const missingData = {
      ...completeLongInput(),
      dataQuality: {
        status: "MISSING" as const,
        ageSeconds: 0,
        maximumAgeSeconds: 60,
        missingInputs: ["RETEST" as const],
      },
    };
    const staleData = {
      ...completeLongInput(),
      dataQuality: {
        status: "STALE" as const,
        ageSeconds: 61,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
    };

    expect(evaluate(missingData).disposition).toBe("AWAITING_DATA");
    expect(evaluate(staleData).disposition).toBe("AWAITING_DATA");
  });

  it("rejects contradictory confirmation facts", () => {
    const contradictoryInput = {
      ...completeLongInput(),
      confirmation: {
        neckline: "NOT_CLOSED" as const,
        retest: "HELD" as const,
        executionResponse: "CLOSED_IN_DIRECTION" as const,
      },
    };

    expect(() => evaluate(contradictoryInput)).toThrow(
      "A retest or execution response requires a closed neckline in direction.",
    );
  });
});
