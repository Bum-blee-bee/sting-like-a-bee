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

const DEFAULT_API_BASE_URL = "https://www.bitstamp.net";
const MAX_PROVIDER_CANDLES_PER_SNAPSHOT = 1_000;
const PROVIDER_SOURCE_ID = "PUBLIC_SPOT_OHLC_SNAPSHOT";
const ADAPTER_VERSION = "v1";
const OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS = 15_000;

export interface ReadOnlyJsonHttpClient {
  getJson(url: string): Promise<unknown>;
}

export interface BitstampHistoricalCandleSourceOptions {
  readonly httpClient: ReadOnlyJsonHttpClient;
  readonly apiBaseUrl?: string;
  readonly now?: () => Date;
}

/**
 * Creates the only transport dependency used by this adapter. It issues a
 * public GET request and cannot accept credentials, accounts, WebSockets,
 * orders, or any execution operation.
 */
export function createPublicFetchHttpClient(
  fetchImplementation: typeof fetch = globalThis.fetch,
): ReadOnlyJsonHttpClient {
  return {
    async getJson(url: string): Promise<unknown> {
      const response = await fetchImplementation(url, {
        method: "GET",
        signal: AbortSignal.timeout(OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS),
      });
      if (!response.ok) {
        throw new Error(
          `Public Bitstamp historical candle request failed with HTTP ${response.status}.`,
        );
      }
      return response.json();
    },
  };
}

/**
 * Read-only adapter for Bitstamp's bounded public OHLC endpoint. It converts
 * provider transport data into Atlas research contracts and never stores the
 * response or exposes a market, account, risk, or execution capability.
 */
export class BitstampHistoricalCandleSource implements HistoricalCandleSource {
  private readonly apiBaseUrl: string;
  private readonly now: () => Date;

  public constructor(
    private readonly options: BitstampHistoricalCandleSourceOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
    this.now = options.now ?? (() => new Date());
  }

  public async fetchClosedCandles(
    input: AtlasResearchHistoricalCandleQuery,
  ): Promise<AtlasResearchHistoricalCandleSnapshot> {
    const query = createAtlasResearchHistoricalCandleQuery(input);
    assertAdapterQueryCompatibility(query);
    const intervalSeconds = intervalSecondsFor(query.interval);
    const requestedCandleCount = requestedCandleCountFor(
      query,
      intervalSeconds,
    );
    const response = await this.options.httpClient.getJson(
      createEndpointUrl({
        apiBaseUrl: this.apiBaseUrl,
        marketSymbol: query.instrument.venueSymbol,
        intervalSeconds,
        requestedCandleCount,
        startAt: query.startAt,
        endAt: query.endAt,
      }),
    );
    const receivedAt = this.now().toISOString();
    const rawResponse = assertRawResponse(response);
    assertProviderMarketMatchesQuery(rawResponse.market, query);
    const candles = normalizeClosedCandles({
      query,
      receivedAt,
      intervalSeconds,
      rawCandles: rawResponse.ohlc,
    });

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

interface RawBitstampOhlc {
  readonly timestamp: string;
  readonly open: string;
  readonly high: string;
  readonly low: string;
  readonly close: string;
  readonly volume: string;
}

interface RawBitstampResponse {
  readonly market: string;
  readonly ohlc: readonly RawBitstampOhlc[];
}

function assertAdapterQueryCompatibility(
  query: AtlasResearchHistoricalCandleQuery,
): void {
  if (query.instrument.venue !== "BITSTAMP") {
    throw new Error(
      "Bitstamp historical candle adapter only accepts BITSTAMP instruments.",
    );
  }
  if (query.instrument.marketType !== "SPOT") {
    throw new Error(
      "Bitstamp historical candle adapter only accepts spot instruments.",
    );
  }
  if (query.instrument.quoteAsset !== "USD") {
    throw new Error(
      "Bitstamp historical candle adapter only accepts USD-quoted instruments.",
    );
  }
  if (!/^[a-z0-9-]+$/.test(query.instrument.venueSymbol)) {
    throw new Error(
      "Bitstamp historical candle adapter requires a lowercase market symbol.",
    );
  }
}

function intervalSecondsFor(
  interval: AtlasResearchHistoricalCandleQuery["interval"],
): number {
  const secondsByInterval = {
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "1h": 3_600,
  } as const;
  return secondsByInterval[interval];
}

function requestedCandleCountFor(
  query: AtlasResearchHistoricalCandleQuery,
  intervalSeconds: number,
): number {
  const count = Math.ceil(
    (Date.parse(query.endAt) - Date.parse(query.startAt)) /
      (intervalSeconds * 1_000),
  );
  if (count > MAX_PROVIDER_CANDLES_PER_SNAPSHOT) {
    throw new Error(
      "Bitstamp historical query exceeds the documented 1000-candle snapshot limit.",
    );
  }
  return Math.max(1, count);
}

function createEndpointUrl(input: {
  readonly apiBaseUrl: string;
  readonly marketSymbol: string;
  readonly intervalSeconds: number;
  readonly requestedCandleCount: number;
  readonly startAt: string;
  readonly endAt: string;
}): string {
  const url = new URL(
    `/api/v2/ohlc/${input.marketSymbol.toLowerCase()}/`,
    input.apiBaseUrl,
  );
  url.searchParams.set("step", String(input.intervalSeconds));
  url.searchParams.set("limit", String(input.requestedCandleCount));
  url.searchParams.set(
    "start",
    String(Math.floor(Date.parse(input.startAt) / 1_000)),
  );
  url.searchParams.set(
    "end",
    String(Math.floor(Date.parse(input.endAt) / 1_000)),
  );
  url.searchParams.set("exclude_current_candle", "true");
  return url.toString();
}

function assertRawResponse(input: unknown): RawBitstampResponse {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Bitstamp OHLC response must be an object.");
  }
  const data = (input as Record<string, unknown>)["data"];
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Bitstamp OHLC response data must be an object.");
  }
  const record = data as Record<string, unknown>;
  const market = assertString(record["pair"] ?? record["market"], "data.pair");
  const ohlc = record["ohlc"];
  if (!Array.isArray(ohlc)) {
    throw new Error("Bitstamp OHLC response data.ohlc must be an array.");
  }
  if (ohlc.length > MAX_PROVIDER_CANDLES_PER_SNAPSHOT) {
    throw new Error(
      "Public Bitstamp historical candle response exceeds the documented snapshot limit.",
    );
  }
  return { market, ohlc: ohlc.map(assertRawCandle) };
}

function assertRawCandle(input: unknown, index: number): RawBitstampOhlc {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error(`Bitstamp OHLC response item ${index} must be an object.`);
  }
  const record = input as Record<string, unknown>;
  const timestamp = assertString(record["timestamp"], `${index}.timestamp`);
  if (!/^\d+$/.test(timestamp)) {
    throw new Error(
      `Bitstamp OHLC response item ${index}.timestamp must be seconds.`,
    );
  }
  if (!Number.isSafeInteger(Number(timestamp))) {
    throw new Error(
      `Bitstamp OHLC response item ${index}.timestamp must be a safe Unix timestamp.`,
    );
  }
  return {
    timestamp,
    open: assertDecimalString(record["open"], index, "open"),
    high: assertDecimalString(record["high"], index, "high"),
    low: assertDecimalString(record["low"], index, "low"),
    close: assertDecimalString(record["close"], index, "close"),
    volume: assertDecimalString(record["volume"], index, "volume"),
  };
}

function assertProviderMarketMatchesQuery(
  providerMarket: string,
  query: AtlasResearchHistoricalCandleQuery,
): void {
  const normalizedProviderMarket = providerMarket
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
  if (normalizedProviderMarket !== query.instrument.venueSymbol.toLowerCase()) {
    throw new Error(
      "Bitstamp OHLC response market does not match the query symbol.",
    );
  }
}

function normalizeClosedCandles(input: {
  readonly query: AtlasResearchHistoricalCandleQuery;
  readonly receivedAt: string;
  readonly intervalSeconds: number;
  readonly rawCandles: readonly RawBitstampOhlc[];
}): readonly AtlasResearchHistoricalCandle[] {
  const startAt = Date.parse(input.query.startAt);
  const endAt = Date.parse(input.query.endAt);
  const receivedAt = Date.parse(input.receivedAt);
  const openedAtMillis = new Set<number>();
  const intervalMilliseconds = input.intervalSeconds * 1_000;
  const candles: AtlasResearchHistoricalCandle[] = [];

  for (const rawCandle of input.rawCandles) {
    const openedAtMillisValue = Number(rawCandle.timestamp) * 1_000;
    const closedAtMillis = openedAtMillisValue + intervalMilliseconds - 1;
    if (openedAtMillis.has(openedAtMillisValue)) {
      throw new Error(
        "Bitstamp OHLC response contains duplicate openedAt values.",
      );
    }
    openedAtMillis.add(openedAtMillisValue);
    if (
      openedAtMillisValue < startAt ||
      closedAtMillis > endAt ||
      closedAtMillis >= receivedAt
    ) {
      continue;
    }
    candles.push({
      openedAt: new Date(openedAtMillisValue).toISOString(),
      closedAt: new Date(closedAtMillis).toISOString(),
      candle: {
        open: rawCandle.open,
        high: rawCandle.high,
        low: rawCandle.low,
        close: rawCandle.close,
        volume: rawCandle.volume,
        interval: input.query.interval,
      },
    });
  }

  return candles.sort(
    (left, right) => Date.parse(left.openedAt) - Date.parse(right.openedAt),
  );
}

function assertString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(
      `Bitstamp OHLC response ${fieldName} must be a non-empty string.`,
    );
  }
  return value;
}

function assertDecimalString(
  value: unknown,
  index: number,
  field: string,
): string {
  const result = assertString(value, `${index}.${field}`);
  if (!/^-?\d+(\.\d+)?$/.test(result)) {
    throw new Error(
      `Bitstamp OHLC response item ${index}.${field} must be a decimal string.`,
    );
  }
  return result;
}
