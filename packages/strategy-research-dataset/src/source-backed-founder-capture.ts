import { createHash } from "node:crypto";

import {
  ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_INTEGRITY_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PROFILE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_ADMISSION_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_MANIFEST_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  createAtlasResearchSourceBackedReviewPacket,
  createAtlasStrategyResearchDatasetEntry,
  createAtlasStrategyResearchDataset,
  createAtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate,
  createAtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport,
  createAtlasStrategyResearchSourceBackedFounderCapturePacket,
  createAtlasStrategyResearchSourceBackedFounderCapturePreflightReport,
  createAtlasStrategyResearchSourceBackedFounderCaptureProfile,
  createAtlasStrategyResearchSourceBackedIntakeAdmission,
  createAtlasStrategyResearchSourceBackedIntakeManifest,
  type AtlasStrategyResearchDataset,
  type AtlasCoreResearchStage,
  type AtlasCoreTattooDirection,
  type AtlasCoreTattooRuleInput,
  type AtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchSourceBackedReviewPacket,
  type SourceBackedFounderCaptureCorrection,
  type AtlasStrategyResearchSourceBackedFounderCapturePacket,
  type AtlasStrategyResearchSourceBackedIntakeAdmission,
  type AtlasStrategyResearchSourceBackedIntakeManifest,
  type StrategyResearchDatasetCase,
  type SourceBackedFounderCapturePreflightIssueCode,
  type SourceBackedFounderCaptureRetentionReference,
} from "@atlas/contracts";
import { assertSourceBackedReviewPacketIntegrity } from "@atlas/research-source-backed-review";

export const SOURCE_BACKED_FOUNDER_TATTOO_INTAKE_MANIFEST_ID =
  "atlas-core-tattoo-founder-source-backed-pilot-v0-3" as const;
export const SOURCE_BACKED_FOUNDER_TATTOO_DATASET_ID =
  "atlas-core-tattoo-founder-source-backed-pilot-v0-3" as const;
export const SOURCE_BACKED_FOUNDER_TATTOO_DATASET_VERSION = "0.3.0" as const;

type UnsealedSourceBackedFounderCapturePacket = Omit<
  AtlasStrategyResearchSourceBackedFounderCapturePacket,
  "integrity"
>;

/**
 * The human-supplied, fact-only portion of a v0.3 capture. Source identity,
 * observed time, intake identity, artifacts, correlation, and all digests are
 * intentionally absent: they are derived from the sealed review packet.
 */
export interface SourceBackedFounderCaptureAuthoringInput {
  readonly packetId: string;
  readonly capturedAt: string;
  readonly correction: SourceBackedFounderCaptureCorrection;
  readonly entry: {
    readonly entryId: string;
    readonly recordId: string;
    readonly evaluationId: string;
    readonly case: StrategyResearchDatasetCase;
    readonly direction: AtlasCoreTattooDirection;
    readonly executionInterval: "1m" | "5m";
    readonly stages: readonly AtlasCoreResearchStage[];
    readonly stochRsiTiming: "NOT_EVALUATED" | "SUPPORTING" | "CONTRADICTING";
    readonly dataQuality: AtlasCoreTattooRuleInput["dataQuality"];
    readonly structure: AtlasCoreTattooRuleInput["structure"];
    readonly confirmation: AtlasCoreTattooRuleInput["confirmation"];
    readonly target: AtlasCoreTattooRuleInput["target"];
  };
}

/**
 * Creates the isolated v0.3 pilot manifest. It has no relationship to the
 * screenshot-required v0.2 manifest and does not migrate any prior packet.
 */
export function createSourceBackedFounderPilotIntakeManifest(): AtlasStrategyResearchSourceBackedIntakeManifest {
  return createAtlasStrategyResearchSourceBackedIntakeManifest({
    kind: "atlas.strategy-research-source-backed-intake-manifest",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_MANIFEST_CONTRACT_VERSION,
    manifestId: SOURCE_BACKED_FOUNDER_TATTOO_INTAKE_MANIFEST_ID,
    datasetId: SOURCE_BACKED_FOUNDER_TATTOO_DATASET_ID,
    datasetVersion: SOURCE_BACKED_FOUNDER_TATTOO_DATASET_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    strategy: { strategyId: "atlas-core", specificationVersion: "0.1" },
    pilot: {
      protocolVersion: "0.3",
      provider: "BITSTAMP",
      instrument: { canonicalSymbol: "SOL-USD-SPOT", venueSymbol: "solusd" },
    },
    createdAt: "2026-08-31T10:00:00.000Z",
    state: "OPEN_FOR_CAPTURE",
    admissionRequirements: {
      structureTimeframe: "15m",
      allowedExecutionTimeframes: ["1m", "5m"],
      requireSealedStructureSnapshot: true,
      requireSealedExecutionSnapshotWhenExecutionResponseExists: true,
      requireHumanClosedBarFacts: true,
      requireObservedTimestamp: true,
      forbidChartScreenshots: true,
      forbidTechnicalFixtures: true,
      correctionPolicy: "APPEND_ONLY_SUPERSESSION",
      retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG",
    },
  });
}

/** Publishes only capture requirements; it never reads a provider or writes evidence. */
export function createSourceBackedFounderCaptureProfile() {
  const manifest = createSourceBackedFounderPilotIntakeManifest();
  return createAtlasStrategyResearchSourceBackedFounderCaptureProfile({
    kind: "atlas.strategy-research-source-backed-founder-capture-profile",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PROFILE_CONTRACT_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    intake: {
      manifestId: manifest.manifestId,
      datasetId: manifest.datasetId,
      datasetVersion: manifest.datasetVersion,
    },
    pilot: manifest.pilot,
    packet: {
      state: "COMPLETE_FOR_ADMISSION",
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
      requiredSnapshots: {
        structure: "15m",
        executionWhenObserved: ["1m", "5m"],
        integrityAlgorithm: "SHA-256",
      },
      pendingReviewRequired: true,
      correctionPolicy: "APPEND_ONLY_SUPERSESSION",
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Source-backed capture completeness does not validate a Tattoo hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Source-backed capture completeness cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Source-backed capture completeness cannot create execution authority.",
    },
  });
}

/** A schema-only future form blueprint with no embedded market or founder data. */
export function createSourceBackedFounderCaptureDraftTemplate() {
  const profile = createSourceBackedFounderCaptureProfile();
  return createAtlasStrategyResearchSourceBackedFounderCaptureDraftTemplate({
    kind: "atlas.strategy-research-source-backed-founder-capture-draft-template",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_DRAFT_TEMPLATE_CONTRACT_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    intake: profile.intake,
    targetPacket: {
      kind: "atlas.strategy-research-source-backed-founder-capture-packet",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
      captureState: "COMPLETE_FOR_ADMISSION",
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
    },
    sections: [
      {
        id: "IDENTITY_AND_TIMING",
        requiredFields: [
          "packetId",
          "capturedAt",
          "capture.observedAt",
          "intake",
        ],
      },
      {
        id: "SOURCE_SNAPSHOTS",
        requiredFields: [
          "sourceReviewPacket",
          "sealed 15m Bitstamp SOL/USD snapshot",
          "sealed 1m or 5m snapshot when execution response is observed",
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
        id: "INTEGRITY_AND_RETENTION",
        requiredFields: [
          "packet SHA-256 digest",
          "local preflight READY_FOR_ADMISSION",
          "append-only retained predecessor reference when correcting",
        ],
      },
    ],
    safeguards: {
      templateContainsEvidence: false,
      screenshotsRequired: false,
      localPreflightRequiredBeforeAssembly: true,
      automaticPersistence: false,
      researchStatus: "NOT_VALIDATED",
      riskStatus: "NOT_EVALUATED",
      executionStatus: "UNAVAILABLE",
    },
  });
}

/**
 * Binds a small fact-only authoring input to one sealed source review packet.
 * The caller cannot choose the source instrument, observed time, correlation,
 * snapshot references, source artifact digests, dataset identity, or review
 * state. This remains packet preparation only: it does not persist, admit,
 * evaluate, approve risk, or enable execution.
 */
export function createSourceBackedFounderCapturePacketFromAuthoringInput(input: {
  readonly sourceReviewPacket: AtlasResearchSourceBackedReviewPacket;
  readonly authoringInput: SourceBackedFounderCaptureAuthoringInput;
}): AtlasStrategyResearchSourceBackedFounderCapturePacket {
  const sourceReviewPacket = createAtlasResearchSourceBackedReviewPacket(
    input.sourceReviewPacket,
  );
  assertSourceBackedReviewPacketIntegrity(sourceReviewPacket);

  const structure = sourceReviewPacket.snapshots.structure;
  const execution = sourceReviewPacket.snapshots.execution;
  const authoring = input.authoringInput;
  if (
    execution !== undefined &&
    authoring.entry.executionInterval !== execution.query.interval
  ) {
    throw new Error(
      "Founder capture executionInterval must match the sealed source execution snapshot.",
    );
  }
  if (
    execution === undefined &&
    authoring.entry.confirmation.executionResponse !== "NOT_OBSERVED"
  ) {
    throw new Error(
      "Founder capture execution response requires a sealed source execution snapshot.",
    );
  }

  const manifest = createSourceBackedFounderPilotIntakeManifest();
  const entry = createAtlasStrategyResearchDatasetEntry({
    kind: "atlas.strategy-research-dataset-entry",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION,
    entryId: authoring.entry.entryId,
    datasetId: manifest.datasetId,
    datasetVersion: manifest.datasetVersion,
    source: "FOUNDER_EVIDENCE",
    case: authoring.entry.case,
    recordedAt: sourceReviewPacket.observedAt,
    researchRecord: {
      kind: "atlas.strategy-research-record",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
      recordId: authoring.entry.recordId,
      correlationId: sourceReviewPacket.correlationId,
      causationEventId: structure.snapshotId,
      source: "atlas-research",
      mode: "RESEARCH",
      recordedAt: sourceReviewPacket.observedAt,
      instrument: structure.query.instrument,
      strategy: {
        strategyId: "atlas-core",
        setup:
          authoring.entry.case === "NO_TRADE"
            ? "NO_TRADE"
            : authoring.entry.direction === "LONG"
              ? "TATTOO_LONG"
              : "TATTOO_SHORT",
        specificationVersion: "0.1",
      },
      timeframes: {
        structure: "15m",
        execution: authoring.entry.executionInterval,
      },
      observations: {
        stages: authoring.entry.stages,
        stochRsiTiming: authoring.entry.stochRsiTiming,
      },
      evidence: {
        contextSnapshotIds: [
          structure.snapshotId,
          ...(execution === undefined ? [] : [execution.snapshotId]),
        ],
        artifacts: [
          sourceSnapshotArtifact(structure),
          ...(execution === undefined
            ? []
            : [sourceSnapshotArtifact(execution)]),
        ],
      },
      review: { status: "PENDING" },
    },
    tattooRuleInput: {
      kind: "atlas-core.tattoo-rule-input",
      schemaVersion: ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
      evaluationId: authoring.entry.evaluationId,
      correlationId: sourceReviewPacket.correlationId,
      causationContextSnapshotId: structure.snapshotId,
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: sourceReviewPacket.observedAt,
      direction: authoring.entry.direction,
      configuration: {
        ruleVersion: "0.1",
        structureInterval: "15m",
        executionInterval: authoring.entry.executionInterval,
        pivotConfirmationBars: 2,
        minimumTargetReferenceCount: 2,
        minimumRMultiple: "1.5",
      },
      dataQuality: authoring.entry.dataQuality,
      structure: authoring.entry.structure,
      confirmation: authoring.entry.confirmation,
      target: authoring.entry.target,
    },
  });

  return sealSourceBackedFounderCapturePacket({
    kind: "atlas.strategy-research-source-backed-founder-capture-packet",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
    packetId: authoring.packetId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    capturedAt: authoring.capturedAt,
    intake: {
      manifestId: manifest.manifestId,
      datasetId: manifest.datasetId,
      datasetVersion: manifest.datasetVersion,
    },
    capture: {
      state: "COMPLETE_FOR_ADMISSION",
      observedAt: sourceReviewPacket.observedAt,
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
      correction: authoring.correction,
    },
    sourceReviewPacket,
    datasetEntry: entry,
    research: {
      status: "NOT_VALIDATED",
      reason: "Capture completeness is not strategy validation.",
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
 * Seals a fully aligned v0.3 capture. The outer digest protects the founder
 * facts and references, while the embedded source packet protects its own
 * closed-bar snapshot digests.
 */
export function sealSourceBackedFounderCapturePacket(
  input: UnsealedSourceBackedFounderCapturePacket,
): AtlasStrategyResearchSourceBackedFounderCapturePacket {
  const contentDigest = createSourceBackedFounderCapturePacketDigest(input);
  return createAtlasStrategyResearchSourceBackedFounderCapturePacket({
    ...input,
    integrity: { algorithm: "SHA-256", contentDigest },
  });
}

export function createSourceBackedFounderCapturePacketDigest(
  input:
    | AtlasStrategyResearchSourceBackedFounderCapturePacket
    | UnsealedSourceBackedFounderCapturePacket,
): string {
  const { integrity: _integrity, ...packet } = input as
    | AtlasStrategyResearchSourceBackedFounderCapturePacket
    | (UnsealedSourceBackedFounderCapturePacket & {
        readonly integrity?: AtlasStrategyResearchSourceBackedFounderCapturePacket["integrity"];
      });
  return createHash("sha256").update(stableJson(packet)).digest("hex");
}

/**
 * Checks every embedded sealed source snapshot and the immutable outer packet
 * digest. It is pure and local; it neither retains data nor validates a setup.
 */
export function verifySourceBackedFounderCapturePacketIntegrity(input: {
  readonly packet: AtlasStrategyResearchSourceBackedFounderCapturePacket;
  readonly verifiedAt: string;
}) {
  const packet = createAtlasStrategyResearchSourceBackedFounderCapturePacket(
    input.packet,
  );
  assertUtcTimestamp(input.verifiedAt, "verifiedAt");
  if (Date.parse(input.verifiedAt) < Date.parse(packet.capturedAt)) {
    throw new Error(
      "Source-backed capture integrity verification cannot precede packet capture.",
    );
  }
  const expectedPacketDigest =
    createSourceBackedFounderCapturePacketDigest(packet);
  if (packet.integrity.contentDigest !== expectedPacketDigest) {
    throw new Error(
      "Source-backed founder capture packet content digest does not match.",
    );
  }
  assertSourceBackedReviewPacketIntegrity(packet.sourceReviewPacket);

  const sourceSnapshots = [
    packet.sourceReviewPacket.snapshots.structure,
    ...(packet.sourceReviewPacket.snapshots.execution === undefined
      ? []
      : [packet.sourceReviewPacket.snapshots.execution]),
  ];
  return createAtlasStrategyResearchSourceBackedFounderCaptureIntegrityReport({
    kind: "atlas.strategy-research-source-backed-founder-capture-integrity-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_INTEGRITY_REPORT_CONTRACT_VERSION,
    packetId: packet.packetId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    verifiedAt: input.verifiedAt,
    inputs: {
      sourceReviewPacketId: packet.sourceReviewPacket.packetId,
      sourceSnapshotIds: sourceSnapshots.map((snapshot) => snapshot.snapshotId),
    },
    state: "VERIFIED",
    integrity: {
      algorithm: "SHA-256",
      packetContentDigest: packet.integrity.contentDigest,
      verifiedSnapshots: sourceSnapshots.length,
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Integrity verifies source identity, not a Tattoo hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Integrity verification cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Integrity verification cannot create execution authority.",
    },
  });
}

/**
 * Produces a correction queue for one valid packet. A superseding packet must
 * name a retained predecessor exactly; a prior packet is never mutated.
 */
export function preflightSourceBackedFounderCapturePacket(input: {
  readonly packet: AtlasStrategyResearchSourceBackedFounderCapturePacket;
  readonly checkedAt: string;
  readonly retainedPacketReferences?: readonly SourceBackedFounderCaptureRetentionReference[];
}) {
  const packet = createAtlasStrategyResearchSourceBackedFounderCapturePacket(
    input.packet,
  );
  assertUtcTimestamp(input.checkedAt, "checkedAt");
  const sourceSnapshotCount =
    packet.sourceReviewPacket.snapshots.execution === undefined ? 1 : 2;
  const issues: SourceBackedFounderCapturePreflightIssueCode[] = [];

  if (Date.parse(input.checkedAt) < Date.parse(packet.capturedAt)) {
    issues.push("VERIFICATION_TIME_PREMATURE");
  } else {
    try {
      verifySourceBackedFounderCapturePacketIntegrity({
        packet,
        verifiedAt: input.checkedAt,
      });
    } catch (error) {
      issues.push(toSourceBackedPreflightIssueCode(error));
    }
  }
  if (
    !hasRetainedCorrectionPredecessor({
      packet,
      retainedPacketReferences: input.retainedPacketReferences ?? [],
    })
  ) {
    issues.push("CORRECTION_REFERENCE_INVALID");
  }

  const uniqueIssues = [...new Set(issues)];
  const ready = uniqueIssues.length === 0;
  return createAtlasStrategyResearchSourceBackedFounderCapturePreflightReport({
    kind: "atlas.strategy-research-source-backed-founder-capture-preflight-report",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_CAPTURE_PREFLIGHT_REPORT_CONTRACT_VERSION,
    packetId: packet.packetId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    checkedAt: input.checkedAt,
    packet: {
      sourceReviewPacketId: packet.sourceReviewPacket.packetId,
      sourceSnapshotCount,
      correctionKind: packet.capture.correction.kind,
    },
    state: ready ? "READY_FOR_ADMISSION" : "REQUIRES_CORRECTION",
    integrity: {
      status: ready ? "VERIFIED" : "NOT_VERIFIED",
      verifiedSnapshots: ready ? sourceSnapshotCount : 0,
    },
    issues: uniqueIssues,
    research: {
      status: "NOT_VALIDATED",
      reason: "Capture preflight does not validate a Tattoo hypothesis.",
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

/**
 * Converts only preflight-ready active packets into the separate pilot
 * dataset. Screenshot byte collections are intentionally neither accepted
 * nor stored by this path.
 */
export function createSourceBackedFounderEvidenceDatasetFromCapturePackets(input: {
  readonly manifest: AtlasStrategyResearchSourceBackedIntakeManifest;
  readonly createdAt: string;
  readonly packets: readonly AtlasStrategyResearchSourceBackedFounderCapturePacket[];
  readonly verifiedAt: string;
  readonly retainedPacketReferences?: readonly SourceBackedFounderCaptureRetentionReference[];
}): AtlasStrategyResearchDataset {
  const manifest = createAtlasStrategyResearchSourceBackedIntakeManifest(
    input.manifest,
  );
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.verifiedAt, "verifiedAt");
  if (manifest.state !== "OPEN_FOR_CAPTURE") {
    throw new Error(
      "Only an open source-backed intake may assemble capture packets.",
    );
  }
  if (input.packets.length === 0) {
    throw new Error(
      "Source-backed founder dataset assembly requires at least one capture packet.",
    );
  }

  const packets = assertActiveSourceBackedPackets({
    packets: input.packets,
    manifest,
    verifiedAt: input.verifiedAt,
    retainedPacketReferences: input.retainedPacketReferences ?? [],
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

/**
 * Performs the independent admission check. The output stays non-persistent:
 * a caller must explicitly retain the sealed packets in an append-only log.
 */
export function admitSourceBackedFounderEvidenceDataset(input: {
  readonly manifest: AtlasStrategyResearchSourceBackedIntakeManifest;
  readonly dataset: AtlasStrategyResearchDataset;
  readonly packets: readonly AtlasStrategyResearchSourceBackedFounderCapturePacket[];
  readonly verifiedAt: string;
  readonly retainedPacketReferences?: readonly SourceBackedFounderCaptureRetentionReference[];
  readonly admissionId: string;
  readonly admittedAt: string;
}): AtlasStrategyResearchSourceBackedIntakeAdmission {
  const manifest = createAtlasStrategyResearchSourceBackedIntakeManifest(
    input.manifest,
  );
  const dataset = createAtlasStrategyResearchDataset(input.dataset);
  const expectedDataset =
    createSourceBackedFounderEvidenceDatasetFromCapturePackets({
      manifest,
      createdAt: dataset.createdAt,
      packets: input.packets,
      verifiedAt: input.verifiedAt,
      ...(input.retainedPacketReferences === undefined
        ? {}
        : { retainedPacketReferences: input.retainedPacketReferences }),
    });
  if (stableJson(dataset) !== stableJson(expectedDataset)) {
    throw new Error(
      "Source-backed admission dataset must match the verified capture packets exactly.",
    );
  }
  if (Date.parse(input.admittedAt) < Date.parse(input.verifiedAt)) {
    throw new Error(
      "Source-backed dataset admission cannot precede source integrity verification.",
    );
  }

  const verifiedSnapshotCount = input.packets.reduce(
    (count, packet) =>
      count +
      (packet.sourceReviewPacket.snapshots.execution === undefined ? 1 : 2),
    0,
  );
  return createAtlasStrategyResearchSourceBackedIntakeAdmission({
    kind: "atlas.strategy-research-source-backed-intake-admission",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_INTAKE_ADMISSION_CONTRACT_VERSION,
    admissionId: input.admissionId,
    manifestId: manifest.manifestId,
    dataset,
    admittedAt: input.admittedAt,
    sourceEvidence: {
      packetIds: input.packets.map((packet) => packet.packetId),
      packetContentDigests: input.packets.map(
        (packet) => packet.integrity.contentDigest,
      ),
      verifiedSourceSnapshots: verifiedSnapshotCount,
    },
    integrity: { status: "VERIFIED", admittedEntries: dataset.entries.length },
    retention: {
      model: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG",
      state: "REQUIRES_EXPLICIT_PERSISTENCE",
      correctionPolicy: "APPEND_ONLY_SUPERSESSION",
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Source-backed admission validates evidence completeness, not research.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Source-backed admission cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Source-backed admission cannot create execution authority.",
    },
  });
}

function assertActiveSourceBackedPackets(input: {
  readonly packets: readonly AtlasStrategyResearchSourceBackedFounderCapturePacket[];
  readonly manifest: AtlasStrategyResearchSourceBackedIntakeManifest;
  readonly verifiedAt: string;
  readonly retainedPacketReferences: readonly SourceBackedFounderCaptureRetentionReference[];
}): readonly AtlasStrategyResearchSourceBackedFounderCapturePacket[] {
  const packetIds = new Set<string>();
  const entryIds = new Set<string>();
  const packets: AtlasStrategyResearchSourceBackedFounderCapturePacket[] = [];
  for (const packetInput of input.packets) {
    const packet =
      createAtlasStrategyResearchSourceBackedFounderCapturePacket(packetInput);
    if (
      packet.intake.manifestId !== input.manifest.manifestId ||
      packet.intake.datasetId !== input.manifest.datasetId ||
      packet.intake.datasetVersion !== input.manifest.datasetVersion
    ) {
      throw new Error(
        "Source-backed capture packet must match the active source-backed intake manifest identity.",
      );
    }
    if (
      packetIds.has(packet.packetId) ||
      entryIds.has(packet.datasetEntry.entryId)
    ) {
      throw new Error(
        "Source-backed active capture packets must have unique packet and entry IDs.",
      );
    }
    packetIds.add(packet.packetId);
    entryIds.add(packet.datasetEntry.entryId);

    const preflight = preflightSourceBackedFounderCapturePacket({
      packet,
      checkedAt: input.verifiedAt,
      retainedPacketReferences: input.retainedPacketReferences,
    });
    if (preflight.state !== "READY_FOR_ADMISSION") {
      throw new Error(
        `Source-backed capture packet requires correction before assembly: ${packet.packetId} (${preflight.issues.join(", ")}).`,
      );
    }
    packets.push(packet);
  }
  return packets;
}

function hasRetainedCorrectionPredecessor(input: {
  readonly packet: AtlasStrategyResearchSourceBackedFounderCapturePacket;
  readonly retainedPacketReferences: readonly SourceBackedFounderCaptureRetentionReference[];
}): boolean {
  const correction = input.packet.capture.correction;
  if (correction.kind === "ORIGINAL") {
    return true;
  }
  if (
    correction.supersedes.packetId === input.packet.packetId ||
    correction.supersedes.contentDigest === input.packet.integrity.contentDigest
  ) {
    return false;
  }
  const predecessor = input.retainedPacketReferences.find(
    (reference) =>
      reference.packetId === correction.supersedes.packetId &&
      reference.contentDigest === correction.supersedes.contentDigest,
  );
  return (
    predecessor !== undefined &&
    isUtcTimestamp(predecessor.capturedAt) &&
    Date.parse(input.packet.capturedAt) > Date.parse(predecessor.capturedAt)
  );
}

function toSourceBackedPreflightIssueCode(
  error: unknown,
): SourceBackedFounderCapturePreflightIssueCode {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("cannot precede packet capture")) {
    return "VERIFICATION_TIME_PREMATURE";
  }
  if (message.includes("packet content digest does not match")) {
    return "PACKET_DIGEST_MISMATCH";
  }
  if (message.includes("requires a matching execution snapshot")) {
    return "EXECUTION_SNAPSHOT_REQUIRED";
  }
  if (message.includes("Bitstamp SOL/USD spot pilot")) {
    return "PILOT_INSTRUMENT_UNSUPPORTED";
  }
  return "SOURCE_REVIEW_INTEGRITY_UNVERIFIED";
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!isUtcTimestamp(value)) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}

function isUtcTimestamp(value: string): boolean {
  const pattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
  return pattern.test(value) && !Number.isNaN(Date.parse(value));
}

function sourceSnapshotArtifact(
  snapshot: AtlasResearchHistoricalCandleSnapshot,
) {
  return {
    kind: "PUBLIC_MARKET_SNAPSHOT" as const,
    reference: snapshot.snapshotId,
    capturedAt: snapshot.receivedAt,
    timeframe: snapshot.query.interval,
    integrity: snapshot.integrity,
  };
}

function stableJson(value: unknown): string {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(
        "Source-backed founder capture digest input must not contain non-finite numbers.",
      );
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(",")}}`;
  }
  throw new Error(
    "Source-backed founder capture digest input contains an unsupported value.",
  );
}
