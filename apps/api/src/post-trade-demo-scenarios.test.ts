import { describe, expect, it } from "vitest";

import { POST_TRADE_DEMO_SCENARIOS } from "./post-trade-demo-scenarios.js";

function selectedInterval(durationMillis: number): "1m" | "5m" | "15m" | "1h" {
  if (durationMillis <= 2 * 60 * 60_000) return "1m";
  if (durationMillis <= 12 * 60 * 60_000) return "5m";
  if (durationMillis <= 3 * 24 * 60 * 60_000) return "15m";
  return "1h";
}

describe("temporary market-backed Journal scenarios", () => {
  it("offers five distinct primary cases and three same-scope SOL comparisons", () => {
    const primary = POST_TRADE_DEMO_SCENARIOS.filter(
      (scenario) => scenario.group === "primary",
    );
    const comparison = POST_TRADE_DEMO_SCENARIOS.filter(
      (scenario) => scenario.group === "comparison",
    );
    expect(primary).toHaveLength(5);
    expect(comparison).toHaveLength(3);
    expect(
      new Set(POST_TRADE_DEMO_SCENARIOS.map((scenario) => scenario.id)).size,
    ).toBe(8);
    expect(new Set(primary.map((scenario) => scenario.asset))).toEqual(
      new Set(["BTC", "SOL", "XRP", "DOGE"]),
    );
    expect(
      primary.filter((scenario) => scenario.provider === "BITSTAMP"),
    ).toHaveLength(2);
    expect(
      primary.filter((scenario) => scenario.provider === "HYPERLIQUID"),
    ).toHaveLength(3);
    expect(new Set(primary.map((scenario) => scenario.outcome))).toEqual(
      new Set(["positive", "negative"]),
    );
    expect(
      comparison.map((scenario) => [
        scenario.asset,
        scenario.provider,
        scenario.direction,
        scenario.setup,
      ]),
    ).toEqual([
      ["SOL", "HYPERLIQUID", "LONG", "CHART_STRUCTURE"],
      ["SOL", "HYPERLIQUID", "LONG", "CHART_STRUCTURE"],
      ["SOL", "HYPERLIQUID", "LONG", "CHART_STRUCTURE"],
    ]);
    expect(comparison.map((scenario) => scenario.outcome)).toEqual([
      "positive",
      "negative",
      "positive",
    ]);
  });

  it("keeps each illustrative fill ordered, time-zone aligned and within the selected chart resolution", () => {
    for (const scenario of POST_TRADE_DEMO_SCENARIOS) {
      const entry = Date.parse(scenario.entryAtUtc);
      const exit = Date.parse(scenario.exitAtUtc);
      const finalExit = Date.parse(
        scenario.additionalExits?.at(-1)?.atUtc ?? scenario.exitAtUtc,
      );
      expect(entry).toBeGreaterThanOrEqual(Date.parse("2026-09-18T00:00:00Z"));
      expect(finalExit).toBeLessThan(Date.parse("2026-09-22T00:00:00Z"));
      expect(exit).toBeGreaterThan(entry);
      expect(scenario.sourceInterval).toBe(selectedInterval(finalExit - entry));
      expect(Date.parse(`${scenario.entryLocal}+02:00`)).toBe(entry);
      expect(Date.parse(`${scenario.exitLocal}+02:00`)).toBe(exit);
      expect(Number(scenario.entryPrice)).toBeGreaterThan(0);
      expect(Number(scenario.exitPrice)).toBeGreaterThan(0);
      expect(Number(scenario.entryAmountUsd)).toBeGreaterThan(0);
      const stop = Number(scenario.stopLoss);
      const target = Number(scenario.takeProfit);
      if (scenario.direction === "LONG") {
        expect(stop).toBeLessThan(Number(scenario.entryPrice));
        expect(target).toBeGreaterThan(Number(scenario.entryPrice));
      } else {
        expect(stop).toBeGreaterThan(Number(scenario.entryPrice));
        expect(target).toBeLessThan(Number(scenario.entryPrice));
      }
      if (scenario.provider === "BITSTAMP") {
        expect(scenario.entryAmountMode).toBe("POSITION_VALUE");
        expect(scenario.declaredLeverage).toBeUndefined();
      } else {
        expect(scenario.entryAmountMode).toBe("MARGIN");
        expect(Number(scenario.declaredLeverage)).toBeGreaterThan(0);
        // Hyperliquid exposes only its most recent 5,000 candles per interval.
        expect(scenario.sourceInterval).toBe("15m");
      }
      for (const additional of scenario.additionalEntries ?? []) {
        const at = Date.parse(additional.atUtc);
        expect(at).toBeGreaterThan(entry);
        expect(at).toBeLessThan(finalExit);
        expect(Date.parse(`${additional.local}+02:00`)).toBe(at);
        expect(Number(additional.price)).toBeGreaterThan(0);
        expect(Number(additional.amountUsd)).toBeGreaterThan(0);
      }
      let previousExit = exit;
      let totalExitShare = Number(scenario.firstExitSharePercent ?? "100");
      for (const additional of scenario.additionalExits ?? []) {
        const at = Date.parse(additional.atUtc);
        expect(at).toBeGreaterThan(previousExit);
        expect(Date.parse(`${additional.local}+02:00`)).toBe(at);
        expect(Number(additional.price)).toBeGreaterThan(0);
        totalExitShare += Number(additional.sharePercent);
        previousExit = at;
      }
      expect(totalExitShare).toBe(100);
      expect(previousExit).toBe(finalExit);
    }
  });

  it("labels outcomes consistently with the illustrative position-side price change", () => {
    for (const scenario of POST_TRADE_DEMO_SCENARIOS) {
      const entries = [
        { price: scenario.entryPrice, amountUsd: scenario.entryAmountUsd },
        ...(scenario.additionalEntries ?? []),
      ];
      const quantity = entries.reduce(
        (sum, fill) => sum + Number(fill.amountUsd) / Number(fill.price),
        0,
      );
      const weightedEntry =
        entries.reduce((sum, fill) => sum + Number(fill.amountUsd), 0) /
        quantity;
      const weightedExit =
        (Number(scenario.exitPrice) *
          Number(scenario.firstExitSharePercent ?? "100") +
          (scenario.additionalExits ?? []).reduce(
            (sum, fill) => sum + Number(fill.price) * Number(fill.sharePercent),
            0,
          )) /
        100;
      const directionalMove =
        (weightedExit - weightedEntry) *
        (scenario.direction === "LONG" ? 1 : -1);
      expect(Math.sign(directionalMove)).toBe(
        scenario.outcome === "positive" ? 1 : -1,
      );
    }
  });
});
