import { describe, expect, it } from "vitest";

import {
  CoinMarketCapPostTradeBenchmarkSource,
  createCoinMarketCapPostTradeBenchmarkDigest,
  type CoinMarketCapJsonHttpClient,
} from "../src/index.js";

class StubHttpClient implements CoinMarketCapJsonHttpClient {
  public readonly requests: Array<{
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
  }> = [];

  public constructor(private readonly response: unknown) {}

  public async getJson(
    url: string,
    headers: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    this.requests.push({ url, headers });
    return this.response;
  }
}

const request = {
  entryAt: "2026-09-09T10:02:00.000Z",
  exitAt: "2026-09-09T10:09:00.000Z",
  reviewInterval: "5m" as const,
};

function response(): unknown {
  return {
    status: { timestamp: "2026-09-09T10:15:00.000Z" },
    data: [
      { update_time: "2026-09-09T10:00:00.000Z", value: 150 },
      { update_time: "2026-09-09T10:05:00.000Z", value: 151 },
      { update_time: "2026-09-09T10:10:00.000Z", value: 153 },
    ],
  };
}

describe("CoinMarketCap post-trade historical benchmark", () => {
  it("anchors CMC100 at the declared completed trade interval", async () => {
    const httpClient = new StubHttpClient(response());
    const source = new CoinMarketCapPostTradeBenchmarkSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      now: () => new Date("2026-09-09T10:15:00.000Z"),
    });

    const benchmark = await source.fetchHistoricalBenchmark(request);

    expect(benchmark).toMatchObject({
      mode: "POST_TRADE_BENCHMARK",
      benchmark: "CMC100",
      interval: "5m",
      entry: { observedAt: "2026-09-09T10:00:00.000Z", value: 150 },
      exit: { observedAt: "2026-09-09T10:10:00.000Z", value: 153 },
      percentChange: 2,
      source: {
        access: "KEYLESS_PUBLIC_API",
        evidenceProfile: "LOCAL_PREVIEW",
        endpoint: "/v3/index/cmc100-historical",
      },
      boundaries: {
        scope: "DECLARED_TRADE_INTERVAL_ONLY",
        benchmarkUse: "DESCRIPTIVE_COMPARISON_ONLY",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    const sent = httpClient.requests[0]!;
    expect(new URL(sent.url).pathname).toBe(
      "/public-api/v3/index/cmc100-historical",
    );
    expect(Object.fromEntries(new URL(sent.url).searchParams)).toEqual({
      time_start: "2026-09-09T10:00:00.000Z",
      time_end: "2026-09-09T10:10:00.000Z",
      interval: "5m",
    });
    expect(sent.headers).toEqual({ accept: "application/json" });
    const { evidence: _evidence, cache: _cache, ...digestInput } = benchmark;
    expect(benchmark.evidence.contentDigest).toBe(
      createCoinMarketCapPostTradeBenchmarkDigest(digestInput),
    );
  });

  it("keeps an authenticated credential server-side and memoizes the same review", async () => {
    const httpClient = new StubHttpClient(response());
    let now = new Date("2026-09-09T10:15:00.000Z");
    const credential = "test".repeat(6);
    const source = new CoinMarketCapPostTradeBenchmarkSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      proApiCredential: credential,
      now: () => now,
    });

    const fresh = await source.fetchHistoricalBenchmark(request);
    now = new Date("2026-09-09T11:15:00.000Z");
    const cached = await source.fetchHistoricalBenchmark(request);

    expect(httpClient.requests).toHaveLength(1);
    expect(new URL(httpClient.requests[0]!.url).pathname).toBe(
      "/v3/index/cmc100-historical",
    );
    expect(httpClient.requests[0]!.headers).toEqual({
      accept: "application/json",
      "X-CMC_PRO_API_KEY": credential,
    });
    expect(fresh.source).toMatchObject({
      access: "SERVER_SIDE_PRO_API_KEY",
      evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
    });
    expect(JSON.stringify(fresh)).not.toContain(credential);
    expect(cached.cache.state).toBe("CACHED");
  });
});
