import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";
import {
  createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
  type AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket,
} from "./strategy-research-source-backed-multi-provider-capture.js";
import type { SourceBackedMultiProviderSourceProfileId } from "./strategy-research-source-backed-multi-provider-intake.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_AUDIT_CONTRACT_VERSION =
  "v1" as const;

/** One exact v0.4 packet retained in an explicitly invoked local log. */
export interface AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-packet-log-entry";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_ENTRY_CONTRACT_VERSION;
  readonly logEntryId: string;
  readonly retainedAt: string;
  readonly sourceProfileId: SourceBackedMultiProviderSourceProfileId;
  readonly packet: AtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

/**
 * An append-only local retention payload for frozen v0.4 source strata.
 * It preserves source identity; it is not a corpus, admission, review, risk,
 * or execution record.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderPacketLog {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-packet-log";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_CONTRACT_VERSION;
  readonly logId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry[];
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

/**
 * Integrity and provider-stratified coverage for one exact local v0.4 log.
 * The report deliberately exposes strata without combining their results.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-packet-log-audit-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_AUDIT_CONTRACT_VERSION;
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
    readonly crossProviderAggregation: "NOT_PERMITTED";
    readonly strata: {
      readonly HYPERLIQUID_SOL_USD_PERP: SourceBackedMultiProviderStratumCoverage;
      readonly BITSTAMP_SOL_USD_SPOT: SourceBackedMultiProviderStratumCoverage;
    };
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

export interface SourceBackedMultiProviderStratumCoverage {
  readonly retainedPackets: number;
  readonly originalPackets: number;
  readonly supersedingPackets: number;
  readonly verifiedSourceSnapshots: number;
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

export function createAtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry,
): AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry {
  assertAtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedMultiProviderPacketLog(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLog,
): AtlasStrategyResearchSourceBackedMultiProviderPacketLog {
  assertAtlasStrategyResearchSourceBackedMultiProviderPacketLog(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport,
): AtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport(
    input,
  );
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-packet-log-entry" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Source-backed multi-provider packet-log entry is invalid.",
    );
  }
  assertIdentifier(input.logEntryId, "logEntryId");
  assertUtcTimestamp(input.retainedAt, "retainedAt");
  assertSourceProfileId(input.sourceProfileId);
  const packet =
    createAtlasStrategyResearchSourceBackedMultiProviderFounderCapturePacket(
      input.packet,
    );
  if (
    input.sourceProfileId !== packet.capture.sourceProfileId ||
    Date.parse(input.retainedAt) < Date.parse(packet.capturedAt)
  ) {
    throw new Error(
      "Source-backed multi-provider packet-log entry does not align with its packet.",
    );
  }
  assertDigest(input.integrity.contentDigest, "packet-log entry");
  if (input.integrity.algorithm !== "SHA-256") {
    throw new Error(
      "Source-backed multi-provider packet-log entry is invalid.",
    );
  }
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderPacketLog(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLog,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-packet-log" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error("Source-backed multi-provider packet log is invalid.");
  }
  assertIdentifier(input.logId, "logId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  assertUtcTimestamp(input.updatedAt, "updatedAt");
  if (Date.parse(input.updatedAt) < Date.parse(input.createdAt)) {
    throw new Error(
      "Source-backed multi-provider packet log timing is invalid.",
    );
  }
  const entryIds = new Set<string>();
  const packetIds = new Set<string>();
  const packetDigests = new Set<string>();
  const retainedEntries: AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry[] =
    [];
  const supersededPredecessors = new Set<string>();
  let previousRetainedAt = input.createdAt;
  for (const entry of input.entries) {
    assertAtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry(entry);
    if (entryIds.has(entry.logEntryId)) {
      throw new Error(
        "Source-backed multi-provider packet-log entry IDs must be unique.",
      );
    }
    if (
      packetIds.has(entry.packet.packetId) ||
      packetDigests.has(entry.packet.integrity.contentDigest)
    ) {
      throw new Error(
        "Source-backed multi-provider packet-log packets must be unique.",
      );
    }
    if (Date.parse(entry.retainedAt) <= Date.parse(previousRetainedAt)) {
      throw new Error(
        "Source-backed multi-provider packet-log entries must be ordered.",
      );
    }
    assertCorrectionChain({ entry, retainedEntries, supersededPredecessors });
    entryIds.add(entry.logEntryId);
    packetIds.add(entry.packet.packetId);
    packetDigests.add(entry.packet.integrity.contentDigest);
    retainedEntries.push(entry);
    previousRetainedAt = entry.retainedAt;
  }
  if (input.updatedAt !== previousRetainedAt) {
    throw new Error(
      "Source-backed multi-provider packet log update time is invalid.",
    );
  }
  if (input.integrity.algorithm !== "SHA-256") {
    throw new Error(
      "Source-backed multi-provider packet log integrity is invalid.",
    );
  }
  assertDigest(input.integrity.contentDigest, "packet log");
  assertResearchOnlyBoundary(input);
}

function assertCorrectionChain(input: {
  readonly entry: AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry;
  readonly retainedEntries: readonly AtlasStrategyResearchSourceBackedMultiProviderPacketLogEntry[];
  readonly supersededPredecessors: Set<string>;
}): void {
  const correction = input.entry.packet.capture.correction;
  if (correction.kind === "ORIGINAL") {
    return;
  }
  const predecessor = input.retainedEntries.find(
    (candidate) =>
      candidate.packet.packetId === correction.supersedes.packetId &&
      candidate.packet.integrity.contentDigest ===
        correction.supersedes.contentDigest &&
      candidate.packet.capturedAt === correction.supersedes.capturedAt &&
      candidate.sourceProfileId === correction.supersedes.sourceProfileId,
  );
  const predecessorKey = `${correction.supersedes.packetId}:${correction.supersedes.contentDigest}`;
  if (
    predecessor === undefined ||
    predecessor.sourceProfileId !== input.entry.sourceProfileId ||
    Date.parse(input.entry.packet.capturedAt) <=
      Date.parse(predecessor.packet.capturedAt)
  ) {
    throw new Error(
      "Source-backed multi-provider packet-log successor requires an exact earlier same-stratum predecessor.",
    );
  }
  if (input.supersededPredecessors.has(predecessorKey)) {
    throw new Error(
      "Source-backed multi-provider packet-log predecessor may have only one direct successor.",
    );
  }
  input.supersededPredecessors.add(predecessorKey);
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport,
): void {
  if (
    input.kind !==
      "atlas.strategy-research-source-backed-multi-provider-packet-log-audit-report" ||
    input.schemaVersion !==
      ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_PACKET_LOG_AUDIT_CONTRACT_VERSION ||
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    (input.state !== "EMPTY" && input.state !== "VERIFIED")
  ) {
    throw new Error(
      "Source-backed multi-provider packet-log audit is invalid.",
    );
  }
  assertIdentifier(input.auditId, "auditId");
  assertIdentifier(input.logId, "logId");
  assertUtcTimestamp(input.auditedAt, "auditedAt");
  assertDigest(input.inputs.logContentDigest, "packet-log audit");
  assertUniqueIdentifiers(input.inputs.logEntryIds, "logEntryIds");
  assertCoverage(input.coverage);
  assertNonNegativeInteger(input.integrity.verifiedEntries, "verifiedEntries");
  assertNonNegativeInteger(
    input.integrity.verifiedPacketDigests,
    "verifiedPacketDigests",
  );
  if (
    input.integrity.status !== "VERIFIED" ||
    input.integrity.verifiedLogDigest !== true
  ) {
    throw new Error(
      "Source-backed multi-provider packet-log audit is invalid.",
    );
  }
  assertResearchOnlyBoundary(input);
}

function assertCoverage(
  coverage: AtlasStrategyResearchSourceBackedMultiProviderPacketLogAuditReport["coverage"],
): void {
  if (coverage.crossProviderAggregation !== "NOT_PERMITTED") {
    throw new Error(
      "Source-backed multi-provider packet-log aggregation is invalid.",
    );
  }
  assertStratumCoverage(coverage.strata.HYPERLIQUID_SOL_USD_PERP);
  assertStratumCoverage(coverage.strata.BITSTAMP_SOL_USD_SPOT);
}

function assertStratumCoverage(
  coverage: SourceBackedMultiProviderStratumCoverage,
): void {
  assertNonNegativeInteger(coverage.retainedPackets, "retainedPackets");
  assertNonNegativeInteger(coverage.originalPackets, "originalPackets");
  assertNonNegativeInteger(coverage.supersedingPackets, "supersedingPackets");
  assertNonNegativeInteger(
    coverage.verifiedSourceSnapshots,
    "verifiedSourceSnapshots",
  );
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
      "Source-backed multi-provider packet-log operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
