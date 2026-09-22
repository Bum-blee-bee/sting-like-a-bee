import { createHash } from "node:crypto";

export * from "./source-backed-founder-capture.js";
export * from "./source-backed-multi-provider-intake.js";
export * from "./source-backed-multi-provider-capture.js";

import { evaluateAtlasCoreTattooRule } from "@atlas/atlas-core-strategy";
import {
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_BATCH_PREFLIGHT_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PROFILE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  createAtlasStrategyResearchIntakeAdmission,
  createAtlasStrategyResearchIntakeManifest,
  createAtlasStrategyResearchFounderEvidenceArtifactIntegrityReport,
  createAtlasStrategyResearchFounderEvidenceCaptureDraftTemplate,
  createAtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport,
  createAtlasStrategyResearchFounderEvidenceCapturePreflightReport,
  createAtlasStrategyResearchFounderEvidenceCapturePacket,
  createAtlasStrategyResearchFounderEvidenceCaptureProfile,
  createAtlasStrategyResearchDataset,
  createAtlasStrategyResearchDatasetEntry,
  createAtlasStrategyResearchDatasetQualityReport,
  type AtlasCoreTattooDirection,
  type AtlasCoreTattooDisposition,
  type AtlasCoreTattooRuleInput,
  type AtlasStrategyResearchIntakeAdmission,
  type AtlasStrategyResearchIntakeManifest,
  type AtlasStrategyResearchFounderEvidenceCapturePacket,
  type AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport,
  type AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate,
  type AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport,
  type AtlasStrategyResearchFounderEvidenceCapturePreflightReport,
  type AtlasStrategyResearchFounderEvidenceCaptureProfile,
  type AtlasStrategyResearchDataset,
  type AtlasStrategyResearchDatasetEntry,
  type AtlasStrategyResearchDatasetQualityReport,
  type AtlasStrategyResearchRecord,
  type StrategyResearchDatasetCase,
  type FounderEvidenceCapturePreflightIssueCode,
} from "@atlas/contracts";

export const TECHNICAL_TATTOO_DATASET_ID =
  "atlas-core-tattoo-technical-v0-1" as const;
export const TECHNICAL_TATTOO_DATASET_VERSION = "0.1.0" as const;
export const FOUNDER_TATTOO_INTAKE_MANIFEST_ID =
  "atlas-core-tattoo-founder-intake-v0-1" as const;
export const FOUNDER_TATTOO_DATASET_ID =
  "atlas-core-tattoo-founder-v0-1" as const;
export const FOUNDER_TATTOO_DATASET_VERSION = "0.1.0" as const;

/**
 * Original, in-memory bytes for exactly one locally preserved screenshot.
 * This type deliberately excludes paths, provider data, trade outcomes, and
 * any persistence or upload capability.
 */
export interface FounderEvidenceArtifactContent {
  readonly reference: string;
  readonly content: Uint8Array;
}

/**
 * Locally supplied original bytes for one complete capture packet. The
 * assembler consumes this transient input to verify the packet; it never
 * places the bytes in the dataset or archive payload.
 */
export interface FounderEvidenceCapturePacketArtifactContents {
  readonly packetId: string;
  readonly artifacts: readonly FounderEvidenceArtifactContent[];
}

/**
 * The explicit capture boundary for founder-provided Tattoo evidence. It is
 * deliberately empty: no live chart, trade outcome, or fixture is admitted
 * until a complete source-isolated dataset passes the checks below.
 */
export function createFounderEvidenceIntakeManifest(): AtlasStrategyResearchIntakeManifest {
  return createAtlasStrategyResearchIntakeManifest({
    kind: "atlas.strategy-research-intake-manifest",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION,
    manifestId: FOUNDER_TATTOO_INTAKE_MANIFEST_ID,
    datasetId: FOUNDER_TATTOO_DATASET_ID,
    datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    strategy: { strategyId: "atlas-core", specificationVersion: "0.1" },
    createdAt: "2026-08-12T22:30:00.000Z",
    state: "OPEN_FOR_CAPTURE",
    admissionRequirements: {
      structureTimeframe: "15m",
      allowedExecutionTimeframes: ["1m", "5m"],
      requireChartArtifactForStructure: true,
      requireExecutionArtifactWhenExecutionResponseExists: true,
      requireObservedTimestamp: true,
      forbidTechnicalFixtures: true,
    },
  });
}

/**
 * Publishes the immutable, requirements-only profile used to prepare one
 * founder capture packet. It is safe to expose read-only because it contains
 * no market example, classification, outcome, or execution information.
 */
export function createFounderEvidenceCaptureProfile(): AtlasStrategyResearchFounderEvidenceCaptureProfile {
  const manifest = createFounderEvidenceIntakeManifest();
  return createAtlasStrategyResearchFounderEvidenceCaptureProfile({
    kind: "atlas.strategy-research-founder-evidence-capture-profile",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PROFILE_CONTRACT_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    intake: {
      manifestId: manifest.manifestId,
      datasetId: manifest.datasetId,
      datasetVersion: manifest.datasetVersion,
    },
    packet: {
      state: "COMPLETE_FOR_ADMISSION",
      provenance: "MANUAL_CHART_OBSERVATION",
      artifactIntegrity: {
        requiredForChartScreenshots: true,
        algorithm: "SHA-256",
      },
      requiredArtifacts: {
        structure: "15m",
        executionWhenObserved: ["1m", "5m"],
      },
      pendingReviewRequired: true,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Capture completeness does not validate the Tattoo research hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Capture completeness cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Capture completeness cannot create execution authority.",
    },
  });
}

/**
 * Supplies a requirements-only blueprint for a future local capture form.
 * It intentionally contains no market observation, founder evidence, image
 * bytes, digest values, or packet instance. A completed packet still has to
 * pass the existing local preflight before it can enter assembly.
 */
export function createFounderEvidenceCaptureDraftTemplate(): AtlasStrategyResearchFounderEvidenceCaptureDraftTemplate {
  const profile = createFounderEvidenceCaptureProfile();

  return createAtlasStrategyResearchFounderEvidenceCaptureDraftTemplate({
    kind: "atlas.strategy-research-founder-evidence-capture-draft-template",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    intake: profile.intake,
    targetPacket: {
      kind: "atlas.strategy-research-founder-evidence-capture-packet",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
      captureState: "COMPLETE_FOR_ADMISSION",
      provenance: "MANUAL_CHART_OBSERVATION",
    },
    sections: [
      {
        id: "IDENTITY_AND_TIMING",
        requiredFields: [
          "packetId",
          "capturedAt",
          "capture.observedAt",
          "instrument",
        ],
      },
      {
        id: "CLOSED_BAR_FACTS",
        requiredFields: [
          "datasetEntry",
          "tattooRuleInput",
          "researchRecord.review=PENDING",
        ],
      },
      {
        id: "CHART_ARTIFACTS",
        requiredFields: [
          "timestamped 15m structure screenshot",
          "SHA-256 digest for every chart screenshot",
          "timestamped 1m or 5m screenshot when an execution response is observed",
        ],
      },
      {
        id: "LOCAL_PREFLIGHT",
        requiredFields: [
          "original screenshot bytes",
          "checkedAt no earlier than capturedAt",
          "READY_FOR_ADMISSION",
        ],
      },
    ],
    captureRequirements: {
      structureInterval: profile.packet.requiredArtifacts.structure,
      executionIntervalsWhenObserved:
        profile.packet.requiredArtifacts.executionWhenObserved,
      screenshotDigestAlgorithm: profile.packet.artifactIntegrity.algorithm,
      reviewStatusBeforeAdmission: "PENDING",
    },
    safeguards: {
      templateContainsEvidence: false,
      preflightRequiredBeforeAssembly: true,
      researchStatus: "NOT_VALIDATED",
      riskStatus: "NOT_EVALUATED",
      executionStatus: "UNAVAILABLE",
    },
  });
}

/**
 * Validates the bridge between the founder capture manifest and a proposed
 * evidence dataset. Admission is data-quality only: it neither approves risk
 * nor evaluates performance nor unlocks execution.
 */
export function admitFounderEvidenceDataset(input: {
  readonly manifest: AtlasStrategyResearchIntakeManifest;
  readonly dataset: AtlasStrategyResearchDataset;
  readonly admissionId: string;
  readonly admittedAt: string;
}): AtlasStrategyResearchIntakeAdmission {
  const manifest = createAtlasStrategyResearchIntakeManifest(input.manifest);
  const dataset = createAtlasStrategyResearchDataset(input.dataset);

  if (manifest.state !== "OPEN_FOR_CAPTURE") {
    throw new Error(
      "Only an open founder evidence intake may admit a dataset.",
    );
  }

  if (
    dataset.source !== "FOUNDER_EVIDENCE" ||
    dataset.datasetId !== manifest.datasetId ||
    dataset.datasetVersion !== manifest.datasetVersion
  ) {
    throw new Error(
      "Founder evidence must match the intake dataset identity, version, and source.",
    );
  }

  for (const entry of dataset.entries) {
    assertFounderEvidenceEntry(entry);
  }

  return createAtlasStrategyResearchIntakeAdmission({
    kind: "atlas.strategy-research-intake-admission",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION,
    admissionId: input.admissionId,
    manifestId: manifest.manifestId,
    dataset,
    admittedAt: input.admittedAt,
    integrity: { status: "VERIFIED", admittedEntries: dataset.entries.length },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Evidence admission verifies completeness, not risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Evidence admission cannot create execution authority.",
    },
  });
}

/**
 * Converts complete, source-isolated founder capture packets into the exact
 * dataset accepted by the existing admission boundary. This is intentionally
 * a pure, in-memory conversion: persistence remains the responsibility of
 * the archive after admission, and no packet is read from a chart provider.
 */
export function createFounderEvidenceDatasetFromCapturePackets(input: {
  readonly manifest: AtlasStrategyResearchIntakeManifest;
  readonly createdAt: string;
  readonly packets: readonly AtlasStrategyResearchFounderEvidenceCapturePacket[];
  readonly verifiedAt: string;
  readonly artifactContents: readonly FounderEvidenceCapturePacketArtifactContents[];
}): AtlasStrategyResearchDataset {
  const manifest = createAtlasStrategyResearchIntakeManifest(input.manifest);
  if (manifest.state !== "OPEN_FOR_CAPTURE") {
    throw new Error(
      "Only an open founder evidence intake may assemble capture packets.",
    );
  }
  if (input.packets.length === 0) {
    throw new Error(
      "Founder evidence dataset assembly requires at least one capture packet.",
    );
  }

  const packetIds = new Set<string>();
  const packets: AtlasStrategyResearchFounderEvidenceCapturePacket[] = [];
  for (const packetInput of input.packets) {
    const packet =
      createAtlasStrategyResearchFounderEvidenceCapturePacket(packetInput);
    if (
      packet.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
    ) {
      throw new Error(
        "Founder evidence dataset assembly requires a v2 capture packet with verified screenshot content.",
      );
    }
    if (
      packet.intake.manifestId !== manifest.manifestId ||
      packet.intake.datasetId !== manifest.datasetId ||
      packet.intake.datasetVersion !== manifest.datasetVersion
    ) {
      throw new Error(
        "Founder capture packet must match the active intake manifest identity.",
      );
    }
    if (packetIds.has(packet.packetId)) {
      throw new Error(
        "Founder capture packet IDs must not contain duplicates.",
      );
    }
    packetIds.add(packet.packetId);
    packets.push(packet);
  }
  assertCaptureArtifactContents({
    packets,
    verifiedAt: input.verifiedAt,
    contents: input.artifactContents,
  });

  return createAtlasStrategyResearchDataset({
    kind: "atlas.strategy-research-dataset",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
    datasetId: manifest.datasetId,
    datasetVersion: manifest.datasetVersion,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    createdAt: input.createdAt,
    entries: packets.map((packet) => packet.datasetEntry),
  });
}

function assertCaptureArtifactContents(input: {
  readonly packets: readonly AtlasStrategyResearchFounderEvidenceCapturePacket[];
  readonly verifiedAt: string;
  readonly contents: readonly FounderEvidenceCapturePacketArtifactContents[];
}): void {
  if (input.contents.length !== input.packets.length) {
    throw new Error(
      "Founder evidence dataset assembly requires exactly one local screenshot-byte collection for each capture packet.",
    );
  }

  const contentsByPacketId = new Map<
    string,
    readonly FounderEvidenceArtifactContent[]
  >();
  for (const contentInput of input.contents) {
    if (contentsByPacketId.has(contentInput.packetId)) {
      throw new Error(
        "Founder artifact byte collections must not contain duplicate packet IDs.",
      );
    }
    contentsByPacketId.set(contentInput.packetId, contentInput.artifacts);
  }

  for (const packet of input.packets) {
    const artifacts = contentsByPacketId.get(packet.packetId);
    if (artifacts === undefined) {
      throw new Error(
        "Founder evidence dataset assembly requires local screenshot bytes for each capture packet.",
      );
    }
    if (Date.parse(input.verifiedAt) < Date.parse(packet.capturedAt)) {
      throw new Error(
        "Founder artifact integrity verification cannot precede packet capture.",
      );
    }
    verifyFounderEvidenceCapturePacketArtifactIntegrity({
      packet,
      verifiedAt: input.verifiedAt,
      artifacts,
    });
  }
}

/**
 * Verifies a v2 founder packet's declared screenshot SHA-256 values against
 * exact bytes supplied by the caller. It is a pure, local operation: callers
 * retain custody of files and the result contains references and counts only.
 */
export function verifyFounderEvidenceCapturePacketArtifactIntegrity(input: {
  readonly packet: AtlasStrategyResearchFounderEvidenceCapturePacket;
  readonly verifiedAt: string;
  readonly artifacts: readonly FounderEvidenceArtifactContent[];
}): AtlasStrategyResearchFounderEvidenceArtifactIntegrityReport {
  const packet = createAtlasStrategyResearchFounderEvidenceCapturePacket(
    input.packet,
  );
  assertUtcTimestamp(input.verifiedAt, "verifiedAt");
  if (
    packet.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    throw new Error(
      "Founder artifact verification requires a v2 capture packet with verified screenshot content.",
    );
  }
  if (Date.parse(input.verifiedAt) < Date.parse(packet.capturedAt)) {
    throw new Error(
      "Founder artifact integrity verification cannot precede packet capture.",
    );
  }

  const chartArtifacts =
    packet.datasetEntry.researchRecord.evidence.artifacts.filter(
      (artifact) => artifact.kind === "CHART_SCREENSHOT",
    );
  const contentsByReference = new Map<string, Uint8Array>();
  for (const artifact of input.artifacts) {
    if (
      artifact.reference.trim().length === 0 ||
      artifact.content.byteLength === 0
    ) {
      throw new Error(
        "Founder artifact verification requires non-empty screenshot references and bytes.",
      );
    }
    if (contentsByReference.has(artifact.reference)) {
      throw new Error(
        "Founder artifact verification screenshot references must be unique.",
      );
    }
    contentsByReference.set(artifact.reference, artifact.content);
  }

  const chartReferences = new Set(
    chartArtifacts.map((artifact) => artifact.reference),
  );
  if (
    contentsByReference.size !== chartReferences.size ||
    [...contentsByReference.keys()].some(
      (reference) => !chartReferences.has(reference),
    )
  ) {
    throw new Error(
      "Founder artifact verification must receive bytes for exactly the packet chart screenshots.",
    );
  }

  for (const artifact of chartArtifacts) {
    const content = contentsByReference.get(artifact.reference);
    if (content === undefined || artifact.integrity?.algorithm !== "SHA-256") {
      throw new Error(
        "Founder artifact verification requires SHA-256 metadata for every chart screenshot.",
      );
    }
    const contentDigest = createHash("sha256").update(content).digest("hex");
    if (contentDigest !== artifact.integrity.contentDigest) {
      throw new Error(
        `Founder artifact content does not match its declared SHA-256 digest: ${artifact.reference}.`,
      );
    }
  }

  return createAtlasStrategyResearchFounderEvidenceArtifactIntegrityReport({
    kind: "atlas.strategy-research-founder-artifact-integrity-report",
    schemaVersion: "v1",
    packetId: packet.packetId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    verifiedAt: input.verifiedAt,
    inputs: {
      chartArtifactReferences: chartArtifacts.map(
        (artifact) => artifact.reference,
      ),
    },
    state: "VERIFIED",
    integrity: {
      algorithm: "SHA-256",
      verifiedArtifacts: chartArtifacts.length,
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Artifact integrity confirms bytes, not a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Artifact integrity cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Artifact integrity cannot create execution authority.",
    },
  });
}

/**
 * Performs a local, non-persistent readiness check before a v2 founder
 * packet reaches dataset assembly. Structurally invalid packets still fail
 * closed at contract validation; a valid packet with legacy or unverifiable
 * screenshot content returns a correction-required report instead.
 */
export function preflightFounderEvidenceCapturePacket(input: {
  readonly packet: AtlasStrategyResearchFounderEvidenceCapturePacket;
  readonly checkedAt: string;
  readonly artifacts: readonly FounderEvidenceArtifactContent[];
}): AtlasStrategyResearchFounderEvidenceCapturePreflightReport {
  const packet = createAtlasStrategyResearchFounderEvidenceCapturePacket(
    input.packet,
  );
  assertUtcTimestamp(input.checkedAt, "checkedAt");
  const chartScreenshotCount =
    packet.datasetEntry.researchRecord.evidence.artifacts.filter(
      (artifact) => artifact.kind === "CHART_SCREENSHOT",
    ).length;

  if (
    packet.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    return createAtlasStrategyResearchFounderEvidenceCapturePreflightReport({
      kind: "atlas.strategy-research-founder-evidence-capture-preflight-report",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
      packetId: packet.packetId,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      checkedAt: input.checkedAt,
      packet: {
        schemaVersion: packet.schemaVersion,
        chartScreenshotCount,
      },
      state: "REQUIRES_CORRECTION",
      integrity: { status: "NOT_VERIFIED", verifiedArtifacts: 0 },
      issues: ["LEGACY_PACKET_VERSION"],
      research: {
        status: "NOT_VALIDATED",
        reason: "Capture preflight does not validate a strategy hypothesis.",
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Capture preflight cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason: "Capture preflight cannot create execution authority.",
      },
    });
  }

  try {
    const verification = verifyFounderEvidenceCapturePacketArtifactIntegrity({
      packet,
      verifiedAt: input.checkedAt,
      artifacts: input.artifacts,
    });

    return createAtlasStrategyResearchFounderEvidenceCapturePreflightReport({
      kind: "atlas.strategy-research-founder-evidence-capture-preflight-report",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
      packetId: packet.packetId,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      checkedAt: input.checkedAt,
      packet: {
        schemaVersion: packet.schemaVersion,
        chartScreenshotCount,
      },
      state: "READY_FOR_ADMISSION",
      integrity: {
        status: "VERIFIED",
        verifiedArtifacts: verification.integrity.verifiedArtifacts,
      },
      issues: [],
      research: {
        status: "NOT_VALIDATED",
        reason: "Capture preflight does not validate a strategy hypothesis.",
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Capture preflight cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason: "Capture preflight cannot create execution authority.",
      },
    });
  } catch (error) {
    return createAtlasStrategyResearchFounderEvidenceCapturePreflightReport({
      kind: "atlas.strategy-research-founder-evidence-capture-preflight-report",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
      packetId: packet.packetId,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      checkedAt: input.checkedAt,
      packet: {
        schemaVersion: packet.schemaVersion,
        chartScreenshotCount,
      },
      state: "REQUIRES_CORRECTION",
      integrity: { status: "NOT_VERIFIED", verifiedArtifacts: 0 },
      issues: [toPreflightIssueCode(error)],
      research: {
        status: "NOT_VALIDATED",
        reason: "Capture preflight does not validate a strategy hypothesis.",
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Capture preflight cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason: "Capture preflight cannot create execution authority.",
      },
    });
  }
}

/**
 * Performs local, packet-by-packet preflight for one prospective capture
 * batch. The resulting report is a correction queue only: it neither stores
 * screenshot bytes nor assembles, admits, archives, reviews, or evaluates
 * any founder evidence.
 */
export function preflightFounderEvidenceCapturePacketBatch(input: {
  readonly batchId: string;
  readonly checkedAt: string;
  readonly packets: readonly AtlasStrategyResearchFounderEvidenceCapturePacket[];
  readonly artifactContents: readonly FounderEvidenceCapturePacketArtifactContents[];
}): AtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport {
  assertIdentifier(input.batchId, "batchId");
  assertUtcTimestamp(input.checkedAt, "checkedAt");
  if (input.packets.length === 0) {
    throw new Error(
      "Founder capture batch preflight requires at least one capture packet.",
    );
  }
  if (input.artifactContents.length !== input.packets.length) {
    throw new Error(
      "Founder capture batch preflight requires exactly one local screenshot-byte collection for each capture packet.",
    );
  }

  const packets: AtlasStrategyResearchFounderEvidenceCapturePacket[] = [];
  const packetIds = new Set<string>();
  for (const packetInput of input.packets) {
    const packet =
      createAtlasStrategyResearchFounderEvidenceCapturePacket(packetInput);
    if (packetIds.has(packet.packetId)) {
      throw new Error(
        "Founder capture batch preflight packet IDs must not contain duplicates.",
      );
    }
    packetIds.add(packet.packetId);
    packets.push(packet);
  }

  const artifactsByPacketId = new Map<
    string,
    readonly FounderEvidenceArtifactContent[]
  >();
  for (const contentInput of input.artifactContents) {
    if (
      !packetIds.has(contentInput.packetId) ||
      artifactsByPacketId.has(contentInput.packetId)
    ) {
      throw new Error(
        "Founder capture batch preflight artifact contents must match each packet exactly once.",
      );
    }
    artifactsByPacketId.set(contentInput.packetId, contentInput.artifacts);
  }

  const preflights = packets.map((packet) => {
    const artifacts = artifactsByPacketId.get(packet.packetId);
    if (artifacts === undefined) {
      throw new Error(
        "Founder capture batch preflight requires local screenshot bytes for each capture packet.",
      );
    }
    return preflightFounderEvidenceCapturePacket({
      packet,
      checkedAt: input.checkedAt,
      artifacts,
    });
  });
  const readyPackets = preflights.filter(
    (preflight) => preflight.state === "READY_FOR_ADMISSION",
  ).length;
  const packetsRequiringCorrection = preflights.length - readyPackets;
  const allPacketsReady = packetsRequiringCorrection === 0;

  return createAtlasStrategyResearchFounderEvidenceCaptureBatchPreflightReport({
    kind: "atlas.strategy-research-founder-evidence-capture-batch-preflight-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_FOUNDER_CAPTURE_BATCH_PREFLIGHT_REPORT_CONTRACT_VERSION,
    batchId: input.batchId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    checkedAt: input.checkedAt,
    packetCount: preflights.length,
    state: allPacketsReady ? "READY_FOR_ADMISSION" : "REQUIRES_CORRECTION",
    integrity: {
      status: allPacketsReady ? "VERIFIED" : "NOT_VERIFIED",
      readyPackets,
      packetsRequiringCorrection,
    },
    packets: preflights.map((preflight) => ({
      packetId: preflight.packetId,
      state: preflight.state,
      issues: preflight.issues,
    })),
    research: {
      status: "NOT_VALIDATED",
      reason: "Batch preflight does not validate a strategy hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Batch preflight cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Batch preflight cannot create execution authority.",
    },
  });
}

function toPreflightIssueCode(
  error: unknown,
): FounderEvidenceCapturePreflightIssueCode {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("cannot precede packet capture")) {
    return "VERIFICATION_TIME_PREMATURE";
  }
  if (message.includes("non-empty screenshot references and bytes")) {
    return "SCREENSHOT_BYTES_INVALID";
  }
  if (message.includes("exactly the packet chart screenshots")) {
    return "SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED";
  }
  if (message.includes("does not match its declared SHA-256 digest")) {
    return "SCREENSHOT_DIGEST_MISMATCH";
  }
  return "ARTIFACT_INTEGRITY_UNVERIFIED";
}

/**
 * Validates every immutable entry, applies the deterministic research rule,
 * checks technical-fixture expectations, then reports dataset coverage. It
 * never calculates market performance, risk, or execution.
 */
export function assessStrategyResearchDataset(input: {
  readonly dataset: AtlasStrategyResearchDataset;
  readonly generatedAt: string;
}): AtlasStrategyResearchDatasetQualityReport {
  const dataset = createAtlasStrategyResearchDataset(input.dataset);
  const dispositions = dataset.entries.map((entry) => ({
    entry,
    disposition: evaluateAtlasCoreTattooRule({
      ruleInput: entry.tattooRuleInput,
      producedAt: input.generatedAt,
    }).disposition,
  }));

  const verifiedTechnicalExpectations = dispositions.filter(
    ({ entry, disposition }) => {
      if (entry.source !== "TECHNICAL_FIXTURE") {
        return false;
      }

      if (entry.expectedDisposition !== disposition) {
        throw new Error(
          `Technical dataset expectation failed for ${entry.entryId}: expected ${entry.expectedDisposition}, received ${disposition}.`,
        );
      }

      return true;
    },
  ).length;

  const coverage = {
    totalEntries: dataset.entries.length,
    longDirections: countByDirection(dataset.entries, "LONG"),
    shortDirections: countByDirection(dataset.entries, "SHORT"),
    firstEntryCandidates: countByCase(dataset.entries, "FIRST_ENTRY_CANDIDATE"),
    confirmedCandidates: countByCase(dataset.entries, "CONFIRMED_CANDIDATE"),
    noTrade: countByCase(dataset.entries, "NO_TRADE"),
    invalidated: countByCase(dataset.entries, "SETUP_INVALIDATED"),
    awaitingConfirmation: countByCase(dataset.entries, "AWAITING_CONFIRMATION"),
    awaitingData: countByCase(dataset.entries, "AWAITING_DATA"),
  };

  return createAtlasStrategyResearchDatasetQualityReport({
    kind: "atlas.strategy-research-dataset-quality-report",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_REPORT_CONTRACT_VERSION,
    reportId: `dataset-quality-${dataset.datasetId}-${dataset.datasetVersion}`,
    datasetId: dataset.datasetId,
    datasetVersion: dataset.datasetVersion,
    source: dataset.source,
    mode: "RESEARCH",
    generatedAt: input.generatedAt,
    inputs: { entryIds: dataset.entries.map((entry) => entry.entryId) },
    coverage,
    integrity: {
      status: "VERIFIED",
      validatedEntries: dataset.entries.length,
      verifiedTechnicalExpectations,
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Dataset quality coverage cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Dataset quality coverage cannot create execution instructions.",
    },
  });
}

/**
 * Seven artificial, deliberately non-market technical fixtures. They exercise
 * every v0.1 rule outcome and must never be presented as founder evidence,
 * historical market data, or performance results.
 */
export function createTechnicalTattooResearchDataset(): AtlasStrategyResearchDataset {
  const datasetId = TECHNICAL_TATTOO_DATASET_ID;
  const datasetVersion = TECHNICAL_TATTOO_DATASET_VERSION;

  return createAtlasStrategyResearchDataset({
    kind: "atlas.strategy-research-dataset",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
    datasetId,
    datasetVersion,
    source: "TECHNICAL_FIXTURE",
    mode: "RESEARCH",
    createdAt: "2026-08-12T22:00:00.000Z",
    entries: [
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "long-first-entry",
        direction: "LONG",
        case: "FIRST_ENTRY_CANDIDATE",
        expectedDisposition: "FIRST_ENTRY_CANDIDATE",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "long-confirmed",
        direction: "LONG",
        case: "CONFIRMED_CANDIDATE",
        expectedDisposition: "CONFIRMED_ADD_CANDIDATE",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "short-confirmed",
        direction: "SHORT",
        case: "CONFIRMED_CANDIDATE",
        expectedDisposition: "CONFIRMED_ADD_CANDIDATE",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "long-no-trade",
        direction: "LONG",
        case: "NO_TRADE",
        expectedDisposition: "NO_TRADE",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "short-invalidated",
        direction: "SHORT",
        case: "SETUP_INVALIDATED",
        expectedDisposition: "SETUP_INVALIDATED",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "long-awaiting-confirmation",
        direction: "LONG",
        case: "AWAITING_CONFIRMATION",
        expectedDisposition: "AWAITING_CONFIRMATION",
      }),
      createFixture({
        datasetId,
        datasetVersion,
        suffix: "short-awaiting-data",
        direction: "SHORT",
        case: "AWAITING_DATA",
        expectedDisposition: "AWAITING_DATA",
      }),
    ],
  });
}

function assertFounderEvidenceEntry(
  entry: AtlasStrategyResearchDatasetEntry,
): void {
  if (entry.source !== "FOUNDER_EVIDENCE") {
    throw new Error("Founder intake cannot admit a technical fixture entry.");
  }

  if (
    entry.recordedAt !== entry.researchRecord.recordedAt ||
    entry.recordedAt !== entry.tattooRuleInput.observedAt
  ) {
    throw new Error(
      "Founder evidence must preserve one consistent observed UTC timestamp.",
    );
  }

  const artifacts = entry.researchRecord.evidence.artifacts;
  if (artifacts.some((artifact) => artifact.kind === "REPLAY_FIXTURE")) {
    throw new Error("Founder evidence cannot contain replay fixtures.");
  }
  const chartArtifactReferences = new Set<string>();
  for (const artifact of artifacts) {
    if (artifact.kind !== "CHART_SCREENSHOT") {
      continue;
    }
    if (artifact.integrity?.algorithm !== "SHA-256") {
      throw new Error(
        "Founder evidence requires a SHA-256 content digest for every chart screenshot.",
      );
    }
    if (chartArtifactReferences.has(artifact.reference)) {
      throw new Error(
        "Founder evidence chart screenshot references must be unique.",
      );
    }
    chartArtifactReferences.add(artifact.reference);
  }

  const hasStructureScreenshot = artifacts.some(
    (artifact) =>
      artifact.kind === "CHART_SCREENSHOT" &&
      artifact.timeframe === "15m" &&
      artifact.capturedAt !== undefined &&
      artifact.integrity?.algorithm === "SHA-256",
  );
  if (!hasStructureScreenshot) {
    throw new Error(
      "Founder evidence requires a timestamped, SHA-256-verified 15m structure chart screenshot.",
    );
  }

  if (entry.tattooRuleInput.confirmation.executionResponse !== "NOT_OBSERVED") {
    const hasExecutionScreenshot = artifacts.some(
      (artifact) =>
        artifact.kind === "CHART_SCREENSHOT" &&
        artifact.timeframe ===
          entry.tattooRuleInput.configuration.executionInterval &&
        artifact.capturedAt !== undefined &&
        artifact.integrity?.algorithm === "SHA-256",
    );

    if (!hasExecutionScreenshot) {
      throw new Error(
        "Founder evidence with an execution response requires a timestamped, SHA-256-verified execution chart screenshot.",
      );
    }
  }
}

function createFixture(input: {
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly suffix: string;
  readonly direction: AtlasCoreTattooDirection;
  readonly case: StrategyResearchDatasetCase;
  readonly expectedDisposition: AtlasCoreTattooDisposition;
}): AtlasStrategyResearchDatasetEntry {
  const correlationId = `technical-tattoo-${input.suffix}-0001`;
  const contextSnapshotId = `technical-context-${input.suffix}-0001`;
  const entryId = `technical-dataset-${input.suffix}-0001`;
  const recordId = `technical-record-${input.suffix}-0001`;
  const evaluationId = `technical-evaluation-${input.suffix}-0001`;
  const researchRecord = createResearchRecord({
    recordId,
    correlationId,
    contextSnapshotId,
    direction: input.direction,
    case: input.case,
  });

  return createAtlasStrategyResearchDatasetEntry({
    kind: "atlas.strategy-research-dataset-entry",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION,
    entryId,
    datasetId: input.datasetId,
    datasetVersion: input.datasetVersion,
    source: "TECHNICAL_FIXTURE",
    case: input.case,
    recordedAt: "2026-08-12T22:00:00.000Z",
    researchRecord,
    tattooRuleInput: createRuleInput({
      evaluationId,
      correlationId,
      contextSnapshotId,
      direction: input.direction,
      case: input.case,
    }),
    expectedDisposition: input.expectedDisposition,
  });
}

function createResearchRecord(input: {
  readonly recordId: string;
  readonly correlationId: string;
  readonly contextSnapshotId: string;
  readonly direction: AtlasCoreTattooDirection;
  readonly case: StrategyResearchDatasetCase;
}): AtlasStrategyResearchRecord {
  const setup =
    input.case === "NO_TRADE"
      ? "NO_TRADE"
      : input.direction === "LONG"
        ? "TATTOO_LONG"
        : "TATTOO_SHORT";
  const review =
    input.case === "NO_TRADE"
      ? { status: "NO_TRADE" as const, reviewedAt: "2026-08-12T22:01:00.000Z" }
      : input.case === "SETUP_INVALIDATED"
        ? {
            status: "INVALIDATED" as const,
            reviewedAt: "2026-08-12T22:01:00.000Z",
          }
        : { status: "PENDING" as const };

  return {
    kind: "atlas.strategy-research-record",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
    recordId: input.recordId,
    correlationId: input.correlationId,
    causationEventId: input.contextSnapshotId,
    source: "atlas-research",
    mode: "RESEARCH",
    recordedAt: "2026-08-12T22:00:00.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "SIMULATOR",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    strategy: {
      strategyId: "atlas-core",
      setup,
      specificationVersion: "0.1",
    },
    timeframes: { structure: "15m", execution: "1m" },
    observations: {
      stages:
        input.case === "NO_TRADE" || input.case === "SETUP_INVALIDATED"
          ? ["STRUCTURE_OBSERVED"]
          : input.case === "FIRST_ENTRY_CANDIDATE"
            ? ["STRUCTURE_OBSERVED", "FIRST_ENTRY_CANDIDATE"]
            : [
                "STRUCTURE_OBSERVED",
                "FIRST_ENTRY_CANDIDATE",
                "NECKLINE_CONFIRMED",
                "RETEST_HELD",
                "CONFIRMED_ADD_CANDIDATE",
              ],
      stochRsiTiming: "NOT_EVALUATED",
    },
    evidence: {
      contextSnapshotIds: [input.contextSnapshotId],
      artifacts: [
        {
          kind: "REPLAY_FIXTURE",
          reference: `technical-dataset/${input.recordId}.json`,
        },
      ],
    },
    review,
  };
}

function createRuleInput(input: {
  readonly evaluationId: string;
  readonly correlationId: string;
  readonly contextSnapshotId: string;
  readonly direction: AtlasCoreTattooDirection;
  readonly case: StrategyResearchDatasetCase;
}): AtlasCoreTattooRuleInput {
  const isLong = input.direction === "LONG";
  const incompletePivots = input.case === "AWAITING_CONFIRMATION";
  const invalidated = input.case === "SETUP_INVALIDATED";
  const noTrade = input.case === "NO_TRADE";
  const missing = input.case === "AWAITING_DATA";

  return {
    kind: "atlas-core.tattoo-rule-input",
    schemaVersion: ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
    evaluationId: input.evaluationId,
    correlationId: input.correlationId,
    causationContextSnapshotId: input.contextSnapshotId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    observedAt: "2026-08-12T22:00:00.000Z",
    direction: input.direction,
    configuration: {
      ruleVersion: "0.1",
      structureInterval: "15m",
      executionInterval: "1m",
      pivotConfirmationBars: 2,
      minimumTargetReferenceCount: 2,
      minimumRMultiple: "1.5",
    },
    dataQuality: missing
      ? {
          status: "MISSING",
          ageSeconds: 0,
          maximumAgeSeconds: 60,
          missingInputs: ["RETEST"],
        }
      : {
          status: "COMPLETE",
          ageSeconds: 5,
          maximumAgeSeconds: 60,
          missingInputs: [],
        },
    structure: {
      priorMove: isLong ? "DECLINE" : "RISE",
      firstPivot: {
        price: isLong ? "74.00" : "76.00",
        confirmedOnClosedBar: true,
        barsConfirmedAfterPivot: 2,
      },
      neckline: {
        price: "75.00",
        confirmedOnClosedBar: true,
        barsConfirmedAfterPivot: 2,
      },
      secondPivot: {
        price: isLong ? (noTrade ? "73.90" : "74.30") : "75.70",
        confirmedOnClosedBar: !incompletePivots,
        barsConfirmedAfterPivot: incompletePivots ? 0 : 2,
      },
      candleConfirmation: "CONFIRMED",
    },
    confirmation: invalidated
      ? {
          neckline: "CLOSED_AGAINST_DIRECTION",
          retest: "NOT_OBSERVED",
          executionResponse: "NOT_OBSERVED",
        }
      : incompletePivots || missing || input.case === "FIRST_ENTRY_CANDIDATE"
        ? {
            neckline: "NOT_CLOSED",
            retest: "NOT_OBSERVED",
            executionResponse: "NOT_OBSERVED",
          }
        : {
            neckline: "CLOSED_IN_DIRECTION",
            retest: "HELD",
            executionResponse: "CLOSED_IN_DIRECTION",
          },
    target: {
      identifiedBeforeEntry: true,
      independentReferenceCount: 2,
      minimumRMultiple: "1.5",
    },
  };
}

function countByDirection(
  entries: readonly AtlasStrategyResearchDatasetEntry[],
  direction: AtlasCoreTattooDirection,
): number {
  return entries.filter(
    (entry) => entry.tattooRuleInput.direction === direction,
  ).length;
}

function countByCase(
  entries: readonly AtlasStrategyResearchDatasetEntry[],
  caseValue: StrategyResearchDatasetCase,
): number {
  return entries.filter((entry) => entry.case === caseValue).length;
}

function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  const utcTimestampPattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}
