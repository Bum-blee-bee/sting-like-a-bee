import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_AUDIT_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_PROTOCOL_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_PROTOCOL_READINESS_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_AUDIT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_ELIGIBILITY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_AUDIT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_ENTRY_CONTRACT_VERSION,
  createAtlasStrategyResearchProtocol,
  createAtlasStrategyResearchProtocolReadinessReport,
  createAtlasStrategyResearchEvidenceReview,
  createAtlasStrategyResearchEvidenceReviewLedger,
  createAtlasStrategyResearchEvidenceReviewLedgerAuditReport,
  createAtlasStrategyResearchEvidenceReviewLedgerEntry,
  createAtlasStrategyResearchReviewSessionEligibilityReport,
  createAtlasStrategyResearchReviewSession,
  createAtlasStrategyResearchReviewSessionLedger,
  createAtlasStrategyResearchReviewSessionLedgerEntry,
  createAtlasStrategyResearchReviewSessionLedgerAuditReport,
  createAtlasStrategyResearchEvidenceArchiveAuditReport,
  createAtlasStrategyResearchEvidenceArchive,
  createAtlasStrategyResearchEvidenceArchiveEntry,
  createAtlasCoreResearchContextAnnotation,
  createAtlasCoreResearchContextAnnotationLedger,
  createAtlasCoreResearchContextAnnotationLedgerAuditReport,
  createAtlasCoreResearchContextAnnotationLedgerEntry,
  type AtlasCoreResearchContextAnnotation,
  type AtlasCoreResearchContextAnnotationLedger,
  type AtlasCoreResearchContextAnnotationLedgerAuditReport,
  type AtlasCoreResearchContextAnnotationLedgerEntry,
  type AtlasStrategyResearchEvidenceArchive,
  type AtlasStrategyResearchEvidenceArchiveAuditReport,
  type AtlasStrategyResearchEvidenceArchiveEntry,
  type AtlasStrategyResearchIntakeAdmission,
  type AtlasStrategyResearchIntakeManifest,
  type AtlasStrategyResearchProtocol,
  type AtlasStrategyResearchProtocolQuantityGate,
  type AtlasStrategyResearchProtocolReadinessReport,
  type AtlasStrategyResearchEvidenceReview,
  type AtlasStrategyResearchEvidenceReviewLedger,
  type AtlasStrategyResearchEvidenceReviewLedgerAuditReport,
  type AtlasStrategyResearchEvidenceReviewLedgerEntry,
  type AtlasStrategyResearchReviewSessionEligibilityReport,
  type AtlasStrategyResearchReviewSession,
  type AtlasStrategyResearchReviewSessionLedger,
  type AtlasStrategyResearchReviewSessionLedgerAuditReport,
  type AtlasStrategyResearchReviewSessionLedgerEntry,
} from "@atlas/contracts";

export const LOCAL_RESEARCH_EVIDENCE_ARCHIVE_ID =
  "atlas-local-research-evidence-archive-v0-1" as const;
export const ATLAS_CORE_TATTOO_RESEARCH_PROTOCOL_ID =
  "atlas-core-tattoo-research-v0-1" as const;
export const LOCAL_RESEARCH_EVIDENCE_REVIEW_LEDGER_ID =
  "atlas-local-research-evidence-review-ledger-v0-1" as const;
export const LOCAL_RESEARCH_REVIEW_SESSION_LEDGER_ID =
  "atlas-local-research-review-session-ledger-v0-1" as const;
export const LOCAL_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ID =
  "atlas-local-research-context-annotation-ledger-v0-1" as const;

/**
 * The initial governed capture protocol for Atlas Core Tattoo evidence. The
 * thresholds open a protocol review only; they are not a performance test,
 * financial recommendation, risk approval, or execution authorization.
 */
export function createAtlasCoreTattooResearchProtocol(): AtlasStrategyResearchProtocol {
  return createAtlasStrategyResearchProtocol({
    kind: "atlas.strategy-research-protocol",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_PROTOCOL_CONTRACT_VERSION,
    protocolId: ATLAS_CORE_TATTOO_RESEARCH_PROTOCOL_ID,
    mode: "RESEARCH",
    createdAt: "2026-08-13T08:15:00.000Z",
    strategy: {
      strategyId: "atlas-core",
      specificationVersion: "0.1",
      ruleVersion: "0.1",
    },
    evidencePolicy: {
      preserveBeforeOutcomeReview: true,
      requireReviewBeforeHypothesisTesting: true,
      forbidPerformanceFields: true,
      forbidExecutionFields: true,
      forbidTechnicalFixtures: true,
    },
    sampleReadiness: {
      minimumEvidenceRecords: 24,
      minimumLongDirections: 8,
      minimumShortDirections: 8,
      minimumNoTrade: 4,
      minimumInvalidated: 4,
      minimumTimestampedStructureScreenshots: 24,
      minimumTimestampedExecutionScreenshots: 8,
    },
  });
}

/**
 * Converts an already-verified archive audit into a deterministic protocol
 * readiness report. It deliberately cannot inspect price movement, outcomes,
 * risk, or create an execution-capable decision.
 */
export function assessStrategyResearchProtocolReadiness(input: {
  readonly protocol: AtlasStrategyResearchProtocol;
  readonly audit: AtlasStrategyResearchEvidenceArchiveAuditReport;
  readonly reportId: string;
  readonly evaluatedAt: string;
}): AtlasStrategyResearchProtocolReadinessReport {
  const protocol = createAtlasStrategyResearchProtocol(input.protocol);
  const audit = createAtlasStrategyResearchEvidenceArchiveAuditReport(
    input.audit,
  );

  const gates = {
    archiveIntegrity: {
      status: "MET" as const,
    },
    evidenceRecords: quantityGate(
      protocol.sampleReadiness.minimumEvidenceRecords,
      audit.coverage.evidenceRecords,
    ),
    longDirections: quantityGate(
      protocol.sampleReadiness.minimumLongDirections,
      audit.coverage.longDirections,
    ),
    shortDirections: quantityGate(
      protocol.sampleReadiness.minimumShortDirections,
      audit.coverage.shortDirections,
    ),
    noTrade: quantityGate(
      protocol.sampleReadiness.minimumNoTrade,
      audit.coverage.noTrade,
    ),
    invalidated: quantityGate(
      protocol.sampleReadiness.minimumInvalidated,
      audit.coverage.invalidated,
    ),
    timestampedStructureScreenshots: quantityGate(
      protocol.sampleReadiness.minimumTimestampedStructureScreenshots,
      audit.coverage.timestampedStructureScreenshots,
    ),
    timestampedExecutionScreenshots: quantityGate(
      protocol.sampleReadiness.minimumTimestampedExecutionScreenshots,
      audit.coverage.timestampedExecutionScreenshots,
    ),
  };
  const quantityGates = [
    gates.evidenceRecords,
    gates.longDirections,
    gates.shortDirections,
    gates.noTrade,
    gates.invalidated,
    gates.timestampedStructureScreenshots,
    gates.timestampedExecutionScreenshots,
  ];
  const ready =
    gates.archiveIntegrity.status === "MET" &&
    quantityGates.every((gate) => gate.status === "MET");

  return createAtlasStrategyResearchProtocolReadinessReport({
    kind: "atlas.strategy-research-protocol-readiness-report",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_PROTOCOL_READINESS_CONTRACT_VERSION,
    reportId: input.reportId,
    protocolId: protocol.protocolId,
    archiveId: audit.archiveId,
    mode: "RESEARCH",
    evaluatedAt: input.evaluatedAt,
    inputs: {
      auditId: audit.auditId,
      auditState: audit.state,
    },
    state: ready ? "READY_FOR_PROTOCOL_REVIEW" : "CAPTURE_IN_PROGRESS",
    gates,
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Protocol readiness measures sample coverage only; no strategy hypothesis is validated.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Protocol readiness cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Protocol readiness cannot create execution authority.",
    },
  });
}

/**
 * Audits an evidence-review ledger only after its stored SHA-256 digests have
 * been verified. The report is about review traceability, not a performance
 * result, risk decision, or execution instruction.
 */
export function auditStrategyResearchEvidenceReviewLedger(input: {
  readonly ledger: AtlasStrategyResearchEvidenceReviewLedger;
  readonly auditId: string;
  readonly auditedAt: string;
}): AtlasStrategyResearchEvidenceReviewLedgerAuditReport {
  const ledger = createAtlasStrategyResearchEvidenceReviewLedger(input.ledger);
  assertEvidenceReviewLedgerContentDigests(ledger);
  const reviews = ledger.entries.map((entry) => entry.review);

  return createAtlasStrategyResearchEvidenceReviewLedgerAuditReport({
    kind: "atlas.strategy-research-evidence-review-ledger-audit-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_AUDIT_CONTRACT_VERSION,
    auditId: input.auditId,
    ledgerId: ledger.ledgerId,
    mode: "RESEARCH",
    auditedAt: input.auditedAt,
    inputs: {
      ledgerEntryIds: ledger.entries.map((entry) => entry.ledgerEntryId),
    },
    state: ledger.entries.length === 0 ? "EMPTY" : "VERIFIED",
    coverage: {
      reviewedEvidence: reviews.length,
      factsConfirmed: count(
        reviews,
        (review) => review.disposition === "FACTS_CONFIRMED",
      ),
      evidenceIncomplete: count(
        reviews,
        (review) => review.disposition === "EVIDENCE_INCOMPLETE",
      ),
      invalidated: count(
        reviews,
        (review) => review.disposition === "SETUP_INVALIDATED",
      ),
      noTrade: count(reviews, (review) => review.disposition === "NO_TRADE"),
    },
    integrity: {
      status: "VERIFIED",
      verifiedLedgerEntries: ledger.entries.length,
      verifiedContentDigests: ledger.entries.length,
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Evidence review audit cannot validate a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Evidence review audit cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Evidence review audit cannot create execution authority.",
    },
  });
}

/**
 * Verifies the preserved fact-only context annotations and reports traceability
 * coverage only. It cannot derive a strategy conclusion, risk decision, or
 * execution instruction from those recorded facts.
 */
export function auditAtlasCoreResearchContextAnnotationLedger(input: {
  readonly ledger: AtlasCoreResearchContextAnnotationLedger;
  readonly auditId: string;
  readonly auditedAt: string;
}): AtlasCoreResearchContextAnnotationLedgerAuditReport {
  const ledger = createAtlasCoreResearchContextAnnotationLedger(input.ledger);
  assertResearchContextAnnotationLedgerContentDigests(ledger);
  const annotations = ledger.entries.map((entry) => entry.annotation);
  const reviewedAssemblies = new Set(
    annotations.map(
      (annotation) =>
        `${annotation.frozenAssembly.assemblyId}:${annotation.frozenAssembly.contentDigest}`,
    ),
  );

  return createAtlasCoreResearchContextAnnotationLedgerAuditReport({
    kind: "atlas-core.research-context-annotation-ledger-audit-report",
    schemaVersion:
      ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_AUDIT_CONTRACT_VERSION,
    auditId: input.auditId,
    ledgerId: ledger.ledgerId,
    mode: "RESEARCH",
    auditedAt: input.auditedAt,
    inputs: {
      ledgerEntryIds: ledger.entries.map((entry) => entry.ledgerEntryId),
    },
    state: ledger.entries.length === 0 ? "EMPTY" : "VERIFIED",
    coverage: {
      recordedAnnotations: annotations.length,
      reviewedAssemblies: reviewedAssemblies.size,
      recordedFacts: annotations.reduce(
        (total, annotation) => total + annotation.facts.length,
        0,
      ),
      founderAnnotations: count(
        annotations,
        (annotation) => annotation.reviewer.role === "FOUNDER",
      ),
      researchReviewerAnnotations: count(
        annotations,
        (annotation) => annotation.reviewer.role === "RESEARCH_REVIEWER",
      ),
    },
    integrity: {
      status: "VERIFIED",
      verifiedLedgerEntries: ledger.entries.length,
      verifiedContentDigests: ledger.entries.length,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Context annotation ledger audit cannot validate a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Context annotation ledger audit cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Context annotation ledger audit cannot create execution authority.",
    },
  });
}

/**
 * Determines whether the immutable review session may be frozen. It requires
 * both the already-governed protocol corpus and an exact review for every
 * archived dataset entry. This is a selection safeguard, not a strategy
 * result and never an execution permission.
 */
export function assessStrategyResearchReviewSessionEligibility(input: {
  readonly protocol: AtlasStrategyResearchProtocol;
  readonly protocolReadiness: AtlasStrategyResearchProtocolReadinessReport;
  readonly archive: AtlasStrategyResearchEvidenceArchive;
  readonly archiveAudit: AtlasStrategyResearchEvidenceArchiveAuditReport;
  readonly evidenceReviewLedger: AtlasStrategyResearchEvidenceReviewLedger;
  readonly evidenceReviewAudit: AtlasStrategyResearchEvidenceReviewLedgerAuditReport;
  readonly reportId: string;
  readonly evaluatedAt: string;
}): AtlasStrategyResearchReviewSessionEligibilityReport {
  const protocol = createAtlasStrategyResearchProtocol(input.protocol);
  const protocolReadiness = createAtlasStrategyResearchProtocolReadinessReport(
    input.protocolReadiness,
  );
  const archive = createAtlasStrategyResearchEvidenceArchive(input.archive);
  const archiveAudit = createAtlasStrategyResearchEvidenceArchiveAuditReport(
    input.archiveAudit,
  );
  const evidenceReviewLedger = createAtlasStrategyResearchEvidenceReviewLedger(
    input.evidenceReviewLedger,
  );
  const evidenceReviewAudit =
    createAtlasStrategyResearchEvidenceReviewLedgerAuditReport(
      input.evidenceReviewAudit,
    );
  assertEvidenceArchiveContentDigests(archive);
  assertEvidenceReviewLedgerContentDigests(evidenceReviewLedger);
  assertArchiveAuditMatchesArchive({ archive, audit: archiveAudit });
  assertReviewAuditMatchesLedger({
    ledger: evidenceReviewLedger,
    audit: evidenceReviewAudit,
  });
  const expectedProtocolReadiness = assessStrategyResearchProtocolReadiness({
    protocol,
    audit: archiveAudit,
    reportId: protocolReadiness.reportId,
    evaluatedAt: protocolReadiness.evaluatedAt,
  });
  if (
    stableStringify(protocolReadiness) !==
    stableStringify(expectedProtocolReadiness)
  ) {
    throw new Error(
      "Protocol readiness does not match the supplied protocol and archive audit.",
    );
  }
  if (protocolReadiness.archiveId !== archive.archiveId) {
    throw new Error("Protocol readiness must reference the preserved archive.");
  }
  if (protocolReadiness.inputs.auditId !== archiveAudit.auditId) {
    throw new Error(
      "Protocol readiness must reference the supplied archive audit.",
    );
  }
  if (
    Date.parse(input.evaluatedAt) < Date.parse(protocolReadiness.evaluatedAt) ||
    Date.parse(input.evaluatedAt) < Date.parse(archiveAudit.auditedAt) ||
    Date.parse(input.evaluatedAt) < Date.parse(evidenceReviewAudit.auditedAt)
  ) {
    throw new Error(
      "Review-session eligibility cannot precede its readiness or audit inputs.",
    );
  }
  if (
    evidenceReviewLedger.entries.some(
      (entry) => entry.review.evidence.archiveId !== archive.archiveId,
    )
  ) {
    throw new Error("Evidence reviews must not span a different archive.");
  }

  const archivedEvidence = archive.entries.flatMap((archiveEntry) =>
    archiveEntry.admission.dataset.entries.map((datasetEntry) => ({
      archiveEntryId: archiveEntry.archiveEntryId,
      datasetEntryId: datasetEntry.entryId,
    })),
  );
  const reviewedEvidence = new Set(
    evidenceReviewLedger.entries.map(
      (entry) =>
        `${entry.review.evidence.archiveEntryId}:${entry.review.evidence.datasetEntryId}`,
    ),
  );
  const unreviewedEvidence = archivedEvidence.filter(
    (item) =>
      !reviewedEvidence.has(`${item.archiveEntryId}:${item.datasetEntryId}`),
  );
  const exactCoverage =
    archivedEvidence.length > 0 &&
    unreviewedEvidence.length === 0 &&
    reviewedEvidence.size === archivedEvidence.length;
  const protocolReady = protocolReadiness.state === "READY_FOR_PROTOCOL_REVIEW";
  const archiveVerified = archiveAudit.state === "VERIFIED";
  const reviewLedgerVerified = evidenceReviewAudit.state === "VERIFIED";
  const ready =
    protocolReady && archiveVerified && reviewLedgerVerified && exactCoverage;

  return createAtlasStrategyResearchReviewSessionEligibilityReport({
    kind: "atlas.strategy-research-review-session-eligibility-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_ELIGIBILITY_CONTRACT_VERSION,
    reportId: input.reportId,
    protocolId: protocolReadiness.protocolId,
    archiveId: archive.archiveId,
    mode: "RESEARCH",
    evaluatedAt: input.evaluatedAt,
    inputs: {
      protocolReadinessReportId: protocolReadiness.reportId,
      protocolReadinessState: protocolReadiness.state,
      archiveAuditId: archiveAudit.auditId,
      archiveAuditState: archiveAudit.state,
      archiveEntryIds: archive.entries.map((entry) => entry.archiveEntryId),
      evidenceReviewLedgerId: evidenceReviewLedger.ledgerId,
      evidenceReviewAuditId: evidenceReviewAudit.auditId,
      evidenceReviewAuditState: evidenceReviewAudit.state,
      evidenceReviewLedgerEntryIds: evidenceReviewLedger.entries.map(
        (entry) => entry.ledgerEntryId,
      ),
    },
    state: !protocolReady
      ? "CAPTURE_IN_PROGRESS"
      : ready
        ? "READY_TO_FREEZE_SAMPLE"
        : "REVIEW_COVERAGE_INCOMPLETE",
    coverage: {
      archivedEvidence: archivedEvidence.length,
      reviewedEvidence: reviewedEvidence.size,
      unreviewedEvidence: unreviewedEvidence.length,
    },
    gates: {
      protocolReadiness: { status: protocolReady ? "MET" : "PENDING" },
      archiveIntegrity: { status: archiveVerified ? "MET" : "PENDING" },
      reviewLedgerIntegrity: {
        status: reviewLedgerVerified ? "MET" : "PENDING",
      },
      fullReviewCoverage: { status: exactCoverage ? "MET" : "PENDING" },
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Review-session eligibility measures documented coverage only; no strategy hypothesis is validated.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Review-session eligibility cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Review-session eligibility cannot create execution authority.",
    },
  });
}

/**
 * Freezes every admitted and independently reviewed evidence item into a
 * deterministic session. The function refuses partial review coverage and
 * preserves archive/review digest provenance for every selected item.
 */
export function freezeStrategyResearchReviewSession(input: {
  readonly eligibility: AtlasStrategyResearchReviewSessionEligibilityReport;
  readonly protocol: AtlasStrategyResearchProtocol;
  readonly protocolReadiness: AtlasStrategyResearchProtocolReadinessReport;
  readonly archive: AtlasStrategyResearchEvidenceArchive;
  readonly archiveAudit: AtlasStrategyResearchEvidenceArchiveAuditReport;
  readonly evidenceReviewLedger: AtlasStrategyResearchEvidenceReviewLedger;
  readonly evidenceReviewAudit: AtlasStrategyResearchEvidenceReviewLedgerAuditReport;
  readonly sessionId: string;
  readonly createdAt: string;
}): AtlasStrategyResearchReviewSession {
  const eligibility = createAtlasStrategyResearchReviewSessionEligibilityReport(
    input.eligibility,
  );
  const expectedEligibility = assessStrategyResearchReviewSessionEligibility({
    protocol: input.protocol,
    protocolReadiness: input.protocolReadiness,
    archive: input.archive,
    archiveAudit: input.archiveAudit,
    evidenceReviewLedger: input.evidenceReviewLedger,
    evidenceReviewAudit: input.evidenceReviewAudit,
    reportId: eligibility.reportId,
    evaluatedAt: eligibility.evaluatedAt,
  });
  if (stableStringify(eligibility) !== stableStringify(expectedEligibility)) {
    throw new Error(
      "Review-session eligibility no longer matches its protocol, archive, and review sources.",
    );
  }
  const archive = createAtlasStrategyResearchEvidenceArchive(input.archive);
  const evidenceReviewLedger = createAtlasStrategyResearchEvidenceReviewLedger(
    input.evidenceReviewLedger,
  );
  if (eligibility.state !== "READY_TO_FREEZE_SAMPLE") {
    throw new Error(
      "A research review session cannot freeze before all gates are met.",
    );
  }
  if (
    eligibility.archiveId !== archive.archiveId ||
    eligibility.inputs.evidenceReviewLedgerId !== evidenceReviewLedger.ledgerId
  ) {
    throw new Error(
      "Review-session eligibility must match the supplied evidence sources.",
    );
  }
  if (
    eligibility.inputs.archiveAuditId === "" ||
    eligibility.inputs.evidenceReviewAuditId === ""
  ) {
    throw new Error(
      "Review-session eligibility requires immutable audit references.",
    );
  }
  if (Date.parse(input.createdAt) < Date.parse(eligibility.evaluatedAt)) {
    throw new Error(
      "A frozen review session cannot precede its eligibility assessment.",
    );
  }
  assertExactIdentifierSet({
    expected: eligibility.inputs.archiveEntryIds,
    actual: archive.entries.map((entry) => entry.archiveEntryId),
    fieldName: "Review-session archive snapshot",
  });
  assertExactIdentifierSet({
    expected: eligibility.inputs.evidenceReviewLedgerEntryIds,
    actual: evidenceReviewLedger.entries.map((entry) => entry.ledgerEntryId),
    fieldName: "Review-session review-ledger snapshot",
  });

  const reviewByEvidenceIdentity = new Map(
    evidenceReviewLedger.entries.map((entry) => [
      `${entry.review.evidence.archiveEntryId}:${entry.review.evidence.datasetEntryId}`,
      entry,
    ]),
  );
  const items = archive.entries.flatMap((archiveEntry) =>
    archiveEntry.admission.dataset.entries.map((datasetEntry) => {
      const reviewEntry = reviewByEvidenceIdentity.get(
        `${archiveEntry.archiveEntryId}:${datasetEntry.entryId}`,
      );
      if (reviewEntry === undefined) {
        throw new Error(
          "A frozen review sample requires a review for every archive item.",
        );
      }
      return {
        archiveEntryId: archiveEntry.archiveEntryId,
        datasetEntryId: datasetEntry.entryId,
        evidenceReviewLedgerEntryId: reviewEntry.ledgerEntryId,
        evidenceReviewContentDigest: reviewEntry.integrity.contentDigest,
        reviewId: reviewEntry.review.reviewId,
        reviewDisposition: reviewEntry.review.disposition,
        archiveContentDigest: archiveEntry.integrity.contentDigest,
      };
    }),
  );

  return createAtlasStrategyResearchReviewSession({
    kind: "atlas.strategy-research-review-session",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_CONTRACT_VERSION,
    sessionId: input.sessionId,
    mode: "RESEARCH",
    createdAt: input.createdAt,
    protocol: {
      protocolId: eligibility.protocolId,
      readinessReportId: eligibility.inputs.protocolReadinessReportId,
    },
    provenance: {
      archiveId: archive.archiveId,
      archiveAuditId: eligibility.inputs.archiveAuditId,
      evidenceReviewLedgerId: evidenceReviewLedger.ledgerId,
      evidenceReviewAuditId: eligibility.inputs.evidenceReviewAuditId,
    },
    sample: {
      selectionMethod: "ALL_ADMITTED_EVIDENCE",
      frozenAt: input.createdAt,
      items,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "A frozen evidence sample preserves selection provenance; it does not validate a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "A frozen research sample cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "A frozen research sample cannot create execution authority.",
    },
  });
}

/**
 * Audits the locally persisted frozen-session ledger after verifying its
 * content digests. The output is intentionally coverage-only.
 */
export function auditStrategyResearchReviewSessionLedger(input: {
  readonly ledger: AtlasStrategyResearchReviewSessionLedger;
  readonly auditId: string;
  readonly auditedAt: string;
}): AtlasStrategyResearchReviewSessionLedgerAuditReport {
  const ledger = createAtlasStrategyResearchReviewSessionLedger(input.ledger);
  assertReviewSessionLedgerContentDigests(ledger);
  const sampleItems = ledger.entries.flatMap(
    (entry) => entry.session.sample.items,
  );

  return createAtlasStrategyResearchReviewSessionLedgerAuditReport({
    kind: "atlas.strategy-research-review-session-ledger-audit-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_AUDIT_CONTRACT_VERSION,
    auditId: input.auditId,
    ledgerId: ledger.ledgerId,
    mode: "RESEARCH",
    auditedAt: input.auditedAt,
    inputs: {
      ledgerEntryIds: ledger.entries.map((entry) => entry.ledgerEntryId),
    },
    state: ledger.entries.length === 0 ? "EMPTY" : "VERIFIED",
    coverage: {
      frozenSessions: ledger.entries.length,
      frozenEvidence: sampleItems.length,
      factsConfirmed: count(
        sampleItems,
        (item) => item.reviewDisposition === "FACTS_CONFIRMED",
      ),
      evidenceIncomplete: count(
        sampleItems,
        (item) => item.reviewDisposition === "EVIDENCE_INCOMPLETE",
      ),
      invalidated: count(
        sampleItems,
        (item) => item.reviewDisposition === "SETUP_INVALIDATED",
      ),
      noTrade: count(
        sampleItems,
        (item) => item.reviewDisposition === "NO_TRADE",
      ),
    },
    integrity: {
      status: "VERIFIED",
      verifiedLedgerEntries: ledger.entries.length,
      verifiedContentDigests: ledger.entries.length,
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Frozen-session audit cannot validate a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Frozen-session audit cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Frozen-session audit cannot create execution authority.",
    },
  });
}

/**
 * Audits an archive already read through the store's digest-verification
 * boundary. It reports research evidence coverage only; it never evaluates a
 * strategy's financial performance or produces an executable decision.
 */
export function auditStrategyResearchEvidenceArchive(input: {
  readonly archive: AtlasStrategyResearchEvidenceArchive;
  readonly auditId: string;
  readonly auditedAt: string;
}): AtlasStrategyResearchEvidenceArchiveAuditReport {
  const archive = createAtlasStrategyResearchEvidenceArchive(input.archive);
  assertEvidenceArchiveContentDigests(archive);
  const entries = archive.entries;
  const evidenceRecords = entries.flatMap(
    (entry) => entry.admission.dataset.entries,
  );

  const coverage = {
    admittedDatasets: entries.length,
    evidenceRecords: evidenceRecords.length,
    longDirections: count(
      evidenceRecords,
      (entry) => entry.tattooRuleInput.direction === "LONG",
    ),
    shortDirections: count(
      evidenceRecords,
      (entry) => entry.tattooRuleInput.direction === "SHORT",
    ),
    firstEntryCandidates: count(
      evidenceRecords,
      (entry) => entry.case === "FIRST_ENTRY_CANDIDATE",
    ),
    confirmedCandidates: count(
      evidenceRecords,
      (entry) => entry.case === "CONFIRMED_CANDIDATE",
    ),
    noTrade: count(evidenceRecords, (entry) => entry.case === "NO_TRADE"),
    invalidated: count(
      evidenceRecords,
      (entry) => entry.case === "SETUP_INVALIDATED",
    ),
    awaitingConfirmation: count(
      evidenceRecords,
      (entry) => entry.case === "AWAITING_CONFIRMATION",
    ),
    awaitingData: count(
      evidenceRecords,
      (entry) => entry.case === "AWAITING_DATA",
    ),
    timestampedStructureScreenshots: evidenceRecords.reduce(
      (total, entry) =>
        total +
        count(
          entry.researchRecord.evidence.artifacts,
          (artifact) =>
            artifact.kind === "CHART_SCREENSHOT" &&
            artifact.timeframe === "15m" &&
            artifact.capturedAt !== undefined,
        ),
      0,
    ),
    timestampedExecutionScreenshots: evidenceRecords.reduce(
      (total, entry) =>
        total +
        count(
          entry.researchRecord.evidence.artifacts,
          (artifact) =>
            artifact.kind === "CHART_SCREENSHOT" &&
            artifact.timeframe ===
              entry.tattooRuleInput.configuration.executionInterval &&
            artifact.capturedAt !== undefined,
        ),
      0,
    ),
  };

  return createAtlasStrategyResearchEvidenceArchiveAuditReport({
    kind: "atlas.strategy-research-evidence-archive-audit-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION,
    auditId: input.auditId,
    archiveId: archive.archiveId,
    mode: "RESEARCH",
    auditedAt: input.auditedAt,
    inputs: { archiveEntryIds: entries.map((entry) => entry.archiveEntryId) },
    state: entries.length === 0 ? "EMPTY" : "VERIFIED",
    coverage,
    integrity: {
      status: "VERIFIED",
      verifiedArchiveEntries: entries.length,
      verifiedContentDigests: entries.length,
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Evidence archive audit cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Evidence archive audit cannot create execution authority.",
    },
  });
}

export interface StrategyResearchEvidenceArchiveStore {
  load(): Promise<AtlasStrategyResearchEvidenceArchive>;
  append(input: {
    readonly archiveEntryId: string;
    readonly archivedAt: string;
    readonly manifest: AtlasStrategyResearchIntakeManifest;
    readonly admission: AtlasStrategyResearchIntakeAdmission;
  }): Promise<AtlasStrategyResearchEvidenceArchiveEntry>;
}

/**
 * File-backed development archive. The contract is intentionally small so a
 * future PostgreSQL adapter can replace this module without altering research
 * intake or decision logic. It only persists evidence already admitted by the
 * intake boundary.
 */
export class LocalStrategyResearchEvidenceArchive implements StrategyResearchEvidenceArchiveStore {
  public constructor(
    private readonly configuration: {
      readonly filePath: string;
      readonly archiveId?: string;
      readonly createdAt: string;
    },
  ) {}

  public async load(): Promise<AtlasStrategyResearchEvidenceArchive> {
    try {
      const serialized = await readFile(this.configuration.filePath, "utf8");
      const archive = createAtlasStrategyResearchEvidenceArchive(
        JSON.parse(serialized) as AtlasStrategyResearchEvidenceArchive,
      );
      assertEvidenceArchiveContentDigests(archive);
      return archive;
    } catch (error) {
      if (isMissingFileError(error)) {
        return this.createEmptyArchive();
      }
      throw error;
    }
  }

  public async append(input: {
    readonly archiveEntryId: string;
    readonly archivedAt: string;
    readonly manifest: AtlasStrategyResearchIntakeManifest;
    readonly admission: AtlasStrategyResearchIntakeAdmission;
  }): Promise<AtlasStrategyResearchEvidenceArchiveEntry> {
    const archive = await this.load();
    const entry = createAtlasStrategyResearchEvidenceArchiveEntry({
      kind: "atlas.strategy-research-evidence-archive-entry",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_ENTRY_CONTRACT_VERSION,
      archiveEntryId: input.archiveEntryId,
      archivedAt: input.archivedAt,
      manifest: input.manifest,
      admission: input.admission,
      integrity: {
        algorithm: "SHA-256",
        contentDigest: createEvidenceArchiveDigest({
          manifest: input.manifest,
          admission: input.admission,
        }),
      },
    });

    const nextArchive = createAtlasStrategyResearchEvidenceArchive({
      ...archive,
      updatedAt: input.archivedAt,
      entries: [...archive.entries, entry],
    });

    await this.writeAtomically(nextArchive);
    return entry;
  }

  private createEmptyArchive(): AtlasStrategyResearchEvidenceArchive {
    return createAtlasStrategyResearchEvidenceArchive({
      kind: "atlas.strategy-research-evidence-archive",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_CONTRACT_VERSION,
      archiveId:
        this.configuration.archiveId ?? LOCAL_RESEARCH_EVIDENCE_ARCHIVE_ID,
      mode: "RESEARCH",
      createdAt: this.configuration.createdAt,
      updatedAt: this.configuration.createdAt,
      entries: [],
    });
  }

  private async writeAtomically(
    archive: AtlasStrategyResearchEvidenceArchive,
  ): Promise<void> {
    const directory = dirname(this.configuration.filePath);
    const temporaryPath = `${this.configuration.filePath}.pending`;

    await mkdir(directory, { recursive: true });
    await writeFile(
      temporaryPath,
      `${JSON.stringify(archive, null, 2)}\n`,
      "utf8",
    );
    await rename(temporaryPath, this.configuration.filePath);
  }
}

export interface StrategyResearchEvidenceReviewLedgerStore {
  load(): Promise<AtlasStrategyResearchEvidenceReviewLedger>;
  append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly archive: AtlasStrategyResearchEvidenceArchive;
    readonly review: AtlasStrategyResearchEvidenceReview;
  }): Promise<AtlasStrategyResearchEvidenceReviewLedgerEntry>;
}

/**
 * File-backed development ledger for immutable evidence reviews. It has the
 * same narrow replaceability boundary as the Evidence Archive, and it cannot
 * contact a venue, create a market observation, or alter archived evidence.
 */
export class LocalStrategyResearchEvidenceReviewLedger implements StrategyResearchEvidenceReviewLedgerStore {
  public constructor(
    private readonly configuration: {
      readonly filePath: string;
      readonly ledgerId?: string;
      readonly createdAt: string;
    },
  ) {}

  public async load(): Promise<AtlasStrategyResearchEvidenceReviewLedger> {
    try {
      const serialized = await readFile(this.configuration.filePath, "utf8");
      const ledger = createAtlasStrategyResearchEvidenceReviewLedger(
        JSON.parse(serialized) as AtlasStrategyResearchEvidenceReviewLedger,
      );
      assertEvidenceReviewLedgerContentDigests(ledger);
      return ledger;
    } catch (error) {
      if (isMissingFileError(error)) {
        return this.createEmptyLedger();
      }
      throw error;
    }
  }

  public async append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly archive: AtlasStrategyResearchEvidenceArchive;
    readonly review: AtlasStrategyResearchEvidenceReview;
  }): Promise<AtlasStrategyResearchEvidenceReviewLedgerEntry> {
    const ledger = await this.load();
    const review = createAtlasStrategyResearchEvidenceReview(input.review);
    assertEvidenceReviewMatchesArchive({ archive: input.archive, review });
    const entry = createAtlasStrategyResearchEvidenceReviewLedgerEntry({
      kind: "atlas.strategy-research-evidence-review-ledger-entry",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_ENTRY_CONTRACT_VERSION,
      ledgerEntryId: input.ledgerEntryId,
      recordedAt: input.recordedAt,
      review,
      integrity: {
        algorithm: "SHA-256",
        contentDigest: createEvidenceReviewLedgerDigest({ review }),
      },
    });
    const nextLedger = createAtlasStrategyResearchEvidenceReviewLedger({
      ...ledger,
      updatedAt: input.recordedAt,
      entries: [...ledger.entries, entry],
    });

    await this.writeAtomically(nextLedger);
    return entry;
  }

  private createEmptyLedger(): AtlasStrategyResearchEvidenceReviewLedger {
    return createAtlasStrategyResearchEvidenceReviewLedger({
      kind: "atlas.strategy-research-evidence-review-ledger",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_LEDGER_CONTRACT_VERSION,
      ledgerId:
        this.configuration.ledgerId ?? LOCAL_RESEARCH_EVIDENCE_REVIEW_LEDGER_ID,
      mode: "RESEARCH",
      createdAt: this.configuration.createdAt,
      updatedAt: this.configuration.createdAt,
      entries: [],
    });
  }

  private async writeAtomically(
    ledger: AtlasStrategyResearchEvidenceReviewLedger,
  ): Promise<void> {
    const directory = dirname(this.configuration.filePath);
    const temporaryPath = `${this.configuration.filePath}.pending`;

    await mkdir(directory, { recursive: true });
    await writeFile(
      temporaryPath,
      `${JSON.stringify(ledger, null, 2)}\n`,
      "utf8",
    );
    await rename(temporaryPath, this.configuration.filePath);
  }
}

export interface AtlasCoreResearchContextAnnotationLedgerStore {
  load(): Promise<AtlasCoreResearchContextAnnotationLedger>;
  append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly annotation: AtlasCoreResearchContextAnnotation;
  }): Promise<AtlasCoreResearchContextAnnotationLedgerEntry>;
}

/**
 * File-backed, append-only development seam for frozen context annotations.
 * The adapter is intentionally local and has no API write path, market-data
 * capability, venue integration, risk authority, or execution capability.
 */
export class LocalAtlasCoreResearchContextAnnotationLedger implements AtlasCoreResearchContextAnnotationLedgerStore {
  public constructor(
    private readonly configuration: {
      readonly filePath: string;
      readonly ledgerId?: string;
      readonly createdAt: string;
    },
  ) {}

  public async load(): Promise<AtlasCoreResearchContextAnnotationLedger> {
    try {
      const serialized = await readFile(this.configuration.filePath, "utf8");
      const ledger = createAtlasCoreResearchContextAnnotationLedger(
        JSON.parse(serialized) as AtlasCoreResearchContextAnnotationLedger,
      );
      assertResearchContextAnnotationLedgerContentDigests(ledger);
      return ledger;
    } catch (error) {
      if (isMissingFileError(error)) {
        return this.createEmptyLedger();
      }
      throw error;
    }
  }

  public async append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly annotation: AtlasCoreResearchContextAnnotation;
  }): Promise<AtlasCoreResearchContextAnnotationLedgerEntry> {
    const ledger = await this.load();
    const annotation = createAtlasCoreResearchContextAnnotation(
      input.annotation,
    );
    const entry = createAtlasCoreResearchContextAnnotationLedgerEntry({
      kind: "atlas-core.research-context-annotation-ledger-entry",
      schemaVersion:
        ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ENTRY_CONTRACT_VERSION,
      ledgerEntryId: input.ledgerEntryId,
      recordedAt: input.recordedAt,
      annotation,
      integrity: {
        algorithm: "SHA-256",
        contentDigest: createResearchContextAnnotationLedgerDigest({
          annotation,
        }),
      },
    });
    const nextLedger = createAtlasCoreResearchContextAnnotationLedger({
      ...ledger,
      updatedAt: input.recordedAt,
      entries: [...ledger.entries, entry],
    });

    await this.writeAtomically(nextLedger);
    return entry;
  }

  private createEmptyLedger(): AtlasCoreResearchContextAnnotationLedger {
    return createAtlasCoreResearchContextAnnotationLedger({
      kind: "atlas-core.research-context-annotation-ledger",
      schemaVersion:
        ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_LEDGER_CONTRACT_VERSION,
      ledgerId:
        this.configuration.ledgerId ??
        LOCAL_RESEARCH_CONTEXT_ANNOTATION_LEDGER_ID,
      mode: "RESEARCH",
      createdAt: this.configuration.createdAt,
      updatedAt: this.configuration.createdAt,
      entries: [],
    });
  }

  private async writeAtomically(
    ledger: AtlasCoreResearchContextAnnotationLedger,
  ): Promise<void> {
    const directory = dirname(this.configuration.filePath);
    const temporaryPath = `${this.configuration.filePath}.pending`;

    await mkdir(directory, { recursive: true });
    await writeFile(
      temporaryPath,
      `${JSON.stringify(ledger, null, 2)}\n`,
      "utf8",
    );
    await rename(temporaryPath, this.configuration.filePath);
  }
}

export interface StrategyResearchReviewSessionLedgerStore {
  load(): Promise<AtlasStrategyResearchReviewSessionLedger>;
  append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly eligibility: AtlasStrategyResearchReviewSessionEligibilityReport;
    readonly protocol: AtlasStrategyResearchProtocol;
    readonly protocolReadiness: AtlasStrategyResearchProtocolReadinessReport;
    readonly archive: AtlasStrategyResearchEvidenceArchive;
    readonly archiveAudit: AtlasStrategyResearchEvidenceArchiveAuditReport;
    readonly evidenceReviewLedger: AtlasStrategyResearchEvidenceReviewLedger;
    readonly evidenceReviewAudit: AtlasStrategyResearchEvidenceReviewLedgerAuditReport;
    readonly sessionId: string;
    readonly createdAt: string;
  }): Promise<AtlasStrategyResearchReviewSessionLedgerEntry>;
}

/**
 * File-backed development ledger for already-frozen review sessions. It is
 * intentionally append-only and accepts only a session that passed the
 * upstream eligibility and provenance checks. It remains a replaceable local
 * persistence seam, never a production database or execution path.
 */
export class LocalStrategyResearchReviewSessionLedger implements StrategyResearchReviewSessionLedgerStore {
  public constructor(
    private readonly configuration: {
      readonly filePath: string;
      readonly ledgerId?: string;
      readonly createdAt: string;
    },
  ) {}

  public async load(): Promise<AtlasStrategyResearchReviewSessionLedger> {
    try {
      const serialized = await readFile(this.configuration.filePath, "utf8");
      const ledger = createAtlasStrategyResearchReviewSessionLedger(
        JSON.parse(serialized) as AtlasStrategyResearchReviewSessionLedger,
      );
      assertReviewSessionLedgerContentDigests(ledger);
      return ledger;
    } catch (error) {
      if (isMissingFileError(error)) {
        return this.createEmptyLedger();
      }
      throw error;
    }
  }

  public async append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly eligibility: AtlasStrategyResearchReviewSessionEligibilityReport;
    readonly protocol: AtlasStrategyResearchProtocol;
    readonly protocolReadiness: AtlasStrategyResearchProtocolReadinessReport;
    readonly archive: AtlasStrategyResearchEvidenceArchive;
    readonly archiveAudit: AtlasStrategyResearchEvidenceArchiveAuditReport;
    readonly evidenceReviewLedger: AtlasStrategyResearchEvidenceReviewLedger;
    readonly evidenceReviewAudit: AtlasStrategyResearchEvidenceReviewLedgerAuditReport;
    readonly sessionId: string;
    readonly createdAt: string;
  }): Promise<AtlasStrategyResearchReviewSessionLedgerEntry> {
    const ledger = await this.load();
    const session = freezeStrategyResearchReviewSession({
      eligibility: input.eligibility,
      protocol: input.protocol,
      protocolReadiness: input.protocolReadiness,
      archive: input.archive,
      archiveAudit: input.archiveAudit,
      evidenceReviewLedger: input.evidenceReviewLedger,
      evidenceReviewAudit: input.evidenceReviewAudit,
      sessionId: input.sessionId,
      createdAt: input.createdAt,
    });
    const entry = createAtlasStrategyResearchReviewSessionLedgerEntry({
      kind: "atlas.strategy-research-review-session-ledger-entry",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_ENTRY_CONTRACT_VERSION,
      ledgerEntryId: input.ledgerEntryId,
      recordedAt: input.recordedAt,
      session,
      integrity: {
        algorithm: "SHA-256",
        contentDigest: createReviewSessionLedgerDigest({ session }),
      },
    });
    const nextLedger = createAtlasStrategyResearchReviewSessionLedger({
      ...ledger,
      updatedAt: input.recordedAt,
      entries: [...ledger.entries, entry],
    });

    await this.writeAtomically(nextLedger);
    return entry;
  }

  private createEmptyLedger(): AtlasStrategyResearchReviewSessionLedger {
    return createAtlasStrategyResearchReviewSessionLedger({
      kind: "atlas.strategy-research-review-session-ledger",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_REVIEW_SESSION_LEDGER_CONTRACT_VERSION,
      ledgerId:
        this.configuration.ledgerId ?? LOCAL_RESEARCH_REVIEW_SESSION_LEDGER_ID,
      mode: "RESEARCH",
      createdAt: this.configuration.createdAt,
      updatedAt: this.configuration.createdAt,
      entries: [],
    });
  }

  private async writeAtomically(
    ledger: AtlasStrategyResearchReviewSessionLedger,
  ): Promise<void> {
    const directory = dirname(this.configuration.filePath);
    const temporaryPath = `${this.configuration.filePath}.pending`;

    await mkdir(directory, { recursive: true });
    await writeFile(
      temporaryPath,
      `${JSON.stringify(ledger, null, 2)}\n`,
      "utf8",
    );
    await rename(temporaryPath, this.configuration.filePath);
  }
}

export function createEvidenceArchiveDigest(input: {
  readonly manifest: AtlasStrategyResearchIntakeManifest;
  readonly admission: AtlasStrategyResearchIntakeAdmission;
}): string {
  return createHash("sha256")
    .update(
      stableStringify({ manifest: input.manifest, admission: input.admission }),
    )
    .digest("hex");
}

export function assertEvidenceArchiveContentDigests(
  archive: AtlasStrategyResearchEvidenceArchive,
): void {
  for (const entry of archive.entries) {
    const expectedDigest = createEvidenceArchiveDigest({
      manifest: entry.manifest,
      admission: entry.admission,
    });
    if (entry.integrity.contentDigest !== expectedDigest) {
      throw new Error(
        `Evidence archive content digest verification failed for ${entry.archiveEntryId}.`,
      );
    }
  }
}

export function createEvidenceReviewLedgerDigest(input: {
  readonly review: AtlasStrategyResearchEvidenceReview;
}): string {
  return createHash("sha256")
    .update(stableStringify({ review: input.review }))
    .digest("hex");
}

export function assertEvidenceReviewLedgerContentDigests(
  ledger: AtlasStrategyResearchEvidenceReviewLedger,
): void {
  for (const entry of ledger.entries) {
    const expectedDigest = createEvidenceReviewLedgerDigest({
      review: entry.review,
    });
    if (entry.integrity.contentDigest !== expectedDigest) {
      throw new Error(
        `Evidence review ledger content digest verification failed for ${entry.ledgerEntryId}.`,
      );
    }
  }
}

export function createResearchContextAnnotationLedgerDigest(input: {
  readonly annotation: AtlasCoreResearchContextAnnotation;
}): string {
  return createHash("sha256")
    .update(stableStringify({ annotation: input.annotation }))
    .digest("hex");
}

export function assertResearchContextAnnotationLedgerContentDigests(
  ledger: AtlasCoreResearchContextAnnotationLedger,
): void {
  for (const entry of ledger.entries) {
    const expectedDigest = createResearchContextAnnotationLedgerDigest({
      annotation: entry.annotation,
    });
    if (entry.integrity.contentDigest !== expectedDigest) {
      throw new Error(
        `Research context annotation ledger content digest verification failed for ${entry.ledgerEntryId}.`,
      );
    }
  }
}

export function createReviewSessionLedgerDigest(input: {
  readonly session: AtlasStrategyResearchReviewSession;
}): string {
  return createHash("sha256")
    .update(stableStringify({ session: input.session }))
    .digest("hex");
}

export function assertReviewSessionLedgerContentDigests(
  ledger: AtlasStrategyResearchReviewSessionLedger,
): void {
  for (const entry of ledger.entries) {
    const expectedDigest = createReviewSessionLedgerDigest({
      session: entry.session,
    });
    if (entry.integrity.contentDigest !== expectedDigest) {
      throw new Error(
        `Review-session ledger content digest verification failed for ${entry.ledgerEntryId}.`,
      );
    }
  }
}

function assertArchiveAuditMatchesArchive(input: {
  readonly archive: AtlasStrategyResearchEvidenceArchive;
  readonly audit: AtlasStrategyResearchEvidenceArchiveAuditReport;
}): void {
  const expected = auditStrategyResearchEvidenceArchive({
    archive: input.archive,
    auditId: input.audit.auditId,
    auditedAt: input.audit.auditedAt,
  });
  if (stableStringify(input.audit) !== stableStringify(expected)) {
    throw new Error(
      "Evidence archive audit does not match the preserved archive.",
    );
  }
}

function assertReviewAuditMatchesLedger(input: {
  readonly ledger: AtlasStrategyResearchEvidenceReviewLedger;
  readonly audit: AtlasStrategyResearchEvidenceReviewLedgerAuditReport;
}): void {
  const expected = auditStrategyResearchEvidenceReviewLedger({
    ledger: input.ledger,
    auditId: input.audit.auditId,
    auditedAt: input.audit.auditedAt,
  });
  if (stableStringify(input.audit) !== stableStringify(expected)) {
    throw new Error(
      "Evidence review ledger audit does not match the preserved review ledger.",
    );
  }
}

function assertExactIdentifierSet(input: {
  readonly expected: readonly string[];
  readonly actual: readonly string[];
  readonly fieldName: string;
}): void {
  if (
    input.expected.length !== input.actual.length ||
    input.expected.some((value, index) => value !== input.actual[index])
  ) {
    throw new Error(`${input.fieldName} changed after eligibility assessment.`);
  }
}

/**
 * Verifies the exact provenance chain before a fact-only review can enter the
 * ledger. This binds review facts to a preserved admission rather than to a
 * mutable screenshot or an unarchived in-memory object.
 */
export function assertEvidenceReviewMatchesArchive(input: {
  readonly archive: AtlasStrategyResearchEvidenceArchive;
  readonly review: AtlasStrategyResearchEvidenceReview;
}): void {
  const archive = createAtlasStrategyResearchEvidenceArchive(input.archive);
  const review = createAtlasStrategyResearchEvidenceReview(input.review);
  assertEvidenceArchiveContentDigests(archive);

  if (review.evidence.archiveId !== archive.archiveId) {
    throw new Error("Evidence review must reference its preserved archive.");
  }
  const archiveEntry = archive.entries.find(
    (entry) => entry.archiveEntryId === review.evidence.archiveEntryId,
  );
  if (archiveEntry === undefined) {
    throw new Error(
      "Evidence review must reference an archived evidence entry.",
    );
  }
  if (Date.parse(review.reviewedAt) < Date.parse(archiveEntry.archivedAt)) {
    throw new Error(
      "Evidence review cannot precede the archived evidence entry.",
    );
  }
  if (
    review.evidence.admissionId !== archiveEntry.admission.admissionId ||
    review.evidence.datasetId !== archiveEntry.admission.dataset.datasetId ||
    review.evidence.datasetVersion !==
      archiveEntry.admission.dataset.datasetVersion ||
    review.evidence.contentDigest !== archiveEntry.integrity.contentDigest
  ) {
    throw new Error(
      "Evidence review provenance must match its archived admission.",
    );
  }
  const datasetEntry = archiveEntry.admission.dataset.entries.find(
    (entry) => entry.entryId === review.evidence.datasetEntryId,
  );
  if (datasetEntry === undefined) {
    throw new Error(
      "Evidence review must reference a dataset entry in its archive.",
    );
  }
  if (
    review.evidence.recordId !== datasetEntry.researchRecord.recordId ||
    review.evidence.tattooRuleEvaluationId !==
      datasetEntry.tattooRuleInput.evaluationId
  ) {
    throw new Error(
      "Evidence review facts must match its archived dataset entry.",
    );
  }
}

function stableStringify(value: unknown): string {
  if (value === undefined) {
    return "null";
  }

  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function count<T>(
  values: readonly T[],
  predicate: (value: T) => boolean,
): number {
  return values.filter(predicate).length;
}

function quantityGate(
  minimum: number,
  observed: number,
): AtlasStrategyResearchProtocolQuantityGate {
  return {
    minimum,
    observed,
    status: observed >= minimum ? "MET" : "PENDING",
  };
}
