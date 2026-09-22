import { createHash } from "node:crypto";

import type {
  CoinMarketCapJsonHttpClient,
  CoinMarketCapMarketContextAccess,
  CoinMarketCapMarketContextEvidenceProfile,
} from "./coinmarketcap-market-context-source.js";

const DEFAULT_API_BASE_URL = "https://pro-api.coinmarketcap.com";
const DEFAULT_CACHE_TTL_MILLISECONDS = 12 * 60 * 60 * 1_000;

export const COINMARKETCAP_POST_TRADE_BENCHMARK_CONTRACT_VERSION =
  "v1" as const;

export interface CoinMarketCapPostTradeBenchmarkSourceOptions {
  readonly httpClient: CoinMarketCapJsonHttpClient;
  readonly apiBaseUrl?: string;
  readonly proApiCredential?: string;
  readonly evidenceProfile?: CoinMarketCapMarketContextEvidenceProfile;
  readonly now?: () => Date;
  readonly cacheTtlMilliseconds?: number;
}

export interface CoinMarketCapPostTradeBenchmarkRequest {
  readonly entryAt: string;
  readonly exitAt: string;
  readonly reviewInterval: "1m" | "5m" | "15m" | "1h";
}

export interface CoinMarketCapPostTradeBenchmark {
  readonly kind: "atlas.coinmarketcap-post-trade-benchmark";
  readonly schemaVersion: typeof COINMARKETCAP_POST_TRADE_BENCHMARK_CONTRACT_VERSION;
  readonly mode: "POST_TRADE_BENCHMARK";
  readonly benchmark: "CMC100";
  readonly source: {
    readonly provider: "COINMARKETCAP";
    readonly access: CoinMarketCapMarketContextAccess;
    readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
    readonly endpoint: "/v3/index/cmc100-historical";
    readonly responseStatusTimestamp: string;
  };
  readonly interval: "5m" | "15m";
  readonly entry: {
    readonly observedAt: string;
    readonly value: number;
    readonly anchor: "LATEST_AT_OR_BEFORE_DECLARED_ENTRY";
  };
  readonly exit: {
    readonly observedAt: string;
    readonly value: number;
    readonly anchor: "EARLIEST_AT_OR_AFTER_DECLARED_EXIT";
  };
  readonly percentChange: number;
  readonly evidence: {
    readonly contentDigest: string;
    readonly state: "HISTORICAL_BENCHMARK_FACTS_AVAILABLE";
  };
  readonly cache: {
    readonly state: "FRESH_FETCH" | "CACHED";
    readonly sourceRetrievedAt: string;
    readonly expiresAt: string;
  };
  readonly boundaries: {
    readonly scope: "DECLARED_TRADE_INTERVAL_ONLY";
    readonly benchmarkUse: "DESCRIPTIVE_COMPARISON_ONLY";
    readonly risk: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
}

/**
 * Retrieves a narrow historical CMC100 reference series for one completed
 * trade. It never retrieves current context, provider candles, account data,
 * or an API credential into the returned evidence.
 */
export class CoinMarketCapPostTradeBenchmarkSource {
  private readonly apiBaseUrl: string;
  private readonly now: () => Date;
  private readonly cacheTtlMilliseconds: number;
  private readonly access: CoinMarketCapMarketContextAccess;
  private readonly evidenceProfile: CoinMarketCapMarketContextEvidenceProfile;
  private readonly proApiCredential: string | undefined;
  private readonly cache = new Map<
    string,
    {
      readonly value: CoinMarketCapPostTradeBenchmark;
      readonly expiresAt: Date;
    }
  >();

  public constructor(
    private readonly options: CoinMarketCapPostTradeBenchmarkSourceOptions,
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
        "CoinMarketCap post-trade benchmark cache TTL must be a positive integer.",
      );
    }

    const credential = options.proApiCredential?.trim();
    this.proApiCredential = credential === "" ? undefined : credential;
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
      this.evidenceProfile === "AUTHENTICATED_CMC_EVIDENCE" &&
      this.proApiCredential === undefined
    ) {
      throw new Error(
        "An authenticated post-trade benchmark requires a server-side Pro credential.",
      );
    }
    if (
      this.evidenceProfile === "LOCAL_PREVIEW" &&
      this.proApiCredential !== undefined
    ) {
      throw new Error(
        "A local post-trade benchmark preview cannot use a server-side Pro credential.",
      );
    }
  }

  public async fetchHistoricalBenchmark(
    request: CoinMarketCapPostTradeBenchmarkRequest,
  ): Promise<CoinMarketCapPostTradeBenchmark> {
    const normalized = normalizeRequest(request);
    const cacheKey = `${normalized.interval}:${normalized.entryAt}:${normalized.exitAt}`;
    const now = this.now();
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined && now.getTime() < cached.expiresAt.getTime()) {
      return {
        ...cached.value,
        cache: {
          ...cached.value.cache,
          state: "CACHED",
          expiresAt: cached.expiresAt.toISOString(),
        },
      };
    }

    const payload = await this.request("/v3/index/cmc100-historical", {
      time_start: normalized.windowStartAt,
      time_end: normalized.windowEndAt,
      interval: normalized.interval,
    });
    const sourceRetrievedAt = this.now();
    const points = parseHistoricalPoints(payload);
    const entry = selectEntryAnchor(points, normalized.entryAt);
    const exit = selectExitAnchor(points, normalized.exitAt);
    if (entry.observedAt === exit.observedAt) {
      throw new Error(
        "CoinMarketCap CMC100 history did not provide two distinct anchors for this declared trade interval.",
      );
    }

    const expiresAt = new Date(
      sourceRetrievedAt.getTime() + this.cacheTtlMilliseconds,
    );
    const base = {
      kind: "atlas.coinmarketcap-post-trade-benchmark" as const,
      schemaVersion: COINMARKETCAP_POST_TRADE_BENCHMARK_CONTRACT_VERSION,
      mode: "POST_TRADE_BENCHMARK" as const,
      benchmark: "CMC100" as const,
      source: {
        provider: "COINMARKETCAP" as const,
        access: this.access,
        evidenceProfile: this.evidenceProfile,
        endpoint: "/v3/index/cmc100-historical" as const,
        responseStatusTimestamp: statusTimestampFrom(payload),
      },
      interval: normalized.interval,
      entry: {
        observedAt: entry.observedAt,
        value: entry.value,
        anchor: "LATEST_AT_OR_BEFORE_DECLARED_ENTRY" as const,
      },
      exit: {
        observedAt: exit.observedAt,
        value: exit.value,
        anchor: "EARLIEST_AT_OR_AFTER_DECLARED_EXIT" as const,
      },
      percentChange: ((exit.value - entry.value) / entry.value) * 100,
      boundaries: {
        scope: "DECLARED_TRADE_INTERVAL_ONLY" as const,
        benchmarkUse: "DESCRIPTIVE_COMPARISON_ONLY" as const,
        risk: "NOT_EVALUATED" as const,
        execution: "UNAVAILABLE" as const,
      },
    };
    const value: CoinMarketCapPostTradeBenchmark = {
      ...base,
      evidence: {
        contentDigest: createCoinMarketCapPostTradeBenchmarkDigest(base),
        state: "HISTORICAL_BENCHMARK_FACTS_AVAILABLE",
      },
      cache: {
        state: "FRESH_FETCH",
        sourceRetrievedAt: sourceRetrievedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    };
    this.cache.set(cacheKey, { value, expiresAt });
    return value;
  }

  private async request(
    path: string,
    query: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    const pathWithAccess =
      this.proApiCredential === undefined ? `/public-api${path}` : path;
    const url = new URL(pathWithAccess, this.apiBaseUrl);
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value);
    }
    return this.options.httpClient.getJson(url.toString(), {
      accept: "application/json",
      ...(this.proApiCredential === undefined
        ? {}
        : { "X-CMC_PRO_API_KEY": this.proApiCredential }),
    });
  }
}

export function createCoinMarketCapPostTradeBenchmarkDigest(
  input: Omit<CoinMarketCapPostTradeBenchmark, "evidence" | "cache">,
): string {
  return createHash("sha256").update(stableJson(input)).digest("hex");
}

function normalizeRequest(input: CoinMarketCapPostTradeBenchmarkRequest): {
  readonly entryAt: string;
  readonly exitAt: string;
  readonly interval: "5m" | "15m";
  readonly windowStartAt: string;
  readonly windowEndAt: string;
} {
  const entry = Date.parse(input.entryAt);
  const exit = Date.parse(input.exitAt);
  if (!Number.isFinite(entry) || !Number.isFinite(exit) || exit <= entry) {
    throw new Error(
      "CoinMarketCap post-trade benchmark requires an ordered pair of UTC timestamps.",
    );
  }
  if (
    input.reviewInterval !== "1m" &&
    input.reviewInterval !== "5m" &&
    input.reviewInterval !== "15m" &&
    input.reviewInterval !== "1h"
  ) {
    throw new Error("CoinMarketCap post-trade benchmark interval is invalid.");
  }
  // The historical broad-market endpoint offers 5m and 15m packets. A 1h
  // trade chart therefore uses the closest available, denser 15m benchmark.
  const interval =
    input.reviewInterval === "15m" || input.reviewInterval === "1h"
      ? "15m"
      : "5m";
  const milliseconds = interval === "5m" ? 5 * 60_000 : 15 * 60_000;
  const windowStart = Math.floor(entry / milliseconds) * milliseconds;
  const windowEnd = Math.max(
    Math.ceil(exit / milliseconds) * milliseconds,
    windowStart + milliseconds,
  );
  return {
    entryAt: new Date(entry).toISOString(),
    exitAt: new Date(exit).toISOString(),
    interval,
    windowStartAt: new Date(windowStart).toISOString(),
    windowEndAt: new Date(windowEnd).toISOString(),
  };
}

function parseHistoricalPoints(
  input: unknown,
): readonly { readonly observedAt: string; readonly value: number }[] {
  const payload = assertRecord(
    input,
    "CoinMarketCap CMC100 historical response",
  );
  const data = assertArray(
    payload.data,
    "CoinMarketCap CMC100 historical data",
  );
  const points = data.map((item, index) => {
    const record = assertRecord(item, `CoinMarketCap CMC100 point ${index}`);
    return {
      observedAt: assertTimestamp(
        record.update_time,
        `CoinMarketCap CMC100 point ${index}.update_time`,
      ),
      value: assertPositiveNumber(
        record.value,
        `CoinMarketCap CMC100 point ${index}.value`,
      ),
    };
  });
  if (points.length < 2) {
    throw new Error(
      "CoinMarketCap CMC100 history did not return enough points for a bounded comparison.",
    );
  }
  return [...points].sort(
    (left, right) => Date.parse(left.observedAt) - Date.parse(right.observedAt),
  );
}

function selectEntryAnchor(
  points: readonly { readonly observedAt: string; readonly value: number }[],
  entryAt: string,
): { readonly observedAt: string; readonly value: number } {
  const target = Date.parse(entryAt);
  const point = [...points]
    .reverse()
    .find((candidate) => Date.parse(candidate.observedAt) <= target);
  if (point === undefined) {
    throw new Error(
      "CoinMarketCap CMC100 history did not provide a point at or before the declared entry.",
    );
  }
  return point;
}

function selectExitAnchor(
  points: readonly { readonly observedAt: string; readonly value: number }[],
  exitAt: string,
): { readonly observedAt: string; readonly value: number } {
  const target = Date.parse(exitAt);
  const point = points.find(
    (candidate) => Date.parse(candidate.observedAt) >= target,
  );
  if (point === undefined) {
    throw new Error(
      "CoinMarketCap CMC100 history did not provide a point at or after the declared exit.",
    );
  }
  return point;
}

function statusTimestampFrom(input: unknown): string {
  const payload = assertRecord(
    input,
    "CoinMarketCap CMC100 historical response",
  );
  const status = assertRecord(
    payload.status,
    "CoinMarketCap CMC100 response status",
  );
  return assertTimestamp(
    status.timestamp,
    "CoinMarketCap CMC100 status timestamp",
  );
}

function assertRecord(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function assertArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function assertTimestamp(value: unknown, label: string): string {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    throw new Error(`${label} must be an ISO-8601 timestamp.`);
  }
  return new Date(Date.parse(value)).toISOString();
}

function assertPositiveNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive finite number.`);
  }
  return value;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
