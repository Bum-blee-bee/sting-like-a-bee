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

const DEFAULT_API_BASE_URL = "https://fapi.binance.com";
const MAX_PROVIDER_CANDLES_PER_SNAPSHOT = 1_500;
const PROVIDER_SOURCE_ID = "PUBLIC_USDSM_PERPETUAL_KLINE_SNAPSHOT";
const ADAPTER_VERSION = "v1";

export interface ReadOnlyJsonHttpClient {
  getJson(url: string): Promise<unknown>;
}

export interface BinanceUsdsmHistoricalCandleSourceOptions {
  readonly httpClient: ReadOnlyJsonHttpClient;
  readonly apiBaseUrl?: string;
  readonly now?: () => Date;
}

/**
 * The adapter can issue only unauthenticated public market-data reads. It has
 * no credential, account, trading, order, or execution capability.
 */
export function createPublicFetchHttpClient(
  fetchImplementation: typeof fetch = globalThis.fetch,
): ReadOnlyJsonHttpClient {
  return {
    async getJson(url: string): Promise<unknown> {
      const response = await fetchImplementation(url, { method: "GET" });
      if (!response.ok) {
        throw new Error(
          `Public Binance USDⓈ-M historical candle request failed with HTTP ${response.status}.`,
        );
      }
      return response.json();
    },
  };
}

/**
 * Read-only adapter for Binance USDⓈ-M perpetual Kline data. It normalizes a
 * bounded public response into evidence contracts and deliberately cannot
 * receive an account identifier or create an order.
 */
export class BinanceUsdsmHistoricalCandleSource implements HistoricalCandleSource {
  private readonly apiBaseUrl: string;
  private readonly now: () => Date;

  public constructor(
    private readonly options: BinanceUsdsmHistoricalCandleSourceOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
    this.now = options.now ?? (() => new Date());
  }

  public async fetchClosedCandles(
    input: AtlasResearchHistoricalCandleQuery,
  ): Promise<AtlasResearchHistoricalCandleSnapshot> {
    const query = createAtlasResearchHistoricalCandleQuery(input);
    assertAdapterQueryCompatibility(query);
    const response = await this.options.httpClient.getJson(
      createEndpointUrl({ apiBaseUrl: this.apiBaseUrl, query }),
    );
    const receivedAt = this.now().toISOString();
    const rawCandles = assertRawCandleArray(response);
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

type RawKline = readonly [
  number,
  string,
  string,
  string,
  string,
  string,
  number,
  ...unknown[],
];

function assertAdapterQueryCompatibility(
  query: AtlasResearchHistoricalCandleQuery,
): void {
  if (query.instrument.venue !== "BINANCE_USDSM") {
    throw new Error(
      "Binance USDⓈ-M historical candle adapter only accepts BINANCE_USDSM instruments.",
    );
  }
  if (query.instrument.marketType !== "PERPETUAL") {
    throw new Error(
      "Binance USDⓈ-M historical candle adapter only accepts perpetual instruments.",
    );
  }
  if (query.instrument.quoteAsset !== "USDT") {
    throw new Error(
      "Binance USDⓈ-M historical candle adapter only accepts USDT-quoted instruments.",
    );
  }
  if (!/^[A-Z0-9]{4,30}$/.test(query.instrument.venueSymbol)) {
    throw new Error(
      "Binance USDⓈ-M historical candle adapter requires an uppercase symbol.",
    );
  }
}

function createEndpointUrl(input: {
  readonly apiBaseUrl: string;
  readonly query: AtlasResearchHistoricalCandleQuery;
}): string {
  const intervalMilliseconds = intervalMillisecondsFor(input.query.interval);
  const requestedCandleCount = Math.ceil(
    (Date.parse(input.query.endAt) - Date.parse(input.query.startAt)) /
      intervalMilliseconds,
  );
  if (requestedCandleCount > MAX_PROVIDER_CANDLES_PER_SNAPSHOT) {
    throw new Error(
      "Binance USDⓈ-M historical query exceeds the 1500-candle snapshot limit.",
    );
  }
  const url = new URL("/fapi/v1/klines", input.apiBaseUrl);
  url.searchParams.set("symbol", input.query.instrument.venueSymbol);
  url.searchParams.set("interval", input.query.interval);
  url.searchParams.set("startTime", String(Date.parse(input.query.startAt)));
  url.searchParams.set("endTime", String(Date.parse(input.query.endAt)));
  url.searchParams.set("limit", String(Math.max(1, requestedCandleCount)));
  return url.toString();
}

function intervalMillisecondsFor(
  interval: AtlasResearchHistoricalCandleQuery["interval"],
): number {
  return { "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000 }[
    interval
  ];
}

function assertRawCandleArray(input: unknown): readonly RawKline[] {
  if (!Array.isArray(input)) {
    throw new Error("Binance USDⓈ-M Kline response must be an array.");
  }
  if (input.length > MAX_PROVIDER_CANDLES_PER_SNAPSHOT) {
    throw new Error(
      "Public Binance USDⓈ-M historical candle response exceeds the snapshot limit.",
    );
  }
  return input.map((item, index) => assertRawKline(item, index));
}

function assertRawKline(input: unknown, index: number): RawKline {
  if (!Array.isArray(input) || input.length < 7) {
    throw new Error(`Binance USDⓈ-M Kline item ${index} must be an array.`);
  }
  const [openedAt, open, high, low, close, volume, closedAt] = input;
  if (!Number.isSafeInteger(openedAt) || openedAt < 0) {
    throw new Error(
      `Binance USDⓈ-M Kline item ${index} has an invalid open time.`,
    );
  }
  if (!Number.isSafeInteger(closedAt) || closedAt <= openedAt) {
    throw new Error(
      `Binance USDⓈ-M Kline item ${index} has an invalid close time.`,
    );
  }
  for (const [label, value] of [
    ["open", open],
    ["high", high],
    ["low", low],
    ["close", close],
    ["volume", volume],
  ] as const) {
    if (typeof value !== "string" || !/^-?\d+(\.\d+)?$/.test(value)) {
      throw new Error(
        `Binance USDⓈ-M Kline item ${index}.${label} must be a decimal string.`,
      );
    }
  }
  return [openedAt, open, high, low, close, volume, closedAt];
}

function normalizeClosedCandles(input: {
  readonly query: AtlasResearchHistoricalCandleQuery;
  readonly receivedAt: string;
  readonly rawCandles: readonly RawKline[];
}): readonly AtlasResearchHistoricalCandle[] {
  const startAt = Date.parse(input.query.startAt);
  const endAt = Date.parse(input.query.endAt);
  const receivedAt = Date.parse(input.receivedAt);
  const openedAtValues = new Set<number>();
  const candles: AtlasResearchHistoricalCandle[] = [];
  for (const [
    openedAt,
    open,
    high,
    low,
    close,
    volume,
    closedAt,
  ] of input.rawCandles) {
    if (openedAtValues.has(openedAt)) {
      throw new Error(
        "Binance USDⓈ-M Kline response contains duplicate openedAt values.",
      );
    }
    openedAtValues.add(openedAt);
    if (openedAt < startAt || closedAt > endAt || closedAt >= receivedAt) {
      continue;
    }
    candles.push({
      openedAt: new Date(openedAt).toISOString(),
      closedAt: new Date(closedAt).toISOString(),
      candle: {
        open,
        high,
        low,
        close,
        volume,
        interval: input.query.interval,
      },
    });
  }
  return candles.sort(
    (left, right) => Date.parse(left.openedAt) - Date.parse(right.openedAt),
  );
}
