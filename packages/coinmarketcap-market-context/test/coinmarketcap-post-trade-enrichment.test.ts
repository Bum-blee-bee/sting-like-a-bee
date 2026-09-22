import { describe, expect, it } from "vitest";

import {
  CoinMarketCapPostTradeEnrichmentSource,
  type CoinMarketCapJsonHttpClient,
} from "../src/index.js";

class RoutedHttpClient implements CoinMarketCapJsonHttpClient {
  public readonly requests: Array<{
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
  }> = [];

  public constructor(
    private readonly route: (pathname: string) => unknown | Promise<unknown>,
  ) {}

  public async getJson(
    url: string,
    headers: Readonly<Record<string, string>>,
  ): Promise<unknown> {
    this.requests.push({ url, headers });
    return this.route(new URL(url).pathname);
  }
}

const request = {
  asset: "SOL",
  entryAt: "2026-09-09T12:00:00.000Z",
  exitAt: "2026-09-09T13:00:00.000Z",
};

const timestamps = [
  "2026-09-08T12:00:00.000Z",
  "2026-09-09T08:00:00.000Z",
  "2026-09-09T11:00:00.000Z",
  "2026-09-09T12:00:00.000Z",
  "2026-09-09T13:00:00.000Z",
  "2026-09-09T14:00:00.000Z",
  "2026-09-09T17:00:00.000Z",
  "2026-09-10T13:00:00.000Z",
];

function assetResponse(): unknown {
  return {
    status: { timestamp: "2026-09-10T14:00:00.000Z" },
    data: {
      SOL: [
        {
          symbol: "SOL",
          quotes: timestamps.map((timestamp, index) => ({
            timestamp,
            quote: {
              USD: {
                price: 100 + index * 2,
                volume_24h: 2_000_000 + index * 10_000,
                market_cap: 50_000_000_000 + index * 1_000_000,
              },
            },
          })),
        },
      ],
    },
  };
}

function globalResponse(): unknown {
  return {
    status: { timestamp: "2026-09-10T14:00:00.000Z" },
    data: {
      quotes: timestamps.map((timestamp, index) => ({
        timestamp,
        btc_dominance: 55 + index * 0.1,
        eth_dominance: 13 - index * 0.05,
        quote: {
          USD: {
            total_market_cap: 3_000_000_000_000 + index * 1_000_000_000,
            total_volume_24h: 120_000_000_000 + index * 500_000_000,
          },
        },
      })),
    },
  };
}

function sentimentResponse(): unknown {
  return {
    status: { timestamp: "2026-09-10T14:00:00.000Z" },
    data: [
      {
        timestamp: "2026-09-09T00:00:00.000Z",
        value: 64,
        value_classification: "Greed",
      },
    ],
  };
}

function responseFor(pathname: string): unknown {
  if (pathname === "/v3/cryptocurrency/quotes/historical")
    return assetResponse();
  if (pathname === "/v1/global-metrics/quotes/historical")
    return globalResponse();
  if (pathname === "/v3/fear-and-greed/historical") return sentimentResponse();
  throw new Error(`Unexpected path: ${pathname}`);
}

describe("CoinMarketCap post-trade evidence enrichment", () => {
  it("builds bounded candidate packets without exposing the credential", async () => {
    let now = new Date("2026-09-10T14:00:00.000Z");
    const credential = "server-secret";
    const httpClient = new RoutedHttpClient(responseFor);
    const source = new CoinMarketCapPostTradeEnrichmentSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      proApiCredential: credential,
      now: () => now,
    });

    const fresh = await source.fetchHistoricalEnrichment(request);
    now = new Date("2026-09-10T15:00:00.000Z");
    const cached = await source.fetchHistoricalEnrichment(request);

    expect(fresh.candidates.map((candidate) => candidate.kind)).toEqual([
      "ASSET_WINDOW",
      "POST_EXIT_HINDSIGHT",
      "MARKET_REGIME",
      "DAILY_SENTIMENT",
    ]);
    expect(fresh.unavailableKinds).toEqual([]);
    expect(fresh.boundaries).toEqual({
      selection: "HUMAN_REQUIRED",
      advice: "NOT_PROVIDED",
      currentDataSubstitution: "FORBIDDEN",
    });
    expect(
      fresh.candidates.every(
        (candidate) => candidate.evidenceDigest.length === 64,
      ),
    ).toBe(true);
    expect(JSON.stringify(fresh)).not.toContain(credential);
    expect(httpClient.requests).toHaveLength(3);
    expect(
      httpClient.requests.every(
        (sent) => sent.headers["X-CMC_PRO_API_KEY"] === credential,
      ),
    ).toBe(true);
    expect(cached.cache.state).toBe("CACHED");
    expect(httpClient.requests).toHaveLength(3);
  });

  it("keeps available packets when one optional CMC endpoint fails", async () => {
    const httpClient = new RoutedHttpClient((pathname) => {
      if (pathname === "/v1/global-metrics/quotes/historical")
        throw new Error("temporarily unavailable");
      return responseFor(pathname);
    });
    const source = new CoinMarketCapPostTradeEnrichmentSource({
      httpClient,
      apiBaseUrl: "https://coinmarketcap.test",
      proApiCredential: "server-secret",
      now: () => new Date("2026-09-10T14:00:00.000Z"),
    });

    const enrichment = await source.fetchHistoricalEnrichment(request);

    expect(
      enrichment.candidates.some(
        (candidate) => candidate.kind === "ASSET_WINDOW",
      ),
    ).toBe(true);
    expect(
      enrichment.candidates.some(
        (candidate) => candidate.kind === "DAILY_SENTIMENT",
      ),
    ).toBe(true);
    expect(
      enrichment.candidates.some(
        (candidate) => candidate.kind === "MARKET_REGIME",
      ),
    ).toBe(false);
    expect(enrichment.unavailableKinds).toContain("MARKET_REGIME");
  });
});
