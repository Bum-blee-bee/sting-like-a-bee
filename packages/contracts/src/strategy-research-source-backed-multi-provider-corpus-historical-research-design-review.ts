import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign,
} from "./strategy-research-source-backed-multi-provider-corpus-historical-research-design.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;

/**
 * A founder's bounded acknowledgement of a generated methodology design. It
 * does not authorize the later research action, corpus admission, outcomes,
 * performance, risk, or execution.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewedAt: string;
  readonly reviewer: {
    readonly reviewerId: string;
    readonly role: "FOUNDER";
  };
  readonly design: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign;
  readonly decision: "DESIGN_BOUNDARIES_ACKNOWLEDGED";
  readonly acknowledgements: readonly [
    "PROVIDER_STRATA_REMAIN_SEPARATE",
    "OUTCOMES_REMAIN_EXCLUDED",
    "CORPUS_ADMISSION_REMAINS_PROHIBITED",
    "PERFORMANCE_METRICS_REMAIN_PROHIBITED",
    "RISK_DEFINITION_REMAINS_PROHIBITED",
    "EXECUTION_AUTHORITY_REMAINS_PROHIBITED",
    "HISTORICAL_RESEARCH_REMAINS_NOT_STARTED",
  ];
  readonly historicalResearch: {
    readonly status: "NOT_STARTED";
    readonly reason: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review-ledger-entry";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly review: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/** A local append-only record of founder methodology-design reviews. */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review-ledger";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_CONTRACT_VERSION;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry[];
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_CONTRACT_VERSION ||
    input.decision !== "DESIGN_BOUNDARIES_ACKNOWLEDGED"
  ) {
    throw new Error("Historical research design founder review is invalid.");
  }
  assertIdentifier(input.reviewId, "reviewId");
  assertUtcTimestamp(input.reviewedAt, "reviewedAt");
  assertIdentifier(input.reviewer.reviewerId, "reviewer.reviewerId");
  if (input.reviewer.role !== "FOUNDER") {
    throw new Error("Historical research design review requires a founder.");
  }
  const design =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesign(
      input.design,
    );
  if (Date.parse(input.reviewedAt) < Date.parse(design.designedAt)) {
    throw new Error("A design review cannot precede the generated design.");
  }
  assertExactArray(
    input.acknowledgements,
    [
      "PROVIDER_STRATA_REMAIN_SEPARATE",
      "OUTCOMES_REMAIN_EXCLUDED",
      "CORPUS_ADMISSION_REMAINS_PROHIBITED",
      "PERFORMANCE_METRICS_REMAIN_PROHIBITED",
      "RISK_DEFINITION_REMAINS_PROHIBITED",
      "EXECUTION_AUTHORITY_REMAINS_PROHIBITED",
      "HISTORICAL_RESEARCH_REMAINS_NOT_STARTED",
    ],
    "historical research design acknowledgements",
  );
  if (input.historicalResearch.status !== "NOT_STARTED") {
    throw new Error(
      "A founder design review cannot start historical research.",
    );
  }
  assertIdentifier(
    input.historicalResearch.reason,
    "historicalResearch.reason",
  );
  assertResearchOnlyBoundary(input);
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review-ledger-entry" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Historical research design review ledger entry is invalid.",
    );
  }
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  const review =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReview(
      input.review,
    );
  if (Date.parse(input.recordedAt) < Date.parse(review.reviewedAt)) {
    throw new Error("A design review ledger entry cannot precede its review.");
  }
  assertIntegrity(
    input.integrity,
    "historical research design review ledger entry",
  );
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedger,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-historical-research-design-founder-review-ledger" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_HISTORICAL_RESEARCH_DESIGN_FOUNDER_REVIEW_LEDGER_CONTRACT_VERSION ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error("Historical research design review ledger is invalid.");
  }
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error("A design review ledger cannot update before creation.");
  }
  const ledgerEntryIds = new Set<string>();
  const reviewIds = new Set<string>();
  const designIds = new Set<string>();
  let previousRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchSourceBackedMultiProviderCorpusHistoricalResearchDesignFounderReviewLedgerEntry(
      entry,
    );
    assertUnique(
      entry.ledgerEntryId,
      ledgerEntryIds,
      "historical research design review ledger entry IDs",
    );
    assertUnique(
      entry.review.reviewId,
      reviewIds,
      "historical research design review IDs",
    );
    assertUnique(
      entry.review.design.designId,
      designIds,
      "historical research design IDs",
    );
    if (Date.parse(entry.recordedAt) < Date.parse(previousRecordedAt)) {
      throw new Error(
        "Historical research design review ledger entries must be ordered.",
      );
    }
    previousRecordedAt = entry.recordedAt;
  }
  if (
    input.entries.length > 0 &&
    Date.parse(input.updatedAt) !== Date.parse(previousRecordedAt)
  ) {
    throw new Error(
      "A design review ledger update must equal its latest entry.",
    );
  }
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

function assertIntegrity(
  integrity: { readonly algorithm: "SHA-256"; readonly contentDigest: string },
  fieldName: string,
): void {
  if (
    integrity.algorithm !== "SHA-256" ||
    !/^[a-f0-9]{64}$/u.test(integrity.contentDigest)
  ) {
    throw new Error(`${fieldName} integrity is invalid.`);
  }
}

function assertUnique(
  value: string,
  values: Set<string>,
  fieldName: string,
): void {
  if (values.has(value)) {
    throw new Error(`${fieldName} must be unique.`);
  }
  values.add(value);
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Historical research design review boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
