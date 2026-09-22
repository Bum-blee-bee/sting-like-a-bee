import { describe, expect, it } from "vitest";

import {
  CoinMarketCapMarketContextSource,
  createCoinMarketCapApiEvidenceReceipt,
  createCoinMarketCapFetchHttpClient,
  createCoinMarketCapMarketContextDigest,
  type CoinMarketCapJsonHttpClient,
} from "../src/index.js";

class StubHttpClient implements CoinMarketCapJsonHttpClient {
  public readonly requests: Array<{
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
  }> = [];

  public constructor(
    private readonly responses: Readonly<Record<string, unknown>>,
  ) {}

  public async getJson(
    url: string,
    headers: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    this.requests.push({ url, headers });
    const pathname = new URL(url).pathname.replace(/^\/public-api/, "");
    const response = this.responses[pathname];
    if (response === undefined) {
      throw new Error(`Unexpected CoinMarketCap endpoint ${pathname}.`);
    }
    return response;
  }
}

describe("CoinMarketCap evidence-first market context", () => {
  it("bounds every outbound fetch with an abort signal", async () => {
    let requestInit: RequestInit | undefined;
    const fetchWithInspection = (async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      requestInit = init;
      return new Response(JSON.stringify({ data: true }), { status: 200 });
    }) as typeof fetch;

    await createCoinMarketCapFetchHttpClient(fetchWithInspection).getJson(
      "https://coinmarketcap.test/bounded",
      {},
    );

    expect(requestInit?.signal).toBeInstanceOf(AbortSignal);
  });

  it("retries one transient HTTP failure without retrying an authentication failure", async () => {
    let retryableAttempts = 0;
    const retryableFetch = (async () => {
      retryableAttempts += 1;
      return new Response(JSON.stringify({ data: { retained: true } }), {
        status: retryableAttempts === 1 ? 503 : 200,
      });
    }) as typeof fetch;
    const retryingClient = createCoinMarketCapFetchHttpClient(retryableFetch);

    await expect(
      retryingClient.getJson("https://coinmarketcap.test/retryable", {}),
    ).resolves.toEqual({ data: { retained: true } });
    expect(retryableAttempts).toBe(2);

    let authenticationAttempts = 0;
    const authenticationFetch = (async () => {
      authenticationAttempts += 1;
      return new Response("unauthorised", { status: 401 });
    }) as typeof fetch;
    const authenticationClient =
      createCoinMarketCapFetchHttpClient(authenticationFetch);

    await expect(
      authenticationClient.getJson(
        "https://coinmarketcap.test/authentication",
        {},
      ),
    ).rejects.toThrow("HTTP 401");
    expect(authenticationAttempts).toBe(1);
  });

  it("normalizes the fixed multi-asset evidence canvas and caches its facts", async () => {
    const httpClient = new StubHttpClient(responses());
    let now = new Date("2026-09-09T15:30:00.000Z");
    const source = new CoinMarketCapMarketContextSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      now: () => now,
      cacheTtlMilliseconds: 30 * 60 * 1_000,
    });

    const fresh = await source.fetchLatestMarketContext();
    now = new Date("2026-09-09T15:35:00.000Z");
    const cached = await source.fetchLatestMarketContext();

    expect(httpClient.requests).toHaveLength(6);
    expect(
      httpClient.requests.map((request) => new URL(request.url).pathname),
    ).toEqual(
      expect.arrayContaining([
        "/public-api/v3/cryptocurrency/quotes/latest",
        "/public-api/v1/global-metrics/quotes/latest",
        "/public-api/v3/fear-and-greed/latest",
        "/public-api/v3/index/cmc100-latest",
        "/public-api/v1/altcoin-season-index/latest",
        "/public-api/v3/cryptocurrency/listings/latest",
      ]),
    );
    const assetRequest = requestFor(
      httpClient,
      "/public-api/v3/cryptocurrency/quotes/latest",
    );
    expect(Object.fromEntries(new URL(assetRequest.url).searchParams)).toEqual({
      id: "1,1027,5426",
      convert: "USD",
    });
    expect(assetRequest.headers).toEqual({ accept: "application/json" });
    expect(fresh).toMatchObject({
      mode: "MARKET_CONTEXT",
      source: {
        provider: "COINMARKETCAP",
        access: "KEYLESS_PUBLIC_API",
        evidenceProfile: "LOCAL_PREVIEW",
      },
      assets: [
        { symbol: "BTC", rank: 1, quote: { price: 78_100 } },
        { symbol: "ETH", rank: 2, quote: { price: 2_470 } },
        { symbol: "SOL", rank: 7, quote: { price: 102 } },
      ],
      globalMarket: {
        totalMarketCap: 2_680_000_000_000,
        btcDominancePercent: 58.8,
      },
      marketMood: { fearAndGreedValue: 72, classification: "Greed" },
      benchmark: { index: "CMC100", constituentCount: 100 },
      altcoinSeason: { indexValue: 45 },
      breadth: {
        sourceUniverse: "CMC_TOP_100_BY_MARKET_CAP",
        returnedAssetCount: 3,
        excludedStablecoinCount: 1,
        eligibleNonStablecoinCount: 2,
        advancing24hCount: 1,
        declining24hCount: 1,
        equalWeightedAverageChange24h: -0.5,
      },
      evidence: {
        state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
        retention: "TRANSIENT_UNLESS_EXPLICITLY_RETAINED_ELSEWHERE",
        facts: expect.arrayContaining([
          expect.objectContaining({
            kind: "ASSET_QUOTE",
            endpoint: "/v3/cryptocurrency/quotes/latest",
          }),
          expect.objectContaining({
            kind: "TOP_100_NON_STABLECOIN_BREADTH",
            endpoint: "/v3/cryptocurrency/listings/latest",
          }),
        ]),
      },
      boundaries: {
        historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
        use: "FACTS_REQUIRE_HUMAN_REVIEW",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(fresh.cache).toMatchObject({
      state: "FRESH_FETCH",
      ttlSeconds: 1_800,
    });
    expect(cached.cache).toMatchObject({
      state: "CACHED",
      deliveredAt: "2026-09-09T15:35:00.000Z",
    });
    expect(cached.evidence.contentDigest).toBe(fresh.evidence.contentDigest);
    const { cache: _cache, evidence: _evidence, ...digestInput } = fresh;
    expect(fresh.evidence.contentDigest).toBe(
      createCoinMarketCapMarketContextDigest(digestInput),
    );
    expect(fresh).not.toHaveProperty("proposedAction");
    expect(fresh).not.toHaveProperty("pnl");
  });

  it("uses an optional Pro key only in the server-side request header", async () => {
    const httpClient = new StubHttpClient(responses());
    const source = new CoinMarketCapMarketContextSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      proApiCredential: "test".repeat(6),
      now: () => new Date("2026-09-09T15:30:00.000Z"),
    });

    const context = await source.fetchLatestMarketContext();

    expect(context.source.access).toBe("SERVER_SIDE_PRO_API_KEY");
    expect(context.source.evidenceProfile).toBe("AUTHENTICATED_CMC_EVIDENCE");
    const receipt = createCoinMarketCapApiEvidenceReceipt(context);
    expect(receipt).toMatchObject({
      kind: "atlas.coinmarketcap-api-evidence-receipt",
      receiptId: `coinmarketcap-evidence-${context.evidence.contentDigest.slice(0, 16)}`,
      source: {
        provider: "COINMARKETCAP",
        access: "SERVER_SIDE_PRO_API_KEY",
        evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
      },
      evidence: {
        packetDigest: context.evidence.contentDigest,
        factReferenceCount: 8,
        state: "REVIEWABLE_FACT_PACKET",
      },
      credential: { value: "NOT_EXPOSED" },
      boundaries: { execution: "UNAVAILABLE" },
    });
    expect(JSON.stringify(receipt)).not.toContain("test".repeat(6));
    expect(JSON.stringify(context)).not.toContain("test".repeat(6));
    expect(httpClient.requests[0]?.headers).toEqual({
      accept: "application/json",
      "X-CMC_PRO_API_KEY": "test".repeat(6),
    });
    expect(new URL(httpClient.requests[0]?.url).pathname).not.toContain(
      "/public-api/",
    );
  });

  it("compares only two genuine server-observed packets without another CMC request", async () => {
    const responsePayloads = responses();
    const httpClient = new StubHttpClient(responsePayloads);
    let now = new Date("2026-09-09T15:30:00.000Z");
    const source = new CoinMarketCapMarketContextSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      now: () => now,
      cacheTtlMilliseconds: 30 * 60 * 1_000,
    });

    await source.fetchLatestMarketContext();
    const baseline = source.getSessionSnapshotComparison();

    expect(baseline).toMatchObject({
      state: "AWAITING_SECOND_VERIFIED_SNAPSHOT",
      session: {
        retainedSnapshotCount: 1,
        retention: "PROCESS_MEMORY_ONLY",
        retrieval: "NO_ADDITIONAL_CMC_REQUEST",
      },
      boundaries: {
        historicalReconstruction: "NOT_PROVIDED",
        interpretation: "FACTS_REQUIRE_HUMAN_REVIEW",
        risk: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    });
    expect(httpClient.requests).toHaveLength(6);

    setSecondSnapshotValues(responsePayloads);
    now = new Date("2026-09-09T16:01:00.000Z");
    await source.fetchLatestMarketContext();
    const comparison = source.getSessionSnapshotComparison();

    expect(httpClient.requests).toHaveLength(12);
    expect(comparison).toMatchObject({
      kind: "atlas.coinmarketcap-market-context-snapshot-comparison",
      state: "FACTUAL_CHANGE_AVAILABLE",
      session: {
        retainedSnapshotCount: 2,
        retrieval: "NO_ADDITIONAL_CMC_REQUEST",
      },
      observationWindow: {
        startedAt: "2026-09-09T15:30:00.000Z",
        endedAt: "2026-09-09T16:01:00.000Z",
        elapsedSeconds: 1_860,
      },
      metricChanges: expect.arrayContaining([
        expect.objectContaining({
          metricId: "BTC_USD_QUOTE",
          referenceValue: 78_100,
          latestValue: 78_300,
          absoluteChange: 200,
        }),
        expect.objectContaining({
          metricId: "FEAR_AND_GREED_INDEX",
          referenceValue: 72,
          latestValue: 68,
          absoluteChange: -4,
        }),
      ]),
    });
    expect(JSON.stringify(comparison)).not.toContain("proposedAction");
    expect(JSON.stringify(comparison)).not.toContain("recommendation");
  });

  it("requires the authenticated evidence profile to use a server-side credential", () => {
    expect(
      () =>
        new CoinMarketCapMarketContextSource({
          httpClient: new StubHttpClient(responses()),
          evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
        }),
    ).toThrow("requires a server-side Pro credential");

    expect(
      () =>
        new CoinMarketCapMarketContextSource({
          httpClient: new StubHttpClient(responses()),
          proApiCredential: "test".repeat(6),
          evidenceProfile: "LOCAL_PREVIEW",
        }),
    ).toThrow("cannot use a server-side Pro credential");
  });

  it("rejects an unsuccessful CMC envelope without exposing its provider message", async () => {
    const failedResponses = responses();
    failedResponses["/v3/cryptocurrency/quotes/latest"] = {
      data: [],
      status: {
        timestamp: "2026-09-09T15:30:00.000Z",
        error_code: 1001,
        error_message: "secret provider detail",
      },
    };
    const source = new CoinMarketCapMarketContextSource({
      httpClient: new StubHttpClient(failedResponses),
      apiBaseUrl: "https://coinmarketcap.test",
    });

    await expect(source.fetchLatestMarketContext()).rejects.toThrow(
      "reported an unsuccessful status",
    );
    await expect(source.fetchLatestMarketContext()).rejects.not.toThrow(
      "secret provider detail",
    );
  });
});

function requestFor(
  httpClient: StubHttpClient,
  pathname: string,
): (typeof httpClient.requests)[number] {
  const request = httpClient.requests.find(
    (candidate) => new URL(candidate.url).pathname === pathname,
  );
  if (request === undefined) {
    throw new Error(`Expected request for ${pathname}.`);
  }
  return request;
}

function responses(): Record<string, unknown> {
  return {
    "/v3/cryptocurrency/quotes/latest": {
      data: [
        asset(1, "BTC", "Bitcoin", 1, 78_100, 0.5),
        asset(1027, "ETH", "Ethereum", 2, 2_470, -2),
        asset(5426, "SOL", "Solana", 7, 102, 1),
      ],
      status: status(),
    },
    "/v1/global-metrics/quotes/latest": {
      data: {
        quote: {
          USD: {
            total_market_cap: 2_680_000_000_000,
            total_volume_24h: 80_000_000_000,
            altcoin_market_cap: 1_100_000_000_000,
          },
        },
        btc_dominance: 58.8,
        active_cryptocurrencies: 8_100,
        active_exchanges: 976,
        last_updated: "2026-09-09T15:29:59.999Z",
      },
      status: status(),
    },
    "/v3/fear-and-greed/latest": {
      data: {
        value: 72,
        value_classification: "Greed",
        update_time: "2026-09-09T15:25:00.000Z",
      },
      status: status(),
    },
    "/v3/index/cmc100-latest": {
      data: {
        value: 155.68,
        value_24h_percentage_change: -0.4,
        last_update: "2026-09-09T15:25:00.000Z",
        next_update: "2026-09-09T15:30:00.000Z",
        constituents: Array.from({ length: 100 }, (_, index) => ({
          id: index + 1,
        })),
      },
      status: status(),
    },
    "/v1/altcoin-season-index/latest": {
      data: {
        altcoin_index: 45,
        altcoin_marketcap: 1_100_000_000_000,
        snapshot_time: "2026-09-09T15:15:00.000Z",
        yearly_high: 78,
        yearly_low: 14,
      },
      status: status(),
    },
    "/v3/cryptocurrency/listings/latest": {
      data: [
        listing(["mineable"], 1, "2026-09-09T15:29:00.000Z"),
        listing(["stablecoin"], 0.01, "2026-09-09T15:29:00.000Z"),
        listing(["layer-1"], -2, "2026-09-09T15:29:00.000Z"),
      ],
      status: status(),
    },
  };
}

function setSecondSnapshotValues(payloads: Record<string, unknown>): void {
  const assetPayload = payloads["/v3/cryptocurrency/quotes/latest"] as {
    data: Array<{ quote: Array<{ price: number }> }>;
  };
  assetPayload.data[0]!.quote[0]!.price = 78_300;
  assetPayload.data[1]!.quote[0]!.price = 2_490;
  assetPayload.data[2]!.quote[0]!.price = 104;

  const globalPayload = payloads["/v1/global-metrics/quotes/latest"] as {
    data: { quote: { USD: { total_market_cap: number } } };
  };
  globalPayload.data.quote.USD.total_market_cap = 2_700_000_000_000;

  const moodPayload = payloads["/v3/fear-and-greed/latest"] as {
    data: { value: number };
  };
  moodPayload.data.value = 68;

  const benchmarkPayload = payloads["/v3/index/cmc100-latest"] as {
    data: { value: number };
  };
  benchmarkPayload.data.value = 157;

  const seasonPayload = payloads["/v1/altcoin-season-index/latest"] as {
    data: { altcoin_index: number };
  };
  seasonPayload.data.altcoin_index = 47;
}

function status() {
  return {
    timestamp: "2026-09-09T15:30:00.000Z",
    error_code: 0,
    error_message: "",
  };
}

function asset(
  id: number,
  symbol: string,
  name: string,
  rank: number,
  price: number,
  percentChange24h: number,
) {
  return {
    id,
    symbol,
    name,
    cmc_rank: rank,
    quote: [
      {
        id: 2781,
        symbol: "USD",
        price,
        volume_24h: 1_000_000,
        percent_change_1h: 0.1,
        percent_change_24h: percentChange24h,
        percent_change_7d: 3,
        market_cap: 10_000_000,
        last_updated: "2026-09-09T15:29:00.000Z",
      },
    ],
  };
}

function listing(
  tags: readonly string[],
  percentChange24h: number,
  lastUpdated: string,
) {
  return {
    tags,
    quote: [
      {
        id: 2781,
        symbol: "USD",
        price: 100,
        volume_24h: 1_000_000,
        percent_change_1h: 0.1,
        percent_change_24h: percentChange24h,
        percent_change_7d: 3,
        market_cap: 10_000_000,
        last_updated: lastUpdated,
      },
    ],
  };
}
