import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_AUDIT_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * A reproducibility check over one already-generated factual event-study
 * report. It has no interpretation, aggregation, performance, risk, or
 * execution content.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-audit-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_AUDIT_REPORT_CONTRACT_VERSION;
  readonly auditId: string;
  readonly auditedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly report: { readonly reportId: string; readonly generatedAt: string };
  readonly verification: {
    readonly reportContract: "VERIFIED";
    readonly exactFrozenEvidenceRerun: "VERIFIED";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly additionalProviderReads: "PROHIBITED";
  };
  readonly state: "VERIFIED";
  readonly research: {
    readonly status: "NOT_VALIDATED";
    readonly reason: string;
  };
  readonly risk: { readonly status: "NOT_EVALUATED"; readonly reason: string };
  readonly execution: {
    readonly status: "UNAVAILABLE";
    readonly reason: string;
  };
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyAuditReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-audit-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_AUDIT_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "VERIFIED"
  ) {
    throw new Error("Historical event-study audit report is invalid.");
  }
  assertIdentifier(input.auditId, "auditId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  assertIdentifier(input.report.reportId, "report.reportId");
  assertUtcTimestamp(input.report.generatedAt, "report.generatedAt");
  if (
    input.verification.reportContract !== "VERIFIED" ||
    input.verification.exactFrozenEvidenceRerun !== "VERIFIED" ||
    input.verification.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.verification.additionalProviderReads !== "PROHIBITED" ||
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Historical event-study audit boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
