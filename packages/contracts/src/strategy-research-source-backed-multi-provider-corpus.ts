import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
  type AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
} from "./strategy-research-source-backed-multi-provider-capture.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_VIEW_CONTRACT_VERSION =
  "v1" as const;

/**
 * A transient, provider-stratified view over one already verified v0.4
 * retention log. It preserves the two frozen source scopes and intentionally
 * has neither a combined total nor any admission state.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderCorpusView {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-corpus-view";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_VIEW_CONTRACT_VERSION;
  readonly corpusViewId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly inputs: {
    readonly logId: string;
    readonly logContentDigest: string;
    readonly logEntryIds: readonly string[];
  };
  readonly state: "EMPTY" | "DERIVED";
  readonly corpus: {
    readonly crossProviderAggregation: "NOT_PERMITTED";
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderCorpusStratum;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderCorpusStratum;
    };
  };
  readonly admission: {
    readonly status: "NOT_ATTEMPTED";
    readonly reason: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export interface SourceBackedMultiProviderCorpusStratum {
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly retainedPackets: number;
  readonly originalPackets: number;
  readonly supersedingPackets: number;
  /** Only terminal packets remain after the append-only correction chain. */
  readonly activePackets: readonly SourceBackedMultiProviderActivePacket[];
}

export interface SourceBackedMultiProviderActivePacket {
  readonly logEntryId: string;
  readonly retainedAt: string;
  readonly packet: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket;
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

export function createAtlasStrategyResearchSourceBackedMultiProviderCorpusView(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusView,
): AtlasStrategyResearchSourceBackedMultiProviderCorpusView {
  assertAtlasStrategyResearchSourceBackedMultiProviderCorpusView(input);
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCorpusView(
  input: AtlasStrategyResearchSourceBackedMultiProviderCorpusView,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-corpus-view" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CORPUS_VIEW_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    (input.state !== "EMPTY" && input.state !== "DERIVED")
  ) {
    throw new Error("Source-backed multi-provider corpus view is invalid.");
  }
  assertIdentifier(input.corpusViewId, "corpusViewId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertIdentifier(input.inputs.logId, "logId");
  assertDigest(input.inputs.logContentDigest, "corpus-view log");
  assertUniqueIdentifiers(input.inputs.logEntryIds, "logEntryIds");
  assertCorpus(input.corpus);
  if (
    input.state === "EMPTY" &&
    (input.inputs.logEntryIds.length !== 0 ||
      input.corpus.strata.HYPERLIQUID_SOL_USD_PERP.retainedPackets !== 0 ||
      input.corpus.strata.BITSTAMP_SOL_USD_SPOT.retainedPackets !== 0)
  ) {
    throw new Error(
      "An empty multi-provider corpus view cannot retain packets.",
    );
  }
  if (input.state === "DERIVED" && input.inputs.logEntryIds.length === 0) {
    throw new Error(
      "A derived multi-provider corpus view requires log entries.",
    );
  }
  if (input.admission.status !== "NOT_ATTEMPTED") {
    throw new Error("Multi-provider corpus admission is unavailable.");
  }
  assertIdentifier(input.admission.reason, "admission.reason");
  assertResearchOnlyBoundary(input);
}

function assertCorpus(
  corpus: AtlasStrategyResearchSourceBackedMultiProviderCorpusView["corpus"],
): void {
  if (corpus.crossProviderAggregation !== "NOT_PERMITTED") {
    throw new Error("Multi-provider corpus aggregation is not permitted.");
  }
  assertStratum(
    corpus.strata.HYPERLIQUID_SOL_USD_PERP,
    "HYPERLIQUID_SOL_USD_PERP",
  );
  assertStratum(corpus.strata.BITSTAMP_SOL_USD_SPOT, "BITSTAMP_SOL_USD_SPOT");
}

function assertStratum(
  stratum: SourceBackedMultiProviderCorpusStratum,
  expectedSourceProfileId: SourceBackedMultiProviderSourceProfileId,
): void {
  if (stratum.sourceProfileId !== expectedSourceProfileId) {
    throw new Error("Multi-provider corpus stratum is invalid.");
  }
  assertNonNegativeInteger(stratum.retainedPackets, "retainedPackets");
  assertNonNegativeInteger(stratum.originalPackets, "originalPackets");
  assertNonNegativeInteger(stratum.supersedingPackets, "supersedingPackets");
  if (
    stratum.originalPackets + stratum.supersedingPackets !==
      stratum.retainedPackets ||
    stratum.activePackets.length > stratum.retainedPackets
  ) {
    throw new Error("Multi-provider corpus stratum counts are invalid.");
  }
  const activeEntryIds = new Set<string>();
  const activePacketIds = new Set<string>();
  for (const activePacket of stratum.activePackets) {
    assertIdentifier(activePacket.logEntryId, "activePacket.logEntryId");
    assertUtcTimestamp(activePacket.retainedAt, "activePacket.retainedAt");
    const packet =
      createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
        activePacket.packet,
      );
    if (
      packet.capture.sourceProfileId !== expectedSourceProfileId ||
      Date.parse(activePacket.retainedAt) < Date.parse(packet.capturedAt) ||
      activeEntryIds.has(activePacket.logEntryId) ||
      activePacketIds.has(packet.packetId)
    ) {
      throw new Error("Multi-provider corpus active packet is invalid.");
    }
    activeEntryIds.add(activePacket.logEntryId);
    activePacketIds.add(packet.packetId);
  }
}

function assertUniqueIdentifiers(
  values: readonly string[],
  fieldName: string,
): void {
  const unique = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    if (unique.has(value)) {
      throw new Error(`${fieldName} must be unique.`);
    }
    unique.add(value);
  }
}

function assertNonNegativeInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${fieldName} must be a non-negative integer.`);
  }
}

function assertDigest(value: string, description: string): void {
  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(
      `Source-backed multi-provider ${description} digest is invalid.`,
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
      "Multi-provider corpus view operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
