import type { ContractVersion } from "./market-data.js";

export const ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_VERSION = "0.1" as const;
export const ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_AUDIT_CONTRACT_VERSION =
  "v1" as const;

export type AtlasCoreResearchContextAnnotationFactKind =
  | "REFERENCE_IDENTITY_CONFIRMED"
  | "TIMEFRAME_CONFIRMED"
  | "CLOSED_BAR_STATUS_CONFIRMED"
  | "CHART_ARTIFACT_CONFIRMED"
  | "DATA_LIMITATION_RECORDED";

/**
 * A human-entered, fact-only reference to one context assessment that has
 * already been attached to a frozen research-context assembly. It deliberately
 * has no field for a directional opinion, setup verdict, risk conclusion, or
 * outcome.
 */
export interface AtlasCoreResearchContextAnnotationFact {
  readonly factId: string;
  readonly kind: AtlasCoreResearchContextAnnotationFactKind;
  readonly context: {
    readonly family:
      "DAILY_AVWAP" | "RANGE_REJECTION" | "EMA_CLOUD" | "STOCH_RSI";
    readonly inputId: string;
    readonly assessmentId: string;
    readonly observedAt: string;
    readonly interval: "1m" | "5m" | "15m";
  };
  readonly artifactReference?: string;
}

/**
 * The human-governed input that points to one exact frozen multi-context
 * assembly. The strategy domain verifies the supplied SHA-256 digest against
 * the actual assembly before it can create an annotation record.
 */
export interface AtlasCoreResearchContextAnnotationInput {
  readonly kind: "atlas-core.research-context-annotation-input";
  readonly schemaVersion: ContractVersion;
  readonly annotationId: string;
  readonly correlationId: string;
  readonly source: "atlas-research-review";
  readonly mode: "RESEARCH";
  readonly recordedAt: string;
  readonly reviewer: {
    readonly reviewerId: string;
    readonly role: "FOUNDER" | "RESEARCH_REVIEWER";
  };
  readonly frozenAssembly: {
    readonly assemblyId: string;
    readonly causationContextSnapshotId: string;
    readonly producedAt: string;
    readonly contentDigest: string;
    readonly disposition: "COMPLETE_FOR_RESEARCH_REVIEW";
    readonly subject: {
      readonly researchRecordId: string;
      readonly assessmentId: string;
      readonly structuralInterval: "15m";
    };
  };
  readonly facts: readonly AtlasCoreResearchContextAnnotationFact[];
}

/**
 * Immutable fact-only annotation produced after a human review of a complete,
 * cryptographically bound context assembly. This is a provenance record, not
 * a research verdict or an addition to the Decision Engine.
 */
export interface AtlasCoreResearchContextAnnotation {
  readonly kind: "atlas-core.research-context-annotation";
  readonly schemaVersion: ContractVersion;
  readonly annotationId: string;
  readonly correlationId: string;
  readonly source: "atlas-research-review";
  readonly mode: "RESEARCH";
  readonly recordedAt: string;
  readonly reviewer: AtlasCoreResearchContextAnnotationInput["reviewer"];
  readonly frozenAssembly: AtlasCoreResearchContextAnnotationInput["frozenAssembly"];
  readonly facts: readonly AtlasCoreResearchContextAnnotationFact[];
  readonly recordingState: "FACTS_RECORDED";
  readonly rationale: readonly string[];
  readonly operationalBoundary: {
    readonly role: "FACT_ONLY_CONTEXT_ANNOTATION";
    readonly canCreateDecisionEvidence: false;
    readonly canCreateResearchVerdict: false;
    readonly canApproveRisk: false;
    readonly canCreateExecutionInstruction: false;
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

/**
 * One immutable, digest-protected record in the local research annotation
 * ledger. The annotation remains fact-only and cannot become a strategy
 * result merely because it is persisted.
 */
export interface AtlasCoreResearchContextAnnotationLedgerEntry {
  readonly kind: "atlas-core.research-context-annotation-ledger-entry";
  readonly schemaVersion: ContractVersion;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly annotation: AtlasCoreResearchContextAnnotation;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * Append-only local-development persistence seam for fact-only annotations.
 * A durable adapter may replace this representation later without changing
 * the annotation contract or its operational limits.
 */
export interface AtlasCoreResearchContextAnnotationLedger {
  readonly kind: "atlas-core.research-context-annotation-ledger";
  readonly schemaVersion: ContractVersion;
  readonly ledgerId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasCoreResearchContextAnnotationLedgerEntry[];
}

/**
 * Integrity and provenance coverage only. It intentionally contains neither
 * a strategy conclusion nor a performance, risk, or execution field.
 */
export interface AtlasCoreResearchContextAnnotationLedgerAuditReport {
  readonly kind: "atlas-core.research-context-annotation-ledger-audit-report";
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
    readonly recordedAnnotations: number;
    readonly reviewedAssemblies: number;
    readonly recordedFacts: number;
    readonly founderAnnotations: number;
    readonly researchReviewerAnnotations: number;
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
const factKindValues: readonly AtlasCoreResearchContextAnnotationFactKind[] = [
  "REFERENCE_IDENTITY_CONFIRMED",
  "TIMEFRAME_CONFIRMED",
  "CLOSED_BAR_STATUS_CONFIRMED",
  "CHART_ARTIFACT_CONFIRMED",
  "DATA_LIMITATION_RECORDED",
];
const familyValues: readonly AtlasCoreResearchContextAnnotationFact["context"]["family"][] =
  ["DAILY_AVWAP", "RANGE_REJECTION", "EMA_CLOUD", "STOCH_RSI"];

export function createAtlasCoreResearchContextAnnotationInput(
  input: AtlasCoreResearchContextAnnotationInput,
): AtlasCoreResearchContextAnnotationInput {
  assertAtlasCoreResearchContextAnnotationInput(input);
  return input;
}

export function assertAtlasCoreResearchContextAnnotationInput(
  input: AtlasCoreResearchContextAnnotationInput,
): void {
  if (input.kind !== "atlas-core.research-context-annotation-input") {
    throw new Error(
      "Research context annotation input kind must be atlas-core.research-context-annotation-input.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context annotation input version.",
    );
  }
  assertBaseInput(input);
  assertFacts(input.facts);
}

export function createAtlasCoreResearchContextAnnotation(
  input: AtlasCoreResearchContextAnnotation,
): AtlasCoreResearchContextAnnotation {
  assertAtlasCoreResearchContextAnnotation(input);
  return input;
}

export function assertAtlasCoreResearchContextAnnotation(
  input: AtlasCoreResearchContextAnnotation,
): void {
  if (input.kind !== "atlas-core.research-context-annotation") {
    throw new Error(
      "Research context annotation kind must be atlas-core.research-context-annotation.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context annotation version.",
    );
  }
  assertBaseInput(input);
  assertFacts(input.facts);
  if (input.recordingState !== "FACTS_RECORDED") {
    throw new Error("Research context annotations may record facts only.");
  }
  if (
    input.rationale.length === 0 ||
    input.rationale.some((rationale) => rationale.trim().length === 0)
  ) {
    throw new Error("Research context annotation rationale must not be empty.");
  }
  assertOperationalBoundary(input.operationalBoundary);
  assertResearchSafety(input);
}

export function createAtlasCoreResearchContextAnnotationLedgerEntry(
  input: AtlasCoreResearchContextAnnotationLedgerEntry,
): AtlasCoreResearchContextAnnotationLedgerEntry {
  assertAtlasCoreResearchContextAnnotationLedgerEntry(input);
  return input;
}

export function assertAtlasCoreResearchContextAnnotationLedgerEntry(
  input: AtlasCoreResearchContextAnnotationLedgerEntry,
): void {
  if (input.kind !== "atlas-core.research-context-annotation-ledger-entry") {
    throw new Error(
      "Research context annotation ledger entry kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context annotation ledger entry version.",
    );
  }
  assertIdentifier(input.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertAtlasCoreResearchContextAnnotation(input.annotation);
  if (Date.parse(input.recordedAt) < Date.parse(input.annotation.recordedAt)) {
    throw new Error(
      "Research context annotation ledger entry cannot precede its annotation.",
    );
  }
  if (
    input.integrity.algorithm !== "SHA-256" ||
    !sha256Pattern.test(input.integrity.contentDigest)
  ) {
    throw new Error(
      "Research context annotation ledger entry requires a lowercase SHA-256 digest.",
    );
  }
}

export function createAtlasCoreResearchContextAnnotationLedger(
  input: AtlasCoreResearchContextAnnotationLedger,
): AtlasCoreResearchContextAnnotationLedger {
  assertAtlasCoreResearchContextAnnotationLedger(input);
  return input;
}

export function assertAtlasCoreResearchContextAnnotationLedger(
  input: AtlasCoreResearchContextAnnotationLedger,
): void {
  if (input.kind !== "atlas-core.research-context-annotation-ledger") {
    throw new Error("Research context annotation ledger kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context annotation ledger version.",
    );
  }
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error(
      "Research context annotation ledger updatedAt cannot precede createdAt.",
    );
  }
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Research context annotation ledgers are restricted to RESEARCH mode.",
    );
  }

  const ledgerEntryIds = new Set<string>();
  const annotationIds = new Set<string>();
  const reviewerAssemblyIdentities = new Set<string>();
  let priorRecordedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasCoreResearchContextAnnotationLedgerEntry(entry);
    assertUnique(
      entry.ledgerEntryId,
      ledgerEntryIds,
      "research context annotation ledger entry IDs",
    );
    assertUnique(
      entry.annotation.annotationId,
      annotationIds,
      "research context annotation IDs",
    );
    assertUnique(
      `${entry.annotation.reviewer.reviewerId}:${entry.annotation.frozenAssembly.assemblyId}:${entry.annotation.frozenAssembly.contentDigest}`,
      reviewerAssemblyIdentities,
      "research context annotation reviewer assembly identities",
    );
    if (Date.parse(entry.recordedAt) < Date.parse(priorRecordedAt)) {
      throw new Error(
        "Research context annotation ledger entries must be ordered by recordedAt.",
      );
    }
    priorRecordedAt = entry.recordedAt;
  }
}

export function createAtlasCoreResearchContextAnnotationLedgerAuditReport(
  input: AtlasCoreResearchContextAnnotationLedgerAuditReport,
): AtlasCoreResearchContextAnnotationLedgerAuditReport {
  assertAtlasCoreResearchContextAnnotationLedgerAuditReport(input);
  return input;
}

export function assertAtlasCoreResearchContextAnnotationLedgerAuditReport(
  input: AtlasCoreResearchContextAnnotationLedgerAuditReport,
): void {
  if (
    input.kind !== "atlas-core.research-context-annotation-ledger-audit-report"
  ) {
    throw new Error(
      "Research context annotation ledger audit report kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_AUDIT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context annotation ledger audit version.",
    );
  }
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.ledgerId, "ledgerId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Research context annotation ledger audits are restricted to RESEARCH mode.",
    );
  }

  const ledgerEntryIds = new Set<string>();
  for (const ledgerEntryId of input.inputs.ledgerEntryIds) {
    assertIdentifier(ledgerEntryId, "inputs.ledgerEntryIds");
    assertUnique(
      ledgerEntryId,
      ledgerEntryIds,
      "research context annotation audit entry IDs",
    );
  }
  for (const [fieldName, value] of Object.entries(input.coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }
  if (
    input.coverage.recordedAnnotations !== input.inputs.ledgerEntryIds.length ||
    input.coverage.recordedAnnotations !==
      input.coverage.founderAnnotations +
        input.coverage.researchReviewerAnnotations ||
    input.coverage.reviewedAssemblies > input.coverage.recordedAnnotations ||
    input.coverage.recordedFacts < input.coverage.recordedAnnotations * 4
  ) {
    throw new Error(
      "Research context annotation ledger audit coverage is inconsistent.",
    );
  }
  if (
    (input.state === "EMPTY" &&
      (input.inputs.ledgerEntryIds.length !== 0 ||
        input.coverage.recordedAnnotations !== 0 ||
        input.coverage.reviewedAssemblies !== 0 ||
        input.coverage.recordedFacts !== 0)) ||
    (input.state === "VERIFIED" &&
      (input.inputs.ledgerEntryIds.length === 0 ||
        input.coverage.recordedAnnotations === 0 ||
        input.coverage.reviewedAssemblies === 0))
  ) {
    throw new Error(
      "Research context annotation ledger audit state is inconsistent with coverage.",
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
      "Research context annotation ledger audit integrity fields are inconsistent.",
    );
  }
  assertResearchSafety(input);
}

function assertBaseInput(input: {
  readonly annotationId: string;
  readonly correlationId: string;
  readonly source: string;
  readonly mode: string;
  readonly recordedAt: string;
  readonly reviewer: AtlasCoreResearchContextAnnotationInput["reviewer"];
  readonly frozenAssembly: AtlasCoreResearchContextAnnotationInput["frozenAssembly"];
}): void {
  assertIdentifier(input.annotationId, "annotationId");
  assertIdentifier(input.correlationId, "correlationId");
  if (input.source !== "atlas-research-review" || input.mode !== "RESEARCH") {
    throw new Error(
      "Research context annotations are restricted to RESEARCH mode.",
    );
  }
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertIdentifier(input.reviewer.reviewerId, "reviewer.reviewerId");
  if (
    input.reviewer.role !== "FOUNDER" &&
    input.reviewer.role !== "RESEARCH_REVIEWER"
  ) {
    throw new Error("Research context annotation reviewer role is invalid.");
  }

  const frozenAssembly = input.frozenAssembly;
  assertIdentifier(frozenAssembly.assemblyId, "frozenAssembly.assemblyId");
  assertIdentifier(
    frozenAssembly.causationContextSnapshotId,
    "frozenAssembly.causationContextSnapshotId",
  );
  assertUtcTimestamp(frozenAssembly.producedAt, "frozenAssembly.producedAt");
  if (!sha256Pattern.test(frozenAssembly.contentDigest)) {
    throw new Error(
      "Research context annotation requires a lowercase SHA-256 frozen assembly digest.",
    );
  }
  if (frozenAssembly.disposition !== "COMPLETE_FOR_RESEARCH_REVIEW") {
    throw new Error(
      "Research context annotations require a complete-for-review frozen assembly.",
    );
  }
  assertIdentifier(
    frozenAssembly.subject.researchRecordId,
    "frozenAssembly.subject.researchRecordId",
  );
  assertIdentifier(
    frozenAssembly.subject.assessmentId,
    "frozenAssembly.subject.assessmentId",
  );
  if (frozenAssembly.subject.structuralInterval !== "15m") {
    throw new Error(
      "Research context annotation v0.1 supports only a 15-minute structural subject.",
    );
  }
  if (Date.parse(input.recordedAt) < Date.parse(frozenAssembly.producedAt)) {
    throw new Error(
      "Research context annotation recordedAt must not precede its frozen assembly.",
    );
  }
}

function assertFacts(
  facts: readonly AtlasCoreResearchContextAnnotationFact[],
): void {
  if (facts.length === 0) {
    throw new Error(
      "Research context annotations must record at least one fact.",
    );
  }

  const factIds = new Set<string>();
  const referenceIdentityFamilies = new Set<
    AtlasCoreResearchContextAnnotationFact["context"]["family"]
  >();
  for (const fact of facts) {
    assertIdentifier(fact.factId, "facts.factId");
    if (factIds.has(fact.factId)) {
      throw new Error("facts.factId values must be unique.");
    }
    factIds.add(fact.factId);
    assertEnum(fact.kind, factKindValues, "facts.kind");
    assertEnum(fact.context.family, familyValues, "facts.context.family");
    assertIdentifier(fact.context.inputId, "facts.context.inputId");
    assertIdentifier(fact.context.assessmentId, "facts.context.assessmentId");
    assertUtcTimestamp(fact.context.observedAt, "facts.context.observedAt");
    if (
      fact.context.interval !== "1m" &&
      fact.context.interval !== "5m" &&
      fact.context.interval !== "15m"
    ) {
      throw new Error("facts.context.interval is unsupported.");
    }
    if (fact.kind === "CHART_ARTIFACT_CONFIRMED") {
      assertIdentifier(fact.artifactReference ?? "", "facts.artifactReference");
    } else if (fact.artifactReference !== undefined) {
      throw new Error(
        "facts.artifactReference is allowed only for CHART_ARTIFACT_CONFIRMED.",
      );
    }
    if (fact.kind === "REFERENCE_IDENTITY_CONFIRMED") {
      referenceIdentityFamilies.add(fact.context.family);
    }
  }

  for (const family of familyValues) {
    if (!referenceIdentityFamilies.has(family)) {
      throw new Error(
        "Research context annotations require one REFERENCE_IDENTITY_CONFIRMED fact for every v0.1 context family.",
      );
    }
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreResearchContextAnnotation["operationalBoundary"],
): void {
  if (
    boundary.role !== "FACT_ONLY_CONTEXT_ANNOTATION" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canCreateResearchVerdict ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "Research context annotations cannot create decision evidence, research verdicts, risk approvals, or execution instructions.",
    );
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
      "Research context annotations cannot validate research, approve risk, or enable execution.",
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

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}

function assertEnum<T extends string>(
  value: string,
  allowedValues: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!allowedValues.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
