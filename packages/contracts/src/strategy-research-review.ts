import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_AUDIT_CONTRACT_VERSION =
  "v1" as const;

export type AtlasStrategyResearchEvidenceReviewDisposition =
  "FACTS_CONFIRMED" | "EVIDENCE_INCOMPLETE" | "SETUP_INVALIDATED" | "NO_TRADE";

export type AtlasStrategyResearchEvidenceReviewReasonCode =
  | "STRUCTURE_CONFIRMED"
  | "CLOSED_BAR_FACTS_CONFIRMED"
  | "ARTIFACT_MISSING"
  | "TIMESTAMP_UNVERIFIABLE"
  | "STRUCTURE_INCOMPLETE"
  | "INVALIDATION_OBSERVED"
  | "NO_TRADE_CRITERION_OBSERVED";

/**
 * A post-admission, immutable review of one archived founder-evidence entry.
 * The review records only whether its stated facts are usable for later
 * research. It never judges market outcome or approves a trade.
 */
export interface AtlasStrategyResearchEvidenceReview {
  readonly kind: "atlas.strategy-research-evidence-review";
  readonly schemaVersion: ContractVersion;
  readonly reviewId: string;
  readonly reviewedAt: string;
  readonly source: "atlas-research-review";
  readonly mode: "RESEARCH";
  readonly reviewer: {
    readonly reviewerId: string;
    readonly role: "FOUNDER" | "RESEARCH_REVIEWER";
  };
  readonly evidence: {
    readonly archiveId: string;
    readonly archiveEntryId: string;
    readonly admissionId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
    readonly datasetEntryId: string;
    readonly recordId: string;
    readonly tattooRuleEvaluationId: string;
    readonly contentDigest: string;
  };
  readonly disposition: AtlasStrategyResearchEvidenceReviewDisposition;
  readonly rationale: {
    readonly reasonCodes: readonly AtlasStrategyResearchEvidenceReviewReasonCode[];
    readonly notes?: string;
  };
  readonly risk: {
    readonly status: "NOT_EVALUATED";
    readonly reason: string;
  };
  readonly execution: {
    readonly status: "UNAVAILABLE";
    readonly reason: string;
  };
}

export interface AtlasStrategyResearchEvidenceReviewLedgerEntry {
  readonly kind: "atlas.strategy-research-evidence-review-ledger-entry";
  readonly schemaVersion: ContractVersion;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly review: AtlasStrategyResearchEvidenceReview;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * Append-only local-development seam for preserved review decisions. A future
 * durable adapter can replace it without changing the review contract.
 */
export interface AtlasStrategyResearchEvidenceReviewLedger {
  readonly kind: "atlas.strategy-research-evidence-review-ledger";
  readonly schemaVersion: ContractVersion;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchEvidenceReviewLedgerEntry[];
}

/**
 * Audit result for the evidence-review ledger. It measures traceability and
 * review coverage only, explicitly excluding strategy performance and orders.
 */
export interface AtlasStrategyResearchEvidenceReviewLedgerAuditReport {
  readonly kind: "atlas.strategy-research-evidence-review-ledger-audit-report";
  readonly schemaVersion: ContractVersion;
  readonly auditId: string;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly auditedAt: string;
  readonly inputs: {
    readonly ledgerEntryIds: readonly string[];
  };
  readonly state: "EMPTY" | "VERIFIED";
  readonly coverage: {
    readonly reviewedEvidence: number;
    readonly factsConfirmed: number;
    readonly evidenceIncomplete: number;
    readonly invalidated: number;
    readonly noTrade: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly verifiedLedgerEntries: number;
    readonly verifiedContentDigests: number;
  };
  readonly research: {
    readonly status: "NOT_VALIDATED";
    readonly reason: string;
  };
  readonly risk: {
    readonly status: "NOT_EVALUATED";
    readonly reason: string;
  };
  readonly execution: {
    readonly status: "UNAVAILABLE";
    readonly reason: string;
  };
}

const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const sha256Pattern = /^[a-f0-9]{64}$/;
const reviewDispositionValues: readonly AtlasStrategyResearchEvidenceReviewDisposition[] =
  ["FACTS_CONFIRMED", "EVIDENCE_INCOMPLETE", "SETUP_INVALIDATED", "NO_TRADE"];
const reasonCodeValues: readonly AtlasStrategyResearchEvidenceReviewReasonCode[] =
  [
    "STRUCTURE_CONFIRMED",
    "CLOSED_BAR_FACTS_CONFIRMED",
    "ARTIFACT_MISSING",
    "TIMESTAMP_UNVERIFIABLE",
    "STRUCTURE_INCOMPLETE",
    "INVALIDATION_OBSERVED",
    "NO_TRADE_CRITERION_OBSERVED",
  ];

export function createAtlasStrategyResearchEvidenceReview(
  input: AtlasStrategyResearchEvidenceReview,
): AtlasStrategyResearchEvidenceReview {
  assertAtlasStrategyResearchEvidenceReview(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceReview(
  input: AtlasStrategyResearchEvidenceReview,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-review") {
    throw new Error("Evidence review kind is invalid.");
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research evidence review version.");
  }

  assertIdentifier(input.reviewId, "reviewId");
  assertUtcTimestamp(input.reviewedAt, "reviewedAt");
  if (input.source !== "atlas-research-review" || input.mode !== "RESEARCH") {
    throw new Error("Evidence reviews are restricted to RESEARCH mode.");
  }

  assertIdentifier(input.reviewer.reviewerId, "reviewer.reviewerId");
  if (
    input.reviewer.role !== "FOUNDER" &&
    input.reviewer.role !== "RESEARCH_REVIEWER"
  ) {
    throw new Error("Evidence review reviewer role is invalid.");
  }

  for (const [fieldName, value] of Object.entries(input.evidence)) {
    assertIdentifier(value, `evidence.${fieldName}`);
  }
  if (!sha256Pattern.test(input.evidence.contentDigest)) {
    throw new Error(
      "Evidence review requires a lowercase SHA-256 content digest.",
    );
  }

  assertEnumValue(input.disposition, reviewDispositionValues, "disposition");
  assertNonEmptyArray(input.rationale.reasonCodes, "rationale.reasonCodes");
  const reasonCodes = new Set<AtlasStrategyResearchEvidenceReviewReasonCode>();
  for (const reasonCode of input.rationale.reasonCodes) {
    assertEnumValue(reasonCode, reasonCodeValues, "rationale.reasonCodes");
    if (reasonCodes.has(reasonCode)) {
      throw new Error("rationale.reasonCodes must not contain duplicates.");
    }
    reasonCodes.add(reasonCode);
  }
  assertDispositionRationale(input.disposition, reasonCodes);

  if (input.rationale.notes !== undefined) {
    assertIdentifier(input.rationale.notes, "rationale.notes");
  }

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Evidence reviews cannot approve risk or execution.");
  }
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

export function createAtlasStrategyResearchEvidenceReviewLedgerEntry(
  input: AtlasStrategyResearchEvidenceReviewLedgerEntry,
): AtlasStrategyResearchEvidenceReviewLedgerEntry {
  assertAtlasStrategyResearchEvidenceReviewLedgerEntry(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceReviewLedgerEntry(
  input: AtlasStrategyResearchEvidenceReviewLedgerEntry,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-review-ledger-entry") {
    throw new Error("Evidence review ledger entry kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research evidence review ledger entry version.",
    );
  }
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertAtlasStrategyResearchEvidenceReview(input.review);
  if (Date.parse(input.recordedAt) < Date.parse(input.review.reviewedAt)) {
    throw new Error("Evidence review ledger entry cannot precede its review.");
  }
  if (
    input.integrity.algorithm !== "SHA-256" ||
    !sha256Pattern.test(input.integrity.contentDigest)
  ) {
    throw new Error(
      "Evidence review ledger entry requires a lowercase SHA-256 digest.",
    );
  }
}

export function createAtlasStrategyResearchEvidenceReviewLedger(
  input: AtlasStrategyResearchEvidenceReviewLedger,
): AtlasStrategyResearchEvidenceReviewLedger {
  assertAtlasStrategyResearchEvidenceReviewLedger(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceReviewLedger(
  input: AtlasStrategyResearchEvidenceReviewLedger,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-review-ledger") {
    throw new Error("Evidence review ledger kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research evidence review ledger version.",
    );
  }
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error(
      "Evidence review ledger updatedAt cannot precede createdAt.",
    );
  }
  if (input.mode !== "RESEARCH") {
    throw new Error("Evidence review ledgers are restricted to RESEARCH mode.");
  }

  const ledgerEntryIds = new Set<string>();
  const reviewIds = new Set<string>();
  const reviewedEvidence = new Set<string>();
  let priorRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchEvidenceReviewLedgerEntry(entry);
    assertUnique(
      entry.ledgerEntryId,
      ledgerEntryIds,
      "evidence review ledger entry IDs",
    );
    assertUnique(entry.review.reviewId, reviewIds, "evidence review IDs");
    assertUnique(
      `${entry.review.evidence.archiveEntryId}:${entry.review.evidence.datasetEntryId}`,
      reviewedEvidence,
      "reviewed evidence identities",
    );
    if (Date.parse(entry.recordedAt) < Date.parse(priorRecordedAt)) {
      throw new Error(
        "Evidence review ledger entries must be ordered by recordedAt.",
      );
    }
    priorRecordedAt = entry.recordedAt;
  }
}

export function createAtlasStrategyResearchEvidenceReviewLedgerAuditReport(
  input: AtlasStrategyResearchEvidenceReviewLedgerAuditReport,
): AtlasStrategyResearchEvidenceReviewLedgerAuditReport {
  assertAtlasStrategyResearchEvidenceReviewLedgerAuditReport(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceReviewLedgerAuditReport(
  input: AtlasStrategyResearchEvidenceReviewLedgerAuditReport,
): void {
  if (
    input.kind !== "atlas.strategy-research-evidence-review-ledger-audit-report"
  ) {
    throw new Error("Evidence review ledger audit report kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_AUDIT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research evidence review audit version.",
    );
  }
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Evidence review ledger audits are restricted to RESEARCH mode.",
    );
  }

  const ledgerEntryIds = new Set<string>();
  for (const ledgerEntryId of input.inputs.ledgerEntryIds) {
    assertIdentifier(ledgerEntryId, "inputs.ledgerEntryIds");
    assertUnique(
      ledgerEntryId,
      ledgerEntryIds,
      "evidence review audit entry IDs",
    );
  }
  for (const [fieldName, value] of Object.entries(input.coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }
  if (
    input.coverage.reviewedEvidence !== input.inputs.ledgerEntryIds.length ||
    input.coverage.reviewedEvidence !==
      input.coverage.factsConfirmed +
        input.coverage.evidenceIncomplete +
        input.coverage.invalidated +
        input.coverage.noTrade
  ) {
    throw new Error(
      "Evidence review ledger audit coverage partitions are inconsistent.",
    );
  }
  if (
    input.state === "EMPTY" &&
    (input.inputs.ledgerEntryIds.length !== 0 ||
      input.coverage.reviewedEvidence !== 0)
  ) {
    throw new Error("An EMPTY evidence review audit cannot report coverage.");
  }
  if (
    input.state === "VERIFIED" &&
    (input.inputs.ledgerEntryIds.length === 0 ||
      input.coverage.reviewedEvidence === 0)
  ) {
    throw new Error(
      "A VERIFIED evidence review audit requires reviewed evidence.",
    );
  }
  if (
    input.integrity.status !== "VERIFIED" ||
    input.integrity.verifiedLedgerEntries !==
      input.inputs.ledgerEntryIds.length ||
    input.integrity.verifiedContentDigests !==
      input.inputs.ledgerEntryIds.length
  ) {
    throw new Error(
      "Evidence review ledger audit integrity fields are inconsistent.",
    );
  }
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Evidence review ledger audits cannot validate research, risk, or execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertDispositionRationale(
  disposition: AtlasStrategyResearchEvidenceReviewDisposition,
  reasonCodes: ReadonlySet<AtlasStrategyResearchEvidenceReviewReasonCode>,
): void {
  const requirements: Record<
    AtlasStrategyResearchEvidenceReviewDisposition,
    readonly AtlasStrategyResearchEvidenceReviewReasonCode[]
  > = {
    FACTS_CONFIRMED: ["STRUCTURE_CONFIRMED", "CLOSED_BAR_FACTS_CONFIRMED"],
    EVIDENCE_INCOMPLETE: [
      "ARTIFACT_MISSING",
      "TIMESTAMP_UNVERIFIABLE",
      "STRUCTURE_INCOMPLETE",
    ],
    SETUP_INVALIDATED: ["INVALIDATION_OBSERVED"],
    NO_TRADE: ["NO_TRADE_CRITERION_OBSERVED"],
  };
  const required = requirements[disposition];
  const rationaleIsSufficient =
    disposition === "FACTS_CONFIRMED"
      ? required.every((reasonCode) => reasonCodes.has(reasonCode))
      : required.some((reasonCode) => reasonCodes.has(reasonCode));
  if (!rationaleIsSufficient) {
    throw new Error(
      "Evidence review rationale does not support its disposition.",
    );
  }
}

function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}

function assertNonEmptyArray<T>(value: readonly T[], fieldName: string): void {
  if (value.length === 0) {
    throw new Error(`${fieldName} must contain at least one item.`);
  }
}

function assertEnumValue<T extends string>(
  value: string,
  values: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!values.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}

function assertUnique(
  value: string,
  values: Set<string>,
  fieldName: string,
): void {
  if (values.has(value)) {
    throw new Error(`${fieldName} must not contain duplicates.`);
  }
  values.add(value);
}
