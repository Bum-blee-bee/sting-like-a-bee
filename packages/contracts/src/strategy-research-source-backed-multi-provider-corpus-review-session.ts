import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { AtlasCoreTattooDirection } from "./atlas-core-tattoo-rule.js";
import type { AtlasStrategyResearchEvidenceReviewDisposition } from "./strategy-research-review.js";
import type { StrategyResearchDatasetCase } from "./strategy-research-dataset.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_SESSION_CONTRACT_VERSION =
  "v1" as const;

/**
 * An immutable, exhaustive snapshot of all terminal records available for
 * fact-only review when the v0.4 corpus gate opens. It freezes source facts
 * and review scope; it records neither a market outcome nor a review verdict.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-review-session";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_SESSION_CONTRACT_VERSION;
  readonly sessionId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly state: "FROZEN_FOR_FACT_REVIEW";
  readonly readiness: {
    readonly protocolId: string;
    readonly readinessReportId: string;
    readonly evaluatedAt: string;
  };
  readonly provenance: {
    readonly logId: string;
    readonly logContentDigest: string;
    readonly logEntryIds: readonly string[];
  };
  readonly review: {
    readonly scope: "FACT_ONLY";
    readonly selectionMethod: "ALL_ACTIVE_RECORDS_PER_PROVIDER";
    readonly frozenAt: string;
    readonly allowedDispositions: readonly [
      "FACTS_CONFIRMED",
      "EVIDENCE_INCOMPLETE",
      "SETUP_INVALIDATED",
      "NO_TRADE",
    ];
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderCorpusReviewSessionStratum;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderCorpusReviewSessionStratum;
    };
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/** A single terminal packet frozen into one fixed provider review scope. */
export interface SourceBackedMultiProviderCorpusReviewSessionItem {
  readonly logEntryId: string;
  readonly retainedAt: string;
  readonly packetId: string;
  readonly packetContentDigest: string;
  readonly capturedAt: string;
  readonly sourceReviewPacketId: string;
  readonly structureSnapshotId: string;
  readonly executionSnapshotId: string;
  readonly datasetEntryId: string;
  readonly recordId: string;
  readonly case: StrategyResearchDatasetCase;
  readonly direction: AtlasCoreTattooDirection;
}

export interface SourceBackedMultiProviderCorpusReviewSessionStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly items: readonly SourceBackedMultiProviderCorpusReviewSessionItem[];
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

const allowedDispositions: readonly AtlasStrategyResearchEvidenceReviewDisposition[] =
  ["FACTS_CONFIRMED", "EVIDENCE_INCOMPLETE", "SETUP_INVALIDATED", "NO_TRADE"];
const datasetCases: readonly StrategyResearchDatasetCase[] = [
  "FIRST_ENTRY_CANDIDATE",
  "CONFIRMED_CANDIDATE",
  "NO_TRADE",
  "SETUP_INVALIDATED",
  "AWAITING_CONFIRMATION",
  "AWAITING_DATA",
];
const directions: readonly AtlasCoreTattooDirection[] = ["LONG", "SHORT"];

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-review-session" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_REVIEW_SESSION_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.state !== "FROZEN_FOR_FACT_REVIEW"
  ) {
    throw new Error("Multi-provider corpus review session is invalid.");
  }
  assertIdentifier(input.sessionId, "sessionId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertReadiness(input.readiness, input.createdAt);
  assertProvenance(input.provenance);
  assertReview(input.review, input.provenance, input.createdAt);
  assertResearchOnlyBoundary(input);
}

function assertReadiness(
  readiness: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession["readiness"],
  createdAt: string,
): void {
  assertIdentifier(readiness.protocolId, "readiness.protocolId");
  assertIdentifier(readiness.readinessReportId, "readiness.readinessReportId");
  assertUtcTimestamp(readiness.evaluatedAt, "readiness.evaluatedAt");
  if (Date.parse(readiness.evaluatedAt) > Date.parse(createdAt)) {
    throw new Error("A review session cannot precede its readiness report.");
  }
}

function assertProvenance(
  provenance: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession["provenance"],
): void {
  assertIdentifier(provenance.logId, "provenance.logId");
  assertDigest(provenance.logContentDigest, "review-session log");
  if (provenance.logEntryIds.length === 0) {
    throw new Error("A review session requires a non-empty log snapshot.");
  }
  assertUniqueIdentifiers(provenance.logEntryIds, "provenance.logEntryIds");
}

function assertReview(
  review: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession["review"],
  provenance: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession["provenance"],
  createdAt: string,
): void {
  if (
    review.scope !== "FACT_ONLY" ||
    review.selectionMethod !== "ALL_ACTIVE_RECORDS_PER_PROVIDER"
  ) {
    throw new Error("Multi-provider corpus review scope is invalid.");
  }
  assertUtcTimestamp(review.frozenAt, "review.frozenAt");
  if (Date.parse(review.frozenAt) !== Date.parse(createdAt)) {
    throw new Error("A review session must freeze at creation.");
  }
  if (
    review.allowedDispositions.length !== allowedDispositions.length ||
    review.allowedDispositions.some(
      (value, index) => value !== allowedDispositions[index],
    )
  ) {
    throw new Error(
      "Multi-provider corpus review disposition vocabulary is invalid.",
    );
  }

  const logEntryIds = new Set(provenance.logEntryIds);
  const seenLogEntryIds = new Set<string>();
  const seenPacketIds = new Set<string>();
  const seenRecordIds = new Set<string>();
  assertStratum(
    review.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
    logEntryIds,
    seenLogEntryIds,
    seenPacketIds,
    seenRecordIds,
  );
  assertStratum(
    review.strata.BITSTAMP_SOL_USD_SPOT,
    "BITSTAMP_SOL_USD_SPOT",
    logEntryIds,
    seenLogEntryIds,
    seenPacketIds,
    seenRecordIds,
  );
}

function assertStratum(
  stratum: SourceBackedMultiProviderCorpusReviewSessionStratum,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
  logEntryIds: ReadonlySet<string>,
  seenLogEntryIds: Set<string>,
  seenPacketIds: Set<string>,
  seenRecordIds: Set<string>,
): void {
  if (
    stratum.sourceProfileId !== sourceProfileId ||
    stratum.items.length === 0
  ) {
    throw new Error("Multi-provider corpus review stratum is invalid.");
  }
  let previousRetainedAt: string | undefined;
  for (const item of stratum.items) {
    assertReviewSessionItem(item, logEntryIds);
    assertUnique(item.logEntryId, seenLogEntryIds, "review item log entry IDs");
    assertUnique(item.packetId, seenPacketIds, "review item packet IDs");
    assertUnique(item.recordId, seenRecordIds, "review item record IDs");
    if (
      previousRetainedAt !== undefined &&
      Date.parse(item.retainedAt) < Date.parse(previousRetainedAt)
    ) {
      throw new Error(
        "Multi-provider corpus review items must be retained in order.",
      );
    }
    previousRetainedAt = item.retainedAt;
  }
}

function assertReviewSessionItem(
  item: SourceBackedMultiProviderCorpusReviewSessionItem,
  logEntryIds: ReadonlySet<string>,
): void {
  assertIdentifier(item.logEntryId, "review item logEntryId");
  if (!logEntryIds.has(item.logEntryId)) {
    throw new Error("A review item must belong to the frozen log snapshot.");
  }
  assertUtcTimestamp(item.retainedAt, "review item retainedAt");
  assertIdentifier(item.packetId, "review item packetId");
  assertDigest(item.packetContentDigest, "review item packet");
  assertUtcTimestamp(item.capturedAt, "review item capturedAt");
  if (Date.parse(item.retainedAt) < Date.parse(item.capturedAt)) {
    throw new Error("A review item cannot be retained before capture.");
  }
  assertIdentifier(
    item.sourceReviewPacketId,
    "review item sourceReviewPacketId",
  );
  assertIdentifier(item.structureSnapshotId, "review item structureSnapshotId");
  assertIdentifier(item.executionSnapshotId, "review item executionSnapshotId");
  assertIdentifier(item.datasetEntryId, "review item datasetEntryId");
  assertIdentifier(item.recordId, "review item recordId");
  if (
    !datasetCases.includes(item.case) ||
    !directions.includes(item.direction)
  ) {
    throw new Error(
      "Multi-provider corpus review item classification is invalid.",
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
      "Multi-provider corpus review operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertUniqueIdentifiers(
  values: readonly string[],
  fieldName: string,
): void {
  const unique = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    assertUnique(value, unique, fieldName);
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

function assertDigest(value: string, description: string): void {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(
      `Source-backed multi-provider ${description} digest is invalid.`,
    );
  }
}
