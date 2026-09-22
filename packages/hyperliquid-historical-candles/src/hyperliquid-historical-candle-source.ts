import {
  createAtlasResearchHistoricalCandleQuery,
  type AtlasResearchHistoricalCandle,
  type AtlasResearchHistoricalCandleQuery,
  type AtlasResearchHistoricalCandleSnapshot,
} from "@atlas/contracts";
import {
  sealHistoricalCandleSnapshot,
  type HistoricalCandleSource,
} from "@atlas/market-data-research";

const DEFAULT_INFO_ENDPOINT = "https://api.hyperliquid.xyz/info";
const MAX_PROVIDER_CANDLES_PER_SNAPSHOT = 5_000;
const PROVIDER_SOURCE_ID = "PUBLIC_PERPETUAL_CANDLE_SNAPSHOT";
const ADAPTER_VERSION = "v1";
const OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS = 15_000;

export interface ReadOnlyJsonHttpClient {
  postJson(url: string, body: unknown): Promise<unknown>;
}

export interface HyperliquidHistoricalCandleSourceOptions {
  readonly httpClient: ReadOnlyJsonHttpClient;
  readonly endpoint?: string;
  readonly now?: () => Date;
}

/**
 * Creates the only transport dependency used by the adapter. It sends a
 * public, read-only request and neither accepts nor constructs credentials,
 * account requests, WebSocket subscriptions, or order operations.
 */
export function createPublicFetchHttpClient(
  fetchImplementation: typeof fetch = globalThis.fetch,
): ReadOnlyJsonHttpClient {
  return {
    async postJson(url: string, body: unknown): Promise<unknown> {
      const response = await fetchImplementation(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS),
      });

      if (!response.ok) {
        throw new Error(
          `Public historical candle request failed with HTTP ${response.status}.`,
        );
      }

      return response.json();
    },
  };
}

/**
 * Infrastructure adapter for the public candleSnapshot endpoint. It
 * normalizes the provider transport payload into Atlas research contracts;
 * raw provider field names never leave this module.
 */
export class HyperliquidHistoricalCandleSource implements HistoricalCandleSource {
  private readonly endpoint: string;
  private readonly now: () => Date;

  public constructor(
    private readonly options: HyperliquidHistoricalCandleSourceOptions,
  ) {
    this.endpoint = options.endpoint ?? DEFAULT_INFO_ENDPOINT;
    this.now = options.now ?? (() => new Date());
  }

  public async fetchClosedCandles(
    input: AtlasResearchHistoricalCandleQuery,
  ): Promise<AtlasResearchHistoricalCandleSnapshot> {
    const query = createAtlasResearchHistoricalCandleQuery(input);
    assertAdapterQueryCompatibility(query);

    const response = await this.options.httpClient.postJson(this.endpoint, {
      type: "candleSnapshot",
      req: {
        coin: query.instrument.venueSymbol,
        interval: query.interval,
        startTime: Date.parse(query.startAt),
        endTime: Date.parse(query.endAt),
      },
    });
    const receivedAt = this.now().toISOString();
    const rawCandles = assertRawCandleArray(response);

    if (rawCandles.length > MAX_PROVIDER_CANDLES_PER_SNAPSHOT) {
      throw new Error(
        "Public historical candle response exceeds the documented snapshot limit.",
      );
    }

    const candles = normalizeClosedCandles({ query, receivedAt, rawCandles });

    return sealHistoricalCandleSnapshot({
      kind: "atlas.research-historical-candle-snapshot",
      schemaVersion: "v1",
      snapshotId: `${query.queryId}-public-snapshot`,
      correlationId: query.correlationId,
      source: "research-data-ingestion",
      mode: "RESEARCH",
      query,
      provider: {
        sourceId: PROVIDER_SOURCE_ID,
        adapterVersion: ADAPTER_VERSION,
        access: "PUBLIC_READ_ONLY",
      },
      receivedAt,
      candles,
      coverage: {
        status: "UNKNOWN",
        reason:
          "A bounded public provider snapshot cannot prove complete historical coverage.",
      },
      research: {
        status: "NOT_VALIDATED",
        reason:
          "Historical candle ingestion supplies evidence only and does not validate a strategy.",
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Historical candle ingestion cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason:
          "Historical candle ingestion cannot create execution authority.",
      },
    });
  }
}

interface RawCandle {
  readonly T: number;
  readonly c: string;
  readonly h: string;
  readonly i: string;
  readonly l: string;
  readonly o: string;
  readonly s: string;
  readonly t: number;
  readonly v: string;
}

function assertAdapterQueryCompatibility(
  query: AtlasResearchHistoricalCandleQuery,
): void {
  if (query.instrument.venue !== "HYPERLIQUID") {
    throw new Error(
      "Hyperliquid historical candle adapter only accepts HYPERLIQUID instruments.",
    );
  }
  if (query.instrument.marketType !== "PERPETUAL") {
    throw new Error(
      "Hyperliquid historical candle adapter only accepts perpetual instruments.",
    );
  }
}

function assertRawCandleArray(input: unknown): readonly RawCandle[] {
  if (!Array.isArray(input)) {
    throw new Error("Public historical candle response must be an array.");
  }

  return input.map((value, index) => assertRawCandle(value, index));
}

function assertRawCandle(input: unknown, index: number): RawCandle {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error(
      `Historical candle response item ${index} must be an object.`,
    );
  }
  const record = input as Record<string, unknown>;

  const rawCandle: RawCandle = {
    T: assertEpochMillis(record["T"], index, "T"),
    c: assertString(record["c"], index, "c"),
    h: assertString(record["h"], index, "h"),
    i: assertString(record["i"], index, "i"),
    l: assertString(record["l"], index, "l"),
    o: assertString(record["o"], index, "o"),
    s: assertString(record["s"], index, "s"),
    t: assertEpochMillis(record["t"], index, "t"),
    v: assertString(record["v"], index, "v"),
  };

  if (rawCandle.t >= rawCandle.T) {
    throw new Error(
      `Historical candle response item ${index} must close after it opens.`,
    );
  }

  return rawCandle;
}

function normalizeClosedCandles(input: {
  readonly query: AtlasResearchHistoricalCandleQuery;
  readonly receivedAt: string;
  readonly rawCandles: readonly RawCandle[];
}): readonly AtlasResearchHistoricalCandle[] {
  const startAt = Date.parse(input.query.startAt);
  const endAt = Date.parse(input.query.endAt);
  const receivedAt = Date.parse(input.receivedAt);
  const candles: AtlasResearchHistoricalCandle[] = [];
  const openedAtMillis = new Set<number>();

  for (const rawCandle of input.rawCandles) {
    if (rawCandle.i !== input.query.interval) {
      throw new Error(
        "Historical candle response interval does not match the query.",
      );
    }
    if (rawCandle.s !== input.query.instrument.venueSymbol) {
      throw new Error(
        "Historical candle response symbol does not match the query.",
      );
    }
    if (openedAtMillis.has(rawCandle.t)) {
      throw new Error(
        "Historical candle response contains duplicate openedAt values.",
      );
    }
    openedAtMillis.add(rawCandle.t);

    if (
      rawCandle.t < startAt ||
      rawCandle.T > endAt ||
      rawCandle.T >= receivedAt
    ) {
      continue;
    }

    candles.push({
      openedAt: new Date(rawCandle.t).toISOString(),
      closedAt: new Date(rawCandle.T).toISOString(),
      candle: {
        open: rawCandle.o,
        high: rawCandle.h,
        low: rawCandle.l,
        close: rawCandle.c,
        volume: rawCandle.v,
        interval: input.query.interval,
      },
    });
  }

  return candles.sort(
    (left, right) => Date.parse(left.openedAt) - Date.parse(right.openedAt),
  );
}

function assertEpochMillis(
  value: unknown,
  index: number,
  field: string,
): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      `Historical candle response item ${index}.${field} must be a Unix millisecond timestamp.`,
    );
  }
  return value;
}

function assertString(value: unknown, index: number, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(
      `Historical candle response item ${index}.${field} must be a non-empty string.`,
    );
  }
  return value;
}
