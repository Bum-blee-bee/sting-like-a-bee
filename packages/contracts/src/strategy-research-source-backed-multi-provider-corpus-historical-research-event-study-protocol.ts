import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-selection.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_PROTOCOL_CONTRACT_VERSION =
  "v1" as const;

/**
 * A horizon-defined but still non-executable event-study protocol. It does
 * not define an outcome measurement, read evidence, or start research.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-protocol";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_PROTOCOL_CONTRACT_VERSION;
  readonly protocolId: string;
  readonly definedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly inputs: {
    readonly eventStudySelection: {
      readonly selectionId: string;
      readonly selectedAt: string;
    };
  };
  readonly selection: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection;
  readonly methodology: {
    readonly model: "EVENT_STUDY";
    readonly confirmationBoundary: "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION";
    readonly observationUnit: "CLOSED_15M_BARS";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly horizons: {
      readonly bars: readonly [1, 2, 4, 8];
      readonly minutes: readonly [15, 30, 60, 120];
    };
    readonly outcomeMeasurement: {
      readonly status: "FOUNDER_DEFINITION_PENDING";
      readonly reason: string;
    };
    readonly simulatedExecution: "NOT_PERMITTED";
  };
  readonly requiredBeforeResearch: readonly [
    "FOUNDER_DEFINE_OUTCOME_MEASUREMENT",
    "FOUNDER_APPROVE_EVENT_STUDY_ACTION",
  ];
  readonly controls: readonly [
    "PRESERVED_FOUNDER_EVIDENCE_ONLY",
    "NO_ADDITIONAL_PROVIDER_READS",
    "NO_CROSS_PROVIDER_COMPARISON",
    "NO_SIMULATED_ENTRY_OR_EXIT",
    "NO_OUTCOME_MEASUREMENT_BEFORE_DEFINITION",
    "NO_PERFORMANCE_METRICS",
    "NO_RISK_DEFINITION",
    "NO_EXECUTION_AUTHORITY",
  ];
  readonly state: "HORIZONS_DEFINED_MEASURE_PENDING";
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-protocol" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_PROTOCOL_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "HORIZONS_DEFINED_MEASURE_PENDING"
  ) {
    throw new Error("Historical event-study protocol is invalid.");
  }
  assertIdentifier(input.protocolId, "protocolId");
  assertUtcTimestamp(input.definedAt, "definedAt");

  const selection =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySelection(
      input.selection,
    );
  if (
    input.inputs.eventStudySelection.selectionId !== selection.selectionId ||
    input.inputs.eventStudySelection.selectedAt !== selection.selectedAt
  ) {
    throw new Error(
      "Historical event-study protocol must preserve its exact selection reference.",
    );
  }
  if (Date.parse(input.definedAt) < Date.parse(selection.selectedAt)) {
    throw new Error(
      "Historical event-study protocol cannot precede its model selection.",
    );
  }
  assertMethodology(input.methodology);
  assertExactArray(
    input.requiredBeforeResearch,
    [
      "FOUNDER_DEFINE_OUTCOME_MEASUREMENT",
      "FOUNDER_APPROVE_EVENT_STUDY_ACTION",
    ],
    "historical event-study required actions",
  );
  assertExactArray(
    input.controls,
    [
      "PRESERVED_FOUNDER_EVIDENCE_ONLY",
      "NO_ADDITIONAL_PROVIDER_READS",
      "NO_CROSS_PROVIDER_COMPARISON",
      "NO_SIMULATED_ENTRY_OR_EXIT",
      "NO_OUTCOME_MEASUREMENT_BEFORE_DEFINITION",
      "NO_PERFORMANCE_METRICS",
      "NO_RISK_DEFINITION",
      "NO_EXECUTION_AUTHORITY",
    ],
    "historical event-study controls",
  );
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error(
      "Historical event-study protocol cannot start historical research.",
    );
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  if (input.corpusAdmission.status !== "NOT_ATTEMPTED") {
    throw new Error("Historical event-study protocol cannot admit a corpus.");
  }
  assertIdentifier(input.corpusAdmission.reason, "corpusAdmission.reason");
  assertResearchOnlyBoundary(input);
}

function assertMethodology(
  methodology: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol["methodology"],
): void {
  if (
    methodology.model !== "EVENT_STUDY" ||
    methodology.confirmationBoundary !==
      "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION" ||
    methodology.observationUnit !== "CLOSED_15M_BARS" ||
    methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    methodology.simulatedExecution !== "NOT_PERMITTED" ||
    methodology.outcomeMeasurement.status !== "FOUNDER_DEFINITION_PENDING"
  ) {
    throw new Error("Historical event-study methodology is invalid.");
  }
  assertExactArray(
    methodology.horizons.bars,
    [1, 2, 4, 8],
    "historical event-study horizon bars",
  );
  assertExactArray(
    methodology.horizons.minutes,
    [15, 30, 60, 120],
    "historical event-study horizon minutes",
  );
  assertIdentifier(
    methodology.outcomeMeasurement.reason,
    "methodology.outcomeMeasurement.reason",
  );
}

function assertExactArray(
  observed: readonly (number | string)[],
  expected: readonly (number | string)[],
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
