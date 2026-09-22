import { describe, expect, it } from "vitest";

import {
  createPublicFetchHttpClient,
  HyperliquidHistoricalCandleSource,
  type ReadOnlyJsonHttpClient,
} from "@atlas/hyperliquid-historical-candles";
import { assertHistoricalCandleSnapshotIntegrity } from "@atlas/market-data-research";
import type { AtlasResearchHistoricalCandleQuery } from "@atlas/contracts";

function query(): AtlasResearchHistoricalCandleQuery {
  return {
    kind: "atlas.research-historical-candle-query",
    schemaVersion: "v1",
    queryId: "historical-query-sol-0001",
    correlationId: "historical-correlation-sol-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    requestedAt: "2026-08-20T09:04:00.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "HYPERLIQUID",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    interval: "1m",
    startAt: "2026-08-20T09:00:00.000Z",
    endAt: "2026-08-20T09:04:00.000Z",
    closedBarsOnly: true,
  };
}

class StubHttpClient implements ReadOnlyJsonHttpClient {
  public readonly requests: { url: string; body: unknown }[] = [];

  public constructor(private readonly response: unknown) {}

  public async postJson(url: string, body: unknown): Promise<unknown> {
    this.requests.push({ url, body });
    return this.response;
  }
}

function rawCandle(openedAt: string, close: string) {
  const openedAtMillis = Date.parse(openedAt);
  return {
    T: openedAtMillis + 59_999,
    c: close,
    h: "151.00",
    i: "1m",
    l: "149.50",
    n: 12,
    o: "150.00",
    s: "SOL",
    t: openedAtMillis,
    v: "124.50",
  };
}

describe("Hyperliquid historical candle adapter", () => {
  it("bounds its public fetch with an abort signal", async () => {
    let requestInit: RequestInit | undefined;
    const fetchWithInspection = (async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      requestInit = init;
      return new Response(JSON.stringify({ data: true }), { status: 200 });
    }) as typeof fetch;

    await createPublicFetchHttpClient(fetchWithInspection).postJson(
      "https://hyperliquid.test/bounded",
      { type: "candleSnapshot" },
    );

    expect(requestInit?.signal).toBeInstanceOf(AbortSignal);
  });

  it("maps a public closed-bar response without exposing provider transport", async () => {
    const httpClient = new StubHttpClient([
      rawCandle("2026-08-20T09:01:00.000Z", "150.60"),
      rawCandle("2026-08-20T09:00:00.000Z", "150.50"),
      rawCandle("2026-08-20T09:04:00.000Z", "150.80"),
    ]);
    const source = new HyperliquidHistoricalCandleSource({
      httpClient,
      now: () => new Date("2026-08-20T09:04:30.000Z"),
    });

    const snapshot = await source.fetchClosedCandles(query());

    expect(httpClient.requests).toEqual([
      {
        url: "https://api.hyperliquid.xyz/info",
        body: {
          type: "candleSnapshot",
          req: {
            coin: "SOL",
            interval: "1m",
            startTime: Date.parse("2026-08-20T09:00:00.000Z"),
            endTime: Date.parse("2026-08-20T09:04:00.000Z"),
          },
        },
      },
    ]);
    expect(snapshot.candles).toHaveLength(2);
    expect(snapshot.candles.map((candle) => candle.candle.close)).toEqual([
      "150.50",
      "150.60",
    ]);
    expect(snapshot.coverage.status).toBe("UNKNOWN");
    expect(snapshot.research.status).toBe("NOT_VALIDATED");
    expect(snapshot.risk.status).toBe("NOT_EVALUATED");
    expect(snapshot.execution.status).toBe("UNAVAILABLE");
    expect(() =>
      assertHistoricalCandleSnapshotIntegrity(snapshot),
    ).not.toThrow();
  });

  it("rejects a provider response whose symbol does not match the query", async () => {
    const malformed = rawCandle("2026-08-20T09:00:00.000Z", "150.50");
    const source = new HyperliquidHistoricalCandleSource({
      httpClient: new StubHttpClient([{ ...malformed, s: "ETH" }]),
      now: () => new Date("2026-08-20T09:04:30.000Z"),
    });

    await expect(source.fetchClosedCandles(query())).rejects.toThrow(
      "symbol does not match the query",
    );
  });

  it("rejects a non-Hyperliquid query before any external request", async () => {
    const httpClient = new StubHttpClient([]);
    const source = new HyperliquidHistoricalCandleSource({ httpClient });

    await expect(
      source.fetchClosedCandles({
        ...query(),
        instrument: {
          ...query().instrument,
          venue: "OKX",
          venueSymbol: "SOL-USDT-SWAP",
        },
      }),
    ).rejects.toThrow("only accepts HYPERLIQUID instruments");
    expect(httpClient.requests).toHaveLength(0);
  });
});
