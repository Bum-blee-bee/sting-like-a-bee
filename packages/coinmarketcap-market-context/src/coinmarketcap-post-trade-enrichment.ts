import { createHash } from "node:crypto";

import type {
  CoinMarketCapJsonHttpClient,
  CoinMarketCapMarketContextAccess,
  CoinMarketCapMarketContextEvidenceProfile,
} from "./coinmarketcap-market-context-source.js";

const DEFAULT_API_BASE_URL = "https://pro-api.coinmarketcap.com";
const DEFAULT_CACHE_TTL_MILLISECONDS = 12 * 60 * 60 * 1_000;
const MAXIMUM_ENRICHMENT_WINDOW_MILLISECONDS = 32 * 24 * 60 * 60 * 1_000;

export const COINMARKETCAP_POST_TRADE_ENRICHMENT_CONTRACT_VERSION =
  "v1" as const;

export type CoinMarketCapPostTradeEvidenceKind =
  "ASSET_WINDOW" | "MARKET_REGIME" | "DAILY_SENTIMENT" | "POST_EXIT_HINDSIGHT";

export interface CoinMarketCapPostTradeEvidenceFact {
  readonly key: string;
  readonly label: string;
  readonly value: number | string;
  readonly unit: "USD" | "PERCENT" | "INDEX" | "TEXT";
  readonly observedAt: string;
}

export interface CoinMarketCapPostTradeEvidenceCandidate {
  readonly candidateId: string;
  readonly kind: CoinMarketCapPostTradeEvidenceKind;
  readonly title: string;
  readonly description: string;
  readonly scope:
    "AVAILABLE_DURING_TRADE" | "DAILY_READING" | "POST_EXIT_HINDSIGHT";
  readonly facts: readonly CoinMarketCapPostTradeEvidenceFact[];
  readonly source: {
    readonly provider: "COINMARKETCAP";
    readonly endpoint:
      | "/v3/cryptocurrency/quotes/historical"
      | "/v1/global-metrics/quotes/historical"
      | "/v3/fear-and-greed/historical";
    readonly access: CoinMarketCapMarketContextAccess;
    readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
    readonly responseStatusTimestamp: string;
  };
  readonly evidenceDigest: string;
}

export interface CoinMarketCapPostTradeEnrichment {
  readonly kind: "atlas.coinmarketcap-post-trade-enrichment";
  readonly schemaVersion: typeof COINMARKETCAP_POST_TRADE_ENRICHMENT_CONTRACT_VERSION;
  readonly asset: string;
  readonly entryAt: string;
  readonly exitAt: string;
  readonly generatedAt: string;
  readonly candidates: readonly CoinMarketCapPostTradeEvidenceCandidate[];
  readonly unavailableKinds: readonly CoinMarketCapPostTradeEvidenceKind[];
  readonly cache: {
    readonly state: "FRESH_FETCH" | "CACHED";
    readonly expiresAt: string;
  };
  readonly boundaries: {
    readonly selection: "HUMAN_REQUIRED";
    readonly advice: "NOT_PROVIDED";
    readonly currentDataSubstitution: "FORBIDDEN";
  };
}

export interface CoinMarketCapPostTradeEnrichmentRequest {
  readonly asset: string;
  readonly entryAt: string;
  readonly exitAt: string;
}

export interface CoinMarketCapPostTradeEnrichmentSourceOptions {
  readonly httpClient: CoinMarketCapJsonHttpClient;
  readonly apiBaseUrl?: string;
  readonly proApiCredential: string;
  readonly evidenceProfile?: CoinMarketCapMarketContextEvidenceProfile;
  readonly now?: () => Date;
  readonly cacheTtlMilliseconds?: number;
}

interface AssetPoint {
  readonly observedAt: string;
  readonly price: number;
  readonly volume24h: number;
  readonly marketCap: number;
}

interface GlobalPoint {
  readonly observedAt: string;
  readonly btcDominance: number;
  readonly ethDominance: number;
  readonly totalMarketCap: number;
  readonly totalVolume24h: number;
}

interface SentimentPoint {
  readonly observedAt: string;
  readonly value: number;
  readonly classification: string;
}

interface HistoricalPayload<T> {
  readonly points: readonly T[];
  readonly responseStatusTimestamp: string;
}

export class CoinMarketCapPostTradeEnrichmentSource {
  private readonly apiBaseUrl: string;
  private readonly credential: string;
  private readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
  private readonly now: () => Date;
  private readonly cacheTtlMilliseconds: number;
  private readonly cache = new Map<
    string,
    {
      readonly value: CoinMarketCapPostTradeEnrichment;
      readonly expiresAt: Date;
    }
  >();
  private sentimentCache:
    | {
        readonly value: HistoricalPayload<SentimentPoint>;
        readonly expiresAt: Date;
      }
    | undefined;

  public constructor(
    private readonly options: CoinMarketCapPostTradeEnrichmentSourceOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl ?? DEFAULT_API_BASE_URL;
    this.credential = options.proApiCredential.trim();
    if (this.credential === "") {
      throw new Error(
        "Authenticated CoinMarketCap post-trade enrichment requires a server-side credential.",
      );
    }
    this.evidenceProfile =
      options.evidenceProfile ?? "AUTHENTICATED_CMC_EVIDENCE";
    if (this.evidenceProfile !== "AUTHENTICATED_CMC_EVIDENCE") {
      throw new Error(
        "CoinMarketCap post-trade enrichment requires authenticated evidence mode.",
      );
    }
    this.now = options.now ?? (() => new Date());
    this.cacheTtlMilliseconds =
      options.cacheTtlMilliseconds ?? DEFAULT_CACHE_TTL_MILLISECONDS;
    if (
      !Number.isSafeInteger(this.cacheTtlMilliseconds) ||
      this.cacheTtlMilliseconds <= 0
    ) {
      throw new Error("Post-trade enrichment cache TTL must be positive.");
    }
  }

  public async fetchHistoricalEnrichment(
    request: CoinMarketCapPostTradeEnrichmentRequest,
  ): Promise<CoinMarketCapPostTradeEnrichment> {
    const normalized = normalizeRequest(request, this.now());
    const cacheKey = `${normalized.asset}:${normalized.entryAt}:${normalized.exitAt}`;
    const cached = this.cache.get(cacheKey);
    const now = this.now();
    if (cached !== undefined && now.getTime() < cached.expiresAt.getTime()) {
      return {
        ...cached.value,
        cache: {
          state: "CACHED",
          expiresAt: cached.expiresAt.toISOString(),
        },
      };
    }

    const [assetResult, globalResult, sentimentResult] =
      await Promise.allSettled([
        this.fetchAssetHistory(normalized),
        this.fetchGlobalHistory(normalized),
        this.fetchSentimentHistory(),
      ]);
    const candidates: CoinMarketCapPostTradeEvidenceCandidate[] = [];
    const unavailableKinds: CoinMarketCapPostTradeEvidenceKind[] = [];

    if (assetResult.status === "fulfilled") {
      const assetCandidates = assetEvidenceCandidates(
        normalized,
        assetResult.value,
      );
      candidates.push(...assetCandidates);
      if (
        !assetCandidates.some((candidate) => candidate.kind === "ASSET_WINDOW")
      )
        unavailableKinds.push("ASSET_WINDOW");
      if (
        !assetCandidates.some(
          (candidate) => candidate.kind === "POST_EXIT_HINDSIGHT",
        )
      )
        unavailableKinds.push("POST_EXIT_HINDSIGHT");
    } else {
      unavailableKinds.push("ASSET_WINDOW", "POST_EXIT_HINDSIGHT");
    }

    if (globalResult.status === "fulfilled") {
      const candidate = globalEvidenceCandidate(normalized, globalResult.value);
      if (candidate === undefined) unavailableKinds.push("MARKET_REGIME");
      else candidates.push(candidate);
    } else unavailableKinds.push("MARKET_REGIME");

    if (sentimentResult.status === "fulfilled") {
      const candidate = sentimentEvidenceCandidate(
        normalized,
        sentimentResult.value,
      );
      if (candidate === undefined) unavailableKinds.push("DAILY_SENTIMENT");
      else candidates.push(candidate);
    } else unavailableKinds.push("DAILY_SENTIMENT");

    const expiresAt = new Date(now.getTime() + this.cacheTtlMilliseconds);
    const value: CoinMarketCapPostTradeEnrichment = {
      kind: "atlas.coinmarketcap-post-trade-enrichment",
      schemaVersion: COINMARKETCAP_POST_TRADE_ENRICHMENT_CONTRACT_VERSION,
      asset: normalized.asset,
      entryAt: normalized.entryAt,
      exitAt: normalized.exitAt,
      generatedAt: now.toISOString(),
      candidates,
      unavailableKinds: [...new Set(unavailableKinds)],
      cache: { state: "FRESH_FETCH", expiresAt: expiresAt.toISOString() },
      boundaries: {
        selection: "HUMAN_REQUIRED",
        advice: "NOT_PROVIDED",
        currentDataSubstitution: "FORBIDDEN",
      },
    };
    this.cache.set(cacheKey, { value, expiresAt });
    return value;
  }

  private async fetchAssetHistory(
    input: NormalizedRequest,
  ): Promise<HistoricalPayload<AssetPoint>> {
    return parseAssetHistory(
      await this.request("/v3/cryptocurrency/quotes/historical", {
        symbol: input.asset,
        time_start: input.windowStartAt,
        time_end: input.windowEndAt,
        interval: input.interval,
        convert: "USD",
        aux: "price,volume,market_cap,quote_timestamp",
        skip_invalid: "false",
      }),
      input.asset,
    );
  }

  private async fetchGlobalHistory(
    input: NormalizedRequest,
  ): Promise<HistoricalPayload<GlobalPoint>> {
    return parseGlobalHistory(
      await this.request("/v1/global-metrics/quotes/historical", {
        time_start: input.windowStartAt,
        time_end: input.windowEndAt,
        interval: input.interval,
        convert: "USD",
        aux: "btc_dominance,eth_dominance,total_volume_24h",
      }),
    );
  }

  private async fetchSentimentHistory(): Promise<
    HistoricalPayload<SentimentPoint>
  > {
    const now = this.now();
    if (
      this.sentimentCache !== undefined &&
      now.getTime() < this.sentimentCache.expiresAt.getTime()
    )
      return this.sentimentCache.value;
    const value = parseSentimentHistory(
      await this.request("/v3/fear-and-greed/historical", { limit: "90" }),
    );
    this.sentimentCache = {
      value,
      expiresAt: new Date(now.getTime() + this.cacheTtlMilliseconds),
    };
    return value;
  }

  private async request(
    path: string,
    query: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    const url = new URL(path, this.apiBaseUrl);
    for (const [key, value] of Object.entries(query))
      url.searchParams.set(key, value);
    return this.options.httpClient.getJson(url.toString(), {
      accept: "application/json",
      "X-CMC_PRO_API_KEY": this.credential,
    });
  }
}

interface NormalizedRequest {
  readonly asset: string;
  readonly entryAt: string;
  readonly exitAt: string;
  readonly windowStartAt: string;
  readonly windowEndAt: string;
  readonly interval: "1h" | "4h" | "12h";
}

function normalizeRequest(
  input: CoinMarketCapPostTradeEnrichmentRequest,
  now: Date,
): NormalizedRequest {
  const asset = input.asset.trim().toUpperCase();
  const entry = Date.parse(input.entryAt);
  const exit = Date.parse(input.exitAt);
  if (!/^[A-Z0-9-]{2,15}$/.test(asset))
    throw new Error("CoinMarketCap enrichment asset is invalid.");
  if (!Number.isFinite(entry) || !Number.isFinite(exit) || exit <= entry)
    throw new Error(
      "CoinMarketCap enrichment requires ordered UTC timestamps.",
    );
  if (exit - entry > MAXIMUM_ENRICHMENT_WINDOW_MILLISECONDS)
    throw new Error("CoinMarketCap enrichment window is too large.");
  // Keep a small buffer around the requested 24-hour anchors. Historical CMC
  // intervals can return the closest later observation for a boundary.
  const boundaryBuffer = 12 * 60 * 60 * 1_000;
  const windowStart = entry - 24 * 60 * 60 * 1_000 - boundaryBuffer;
  const windowEnd = Math.max(
    exit,
    Math.min(exit + 24 * 60 * 60 * 1_000 + boundaryBuffer, now.getTime()),
  );
  const totalHours = (windowEnd - windowStart) / (60 * 60 * 1_000);
  const interval = totalHours <= 96 ? "1h" : totalHours <= 384 ? "4h" : "12h";
  return {
    asset,
    entryAt: new Date(entry).toISOString(),
    exitAt: new Date(exit).toISOString(),
    windowStartAt: new Date(windowStart).toISOString(),
    windowEndAt: new Date(windowEnd).toISOString(),
    interval,
  };
}

function assetEvidenceCandidates(
  input: NormalizedRequest,
  history: HistoricalPayload<AssetPoint>,
): readonly CoinMarketCapPostTradeEvidenceCandidate[] {
  const tolerance = intervalMilliseconds(input.interval) * 2;
  const entry = latestAtOrBefore(history.points, input.entryAt, tolerance);
  const exit = latestAtOrBefore(history.points, input.exitAt, tolerance);
  if (entry === undefined || exit === undefined) return [];
  const facts: CoinMarketCapPostTradeEvidenceFact[] = [
    fact(
      "entry_price",
      "CMC price near entry",
      entry.price,
      "USD",
      entry.observedAt,
    ),
    fact(
      "entry_market_cap",
      "Market cap near entry",
      entry.marketCap,
      "USD",
      entry.observedAt,
    ),
    fact(
      "entry_volume_24h",
      "Rolling 24h volume near entry",
      entry.volume24h,
      "USD",
      entry.observedAt,
    ),
  ];
  if (entry.observedAt === exit.observedAt) {
    facts.push(
      fact(
        "trade_window_sampling_note",
        "Intraday CMC comparison",
        "No distinct hourly entry and exit anchors; the trade result remains based on provider candles.",
        "TEXT",
        entry.observedAt,
      ),
    );
  } else {
    facts.splice(
      1,
      0,
      fact(
        "exit_price",
        "CMC price near exit",
        exit.price,
        "USD",
        exit.observedAt,
      ),
      fact(
        "trade_window_change",
        "CMC asset change during trade",
        percentChange(entry.price, exit.price),
        "PERCENT",
        exit.observedAt,
      ),
    );
  }
  for (const hours of [1, 4, 24] as const) {
    const before = latestAtOrBefore(
      history.points,
      new Date(
        Date.parse(input.entryAt) - hours * 60 * 60 * 1_000,
      ).toISOString(),
      tolerance,
    );
    if (before !== undefined)
      facts.push(
        fact(
          `return_${hours}h_before_entry`,
          `${hours}h move before entry`,
          percentChange(before.price, entry.price),
          "PERCENT",
          entry.observedAt,
        ),
      );
  }
  const core = sealCandidate({
    candidateId: `${input.asset.toLowerCase()}-asset-window`,
    kind: "ASSET_WINDOW",
    title: `${input.asset} around entry and exit`,
    description:
      "Aggregated CMC price, market-cap and rolling-volume observations nearest to the declared trade window.",
    scope: "AVAILABLE_DURING_TRADE",
    facts,
    source: sourceFor(
      "/v3/cryptocurrency/quotes/historical",
      history.responseStatusTimestamp,
    ),
  });
  const hindsightFacts: CoinMarketCapPostTradeEvidenceFact[] = [];
  for (const hours of [1, 4, 24] as const) {
    const after = earliestAtOrAfter(
      history.points,
      new Date(
        Date.parse(input.exitAt) + hours * 60 * 60 * 1_000,
      ).toISOString(),
      tolerance,
    );
    if (
      after !== undefined &&
      Date.parse(after.observedAt) > Date.parse(exit.observedAt)
    )
      hindsightFacts.push(
        fact(
          `return_${hours}h_after_exit`,
          `${hours}h move after exit`,
          percentChange(exit.price, after.price),
          "PERCENT",
          after.observedAt,
        ),
      );
  }
  return hindsightFacts.length === 0
    ? [core]
    : [
        core,
        sealCandidate({
          candidateId: `${input.asset.toLowerCase()}-post-exit-hindsight`,
          kind: "POST_EXIT_HINDSIGHT",
          title: `${input.asset} after the declared exit`,
          description:
            "Later price observations for retrospective study only. These facts were unavailable when the trade closed.",
          scope: "POST_EXIT_HINDSIGHT",
          facts: hindsightFacts,
          source: sourceFor(
            "/v3/cryptocurrency/quotes/historical",
            history.responseStatusTimestamp,
          ),
        }),
      ];
}

function globalEvidenceCandidate(
  input: NormalizedRequest,
  history: HistoricalPayload<GlobalPoint>,
): CoinMarketCapPostTradeEvidenceCandidate | undefined {
  const tolerance = intervalMilliseconds(input.interval) * 2;
  const entry = latestAtOrBefore(history.points, input.entryAt, tolerance);
  const exit = latestAtOrBefore(history.points, input.exitAt, tolerance);
  if (entry === undefined || exit === undefined) return undefined;
  return sealCandidate({
    candidateId: "global-market-regime",
    kind: "MARKET_REGIME",
    title: "Market regime during the trade",
    description:
      "Market-wide dominance, capitalization and rolling-volume observations from the same historical window.",
    scope: "AVAILABLE_DURING_TRADE",
    facts: [
      fact(
        "btc_dominance_entry",
        "BTC dominance near entry",
        entry.btcDominance,
        "PERCENT",
        entry.observedAt,
      ),
      fact(
        "eth_dominance_entry",
        "ETH dominance near entry",
        entry.ethDominance,
        "PERCENT",
        entry.observedAt,
      ),
      fact(
        "total_market_cap_entry",
        "Total market cap near entry",
        entry.totalMarketCap,
        "USD",
        entry.observedAt,
      ),
      fact(
        "total_volume_24h_entry",
        "Total rolling 24h volume near entry",
        entry.totalVolume24h,
        "USD",
        entry.observedAt,
      ),
      ...(entry.observedAt === exit.observedAt
        ? [
            fact(
              "market_regime_sampling_note",
              "Intraday regime comparison",
              "No distinct hourly entry and exit anchors were available.",
              "TEXT",
              entry.observedAt,
            ),
          ]
        : [
            fact(
              "btc_dominance_change",
              "BTC dominance change during trade",
              exit.btcDominance - entry.btcDominance,
              "PERCENT",
              exit.observedAt,
            ),
            fact(
              "eth_dominance_change",
              "ETH dominance change during trade",
              exit.ethDominance - entry.ethDominance,
              "PERCENT",
              exit.observedAt,
            ),
            fact(
              "global_market_cap_change",
              "Total market-cap change during trade",
              percentChange(entry.totalMarketCap, exit.totalMarketCap),
              "PERCENT",
              exit.observedAt,
            ),
          ]),
    ],
    source: sourceFor(
      "/v1/global-metrics/quotes/historical",
      history.responseStatusTimestamp,
    ),
  });
}

function sentimentEvidenceCandidate(
  input: NormalizedRequest,
  history: HistoricalPayload<SentimentPoint>,
): CoinMarketCapPostTradeEvidenceCandidate | undefined {
  const target = Date.parse(input.entryAt);
  const point = [...history.points]
    .filter((candidate) => Date.parse(candidate.observedAt) <= target)
    .sort(
      (left, right) =>
        Date.parse(right.observedAt) - Date.parse(left.observedAt),
    )[0];
  if (
    point === undefined ||
    target - Date.parse(point.observedAt) > 48 * 60 * 60 * 1_000
  )
    return undefined;
  return sealCandidate({
    candidateId: "daily-market-sentiment",
    kind: "DAILY_SENTIMENT",
    title: "Daily market sentiment",
    description:
      "The CMC Fear & Greed reading published at 00:00 UTC for the trade date, not an intraday measurement.",
    scope: "DAILY_READING",
    facts: [
      fact(
        "fear_and_greed",
        "Fear & Greed",
        point.value,
        "INDEX",
        point.observedAt,
      ),
      fact(
        "fear_and_greed_classification",
        "Classification",
        point.classification,
        "TEXT",
        point.observedAt,
      ),
    ],
    source: sourceFor(
      "/v3/fear-and-greed/historical",
      history.responseStatusTimestamp,
    ),
  });
}

function fact(
  key: string,
  label: string,
  value: number | string,
  unit: CoinMarketCapPostTradeEvidenceFact["unit"],
  observedAt: string,
): CoinMarketCapPostTradeEvidenceFact {
  return { key, label, value, unit, observedAt };
}

type CandidateWithoutDigest = Omit<
  CoinMarketCapPostTradeEvidenceCandidate,
  "evidenceDigest"
>;

function sealCandidate(
  input: CandidateWithoutDigest,
): CoinMarketCapPostTradeEvidenceCandidate {
  return {
    ...input,
    evidenceDigest: createHash("sha256")
      .update(stableJson(input))
      .digest("hex"),
  };
}

function sourceFor(
  endpoint: CoinMarketCapPostTradeEvidenceCandidate["source"]["endpoint"],
  responseStatusTimestamp: string,
): CoinMarketCapPostTradeEvidenceCandidate["source"] {
  return {
    provider: "COINMARKETCAP",
    endpoint,
    access: "SERVER_SIDE_PRO_API_KEY",
    evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
    responseStatusTimestamp,
  };
}

function parseAssetHistory(
  input: unknown,
  asset: string,
): HistoricalPayload<AssetPoint> {
  const payload = assertRecord(input, "CMC asset history");
  const data = assertRecord(payload.data, "CMC asset history data");
  const records = Object.values(data)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map((value) => assertRecord(value, "CMC asset record"))
    .filter((value) => value.symbol === asset);
  if (records.length === 0) throw new Error("CMC asset was not returned.");
  if (records.length > 1)
    throw new Error(
      "CMC returned more than one asset for this symbol; enrichment is withheld rather than guessing.",
    );
  const record = records[0]!;
  const quotes = assertArray(record.quotes, "CMC asset quotes").map(
    (value, index): AssetPoint => {
      const quoteRecord = assertRecord(value, `CMC asset quote ${index}`);
      const usd = assertRecord(
        assertRecord(quoteRecord.quote, `CMC asset quote ${index}.quote`).USD,
        `CMC asset quote ${index}.USD`,
      );
      return {
        observedAt: assertTimestamp(
          quoteRecord.timestamp ?? usd.timestamp ?? usd.last_updated,
          `CMC asset quote ${index}.timestamp`,
        ),
        price: assertPositiveNumber(
          usd.price,
          `CMC asset quote ${index}.price`,
        ),
        volume24h: assertNonNegativeNumber(
          usd.volume_24h,
          `CMC asset quote ${index}.volume_24h`,
        ),
        marketCap: assertNonNegativeNumber(
          usd.market_cap,
          `CMC asset quote ${index}.market_cap`,
        ),
      };
    },
  );
  return {
    points: sortByTime(quotes),
    responseStatusTimestamp: statusTimestamp(payload),
  };
}

function parseGlobalHistory(input: unknown): HistoricalPayload<GlobalPoint> {
  const payload = assertRecord(input, "CMC global history");
  const data = assertRecord(payload.data, "CMC global history data");
  const quotes = assertArray(data.quotes, "CMC global quotes").map(
    (value, index): GlobalPoint => {
      const record = assertRecord(value, `CMC global quote ${index}`);
      const usd = assertRecord(
        assertRecord(record.quote, `CMC global quote ${index}.quote`).USD,
        `CMC global quote ${index}.USD`,
      );
      return {
        observedAt: assertTimestamp(
          record.timestamp ?? usd.timestamp ?? usd.last_updated,
          `CMC global quote ${index}.timestamp`,
        ),
        btcDominance: assertNonNegativeNumber(
          record.btc_dominance,
          `CMC global quote ${index}.btc_dominance`,
        ),
        ethDominance: assertNonNegativeNumber(
          record.eth_dominance,
          `CMC global quote ${index}.eth_dominance`,
        ),
        totalMarketCap: assertPositiveNumber(
          usd.total_market_cap,
          `CMC global quote ${index}.total_market_cap`,
        ),
        totalVolume24h: assertNonNegativeNumber(
          usd.total_volume_24h,
          `CMC global quote ${index}.total_volume_24h`,
        ),
      };
    },
  );
  return {
    points: sortByTime(quotes),
    responseStatusTimestamp: statusTimestamp(payload),
  };
}

function parseSentimentHistory(
  input: unknown,
): HistoricalPayload<SentimentPoint> {
  const payload = assertRecord(input, "CMC sentiment history");
  const points = assertArray(payload.data, "CMC sentiment data").map(
    (value, index): SentimentPoint => {
      const record = assertRecord(value, `CMC sentiment ${index}`);
      return {
        observedAt: assertTimestamp(
          record.timestamp,
          `CMC sentiment ${index}.timestamp`,
        ),
        value: assertBoundedPercentage(
          record.value,
          `CMC sentiment ${index}.value`,
        ),
        classification: assertString(
          record.value_classification,
          `CMC sentiment ${index}.classification`,
        ),
      };
    },
  );
  return {
    points: sortByTime(points),
    responseStatusTimestamp: statusTimestamp(payload),
  };
}

function latestAtOrBefore<T extends { readonly observedAt: string }>(
  points: readonly T[],
  targetAt: string,
  maximumGapMilliseconds: number,
): T | undefined {
  const target = Date.parse(targetAt);
  const point = [...points]
    .filter((candidate) => Date.parse(candidate.observedAt) <= target)
    .sort(
      (left, right) =>
        Date.parse(right.observedAt) - Date.parse(left.observedAt),
    )[0];
  return point !== undefined &&
    target - Date.parse(point.observedAt) <= maximumGapMilliseconds
    ? point
    : undefined;
}

function earliestAtOrAfter<T extends { readonly observedAt: string }>(
  points: readonly T[],
  targetAt: string,
  maximumGapMilliseconds: number,
): T | undefined {
  const target = Date.parse(targetAt);
  const point = [...points]
    .filter((candidate) => Date.parse(candidate.observedAt) >= target)
    .sort(
      (left, right) =>
        Date.parse(left.observedAt) - Date.parse(right.observedAt),
    )[0];
  return point !== undefined &&
    Date.parse(point.observedAt) - target <= maximumGapMilliseconds
    ? point
    : undefined;
}

function intervalMilliseconds(interval: NormalizedRequest["interval"]): number {
  return {
    "1h": 60 * 60 * 1_000,
    "4h": 4 * 60 * 60 * 1_000,
    "12h": 12 * 60 * 60 * 1_000,
  }[interval];
}

function sortByTime<T extends { readonly observedAt: string }>(
  points: readonly T[],
): readonly T[] {
  return [...points].sort(
    (left, right) => Date.parse(left.observedAt) - Date.parse(right.observedAt),
  );
}

function percentChange(start: number, end: number): number {
  return ((end - start) / start) * 100;
}

function statusTimestamp(payload: Record<string, unknown>): string {
  return assertTimestamp(
    assertRecord(payload.status, "CMC status").timestamp,
    "CMC status.timestamp",
  );
}

function assertRecord(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function assertArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function assertString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() === "")
    throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function assertTimestamp(value: unknown, label: string): string {
  if (
    typeof value === "number" ||
    (typeof value === "string" && /^\d+$/.test(value))
  ) {
    const numeric = Number(value);
    const milliseconds = numeric < 10_000_000_000 ? numeric * 1_000 : numeric;
    if (Number.isFinite(milliseconds))
      return new Date(milliseconds).toISOString();
  }
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    throw new Error(`${label} must be an ISO timestamp.`);
  return new Date(Date.parse(value)).toISOString();
}

function assertPositiveNumber(value: unknown, label: string): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0)
    throw new Error(`${label} must be positive.`);
  return numeric;
}

function assertNonNegativeNumber(value: unknown, label: string): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0)
    throw new Error(`${label} must be non-negative.`);
  return numeric;
}

function assertBoundedPercentage(value: unknown, label: string): number {
  const numeric = assertNonNegativeNumber(value, label);
  if (numeric > 100) throw new Error(`${label} must not exceed 100.`);
  return numeric;
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  return `{${Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`)
    .join(",")}}`;
}
