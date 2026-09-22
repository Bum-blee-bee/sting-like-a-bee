import { describe, expect, it } from "vitest";

import {
  MARKET_DATA_CONTRACT_VERSION,
  createMarketObservation,
  type MarketObservation,
} from "@atlas/contracts";

function simulationObservation(): MarketObservation {
  return {
    kind: "market.observation",
    schemaVersion: MARKET_DATA_CONTRACT_VERSION,
    eventId: "market-event-sol-0001",
    correlationId: "simulation-sol-0001",
    source: "atlas-simulator",
    mode: "SIMULATION",
    occurredAt: "2026-08-10T09:00:00.000Z",
    ingestedAt: "2026-08-10T09:00:00.001Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "SIMULATOR",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    candle: {
      open: "150.000",
      high: "151.200",
      low: "149.800",
      close: "150.900",
      volume: "1245.80",
      interval: "1m",
    },
  };
}

describe("market observation contract", () => {
  it("accepts a complete simulated observation", () => {
    const observation = createMarketObservation(simulationObservation());

    expect(observation.instrument.canonicalSymbol).toBe("SOL-USD-PERP");
    expect(observation.mode).toBe("SIMULATION");
  });

  it("accepts a read-only research observation", () => {
    const observation = {
      ...simulationObservation(),
      mode: "RESEARCH" as const,
    };

    expect(createMarketObservation(observation).mode).toBe("RESEARCH");
  });

  it("rejects malformed decimal values", () => {
    const observation = simulationObservation();
    const malformedObservation = {
      ...observation,
      candle: { ...observation.candle, close: "150,900" },
    };

    expect(() => createMarketObservation(malformedObservation)).toThrow(
      "candle.close must be a decimal string.",
    );
  });

  it("rejects live mode during the read-only foundation slice", () => {
    const observation = { ...simulationObservation(), mode: "LIVE" as const };

    expect(() => createMarketObservation(observation)).toThrow(
      "Sprint 0.3 contracts do not accept live market observations.",
    );
  });
});
