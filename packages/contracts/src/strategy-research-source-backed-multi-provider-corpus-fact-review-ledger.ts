import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type {
  AtlasStrategyResearchEvidenceReviewDisposition,
  AtlasStrategyResearchEvidenceReviewReasonCode,
} from "./strategy-research-review.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
  type AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
  type SourceBackedMultiProviderCorpusReviewSessionItem,
} from "./strategy-research-source-backed-multi-provider-corpus-review-session.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_SESSION_REGISTRATION_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_AUDIT_CONTRACT_VERSION =
  "v1" as const;

/**
 * One human fact-only disposition for an exact item that was already frozen
 * into a provider-stratified review session. It cannot record an outcome,
 * performance result, risk decision, or execution instruction.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewedAt: string;
  readonly source: "atlas-source-backed-multi-provider-corpus-fact-review";
  readonly mode: "RESEARCH";
  readonly reviewer: {
    readonly reviewerId: string;
    readonly role: "FOUNDER" | "RESEARCH_REVIEWER";
  };
  readonly evidence: SourceBackedMultiProviderCorpusFactReviewEvidence;
  readonly disposition: AtlasStrategyResearchEvidenceReviewDisposition;
  readonly rationale: {
    readonly reasonCodes: readonly AtlasStrategyResearchEvidenceReviewReasonCode[];
    readonly notes?: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/** Exact identity copied from the frozen session, never re-authored by a reviewer. */
export interface SourceBackedMultiProviderCorpusFactReviewEvidence {
  readonly sessionId: string;
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly logEntryId: string;
  readonly packetId: string;
  readonly packetContentDigest: string;
  readonly sourceReviewPacketId: string;
  readonly structureSnapshotId: string;
  readonly executionSnapshotId: string;
  readonly datasetEntryId: string;
  readonly recordId: string;
}

/** A digest-sealed registration preserves the frozen session before review begins. */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-session-registration";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_SESSION_REGISTRATION_CONTRACT_VERSION;
  readonly registrationId: string;
  readonly registeredAt: string;
  readonly session: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger-entry";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly review: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * A local, append-only review ledger. Sessions remain immutable registrations
 * and every review must bind to exactly one item in a registered session.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_CONTRACT_VERSION;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly sessions: readonly AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration[];
  readonly entries: readonly AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry[];
}

/** A provider-stratified audit of frozen scope and completed fact reviews. */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger-audit-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_AUDIT_CONTRACT_VERSION;
  readonly auditId: string;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly auditedAt: string;
  readonly inputs: {
    readonly sessionRegistrationIds: readonly string[];
    readonly ledgerEntryIds: readonly string[];
  };
  readonly state: "EMPTY" | "PENDING_FACT_REVIEW" | "VERIFIED";
  readonly coverage: {
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderCorpusFactReviewStratumCoverage;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderCorpusFactReviewStratumCoverage;
    };
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly verifiedSessionRegistrations: number;
    readonly verifiedLedgerEntries: number;
    readonly verifiedContentDigests: number;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export interface SourceBackedMultiProviderCorpusFactReviewStratumCoverage {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly frozenItems: number;
  readonly reviewedItems: number;
  readonly unreviewedItems: number;
  readonly factsConfirmed: number;
  readonly evidenceIncomplete: number;
  readonly invalidated: number;
  readonly noTrade: number;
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

const dispositions: readonly AtlasStrategyResearchEvidenceReviewDisposition[] =
  ["FACTS_CONFIRMED", "EVIDENCE_INCOMPLETE", "SETUP_INVALIDATED", "NO_TRADE"];
const reasonCodes: readonly AtlasStrategyResearchEvidenceReviewReasonCode[] = [
  "STRUCTURE_CONFIRMED",
  "CLOSED_BAR_FACTS_CONFIRMED",
  "ARTIFACT_MISSING",
  "TIMESTAMP_UNVERIFIABLE",
  "STRUCTURE_INCOMPLETE",
  "INVALIDATION_OBSERVED",
  "NO_TRADE_CRITERION_OBSERVED",
];

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview(input);
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_CONTRACT_VERSION ||
    input.source !== "atlas-source-backed-multi-provider-corpus-fact-review" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error("Multi-provider corpus fact review is invalid.");
  }
  assertIdentifier(input.reviewId, "reviewId");
  assertUtcTimestamp(input.reviewedAt, "reviewedAt");
  assertIdentifier(input.reviewer.reviewerId, "reviewer.reviewerId");
  if (
    input.reviewer.role !== "FOUNDER" &&
    input.reviewer.role !== "RESEARCH_REVIEWER"
  ) {
    throw new Error("Multi-provider corpus fact-review role is invalid.");
  }
  assertEvidence(input.evidence);
  if (!dispositions.includes(input.disposition)) {
    throw new Error(
      "Multi-provider corpus fact-review disposition is invalid.",
    );
  }
  assertRationale(input.disposition, input.rationale);
  assertResearchOnlyBoundary(input);
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-session-registration" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_SESSION_REGISTRATION_CONTRACT_VERSION
  ) {
    throw new Error(
      "Multi-provider corpus fact-review registration is invalid.",
    );
  }
  assertIdentifier(input.registrationId, "registrationId");
  assertUtcTimestamp(input.registeredAt, "registeredAt");
  const session =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession(
      input.session,
    );
  if (Date.parse(input.registeredAt) < Date.parse(session.createdAt)) {
    throw new Error(
      "A fact-review session cannot register before it is frozen.",
    );
  }
  assertIntegrity(input.integrity, "fact-review session registration");
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger-entry" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Multi-provider corpus fact-review ledger entry is invalid.",
    );
  }
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  const review =
    createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview(
      input.review,
    );
  if (Date.parse(input.recordedAt) < Date.parse(review.reviewedAt)) {
    throw new Error("A fact-review ledger entry cannot precede its review.");
  }
  assertIntegrity(input.integrity, "fact-review ledger entry");
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedger,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_CONTRACT_VERSION ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error("Multi-provider corpus fact-review ledger is invalid.");
  }
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error("A fact-review ledger cannot update before creation.");
  }

  const registrationsBySessionId = new Map<
    string,
    AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration
  >();
  const registrationIds = new Set<string>();
  let previousRegisteredAt = input.createdAt;
  for (const registration of input.sessions) {
    assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewSessionRegistration(
      registration,
    );
    assertUnique(
      registration.registrationId,
      registrationIds,
      "fact-review session registration IDs",
    );
    assertUnique(
      registration.session.sessionId,
      new Set(registrationsBySessionId.keys()),
      "fact-review session IDs",
    );
    if (
      Date.parse(registration.registeredAt) < Date.parse(previousRegisteredAt)
    ) {
      throw new Error("Fact-review session registrations must be ordered.");
    }
    previousRegisteredAt = registration.registeredAt;
    registrationsBySessionId.set(registration.session.sessionId, registration);
  }

  const ledgerEntryIds = new Set<string>();
  const reviewIds = new Set<string>();
  const reviewedItems = new Set<string>();
  let previousRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerEntry(
      entry,
    );
    assertUnique(
      entry.ledgerEntryId,
      ledgerEntryIds,
      "fact-review ledger entry IDs",
    );
    assertUnique(entry.review.reviewId, reviewIds, "fact-review IDs");
    const registration = registrationsBySessionId.get(
      entry.review.evidence.sessionId,
    );
    if (registration === undefined) {
      throw new Error("A fact review requires a registered frozen session.");
    }
    if (Date.parse(entry.recordedAt) < Date.parse(registration.registeredAt)) {
      throw new Error("A fact review cannot precede its session registration.");
    }
    assertReviewMatchesSession(entry.review, registration.session);
    assertUnique(
      reviewItemKey(entry.review.evidence),
      reviewedItems,
      "reviewed frozen-item identities",
    );
    if (Date.parse(entry.recordedAt) < Date.parse(previousRecordedAt)) {
      throw new Error("Fact-review ledger entries must be ordered.");
    }
    previousRecordedAt = entry.recordedAt;
  }
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReviewLedgerAuditReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-fact-review-ledger-audit-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_FACT_REVIEW_LEDGER_AUDIT_CONTRACT_VERSION ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Multi-provider corpus fact-review ledger audit is invalid.",
    );
  }
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  assertUniqueIdentifiers(
    input.inputs.sessionRegistrationIds,
    "inputs.sessionRegistrationIds",
  );
  assertUniqueIdentifiers(input.inputs.ledgerEntryIds, "inputs.ledgerEntryIds");
  assertStratumCoverage(
    input.coverage.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratumCoverage(
    input.coverage.strata.BITSTAMP_SOL_USD_SPOT,
    "BITSTAMP_SOL_USD_SPOT",
  );
  const hasFrozenItems = [
    input.coverage.strata.HYPERLIQUID_SOL_USD_PERP,
    input.coverage.strata.BITSTAMP_SOL_USD_SPOT,
  ].some((coverage) => coverage.frozenItems > 0);
  const fullyReviewed = [
    input.coverage.strata.HYPERLIQUID_SOL_USD_PERP,
    input.coverage.strata.BITSTAMP_SOL_USD_SPOT,
  ].every((coverage) => coverage.unreviewedItems === 0);
  const expectedState = !hasFrozenItems
    ? "EMPTY"
    : fullyReviewed
      ? "VERIFIED"
      : "PENDING_FACT_REVIEW";
  if (input.state !== expectedState) {
    throw new Error("Fact-review ledger audit state must match its coverage.");
  }
  if (
    input.state === "EMPTY" &&
    (input.inputs.sessionRegistrationIds.length !== 0 ||
      input.inputs.ledgerEntryIds.length !== 0)
  ) {
    throw new Error("An empty fact-review ledger audit cannot have inputs.");
  }
  if (
    input.integrity.status !== "VERIFIED" ||
    input.integrity.verifiedSessionRegistrations !==
      input.inputs.sessionRegistrationIds.length ||
    input.integrity.verifiedLedgerEntries !==
      input.inputs.ledgerEntryIds.length ||
    input.integrity.verifiedContentDigests !==
      input.inputs.sessionRegistrationIds.length +
        input.inputs.ledgerEntryIds.length
  ) {
    throw new Error("Fact-review ledger audit integrity is inconsistent.");
  }
  assertResearchOnlyBoundary(input);
}

function assertEvidence(
  evidence: SourceBackedMultiProviderCorpusFactReviewEvidence,
): void {
  assertIdentifier(evidence.sessionId, "evidence.sessionId");
  if (
    evidence.sourceProfileId !== "HYPERLIQUID_SOL_USD_PERP" &&
    evidence.sourceProfileId !== "BITSTAMP_SOL_USD_SPOT"
  ) {
    throw new Error(
      "Multi-provider corpus fact-review source profile is invalid.",
    );
  }
  assertIdentifier(evidence.logEntryId, "evidence.logEntryId");
  assertIdentifier(evidence.packetId, "evidence.packetId");
  assertDigest(evidence.packetContentDigest, "fact-review packet");
  assertIdentifier(
    evidence.sourceReviewPacketId,
    "evidence.sourceReviewPacketId",
  );
  assertIdentifier(
    evidence.structureSnapshotId,
    "evidence.structureSnapshotId",
  );
  assertIdentifier(
    evidence.executionSnapshotId,
    "evidence.executionSnapshotId",
  );
  assertIdentifier(evidence.datasetEntryId, "evidence.datasetEntryId");
  assertIdentifier(evidence.recordId, "evidence.recordId");
}

function assertRationale(
  disposition: AtlasStrategyResearchEvidenceReviewDisposition,
  rationale: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview["rationale"],
): void {
  if (rationale.reasonCodes.length === 0) {
    throw new Error("A fact review requires at least one reason code.");
  }
  const uniqueReasonCodes =
    new Set<AtlasStrategyResearchEvidenceReviewReasonCode>();
  for (const reasonCode of rationale.reasonCodes) {
    if (!reasonCodes.includes(reasonCode)) {
      throw new Error(
        "Multi-provider corpus fact-review reason code is invalid.",
      );
    }
    assertUnique(
      reasonCode,
      uniqueReasonCodes,
      "fact-review rationale reason codes",
    );
  }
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
  const sufficient =
    disposition === "FACTS_CONFIRMED"
      ? required.every((value) => uniqueReasonCodes.has(value))
      : required.some((value) => uniqueReasonCodes.has(value));
  if (!sufficient) {
    throw new Error("Fact-review rationale does not support its disposition.");
  }
  if (rationale.notes !== undefined) {
    assertIdentifier(rationale.notes, "rationale.notes");
  }
}

function assertReviewMatchesSession(
  review: AtlasStrategyResearchSourceBackedMultiProviderCorpusFactReview,
  session: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
): void {
  const stratum = session.review.strata[review.evidence.sourceProfileId];
  const item = stratum.items.find(
    (candidate) => candidate.logEntryId === review.evidence.logEntryId,
  );
  if (
    item === undefined ||
    !sameEvidenceIdentity(review.evidence, session, item)
  ) {
    throw new Error("Fact review does not match its frozen session item.");
  }
}

function sameEvidenceIdentity(
  evidence: SourceBackedMultiProviderCorpusFactReviewEvidence,
  session: AtlasStrategyResearchSourceBackedMultiProviderCorpusReviewSession,
  item: SourceBackedMultiProviderCorpusReviewSessionItem,
): boolean {
  return (
    evidence.sessionId === session.sessionId &&
    evidence.logEntryId === item.logEntryId &&
    evidence.packetId === item.packetId &&
    evidence.packetContentDigest === item.packetContentDigest &&
    evidence.sourceReviewPacketId === item.sourceReviewPacketId &&
    evidence.structureSnapshotId === item.structureSnapshotId &&
    evidence.executionSnapshotId === item.executionSnapshotId &&
    evidence.datasetEntryId === item.datasetEntryId &&
    evidence.recordId === item.recordId
  );
}

function assertStratumCoverage(
  coverage: SourceBackedMultiProviderCorpusFactReviewStratumCoverage,
  sourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (coverage.sourceProfileId !== sourceProfileId) {
    throw new Error("Fact-review ledger audit stratum is invalid.");
  }
  for (const [fieldName, value] of Object.entries(coverage)) {
    if (fieldName === "sourceProfileId") {
      continue;
    }
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }
  if (
    coverage.unreviewedItems !==
      coverage.frozenItems - coverage.reviewedItems ||
    coverage.reviewedItems !==
      coverage.factsConfirmed +
        coverage.evidenceIncomplete +
        coverage.invalidated +
        coverage.noTrade
  ) {
    throw new Error("Fact-review ledger audit coverage is inconsistent.");
  }
}

function reviewItemKey(
  evidence: SourceBackedMultiProviderCorpusFactReviewEvidence,
): string {
  return `${evidence.sessionId}:${evidence.sourceProfileId}:${evidence.logEntryId}`;
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Multi-provider corpus fact-review boundary is invalid.");
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertIntegrity(
  integrity: { readonly algorithm: "SHA-256"; readonly contentDigest: string },
  description: string,
): void {
  if (integrity.algorithm !== "SHA-256") {
    throw new Error(`${description} requires SHA-256 integrity.`);
  }
  assertDigest(integrity.contentDigest, description);
}

function assertDigest(value: string, description: string): void {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(
      `Source-backed multi-provider ${description} digest is invalid.`,
    );
  }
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
