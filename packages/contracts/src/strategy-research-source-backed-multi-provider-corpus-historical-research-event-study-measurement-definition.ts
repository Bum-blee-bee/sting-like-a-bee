import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-protocol.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_MEASUREMENT_DEFINITION_CONTRACT_VERSION =
  "v1" as const;

/**
 * Defines one factual market observation for a later event study. Defining
 * the measure does not calculate it, evaluate a strategy, or authorize work.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-measurement-definition";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_MEASUREMENT_DEFINITION_CONTRACT_VERSION;
  readonly definitionId: string;
  readonly definedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly inputs: {
    readonly eventStudyProtocol: {
      readonly protocolId: string;
      readonly definedAt: string;
    };
  };
  readonly protocol: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol;
  readonly methodology: {
    readonly model: "EVENT_STUDY";
    readonly horizons: readonly [1, 2, 4, 8];
    readonly observationUnit: "CLOSED_15M_BARS";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly measure: {
      readonly kind: "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS";
      readonly confirmationReference: "CLOSED_CONFIRMATION_BAR_CLOSE";
      readonly horizonObservation: "SAME_PROVIDER_CLOSED_HORIZON_BAR_CLOSE";
      readonly directionConvention: "LONG_UP_AND_SHORT_DOWN_ARE_POSITIVE";
      readonly formula: "directionSign * ((horizonClose - confirmationClose) / confirmationClose) * 10000";
      readonly dataRequirement: "CONTIGUOUS_CLOSED_SAME_PROVIDER_BARS_REQUIRED";
    };
    readonly simulatedExecution: "NOT_PERMITTED";
  };
  readonly requiredBeforeResearch: readonly [
    "FOUNDER_APPROVE_EVENT_STUDY_ACTION",
  ];
  readonly controls: readonly [
    "PRESERVED_FOUNDER_EVIDENCE_ONLY",
    "NO_ADDITIONAL_PROVIDER_READS",
    "NO_CROSS_PROVIDER_COMPARISON",
    "NO_SIMULATED_ENTRY_OR_EXIT",
    "NO_OUTCOME_ANALYSIS_BEFORE_ACTION_APPROVAL",
    "NO_PERFORMANCE_METRICS",
    "NO_RISK_DEFINITION",
    "NO_EXECUTION_AUTHORITY",
  ];
  readonly state: "MEASUREMENT_DEFINED_ACTION_PENDING";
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-measurement-definition" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_MEASUREMENT_DEFINITION_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "MEASUREMENT_DEFINED_ACTION_PENDING"
  ) {
    throw new Error(
      "Historical event-study measurement definition is invalid.",
    );
  }
  assertIdentifier(input.definitionId, "definitionId");
  assertUtcTimestamp(input.definedAt, "definedAt");
  const protocol =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyProtocol(
      input.protocol,
    );
  if (
    input.inputs.eventStudyProtocol.protocolId !== protocol.protocolId ||
    input.inputs.eventStudyProtocol.definedAt !== protocol.definedAt
  ) {
    throw new Error(
      "Historical event-study measurement definition must preserve its exact protocol reference.",
    );
  }
  if (Date.parse(input.definedAt) < Date.parse(protocol.definedAt)) {
    throw new Error(
      "Historical event-study measurement definition cannot precede its protocol.",
    );
  }
  assertMethodology(input.methodology);
  assertExactArray(
    input.requiredBeforeResearch,
    ["FOUNDER_APPROVE_EVENT_STUDY_ACTION"],
    "historical event-study required actions",
  );
  assertExactArray(
    input.controls,
    [
      "PRESERVED_FOUNDER_EVIDENCE_ONLY",
      "NO_ADDITIONAL_PROVIDER_READS",
      "NO_CROSS_PROVIDER_COMPARISON",
      "NO_SIMULATED_ENTRY_OR_EXIT",
      "NO_OUTCOME_ANALYSIS_BEFORE_ACTION_APPROVAL",
      "NO_PERFORMANCE_METRICS",
      "NO_RISK_DEFINITION",
      "NO_EXECUTION_AUTHORITY",
    ],
    "historical event-study controls",
  );
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error(
      "Historical event-study measurement definition cannot start historical research.",
    );
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  if (input.corpusAdmission.status !== "NOT_ATTEMPTED") {
    throw new Error(
      "Historical event-study measurement definition cannot admit a corpus.",
    );
  }
  assertIdentifier(input.corpusAdmission.reason, "corpusAdmission.reason");
  assertResearchOnlyBoundary(input);
}

function assertMethodology(
  methodology: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition["methodology"],
): void {
  if (
    methodology.model !== "EVENT_STUDY" ||
    methodology.observationUnit !== "CLOSED_15M_BARS" ||
    methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    methodology.simulatedExecution !== "NOT_PERMITTED" ||
    methodology.measure.kind !==
      "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS" ||
    methodology.measure.confirmationReference !==
      "CLOSED_CONFIRMATION_BAR_CLOSE" ||
    methodology.measure.horizonObservation !==
      "SAME_PROVIDER_CLOSED_HORIZON_BAR_CLOSE" ||
    methodology.measure.directionConvention !==
      "LONG_UP_AND_SHORT_DOWN_ARE_POSITIVE" ||
    methodology.measure.formula !==
      "directionSign * ((horizonClose - confirmationClose) / confirmationClose) * 10000" ||
    methodology.measure.dataRequirement !==
      "CONTIGUOUS_CLOSED_SAME_PROVIDER_BARS_REQUIRED"
  ) {
    throw new Error(
      "Historical event-study measurement methodology is invalid.",
    );
  }
  assertExactArray(
    methodology.horizons,
    [1, 2, 4, 8],
    "historical event-study measurement horizons",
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
