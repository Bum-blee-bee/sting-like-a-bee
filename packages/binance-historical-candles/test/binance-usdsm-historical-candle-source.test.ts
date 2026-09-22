import { describe, expect, it } from "vitest";

import type { AtlasResearchHistoricalCandleQuery } from "@atlas/contracts";
import { assertHistoricalCandleSnapshotIntegrity } from "@atlas/market-data-research";
import {
  BinanceUsdsmHistoricalCandleSource,
  type ReadOnlyJsonHttpClient,
} from "../src/index.js";

function query(): AtlasResearchHistoricalCandleQuery {
  return {
    kind: "atlas.research-historical-candle-query",
    schemaVersion: "v1",
    queryId: "binance-usdsm-historical-query-sol-0001",
    correlationId: "binance-usdsm-historical-correlation-sol-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    requestedAt: "2026-09-11T10:04:30.000Z",
    instrument: {
      canonicalSymbol: "SOL-USDT-PERP",
      baseAsset: "SOL",
      quoteAsset: "USDT",
      venue: "BINANCE_USDSM",
      venueSymbol: "SOLUSDT",
      marketType: "PERPETUAL",
    },
    interval: "1m",
    startAt: "2026-09-11T10:00:00.000Z",
    endAt: "2026-09-11T10:04:00.000Z",
    closedBarsOnly: true,
  };
}

function rawKline(openedAt: string, close: string): readonly unknown[] {
  return [
    Date.parse(openedAt),
    "200.00",
    "201.00",
    "199.50",
    close,
    "124.50",
    Date.parse(openedAt) + 59_999,
    "0",
    0,
    "0",
    "0",
    "0",
  ];
}

class StubHttpClient implements ReadOnlyJsonHttpClient {
  public readonly requests: string[] = [];

  public constructor(private readonly response: unknown) {}

  public async getJson(url: string): Promise<unknown> {
    this.requests.push(url);
    return this.response;
  }
}

describe("Binance USDⓈ-M historical candle adapter", () => {
  it("maps a bounded public closed-bar Kline response without credentials", async () => {
    const httpClient = new StubHttpClient([
      rawKline("2026-09-11T10:01:00.000Z", "200.60"),
      rawKline("2026-09-11T10:00:00.000Z", "200.50"),
      rawKline("2026-09-11T10:04:00.000Z", "200.80"),
    ]);
    const source = new BinanceUsdsmHistoricalCandleSource({
      httpClient,
      apiBaseUrl: "https://binance.test",
      now: () => new Date("2026-09-11T10:04:30.000Z"),
    });

    const snapshot = await source.fetchClosedCandles(query());

    expect(httpClient.requests).toHaveLength(1);
    const endpoint = new URL(httpClient.requests[0]);
    expect(endpoint.origin).toBe("https://binance.test");
    expect(endpoint.pathname).toBe("/fapi/v1/klines");
    expect(Object.fromEntries(endpoint.searchParams)).toEqual({
      symbol: "SOLUSDT",
      interval: "1m",
      startTime: String(Date.parse(query().startAt)),
      endTime: String(Date.parse(query().endAt)),
      limit: "4",
    });
    expect(snapshot.candles.map((candle) => candle.candle.close)).toEqual([
      "200.50",
      "200.60",
    ]);
    expect(snapshot.provider).toEqual({
      sourceId: "PUBLIC_USDSM_PERPETUAL_KLINE_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    });
    expect(snapshot.execution.status).toBe("UNAVAILABLE");
    expect(() =>
      assertHistoricalCandleSnapshotIntegrity(snapshot),
    ).not.toThrow();
  });

  it("rejects a non-Binance perpetual query before any public request", async () => {
    const httpClient = new StubHttpClient([]);
    const source = new BinanceUsdsmHistoricalCandleSource({ httpClient });

    await expect(
      source.fetchClosedCandles({
        ...query(),
        instrument: {
          ...query().instrument,
          venue: "BITSTAMP",
          venueSymbol: "solusd",
          marketType: "SPOT",
        },
      }),
    ).rejects.toThrow("only accepts BINANCE_USDSM instruments");
    expect(httpClient.requests).toHaveLength(0);
  });
});
