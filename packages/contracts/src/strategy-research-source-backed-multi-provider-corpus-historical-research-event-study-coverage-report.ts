import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_COVERAGE_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Provider-separated factual coverage derived from one event-study report.
 * The counts describe available frozen evidence only; they are not a
 * performance, risk, or execution assessment.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-coverage-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_COVERAGE_REPORT_CONTRACT_VERSION;
  readonly coverageReportId: string;
  readonly evaluatedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly report: { readonly reportId: string; readonly generatedAt: string };
  readonly providerTreatment: "SEPARATE_REQUIRED";
  readonly strata: {
    readonly HYPERLIQUID_SOL_USD_PERP: HistoricalResearchEventStudyCoverageStratum;
    readonly BITSTAMP_SOL_USD_SPOT: HistoricalResearchEventStudyCoverageStratum;
  };
  readonly state: "FACTUAL_COVERAGE_REPORTED";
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

export interface HistoricalResearchEventStudyCoverageStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly completeObservationCount: number;
  readonly directionCounts: { readonly LONG: number; readonly SHORT: number };
  readonly exclusionCounts: {
    readonly FACT_REVIEW_NOT_CONFIRMED: number;
    readonly NECKLINE_NOT_CLOSED: number;
    readonly CONFIRMATION_CLOSE_UNVERIFIABLE: number;
    readonly INSUFFICIENT_CONTIGUOUS_FROZEN_BARS: number;
  };
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyCoverageReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-coverage-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_COVERAGE_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.state !== "FACTUAL_COVERAGE_REPORTED"
  ) {
    throw new Error("Historical event-study coverage report is invalid.");
  }
  assertIdentifier(input.coverageReportId, "coverageReportId");
  assertUtcTimestamp(input.evaluatedAt, "evaluatedAt");
  assertIdentifier(input.report.reportId, "report.reportId");
  assertUtcTimestamp(input.report.generatedAt, "report.generatedAt");
  assertStratum(
    input.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratum(input.strata.BITSTAMP_SOL_USD_SPOT, "BITSTAMP_SOL_USD_SPOT");
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Historical event-study coverage boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertStratum(
  stratum: HistoricalResearchEventStudyCoverageStratum,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (stratum.sourceProfileId !== sourceProfileId) {
    throw new Error("Historical event-study coverage stratum is invalid.");
  }
  const values = [
    stratum.completeObservationCount,
    stratum.directionCounts.LONG,
    stratum.directionCounts.SHORT,
    ...Object.values(stratum.exclusionCounts),
  ];
  if (values.some((value) => !Number.isInteger(value) || value < 0)) {
    throw new Error("Historical event-study coverage counts are invalid.");
  }
  if (
    stratum.directionCounts.LONG + stratum.directionCounts.SHORT !==
    stratum.completeObservationCount
  ) {
    throw new Error("Historical event-study direction coverage is invalid.");
  }
}
