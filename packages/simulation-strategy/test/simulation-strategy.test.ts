import { describe, expect, it } from "vitest";

import {
  MARKET_DATA_CONTRACT_VERSION,
  type MarketObservation,
} from "@atlas/contracts";
import { evaluateSimulationStrategy } from "@atlas/simulation-strategy";

function observation(close: string): MarketObservation {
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
      close,
      volume: "1245.80",
      interval: "1m",
    },
  };
}

describe("simulation strategy", () => {
  it("produces bullish evidence from a candle above the actionable threshold", () => {
    const evidence = evaluateSimulationStrategy(observation("150.900"));

    expect(evidence.signal).toBe("BULLISH");
    expect(evidence.confidence).toBeGreaterThanOrEqual(50);
    expect(evidence.rationale).toContain(
      "This is a simulation-only strategy sample, not Atlas Core Strategy.",
    );
  });

  it("produces neutral evidence for a small move", () => {
    const evidence = evaluateSimulationStrategy(observation("150.100"));

    expect(evidence.signal).toBe("NEUTRAL");
  });
});
