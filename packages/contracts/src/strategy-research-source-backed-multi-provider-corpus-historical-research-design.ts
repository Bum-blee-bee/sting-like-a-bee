import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport,
} from "./strategy-research-source-backed-multi-provider-corpus-post-review-methodology-gate.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_CONTRACT_VERSION =
  "v1" as const;

/**
 * A fixed, research-only methodology package created only after the separate
 * post-review evidence-quality gate is ready. It defines boundaries for a
 * future historical study; it neither admits evidence nor runs that study.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_CONTRACT_VERSION;
  readonly designId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly designedAt: string;
  readonly entryGate: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport;
  readonly scope: {
    readonly providerStrata: "SEPARATE_REQUIRED";
    readonly sourceProfiles: readonly [
      "HYPERLIQUID_SOL_USD_PERP",
      "BITSTAMP_SOL_USD_SPOT",
    ];
    readonly activeTerminalRecordsOnly: true;
    readonly closedBarsOnly: true;
    readonly structureInterval: "15m";
    readonly allowedExecutionIntervals: readonly ["1m", "5m"];
  };
  readonly methodology: {
    readonly unitOfAnalysis: "ONE_ACTIVE_TERMINAL_RECORD_PER_PROVIDER";
    readonly allowedReviews: readonly [
      "CLOSED_BAR_STRUCTURE_FIDELITY",
      "SOURCE_PROVENANCE_FIDELITY",
      "WITHIN_PROVIDER_CASE_CATALOGUING",
    ];
    readonly crossProviderTreatment: "NOT_PERMITTED";
    readonly outcomeTreatment: "EXCLUDED";
  };
  readonly prohibitions: readonly [
    "NO_CORPUS_ADMISSION",
    "NO_OUTCOME_ANALYSIS",
    "NO_PERFORMANCE_METRICS",
    "NO_RISK_DEFINITION",
    "NO_EXECUTION_AUTHORITY",
  ];
  readonly state: "DESIGN_DEFINED";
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "DESIGN_DEFINED"
  ) {
    throw new Error("Multi-provider historical research design is invalid.");
  }
  assertIdentifier(input.designId, "designId");
  assertUtcTimestamp(input.designedAt, "designedAt");
  const entryGate =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport(
      input.entryGate,
    );
  if (entryGate.state !== "READY_FOR_HISTORICAL_RESEARCH_DESIGN") {
    throw new Error(
      "Historical research design requires a ready post-review methodology gate.",
    );
  }
  if (Date.parse(input.designedAt) < Date.parse(entryGate.evaluatedAt)) {
    throw new Error(
      "Historical research design cannot precede its post-review methodology gate.",
    );
  }
  assertScope(input.scope);
  assertMethodology(input.methodology);
  assertExactArray(
    input.prohibitions,
    [
      "NO_CORPUS_ADMISSION",
      "NO_OUTCOME_ANALYSIS",
      "NO_PERFORMANCE_METRICS",
      "NO_RISK_DEFINITION",
      "NO_EXECUTION_AUTHORITY",
    ],
    "historical research design prohibitions",
  );
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error(
      "Historical research must not start when a design is defined.",
    );
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  if (input.corpusAdmission.status !== "NOT_ATTEMPTED") {
    throw new Error("Historical research design cannot admit a corpus.");
  }
  assertIdentifier(input.corpusAdmission.reason, "corpusAdmission.reason");
  assertResearchOnlyBoundary(input);
}

function assertScope(
  scope: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign["scope"],
): void {
  if (
    scope.providerStrata !== "SEPARATE_REQUIRED" ||
    scope.activeTerminalRecordsOnly !== true ||
    scope.closedBarsOnly !== true ||
    scope.structureInterval !== "15m"
  ) {
    throw new Error("Historical research design scope is invalid.");
  }
  assertExactArray(
    scope.sourceProfiles,
    ["HYPERLIQUID_SOL_USD_PERP", "BITSTAMP_SOL_USD_SPOT"],
    "historical research source profiles",
  );
  assertExactArray(
    scope.allowedExecutionIntervals,
    ["1m", "5m"],
    "historical research execution intervals",
  );
}

function assertMethodology(
  methodology: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign["methodology"],
): void {
  if (
    methodology.unitOfAnalysis !== "ONE_ACTIVE_TERMINAL_RECORD_PER_PROVIDER" ||
    methodology.crossProviderTreatment !== "NOT_PERMITTED" ||
    methodology.outcomeTreatment !== "EXCLUDED"
  ) {
    throw new Error("Historical research design methodology is invalid.");
  }
  assertExactArray(
    methodology.allowedReviews,
    [
      "CLOSED_BAR_STRUCTURE_FIDELITY",
      "SOURCE_PROVENANCE_FIDELITY",
      "WITHIN_PROVIDER_CASE_CATALOGUING",
    ],
    "historical research allowed reviews",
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
    throw new Error(
      "Multi-provider historical research design boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
