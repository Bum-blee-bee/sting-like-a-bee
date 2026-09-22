import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-measurement-definition.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;

export const HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_ACKNOWLEDGEMENTS = [
  "PRESERVED_FOUNDER_EVIDENCE_ONLY",
  "PROVIDER_STRATA_REMAIN_SEPARATE",
  "NO_ADDITIONAL_PROVIDER_READS",
  "NO_CROSS_PROVIDER_COMPARISON",
  "CONTIGUOUS_CLOSED_SAME_PROVIDER_BARS_REQUIRED",
  "NO_SIMULATED_ENTRY_OR_EXIT",
  "NO_PERFORMANCE_METRICS",
  "NO_RISK_DEFINITION",
  "NO_EXECUTION_AUTHORITY",
  "EVENT_STUDY_ACTION_LIMITED_TO_DEFINED_MEASURE",
] as const;

/**
 * Explicit, bounded permission to calculate the already-defined factual event
 * study. It is not the study itself and cannot authorize trading behaviour.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewedAt: string;
  readonly reviewer: { readonly reviewerId: string; readonly role: "FOUNDER" };
  readonly measurementDefinition: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition;
  readonly decision: "EVENT_STUDY_ACTION_APPROVED";
  readonly acknowledgements: readonly (typeof HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_ACKNOWLEDGEMENTS)[number][];
  readonly authorization: {
    readonly scope: "FROZEN_FOUNDER_EVIDENCE_EVENT_STUDY_ONLY";
    readonly providerTreatment: "SEPARATE_REQUIRED";
    readonly additionalProviderReads: "PROHIBITED";
  };
  readonly historicalResearch: {
    readonly status: "ACTION_APPROVED_NOT_STARTED";
    readonly reason: string;
  };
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

export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review-ledger-entry";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly review: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review-ledger";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_CONTRACT_VERSION;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry[];
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_CONTRACT_VERSION ||
    input.decision !== "EVENT_STUDY_ACTION_APPROVED"
  )
    throw new Error("Historical event-study action review is invalid.");
  assertIdentifier(input.reviewId, "reviewId");
  assertUtcTimestamp(input.reviewedAt, "reviewedAt");
  assertIdentifier(input.reviewer.reviewerId, "reviewer.reviewerId");
  if (input.reviewer.role !== "FOUNDER")
    throw new Error("Historical event-study action review requires a founder.");
  const definition =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyMeasurementDefinition(
      input.measurementDefinition,
    );
  if (Date.parse(input.reviewedAt) < Date.parse(definition.definedAt))
    throw new Error(
      "An event-study action review cannot precede its measurement definition.",
    );
  if (definition.state !== "MEASUREMENT_DEFINED_ACTION_PENDING")
    throw new Error(
      "An event-study action review requires the action-pending measurement definition.",
    );
  assertExactArray(
    input.acknowledgements,
    HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_ACKNOWLEDGEMENTS,
    "historical event-study action acknowledgements",
  );
  if (
    input.authorization.scope !== "FROZEN_FOUNDER_EVIDENCE_EVENT_STUDY_ONLY" ||
    input.authorization.providerTreatment !== "SEPARATE_REQUIRED" ||
    input.authorization.additionalProviderReads !== "PROHIBITED"
  )
    throw new Error("Historical event-study action authorization is invalid.");
  if (
    input.historicalResearch.status !== "ACTION_APPROVED_NOT_STARTED" ||
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  )
    throw new Error(
      "Historical event-study action review boundary is invalid.",
    );
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review-ledger-entry" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION
  )
    throw new Error(
      "Historical event-study action review ledger entry is invalid.",
    );
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  const review =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReview(
      input.review,
    );
  if (Date.parse(input.recordedAt) < Date.parse(review.reviewedAt))
    throw new Error(
      "An event-study action review ledger entry cannot precede its review.",
    );
  assertIntegrity(
    input.integrity,
    "historical event-study action review ledger entry",
  );
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedger,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-event-study-action-review-ledger" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_EVENT_STUDY_ACTION_REVIEW_LEDGER_CONTRACT_VERSION ||
    input.mode !== "RESEARCH"
  )
    throw new Error("Historical event-study action review ledger is invalid.");
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt))
    throw new Error(
      "An event-study action review ledger cannot update before creation.",
    );
  const entryIds = new Set<string>();
  const reviewIds = new Set<string>();
  const definitionIds = new Set<string>();
  let previousRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchEventStudyActionReviewLedgerEntry(
      entry,
    );
    assertUnique(
      entry.ledgerEntryId,
      entryIds,
      "historical event-study action review ledger entry IDs",
    );
    assertUnique(
      entry.review.reviewId,
      reviewIds,
      "historical event-study action review IDs",
    );
    assertUnique(
      entry.review.measurementDefinition.definitionId,
      definitionIds,
      "historical event-study measurement definition IDs",
    );
    if (Date.parse(entry.recordedAt) < Date.parse(previousRecordedAt))
      throw new Error(
        "Historical event-study action review ledger entries must be ordered.",
      );
    previousRecordedAt = entry.recordedAt;
  }
  if (
    input.entries.length > 0 &&
    Date.parse(input.updatedAt) !== Date.parse(previousRecordedAt)
  )
    throw new Error(
      "An event-study action review ledger update must equal its latest entry.",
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
  )
    throw new Error(`${fieldName} is invalid.`);
}
function assertIntegrity(
  integrity: { readonly algorithm: "SHA-256"; readonly contentDigest: string },
  fieldName: string,
): void {
  if (
    integrity.algorithm !== "SHA-256" ||
    !/^[a-f0-9]{64}$/u.test(integrity.contentDigest)
  )
    throw new Error(`${fieldName} integrity is invalid.`);
}
function assertUnique(
  value: string,
  values: Set<string>,
  fieldName: string,
): void {
  if (values.has(value)) throw new Error(`${fieldName} must be unique.`);
  values.add(value);
}
