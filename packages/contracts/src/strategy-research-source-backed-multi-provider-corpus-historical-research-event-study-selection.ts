import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-action-plan.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SELECTION_CONTRACT_VERSION =
  "v1" as const;

/**
 * Records a founder-selected research model without assigning observation
 * horizons, measuring an outcome, or authorizing a historical research run.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-selection";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SELECTION_CONTRACT_VERSION;
  readonly selectionId: string;
  readonly selectedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly inputs: {
    readonly historicalResearchActionPlan: {
      readonly actionPlanId: string;
      readonly preparedAt: string;
    };
  };
  readonly actionPlan: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan;
  readonly methodology: {
    readonly model: "EVENT_STUDY";
    readonly confirmationBoundary: "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION";
    readonly observationUnit: "CLOSED_15M_BARS";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly simulatedExecution: "NOT_PERMITTED";
    readonly horizons: {
      readonly status: "FOUNDER_SELECTION_PENDING";
      readonly values: readonly [];
      readonly reason: string;
    };
  };
  readonly requiredBeforeResearch: readonly [
    "FOUNDER_SELECT_FIXED_HORIZONS",
    "FOUNDER_APPROVE_EVENT_STUDY_ACTION",
  ];
  readonly controls: readonly [
    "PRESERVED_FOUNDER_EVIDENCE_ONLY",
    "NO_ADDITIONAL_PROVIDER_READS",
    "NO_CROSS_PROVIDER_COMPARISON",
    "NO_SIMULATED_ENTRY_OR_EXIT",
    "NO_OUTCOME_MEASUREMENT_BEFORE_HORIZONS",
    "NO_PERFORMANCE_METRICS",
    "NO_RISK_DEFINITION",
    "NO_EXECUTION_AUTHORITY",
  ];
  readonly state: "MODEL_SELECTED_HORIZONS_PENDING";
  readonly historicalResearch: {
    readonly status: "NOT_STARTED";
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-selection" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SELECTION_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "MODEL_SELECTED_HORIZONS_PENDING"
  ) {
    throw new Error("Historical event-study selection is invalid.");
  }
  assertIdentifier(input.selectionId, "selectionId");
  assertUtcTimestamp(input.selectedAt, "selectedAt");

  const actionPlan =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchActionPlan(
      input.actionPlan,
    );
  if (
    input.inputs.historicalResearchActionPlan.actionPlanId !==
      actionPlan.actionPlanId ||
    input.inputs.historicalResearchActionPlan.preparedAt !==
      actionPlan.preparedAt
  ) {
    throw new Error(
      "Historical event-study selection must preserve its exact action plan reference.",
    );
  }
  if (Date.parse(input.selectedAt) < Date.parse(actionPlan.preparedAt)) {
    throw new Error(
      "Historical event-study selection cannot precede its action plan.",
    );
  }
  assertMethodology(input.methodology);
  assertExactArray(
    input.requiredBeforeResearch,
    ["FOUNDER_SELECT_FIXED_HORIZONS", "FOUNDER_APPROVE_EVENT_STUDY_ACTION"],
    "historical event-study required actions",
  );
  assertExactArray(
    input.controls,
    [
      "PRESERVED_FOUNDER_EVIDENCE_ONLY",
      "NO_ADDITIONAL_PROVIDER_READS",
      "NO_CROSS_PROVIDER_COMPARISON",
      "NO_SIMULATED_ENTRY_OR_EXIT",
      "NO_OUTCOME_MEASUREMENT_BEFORE_HORIZONS",
      "NO_PERFORMANCE_METRICS",
      "NO_RISK_DEFINITION",
      "NO_EXECUTION_AUTHORITY",
    ],
    "historical event-study controls",
  );
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error(
      "Historical event-study selection cannot start historical research.",
    );
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  assertResearchOnlyBoundary(input);
}

function assertMethodology(
  methodology: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection["methodology"],
): void {
  if (
    methodology.model !== "EVENT_STUDY" ||
    methodology.confirmationBoundary !==
      "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION" ||
    methodology.observationUnit !== "CLOSED_15M_BARS" ||
    methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    methodology.simulatedExecution !== "NOT_PERMITTED" ||
    methodology.horizons.status !== "FOUNDER_SELECTION_PENDING" ||
    methodology.horizons.values.length !== 0
  ) {
    throw new Error("Historical event-study methodology is invalid.");
  }
  assertIdentifier(methodology.horizons.reason, "methodology.horizons.reason");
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
    throw new Error("Historical event-study boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
