import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_CONTEXT_CONTRACT_VERSION,
  createAtlasCoreContextSnapshot,
  type AtlasCoreContextSnapshot,
} from "@atlas/contracts";

function completeContext(): AtlasCoreContextSnapshot {
  return {
    kind: "atlas-core.context-snapshot",
    schemaVersion: ATLAS_CORE_CONTEXT_CONTRACT_VERSION,
    snapshotId: "atlas-core-context-0001",
    correlationId: "simulation-sol-0001",
    causationEventId: "market-event-sol-0001",
    source: "atlas-core",
    mode: "SIMULATION",
    calculatedAt: "2026-08-10T09:15:00.000Z",
    instrument: {
      canonicalSymbol: "SOL-USD-PERP",
      baseAsset: "SOL",
      quoteAsset: "USD",
      venue: "SIMULATOR",
      venueSymbol: "SOL",
      marketType: "PERPETUAL",
    },
    configuration: {
      strategyId: "atlas-core",
      strategyVersion: "0.1.0",
      calculationVersion: "atlas-core-context-v0.1",
      contextInterval: "15m",
    },
    readiness: {
      status: "COMPLETE",
      missingInputs: [],
    },
    trend: {
      close: "76.226",
      ema5: "76.140",
      ema13: "76.090",
      ema50: "75.810",
      ema200: "74.900",
      alignment: "BULLISH",
      closeVsEma50: "ABOVE",
      closeVsEma200: "ABOVE",
    },
    referenceLevels: {
      pivotPoint: "75.920",
      r1: "76.880",
      s1: "74.960",
      m0: "72.000",
      m1: "73.000",
      m2: "74.000",
      m3: "76.400",
      m4: "77.200",
      m5: "78.000",
      previousDayHigh: "76.800",
      previousDayLow: "74.700",
      previousWeekHigh: "78.100",
      previousWeekLow: "70.400",
    },
    rangeProjections: {
      dailyAdrHigh: "77.300",
      dailyAdrLow: "74.800",
      weeklyAwrHigh: "79.200",
      weeklyAwrLow: "72.100",
      monthlyAmrHigh: "92.400",
      monthlyAmrLow: "61.900",
    },
    primaryAvwap: {
      anchor: "DAY",
      source: "HLC3",
      value: "75.980",
      closeRelation: "ABOVE",
    },
    volumeContext: {
      method: "LEGACY_TRADERS_REALITY",
      state: "NORMAL_BULLISH",
    },
  };
}

describe("Atlas Core context contract", () => {
  it("accepts a complete read-only context snapshot", () => {
    const context = createAtlasCoreContextSnapshot(completeContext());

    expect(context.configuration.contextInterval).toBe("15m");
    expect(context.primaryAvwap.anchor).toBe("DAY");
  });

  it("supports a future trigger or context timeframe without chart coupling", () => {
    const context = completeContext();
    const oneMinuteConfiguration = {
      ...context,
      configuration: {
        ...context.configuration,
        strategyVersion: "0.2.0",
        calculationVersion: "atlas-core-context-v0.2",
        contextInterval: "30m" as const,
      },
    };

    expect(
      createAtlasCoreContextSnapshot(oneMinuteConfiguration).configuration
        .contextInterval,
    ).toBe("30m");
  });

  it("rejects incomplete readiness without a missing input", () => {
    const context = completeContext();
    const malformedContext = {
      ...context,
      readiness: { status: "INCOMPLETE" as const, missingInputs: [] },
    };

    expect(() => createAtlasCoreContextSnapshot(malformedContext)).toThrow(
      "Atlas Core context readiness and missing inputs disagree.",
    );
  });

  it("keeps Atlas Core context outside live trading", () => {
    const context = completeContext();
    const liveContext = { ...context, mode: "LIVE" as const };

    expect(() => createAtlasCoreContextSnapshot(liveContext)).toThrow(
      "Atlas Core context is read-only during Sprint 0.4.",
    );
  });
});
