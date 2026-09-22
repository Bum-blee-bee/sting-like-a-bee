import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport,
  type SourceBackedMultiProviderCorpusFactReviewStratumCoverage,
} from "./strategy-research-source-backed-multi-provider-corpus-fact-review-ledger.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_PROTOCOL_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Founder-approved evidence-quality requirements for opening only the design
 * of a separate historical research phase. This is not a corpus-admission,
 * performance, risk, or execution gate.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-post-review-methodology-gate-protocol";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_PROTOCOL_CONTRACT_VERSION;
  readonly protocolId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly evidenceQuality: {
    readonly providerStrata: "SEPARATE_REQUIRED";
    readonly requiredFactReviewAuditState: "VERIFIED";
    readonly requireReviewedFrozenItemsPerProvider: true;
    readonly minimumFrozenItemsPerProvider: 24;
    readonly maximumEvidenceIncompletePerProvider: 0;
    readonly acceptedFactualDispositions: readonly [
      "FACTS_CONFIRMED",
      "SETUP_INVALIDATED",
      "NO_TRADE",
    ];
  };
  readonly nextPhase: "HISTORICAL_RESEARCH_DESIGN_ONLY";
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export type AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateState =
  | "FACT_REVIEW_INCOMPLETE"
  | "EVIDENCE_QUALITY_INCOMPLETE"
  | "READY_FOR_HISTORICAL_RESEARCH_DESIGN";

/**
 * A deterministic report derived from one digest-verified fact-review ledger
 * audit. It keeps Hyperliquid and Bitstamp evidence separate and can open only
 * a future methodology-design phase.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-post-review-methodology-gate-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_REPORT_CONTRACT_VERSION;
  readonly reportId: string;
  readonly protocolId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly evaluatedAt: string;
  readonly inputs: {
    readonly factReviewLedgerAudit: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport;
  };
  readonly state: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateState;
  readonly gates: {
    readonly factReviewAudit: SourceBackedMultiProviderCorpusPostReviewFactReviewAuditGate;
    readonly providerStratification: { readonly status: "MET" };
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderCorpusPostReviewMethodologyStratumGates;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderCorpusPostReviewMethodologyStratumGates;
    };
  };
  readonly nextPhase: {
    readonly kind: "HISTORICAL_RESEARCH_DESIGN_ONLY";
    readonly status:
      "NOT_AVAILABLE" | "AVAILABLE_FOR_HISTORICAL_RESEARCH_DESIGN";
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

export interface SourceBackedMultiProviderCorpusPostReviewFactReviewAuditGate {
  readonly requiredState: "VERIFIED";
  readonly observedState: "EMPTY" | "PENDING_FACT_REVIEW" | "VERIFIED";
  readonly integrityStatus: "VERIFIED";
  readonly status: "MET" | "PENDING";
}

export interface SourceBackedMultiProviderCorpusPostReviewMethodologyStratumGates {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly frozenScope: {
    readonly minimum: 24;
    readonly observed: number;
    readonly status: "MET" | "PENDING";
  };
  readonly factReviewCoverage: {
    readonly frozenItems: number;
    readonly reviewedItems: number;
    readonly unreviewedItems: number;
    readonly status: "MET" | "PENDING";
  };
  readonly evidenceCompleteness: {
    readonly maximum: 0;
    readonly observed: number;
    readonly status: "MET" | "PENDING";
  };
  /** Fact-only coverage, not a strategy outcome or performance measure. */
  readonly factualDispositions: {
    readonly factsConfirmed: number;
    readonly evidenceIncomplete: number;
    readonly invalidated: number;
    readonly noTrade: number;
  };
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-post-review-methodology-gate-protocol" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_PROTOCOL_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.nextPhase !== "HISTORICAL_RESEARCH_DESIGN_ONLY"
  ) {
    throw new Error(
      "Multi-provider post-review methodology protocol is invalid.",
    );
  }
  assertIdentifier(input.protocolId, "protocolId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertEvidenceQuality(input.evidenceQuality);
  assertResearchOnlyBoundary(input);
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-post-review-methodology-gate-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_POST_REVIEW_METHODOLOGY_GATE_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    ![
      "FACT_REVIEW_INCOMPLETE",
      "EVIDENCE_QUALITY_INCOMPLETE",
      "READY_FOR_HISTORICAL_RESEARCH_DESIGN",
    ].includes(input.state)
  ) {
    throw new Error(
      "Multi-provider post-review methodology report is invalid.",
    );
  }
  assertIdentifier(input.reportId, "reportId");
  assertIdentifier(input.protocolId, "protocolId");
  assertUtcTimestamp(input.evaluatedAt, "evaluatedAt");
  const audit =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport(
      input.inputs.factReviewLedgerAudit,
    );
  if (Date.parse(input.evaluatedAt) < Date.parse(audit.auditedAt)) {
    throw new Error(
      "A post-review methodology assessment cannot precede its fact-review audit.",
    );
  }
  assertFactReviewAuditGate(input.gates.factReviewAudit, audit);
  if (input.gates.providerStratification.status !== "MET") {
    throw new Error(
      "Multi-provider post-review provider stratification is invalid.",
    );
  }
  assertStratumGates(
    input.gates.strata.HYPERLIQUID_SOL_USD_PERP,
    audit.coverage.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratumGates(
    input.gates.strata.BITSTAMP_SOL_USD_SPOT,
    audit.coverage.strata.BITSTAMP_SOL_USD_SPOT,
    "BITSTAMP_SOL_USD_SPOT",
  );
  const expectedState = stateForGates(input.gates);
  if (input.state !== expectedState) {
    throw new Error(
      "Multi-provider post-review methodology state must match its gates.",
    );
  }
  assertNextPhase(input.nextPhase, input.state);
  if (input.corpusAdmission.status !== "NOT_ATTEMPTED") {
    throw new Error("Post-review methodology cannot admit a corpus.");
  }
  assertIdentifier(input.corpusAdmission.reason, "corpusAdmission.reason");
  assertResearchOnlyBoundary(input);
}

function assertEvidenceQuality(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateProtocol["evidenceQuality"],
): void {
  if (
    input.providerStrata !== "SEPARATE_REQUIRED" ||
    input.requiredFactReviewAuditState !== "VERIFIED" ||
    input.requireReviewedFrozenItemsPerProvider !== true ||
    input.minimumFrozenItemsPerProvider !== 24 ||
    input.maximumEvidenceIncompletePerProvider !== 0 ||
    input.acceptedFactualDispositions.length !== 3 ||
    input.acceptedFactualDispositions[0] !== "FACTS_CONFIRMED" ||
    input.acceptedFactualDispositions[1] !== "SETUP_INVALIDATED" ||
    input.acceptedFactualDispositions[2] !== "NO_TRADE"
  ) {
    throw new Error(
      "Multi-provider post-review evidence-quality policy is invalid.",
    );
  }
}

function assertFactReviewAuditGate(
  gate: SourceBackedMultiProviderCorpusPostReviewFactReviewAuditGate,
  audit: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport,
): void {
  const expectedStatus = audit.state === "VERIFIED" ? "MET" : "PENDING";
  if (
    gate.requiredState !== "VERIFIED" ||
    gate.observedState !== audit.state ||
    gate.integrityStatus !== audit.integrity.status ||
    gate.status !== expectedStatus
  ) {
    throw new Error("Post-review fact-review audit gate is inconsistent.");
  }
}

function assertStratumGates(
  gates: SourceBackedMultiProviderCorpusPostReviewMethodologyStratumGates,
  coverage: SourceBackedMultiProviderCorpusFactReviewStratumCoverage,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (gates.sourceProfileId !== sourceProfileId) {
    throw new Error("Post-review methodology stratum is invalid.");
  }
  const expectedFrozenScopeStatus =
    coverage.frozenItems >= 24 ? "MET" : "PENDING";
  if (
    gates.frozenScope.minimum !== 24 ||
    gates.frozenScope.observed !== coverage.frozenItems ||
    gates.frozenScope.status !== expectedFrozenScopeStatus
  ) {
    throw new Error("Post-review frozen-scope gate is inconsistent.");
  }
  const expectedCoverageStatus =
    coverage.frozenItems > 0 &&
    coverage.reviewedItems === coverage.frozenItems &&
    coverage.unreviewedItems === 0
      ? "MET"
      : "PENDING";
  if (
    gates.factReviewCoverage.frozenItems !== coverage.frozenItems ||
    gates.factReviewCoverage.reviewedItems !== coverage.reviewedItems ||
    gates.factReviewCoverage.unreviewedItems !== coverage.unreviewedItems ||
    gates.factReviewCoverage.status !== expectedCoverageStatus
  ) {
    throw new Error("Post-review fact-review coverage gate is inconsistent.");
  }
  const expectedEvidenceStatus =
    coverage.evidenceIncomplete === 0 ? "MET" : "PENDING";
  if (
    gates.evidenceCompleteness.maximum !== 0 ||
    gates.evidenceCompleteness.observed !== coverage.evidenceIncomplete ||
    gates.evidenceCompleteness.status !== expectedEvidenceStatus
  ) {
    throw new Error("Post-review evidence-completeness gate is inconsistent.");
  }
  const factualDispositions = gates.factualDispositions;
  if (
    factualDispositions.factsConfirmed !== coverage.factsConfirmed ||
    factualDispositions.evidenceIncomplete !== coverage.evidenceIncomplete ||
    factualDispositions.invalidated !== coverage.invalidated ||
    factualDispositions.noTrade !== coverage.noTrade
  ) {
    throw new Error(
      "Post-review factual disposition coverage is inconsistent.",
    );
  }
}

function stateForGates(
  gates: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport["gates"],
): AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateState {
  const strata = [
    gates.strata.HYPERLIQUID_SOL_USD_PERP,
    gates.strata.BITSTAMP_SOL_USD_SPOT,
  ];
  if (
    gates.factReviewAudit.status !== "MET" ||
    strata.some(
      (stratum) =>
        stratum.frozenScope.status !== "MET" ||
        stratum.factReviewCoverage.status !== "MET",
    )
  ) {
    return "FACT_REVIEW_INCOMPLETE";
  }
  if (strata.some((stratum) => stratum.evidenceCompleteness.status !== "MET")) {
    return "EVIDENCE_QUALITY_INCOMPLETE";
  }
  return "READY_FOR_HISTORICAL_RESEARCH_DESIGN";
}

function assertNextPhase(
  nextPhase: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateReport["nextPhase"],
  state: AtlasStrategyResearchSourceBackedMultiProviderCorpusPostReviewMethodologyGateState,
): void {
  const expectedStatus =
    state === "READY_FOR_HISTORICAL_RESEARCH_DESIGN"
      ? "AVAILABLE_FOR_HISTORICAL_RESEARCH_DESIGN"
      : "NOT_AVAILABLE";
  if (
    nextPhase.kind !== "HISTORICAL_RESEARCH_DESIGN_ONLY" ||
    nextPhase.status !== expectedStatus
  ) {
    throw new Error("Post-review methodology next phase is inconsistent.");
  }
  assertIdentifier(nextPhase.reason, "nextPhase.reason");
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Multi-provider post-review methodology boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
