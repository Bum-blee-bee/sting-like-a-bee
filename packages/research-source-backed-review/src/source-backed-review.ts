import {
  createAtlasResearchSourceBackedReviewPacket,
  type AtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchSourceBackedReviewPacket,
} from "@atlas/contracts";
import { assertHistoricalCandleSnapshotIntegrity } from "@atlas/market-data-research";

export interface CreateSourceBackedReviewPacketInput {
  readonly packetId: string;
  readonly observedAt: string;
  readonly preparedAt: string;
  readonly structureSnapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly executionSnapshot?: AtlasResearchHistoricalCandleSnapshot;
}

/**
 * Creates a source-backed, screenshot-free review preparation packet only
 * after independently verifying every embedded source snapshot digest. The
 * result remains transient and does not classify, admit, archive, or execute.
 */
export function createSourceBackedReviewPacket(
  input: CreateSourceBackedReviewPacketInput,
): AtlasResearchSourceBackedReviewPacket {
  assertHistoricalCandleSnapshotIntegrity(input.structureSnapshot);
  if (input.executionSnapshot !== undefined) {
    assertHistoricalCandleSnapshotIntegrity(input.executionSnapshot);
  }

  return createAtlasResearchSourceBackedReviewPacket({
    kind: "atlas.research-source-backed-review-packet",
    schemaVersion: "v1",
    packetId: input.packetId,
    correlationId: input.structureSnapshot.correlationId,
    source: "PUBLIC_MARKET_DATA",
    mode: "RESEARCH",
    observedAt: input.observedAt,
    preparedAt: input.preparedAt,
    snapshots: {
      structure: input.structureSnapshot,
      ...(input.executionSnapshot === undefined
        ? {}
        : { execution: input.executionSnapshot }),
    },
    review: {
      status: "REQUIRES_HUMAN_FACT_REVIEW",
      unassessedFacts: [
        "STRUCTURE",
        "EMA_CONTEXT",
        "NECKLINE_CLOSE",
        "RETEST",
        "LOWER_TIMEFRAME_RESPONSE",
        "OUTCOME",
      ],
      reason:
        "Closed-bar source snapshots require separate, fact-only human review.",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Source-backed review preparation is not strategy validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Source-backed review preparation does not evaluate risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Source-backed review preparation cannot create execution authority.",
    },
  });
}

export function assertSourceBackedReviewPacketIntegrity(
  input: AtlasResearchSourceBackedReviewPacket,
): void {
  const packet = createAtlasResearchSourceBackedReviewPacket(input);
  assertHistoricalCandleSnapshotIntegrity(packet.snapshots.structure);
  if (packet.snapshots.execution !== undefined) {
    assertHistoricalCandleSnapshotIntegrity(packet.snapshots.execution);
  }
}
