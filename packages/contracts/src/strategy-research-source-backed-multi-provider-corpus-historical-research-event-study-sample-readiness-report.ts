import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SAMPLE_READINESS_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Fixed, provider-separated evidence targets for future descriptive review and
 * chronological replication. The targets quantify missing evidence; they do
 * not rank outcomes, validate a strategy, or permit simulation.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-sample-readiness-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SAMPLE_READINESS_REPORT_CONTRACT_VERSION;
  readonly sampleReadinessReportId: string;
  readonly plannedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly descriptiveReport: {
    readonly descriptiveReportId: string;
    readonly describedAt: string;
    readonly eventStudyReportId: string;
  };
  readonly methodology: {
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly directions: readonly ["LONG", "SHORT"];
    readonly eventStudyHorizonBars: readonly [1, 2, 4, 8];
    readonly firstDescriptiveReview: {
      readonly completeObservationsPerSourceDirection: 30;
      readonly requiredTotalAcrossSeparateCells: 120;
    };
    readonly chronologicalReplication: {
      readonly developmentObservationsPerSourceDirection: 70;
      readonly heldOutObservationsPerSourceDirection: 30;
      readonly requiredTotalAcrossSeparateCells: 400;
      readonly allocation: "EARLIEST_DEVELOPMENT_LATEST_HELD_OUT";
    };
    readonly outcomeSelection: "PROHIBITED";
  };
  readonly strata: {
    readonly HYPERLIQUID_SOL_USD_PERP: HistoricalResearchEventStudySampleReadinessStratum;
    readonly BITSTAMP_SOL_USD_SPOT: HistoricalResearchEventStudySampleReadinessStratum;
  };
  readonly state:
    | "FIRST_DESCRIPTIVE_REVIEW_NOT_READY"
    | "CHRONOLOGICAL_REPLICATION_NOT_READY"
    | "CHRONOLOGICAL_REPLICATION_READY";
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

export interface HistoricalResearchEventStudySampleReadinessStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly directions: {
    readonly LONG: HistoricalResearchEventStudySampleReadinessDirection;
    readonly SHORT: HistoricalResearchEventStudySampleReadinessDirection;
  };
}

export interface HistoricalResearchEventStudySampleReadinessDirection {
  readonly completeObservationCount: number;
  readonly firstDescriptiveReview: {
    readonly required: 30;
    readonly additionalRequired: number;
  };
  readonly chronologicalReplication: {
    readonly required: 100;
    readonly additionalRequired: number;
  };
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudySampleReadinessReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-sample-readiness-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_SAMPLE_READINESS_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Historical event-study sample-readiness report is invalid.",
    );
  }
  assertIdentifier(input.sampleReadinessReportId, "sampleReadinessReportId");
  assertUtcTimestamp(input.plannedAt, "plannedAt");
  assertIdentifier(
    input.descriptiveReport.descriptiveReportId,
    "descriptiveReport.descriptiveReportId",
  );
  assertUtcTimestamp(
    input.descriptiveReport.describedAt,
    "descriptiveReport.describedAt",
  );
  assertIdentifier(
    input.descriptiveReport.eventStudyReportId,
    "descriptiveReport.eventStudyReportId",
  );
  if (
    input.methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.methodology.directions.join(",") !== "LONG,SHORT" ||
    input.methodology.eventStudyHorizonBars.join(",") !== "1,2,4,8" ||
    input.methodology.firstDescriptiveReview
      .completeObservationsPerSourceDirection !== 30 ||
    input.methodology.firstDescriptiveReview
      .requiredTotalAcrossSeparateCells !== 120 ||
    input.methodology.chronologicalReplication
      .developmentObservationsPerSourceDirection !== 70 ||
    input.methodology.chronologicalReplication
      .heldOutObservationsPerSourceDirection !== 30 ||
    input.methodology.chronologicalReplication
      .requiredTotalAcrossSeparateCells !== 400 ||
    input.methodology.chronologicalReplication.allocation !==
      "EARLIEST_DEVELOPMENT_LATEST_HELD_OUT" ||
    input.methodology.outcomeSelection !== "PROHIBITED"
  ) {
    throw new Error(
      "Historical event-study sample-readiness method is invalid.",
    );
  }
  assertStratum(
    input.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratum(input.strata.BITSTAMP_SOL_USD_SPOT, "BITSTAMP_SOL_USD_SPOT");
  if (
    input.state !== "FIRST_DESCRIPTIVE_REVIEW_NOT_READY" &&
    input.state !== "CHRONOLOGICAL_REPLICATION_NOT_READY" &&
    input.state !== "CHRONOLOGICAL_REPLICATION_READY"
  ) {
    throw new Error(
      "Historical event-study sample-readiness state is invalid.",
    );
  }
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Historical event-study sample-readiness boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertStratum(
  stratum: HistoricalResearchEventStudySampleReadinessStratum,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (stratum.sourceProfileId !== sourceProfileId) {
    throw new Error(
      "Historical event-study sample-readiness stratum is invalid.",
    );
  }
  assertDirection(stratum.directions.LONG);
  assertDirection(stratum.directions.SHORT);
}

function assertDirection(
  direction: HistoricalResearchEventStudySampleReadinessDirection,
): void {
  const values = [
    direction.completeObservationCount,
    direction.firstDescriptiveReview.additionalRequired,
    direction.chronologicalReplication.additionalRequired,
  ];
  if (values.some((value) => !Number.isInteger(value) || value < 0)) {
    throw new Error(
      "Historical event-study sample-readiness counts are invalid.",
    );
  }
  if (
    direction.firstDescriptiveReview.required !== 30 ||
    direction.chronologicalReplication.required !== 100 ||
    direction.firstDescriptiveReview.additionalRequired !==
      Math.max(0, 30 - direction.completeObservationCount) ||
    direction.chronologicalReplication.additionalRequired !==
      Math.max(0, 100 - direction.completeObservationCount)
  ) {
    throw new Error(
      "Historical event-study sample-readiness gaps are invalid.",
    );
  }
}
