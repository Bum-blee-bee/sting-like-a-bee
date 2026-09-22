import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_DESCRIPTIVE_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * A provider-separated, descriptive view of the already-authorized event
 * study measure. It describes the frozen sample; it never selects a best
 * horizon, estimates profitability, or validates a strategy.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-descriptive-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_DESCRIPTIVE_REPORT_CONTRACT_VERSION;
  readonly descriptiveReportId: string;
  readonly describedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly eventStudyReport: {
    readonly reportId: string;
    readonly generatedAt: string;
  };
  readonly methodology: {
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly groupings: readonly ["DIRECTION", "HORIZON"];
    readonly horizons: readonly [1, 2, 4, 8];
    readonly measure: "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS";
    readonly quantileMethod: "LINEAR_INTERPOLATED_R7";
    readonly observationIndependence: "NOT_ASSUMED";
    readonly excludedRecords: "REPORTED_SEPARATELY_NOT_INCLUDED";
  };
  readonly strata: {
    readonly HYPERLIQUID_SOL_USD_PERP: HistoricalResearchEventStudyDescriptiveStratum;
    readonly BITSTAMP_SOL_USD_SPOT: HistoricalResearchEventStudyDescriptiveStratum;
  };
  readonly state: "DESCRIBED_FROM_FROZEN_EVIDENCE";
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

export interface HistoricalResearchEventStudyDescriptiveStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly directions: {
    readonly ALL_DIRECTIONS: HistoricalResearchEventStudyDescriptiveDirection;
    readonly LONG: HistoricalResearchEventStudyDescriptiveDirection;
    readonly SHORT: HistoricalResearchEventStudyDescriptiveDirection;
  };
}

export interface HistoricalResearchEventStudyDescriptiveDirection {
  readonly direction: "ALL_DIRECTIONS" | "LONG" | "SHORT";
  readonly horizons: readonly [
    HistoricalResearchEventStudyDescriptiveHorizon,
    HistoricalResearchEventStudyDescriptiveHorizon,
    HistoricalResearchEventStudyDescriptiveHorizon,
    HistoricalResearchEventStudyDescriptiveHorizon,
  ];
}

export type HistoricalResearchEventStudyDescriptiveHorizon =
  | {
      readonly state: "NO_OBSERVATIONS";
      readonly closedBarsAfterConfirmation: 1 | 2 | 4 | 8;
      readonly observationCount: 0;
    }
  | {
      readonly state: "OBSERVATIONS_AVAILABLE";
      readonly closedBarsAfterConfirmation: 1 | 2 | 4 | 8;
      readonly observationCount: number;
      readonly signCounts: {
        readonly POSITIVE: number;
        readonly NEUTRAL: number;
        readonly NEGATIVE: number;
      };
      readonly minimum: string;
      readonly firstQuartile: string;
      readonly median: string;
      readonly thirdQuartile: string;
      readonly maximum: string;
      readonly arithmeticMean: string;
      readonly sampleStandardDeviation:
        | { readonly status: "AVAILABLE"; readonly value: string }
        | {
            readonly status: "NOT_AVAILABLE";
            readonly reason: "FEWER_THAN_TWO_OBSERVATIONS";
          };
    };

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyDescriptiveReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-descriptive-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_DESCRIPTIVE_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "DESCRIBED_FROM_FROZEN_EVIDENCE"
  ) {
    throw new Error("Historical event-study descriptive report is invalid.");
  }
  assertIdentifier(input.descriptiveReportId, "descriptiveReportId");
  assertUtcTimestamp(input.describedAt, "describedAt");
  assertIdentifier(
    input.eventStudyReport.reportId,
    "eventStudyReport.reportId",
  );
  assertUtcTimestamp(
    input.eventStudyReport.generatedAt,
    "eventStudyReport.generatedAt",
  );
  if (
    input.methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.methodology.groupings.join(",") !== "DIRECTION,HORIZON" ||
    input.methodology.horizons.join(",") !== "1,2,4,8" ||
    input.methodology.measure !==
      "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS" ||
    input.methodology.quantileMethod !== "LINEAR_INTERPOLATED_R7" ||
    input.methodology.observationIndependence !== "NOT_ASSUMED" ||
    input.methodology.excludedRecords !== "REPORTED_SEPARATELY_NOT_INCLUDED"
  ) {
    throw new Error(
      "Historical event-study descriptive methodology is invalid.",
    );
  }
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
    throw new Error("Historical event-study descriptive boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertStratum(
  stratum: HistoricalResearchEventStudyDescriptiveStratum,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (stratum.sourceProfileId !== sourceProfileId) {
    throw new Error("Historical event-study descriptive stratum is invalid.");
  }
  assertDirection(stratum.directions.ALL_DIRECTIONS, "ALL_DIRECTIONS");
  assertDirection(stratum.directions.LONG, "LONG");
  assertDirection(stratum.directions.SHORT, "SHORT");
}

function assertDirection(
  direction: HistoricalResearchEventStudyDescriptiveDirection,
  expectedDirection: HistoricalResearchEventStudyDescriptiveDirection["direction"],
): void {
  if (
    direction.direction !== expectedDirection ||
    direction.horizons
      .map((horizon) => horizon.closedBarsAfterConfirmation)
      .join(",") !== "1,2,4,8"
  ) {
    throw new Error("Historical event-study descriptive direction is invalid.");
  }
  direction.horizons.forEach(assertHorizon);
}

function assertHorizon(
  horizon: HistoricalResearchEventStudyDescriptiveHorizon,
): void {
  if (
    !Number.isInteger(horizon.observationCount) ||
    horizon.observationCount < 0
  ) {
    throw new Error("Historical event-study descriptive count is invalid.");
  }
  if (horizon.state === "NO_OBSERVATIONS") {
    if (horizon.observationCount !== 0)
      throw new Error("Empty descriptive horizon must have zero observations.");
    return;
  }
  if (
    horizon.state !== "OBSERVATIONS_AVAILABLE" ||
    horizon.observationCount < 1
  ) {
    throw new Error("Historical event-study descriptive horizon is invalid.");
  }
  const signTotal =
    horizon.signCounts.POSITIVE +
    horizon.signCounts.NEUTRAL +
    horizon.signCounts.NEGATIVE;
  if (
    [
      horizon.signCounts.POSITIVE,
      horizon.signCounts.NEUTRAL,
      horizon.signCounts.NEGATIVE,
    ].some((value) => !Number.isInteger(value) || value < 0) ||
    signTotal !== horizon.observationCount
  ) {
    throw new Error("Historical event-study descriptive signs are invalid.");
  }
  [
    horizon.minimum,
    horizon.firstQuartile,
    horizon.median,
    horizon.thirdQuartile,
    horizon.maximum,
    horizon.arithmeticMean,
  ].forEach((value) => assertDecimal(value, "descriptive value"));
  if (
    Number(horizon.minimum) > Number(horizon.firstQuartile) ||
    Number(horizon.firstQuartile) > Number(horizon.median) ||
    Number(horizon.median) > Number(horizon.thirdQuartile) ||
    Number(horizon.thirdQuartile) > Number(horizon.maximum)
  ) {
    throw new Error(
      "Historical event-study descriptive quantiles are invalid.",
    );
  }
  if (horizon.sampleStandardDeviation.status === "AVAILABLE") {
    if (horizon.observationCount < 2)
      throw new Error("Descriptive deviation needs two observations.");
    assertDecimal(horizon.sampleStandardDeviation.value, "sample deviation");
    if (Number(horizon.sampleStandardDeviation.value) < 0)
      throw new Error("Descriptive deviation cannot be negative.");
  } else if (
    horizon.sampleStandardDeviation.status !== "NOT_AVAILABLE" ||
    horizon.sampleStandardDeviation.reason !== "FEWER_THAN_TWO_OBSERVATIONS" ||
    horizon.observationCount !== 1
  ) {
    throw new Error("Historical event-study descriptive deviation is invalid.");
  }
}

function assertDecimal(value: string, fieldName: string): void {
  if (!/^-?\d+(?:\.\d+)?$/u.test(value)) {
    throw new Error(`${fieldName} must be a decimal string.`);
  }
}
