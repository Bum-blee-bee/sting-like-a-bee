import { createHash } from "node:crypto";

import {
  createCoinMarketCapMarketContextSnapshotComparison,
  type CoinMarketCapMarketContextSnapshotComparison,
} from "./coinmarketcap-market-context-snapshot-comparison.js";

const DEFAULT_API_BASE_URL = "https://pro-api.coinmarketcap.com";
const DEFAULT_CACHE_TTL_MILLISECONDS = 30 * 60 * 1_000;
const USD_CURRENCY_ID = 2781;
const TOP_LISTING_LIMIT = 100;
const MAXIMUM_SESSION_SNAPSHOTS = 12;
const TRANSIENT_REQUEST_RETRY_DELAY_MILLISECONDS = 200;
const MAXIMUM_HTTP_REQUEST_ATTEMPTS = 2;
const OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS = 12_000;

const TRACKED_ASSETS = [
  { cmcId: 1, symbol: "BTC", name: "Bitcoin" },
  { cmcId: 1027, symbol: "ETH", name: "Ethereum" },
  { cmcId: 5426, symbol: "SOL", name: "Solana" },
] as const;

export const COINMARKETCAP_MARKET_CONTEXT_CONTRACT_VERSION = "v1";

export interface CoinMarketCapJsonHttpClient {
  getJson(
    url: string,
    headers: Readonly<Record<string, string>>,
  ): Promise<unknown>;
}

export interface CoinMarketCapMarketContextSourceOptions {
  readonly httpClient: CoinMarketCapJsonHttpClient;
  readonly apiBaseUrl?: string;
  /**
   * Optional server-side Pro API key. It is never included in a context,
   * error, log, or browser response. When absent the official keyless public
   * API is used with the same response envelope.
   */
  readonly proApiCredential?: string;
  /**
   * Declares whether this fetch is a non-submission local preview or an
   * authenticated evidence capture. The authenticated profile requires a
   * server-side Pro credential and is the only profile suitable for a CMC API
   * hackathon demonstration.
   */
  readonly evidenceProfile?: CoinMarketCapMarketContextEvidenceProfile;
  readonly now?: () => Date;
  readonly cacheTtlMilliseconds?: number;
}

export type CoinMarketCapMarketContextAccess =
  "KEYLESS_PUBLIC_API" | "SERVER_SIDE_PRO_API_KEY";

export type CoinMarketCapMarketContextEvidenceProfile =
  "LOCAL_PREVIEW" | "AUTHENTICATED_CMC_EVIDENCE";

export interface CoinMarketCapMarketContext {
  readonly kind: "atlas.coinmarketcap-market-context";
  readonly schemaVersion: typeof COINMARKETCAP_MARKET_CONTEXT_CONTRACT_VERSION;
  readonly mode: "MARKET_CONTEXT";
  readonly contextId: "coinmarketcap-market-canvas-btc-eth-sol-usd";
  readonly source: {
    readonly provider: "COINMARKETCAP";
    readonly access: CoinMarketCapMarketContextAccess;
    readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
    readonly endpoints: readonly string[];
    readonly responseStatusTimestamp: string;
  };
  readonly assets: readonly CoinMarketCapAssetContext[];
  readonly globalMarket: CoinMarketCapGlobalMarketContext;
  readonly marketMood: CoinMarketCapMarketMoodContext;
  readonly benchmark: CoinMarketCapBenchmarkContext;
  readonly altcoinSeason: CoinMarketCapAltcoinSeasonContext;
  readonly breadth: CoinMarketCapTopListingBreadth;
  readonly evidence: CoinMarketCapMarketContextEvidence;
  readonly cache: {
    readonly state: "FRESH_FETCH" | "CACHED";
    readonly sourceRetrievedAt: string;
    readonly deliveredAt: string;
    readonly expiresAt: string;
    readonly ttlSeconds: number;
  };
  readonly boundaries: {
    readonly historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES";
    readonly use: "FACTS_REQUIRE_HUMAN_REVIEW";
    readonly risk: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
}

export interface CoinMarketCapMarketContextEvidence {
  readonly state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW";
  readonly retention: "TRANSIENT_UNLESS_EXPLICITLY_RETAINED_ELSEWHERE";
  readonly contentDigest: string;
  readonly facts: readonly CoinMarketCapMarketContextFact[];
}

export interface CoinMarketCapMarketContextFact {
  readonly factId: string;
  readonly kind:
    | "ASSET_QUOTE"
    | "GLOBAL_MARKET_METRICS"
    | "MARKET_MOOD"
    | "MARKET_BENCHMARK"
    | "ALTCOIN_SEASON"
    | "TOP_100_NON_STABLECOIN_BREADTH";
  readonly endpoint: string;
  readonly observedAt: string;
}

export interface CoinMarketCapAssetContext {
  readonly cmcId: number;
  readonly symbol: "BTC" | "ETH" | "SOL";
  readonly name: string;
  readonly rank: number;
  readonly quote: {
    readonly currency: "USD";
    readonly price: number;
    readonly marketCap: number;
    readonly volume24h: number;
    readonly percentChange1h: number;
    readonly percentChange24h: number;
    readonly percentChange7d: number;
    readonly lastUpdated: string;
  };
}

export interface CoinMarketCapGlobalMarketContext {
  readonly totalMarketCap: number;
  readonly totalVolume24h: number;
  readonly altcoinMarketCap: number;
  readonly btcDominancePercent: number;
  readonly activeCryptocurrencies: number;
  readonly activeExchanges: number;
  readonly lastUpdated: string;
}

export interface CoinMarketCapMarketMoodContext {
  readonly fearAndGreedValue: number;
  readonly classification: string;
  readonly updatedAt: string;
}

export interface CoinMarketCapBenchmarkContext {
  readonly index: "CMC100";
  readonly value: number;
  readonly percentChange24h: number;
  readonly lastUpdated: string;
  readonly nextUpdate: string;
  readonly constituentCount: number;
}

export interface CoinMarketCapAltcoinSeasonContext {
  readonly indexValue: number;
  readonly altcoinMarketCap: number;
  readonly snapshotTime: string;
  readonly yearlyHigh: number;
  readonly yearlyLow: number;
}

export interface CoinMarketCapTopListingBreadth {
  /** Fixed CMC-ranked universe, not a complete market census. */
  readonly sourceUniverse: "CMC_TOP_100_BY_MARKET_CAP";
  readonly requestedAssetCount: number;
  readonly returnedAssetCount: number;
  readonly excludedStablecoinCount: number;
  readonly eligibleNonStablecoinCount: number;
  readonly advancing24hCount: number;
  readonly declining24hCount: number;
  readonly unchanged24hCount: number;
  readonly equalWeightedAverageChange24h: number;
  readonly lastUpdated: string;
}

/**
 * Creates the sole transport used by this adapter. Requests are GET-only and
 * cannot access accounts, place orders, persist data, or expose credentials.
 */
export function createCoinMarketCapFetchHttpClient(
  fetchImplementation: typeof fetch = globalThis.fetch,
): CoinMarketCapJsonHttpClient {
  return {
    async getJson(
      url: string,
      headers: Readonly<Record<string, string>>,
    ): Promise<unknown> {
      for (
        let attempt = 1;
        attempt <= MAXIMUM_HTTP_REQUEST_ATTEMPTS;
        attempt += 1
      ) {
        let response: Response;
        try {
          response = await fetchImplementation(url, {
            method: "GET",
            headers,
            signal: AbortSignal.timeout(OUTBOUND_REQUEST_TIMEOUT_MILLISECONDS),
          });
        } catch (error) {
          if (attempt === MAXIMUM_HTTP_REQUEST_ATTEMPTS) {
            throw error;
          }
          await delayTransientRequestRetry();
          continue;
        }
        if (response.ok) {
          return response.json();
        }
        if (
          !isTransientCoinMarketCapStatus(response.status) ||
          attempt === MAXIMUM_HTTP_REQUEST_ATTEMPTS
        ) {
          throw new Error(
            `CoinMarketCap market-context request failed with HTTP ${response.status}.`,
          );
        }
        await delayTransientRequestRetry();
      }
      throw new Error(
        "CoinMarketCap market-context request could not be completed.",
      );
    },
  };
}

function isTransientCoinMarketCapStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

function delayTransientRequestRetry(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, TRANSIENT_REQUEST_RETRY_DELAY_MILLISECONDS);
  });
}

/**
 * Normalizes six documented CoinMarketCap endpoints into one evidence-first
 * market canvas. It emits source-timestamped facts and a deterministic digest
 * for human review; it intentionally contains no historical-candle input,
 * provider comparison, research verdict, risk approval, or execution path.
 */
export class CoinMarketCapMarketContextSource {
  private readonly apiBaseUrl: string;
  private readonly now: () => Date;
  private readonly cacheTtlMilliseconds: number;
  private readonly access: CoinMarketCapMarketContextAccess;
  private readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
  private readonly proApiCredential: string | undefined;
  private cache: CachedContext | undefined;
  private loading: Promise<CoinMarketCapMarketContext> | undefined;
  private readonly sessionSnapshots: CoinMarketCapMarketContext[] = [];

  public constructor(
    private readonly options: CoinMarketCapMarketContextSourceOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
    this.now = options.now ?? (() => new Date());
    this.cacheTtlMilliseconds =
      options.cacheTtlMilliseconds ?? DEFAULT_CACHE_TTL_MILLISECONDS;
    if (
      !Number.isSafeInteger(this.cacheTtlMilliseconds) ||
      this.cacheTtlMilliseconds <= 0
    ) {
      throw new Error(
        "CoinMarketCap market-context cache TTL must be a positive integer.",
      );
    }
    const normalizedProApiCredential = options.proApiCredential?.trim();
    this.proApiCredential =
      normalizedProApiCredential === ""
        ? undefined
        : normalizedProApiCredential;
    this.access =
      this.proApiCredential === undefined
        ? "KEYLESS_PUBLIC_API"
        : "SERVER_SIDE_PRO_API_KEY";
    this.evidenceProfile =
      options.evidenceProfile ??
      (this.proApiCredential === undefined
        ? "LOCAL_PREVIEW"
        : "AUTHENTICATED_CMC_EVIDENCE");
    if (
      this.evidenceProfile !== "LOCAL_PREVIEW" &&
      this.evidenceProfile !== "AUTHENTICATED_CMC_EVIDENCE"
    ) {
      throw new Error("CoinMarketCap evidence profile is invalid.");
    }
    if (
      this.evidenceProfile === "AUTHENTICATED_CMC_EVIDENCE" &&
      this.proApiCredential === undefined
    ) {
      throw new Error(
        "An authenticated CoinMarketCap evidence profile requires a server-side Pro credential.",
      );
    }
    if (
      this.evidenceProfile === "LOCAL_PREVIEW" &&
      this.proApiCredential !== undefined
    ) {
      throw new Error(
        "A local CoinMarketCap preview cannot use a server-side Pro credential.",
      );
    }
  }

  public async fetchLatestMarketContext(): Promise<CoinMarketCapMarketContext> {
    const deliveredAt = this.now();
    if (
      this.cache !== undefined &&
      deliveredAt.getTime() < this.cache.expiresAt.getTime()
    ) {
      return withDelivery(
        this.cache.context,
        "CACHED",
        deliveredAt,
        this.cache.expiresAt,
      );
    }

    if (this.loading !== undefined) {
      return this.loading;
    }

    const loading = this.fetchAndCache();
    this.loading = loading;
    try {
      return await loading;
    } finally {
      if (this.loading === loading) {
        this.loading = undefined;
      }
    }
  }

  /**
   * Returns a comparison between the two latest genuine packets fetched by
   * this running server. It reads only retained in-memory facts and cannot
   * trigger a provider request or reconstruct a historical market state.
   */
  public getSessionSnapshotComparison():
    CoinMarketCapMarketContextSnapshotComparison | undefined {
    const latest = this.sessionSnapshots.at(-1);
    if (latest === undefined) {
      return undefined;
    }
    const reference = this.sessionSnapshots.at(-2);
    return createCoinMarketCapMarketContextSnapshotComparison({
      latest,
      ...(reference === undefined ? {} : { reference }),
      retainedSnapshotCount: this.sessionSnapshots.length,
    });
  }

  private async fetchAndCache(): Promise<CoinMarketCapMarketContext> {
    const [
      assetPayload,
      globalPayload,
      moodPayload,
      benchmarkPayload,
      seasonPayload,
      listingPayload,
    ] = await Promise.all([
      this.request("/v3/cryptocurrency/quotes/latest", {
        id: TRACKED_ASSETS.map((asset) => String(asset.cmcId)).join(","),
        convert: "USD",
      }),
      this.request("/v1/global-metrics/quotes/latest", { convert: "USD" }),
      this.request("/v3/fear-and-greed/latest"),
      this.request("/v3/index/cmc100-latest"),
      this.request("/v1/altcoin-season-index/latest"),
      this.request("/v3/cryptocurrency/listings/latest", {
        start: "1",
        limit: String(TOP_LISTING_LIMIT),
        convert: "USD",
      }),
    ]);

    const sourceRetrievedAt = this.now();
    const parsedAssets = parseAssetQuotes(assetPayload);
    const globalMarket = parseGlobalMarket(globalPayload);
    const marketMood = parseMarketMood(moodPayload);
    const benchmark = parseBenchmark(benchmarkPayload);
    const altcoinSeason = parseAltcoinSeason(seasonPayload);
    const breadth = parseTopListingBreadth(listingPayload);
    const statusTimestamp = statusTimestampFrom(assetPayload);
    const expiresAt = new Date(
      sourceRetrievedAt.getTime() + this.cacheTtlMilliseconds,
    );

    const contextFacts: Omit<CoinMarketCapMarketContext, "cache" | "evidence"> =
      {
        kind: "atlas.coinmarketcap-market-context",
        schemaVersion: COINMARKETCAP_MARKET_CONTEXT_CONTRACT_VERSION,
        mode: "MARKET_CONTEXT",
        contextId: "coinmarketcap-market-canvas-btc-eth-sol-usd",
        source: {
          provider: "COINMARKETCAP",
          access: this.access,
          evidenceProfile: this.evidenceProfile,
          endpoints: [
            "/v3/cryptocurrency/quotes/latest",
            "/v1/global-metrics/quotes/latest",
            "/v3/fear-and-greed/latest",
            "/v3/index/cmc100-latest",
            "/v1/altcoin-season-index/latest",
            "/v3/cryptocurrency/listings/latest",
          ],
          responseStatusTimestamp: statusTimestamp,
        },
        assets: parsedAssets,
        globalMarket,
        marketMood,
        benchmark,
        altcoinSeason,
        breadth,
        boundaries: {
          historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
          use: "FACTS_REQUIRE_HUMAN_REVIEW",
          risk: "NOT_EVALUATED",
          execution: "UNAVAILABLE",
        },
      };
    const contextWithoutCache: Omit<CoinMarketCapMarketContext, "cache"> = {
      ...contextFacts,
      evidence: {
        state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
        retention: "TRANSIENT_UNLESS_EXPLICITLY_RETAINED_ELSEWHERE",
        contentDigest: createCoinMarketCapMarketContextDigest(contextFacts),
        facts: createEvidenceFacts(contextFacts),
      },
    };
    const context = withDelivery(
      contextWithoutCache,
      "FRESH_FETCH",
      sourceRetrievedAt,
      expiresAt,
      this.cacheTtlMilliseconds,
    );
    this.cache = { context, expiresAt };
    this.retainSessionSnapshot(context);
    return context;
  }

  private retainSessionSnapshot(context: CoinMarketCapMarketContext): void {
    this.sessionSnapshots.push(context);
    if (this.sessionSnapshots.length > MAXIMUM_SESSION_SNAPSHOTS) {
      this.sessionSnapshots.splice(
        0,
        this.sessionSnapshots.length - MAXIMUM_SESSION_SNAPSHOTS,
      );
    }
  }

  private async request(
    path: string,
    query: Readonly<Record<string, string>> = {},
  ): Promise<unknown> {
    const root = `${this.apiBaseUrl.replace(/\/$/, "")}${
      this.access === "KEYLESS_PUBLIC_API" ? "/public-api" : ""
    }`;
    const url = new URL(`${root}${path}`);
    for (const [name, value] of Object.entries(query)) {
      url.searchParams.set(name, value);
    }
    return this.options.httpClient.getJson(url.toString(), this.headers());
  }

  private headers(): Readonly<Record<string, string>> {
    if (this.proApiCredential === undefined) {
      return { accept: "application/json" };
    }
    return {
      accept: "application/json",
      "X-CMC_PRO_API_KEY": this.proApiCredential,
    };
  }
}

interface CachedContext {
  readonly context: CoinMarketCapMarketContext;
  readonly expiresAt: Date;
}

interface RawQuote {
  readonly id: number;
  readonly symbol: string;
  readonly name: string;
  readonly cmc_rank: number;
  readonly quote: readonly RawUsdQuote[];
}

interface RawUsdQuote {
  readonly id: number;
  readonly symbol: string;
  readonly price: number;
  readonly volume_24h: number;
  readonly percent_change_1h: number;
  readonly percent_change_24h: number;
  readonly percent_change_7d: number;
  readonly market_cap: number;
  readonly last_updated: string;
}

function withDelivery(
  context:
    Omit<CoinMarketCapMarketContext, "cache"> | CoinMarketCapMarketContext,
  state: CoinMarketCapMarketContext["cache"]["state"],
  deliveredAt: Date,
  expiresAt: Date,
  ttlMilliseconds = DEFAULT_CACHE_TTL_MILLISECONDS,
): CoinMarketCapMarketContext {
  const { cache: _cache, ...withoutCache } =
    context as CoinMarketCapMarketContext;
  return {
    ...withoutCache,
    cache: {
      state,
      sourceRetrievedAt:
        "cache" in context
          ? context.cache.sourceRetrievedAt
          : deliveredAt.toISOString(),
      deliveredAt: deliveredAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      ttlSeconds: Math.floor(ttlMilliseconds / 1_000),
    },
  };
}

/**
 * Hashes normalized source facts only. Delivery time and cache state are
 * deliberately excluded so repeated delivery of the same evidence verifies
 * identically.
 */
export function createCoinMarketCapMarketContextDigest(
  input: Omit<CoinMarketCapMarketContext, "cache" | "evidence">,
): string {
  return createHash("sha256").update(stableJson(input)).digest("hex");
}

function createEvidenceFacts(
  context: Omit<CoinMarketCapMarketContext, "cache" | "evidence">,
): readonly CoinMarketCapMarketContextFact[] {
  return [
    ...context.assets.map((asset) => ({
      factId: `coinmarketcap-asset-quote-${asset.symbol.toLowerCase()}-usd`,
      kind: "ASSET_QUOTE" as const,
      endpoint: "/v3/cryptocurrency/quotes/latest",
      observedAt: asset.quote.lastUpdated,
    })),
    {
      factId: "coinmarketcap-global-market-metrics-usd",
      kind: "GLOBAL_MARKET_METRICS" as const,
      endpoint: "/v1/global-metrics/quotes/latest",
      observedAt: context.globalMarket.lastUpdated,
    },
    {
      factId: "coinmarketcap-fear-and-greed-latest",
      kind: "MARKET_MOOD" as const,
      endpoint: "/v3/fear-and-greed/latest",
      observedAt: context.marketMood.updatedAt,
    },
    {
      factId: "coinmarketcap-cmc100-latest",
      kind: "MARKET_BENCHMARK" as const,
      endpoint: "/v3/index/cmc100-latest",
      observedAt: context.benchmark.lastUpdated,
    },
    {
      factId: "coinmarketcap-altcoin-season-latest",
      kind: "ALTCOIN_SEASON" as const,
      endpoint: "/v1/altcoin-season-index/latest",
      observedAt: context.altcoinSeason.snapshotTime,
    },
    {
      factId: "coinmarketcap-top-100-non-stablecoin-breadth",
      kind: "TOP_100_NON_STABLECOIN_BREADTH" as const,
      endpoint: "/v3/cryptocurrency/listings/latest",
      observedAt: context.breadth.lastUpdated,
    },
  ];
}

function parseAssetQuotes(
  input: unknown,
): readonly CoinMarketCapAssetContext[] {
  const payload = assertPayload(input, "cryptocurrency quotes");
  const data = assertArray(
    payload.data,
    "CoinMarketCap cryptocurrency quotes data",
  );
  const rawQuotes = data.map((item, index) => parseRawQuote(item, index));

  return TRACKED_ASSETS.map((expected) => {
    const asset = rawQuotes.find(
      (candidate) => candidate.id === expected.cmcId,
    );
    if (asset === undefined) {
      throw new Error(
        `CoinMarketCap cryptocurrency quotes response is missing ${expected.symbol}.`,
      );
    }
    if (asset.symbol !== expected.symbol) {
      throw new Error(
        "CoinMarketCap cryptocurrency quote symbol does not match its fixed asset ID.",
      );
    }
    const usd = asset.quote.find(
      (candidate) =>
        candidate.id === USD_CURRENCY_ID && candidate.symbol === "USD",
    );
    if (usd === undefined) {
      throw new Error(
        "CoinMarketCap cryptocurrency quote response is missing USD data.",
      );
    }
    return {
      cmcId: asset.id,
      symbol: expected.symbol,
      name: asset.name,
      rank: asset.cmc_rank,
      quote: {
        currency: "USD",
        price: usd.price,
        marketCap: usd.market_cap,
        volume24h: usd.volume_24h,
        percentChange1h: usd.percent_change_1h,
        percentChange24h: usd.percent_change_24h,
        percentChange7d: usd.percent_change_7d,
        lastUpdated: usd.last_updated,
      },
    };
  });
}

function parseGlobalMarket(input: unknown): CoinMarketCapGlobalMarketContext {
  const payload = assertPayload(input, "global metrics");
  const data = assertRecord(payload.data, "CoinMarketCap global metrics data");
  const quote = assertRecord(data.quote, "CoinMarketCap global metrics quote");
  const usd = assertRecord(quote.USD, "CoinMarketCap global metrics USD quote");
  return {
    totalMarketCap: assertFiniteNumber(
      usd.total_market_cap,
      "global total_market_cap",
    ),
    totalVolume24h: assertFiniteNumber(
      usd.total_volume_24h,
      "global total_volume_24h",
    ),
    altcoinMarketCap: assertFiniteNumber(
      usd.altcoin_market_cap,
      "global altcoin_market_cap",
    ),
    btcDominancePercent: assertFiniteNumber(
      data.btc_dominance,
      "global btc_dominance",
    ),
    activeCryptocurrencies: assertNonNegativeInteger(
      data.active_cryptocurrencies,
      "global active_cryptocurrencies",
    ),
    activeExchanges: assertNonNegativeInteger(
      data.active_exchanges,
      "global active_exchanges",
    ),
    lastUpdated: assertTimestamp(data.last_updated, "global last_updated"),
  };
}

function parseMarketMood(input: unknown): CoinMarketCapMarketMoodContext {
  const payload = assertPayload(input, "fear and greed");
  const data = assertRecord(payload.data, "CoinMarketCap fear and greed data");
  const value = assertFiniteNumber(data.value, "fear and greed value");
  if (value < 0 || value > 100) {
    throw new Error(
      "CoinMarketCap fear and greed value must be between 0 and 100.",
    );
  }
  return {
    fearAndGreedValue: value,
    classification: assertNonEmptyString(
      data.value_classification,
      "fear and greed value_classification",
    ),
    updatedAt: assertTimestamp(data.update_time, "fear and greed update_time"),
  };
}

function parseBenchmark(input: unknown): CoinMarketCapBenchmarkContext {
  const payload = assertPayload(input, "CMC100 index");
  const data = assertRecord(payload.data, "CoinMarketCap CMC100 index data");
  const constituents = assertArray(
    data.constituents,
    "CoinMarketCap CMC100 constituents",
  );
  return {
    index: "CMC100",
    value: assertFiniteNumber(data.value, "CMC100 value"),
    percentChange24h: assertFiniteNumber(
      data.value_24h_percentage_change,
      "CMC100 value_24h_percentage_change",
    ),
    lastUpdated: assertTimestamp(data.last_update, "CMC100 last_update"),
    nextUpdate: assertTimestamp(data.next_update, "CMC100 next_update"),
    constituentCount: constituents.length,
  };
}

function parseAltcoinSeason(input: unknown): CoinMarketCapAltcoinSeasonContext {
  const payload = assertPayload(input, "altcoin season");
  const data = assertRecord(payload.data, "CoinMarketCap altcoin season data");
  const indexValue = assertFiniteNumber(data.altcoin_index, "altcoin_index");
  if (indexValue < 0 || indexValue > 100) {
    throw new Error("CoinMarketCap altcoin index must be between 0 and 100.");
  }
  return {
    indexValue,
    altcoinMarketCap: assertFiniteNumber(
      data.altcoin_marketcap,
      "altcoin_marketcap",
    ),
    snapshotTime: assertTimestamp(
      data.snapshot_time,
      "altcoin season snapshot_time",
    ),
    yearlyHigh: assertFiniteNumber(
      data.yearly_high,
      "altcoin season yearly_high",
    ),
    yearlyLow: assertFiniteNumber(data.yearly_low, "altcoin season yearly_low"),
  };
}

function parseTopListingBreadth(
  input: unknown,
): CoinMarketCapTopListingBreadth {
  const payload = assertPayload(input, "cryptocurrency listings");
  const data = assertArray(
    payload.data,
    "CoinMarketCap cryptocurrency listings data",
  );
  if (data.length > TOP_LISTING_LIMIT) {
    throw new Error(
      "CoinMarketCap top-listing response exceeds the fixed 100-asset universe.",
    );
  }
  const entries = data.map((item, index) => parseListing(item, index));
  const eligible = entries.filter((entry) => !entry.isStablecoin);
  if (eligible.length === 0) {
    throw new Error(
      "CoinMarketCap top-listing response contains no eligible non-stablecoin assets.",
    );
  }

  let advancing24hCount = 0;
  let declining24hCount = 0;
  let unchanged24hCount = 0;
  let totalChange24h = 0;
  let latestMillis = 0;
  for (const entry of eligible) {
    totalChange24h += entry.percentChange24h;
    if (entry.percentChange24h > 0) {
      advancing24hCount += 1;
    } else if (entry.percentChange24h < 0) {
      declining24hCount += 1;
    } else {
      unchanged24hCount += 1;
    }
    latestMillis = Math.max(latestMillis, Date.parse(entry.lastUpdated));
  }

  return {
    sourceUniverse: "CMC_TOP_100_BY_MARKET_CAP",
    requestedAssetCount: TOP_LISTING_LIMIT,
    returnedAssetCount: entries.length,
    excludedStablecoinCount: entries.length - eligible.length,
    eligibleNonStablecoinCount: eligible.length,
    advancing24hCount,
    declining24hCount,
    unchanged24hCount,
    equalWeightedAverageChange24h: totalChange24h / eligible.length,
    lastUpdated: new Date(latestMillis).toISOString(),
  };
}

function parseRawQuote(input: unknown, index: number): RawQuote {
  const record = assertRecord(input, `cryptocurrency quote item ${index}`);
  const quote = assertArray(
    record.quote,
    `cryptocurrency quote item ${index}.quote`,
  ).map((item, quoteIndex) => parseRawUsdQuote(item, index, quoteIndex));
  return {
    id: assertNonNegativeInteger(
      record.id,
      `cryptocurrency quote item ${index}.id`,
    ),
    symbol: assertNonEmptyString(
      record.symbol,
      `cryptocurrency quote item ${index}.symbol`,
    ),
    name: assertNonEmptyString(
      record.name,
      `cryptocurrency quote item ${index}.name`,
    ),
    cmc_rank: assertNonNegativeInteger(
      record.cmc_rank,
      `cryptocurrency quote item ${index}.cmc_rank`,
    ),
    quote,
  };
}

function parseRawUsdQuote(
  input: unknown,
  itemIndex: number,
  quoteIndex: number,
): RawUsdQuote {
  const record = assertRecord(
    input,
    `cryptocurrency quote item ${itemIndex}.quote ${quoteIndex}`,
  );
  return {
    id: assertNonNegativeInteger(
      record.id,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.id`,
    ),
    symbol: assertNonEmptyString(
      record.symbol,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.symbol`,
    ),
    price: assertFiniteNumber(
      record.price,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.price`,
    ),
    volume_24h: assertFiniteNumber(
      record.volume_24h,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.volume_24h`,
    ),
    percent_change_1h: assertFiniteNumber(
      record.percent_change_1h,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.percent_change_1h`,
    ),
    percent_change_24h: assertFiniteNumber(
      record.percent_change_24h,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.percent_change_24h`,
    ),
    percent_change_7d: assertFiniteNumber(
      record.percent_change_7d,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.percent_change_7d`,
    ),
    market_cap: assertFiniteNumber(
      record.market_cap,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.market_cap`,
    ),
    last_updated: assertTimestamp(
      record.last_updated,
      `cryptocurrency quote ${itemIndex}.${quoteIndex}.last_updated`,
    ),
  };
}

function parseListing(
  input: unknown,
  index: number,
): {
  readonly isStablecoin: boolean;
  readonly percentChange24h: number;
  readonly lastUpdated: string;
} {
  const record = assertRecord(input, `cryptocurrency listing item ${index}`);
  const tags = assertArray(
    record.tags,
    `cryptocurrency listing item ${index}.tags`,
  ).map((tag, tagIndex) =>
    assertNonEmptyString(
      tag,
      `cryptocurrency listing item ${index}.tags.${tagIndex}`,
    ).toLowerCase(),
  );
  const quotes = assertArray(
    record.quote,
    `cryptocurrency listing item ${index}.quote`,
  ).map((quote, quoteIndex) => parseRawUsdQuote(quote, index, quoteIndex));
  const usd = quotes.find(
    (candidate) =>
      candidate.id === USD_CURRENCY_ID && candidate.symbol === "USD",
  );
  if (usd === undefined) {
    throw new Error(
      "CoinMarketCap top-listing response is missing a USD quote.",
    );
  }
  return {
    isStablecoin: tags.includes("stablecoin"),
    percentChange24h: usd.percent_change_24h,
    lastUpdated: usd.last_updated,
  };
}

function statusTimestampFrom(input: unknown): string {
  const payload = assertPayload(input, "CoinMarketCap");
  const status = assertRecord(payload.status, "CoinMarketCap response status");
  return assertTimestamp(status.timestamp, "status timestamp");
}

function assertPayload(input: unknown, label: string): Record<string, unknown> {
  const payload = assertRecord(input, `CoinMarketCap ${label} response`);
  const status = assertRecord(
    payload.status,
    `CoinMarketCap ${label} response status`,
  );
  const errorCode = status.error_code;
  if (errorCode !== 0 && errorCode !== "0") {
    throw new Error(
      `CoinMarketCap ${label} response reported an unsuccessful status.`,
    );
  }
  return payload;
}

function assertRecord(input: unknown, label: string): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error(`${label} must be an object.`);
  }
  return input as Record<string, unknown>;
}

function assertArray(input: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(input)) {
    throw new Error(`${label} must be an array.`);
  }
  return input;
}

function assertNonEmptyString(input: unknown, label: string): string {
  if (typeof input !== "string" || input.length === 0) {
    throw new Error(`${label} must be a non-empty string.`);
  }
  return input;
}

function assertTimestamp(input: unknown, label: string): string {
  const value = assertNonEmptyString(input, label);
  if (Number.isNaN(Date.parse(value))) {
    throw new Error(`${label} must be a valid timestamp.`);
  }
  return value;
}

function assertFiniteNumber(input: unknown, label: string): number {
  if (typeof input !== "number" || !Number.isFinite(input)) {
    throw new Error(`${label} must be a finite number.`);
  }
  return input;
}

function assertNonNegativeInteger(input: unknown, label: string): number {
  if (typeof input !== "number" || !Number.isSafeInteger(input) || input < 0) {
    throw new Error(`${label} must be a non-negative safe integer.`);
  }
  return input;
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
        "CoinMarketCap market-context digest cannot contain non-finite numbers.",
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
    "CoinMarketCap market-context digest has an unsupported value.",
  );
}
