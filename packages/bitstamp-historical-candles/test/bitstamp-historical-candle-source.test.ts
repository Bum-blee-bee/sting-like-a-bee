import { describe, expect, it } from "vitest";

import {
  BitstampHistoricalCandleSource,
  createPublicFetchHttpClient,
  type ReadOnlyJsonHttpClient,
} from "../src/index.js";
import { assertHistoricalCandleSnapshotIntegrity } from "@atlas/market-data-research";
import type { AtlasResearchHistoricalCandleQuery } from "@atlas/contracts";

function query(): AtlasResearchHistoricalCandleQuery {
  return {
    kind: "atlas.research-historical-candle-query",
    schemaVersion: "v1",
    queryId: "bitstamp-historical-query-sol-0001",
    correlationId: "bitstamp-historical-correlation-sol-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    requestedAt: "2026-08-20T09:04:30.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-SPOT",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "BITSTAMP",
      venueSymbol: "solusd",
      marketType: "SPOT",
    },
    interval: "1m",
    startAt: "2026-08-20T09:00:00.000Z",
    endAt: "2026-08-20T09:04:00.000Z",
    closedBarsOnly: true,
  };
}

function rawCandle(openedAt: string, close: string) {
  return {
    timestamp: String(Date.parse(openedAt) / 1_000),
    open: "150.00",
    high: "151.00",
    low: "149.50",
    close,
    volume: "124.50",
  };
}

class StubHttpClient implements ReadOnlyJsonHttpClient {
  public readonly requests: string[] = [];

  public constructor(private readonly response: unknown) {}

  public async getJson(url: string): Promise<unknown> {
    this.requests.push(url);
    return this.response;
  }
}

describe("Bitstamp historical candle adapter", () => {
  it("bounds its public fetch with an abort signal", async () => {
    let requestInit: RequestInit | undefined;
    const fetchWithInspection = (async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      requestInit = init;
      return new Response(JSON.stringify({ data: true }), { status: 200 });
    }) as typeof fetch;

    await createPublicFetchHttpClient(fetchWithInspection).getJson(
      "https://bitstamp.test/bounded",
    );

    expect(requestInit?.signal).toBeInstanceOf(AbortSignal);
  });

  it("maps a bounded public closed-bar response without exposing provider transport", async () => {
    const httpClient = new StubHttpClient({
      data: {
        pair: "SOL/USD",
        ohlc: [
          rawCandle("2026-08-20T09:01:00.000Z", "150.60"),
          rawCandle("2026-08-20T09:00:00.000Z", "150.50"),
          rawCandle("2026-08-20T09:04:00.000Z", "150.80"),
        ],
      },
    });
    const source = new BitstampHistoricalCandleSource({
      httpClient,
      apiBaseUrl: "https://bitstamp.test",
      now: () => new Date("2026-08-20T09:04:30.000Z"),
    });

    const snapshot = await source.fetchClosedCandles(query());

    expect(httpClient.requests).toHaveLength(1);
    const endpoint = new URL(httpClient.requests[0]);
    expect(endpoint.origin).toBe("https://bitstamp.test");
    expect(endpoint.pathname).toBe("/api/v2/ohlc/solusd/");
    expect(Object.fromEntries(endpoint.searchParams)).toEqual({
      step: "60",
      limit: "4",
      start: String(Date.parse(query().startAt) / 1_000),
      end: String(Date.parse(query().endAt) / 1_000),
      exclude_current_candle: "true",
    });
    expect(snapshot.candles.map((candle) => candle.candle.close)).toEqual([
      "150.50",
      "150.60",
    ]);
    expect(snapshot.provider).toEqual({
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    });
    expect(snapshot.coverage.status).toBe("UNKNOWN");
    expect(snapshot.research.status).toBe("NOT_VALIDATED");
    expect(snapshot.risk.status).toBe("NOT_EVALUATED");
    expect(snapshot.execution.status).toBe("UNAVAILABLE");
    expect(() =>
      assertHistoricalCandleSnapshotIntegrity(snapshot),
    ).not.toThrow();
  });

  it("rejects a non-Bitstamp query before any external request", async () => {
    const httpClient = new StubHttpClient({
      data: { pair: "SOL/USD", ohlc: [] },
    });
    const source = new BitstampHistoricalCandleSource({ httpClient });

    await expect(
      source.fetchClosedCandles({
        ...query(),
        instrument: {
          ...query().instrument,
          venue: "HYPERLIQUID",
          venueSymbol: "SOL",
          marketType: "PERPETUAL",
        },
      }),
    ).rejects.toThrow("only accepts BITSTAMP instruments");
    expect(httpClient.requests).toHaveLength(0);
  });

  it("rejects a provider response for a different market", async () => {
    const source = new BitstampHistoricalCandleSource({
      httpClient: new StubHttpClient({
        data: { pair: "BTC/USD", ohlc: [] },
      }),
      now: () => new Date("2026-08-20T09:04:30.000Z"),
    });

    await expect(source.fetchClosedCandles(query())).rejects.toThrow(
      "market does not match the query symbol",
    );
  });
});
