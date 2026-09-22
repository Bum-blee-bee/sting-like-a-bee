import {
  assertAtlasStrategyResearchDatasetEntry,
  type AtlasStrategyResearchDatasetEntry,
} from "./strategy-research-dataset.js";
import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION =
  "v2" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_LEGACY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PROFILE_CONTRACT_VERSION =
  "v2" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_ARTIFACT_INTEGRITY_REPORT_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_BATCH_PREFLIGHT_REPORT_CONTRACT_VERSION =
  "v1" as const;

/**
 * Read-only requirements for preparing a complete founder capture packet.
 * It publishes no market example and accepts no writes.
 */
export interface AtlasStrategyResearchFounderEvidenceCaptureProfile {
  readonly kind: "atlas.strategy-research-founder-evidence-capture-profile";
  readonly schemaVersion: ContractVersion;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly intake: {
    readonly manifestId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
  };
  readonly packet: {
    readonly state: "COMPLETE_FOR_ADMISSION";
    readonly provenance: "MANUAL_CHART_OBSERVATION";
    readonly artifactIntegrity: {
      readonly requiredForChartScreenshots: true;
      readonly algorithm: "SHA-256";
    };
    readonly requiredArtifacts: {
      readonly structure: "15m";
      readonly executionWhenObserved: readonly ("1m" | "5m")[];
    };
    readonly pendingReviewRequired: true;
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
 * A requirements-only blueprint for a future local capture form. It contains
 * no founder observation, chart data, artifact bytes, or packet that could be
 * admitted. The blueprint keeps the eventual user interface aligned with the
 * same fixed capture invariants as the packet contract.
 */
export interface AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate {
  readonly kind: "atlas.strategy-research-founder-evidence-capture-draft-template";
  readonly schemaVersion: ContractVersion;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly intake: {
    readonly manifestId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
  };
  readonly targetPacket: {
    readonly kind: "atlas.strategy-research-founder-evidence-capture-packet";
    readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
    readonly captureState: "COMPLETE_FOR_ADMISSION";
    readonly provenance: "MANUAL_CHART_OBSERVATION";
  };
  readonly sections: readonly {
    readonly id:
      | "IDENTITY_AND_TIMING"
      | "CLOSED_BAR_FACTS"
      | "CHART_ARTIFACTS"
      | "LOCAL_PREFLIGHT";
    readonly requiredFields: readonly string[];
  }[];
  readonly captureRequirements: {
    readonly structureInterval: "15m";
    readonly executionIntervalsWhenObserved: readonly ("1m" | "5m")[];
    readonly screenshotDigestAlgorithm: "SHA-256";
    readonly reviewStatusBeforeAdmission: "PENDING";
  };
  readonly safeguards: {
    readonly templateContainsEvidence: false;
    readonly preflightRequiredBeforeAssembly: true;
    readonly researchStatus: "NOT_VALIDATED";
    readonly riskStatus: "NOT_EVALUATED";
    readonly executionStatus: "UNAVAILABLE";
  };
}

/**
 * A complete, pre-admission collection unit for one founder observation.
 *
 * The packet freezes what was observable at capture time and can be checked
 * before it is converted into a founder-evidence dataset. It is not an
 * archive entry, review, strategy verdict, risk decision, or trade
 * instruction.
 */
export interface AtlasStrategyResearchFounderEvidenceCapturePacket {
  readonly kind: "atlas.strategy-research-founder-evidence-capture-packet";
  readonly schemaVersion:
    | typeof ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_LEGACY_CONTRACT_VERSION
    | typeof ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly capturedAt: string;
  readonly intake: {
    readonly manifestId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
  };
  readonly capture: {
    readonly state: "COMPLETE_FOR_ADMISSION";
    readonly observedAt: string;
    readonly provenance: "MANUAL_CHART_OBSERVATION";
  };
  readonly datasetEntry: AtlasStrategyResearchDatasetEntry;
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
 * A fact-only result of comparing a complete founder packet's declared
 * screenshot digests with locally supplied screenshot bytes. It contains no
 * screenshot content, market interpretation, review outcome, or trade data.
 */
export interface AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport {
  readonly kind: "atlas.strategy-research-founder-artifact-integrity-report";
  readonly schemaVersion: ContractVersion;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly verifiedAt: string;
  readonly inputs: {
    readonly chartArtifactReferences: readonly string[];
  };
  readonly state: "VERIFIED";
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly verifiedArtifacts: number;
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

export type FounderEvidenceCapturePreflightIssueCode =
  | "LEGACY_PACKET_VERSION"
  | "VERIFICATION_TIME_PREMATURE"
  | "SCREENSHOT_BYTES_INVALID"
  | "SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED"
  | "SCREENSHOT_DIGEST_MISMATCH"
  | "ARTIFACT_INTEGRITY_UNVERIFIED";

/**
 * A local, fact-only readiness result for one already valid capture packet.
 * It deliberately reports only whether the packet can enter the next
 * admission step; it contains neither image bytes nor a research verdict.
 */
export interface AtlasStrategyResearchFounderEvidenceCapturePreflightReport {
  readonly kind: "atlas.strategy-research-founder-evidence-capture-preflight-report";
  readonly schemaVersion: ContractVersion;
  readonly packetId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly checkedAt: string;
  readonly packet: {
    readonly schemaVersion:
      | typeof ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_LEGACY_CONTRACT_VERSION
      | typeof ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
    readonly chartScreenshotCount: number;
  };
  readonly state: "READY_FOR_ADMISSION" | "REQUIRES_CORRECTION";
  readonly integrity: {
    readonly status: "VERIFIED" | "NOT_VERIFIED";
    readonly verifiedArtifacts: number;
  };
  readonly issues: readonly FounderEvidenceCapturePreflightIssueCode[];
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
 * A local, non-persistent readiness summary for a collection of already valid
 * founder capture packets. It lists only packet identities and correction
 * codes so a complete capture batch can be fixed before any assembly attempt.
 */
export interface AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport {
  readonly kind: "atlas.strategy-research-founder-evidence-capture-batch-preflight-report";
  readonly schemaVersion: ContractVersion;
  readonly batchId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly checkedAt: string;
  readonly packetCount: number;
  readonly state: "READY_FOR_ADMISSION" | "REQUIRES_CORRECTION";
  readonly integrity: {
    readonly status: "VERIFIED" | "NOT_VERIFIED";
    readonly readyPackets: number;
    readonly packetsRequiringCorrection: number;
  };
  readonly packets: readonly {
    readonly packetId: string;
    readonly state: "READY_FOR_ADMISSION" | "REQUIRES_CORRECTION";
    readonly issues: readonly FounderEvidenceCapturePreflightIssueCode[];
  }[];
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

export function createAtlasStrategyResearchFounderEvidenceCapturePacket(
  input: AtlasStrategyResearchFounderEvidenceCapturePacket,
): AtlasStrategyResearchFounderEvidenceCapturePacket {
  assertAtlasStrategyResearchFounderEvidenceCapturePacket(input);
  return input;
}

export function createAtlasStrategyResearchFounderEvidenceCaptureProfile(
  input: AtlasStrategyResearchFounderEvidenceCaptureProfile,
): AtlasStrategyResearchFounderEvidenceCaptureProfile {
  assertAtlasStrategyResearchFounderEvidenceCaptureProfile(input);
  return input;
}

export function createAtlasStrategyResearchFounderEvidenceCaptureDraftTemplate(
  input: AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate,
): AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate {
  assertAtlasStrategyResearchFounderEvidenceCaptureDraftTemplate(input);
  return input;
}

export function createAtlasStrategyResearchFounderEvidenceArtifactIntegrityReport(
  input: AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport,
): AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport {
  assertAtlasStrategyResearchFounderEvidenceArtifactIntegrityReport(input);
  return input;
}

export function createAtlasStrategyResearchFounderEvidenceCapturePreflightReport(
  input: AtlasStrategyResearchFounderEvidenceCapturePreflightReport,
): AtlasStrategyResearchFounderEvidenceCapturePreflightReport {
  assertAtlasStrategyResearchFounderEvidenceCapturePreflightReport(input);
  return input;
}

export function createAtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport(
  input: AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport,
): AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport {
  assertAtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport(input);
  return input;
}

export function assertAtlasStrategyResearchFounderEvidenceCaptureProfile(
  input: AtlasStrategyResearchFounderEvidenceCaptureProfile,
): void {
  if (
    input.kind !== "atlas.strategy-research-founder-evidence-capture-profile"
  ) {
    throw new Error("Founder evidence capture profile kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PROFILE_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported founder evidence capture profile version.");
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder evidence capture profiles are restricted to RESEARCH mode.",
    );
  }
  assertIdentifier(input.intake.manifestId, "intake.manifestId");
  assertIdentifier(input.intake.datasetId, "intake.datasetId");
  assertIdentifier(input.intake.datasetVersion, "intake.datasetVersion");
  if (
    input.packet.state !== "COMPLETE_FOR_ADMISSION" ||
    input.packet.provenance !== "MANUAL_CHART_OBSERVATION" ||
    !input.packet.artifactIntegrity.requiredForChartScreenshots ||
    input.packet.artifactIntegrity.algorithm !== "SHA-256" ||
    input.packet.requiredArtifacts.structure !== "15m" ||
    input.packet.requiredArtifacts.executionWhenObserved.length === 0 ||
    input.packet.requiredArtifacts.executionWhenObserved.some(
      (timeframe) => timeframe !== "1m" && timeframe !== "5m",
    ) ||
    !input.packet.pendingReviewRequired
  ) {
    throw new Error(
      "Founder evidence capture profile requirements are invalid.",
    );
  }
  assertOperationalBoundary(input);
}

export function assertAtlasStrategyResearchFounderEvidenceCaptureDraftTemplate(
  input: AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-founder-evidence-capture-draft-template"
  ) {
    throw new Error("Founder capture draft template kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported founder capture draft template version.");
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder capture draft templates are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.intake.manifestId, "intake.manifestId");
  assertIdentifier(input.intake.datasetId, "intake.datasetId");
  assertIdentifier(input.intake.datasetVersion, "intake.datasetVersion");

  if (
    input.targetPacket.kind !==
      "atlas.strategy-research-founder-evidence-capture-packet" ||
    input.targetPacket.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION ||
    input.targetPacket.captureState !== "COMPLETE_FOR_ADMISSION" ||
    input.targetPacket.provenance !== "MANUAL_CHART_OBSERVATION"
  ) {
    throw new Error("Founder capture draft template target packet is invalid.");
  }

  const requiredSectionIds = new Set([
    "IDENTITY_AND_TIMING",
    "CLOSED_BAR_FACTS",
    "CHART_ARTIFACTS",
    "LOCAL_PREFLIGHT",
  ]);
  if (input.sections.length !== requiredSectionIds.size) {
    throw new Error("Founder capture draft template sections are incomplete.");
  }
  for (const section of input.sections) {
    if (
      !requiredSectionIds.delete(section.id) ||
      section.requiredFields.length === 0
    ) {
      throw new Error("Founder capture draft template sections are invalid.");
    }
    for (const field of section.requiredFields) {
      assertIdentifier(field, "sections.requiredFields");
    }
  }
  if (requiredSectionIds.size !== 0) {
    throw new Error("Founder capture draft template sections are incomplete.");
  }

  if (
    input.captureRequirements.structureInterval !== "15m" ||
    input.captureRequirements.executionIntervalsWhenObserved.length === 0 ||
    input.captureRequirements.executionIntervalsWhenObserved.some(
      (timeframe) => timeframe !== "1m" && timeframe !== "5m",
    ) ||
    input.captureRequirements.screenshotDigestAlgorithm !== "SHA-256" ||
    input.captureRequirements.reviewStatusBeforeAdmission !== "PENDING"
  ) {
    throw new Error("Founder capture draft template requirements are invalid.");
  }

  if (
    input.safeguards.templateContainsEvidence ||
    !input.safeguards.preflightRequiredBeforeAssembly ||
    input.safeguards.researchStatus !== "NOT_VALIDATED" ||
    input.safeguards.riskStatus !== "NOT_EVALUATED" ||
    input.safeguards.executionStatus !== "UNAVAILABLE"
  ) {
    throw new Error("Founder capture draft template safeguards are invalid.");
  }
}

export function assertAtlasStrategyResearchFounderEvidenceCapturePacket(
  input: AtlasStrategyResearchFounderEvidenceCapturePacket,
): void {
  if (
    input.kind !== "atlas.strategy-research-founder-evidence-capture-packet"
  ) {
    throw new Error("Founder evidence capture packet kind is invalid.");
  }
  if (
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_LEGACY_CONTRACT_VERSION &&
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported founder evidence capture packet version.");
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder evidence capture packets are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.capturedAt, "capturedAt");
  assertIdentifier(input.intake.manifestId, "intake.manifestId");
  assertIdentifier(input.intake.datasetId, "intake.datasetId");
  assertIdentifier(input.intake.datasetVersion, "intake.datasetVersion");

  if (
    input.capture.state !== "COMPLETE_FOR_ADMISSION" ||
    input.capture.provenance !== "MANUAL_CHART_OBSERVATION"
  ) {
    throw new Error("Founder evidence capture packet state is unsupported.");
  }
  assertUtcTimestamp(input.capture.observedAt, "capture.observedAt");

  assertAtlasStrategyResearchDatasetEntry(input.datasetEntry);
  assertCaptureEntryAlignment(input);
  assertCaptureArtifacts({
    entry: input.datasetEntry,
    requireIntegrity:
      input.schemaVersion ===
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
  });
  assertOperationalBoundary(input);
}

function assertCaptureEntryAlignment(
  input: AtlasStrategyResearchFounderEvidenceCapturePacket,
): void {
  const entry = input.datasetEntry;
  if (
    entry.source !== "FOUNDER_EVIDENCE" ||
    entry.datasetId !== input.intake.datasetId ||
    entry.datasetVersion !== input.intake.datasetVersion
  ) {
    throw new Error(
      "Founder capture packet entry must match its founder intake dataset identity.",
    );
  }
  if (
    entry.recordedAt !== input.capture.observedAt ||
    entry.researchRecord.recordedAt !== input.capture.observedAt ||
    entry.tattooRuleInput.observedAt !== input.capture.observedAt
  ) {
    throw new Error(
      "Founder capture packet must preserve one observed UTC timestamp across its facts.",
    );
  }
  if (Date.parse(input.capturedAt) < Date.parse(input.capture.observedAt)) {
    throw new Error(
      "Founder capture packet cannot be recorded before the observed timestamp.",
    );
  }
  if (entry.researchRecord.review.status !== "PENDING") {
    throw new Error(
      "Founder capture packet cannot contain a completed research review.",
    );
  }
}

function assertCaptureArtifacts(input: {
  readonly entry: AtlasStrategyResearchDatasetEntry;
  readonly requireIntegrity: boolean;
}): void {
  const { entry } = input;
  const artifacts = entry.researchRecord.evidence.artifacts;
  if (artifacts.some((artifact) => artifact.kind === "REPLAY_FIXTURE")) {
    throw new Error("Founder capture packet cannot contain replay fixtures.");
  }

  const hasStructureScreenshot = artifacts.some(
    (artifact) =>
      artifact.kind === "CHART_SCREENSHOT" &&
      artifact.timeframe === "15m" &&
      artifact.capturedAt !== undefined &&
      (!input.requireIntegrity || artifact.integrity?.algorithm === "SHA-256"),
  );
  if (!hasStructureScreenshot) {
    throw new Error(
      input.requireIntegrity
        ? "Founder capture packet requires a timestamped, SHA-256-verified 15m structure screenshot."
        : "Founder capture packet requires a timestamped 15m structure screenshot.",
    );
  }

  if (input.requireIntegrity) {
    const chartArtifactReferences = new Set<string>();
    for (const artifact of artifacts) {
      if (artifact.kind !== "CHART_SCREENSHOT") {
        continue;
      }
      if (artifact.integrity?.algorithm !== "SHA-256") {
        throw new Error(
          "Founder capture packet requires a SHA-256 content digest for every chart screenshot.",
        );
      }
      if (chartArtifactReferences.has(artifact.reference)) {
        throw new Error(
          "Founder capture packet chart screenshot references must be unique.",
        );
      }
      chartArtifactReferences.add(artifact.reference);
    }
  }

  if (entry.tattooRuleInput.confirmation.executionResponse !== "NOT_OBSERVED") {
    const hasExecutionScreenshot = artifacts.some(
      (artifact) =>
        artifact.kind === "CHART_SCREENSHOT" &&
        artifact.timeframe ===
          entry.tattooRuleInput.configuration.executionInterval &&
        artifact.capturedAt !== undefined &&
        (!input.requireIntegrity ||
          artifact.integrity?.algorithm === "SHA-256"),
    );
    if (!hasExecutionScreenshot) {
      throw new Error(
        input.requireIntegrity
          ? "Founder capture packet with an execution response requires a timestamped, SHA-256-verified execution screenshot."
          : "Founder capture packet with an execution response requires a timestamped execution screenshot.",
      );
    }
  }
}

export function assertAtlasStrategyResearchFounderEvidenceArtifactIntegrityReport(
  input: AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport,
): void {
  if (
    input.kind !== "atlas.strategy-research-founder-artifact-integrity-report"
  ) {
    throw new Error("Founder artifact integrity report kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_ARTIFACT_INTEGRITY_REPORT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported founder artifact integrity report version.");
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder artifact integrity reports are restricted to RESEARCH mode.",
    );
  }
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.verifiedAt, "verifiedAt");

  const references = new Set<string>();
  for (const reference of input.inputs.chartArtifactReferences) {
    assertIdentifier(reference, "inputs.chartArtifactReferences");
    if (references.has(reference)) {
      throw new Error(
        "Founder artifact integrity report screenshot references must be unique.",
      );
    }
    references.add(reference);
  }
  if (
    input.inputs.chartArtifactReferences.length === 0 ||
    input.state !== "VERIFIED" ||
    input.integrity.algorithm !== "SHA-256" ||
    !Number.isInteger(input.integrity.verifiedArtifacts) ||
    input.integrity.verifiedArtifacts <= 0 ||
    input.integrity.verifiedArtifacts !==
      input.inputs.chartArtifactReferences.length
  ) {
    throw new Error(
      "Founder artifact integrity report fields are inconsistent.",
    );
  }
  assertOperationalBoundary(input);
}

export function assertAtlasStrategyResearchFounderEvidenceCapturePreflightReport(
  input: AtlasStrategyResearchFounderEvidenceCapturePreflightReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-founder-evidence-capture-preflight-report"
  ) {
    throw new Error("Founder capture preflight report kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported founder capture preflight report version.");
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder capture preflight reports are restricted to RESEARCH mode.",
    );
  }
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.checkedAt, "checkedAt");

  if (
    input.packet.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_LEGACY_CONTRACT_VERSION &&
    input.packet.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    throw new Error("Founder capture preflight packet version is invalid.");
  }
  if (
    !Number.isInteger(input.packet.chartScreenshotCount) ||
    input.packet.chartScreenshotCount <= 0 ||
    !Number.isInteger(input.integrity.verifiedArtifacts) ||
    input.integrity.verifiedArtifacts < 0
  ) {
    throw new Error("Founder capture preflight counts are invalid.");
  }

  const seenIssues = new Set<FounderEvidenceCapturePreflightIssueCode>();
  for (const issue of input.issues) {
    if (
      issue !== "LEGACY_PACKET_VERSION" &&
      issue !== "VERIFICATION_TIME_PREMATURE" &&
      issue !== "SCREENSHOT_BYTES_INVALID" &&
      issue !== "SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED" &&
      issue !== "SCREENSHOT_DIGEST_MISMATCH" &&
      issue !== "ARTIFACT_INTEGRITY_UNVERIFIED"
    ) {
      throw new Error("Founder capture preflight issue code is invalid.");
    }
    if (seenIssues.has(issue)) {
      throw new Error("Founder capture preflight issue codes must be unique.");
    }
    seenIssues.add(issue);
  }

  if (input.state === "READY_FOR_ADMISSION") {
    if (
      input.packet.schemaVersion !==
        ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION ||
      input.integrity.status !== "VERIFIED" ||
      input.integrity.verifiedArtifacts !== input.packet.chartScreenshotCount ||
      input.issues.length !== 0
    ) {
      throw new Error(
        "Ready founder capture preflight reports require verified v2 screenshot integrity.",
      );
    }
  } else if (
    input.state !== "REQUIRES_CORRECTION" ||
    input.integrity.status !== "NOT_VERIFIED" ||
    input.integrity.verifiedArtifacts !== 0 ||
    input.issues.length === 0
  ) {
    throw new Error(
      "Correction-required founder capture preflight reports are inconsistent.",
    );
  }

  assertOperationalBoundary(input);
}

export function assertAtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport(
  input: AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-founder-evidence-capture-batch-preflight-report"
  ) {
    throw new Error("Founder capture batch preflight report kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_BATCH_PREFLIGHT_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported founder capture batch preflight report version.",
    );
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Founder capture batch preflight reports are restricted to RESEARCH mode.",
    );
  }
  assertIdentifier(input.batchId, "batchId");
  assertUtcTimestamp(input.checkedAt, "checkedAt");

  if (
    !Number.isInteger(input.packetCount) ||
    input.packetCount <= 0 ||
    input.packets.length !== input.packetCount ||
    !Number.isInteger(input.integrity.readyPackets) ||
    input.integrity.readyPackets < 0 ||
    !Number.isInteger(input.integrity.packetsRequiringCorrection) ||
    input.integrity.packetsRequiringCorrection < 0 ||
    input.integrity.readyPackets +
      input.integrity.packetsRequiringCorrection !==
      input.packetCount
  ) {
    throw new Error("Founder capture batch preflight counts are invalid.");
  }

  const packetIds = new Set<string>();
  let observedReadyPackets = 0;
  let observedCorrectionPackets = 0;
  for (const packet of input.packets) {
    assertIdentifier(packet.packetId, "packets.packetId");
    if (packetIds.has(packet.packetId)) {
      throw new Error(
        "Founder capture batch preflight packet IDs must be unique.",
      );
    }
    packetIds.add(packet.packetId);
    assertPreflightPacketState(packet);
    if (packet.state === "READY_FOR_ADMISSION") {
      observedReadyPackets += 1;
    } else {
      observedCorrectionPackets += 1;
    }
  }

  if (
    observedReadyPackets !== input.integrity.readyPackets ||
    observedCorrectionPackets !== input.integrity.packetsRequiringCorrection
  ) {
    throw new Error("Founder capture batch preflight counts are inconsistent.");
  }

  const allPacketsReady = observedReadyPackets === input.packetCount;
  if (
    (allPacketsReady &&
      (input.state !== "READY_FOR_ADMISSION" ||
        input.integrity.status !== "VERIFIED")) ||
    (!allPacketsReady &&
      (input.state !== "REQUIRES_CORRECTION" ||
        input.integrity.status !== "NOT_VERIFIED"))
  ) {
    throw new Error(
      "Founder capture batch preflight state must match packet readiness.",
    );
  }

  assertOperationalBoundary(input);
}

type ResearchOnlyCaptureBoundary = {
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

function assertPreflightPacketState(input: {
  readonly state: "READY_FOR_ADMISSION" | "REQUIRES_CORRECTION";
  readonly issues: readonly FounderEvidenceCapturePreflightIssueCode[];
}): void {
  const seenIssues = new Set<FounderEvidenceCapturePreflightIssueCode>();
  for (const issue of input.issues) {
    if (
      issue !== "LEGACY_PACKET_VERSION" &&
      issue !== "VERIFICATION_TIME_PREMATURE" &&
      issue !== "SCREENSHOT_BYTES_INVALID" &&
      issue !== "SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED" &&
      issue !== "SCREENSHOT_DIGEST_MISMATCH" &&
      issue !== "ARTIFACT_INTEGRITY_UNVERIFIED"
    ) {
      throw new Error("Founder capture batch preflight issue code is invalid.");
    }
    if (seenIssues.has(issue)) {
      throw new Error(
        "Founder capture batch preflight issue codes must be unique.",
      );
    }
    seenIssues.add(issue);
  }
  if (
    (input.state === "READY_FOR_ADMISSION" && input.issues.length !== 0) ||
    (input.state === "REQUIRES_CORRECTION" && input.issues.length === 0)
  ) {
    throw new Error(
      "Founder capture batch preflight packet state is inconsistent.",
    );
  }
}

function assertOperationalBoundary(input: ResearchOnlyCaptureBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Founder capture packets cannot validate research, approve risk, or enable execution.",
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

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}
