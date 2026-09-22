import type { ContractVersion } from "./market-data.js";
import type { AtlasStrategyResearchEvidenceReviewDisposition } from "./strategy-research-review.js";

export const ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_ELIGIBILITY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_AUDIT_CONTRACT_VERSION =
  "v1" as const;

export type AtlasStrategyResearchReviewSessionEligibilityState =
  | "CAPTURE_IN_PROGRESS"
  | "REVIEW_COVERAGE_INCOMPLETE"
  | "READY_TO_FREEZE_SAMPLE";

/**
 * A procedural gate that precedes freezing a research sample. It measures
 * corpus and review coverage only; it cannot validate a strategy, assess
 * risk, or make execution available.
 */
export interface AtlasStrategyResearchReviewSessionEligibilityReport {
  readonly kind: "atlas.strategy-research-review-session-eligibility-report";
  readonly schemaVersion: ContractVersion;
  readonly reportId: string;
  readonly protocolId: string;
  readonly archiveId: string;
  readonly mode: "RESEARCH";
  readonly evaluatedAt: string;
  readonly inputs: {
    readonly protocolReadinessReportId: string;
    readonly protocolReadinessState:
      "CAPTURE_IN_PROGRESS" | "READY_FOR_PROTOCOL_REVIEW";
    readonly archiveAuditId: string;
    readonly archiveAuditState: "EMPTY" | "VERIFIED";
    readonly archiveEntryIds: readonly string[];
    readonly evidenceReviewLedgerId: string;
    readonly evidenceReviewAuditId: string;
    readonly evidenceReviewAuditState: "EMPTY" | "VERIFIED";
    readonly evidenceReviewLedgerEntryIds: readonly string[];
  };
  readonly state: AtlasStrategyResearchReviewSessionEligibilityState;
  readonly coverage: {
    readonly archivedEvidence: number;
    readonly reviewedEvidence: number;
    readonly unreviewedEvidence: number;
  };
  readonly gates: {
    readonly protocolReadiness: { readonly status: "MET" | "PENDING" };
    readonly archiveIntegrity: { readonly status: "MET" | "PENDING" };
    readonly reviewLedgerIntegrity: { readonly status: "MET" | "PENDING" };
    readonly fullReviewCoverage: { readonly status: "MET" | "PENDING" };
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

export interface AtlasStrategyResearchFrozenSampleItem {
  readonly archiveEntryId: string;
  readonly datasetEntryId: string;
  readonly evidenceReviewLedgerEntryId: string;
  readonly evidenceReviewContentDigest: string;
  readonly reviewId: string;
  readonly reviewDisposition: AtlasStrategyResearchEvidenceReviewDisposition;
  readonly archiveContentDigest: string;
}

/**
 * An immutable, all-admitted-evidence selection for a governed research
 * session. No result, market outcome, target, sizing, or execution field is
 * permitted here. The first method is deliberately exhaustive so a reviewer
 * cannot cherry-pick items after seeing an outcome.
 */
export interface AtlasStrategyResearchReviewSession {
  readonly kind: "atlas.strategy-research-review-session";
  readonly schemaVersion: ContractVersion;
  readonly sessionId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly protocol: {
    readonly protocolId: string;
    readonly readinessReportId: string;
  };
  readonly provenance: {
    readonly archiveId: string;
    readonly archiveAuditId: string;
    readonly evidenceReviewLedgerId: string;
    readonly evidenceReviewAuditId: string;
  };
  readonly sample: {
    readonly selectionMethod: "ALL_ADMITTED_EVIDENCE";
    readonly frozenAt: string;
    readonly items: readonly AtlasStrategyResearchFrozenSampleItem[];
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

export interface AtlasStrategyResearchReviewSessionLedgerEntry {
  readonly kind: "atlas.strategy-research-review-session-ledger-entry";
  readonly schemaVersion: ContractVersion;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly session: AtlasStrategyResearchReviewSession;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * An append-only local-development seam for frozen sample sessions. A durable
 * adapter may replace it later without changing the session contract.
 */
export interface AtlasStrategyResearchReviewSessionLedger {
  readonly kind: "atlas.strategy-research-review-session-ledger";
  readonly schemaVersion: ContractVersion;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchReviewSessionLedgerEntry[];
}

/**
 * This audit verifies frozen-session traceability only. It is deliberately
 * not a research-result, risk, performance, or execution report.
 */
export interface AtlasStrategyResearchReviewSessionLedgerAuditReport {
  readonly kind: "atlas.strategy-research-review-session-ledger-audit-report";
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
    readonly frozenSessions: number;
    readonly frozenEvidence: number;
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

export function createAtlasStrategyResearchReviewSessionEligibilityReport(
  input: AtlasStrategyResearchReviewSessionEligibilityReport,
): AtlasStrategyResearchReviewSessionEligibilityReport {
  assertAtlasStrategyResearchReviewSessionEligibilityReport(input);
  return input;
}

export function assertAtlasStrategyResearchReviewSessionEligibilityReport(
  input: AtlasStrategyResearchReviewSessionEligibilityReport,
): void {
  if (
    input.kind !== "atlas.strategy-research-review-session-eligibility-report"
  ) {
    throw new Error(
      "Strategy Research review-session eligibility kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_ELIGIBILITY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research review-session eligibility version.",
    );
  }

  assertIdentifier(input.reportId, "reportId");
  assertIdentifier(input.protocolId, "protocolId");
  assertIdentifier(input.archiveId, "archiveId");
  assertUtcTimestamp(input.evaluatedAt, "evaluatedAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Review-session eligibility is restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(
    input.inputs.protocolReadinessReportId,
    "inputs.protocolReadinessReportId",
  );
  assertIdentifier(input.inputs.archiveAuditId, "inputs.archiveAuditId");
  assertIdentifierArray(input.inputs.archiveEntryIds, "inputs.archiveEntryIds");
  assertIdentifier(
    input.inputs.evidenceReviewLedgerId,
    "inputs.evidenceReviewLedgerId",
  );
  assertIdentifier(
    input.inputs.evidenceReviewAuditId,
    "inputs.evidenceReviewAuditId",
  );
  assertIdentifierArray(
    input.inputs.evidenceReviewLedgerEntryIds,
    "inputs.evidenceReviewLedgerEntryIds",
  );
  assertEnum(
    input.inputs.protocolReadinessState,
    ["CAPTURE_IN_PROGRESS", "READY_FOR_PROTOCOL_REVIEW"],
    "inputs.protocolReadinessState",
  );
  assertEnum(
    input.inputs.archiveAuditState,
    ["EMPTY", "VERIFIED"],
    "inputs.archiveAuditState",
  );
  assertEnum(
    input.inputs.evidenceReviewAuditState,
    ["EMPTY", "VERIFIED"],
    "inputs.evidenceReviewAuditState",
  );

  assertCoverage(input.coverage);
  if (
    input.coverage.unreviewedEvidence !==
    input.coverage.archivedEvidence - input.coverage.reviewedEvidence
  ) {
    throw new Error("Review-session eligibility coverage is inconsistent.");
  }
  if (
    input.coverage.reviewedEvidence !==
    input.inputs.evidenceReviewLedgerEntryIds.length
  ) {
    throw new Error(
      "Review-session eligibility must preserve every reviewed ledger entry ID.",
    );
  }

  const protocolReady =
    input.inputs.protocolReadinessState === "READY_FOR_PROTOCOL_REVIEW";
  const archiveVerified = input.inputs.archiveAuditState === "VERIFIED";
  const reviewLedgerVerified =
    input.inputs.evidenceReviewAuditState === "VERIFIED";
  const reviewCoverageComplete =
    input.coverage.archivedEvidence > 0 &&
    input.coverage.reviewedEvidence === input.coverage.archivedEvidence;
  assertGate(
    input.gates.protocolReadiness.status,
    protocolReady,
    "protocolReadiness",
  );
  assertGate(
    input.gates.archiveIntegrity.status,
    archiveVerified,
    "archiveIntegrity",
  );
  assertGate(
    input.gates.reviewLedgerIntegrity.status,
    reviewLedgerVerified,
    "reviewLedgerIntegrity",
  );
  assertGate(
    input.gates.fullReviewCoverage.status,
    reviewCoverageComplete,
    "fullReviewCoverage",
  );

  const ready =
    protocolReady &&
    archiveVerified &&
    reviewLedgerVerified &&
    reviewCoverageComplete;
  const expectedState: AtlasStrategyResearchReviewSessionEligibilityState =
    !protocolReady
      ? "CAPTURE_IN_PROGRESS"
      : ready
        ? "READY_TO_FREEZE_SAMPLE"
        : "REVIEW_COVERAGE_INCOMPLETE";
  if (input.state !== expectedState) {
    throw new Error("Review-session eligibility state must match its gates.");
  }
  assertResearchSafety(input);
}

export function createAtlasStrategyResearchReviewSession(
  input: AtlasStrategyResearchReviewSession,
): AtlasStrategyResearchReviewSession {
  assertAtlasStrategyResearchReviewSession(input);
  return input;
}

export function assertAtlasStrategyResearchReviewSession(
  input: AtlasStrategyResearchReviewSession,
): void {
  if (input.kind !== "atlas.strategy-research-review-session") {
    throw new Error("Strategy Research review-session kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research review-session version.");
  }
  assertIdentifier(input.sessionId, "sessionId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Research review sessions are restricted to RESEARCH mode.",
    );
  }
  assertIdentifier(input.protocol.protocolId, "protocol.protocolId");
  assertIdentifier(
    input.protocol.readinessReportId,
    "protocol.readinessReportId",
  );
  for (const [fieldName, value] of Object.entries(input.provenance)) {
    assertIdentifier(value, `provenance.${fieldName}`);
  }
  if (input.sample.selectionMethod !== "ALL_ADMITTED_EVIDENCE") {
    throw new Error(
      "Research review samples must include all admitted evidence.",
    );
  }
  assertUtcTimestamp(input.sample.frozenAt, "sample.frozenAt");
  if (Date.parse(input.sample.frozenAt) !== Date.parse(input.createdAt)) {
    throw new Error("Research review samples must freeze at session creation.");
  }
  if (input.sample.items.length === 0) {
    throw new Error(
      "Research review sessions require a non-empty frozen sample.",
    );
  }

  const sampleIdentities = new Set<string>();
  const ledgerEntryIds = new Set<string>();
  const reviewIds = new Set<string>();
  for (const item of input.sample.items) {
    assertFrozenSampleItem(item);
    assertUnique(
      `${item.archiveEntryId}:${item.datasetEntryId}`,
      sampleIdentities,
      "frozen sample evidence identities",
    );
    assertUnique(
      item.evidenceReviewLedgerEntryId,
      ledgerEntryIds,
      "frozen sample review ledger entry IDs",
    );
    assertUnique(item.reviewId, reviewIds, "frozen sample review IDs");
  }
  assertResearchSafety(input);
}

export function createAtlasStrategyResearchReviewSessionLedgerEntry(
  input: AtlasStrategyResearchReviewSessionLedgerEntry,
): AtlasStrategyResearchReviewSessionLedgerEntry {
  assertAtlasStrategyResearchReviewSessionLedgerEntry(input);
  return input;
}

export function assertAtlasStrategyResearchReviewSessionLedgerEntry(
  input: AtlasStrategyResearchReviewSessionLedgerEntry,
): void {
  if (input.kind !== "atlas.strategy-research-review-session-ledger-entry") {
    throw new Error("Research review-session ledger entry kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Research review-session ledger entry version.",
    );
  }
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertAtlasStrategyResearchReviewSession(input.session);
  if (Date.parse(input.recordedAt) < Date.parse(input.session.createdAt)) {
    throw new Error("Review-session ledger entry cannot precede its session.");
  }
  assertDigest(input.integrity.contentDigest, "review-session ledger entry");
  if (input.integrity.algorithm !== "SHA-256") {
    throw new Error("Review-session ledger entries require SHA-256 integrity.");
  }
}

export function createAtlasStrategyResearchReviewSessionLedger(
  input: AtlasStrategyResearchReviewSessionLedger,
): AtlasStrategyResearchReviewSessionLedger {
  assertAtlasStrategyResearchReviewSessionLedger(input);
  return input;
}

export function assertAtlasStrategyResearchReviewSessionLedger(
  input: AtlasStrategyResearchReviewSessionLedger,
): void {
  if (input.kind !== "atlas.strategy-research-review-session-ledger") {
    throw new Error("Research review-session ledger kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Research review-session ledger version.");
  }
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error(
      "Review-session ledger updatedAt cannot precede createdAt.",
    );
  }
  if (input.mode !== "RESEARCH") {
    throw new Error("Review-session ledgers are restricted to RESEARCH mode.");
  }

  const ledgerEntryIds = new Set<string>();
  const sessionIds = new Set<string>();
  let priorRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchReviewSessionLedgerEntry(entry);
    assertUnique(
      entry.ledgerEntryId,
      ledgerEntryIds,
      "review-session ledger entry IDs",
    );
    assertUnique(entry.session.sessionId, sessionIds, "review-session IDs");
    if (Date.parse(entry.recordedAt) < Date.parse(priorRecordedAt)) {
      throw new Error(
        "Review-session ledger entries must be ordered by recordedAt.",
      );
    }
    priorRecordedAt = entry.recordedAt;
  }
}

export function createAtlasStrategyResearchReviewSessionLedgerAuditReport(
  input: AtlasStrategyResearchReviewSessionLedgerAuditReport,
): AtlasStrategyResearchReviewSessionLedgerAuditReport {
  assertAtlasStrategyResearchReviewSessionLedgerAuditReport(input);
  return input;
}

export function assertAtlasStrategyResearchReviewSessionLedgerAuditReport(
  input: AtlasStrategyResearchReviewSessionLedgerAuditReport,
): void {
  if (
    input.kind !== "atlas.strategy-research-review-session-ledger-audit-report"
  ) {
    throw new Error("Research review-session ledger audit kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_AUDIT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Research review-session audit version.");
  }
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Review-session ledger audits are restricted to RESEARCH mode.",
    );
  }

  const ledgerEntryIds = new Set<string>();
  for (const ledgerEntryId of input.inputs.ledgerEntryIds) {
    assertIdentifier(ledgerEntryId, "inputs.ledgerEntryIds");
    assertUnique(
      ledgerEntryId,
      ledgerEntryIds,
      "review-session audit entry IDs",
    );
  }
  for (const [fieldName, value] of Object.entries(input.coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }
  const reviewedEvidence =
    input.coverage.factsConfirmed +
    input.coverage.evidenceIncomplete +
    input.coverage.invalidated +
    input.coverage.noTrade;
  if (input.coverage.frozenEvidence !== reviewedEvidence) {
    throw new Error(
      "Review-session audit disposition coverage is inconsistent.",
    );
  }
  if (input.coverage.frozenSessions !== input.inputs.ledgerEntryIds.length) {
    throw new Error("Review-session audit session coverage is inconsistent.");
  }
  if (
    input.state === "EMPTY" &&
    (input.coverage.frozenSessions !== 0 || input.coverage.frozenEvidence !== 0)
  ) {
    throw new Error("An EMPTY review-session audit cannot report coverage.");
  }
  if (
    input.state === "VERIFIED" &&
    (input.coverage.frozenSessions === 0 || input.coverage.frozenEvidence === 0)
  ) {
    throw new Error(
      "A VERIFIED review-session audit requires frozen evidence.",
    );
  }
  if (
    input.integrity.status !== "VERIFIED" ||
    input.integrity.verifiedLedgerEntries !==
      input.inputs.ledgerEntryIds.length ||
    input.integrity.verifiedContentDigests !==
      input.inputs.ledgerEntryIds.length
  ) {
    throw new Error("Review-session audit integrity fields are inconsistent.");
  }
  assertResearchSafety(input);
}

function assertFrozenSampleItem(
  input: AtlasStrategyResearchFrozenSampleItem,
): void {
  assertIdentifier(input.archiveEntryId, "sample.items.archiveEntryId");
  assertIdentifier(input.datasetEntryId, "sample.items.datasetEntryId");
  assertIdentifier(
    input.evidenceReviewLedgerEntryId,
    "sample.items.evidenceReviewLedgerEntryId",
  );
  assertDigest(input.evidenceReviewContentDigest, "frozen sample review item");
  assertIdentifier(input.reviewId, "sample.items.reviewId");
  assertEnum(
    input.reviewDisposition,
    reviewDispositionValues,
    "sample.items.reviewDisposition",
  );
  assertDigest(input.archiveContentDigest, "frozen sample item");
}

function assertCoverage(
  coverage: AtlasStrategyResearchReviewSessionEligibilityReport["coverage"],
): void {
  for (const [fieldName, value] of Object.entries(coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }
  if (coverage.reviewedEvidence > coverage.archivedEvidence) {
    throw new Error("Review-session coverage cannot exceed archived evidence.");
  }
}

function assertGate(
  status: "MET" | "PENDING",
  isMet: boolean,
  name: string,
): void {
  if (status !== (isMet ? "MET" : "PENDING")) {
    throw new Error(`Review-session ${name} gate is inconsistent.`);
  }
}

function assertResearchSafety(input: {
  readonly research: { readonly status: string; readonly reason: string };
  readonly risk: { readonly status: string; readonly reason: string };
  readonly execution: { readonly status: string; readonly reason: string };
}): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Research review-session records cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

function assertIdentifierArray(
  values: readonly string[],
  fieldName: string,
): void {
  const uniqueValues = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    assertUnique(value, uniqueValues, fieldName);
  }
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}

function assertDigest(value: string, fieldName: string): void {
  if (!sha256Pattern.test(value)) {
    throw new Error(
      `${fieldName} requires a lowercase SHA-256 content digest.`,
    );
  }
}

function assertEnum<T extends string>(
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
