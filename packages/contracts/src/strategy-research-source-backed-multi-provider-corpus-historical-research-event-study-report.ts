import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Provider-separated factual observations produced from one already-authorized
 * frozen-evidence event study. It intentionally contains no P&L, performance,
 * risk, simulated order, or execution field.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_REPORT_CONTRACT_VERSION;
  readonly reportId: string;
  readonly generatedAt: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly inputs: {
    readonly packetLog: {
      readonly logId: string;
      readonly contentDigest: string;
      readonly logEntryIds: readonly string[];
    };
    readonly factReviewLedger: {
      readonly ledgerId: string;
      readonly updatedAt: string;
    };
    readonly actionReview: {
      readonly reviewId: string;
      readonly measurementDefinitionId: string;
    };
  };
  readonly methodology: {
    readonly model: "EVENT_STUDY";
    readonly confirmationBoundary: "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION";
    readonly measure: "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS";
    readonly horizons: readonly [1, 2, 4, 8];
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly additionalProviderReads: "PROHIBITED";
  };
  readonly strata: {
    readonly HYPERLIQUID_SOL_USD_PERP: HistoricalResearchEventStudyReportStratum;
    readonly BITSTAMP_SOL_USD_SPOT: HistoricalResearchEventStudyReportStratum;
  };
  readonly state: "COMPLETED_ON_FROZEN_EVIDENCE";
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

export interface HistoricalResearchEventStudyReportStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly eligibleClosedConfirmations: number;
  readonly observations: readonly HistoricalResearchEventStudyReportObservation[];
  readonly excluded: readonly {
    readonly logEntryId: string;
    readonly reason:
      | "FACT_REVIEW_NOT_CONFIRMED"
      | "NECKLINE_NOT_CLOSED"
      | "CONFIRMATION_CLOSE_UNVERIFIABLE"
      | "INSUFFICIENT_CONTIGUOUS_FROZEN_BARS";
  }[];
}

export interface HistoricalResearchEventStudyReportObservation {
  readonly logEntryId: string;
  readonly recordId: string;
  readonly direction: "LONG" | "SHORT";
  readonly confirmation: { readonly closedAt: string; readonly close: string };
  readonly horizons: readonly [
    HistoricalResearchEventStudyReportHorizon,
    HistoricalResearchEventStudyReportHorizon,
    HistoricalResearchEventStudyReportHorizon,
    HistoricalResearchEventStudyReportHorizon,
  ];
}

export interface HistoricalResearchEventStudyReportHorizon {
  readonly closedBarsAfterConfirmation: 1 | 2 | 4 | 8;
  readonly minutesAfterConfirmation: 15 | 30 | 60 | 120;
  readonly closedAt: string;
  readonly close: string;
  readonly directionallySignedCloseDisplacementBps: string;
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_REPORT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "COMPLETED_ON_FROZEN_EVIDENCE"
  )
    throw new Error("Historical event-study report is invalid.");
  assertIdentifier(input.reportId, "reportId");
  assertUtcTimestamp(input.generatedAt, "generatedAt");
  assertIdentifier(input.inputs.packetLog.logId, "inputs.packetLog.logId");
  assertDigest(
    input.inputs.packetLog.contentDigest,
    "inputs.packetLog.contentDigest",
  );
  input.inputs.packetLog.logEntryIds.forEach((value) =>
    assertIdentifier(value, "inputs.packetLog.logEntryIds"),
  );
  assertIdentifier(
    input.inputs.factReviewLedger.ledgerId,
    "inputs.factReviewLedger.ledgerId",
  );
  assertUtcTimestamp(
    input.inputs.factReviewLedger.updatedAt,
    "inputs.factReviewLedger.updatedAt",
  );
  assertIdentifier(
    input.inputs.actionReview.reviewId,
    "inputs.actionReview.reviewId",
  );
  assertIdentifier(
    input.inputs.actionReview.measurementDefinitionId,
    "inputs.actionReview.measurementDefinitionId",
  );
  if (
    input.methodology.model !== "EVENT_STUDY" ||
    input.methodology.confirmationBoundary !==
      "CLOSED_DIRECTIONAL_15M_NECKLINE_CONFIRMATION" ||
    input.methodology.measure !==
      "DIRECTIONALLY_SIGNED_CLOSE_DISPLACEMENT_BPS" ||
    input.methodology.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.methodology.additionalProviderReads !== "PROHIBITED" ||
    input.methodology.horizons.join(",") !== "1,2,4,8"
  )
    throw new Error("Historical event-study report methodology is invalid.");
  assertStratum(
    input.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratum(input.strata.BITSTAMP_SOL_USD_SPOT, "BITSTAMP_SOL_USD_SPOT");
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  )
    throw new Error("Historical event-study report boundary is invalid.");
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertStratum(
  stratum: HistoricalResearchEventStudyReportStratum,
  expectedProfile: SourceBackedMultiProviderSourceProfileId,
): void {
  if (
    stratum.sourceProfileId !== expectedProfile ||
    !Number.isInteger(stratum.eligibleClosedConfirmations) ||
    stratum.eligibleClosedConfirmations < stratum.observations.length
  )
    throw new Error("Historical event-study report stratum is invalid.");
  const ids = new Set<string>();
  for (const observation of stratum.observations) {
    assertIdentifier(observation.logEntryId, "observation.logEntryId");
    assertIdentifier(observation.recordId, "observation.recordId");
    if (ids.has(observation.logEntryId))
      throw new Error(
        "Historical event-study observations must be unique per stratum.",
      );
    ids.add(observation.logEntryId);
    assertUtcTimestamp(
      observation.confirmation.closedAt,
      "observation.confirmation.closedAt",
    );
    assertDecimal(
      observation.confirmation.close,
      "observation.confirmation.close",
    );
    const expected = [1, 2, 4, 8];
    observation.horizons.forEach((horizon, index) => {
      if (
        horizon.closedBarsAfterConfirmation !== expected[index] ||
        horizon.minutesAfterConfirmation !== expected[index] * 15
      )
        throw new Error("Historical event-study horizon is invalid.");
      assertUtcTimestamp(horizon.closedAt, "horizon.closedAt");
      assertDecimal(horizon.close, "horizon.close");
      assertDecimal(
        horizon.directionallySignedCloseDisplacementBps,
        "horizon.directionallySignedCloseDisplacementBps",
      );
    });
  }
  for (const excluded of stratum.excluded) {
    assertIdentifier(excluded.logEntryId, "excluded.logEntryId");
    if (ids.has(excluded.logEntryId))
      throw new Error(
        "Historical event-study record cannot be observed and excluded.",
      );
  }
}
function assertDigest(value: string, fieldName: string): void {
  if (!/^[a-f0-9]{64}$/u.test(value))
    throw new Error(`${fieldName} must be a SHA-256 digest.`);
}
function assertDecimal(value: string, fieldName: string): void {
  if (!/^-?\d+(?:\.\d+)?$/u.test(value))
    throw new Error(`${fieldName} must be a decimal string.`);
}
