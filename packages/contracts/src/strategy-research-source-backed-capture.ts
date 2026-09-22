import {
  assertAtlasResearchSourceBackedReviewPacket,
  type AtlasResearchSourceBackedReviewPacket,
} from "./research-source-backed-review.js";
import {
  assertAtlasStrategyResearchDataset,
  assertAtlasStrategyResearchDatasetEntry,
  type AtlasStrategyResearchDataset,
  type AtlasStrategyResearchDatasetEntry,
} from "./strategy-research-dataset.js";
import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_MANIFEST_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PROFILE_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_INTEGRITY_REPORT_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_ADMISSION_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_AUDIT_CONTRACT_VERSION =
  "v1" as const;

export type SourceBackedFounderCaptureCorrectionReason =
  | "FOUNDER_FACT_CORRECTION"
  | "SOURCE_SNAPSHOT_CORRECTION"
  | "INTAKE_METADATA_CORRECTION";

export type SourceBackedFounderCaptureCorrection =
  | { readonly kind: "ORIGINAL" }
  | {
      readonly kind: "SUPERSEDES";
      readonly supersedes: {
        readonly packetId: string;
        readonly contentDigest: string;
        readonly reason: SourceBackedFounderCaptureCorrectionReason;
      };
    };

/**
 * An immutable identity-only reference retained outside the packet assembly
 * batch. It allows an append-only correction to name its predecessor without
 * accepting mutation of the predecessor itself.
 */
export interface SourceBackedFounderCaptureRetentionReference {
  readonly packetId: string;
  readonly contentDigest: string;
  readonly capturedAt: string;
}

/**
 * A separate, screenshot-free founder intake for the v0.3 Bitstamp pilot.
 * It is deliberately not a new version of the v0.2 screenshot manifest, so
 * pre-existing capture packets remain readable and unmigrated.
 */
export interface AtlasStrategyResearchSourceBackedIntakeManifest {
  readonly kind: "atlas.strategy-research-source-backed-intake-manifest";
  readonly schemaVersion: ContractVersion;
  readonly manifestId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly strategy: {
    readonly strategyId: "atlas-core";
    readonly specificationVersion: "0.1";
  };
  readonly pilot: {
    readonly protocolVersion: "0.3";
    readonly provider: "BITSTAMP";
    readonly instrument: {
      readonly canonicalSymbol: "SOL-USD-SPOT";
      readonly venueSymbol: "solusd";
    };
  };
  readonly createdAt: string;
  readonly state: "OPEN_FOR_CAPTURE" | "CLOSED";
  readonly admissionRequirements: {
    readonly structureTimeframe: "15m";
    readonly allowedExecutionTimeframes: readonly ("1m" | "5m")[];
    readonly requireSealedStructureSnapshot: true;
    readonly requireSealedExecutionSnapshotWhenExecutionResponseExists: true;
    readonly requireHumanClosedBarFacts: true;
    readonly requireObservedTimestamp: true;
    readonly forbidChartScreenshots: true;
    readonly forbidTechnicalFixtures: true;
    readonly correctionPolicy: "APPEND_ONLY_SUPERSESSION";
    readonly retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG";
  };
}

/**
 * Read-only requirements for a screenshot-free founder capture. It contains
 * no public bars, founder facts, research classification, or write authority.
 */
export interface AtlasStrategyResearchSourceBackedFounderCaptureProfile {
  readonly kind: "atlas.strategy-research-source-backed-founder-capture-profile";
  readonly schemaVersion: ContractVersion;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly intake: {
    readonly manifestId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
  };
  readonly pilot: AtlasStrategyResearchSourceBackedIntakeManifest["pilot"];
  readonly packet: {
    readonly state: "COMPLETE_FOR_ADMISSION";
    readonly provenance: "PUBLIC_CLOSED_BAR_SOURCE";
    readonly requiredSnapshots: {
      readonly structure: "15m";
      readonly executionWhenObserved: readonly ("1m" | "5m")[];
      readonly integrityAlgorithm: "SHA-256";
    };
    readonly pendingReviewRequired: true;
    readonly correctionPolicy: "APPEND_ONLY_SUPERSESSION";
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * A requirements-only schema blueprint for a later local capture form. It
 * cannot become evidence or persist a packet by itself.
 */
export interface AtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate {
  readonly kind: "atlas.strategy-research-source-backed-founder-capture-draft-template";
  readonly schemaVersion: ContractVersion;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly intake: AtlasStrategyResearchSourceBackedFounderCaptureProfile["intake"];
  readonly targetPacket: {
    readonly kind: "atlas.strategy-research-source-backed-founder-capture-packet";
    readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
    readonly captureState: "COMPLETE_FOR_ADMISSION";
    readonly provenance: "PUBLIC_CLOSED_BAR_SOURCE";
  };
  readonly sections: readonly {
    readonly id:
      | "IDENTITY_AND_TIMING"
      | "SOURCE_SNAPSHOTS"
      | "CLOSED_BAR_FACTS"
      | "INTEGRITY_AND_RETENTION";
    readonly requiredFields: readonly string[];
  }[];
  readonly safeguards: {
    readonly templateContainsEvidence: false;
    readonly screenshotsRequired: false;
    readonly localPreflightRequiredBeforeAssembly: true;
    readonly automaticPersistence: false;
    readonly researchStatus: "NOT_VALIDATED";
    readonly riskStatus: "NOT_EVALUATED";
    readonly executionStatus: "UNAVAILABLE";
  };
}

/**
 * A sealed v0.3 founder capture. Human closed-bar facts are bound to a
 * separately verifiable public source packet, but are not thereby validated
 * as a strategy result. Corrections always require a new sealed packet.
 */
export interface AtlasStrategyResearchSourceBackedFounderCapturePacket {
  readonly kind: "atlas.strategy-research-source-backed-founder-capture-packet";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly capturedAt: string;
  readonly intake: AtlasStrategyResearchSourceBackedFounderCaptureProfile["intake"];
  readonly capture: {
    readonly state: "COMPLETE_FOR_ADMISSION";
    readonly observedAt: string;
    readonly provenance: "PUBLIC_CLOSED_BAR_SOURCE";
    readonly correction: SourceBackedFounderCaptureCorrection;
  };
  readonly sourceReviewPacket: AtlasResearchSourceBackedReviewPacket;
  readonly datasetEntry: AtlasStrategyResearchDatasetEntry;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * Fact-only verification result. It verifies exact packet and source-snapshot
 * identities; it does not score or review the human-provided facts.
 */
export interface AtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport {
  readonly kind: "atlas.strategy-research-source-backed-founder-capture-integrity-report";
  readonly schemaVersion: ContractVersion;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly verifiedAt: string;
  readonly inputs: {
    readonly sourceReviewPacketId: string;
    readonly sourceSnapshotIds: readonly string[];
  };
  readonly state: "VERIFIED";
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly packetContentDigest: string;
    readonly verifiedSnapshots: number;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export type SourceBackedFounderCapturePreflightIssueCode =
  | "VERIFICATION_TIME_PREMATURE"
  | "PACKET_DIGEST_MISMATCH"
  | "SOURCE_REVIEW_INTEGRITY_UNVERIFIED"
  | "PILOT_INSTRUMENT_UNSUPPORTED"
  | "EXECUTION_SNAPSHOT_REQUIRED"
  | "CORRECTION_REFERENCE_INVALID";

/**
 * A local, non-persistent correction queue for one structurally valid v0.3
 * capture. It does not assemble, admit, archive, evaluate, or execute.
 */
export interface AtlasStrategyResearchSourceBackedFounderCapturePreflightReport {
  readonly kind: "atlas.strategy-research-source-backed-founder-capture-preflight-report";
  readonly schemaVersion: ContractVersion;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly checkedAt: string;
  readonly packet: {
    readonly sourceReviewPacketId: string;
    readonly sourceSnapshotCount: number;
    readonly correctionKind: SourceBackedFounderCaptureCorrection["kind"];
  };
  readonly state: "READY_FOR_ADMISSION" | "REQUIRES_CORRECTION";
  readonly integrity: {
    readonly status: "VERIFIED" | "NOT_VERIFIED";
    readonly verifiedSnapshots: number;
  };
  readonly issues: readonly SourceBackedFounderCapturePreflightIssueCode[];
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * Separate admission result for the v0.3 pilot. Storage is intentionally
 * explicit: the legacy archive cannot receive this result automatically.
 */
export interface AtlasStrategyResearchSourceBackedIntakeAdmission {
  readonly kind: "atlas.strategy-research-source-backed-intake-admission";
  readonly schemaVersion: ContractVersion;
  readonly admissionId: string;
  readonly manifestId: string;
  readonly dataset: AtlasStrategyResearchDataset;
  readonly admittedAt: string;
  readonly sourceEvidence: {
    readonly packetIds: readonly string[];
    readonly packetContentDigests: readonly string[];
    readonly verifiedSourceSnapshots: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly admittedEntries: number;
  };
  readonly retention: {
    readonly model: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG";
    readonly state: "REQUIRES_EXPLICIT_PERSISTENCE";
    readonly correctionPolicy: "APPEND_ONLY_SUPERSESSION";
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * One exact sealed founder packet retained only after an operator explicitly
 * invokes the local packet-log boundary. It is not an archive admission or a
 * completed evidence review.
 */
export interface AtlasStrategyResearchSourceBackedPacketLogEntry {
  readonly kind: "atlas.strategy-research-source-backed-packet-log-entry";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_ENTRY_CONTRACT_VERSION;
  readonly logEntryId: string;
  readonly retainedAt: string;
  readonly packet: AtlasStrategyResearchSourceBackedFounderCapturePacket;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * Local, source-backed packet retention. Its append-only behavior is owned by
 * the storage adapter; this contract makes each persisted payload and its
 * correction chain independently checkable.
 */
export interface AtlasStrategyResearchSourceBackedPacketLog {
  readonly kind: "atlas.strategy-research-source-backed-packet-log";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_CONTRACT_VERSION;
  readonly logId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchSourceBackedPacketLogEntry[];
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * Fact-only integrity and retention-coverage report for a local packet log.
 * It cannot decide whether the retained evidence supports a strategy.
 */
export interface AtlasStrategyResearchSourceBackedPacketLogAuditReport {
  readonly kind: "atlas.strategy-research-source-backed-packet-log-audit-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_AUDIT_CONTRACT_VERSION;
  readonly auditId: string;
  readonly logId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly auditedAt: string;
  readonly inputs: {
    readonly logContentDigest: string;
    readonly logEntryIds: readonly string[];
  };
  readonly state: "EMPTY" | "VERIFIED";
  readonly coverage: {
    readonly retainedPackets: number;
    readonly originalPackets: number;
    readonly supersedingPackets: number;
    readonly verifiedSourceSnapshots: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly verifiedEntries: number;
    readonly verifiedPacketDigests: number;
    readonly verifiedLogDigest: true;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

type ResearchOnlyBoundary = {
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
};

const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const sha256Pattern = /^[a-f0-9]{64}$/;

export function createAtlasStrategyResearchSourceBackedIntakeManifest(
  input: AtlasStrategyResearchSourceBackedIntakeManifest,
): AtlasStrategyResearchSourceBackedIntakeManifest {
  assertAtlasStrategyResearchSourceBackedIntakeManifest(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedFounderCaptureProfile(
  input: AtlasStrategyResearchSourceBackedFounderCaptureProfile,
): AtlasStrategyResearchSourceBackedFounderCaptureProfile {
  assertAtlasStrategyResearchSourceBackedFounderCaptureProfile(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate(
  input: AtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate,
): AtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate {
  assertAtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedFounderCapturePacket(
  input: AtlasStrategyResearchSourceBackedFounderCapturePacket,
): AtlasStrategyResearchSourceBackedFounderCapturePacket {
  assertAtlasStrategyResearchSourceBackedFounderCapturePacket(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport(
  input: AtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport,
): AtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport {
  assertAtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedFounderCapturePreflightReport(
  input: AtlasStrategyResearchSourceBackedFounderCapturePreflightReport,
): AtlasStrategyResearchSourceBackedFounderCapturePreflightReport {
  assertAtlasStrategyResearchSourceBackedFounderCapturePreflightReport(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedIntakeAdmission(
  input: AtlasStrategyResearchSourceBackedIntakeAdmission,
): AtlasStrategyResearchSourceBackedIntakeAdmission {
  assertAtlasStrategyResearchSourceBackedIntakeAdmission(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedPacketLogEntry(
  input: AtlasStrategyResearchSourceBackedPacketLogEntry,
): AtlasStrategyResearchSourceBackedPacketLogEntry {
  assertAtlasStrategyResearchSourceBackedPacketLogEntry(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedPacketLog(
  input: AtlasStrategyResearchSourceBackedPacketLog,
): AtlasStrategyResearchSourceBackedPacketLog {
  assertAtlasStrategyResearchSourceBackedPacketLog(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedPacketLogAuditReport(
  input: AtlasStrategyResearchSourceBackedPacketLogAuditReport,
): AtlasStrategyResearchSourceBackedPacketLogAuditReport {
  assertAtlasStrategyResearchSourceBackedPacketLogAuditReport(input);
  return input;
}

export function assertAtlasStrategyResearchSourceBackedIntakeManifest(
  input: AtlasStrategyResearchSourceBackedIntakeManifest,
): void {
  if (input.kind !== "atlas.strategy-research-source-backed-intake-manifest") {
    throw new Error("Source-backed intake manifest kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_MANIFEST_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed intake manifest version.");
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.manifestId, "manifestId");
  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertUtcTimestamp(input.createdAt, "createdAt");
  if (input.state !== "OPEN_FOR_CAPTURE" && input.state !== "CLOSED") {
    throw new Error("Unsupported source-backed intake state.");
  }
  assertPilot(input.pilot);

  const requirements = input.admissionRequirements;
  if (
    requirements.structureTimeframe !== "15m" ||
    !hasAllowedExecutionTimeframes(requirements.allowedExecutionTimeframes) ||
    !requirements.requireSealedStructureSnapshot ||
    !requirements.requireSealedExecutionSnapshotWhenExecutionResponseExists ||
    !requirements.requireHumanClosedBarFacts ||
    !requirements.requireObservedTimestamp ||
    !requirements.forbidChartScreenshots ||
    !requirements.forbidTechnicalFixtures ||
    requirements.correctionPolicy !== "APPEND_ONLY_SUPERSESSION" ||
    requirements.retentionModel !== "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG"
  ) {
    throw new Error("Source-backed intake manifest requirements are invalid.");
  }
}

export function assertAtlasStrategyResearchSourceBackedFounderCaptureProfile(
  input: AtlasStrategyResearchSourceBackedFounderCaptureProfile,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-founder-capture-profile"
  ) {
    throw new Error("Source-backed founder capture profile kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PROFILE_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed founder capture profile version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIntakeIdentity(input.intake);
  assertPilot(input.pilot);
  if (
    input.packet.state !== "COMPLETE_FOR_ADMISSION" ||
    input.packet.provenance !== "PUBLIC_CLOSED_BAR_SOURCE" ||
    input.packet.requiredSnapshots.structure !== "15m" ||
    !hasAllowedExecutionTimeframes(
      input.packet.requiredSnapshots.executionWhenObserved,
    ) ||
    input.packet.requiredSnapshots.integrityAlgorithm !== "SHA-256" ||
    !input.packet.pendingReviewRequired ||
    input.packet.correctionPolicy !== "APPEND_ONLY_SUPERSESSION"
  ) {
    throw new Error(
      "Source-backed founder capture profile requirements are invalid.",
    );
  }
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate(
  input: AtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-founder-capture-draft-template"
  ) {
    throw new Error(
      "Source-backed founder capture draft template kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed founder capture draft template version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIntakeIdentity(input.intake);
  if (
    input.targetPacket.kind !==
      "atlas.strategy-research-source-backed-founder-capture-packet" ||
    input.targetPacket.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION ||
    input.targetPacket.captureState !== "COMPLETE_FOR_ADMISSION" ||
    input.targetPacket.provenance !== "PUBLIC_CLOSED_BAR_SOURCE"
  ) {
    throw new Error(
      "Source-backed founder capture draft template target packet is invalid.",
    );
  }

  const sections = new Set([
    "IDENTITY_AND_TIMING",
    "SOURCE_SNAPSHOTS",
    "CLOSED_BAR_FACTS",
    "INTEGRITY_AND_RETENTION",
  ]);
  if (input.sections.length !== sections.size) {
    throw new Error(
      "Source-backed founder capture draft template sections are incomplete.",
    );
  }
  for (const section of input.sections) {
    if (!sections.delete(section.id) || section.requiredFields.length === 0) {
      throw new Error(
        "Source-backed founder capture draft template sections are invalid.",
      );
    }
    for (const field of section.requiredFields) {
      assertIdentifier(field, "sections.requiredFields");
    }
  }
  if (sections.size !== 0) {
    throw new Error(
      "Source-backed founder capture draft template sections are incomplete.",
    );
  }
  if (
    input.safeguards.templateContainsEvidence ||
    input.safeguards.screenshotsRequired ||
    !input.safeguards.localPreflightRequiredBeforeAssembly ||
    input.safeguards.automaticPersistence ||
    input.safeguards.researchStatus !== "NOT_VALIDATED" ||
    input.safeguards.riskStatus !== "NOT_EVALUATED" ||
    input.safeguards.executionStatus !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Source-backed founder capture draft template safeguards are invalid.",
    );
  }
}

export function assertAtlasStrategyResearchSourceBackedFounderCapturePacket(
  input: AtlasStrategyResearchSourceBackedFounderCapturePacket,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-founder-capture-packet"
  ) {
    throw new Error("Source-backed founder capture packet kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed founder capture packet version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.capturedAt, "capturedAt");
  assertIntakeIdentity(input.intake);
  if (
    input.capture.state !== "COMPLETE_FOR_ADMISSION" ||
    input.capture.provenance !== "PUBLIC_CLOSED_BAR_SOURCE"
  ) {
    throw new Error("Source-backed founder capture packet state is invalid.");
  }
  assertUtcTimestamp(input.capture.observedAt, "capture.observedAt");
  assertCorrection(input.capture.correction);
  assertAtlasResearchSourceBackedReviewPacket(input.sourceReviewPacket);
  assertAtlasStrategyResearchDatasetEntry(input.datasetEntry);
  assertPacketAlignment(input);
  assertPacketIntegrity(input.integrity);
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport(
  input: AtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-founder-capture-integrity-report"
  ) {
    throw new Error(
      "Source-backed founder capture integrity report kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_INTEGRITY_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed founder capture integrity report version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.verifiedAt, "verifiedAt");
  assertIdentifier(
    input.inputs.sourceReviewPacketId,
    "inputs.sourceReviewPacketId",
  );
  assertUniqueIdentifiers(
    input.inputs.sourceSnapshotIds,
    "inputs.sourceSnapshotIds",
  );
  if (
    input.inputs.sourceSnapshotIds.length === 0 ||
    input.state !== "VERIFIED" ||
    input.integrity.algorithm !== "SHA-256" ||
    !sha256Pattern.test(input.integrity.packetContentDigest) ||
    !Number.isInteger(input.integrity.verifiedSnapshots) ||
    input.integrity.verifiedSnapshots <= 0 ||
    input.integrity.verifiedSnapshots !== input.inputs.sourceSnapshotIds.length
  ) {
    throw new Error(
      "Source-backed founder capture integrity report fields are invalid.",
    );
  }
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedFounderCapturePreflightReport(
  input: AtlasStrategyResearchSourceBackedFounderCapturePreflightReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-founder-capture-preflight-report"
  ) {
    throw new Error(
      "Source-backed founder capture preflight report kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed founder capture preflight report version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.checkedAt, "checkedAt");
  assertIdentifier(
    input.packet.sourceReviewPacketId,
    "packet.sourceReviewPacketId",
  );
  if (
    !Number.isInteger(input.packet.sourceSnapshotCount) ||
    input.packet.sourceSnapshotCount <= 0 ||
    (input.packet.correctionKind !== "ORIGINAL" &&
      input.packet.correctionKind !== "SUPERSEDES") ||
    !Number.isInteger(input.integrity.verifiedSnapshots) ||
    input.integrity.verifiedSnapshots < 0
  ) {
    throw new Error(
      "Source-backed founder capture preflight report fields are invalid.",
    );
  }
  assertPreflightIssues(input);
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedIntakeAdmission(
  input: AtlasStrategyResearchSourceBackedIntakeAdmission,
): void {
  if (input.kind !== "atlas.strategy-research-source-backed-intake-admission") {
    throw new Error("Source-backed intake admission kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_ADMISSION_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed intake admission version.");
  }
  assertIdentifier(input.admissionId, "admissionId");
  assertIdentifier(input.manifestId, "manifestId");
  assertUtcTimestamp(input.admittedAt, "admittedAt");
  assertAtlasStrategyResearchDataset(input.dataset);
  if (
    input.dataset.source !== "FOUNDER_EVIDENCE" ||
    input.dataset.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Source-backed intake admissions may contain founder evidence in RESEARCH mode only.",
    );
  }
  assertUniqueIdentifiers(
    input.sourceEvidence.packetIds,
    "sourceEvidence.packetIds",
  );
  assertUniqueDigests(
    input.sourceEvidence.packetContentDigests,
    "sourceEvidence.packetContentDigests",
  );
  if (
    input.sourceEvidence.packetIds.length === 0 ||
    input.sourceEvidence.packetIds.length !== input.dataset.entries.length ||
    input.sourceEvidence.packetContentDigests.length !==
      input.dataset.entries.length ||
    !Number.isInteger(input.sourceEvidence.verifiedSourceSnapshots) ||
    input.sourceEvidence.verifiedSourceSnapshots <
      input.dataset.entries.length ||
    input.integrity.status !== "VERIFIED" ||
    !Number.isInteger(input.integrity.admittedEntries) ||
    input.integrity.admittedEntries <= 0 ||
    input.integrity.admittedEntries !== input.dataset.entries.length ||
    input.retention.model !== "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG" ||
    input.retention.state !== "REQUIRES_EXPLICIT_PERSISTENCE" ||
    input.retention.correctionPolicy !== "APPEND_ONLY_SUPERSESSION"
  ) {
    throw new Error("Source-backed intake admission fields are invalid.");
  }
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedPacketLogEntry(
  input: AtlasStrategyResearchSourceBackedPacketLogEntry,
): void {
  if (input.kind !== "atlas.strategy-research-source-backed-packet-log-entry") {
    throw new Error("Source-backed packet-log entry kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed packet-log entry version.");
  }
  assertIdentifier(input.logEntryId, "logEntryId");
  assertUtcTimestamp(input.retainedAt, "retainedAt");
  assertAtlasStrategyResearchSourceBackedFounderCapturePacket(input.packet);
  if (Date.parse(input.retainedAt) < Date.parse(input.packet.capturedAt)) {
    throw new Error(
      "Source-backed packet-log retention cannot precede packet capture.",
    );
  }
  assertPacketIntegrity(input.integrity);
}

export function assertAtlasStrategyResearchSourceBackedPacketLog(
  input: AtlasStrategyResearchSourceBackedPacketLog,
): void {
  if (input.kind !== "atlas.strategy-research-source-backed-packet-log") {
    throw new Error("Source-backed packet log kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed packet log version.");
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.logId, "logId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error(
      "Source-backed packet log updatedAt cannot precede createdAt.",
    );
  }
  assertPacketIntegrity(input.integrity);

  const entryIds = new Set<string>();
  const packetIds = new Set<string>();
  const packetDigests = new Set<string>();
  let previousRetainedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchSourceBackedPacketLogEntry(entry);
    if (!entryIds.add(entry.logEntryId)) {
      throw new Error("Source-backed packet log entry IDs must be unique.");
    }
    if (!packetIds.add(entry.packet.packetId)) {
      throw new Error("Source-backed packet log packet IDs must be unique.");
    }
    if (!packetDigests.add(entry.packet.integrity.contentDigest)) {
      throw new Error(
        "Source-backed packet log packet digests must be unique.",
      );
    }
    if (Date.parse(entry.retainedAt) <= Date.parse(previousRetainedAt)) {
      throw new Error(
        "Source-backed packet log retention timestamps must be strictly increasing.",
      );
    }
    previousRetainedAt = entry.retainedAt;

    const correction = entry.packet.capture.correction;
    if (correction.kind === "SUPERSEDES") {
      const predecessor = input.entries.find(
        (candidate) =>
          candidate.packet.packetId === correction.supersedes.packetId &&
          candidate.packet.integrity.contentDigest ===
            correction.supersedes.contentDigest,
      );
      if (
        predecessor === undefined ||
        Date.parse(predecessor.retainedAt) >= Date.parse(entry.retainedAt)
      ) {
        throw new Error(
          "Source-backed packet log supersession must reference an earlier retained packet exactly.",
        );
      }
    }
  }
  if (
    (input.entries.length === 0 && input.updatedAt !== input.createdAt) ||
    (input.entries.length > 0 && input.updatedAt !== previousRetainedAt)
  ) {
    throw new Error(
      "Source-backed packet log updatedAt must match its latest retained entry.",
    );
  }
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedPacketLogAuditReport(
  input: AtlasStrategyResearchSourceBackedPacketLogAuditReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-packet-log-audit-report"
  ) {
    throw new Error("Source-backed packet-log audit report kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_PACKET_LOG_AUDIT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed packet-log audit version.");
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.logId, "logId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  if (!sha256Pattern.test(input.inputs.logContentDigest)) {
    throw new Error("Source-backed packet-log audit digest is invalid.");
  }
  assertUniqueIdentifiers(input.inputs.logEntryIds, "inputs.logEntryIds");
  const coverage = input.coverage;
  if (
    !nonNegativeInteger(coverage.retainedPackets) ||
    !nonNegativeInteger(coverage.originalPackets) ||
    !nonNegativeInteger(coverage.supersedingPackets) ||
    !nonNegativeInteger(coverage.verifiedSourceSnapshots) ||
    coverage.retainedPackets !==
      coverage.originalPackets + coverage.supersedingPackets ||
    input.inputs.logEntryIds.length !== coverage.retainedPackets ||
    input.integrity.status !== "VERIFIED" ||
    !nonNegativeInteger(input.integrity.verifiedEntries) ||
    !nonNegativeInteger(input.integrity.verifiedPacketDigests) ||
    input.integrity.verifiedEntries !== coverage.retainedPackets ||
    input.integrity.verifiedPacketDigests !== coverage.retainedPackets ||
    !input.integrity.verifiedLogDigest ||
    (input.state === "EMPTY" && coverage.retainedPackets !== 0) ||
    (input.state === "VERIFIED" && coverage.retainedPackets === 0)
  ) {
    throw new Error(
      "Source-backed packet-log audit report fields are invalid.",
    );
  }
  assertResearchOnlyBoundary(input);
}

function assertPacketAlignment(
  input: AtlasStrategyResearchSourceBackedFounderCapturePacket,
): void {
  const { datasetEntry: entry, sourceReviewPacket: sourcePacket } = input;
  if (
    entry.source !== "FOUNDER_EVIDENCE" ||
    entry.datasetId !== input.intake.datasetId ||
    entry.datasetVersion !== input.intake.datasetVersion ||
    entry.recordedAt !== input.capture.observedAt ||
    entry.researchRecord.recordedAt !== input.capture.observedAt ||
    entry.tattooRuleInput.observedAt !== input.capture.observedAt ||
    input.capture.observedAt !== sourcePacket.observedAt ||
    entry.researchRecord.correlationId !== sourcePacket.correlationId ||
    entry.tattooRuleInput.correlationId !== sourcePacket.correlationId ||
    entry.researchRecord.causationEventId !==
      sourcePacket.snapshots.structure.snapshotId ||
    entry.tattooRuleInput.causationContextSnapshotId !==
      sourcePacket.snapshots.structure.snapshotId
  ) {
    throw new Error(
      "Source-backed founder capture packet facts must align with its source review packet.",
    );
  }
  if (Date.parse(input.capturedAt) < Date.parse(sourcePacket.preparedAt)) {
    throw new Error(
      "Source-backed founder capture packet cannot precede source review preparation.",
    );
  }
  if (entry.researchRecord.review.status !== "PENDING") {
    throw new Error(
      "Source-backed founder capture packet cannot contain a completed research review.",
    );
  }

  const instrument = sourcePacket.snapshots.structure.query.instrument;
  if (
    instrument.canonicalSymbol !== "SOL-USD-SPOT" ||
    instrument.baseAsset !== "SOL" ||
    instrument.quoteAsset !== "USD" ||
    instrument.venue !== "BITSTAMP" ||
    instrument.venueSymbol !== "solusd" ||
    instrument.marketType !== "SPOT" ||
    !sameInstrument(entry.researchRecord.instrument, instrument)
  ) {
    throw new Error(
      "Source-backed founder capture packet is restricted to the Bitstamp SOL/USD spot pilot.",
    );
  }
  if (
    entry.researchRecord.timeframes.structure !== "15m" ||
    entry.tattooRuleInput.configuration.structureInterval !== "15m" ||
    entry.researchRecord.timeframes.execution !==
      entry.tattooRuleInput.configuration.executionInterval
  ) {
    throw new Error(
      "Source-backed founder capture packet timeframes are invalid.",
    );
  }

  const executionSnapshot = sourcePacket.snapshots.execution;
  const requiresExecution =
    entry.tattooRuleInput.confirmation.executionResponse !== "NOT_OBSERVED";
  if (
    requiresExecution &&
    (executionSnapshot === undefined ||
      executionSnapshot.query.interval !==
        entry.tattooRuleInput.configuration.executionInterval)
  ) {
    throw new Error(
      "Source-backed founder capture packet requires a matching execution snapshot.",
    );
  }
  assertExactSourceArtifacts({ entry, sourcePacket, requiresExecution });
}

function assertExactSourceArtifacts(input: {
  readonly entry: AtlasStrategyResearchDatasetEntry;
  readonly sourcePacket: AtlasResearchSourceBackedReviewPacket;
  readonly requiresExecution: boolean;
}): void {
  const expectedSnapshots = [
    input.sourcePacket.snapshots.structure,
    ...(input.sourcePacket.snapshots.execution === undefined
      ? []
      : [input.sourcePacket.snapshots.execution]),
  ];
  const artifacts = input.entry.researchRecord.evidence.artifacts;
  if (
    artifacts.length !== expectedSnapshots.length ||
    artifacts.some((artifact) => artifact.kind !== "PUBLIC_MARKET_SNAPSHOT") ||
    input.entry.researchRecord.evidence.contextSnapshotIds.length !==
      expectedSnapshots.length
  ) {
    throw new Error(
      "Source-backed founder capture packet must contain only its exact public market snapshot artifacts.",
    );
  }
  for (const [index, snapshot] of expectedSnapshots.entries()) {
    const artifact = artifacts[index];
    const contextSnapshotId =
      input.entry.researchRecord.evidence.contextSnapshotIds[index];
    if (
      artifact === undefined ||
      contextSnapshotId !== snapshot.snapshotId ||
      artifact.reference !== snapshot.snapshotId ||
      artifact.capturedAt !== snapshot.receivedAt ||
      artifact.timeframe !== snapshot.query.interval ||
      artifact.integrity?.algorithm !== "SHA-256" ||
      artifact.integrity.contentDigest !== snapshot.integrity.contentDigest
    ) {
      throw new Error(
        "Source-backed founder capture packet public market snapshot artifacts must match the sealed source snapshots exactly.",
      );
    }
  }
  if (
    input.requiresExecution &&
    input.sourcePacket.snapshots.execution === undefined
  ) {
    throw new Error(
      "Source-backed founder capture packet requires a matching execution snapshot.",
    );
  }
}

function assertPilot(
  input: AtlasStrategyResearchSourceBackedIntakeManifest["pilot"],
): void {
  if (
    input.protocolVersion !== "0.3" ||
    input.provider !== "BITSTAMP" ||
    input.instrument.canonicalSymbol !== "SOL-USD-SPOT" ||
    input.instrument.venueSymbol !== "solusd"
  ) {
    throw new Error(
      "Source-backed intake is restricted to the Bitstamp SOL/USD spot pilot.",
    );
  }
}

function assertCorrection(input: SourceBackedFounderCaptureCorrection): void {
  if (input.kind === "ORIGINAL") {
    return;
  }
  if (input.kind !== "SUPERSEDES") {
    throw new Error(
      "Source-backed founder capture correction kind is invalid.",
    );
  }
  assertIdentifier(
    input.supersedes.packetId,
    "capture.correction.supersedes.packetId",
  );
  if (!sha256Pattern.test(input.supersedes.contentDigest)) {
    throw new Error(
      "Source-backed founder capture correction digest is invalid.",
    );
  }
  if (
    input.supersedes.reason !== "FOUNDER_FACT_CORRECTION" &&
    input.supersedes.reason !== "SOURCE_SNAPSHOT_CORRECTION" &&
    input.supersedes.reason !== "INTAKE_METADATA_CORRECTION"
  ) {
    throw new Error(
      "Source-backed founder capture correction reason is invalid.",
    );
  }
}

function assertPacketIntegrity(input: {
  readonly algorithm: string;
  readonly contentDigest: string;
}): void {
  if (
    input.algorithm !== "SHA-256" ||
    !sha256Pattern.test(input.contentDigest)
  ) {
    throw new Error(
      "Source-backed founder capture packet integrity is invalid.",
    );
  }
}

function assertPreflightIssues(
  input: AtlasStrategyResearchSourceBackedFounderCapturePreflightReport,
): void {
  const issues = new Set<SourceBackedFounderCapturePreflightIssueCode>();
  for (const issue of input.issues) {
    if (
      issue !== "VERIFICATION_TIME_PREMATURE" &&
      issue !== "PACKET_DIGEST_MISMATCH" &&
      issue !== "SOURCE_REVIEW_INTEGRITY_UNVERIFIED" &&
      issue !== "PILOT_INSTRUMENT_UNSUPPORTED" &&
      issue !== "EXECUTION_SNAPSHOT_REQUIRED" &&
      issue !== "CORRECTION_REFERENCE_INVALID"
    ) {
      throw new Error(
        "Source-backed founder capture preflight issue code is invalid.",
      );
    }
    if (issues.has(issue)) {
      throw new Error(
        "Source-backed founder capture preflight issue codes must be unique.",
      );
    }
    issues.add(issue);
  }
  if (
    (input.state === "READY_FOR_ADMISSION" &&
      (input.integrity.status !== "VERIFIED" ||
        input.integrity.verifiedSnapshots !==
          input.packet.sourceSnapshotCount ||
        input.issues.length !== 0)) ||
    (input.state === "REQUIRES_CORRECTION" &&
      (input.integrity.status !== "NOT_VERIFIED" ||
        input.integrity.verifiedSnapshots !== 0 ||
        input.issues.length === 0))
  ) {
    throw new Error(
      "Source-backed founder capture preflight report state is invalid.",
    );
  }
}

function assertFounderResearchIdentity(input: {
  readonly source: string;
  readonly mode: string;
}): void {
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Source-backed founder capture contracts are restricted to founder evidence in RESEARCH mode.",
    );
  }
}

function assertIntakeIdentity(input: {
  readonly manifestId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
}): void {
  assertIdentifier(input.manifestId, "intake.manifestId");
  assertIdentifier(input.datasetId, "intake.datasetId");
  assertIdentifier(input.datasetVersion, "intake.datasetVersion");
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Source-backed founder capture cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function sameInstrument(
  left: AtlasStrategyResearchDatasetEntry["researchRecord"]["instrument"],
  right: AtlasResearchSourceBackedReviewPacket["snapshots"]["structure"]["query"]["instrument"],
): boolean {
  return (
    left.canonicalSymbol === right.canonicalSymbol &&
    left.baseAsset === right.baseAsset &&
    left.quoteAsset === right.quoteAsset &&
    left.venue === right.venue &&
    left.venueSymbol === right.venueSymbol &&
    left.marketType === right.marketType
  );
}

function hasAllowedExecutionTimeframes(timeframes: readonly string[]): boolean {
  return (
    timeframes.length > 0 &&
    timeframes.every((timeframe) => timeframe === "1m" || timeframe === "5m")
  );
}

function assertUniqueIdentifiers(
  values: readonly string[],
  fieldName: string,
): void {
  const seen = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    if (seen.has(value)) {
      throw new Error(`${fieldName} must not contain duplicates.`);
    }
    seen.add(value);
  }
}

function assertUniqueDigests(
  values: readonly string[],
  fieldName: string,
): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (!sha256Pattern.test(value)) {
      throw new Error(`${fieldName} must contain SHA-256 digests.`);
    }
    if (seen.has(value)) {
      throw new Error(`${fieldName} must not contain duplicates.`);
    }
    seen.add(value);
  }
}

function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

function nonNegativeInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}
