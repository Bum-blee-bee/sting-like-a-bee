import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-design.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_ACTION_PLAN_CONTRACT_VERSION =
  "v1" as const;

/**
 * A reproducible plan for a later, separately approved historical research
 * action. It fixes preparatory steps and stop conditions only; it is not an
 * authorization to begin work or access another data source.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-action-plan";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_ACTION_PLAN_CONTRACT_VERSION;
  readonly actionPlanId: string;
  readonly preparedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly inputs: {
    readonly factReviewLedger: {
      readonly ledgerId: string;
      readonly updatedAt: string;
    };
    readonly founderDesignReview: {
      readonly reviewLedgerId: string;
      readonly ledgerEntryId: string;
      readonly reviewId: string;
      readonly recordedAt: string;
      readonly contentDigest: string;
    };
  };
  readonly design: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign;
  readonly method: {
    readonly dataScope: "PRESERVED_FOUNDER_EVIDENCE_ONLY";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly plannedSteps: readonly [
      "VERIFY_FROZEN_FACT_REVIEW_LEDGER",
      "VERIFY_FOUNDER_DESIGN_REVIEW",
      "CATALOGUE_WITHIN_PROVIDER_CASES",
      "REVIEW_CLOSED_BAR_STRUCTURE_FIDELITY",
      "REVIEW_SOURCE_PROVENANCE_FIDELITY",
      "STOP_BEFORE_OUTCOME_MEASUREMENT",
    ];
    readonly studyModel: "NOT_SELECTED";
  };
  readonly controls: readonly [
    "NO_ADDITIONAL_PROVIDER_READS",
    "NO_CROSS_PROVIDER_COMPARISON",
    "NO_CORPUS_ADMISSION",
    "NO_OUTCOME_ANALYSIS",
    "NO_PERFORMANCE_METRICS",
    "NO_RISK_DEFINITION",
    "NO_EXECUTION_AUTHORITY",
    "SEPARATE_FOUNDER_ACTION_APPROVAL_REQUIRED",
  ];
  readonly state: "ACTION_PLAN_PREPARED";
  readonly futureAction: {
    readonly status: "FOUNDER_APPROVAL_REQUIRED";
    readonly reason: string;
  };
  readonly historicalResearch: {
    readonly status: "NOT_STARTED";
    readonly reason: string;
  };
  readonly corpusAdmission: {
    readonly status: "NOT_ATTEMPTED";
    readonly reason: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

type ResearchOnlyBoundary = {
  readonly research: {
    readonly status: "NOT_VALIDATED";
    readonly reason: string;
  };
  readonly risk: { readonly status: "NOT_EVALUATED"; readonly reason: string };
  readonly execution: {
    readonly status: "UNAVAILABLE";
    readonly reason: string;
  };
};

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-action-plan" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_ACTION_PLAN_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "ACTION_PLAN_PREPARED"
  ) {
    throw new Error("Historical research action plan is invalid.");
  }
  assertIdentifier(input.actionPlanId, "actionPlanId");
  assertUtcTimestamp(input.preparedAt, "preparedAt");
  assertInputs(input.inputs);
  const design =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign(
      input.design,
    );
  if (Date.parse(input.preparedAt) < Date.parse(design.designedAt)) {
    throw new Error(
      "A historical research action plan cannot precede its design.",
    );
  }
  if (
    Date.parse(input.preparedAt) <
    Date.parse(input.inputs.founderDesignReview.recordedAt)
  ) {
    throw new Error(
      "A historical research action plan cannot precede its founder design review.",
    );
  }
  assertMethod(input.method);
  assertExactArray(
    input.controls,
    [
      "NO_ADDITIONAL_PROVIDER_READS",
      "NO_CROSS_PROVIDER_COMPARISON",
      "NO_CORPUS_ADMISSION",
      "NO_OUTCOME_ANALYSIS",
      "NO_PERFORMANCE_METRICS",
      "NO_RISK_DEFINITION",
      "NO_EXECUTION_AUTHORITY",
      "SEPARATE_FOUNDER_ACTION_APPROVAL_REQUIRED",
    ],
    "historical research action-plan controls",
  );
  if (input.futureAction.status !== "FOUNDER_APPROVAL_REQUIRED") {
    throw new Error(
      "Historical research action plan must require founder approval.",
    );
  }
  assertIdentifier(input.futureAction.reason, "futureAction.reason");
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error("A historical research action plan cannot start research.");
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  if (input.corpusAdmission.status !== "NOT_ATTEMPTED") {
    throw new Error("A historical research action plan cannot admit a corpus.");
  }
  assertIdentifier(input.corpusAdmission.reason, "corpusAdmission.reason");
  assertResearchOnlyBoundary(input);
}

function assertInputs(
  inputs: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan["inputs"],
): void {
  assertIdentifier(
    inputs.factReviewLedger.ledgerId,
    "inputs.factReviewLedger.ledgerId",
  );
  assertUtcTimestamp(
    inputs.factReviewLedger.updatedAt,
    "inputs.factReviewLedger.updatedAt",
  );
  assertIdentifier(
    inputs.founderDesignReview.reviewLedgerId,
    "inputs.founderDesignReview.reviewLedgerId",
  );
  assertIdentifier(
    inputs.founderDesignReview.ledgerEntryId,
    "inputs.founderDesignReview.ledgerEntryId",
  );
  assertIdentifier(
    inputs.founderDesignReview.reviewId,
    "inputs.founderDesignReview.reviewId",
  );
  assertUtcTimestamp(
    inputs.founderDesignReview.recordedAt,
    "inputs.founderDesignReview.recordedAt",
  );
  if (!/^[a-f0-9]{64}$/u.test(inputs.founderDesignReview.contentDigest)) {
    throw new Error(
      "Historical research action-plan review digest is invalid.",
    );
  }
}

function assertMethod(
  method: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan["method"],
): void {
  if (
    method.dataScope !== "PRESERVED_FOUNDER_EVIDENCE_ONLY" ||
    method.providerTreatment !== "SEPARATE_REQUIRED" ||
    method.studyModel !== "NOT_SELECTED"
  ) {
    throw new Error("Historical research action-plan method is invalid.");
  }
  assertExactArray(
    method.plannedSteps,
    [
      "VERIFY_FROZEN_FACT_REVIEW_LEDGER",
      "VERIFY_FOUNDER_DESIGN_REVIEW",
      "CATALOGUE_WITHIN_PROVIDER_CASES",
      "REVIEW_CLOSED_BAR_STRUCTURE_FIDELITY",
      "REVIEW_SOURCE_PROVENANCE_FIDELITY",
      "STOP_BEFORE_OUTCOME_MEASUREMENT",
    ],
    "historical research action-plan steps",
  );
}

function assertExactArray(
  observed: readonly string[],
  expected: readonly string[],
  fieldName: string,
): void {
  if (
    observed.length !== expected.length ||
    observed.some((value, index) => value !== expected[index])
  ) {
    throw new Error(`${fieldName} is invalid.`);
  }
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Historical research action-plan boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
