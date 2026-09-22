import {
  assertAtlasResearchSourceBackedReviewPacket,
  type AtlasResearchSourceBackedReviewPacket,
} from "./research-source-backed-review.js";
import {
  assertAtlasStrategyResearchDatasetEntry,
  type AtlasStrategyResearchDatasetEntry,
} from "./strategy-research-dataset.js";
import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION =
  "v1" as const;

/**
 * A single source-stratum, fact-only founder capture for the v0.4 intake.
 * It is not a dataset admission, retention event, review decision, risk
 * result, or execution instruction.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-founder-capture-packet";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION;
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
    readonly state: "COMPLETE_FOR_FUTURE_ADMISSION";
    readonly observedAt: string;
    readonly provenance: "PUBLIC_CLOSED_BAR_SOURCE";
    readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
    readonly correction: SourceBackedMultiProviderFounderCaptureCorrection;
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
 * A v0.4 correction always preserves the predecessor and can be retained only
 * as a later packet in the same frozen source stratum.
 */
export type SourceBackedMultiProviderFounderCaptureCorrection =
  | { readonly kind: "ORIGINAL" }
  | {
      readonly kind: "SUPERSEDES";
      readonly supersedes: SourceBackedMultiProviderFounderCaptureRetentionReference & {
        readonly reason: "FOUNDER_FACT_CORRECTION";
      };
    };

/** Exact retained predecessor reference required for a v0.4 supersession. */
export interface SourceBackedMultiProviderFounderCaptureRetentionReference {
  readonly packetId: string;
  readonly contentDigest: string;
  readonly capturedAt: string;
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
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

export function createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
  input: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
): AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket {
  assertAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
  input: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-multi-provider-founder-capture-packet"
  ) {
    throw new Error(
      "Source-backed multi-provider founder capture packet kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_FOUNDER_CAPTURE_PACKET_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider founder capture packet version.",
    );
  }
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Source-backed multi-provider founder capture is restricted to research.",
    );
  }
  assertIdentifier(input.packetId, "packetId");
  assertUtcTimestamp(input.capturedAt, "capturedAt");
  assertIdentifier(input.intake.manifestId, "intake.manifestId");
  assertIdentifier(input.intake.datasetId, "intake.datasetId");
  assertIdentifier(input.intake.datasetVersion, "intake.datasetVersion");
  if (
    input.capture.state !== "COMPLETE_FOR_FUTURE_ADMISSION" ||
    input.capture.provenance !== "PUBLIC_CLOSED_BAR_SOURCE"
  ) {
    throw new Error(
      "Source-backed multi-provider founder capture state is invalid.",
    );
  }
  assertUtcTimestamp(input.capture.observedAt, "capture.observedAt");
  assertSourceProfileId(input.capture.sourceProfileId);
  assertCorrection(input.capture.correction);
  assertAtlasResearchSourceBackedReviewPacket(input.sourceReviewPacket);
  assertAtlasStrategyResearchDatasetEntry(input.datasetEntry);
  assertPacketAlignment(input);
  if (
    input.integrity.algorithm !== "SHA-256" ||
    !/^[a-f0-9]{64}$/.test(input.integrity.contentDigest)
  ) {
    throw new Error(
      "Source-backed multi-provider founder capture integrity is invalid.",
    );
  }
  assertResearchOnlyBoundary(input);
}

function assertCorrection(
  input: SourceBackedMultiProviderFounderCaptureCorrection,
): void {
  if (input.kind === "ORIGINAL") {
    return;
  }
  if (input.kind !== "SUPERSEDES") {
    throw new Error(
      "Source-backed multi-provider capture correction kind is invalid.",
    );
  }
  assertIdentifier(input.supersedes.packetId, "correction.supersedes.packetId");
  assertUtcTimestamp(
    input.supersedes.capturedAt,
    "correction.supersedes.capturedAt",
  );
  assertSourceProfileId(input.supersedes.sourceProfileId);
  if (
    !/^[a-f0-9]{64}$/.test(input.supersedes.contentDigest) ||
    input.supersedes.reason !== "FOUNDER_FACT_CORRECTION"
  ) {
    throw new Error(
      "Source-backed multi-provider capture correction reference is invalid.",
    );
  }
}

function assertPacketAlignment(
  input: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
): void {
  const structure = input.sourceReviewPacket.snapshots.structure;
  const instrument = structure.query.instrument;
  const profileMatches =
    input.capture.sourceProfileId === "HYPERLIQUID_SOL_USD_PERP"
      ? instrument.venue === "HYPERLIQUID" &&
        instrument.canonicalSymbol === "SOL-USD-PERP" &&
        instrument.venueSymbol === "SOL" &&
        instrument.marketType === "PERPETUAL"
      : instrument.venue === "BITSTAMP" &&
        instrument.canonicalSymbol === "SOL-USD-SPOT" &&
        instrument.venueSymbol === "solusd" &&
        instrument.marketType === "SPOT";
  if (!profileMatches) {
    throw new Error(
      "Source-backed multi-provider capture source profile does not match the sealed review packet.",
    );
  }
  if (
    input.capture.observedAt !== input.sourceReviewPacket.observedAt ||
    input.datasetEntry.datasetId !== input.intake.datasetId ||
    input.datasetEntry.datasetVersion !== input.intake.datasetVersion ||
    input.datasetEntry.recordedAt !== input.sourceReviewPacket.observedAt ||
    input.datasetEntry.researchRecord.correlationId !==
      input.sourceReviewPacket.correlationId ||
    input.datasetEntry.researchRecord.instrument.canonicalSymbol !==
      instrument.canonicalSymbol ||
    input.datasetEntry.researchRecord.instrument.venue !== instrument.venue ||
    input.datasetEntry.tattooRuleInput.observedAt !==
      input.sourceReviewPacket.observedAt ||
    input.datasetEntry.tattooRuleInput.correlationId !==
      input.sourceReviewPacket.correlationId
  ) {
    throw new Error(
      "Source-backed multi-provider capture packet alignment is invalid.",
    );
  }
}

function assertSourceProfileId(
  value: SourceBackedMultiProviderSourceProfileId,
): void {
  if (
    value !== "HYPERLIQUID_SOL_USD_PERP" &&
    value !== "BITSTAMP_SOL_USD_SPOT"
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider source profile ID.",
    );
  }
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Source-backed multi-provider capture operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
