import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_PROTOCOL_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_READINESS_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Founder-approved coverage requirements for opening a v0.4 corpus to a
 * governed research review. This is not a statistical or performance gate.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-review-protocol";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_PROTOCOL_CONTRACT_VERSION;
  readonly protocolId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly sampleReadiness: {
    readonly providerStrata: "SEPARATE_REQUIRED";
    readonly terminalRecordsOnly: true;
    readonly minimumActiveRecordsPerProvider: 24;
    readonly minimumLongDirectionsPerProvider: 8;
    readonly minimumShortDirectionsPerProvider: 8;
    readonly minimumNoTradePerProvider: 4;
    readonly minimumInvalidatedPerProvider: 4;
    readonly requiredStructureInterval: "15m";
    readonly allowedExecutionIntervals: readonly ["1m", "5m"];
    readonly minimumClosedBarStructureEvidencePerProvider: 24;
    readonly minimumClosedBarExecutionEvidencePerProvider: 24;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export type AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessState =
  "CAPTURE_IN_PROGRESS" | "READY_FOR_CORPUS_REVIEW";

/**
 * A deterministic coverage-only report for a newly derived, single-log corpus
 * view. It cannot admit a dataset or assert that a strategy is valid.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-review-readiness-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_READINESS_REPORT_CONTRACT_VERSION;
  readonly reportId: string;
  readonly protocolId: string;
  readonly corpusViewId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly evaluatedAt: string;
  readonly inputs: {
    readonly logId: string;
    readonly logContentDigest: string;
    readonly logEntryIds: readonly string[];
    readonly corpusViewState: "EMPTY" | "DERIVED";
  };
  readonly state: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessState;
  readonly gates: {
    readonly logIntegrity: { readonly status: "MET" };
    readonly providerStratification: { readonly status: "MET" };
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderCorpusReviewStratumGates;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderCorpusReviewStratumGates;
    };
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export interface SourceBackedMultiProviderCorpusReviewStratumGates {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly activeRecords: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly longDirections: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly shortDirections: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly noTrade: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly invalidated: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly closedBarStructureEvidence: SourceBackedMultiProviderCorpusReviewQuantityGate;
  readonly closedBarExecutionEvidence: SourceBackedMultiProviderCorpusReviewQuantityGate;
}

export interface SourceBackedMultiProviderCorpusReviewQuantityGate {
  readonly minimum: number;
  readonly observed: number;
  readonly status: "MET" | "PENDING";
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-review-protocol" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_PROTOCOL_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error("Multi-provider corpus-review protocol is invalid.");
  }
  assertIdentifier(input.protocolId, "protocolId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertSampleReadiness(input.sampleReadiness);
  assertResearchOnlyBoundary(input);
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewReadinessReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-review-readiness-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_READINESS_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    (input.state !== "CAPTURE_IN_PROGRESS" &&
      input.state !== "READY_FOR_CORPUS_REVIEW")
  ) {
    throw new Error(
      "Multi-provider corpus-review readiness report is invalid.",
    );
  }
  assertIdentifier(input.reportId, "reportId");
  assertIdentifier(input.protocolId, "protocolId");
  assertIdentifier(input.corpusViewId, "corpusViewId");
  assertUtcTimestamp(input.evaluatedAt, "evaluatedAt");
  assertIdentifier(input.inputs.logId, "inputs.logId");
  assertDigest(input.inputs.logContentDigest, "corpus-review log");
  assertUniqueIdentifiers(input.inputs.logEntryIds, "inputs.logEntryIds");
  if (
    input.inputs.corpusViewState !== "EMPTY" &&
    input.inputs.corpusViewState !== "DERIVED"
  ) {
    throw new Error("Multi-provider corpus-review input state is invalid.");
  }
  if (
    input.gates.logIntegrity.status !== "MET" ||
    input.gates.providerStratification.status !== "MET"
  ) {
    throw new Error(
      "Multi-provider corpus-review integrity gates are invalid.",
    );
  }
  assertStratumGates(
    input.gates.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratumGates(
    input.gates.strata.BITSTAMP_SOL_USD_SPOT,
    "BITSTAMP_SOL_USD_SPOT",
  );
  const allGatesMet = [
    ...quantityGates(input.gates.strata.HYPERLIQUID_SOL_USD_PERP),
    ...quantityGates(input.gates.strata.BITSTAMP_SOL_USD_SPOT),
  ].every((gate) => gate.status === "MET");
  if (
    (input.state === "READY_FOR_CORPUS_REVIEW" && !allGatesMet) ||
    (input.state === "CAPTURE_IN_PROGRESS" && allGatesMet)
  ) {
    throw new Error(
      "Multi-provider corpus-review readiness state must match its gates.",
    );
  }
  assertResearchOnlyBoundary(input);
}

function assertSampleReadiness(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewProtocol["sampleReadiness"],
): void {
  if (
    input.providerStrata !== "SEPARATE_REQUIRED" ||
    input.terminalRecordsOnly !== true ||
    input.minimumActiveRecordsPerProvider !== 24 ||
    input.minimumLongDirectionsPerProvider !== 8 ||
    input.minimumShortDirectionsPerProvider !== 8 ||
    input.minimumNoTradePerProvider !== 4 ||
    input.minimumInvalidatedPerProvider !== 4 ||
    input.requiredStructureInterval !== "15m" ||
    input.minimumClosedBarStructureEvidencePerProvider !== 24 ||
    input.minimumClosedBarExecutionEvidencePerProvider !== 24 ||
    input.allowedExecutionIntervals.length !== 2 ||
    input.allowedExecutionIntervals[0] !== "1m" ||
    input.allowedExecutionIntervals[1] !== "5m"
  ) {
    throw new Error(
      "Multi-provider corpus-review sample-readiness requirements are invalid.",
    );
  }
}

function assertStratumGates(
  gates: SourceBackedMultiProviderCorpusReviewStratumGates,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (gates.sourceProfileId !== sourceProfileId) {
    throw new Error("Multi-provider corpus-review stratum is invalid.");
  }
  for (const gate of quantityGates(gates)) {
    assertQuantityGate(gate);
  }
}

function quantityGates(
  gates: SourceBackedMultiProviderCorpusReviewStratumGates,
): readonly SourceBackedMultiProviderCorpusReviewQuantityGate[] {
  return [
    gates.activeRecords,
    gates.longDirections,
    gates.shortDirections,
    gates.noTrade,
    gates.invalidated,
    gates.closedBarStructureEvidence,
    gates.closedBarExecutionEvidence,
  ];
}

function assertQuantityGate(
  gate: SourceBackedMultiProviderCorpusReviewQuantityGate,
): void {
  if (
    !Number.isInteger(gate.minimum) ||
    gate.minimum < 0 ||
    !Number.isInteger(gate.observed) ||
    gate.observed < 0 ||
    gate.status !== (gate.observed >= gate.minimum ? "MET" : "PENDING")
  ) {
    throw new Error("Multi-provider corpus-review quantity gate is invalid.");
  }
}

function assertUniqueIdentifiers(
  values: readonly string[],
  fieldName: string,
): void {
  const unique = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    if (unique.has(value)) {
      throw new Error(`${fieldName} must be unique.`);
    }
    unique.add(value);
  }
}

function assertDigest(value: string, description: string): void {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(
      `Source-backed multi-provider ${description} digest is invalid.`,
    );
  }
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Multi-provider corpus-review operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
