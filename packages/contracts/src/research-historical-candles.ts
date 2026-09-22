import {
  assertCandle,
  assertCanonicalInstrument,
  assertIdentifier,
  assertUtcTimestamp,
  type Candle,
  type CanonicalInstrument,
} from "./market-data.js";

export const ATLAS_RESEARCH_HISTORICAL_CANDLE_QUERY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_RESEARCH_HISTORICAL_CANDLE_SNAPSHOT_CONTRACT_VERSION =
  "v1" as const;

export type ResearchCandleInterval = "1m" | "5m" | "15m" | "1h";

export interface AtlasResearchHistoricalCandleQuery {
  readonly kind: "atlas.research-historical-candle-query";
  readonly schemaVersion: typeof ATLAS_RESEARCH_HISTORICAL_CANDLE_QUERY_CONTRACT_VERSION;
  readonly queryId: string;
  readonly correlationId: string;
  readonly source: string;
  readonly mode: "RESEARCH";
  readonly requestedAt: string;
  readonly instrument: CanonicalInstrument;
  readonly interval: ResearchCandleInterval;
  readonly startAt: string;
  readonly endAt: string;
  readonly closedBarsOnly: true;
}

export interface AtlasResearchHistoricalCandle {
  readonly openedAt: string;
  readonly closedAt: string;
  readonly candle: Candle;
}

export interface AtlasResearchHistoricalCandleSnapshot {
  readonly kind: "atlas.research-historical-candle-snapshot";
  readonly schemaVersion: typeof ATLAS_RESEARCH_HISTORICAL_CANDLE_SNAPSHOT_CONTRACT_VERSION;
  readonly snapshotId: string;
  readonly correlationId: string;
  readonly source: string;
  readonly mode: "RESEARCH";
  readonly query: AtlasResearchHistoricalCandleQuery;
  readonly provider: {
    readonly sourceId: string;
    readonly adapterVersion: string;
    readonly access: "PUBLIC_READ_ONLY";
  };
  readonly receivedAt: string;
  readonly candles: readonly AtlasResearchHistoricalCandle[];
  /**
   * A single provider response cannot prove historical completeness. Consumers
   * must preserve this uncertainty instead of interpreting an empty or capped
   * response as the absence of market structure.
   */
  readonly coverage: {
    readonly status: "UNKNOWN";
    readonly reason: string;
  };
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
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

export function createAtlasResearchHistoricalCandleQuery(
  input: AtlasResearchHistoricalCandleQuery,
): AtlasResearchHistoricalCandleQuery {
  assertAtlasResearchHistoricalCandleQuery(input);
  return input;
}

export function assertAtlasResearchHistoricalCandleQuery(
  input: AtlasResearchHistoricalCandleQuery,
): void {
  if (input.kind !== "atlas.research-historical-candle-query") {
    throw new Error(
      "Historical candle query kind must be atlas.research-historical-candle-query.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_RESEARCH_HISTORICAL_CANDLE_QUERY_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported historical candle query schema version.");
  }
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Historical candle queries are restricted to RESEARCH mode.",
    );
  }
  if (input.closedBarsOnly !== true) {
    throw new Error("Historical candle queries must request closed bars only.");
  }

  assertIdentifier(input.queryId, "queryId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.source, "source");
  assertUtcTimestamp(input.requestedAt, "requestedAt");
  assertUtcTimestamp(input.startAt, "startAt");
  assertUtcTimestamp(input.endAt, "endAt");
  assertCanonicalInstrument(input.instrument);

  if (!isResearchCandleInterval(input.interval)) {
    throw new Error(
      "Historical candle query interval must be 1m, 5m, 15m, or 1h.",
    );
  }

  const startAt = Date.parse(input.startAt);
  const endAt = Date.parse(input.endAt);
  const requestedAt = Date.parse(input.requestedAt);
  if (startAt >= endAt) {
    throw new Error("Historical candle query startAt must be before endAt.");
  }
  if (endAt > requestedAt) {
    throw new Error(
      "Historical candle query endAt must not be later than requestedAt.",
    );
  }
}

export function createAtlasResearchHistoricalCandleSnapshot(
  input: AtlasResearchHistoricalCandleSnapshot,
): AtlasResearchHistoricalCandleSnapshot {
  assertAtlasResearchHistoricalCandleSnapshot(input);
  return input;
}

export function assertAtlasResearchHistoricalCandleSnapshot(
  input: AtlasResearchHistoricalCandleSnapshot,
): void {
  if (input.kind !== "atlas.research-historical-candle-snapshot") {
    throw new Error(
      "Historical candle snapshot kind must be atlas.research-historical-candle-snapshot.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_RESEARCH_HISTORICAL_CANDLE_SNAPSHOT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported historical candle snapshot schema version.");
  }
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Historical candle snapshots are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.snapshotId, "snapshotId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.source, "source");
  assertAtlasResearchHistoricalCandleQuery(input.query);
  assertIdentifier(input.provider.sourceId, "provider.sourceId");
  assertIdentifier(input.provider.adapterVersion, "provider.adapterVersion");
  if (input.provider.access !== "PUBLIC_READ_ONLY") {
    throw new Error(
      "Historical candle provider access must be PUBLIC_READ_ONLY.",
    );
  }
  assertUtcTimestamp(input.receivedAt, "receivedAt");
  assertIdentifier(input.coverage.reason, "coverage.reason");
  if (input.coverage.status !== "UNKNOWN") {
    throw new Error("Historical candle snapshot coverage must remain UNKNOWN.");
  }
  assertIntegrity(input.integrity);
  assertResearchSafety(input);

  if (input.correlationId !== input.query.correlationId) {
    throw new Error(
      "Historical candle snapshot correlationId must match its query correlationId.",
    );
  }
  if (Date.parse(input.receivedAt) < Date.parse(input.query.requestedAt)) {
    throw new Error(
      "Historical candle snapshot receivedAt must not precede query requestedAt.",
    );
  }

  assertHistoricalCandles(input);
}

function assertHistoricalCandles(
  input: AtlasResearchHistoricalCandleSnapshot,
): void {
  const startAt = Date.parse(input.query.startAt);
  const endAt = Date.parse(input.query.endAt);
  const receivedAt = Date.parse(input.receivedAt);
  let previousOpenedAt = Number.NEGATIVE_INFINITY;

  for (const [index, historicalCandle] of input.candles.entries()) {
    assertUtcTimestamp(historicalCandle.openedAt, `candles[${index}].openedAt`);
    assertUtcTimestamp(historicalCandle.closedAt, `candles[${index}].closedAt`);
    assertCandle(historicalCandle.candle);

    if (historicalCandle.candle.interval !== input.query.interval) {
      throw new Error(
        `candles[${index}].candle.interval must match the query interval.`,
      );
    }

    const openedAt = Date.parse(historicalCandle.openedAt);
    const closedAt = Date.parse(historicalCandle.closedAt);
    if (openedAt >= closedAt) {
      throw new Error(`candles[${index}] must close after it opens.`);
    }
    if (openedAt < startAt || closedAt > endAt) {
      throw new Error(`candles[${index}] is outside the requested time range.`);
    }
    if (closedAt >= receivedAt) {
      throw new Error(`candles[${index}] is not closed at receivedAt.`);
    }
    if (openedAt <= previousOpenedAt) {
      throw new Error(
        "Historical candle snapshot candles must be strictly ordered and unique by openedAt.",
      );
    }
    previousOpenedAt = openedAt;
  }
}

function assertIntegrity(input: {
  readonly algorithm: string;
  readonly contentDigest: string;
}): void {
  if (input.algorithm !== "SHA-256") {
    throw new Error(
      "Historical candle snapshot integrity algorithm must be SHA-256.",
    );
  }
  if (!/^[a-f0-9]{64}$/.test(input.contentDigest)) {
    throw new Error(
      "Historical candle snapshot integrity contentDigest must be a SHA-256 hexadecimal digest.",
    );
  }
}

function assertResearchSafety(
  input: AtlasResearchHistoricalCandleSnapshot,
): void {
  if (input.research.status !== "NOT_VALIDATED") {
    throw new Error(
      "Historical candle snapshot research status must be NOT_VALIDATED.",
    );
  }
  if (input.risk.status !== "NOT_EVALUATED") {
    throw new Error(
      "Historical candle snapshot risk status must be NOT_EVALUATED.",
    );
  }
  if (input.execution.status !== "UNAVAILABLE") {
    throw new Error(
      "Historical candle snapshot execution status must be UNAVAILABLE.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function isResearchCandleInterval(
  value: string,
): value is ResearchCandleInterval {
  return value === "1m" || value === "5m" || value === "15m" || value === "1h";
}
