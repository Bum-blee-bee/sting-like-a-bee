import type { ContractVersion } from "./market-data.js";
import {
  assertAtlasStrategyResearchIntakeAdmission,
  assertAtlasStrategyResearchIntakeManifest,
  type AtlasStrategyResearchIntakeAdmission,
  type AtlasStrategyResearchIntakeManifest,
} from "./strategy-research-intake.js";

export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION =
  "v1" as const;

/**
 * An immutable admission event preserved by a research archive. Its digest is
 * calculated by the persistence adapter over the manifest and admission
 * payload; it supports tamper detection, not performance measurement.
 */
export interface AtlasStrategyResearchEvidenceArchiveEntry {
  readonly kind: "atlas.strategy-research-evidence-archive-entry";
  readonly schemaVersion: ContractVersion;
  readonly archiveEntryId: string;
  readonly archivedAt: string;
  readonly manifest: AtlasStrategyResearchIntakeManifest;
  readonly admission: AtlasStrategyResearchIntakeAdmission;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * A local, append-only research archive. It is a development persistence
 * boundary, not a production database and never a source of execution.
 */
export interface AtlasStrategyResearchEvidenceArchive {
  readonly kind: "atlas.strategy-research-evidence-archive";
  readonly schemaVersion: ContractVersion;
  readonly archiveId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchEvidenceArchiveEntry[];
}

/**
 * A reproducible quality audit of a preserved evidence archive. It measures
 * traceability and research coverage only; it intentionally excludes any
 * market outcome, expectancy, risk recommendation, or execution approval.
 */
export interface AtlasStrategyResearchEvidenceArchiveAuditReport {
  readonly kind: "atlas.strategy-research-evidence-archive-audit-report";
  readonly schemaVersion: ContractVersion;
  readonly auditId: string;
  readonly archiveId: string;
  readonly mode: "RESEARCH";
  readonly auditedAt: string;
  readonly inputs: {
    readonly archiveEntryIds: readonly string[];
  };
  readonly state: "EMPTY" | "VERIFIED";
  readonly coverage: {
    readonly admittedDatasets: number;
    readonly evidenceRecords: number;
    readonly longDirections: number;
    readonly shortDirections: number;
    readonly firstEntryCandidates: number;
    readonly confirmedCandidates: number;
    readonly noTrade: number;
    readonly invalidated: number;
    readonly awaitingConfirmation: number;
    readonly awaitingData: number;
    readonly timestampedStructureScreenshots: number;
    readonly timestampedExecutionScreenshots: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly verifiedArchiveEntries: number;
    readonly verifiedContentDigests: number;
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

export function createAtlasStrategyResearchEvidenceArchiveEntry(
  input: AtlasStrategyResearchEvidenceArchiveEntry,
): AtlasStrategyResearchEvidenceArchiveEntry {
  assertAtlasStrategyResearchEvidenceArchiveEntry(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceArchiveEntry(
  input: AtlasStrategyResearchEvidenceArchiveEntry,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-archive-entry") {
    throw new Error(
      "Evidence archive entry kind must be atlas.strategy-research-evidence-archive-entry.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research evidence archive entry version.",
    );
  }

  assertIdentifier(input.archiveEntryId, "archiveEntryId");
  assertUtcTimestamp(input.archivedAt, "archivedAt");
  assertAtlasStrategyResearchIntakeManifest(input.manifest);
  assertAtlasStrategyResearchIntakeAdmission(input.admission);

  if (input.admission.manifestId !== input.manifest.manifestId) {
    throw new Error(
      "Evidence archive entry admission must reference its preserved manifest.",
    );
  }

  if (
    input.admission.dataset.datasetId !== input.manifest.datasetId ||
    input.admission.dataset.datasetVersion !== input.manifest.datasetVersion ||
    input.admission.dataset.source !== input.manifest.source
  ) {
    throw new Error(
      "Evidence archive entry dataset must match its preserved manifest.",
    );
  }

  if (
    input.integrity.algorithm !== "SHA-256" ||
    !sha256Pattern.test(input.integrity.contentDigest)
  ) {
    throw new Error(
      "Evidence archive entry requires a lowercase SHA-256 content digest.",
    );
  }
}

export function createAtlasStrategyResearchEvidenceArchive(
  input: AtlasStrategyResearchEvidenceArchive,
): AtlasStrategyResearchEvidenceArchive {
  assertAtlasStrategyResearchEvidenceArchive(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceArchive(
  input: AtlasStrategyResearchEvidenceArchive,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-archive") {
    throw new Error(
      "Evidence archive kind must be atlas.strategy-research-evidence-archive.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research evidence archive version.");
  }

  assertIdentifier(input.archiveId, "archiveId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error("Evidence archive updatedAt cannot precede createdAt.");
  }

  if (input.mode !== "RESEARCH") {
    throw new Error("Evidence archives are restricted to RESEARCH mode.");
  }

  const archiveEntryIds = new Set<string>();
  const admissionIds = new Set<string>();
  const datasetVersions = new Set<string>();
  let priorArchivedAt = input.createdAt;

  for (const entry of input.entries) {
    assertAtlasStrategyResearchEvidenceArchiveEntry(entry);
    assertUnique(
      entry.archiveEntryId,
      archiveEntryIds,
      "evidence archive entry IDs",
    );
    assertUnique(
      entry.admission.admissionId,
      admissionIds,
      "evidence archive admission IDs",
    );
    assertUnique(
      `${entry.admission.dataset.datasetId}@${entry.admission.dataset.datasetVersion}`,
      datasetVersions,
      "evidence archive dataset versions",
    );

    if (Date.parse(entry.archivedAt) < Date.parse(priorArchivedAt)) {
      throw new Error(
        "Evidence archive entries must be ordered by archivedAt.",
      );
    }
    priorArchivedAt = entry.archivedAt;
  }
}

export function createAtlasStrategyResearchEvidenceArchiveAuditReport(
  input: AtlasStrategyResearchEvidenceArchiveAuditReport,
): AtlasStrategyResearchEvidenceArchiveAuditReport {
  assertAtlasStrategyResearchEvidenceArchiveAuditReport(input);
  return input;
}

export function assertAtlasStrategyResearchEvidenceArchiveAuditReport(
  input: AtlasStrategyResearchEvidenceArchiveAuditReport,
): void {
  if (input.kind !== "atlas.strategy-research-evidence-archive-audit-report") {
    throw new Error(
      "Evidence archive audit kind must be atlas.strategy-research-evidence-archive-audit-report.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research evidence archive audit version.",
    );
  }

  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.archiveId, "archiveId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");

  if (input.mode !== "RESEARCH") {
    throw new Error("Evidence archive audits are restricted to RESEARCH mode.");
  }

  const archiveEntryIds = new Set<string>();
  for (const archiveEntryId of input.inputs.archiveEntryIds) {
    assertIdentifier(archiveEntryId, "inputs.archiveEntryIds");
    assertUnique(
      archiveEntryId,
      archiveEntryIds,
      "evidence archive audit entry IDs",
    );
  }

  for (const [fieldName, value] of Object.entries(input.coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }

  if (
    input.coverage.admittedDatasets !== input.inputs.archiveEntryIds.length ||
    input.coverage.evidenceRecords !==
      input.coverage.longDirections + input.coverage.shortDirections ||
    input.coverage.evidenceRecords !==
      input.coverage.firstEntryCandidates +
        input.coverage.confirmedCandidates +
        input.coverage.noTrade +
        input.coverage.invalidated +
        input.coverage.awaitingConfirmation +
        input.coverage.awaitingData
  ) {
    throw new Error(
      "Evidence archive audit coverage partitions are inconsistent.",
    );
  }

  if (
    input.state === "EMPTY" &&
    (input.inputs.archiveEntryIds.length !== 0 ||
      input.coverage.admittedDatasets !== 0 ||
      input.coverage.evidenceRecords !== 0)
  ) {
    throw new Error("An EMPTY evidence archive audit cannot report coverage.");
  }

  if (
    input.state === "VERIFIED" &&
    (input.inputs.archiveEntryIds.length === 0 ||
      input.coverage.admittedDatasets === 0 ||
      input.coverage.evidenceRecords === 0)
  ) {
    throw new Error(
      "A VERIFIED evidence archive audit requires admitted evidence.",
    );
  }

  if (
    input.integrity.status !== "VERIFIED" ||
    input.integrity.verifiedArchiveEntries !==
      input.inputs.archiveEntryIds.length ||
    input.integrity.verifiedContentDigests !==
      input.inputs.archiveEntryIds.length
  ) {
    throw new Error(
      "Evidence archive audit integrity fields are inconsistent.",
    );
  }

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Evidence archive audits cannot approve risk or execution.",
    );
  }

  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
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
