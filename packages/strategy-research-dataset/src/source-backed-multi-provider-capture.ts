import { createHash } from "node:crypto";

import {
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
  createAtlasResearchSourceBackedReviewPacket,
  createAtlasStrategyResearchDatasetEntry,
  createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
  type AtlasCoreResearchStage,
  type AtlasCoreTattooDirection,
  type AtlasCoreTattooRuleInput,
  type AtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchSourceBackedReviewPacket,
  type AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
  type SourceBackedMultiProviderFounderCaptureCorrection,
  type SourceBackedMultiProviderFounderCaptureRetentionReference,
  type StrategyResearchDatasetCase,
} from "@atlas/contracts";
import { assertSourceBackedReviewPacketIntegrity } from "@atlas/research-source-backed-review";

import {
  assessSourceBackedMultiProviderReviewEligibility,
  createSourceBackedMultiProviderIntakeManifest,
} from "./source-backed-multi-provider-intake.js";

type UnsealedSourceBackedMultiProviderFounderCapturePacket = Omit<
  AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
  "integrity"
>;

/**
 * The v0.4 human-supplied fact-only fields. Source identity, observation time,
 * correlation, artifacts, review state, and digest are derived from the
 * sealed review packet rather than accepted from the authoring file.
 */
export interface SourceBackedMultiProviderFounderCaptureAuthoringInput {
  readonly packetId: string;
  readonly capturedAt: string;
  readonly correction: SourceBackedMultiProviderFounderCaptureCorrection;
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
 * Binds fact-only human input to one sealed, eligible v0.4 source stratum.
 * The input cannot select source scope, timestamp, correlation, artifacts,
 * intake identity, or review state. This is local packet preparation only.
 */
export function createSourceBackedMultiProviderFounderCapturePacketFromAuthoringInput(input: {
  readonly sourceReviewPacket: AtlasResearchSourceBackedReviewPacket;
  readonly authoringInput: SourceBackedMultiProviderFounderCaptureAuthoringInput;
  readonly retainedPredecessors?: readonly SourceBackedMultiProviderFounderCaptureRetentionReference[];
}): AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket {
  const sourceReviewPacket = createAtlasResearchSourceBackedReviewPacket(
    input.sourceReviewPacket,
  );
  assertSourceBackedReviewPacketIntegrity(sourceReviewPacket);
  const eligibility = assessSourceBackedMultiProviderReviewEligibility({
    sourceReviewPacket,
    assessedAt: input.authoringInput.capturedAt,
  });
  if (
    eligibility.state !== "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE" ||
    eligibility.sourceScope.sourceProfileId === undefined
  ) {
    throw new Error(
      `Source-backed multi-provider capture requires an eligible source scope: ${eligibility.issues.join(", ")}.`,
    );
  }
  const structure = sourceReviewPacket.snapshots.structure;
  const execution = sourceReviewPacket.snapshots.execution;
  const authoring = input.authoringInput;
  assertRetainedCorrectionPredecessor({
    correction: authoring.correction,
    packetId: authoring.packetId,
    capturedAt: authoring.capturedAt,
    sourceProfileId: eligibility.sourceScope.sourceProfileId,
    retainedPredecessors: input.retainedPredecessors ?? [],
  });
  if (
    execution !== undefined &&
    authoring.entry.executionInterval !== execution.query.interval
  ) {
    throw new Error(
      "Multi-provider capture executionInterval must match the sealed source execution snapshot.",
    );
  }
  if (
    execution === undefined &&
    authoring.entry.confirmation.executionResponse !== "NOT_OBSERVED"
  ) {
    throw new Error(
      "Multi-provider capture execution response requires a sealed source execution snapshot.",
    );
  }

  const manifest = createSourceBackedMultiProviderIntakeManifest();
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

  return sealSourceBackedMultiProviderFounderCapturePacket({
    kind: "atlas.strategy-research-source-backed-multi-provider-founder-capture-packet",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION,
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
      state: "COMPLETE_FOR_FUTURE_ADMISSION",
      observedAt: sourceReviewPacket.observedAt,
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
      sourceProfileId: eligibility.sourceScope.sourceProfileId,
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
 * A v0.4 successor is valid only when its exact predecessor was already
 * retained in the same source stratum. The predecessor remains untouched.
 */
export function assertRetainedSourceBackedMultiProviderCorrectionPredecessor(input: {
  readonly correction: SourceBackedMultiProviderFounderCaptureCorrection;
  readonly packetId: string;
  readonly capturedAt: string;
  readonly sourceProfileId:
    "HYPERLIQUID_SOL_USD_PERP" | "BITSTAMP_SOL_USD_SPOT";
  readonly retainedPredecessors: readonly SourceBackedMultiProviderFounderCaptureRetentionReference[];
}): void {
  assertRetainedCorrectionPredecessor(input);
}

export function sealSourceBackedMultiProviderFounderCapturePacket(
  input: UnsealedSourceBackedMultiProviderFounderCapturePacket,
): AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket {
  return createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
    {
      ...input,
      integrity: {
        algorithm: "SHA-256",
        contentDigest:
          createSourceBackedMultiProviderFounderCapturePacketDigest(input),
      },
    },
  );
}

export function createSourceBackedMultiProviderFounderCapturePacketDigest(
  input:
    | AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket
    | UnsealedSourceBackedMultiProviderFounderCapturePacket,
): string {
  const { integrity: _integrity, ...packet } = input as
    | AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket
    | (UnsealedSourceBackedMultiProviderFounderCapturePacket & {
        readonly integrity?: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket["integrity"];
      });
  return createHash("sha256").update(stableJson(packet)).digest("hex");
}

/** Performs local integrity and source-scope verification only. */
export function verifySourceBackedMultiProviderFounderCapturePacketIntegrity(input: {
  readonly packet: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket;
  readonly verifiedAt: string;
}): void {
  const packet =
    createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
      input.packet,
    );
  if (Date.parse(input.verifiedAt) < Date.parse(packet.capturedAt)) {
    throw new Error(
      "Multi-provider capture integrity verification cannot precede packet capture.",
    );
  }
  if (
    packet.integrity.contentDigest !==
    createSourceBackedMultiProviderFounderCapturePacketDigest(packet)
  ) {
    throw new Error(
      "Source-backed multi-provider founder capture packet content digest does not match.",
    );
  }
  const eligibility = assessSourceBackedMultiProviderReviewEligibility({
    sourceReviewPacket: packet.sourceReviewPacket,
    assessedAt: input.verifiedAt,
  });
  if (
    eligibility.state !== "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE" ||
    eligibility.sourceScope.sourceProfileId !== packet.capture.sourceProfileId
  ) {
    throw new Error(
      "Source-backed multi-provider founder capture packet source scope is no longer eligible.",
    );
  }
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

function assertRetainedCorrectionPredecessor(input: {
  readonly correction: SourceBackedMultiProviderFounderCaptureCorrection;
  readonly packetId: string;
  readonly capturedAt: string;
  readonly sourceProfileId:
    "HYPERLIQUID_SOL_USD_PERP" | "BITSTAMP_SOL_USD_SPOT";
  readonly retainedPredecessors: readonly SourceBackedMultiProviderFounderCaptureRetentionReference[];
}): void {
  const correction = input.correction;
  if (correction.kind === "ORIGINAL") {
    return;
  }
  if (correction.kind !== "SUPERSEDES") {
    throw new Error(
      "Source-backed multi-provider capture correction kind is invalid.",
    );
  }
  const predecessor = input.retainedPredecessors.find(
    (reference) =>
      reference.packetId === correction.supersedes.packetId &&
      reference.contentDigest === correction.supersedes.contentDigest &&
      reference.capturedAt === correction.supersedes.capturedAt &&
      reference.sourceProfileId === correction.supersedes.sourceProfileId,
  );
  if (
    correction.supersedes.packetId === input.packetId ||
    correction.supersedes.sourceProfileId !== input.sourceProfileId ||
    predecessor === undefined ||
    Date.parse(input.capturedAt) <= Date.parse(predecessor.capturedAt)
  ) {
    throw new Error(
      "Source-backed multi-provider capture supersession requires an exact earlier retained predecessor in the same source profile.",
    );
  }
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
        "Multi-provider capture digest input must not contain non-finite numbers.",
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
    "Multi-provider capture digest input contains an unsupported value.",
  );
}
