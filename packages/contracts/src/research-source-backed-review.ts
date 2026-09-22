import {
  createAtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchHistoricalCandleSnapshot,
  type ResearchCandleInterval,
} from "./research-historical-candles.js";
import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";

export const ATLAS_RESEARCH_SOURCE_BACKED_REVIEW_PACKET_CONTRACT_VERSION =
  "v1" as const;

export type SourceBackedReviewUnassessedFact =
  | "STRUCTURE"
  | "EMA_CONTEXT"
  | "NECKLINE_CLOSE"
  | "RETEST"
  | "LOWER_TIMEFRAME_RESPONSE"
  | "OUTCOME";

/**
 * A transient, provider-source-backed preparation record for human research
 * review. It is deliberately separate from founder capture v0.2, contains no
 * screenshots, and cannot be admitted to a founder dataset by itself.
 */
export interface AtlasResearchSourceBackedReviewPacket {
  readonly kind: "atlas.research-source-backed-review-packet";
  readonly schemaVersion: typeof ATLAS_RESEARCH_SOURCE_BACKED_REVIEW_PACKET_CONTRACT_VERSION;
  readonly packetId: string;
  readonly correlationId: string;
  readonly source: "PUBLIC_MARKET_DATA";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly preparedAt: string;
  readonly snapshots: {
    readonly structure: AtlasResearchHistoricalCandleSnapshot;
    readonly execution?: AtlasResearchHistoricalCandleSnapshot;
  };
  readonly review: {
    readonly status: "REQUIRES_HUMAN_FACT_REVIEW";
    readonly unassessedFacts: readonly SourceBackedReviewUnassessedFact[];
    readonly reason: string;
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

export function createAtlasResearchSourceBackedReviewPacket(
  input: AtlasResearchSourceBackedReviewPacket,
): AtlasResearchSourceBackedReviewPacket {
  assertAtlasResearchSourceBackedReviewPacket(input);
  return input;
}

export function assertAtlasResearchSourceBackedReviewPacket(
  input: AtlasResearchSourceBackedReviewPacket,
): void {
  if (input.kind !== "atlas.research-source-backed-review-packet") {
    throw new Error("Source-backed review packet kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_RESEARCH_SOURCE_BACKED_REVIEW_PACKET_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported source-backed review packet version.");
  }
  if (input.source !== "PUBLIC_MARKET_DATA" || input.mode !== "RESEARCH") {
    throw new Error(
      "Source-backed review packets are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.packetId, "packetId");
  assertIdentifier(input.correlationId, "correlationId");
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertUtcTimestamp(input.preparedAt, "preparedAt");
  if (Date.parse(input.preparedAt) < Date.parse(input.observedAt)) {
    throw new Error(
      "Source-backed review packet preparedAt must not precede observedAt.",
    );
  }

  assertSourceSnapshot({
    snapshot: input.snapshots.structure,
    correlationId: input.correlationId,
    observedAt: input.observedAt,
    role: "structure",
    allowedIntervals: ["15m"],
  });

  const executionSnapshot = input.snapshots.execution;
  if (executionSnapshot !== undefined) {
    assertSourceSnapshot({
      snapshot: executionSnapshot,
      correlationId: input.correlationId,
      observedAt: input.observedAt,
      role: "execution",
      allowedIntervals: ["1m", "5m"],
    });
    assertSameInstrument(input.snapshots.structure, executionSnapshot);
  }

  const latestReceiptAt = Math.max(
    Date.parse(input.snapshots.structure.receivedAt),
    executionSnapshot === undefined
      ? Number.NEGATIVE_INFINITY
      : Date.parse(executionSnapshot.receivedAt),
  );
  if (Date.parse(input.preparedAt) < latestReceiptAt) {
    throw new Error(
      "Source-backed review packet preparedAt must not precede every snapshot receipt.",
    );
  }

  assertReviewBoundary(input);
}

function assertSourceSnapshot(input: {
  readonly snapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly correlationId: string;
  readonly observedAt: string;
  readonly role: "structure" | "execution";
  readonly allowedIntervals: readonly ResearchCandleInterval[];
}): void {
  const snapshot = createAtlasResearchHistoricalCandleSnapshot(input.snapshot);
  if (snapshot.correlationId !== input.correlationId) {
    throw new Error(
      `Source-backed review ${input.role} snapshot correlationId must match the packet.`,
    );
  }
  if (!input.allowedIntervals.includes(snapshot.query.interval)) {
    throw new Error(
      `Source-backed review ${input.role} snapshot uses an unsupported interval.`,
    );
  }
  if (Date.parse(snapshot.query.endAt) > Date.parse(input.observedAt)) {
    throw new Error(
      `Source-backed review ${input.role} snapshot must not include bars after observedAt.`,
    );
  }
  // A historical retrieval may occur later; it remains valid only because the
  // query and every normalized bar were bounded at observedAt.
  if (
    snapshot.candles.some(
      (candle) => Date.parse(candle.closedAt) > Date.parse(input.observedAt),
    )
  ) {
    throw new Error(
      `Source-backed review ${input.role} snapshot contains a candle after observedAt.`,
    );
  }
}

function assertSameInstrument(
  structure: AtlasResearchHistoricalCandleSnapshot,
  execution: AtlasResearchHistoricalCandleSnapshot,
): void {
  const left = structure.query.instrument;
  const right = execution.query.instrument;
  if (
    left.canonicalSymbol !== right.canonicalSymbol ||
    left.baseAsset !== right.baseAsset ||
    left.quoteAsset !== right.quoteAsset ||
    left.venue !== right.venue ||
    left.venueSymbol !== right.venueSymbol ||
    left.marketType !== right.marketType
  ) {
    throw new Error(
      "Source-backed review structure and execution snapshots must use the same instrument.",
    );
  }
}

function assertReviewBoundary(
  input: AtlasResearchSourceBackedReviewPacket,
): void {
  const requiredFacts = new Set<SourceBackedReviewUnassessedFact>([
    "STRUCTURE",
    "EMA_CONTEXT",
    "NECKLINE_CLOSE",
    "RETEST",
    "LOWER_TIMEFRAME_RESPONSE",
    "OUTCOME",
  ]);
  if (input.review.status !== "REQUIRES_HUMAN_FACT_REVIEW") {
    throw new Error(
      "Source-backed review packet must require human fact review.",
    );
  }
  for (const fact of input.review.unassessedFacts) {
    if (!requiredFacts.delete(fact)) {
      throw new Error(
        "Source-backed review packet unassessed facts must be complete and unique.",
      );
    }
  }
  if (requiredFacts.size !== 0) {
    throw new Error(
      "Source-backed review packet unassessed facts must be complete and unique.",
    );
  }
  assertIdentifier(input.review.reason, "review.reason");

  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Source-backed review packet operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}
