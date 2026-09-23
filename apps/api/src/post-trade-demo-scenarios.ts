/**
 * Temporary judge shortcuts. Prices are opens of the named provider's public
 * historical candles, not verified fills or evidence that anyone placed a trade.
 * UTC anchors are retained for reproducibility; the form uses Rome local time.
 */
export interface PostTradeDemoScenario {
  readonly id: string;
  readonly group: "primary" | "comparison";
  readonly number: string;
  readonly badge: string;
  readonly title: string;
  readonly detail: string;
  readonly name: string;
  readonly outcome: "positive" | "negative";
  readonly provider: "BITSTAMP" | "HYPERLIQUID";
  readonly asset: string;
  readonly direction: "LONG" | "SHORT";
  readonly setup: string;
  readonly sourceInterval: "1m" | "5m" | "15m";
  readonly entryAtUtc: string;
  readonly entryLocal: string;
  readonly entryPrice: string;
  readonly entryAmountMode: "POSITION_VALUE" | "MARGIN";
  readonly entryAmountUsd: string;
  readonly exitAtUtc: string;
  readonly exitLocal: string;
  readonly exitPrice: string;
  readonly stopLoss: string;
  readonly takeProfit: string;
  readonly declaredLeverage?: string;
  readonly firstExitSharePercent?: string;
  readonly additionalEntries?: readonly {
    readonly atUtc: string;
    readonly local: string;
    readonly price: string;
    readonly amountUsd: string;
  }[];
  readonly additionalExits?: readonly {
    readonly atUtc: string;
    readonly local: string;
    readonly price: string;
    readonly sharePercent: string;
    readonly kind: "MANUAL";
  }[];
}

export const POST_TRADE_DEMO_SCENARIOS: readonly PostTradeDemoScenario[] = [
  {
    id: "btc-spot-long",
    group: "primary",
    number: "01",
    badge: "BTC spot",
    title: "Rising BTC long",
    detail: "90 minutes · one cash entry",
    name: "BTC spot rising-long scenario",
    outcome: "positive",
    provider: "BITSTAMP",
    asset: "BTC",
    direction: "LONG",
    setup: "CHART_STRUCTURE",
    sourceInterval: "1m",
    entryAtUtc: "2026-09-18T13:10:00Z",
    entryLocal: "2026-09-18T15:10",
    entryPrice: "77968.49",
    entryAmountMode: "POSITION_VALUE",
    entryAmountUsd: "250",
    exitAtUtc: "2026-09-18T14:40:00Z",
    exitLocal: "2026-09-18T16:40",
    exitPrice: "80595.10",
    stopLoss: "77000",
    takeProfit: "82000",
  },
  {
    id: "xrp-spot-average",
    group: "primary",
    number: "02",
    badge: "XRP spot",
    title: "Losing averaged long",
    detail: "Two cash entries · recorded loss",
    name: "XRP spot averaged-long scenario",
    outcome: "negative",
    provider: "BITSTAMP",
    asset: "XRP",
    direction: "LONG",
    setup: "CANDLE_STRUCTURE",
    sourceInterval: "5m",
    entryAtUtc: "2026-09-19T16:55:00Z",
    entryLocal: "2026-09-19T18:55",
    entryPrice: "1.43370",
    entryAmountMode: "POSITION_VALUE",
    entryAmountUsd: "120",
    additionalEntries: [
      {
        atUtc: "2026-09-19T19:00:00Z",
        local: "2026-09-19T21:00",
        price: "1.42970",
        amountUsd: "80",
      },
    ],
    exitAtUtc: "2026-09-19T21:45:00Z",
    exitLocal: "2026-09-19T23:45",
    exitPrice: "1.40731",
    stopLoss: "1.39",
    takeProfit: "1.47",
  },
  {
    id: "sol-perp-short",
    group: "primary",
    number: "03",
    badge: "SOL perpetual · 5×",
    title: "Profitable short",
    detail: "12 h 15 m · margin basis",
    name: "SOL perpetual short scenario",
    outcome: "positive",
    provider: "HYPERLIQUID",
    asset: "SOL",
    direction: "SHORT",
    setup: "BREAKOUT_RETEST",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-20T01:45:00Z",
    entryLocal: "2026-09-20T03:45",
    entryPrice: "110.2",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "20",
    exitAtUtc: "2026-09-20T14:00:00Z",
    exitLocal: "2026-09-20T16:00",
    exitPrice: "108.24",
    stopLoss: "112",
    takeProfit: "107",
    declaredLeverage: "5",
  },
  {
    id: "doge-perp-long",
    group: "primary",
    number: "04",
    badge: "DOGE perpetual · 10×",
    title: "Losing long",
    detail: "12 h 30 m · margin basis",
    name: "DOGE perpetual losing-long scenario",
    outcome: "negative",
    provider: "HYPERLIQUID",
    asset: "DOGE",
    direction: "LONG",
    setup: "SWING_TRADE",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-19T13:00:00Z",
    entryLocal: "2026-09-19T15:00",
    entryPrice: "0.089066",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "15",
    exitAtUtc: "2026-09-20T01:30:00Z",
    exitLocal: "2026-09-20T03:30",
    exitPrice: "0.087016",
    stopLoss: "0.086",
    takeProfit: "0.092",
    declaredLeverage: "10",
  },
  {
    id: "xrp-perp-partial",
    group: "primary",
    number: "05",
    badge: "XRP perpetual · 5×",
    title: "Winning partial exit",
    detail: "65 / 35 closes · margin basis",
    name: "XRP perpetual partial-exit scenario",
    outcome: "positive",
    provider: "HYPERLIQUID",
    asset: "XRP",
    direction: "LONG",
    setup: "DISCRETIONARY",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-20T23:45:00Z",
    entryLocal: "2026-09-21T01:45",
    entryPrice: "1.4157",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "25",
    firstExitSharePercent: "65",
    exitAtUtc: "2026-09-21T09:15:00Z",
    exitLocal: "2026-09-21T11:15",
    exitPrice: "1.4748",
    additionalExits: [
      {
        atUtc: "2026-09-21T12:00:00Z",
        local: "2026-09-21T14:00",
        price: "1.4871",
        sharePercent: "35",
        kind: "MANUAL",
      },
    ],
    stopLoss: "1.39",
    takeProfit: "1.52",
    declaredLeverage: "5",
  },
  {
    id: "sol-compare-rising",
    group: "comparison",
    number: "A",
    badge: "SOL perpetual · 5×",
    title: "Rising-window long",
    detail: "Chart structure · positive",
    name: "SOL comparison rising-window scenario",
    outcome: "positive",
    provider: "HYPERLIQUID",
    asset: "SOL",
    direction: "LONG",
    setup: "CHART_STRUCTURE",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-18T02:00:00Z",
    entryLocal: "2026-09-18T04:00",
    entryPrice: "102.45",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "20",
    exitAtUtc: "2026-09-18T14:30:00Z",
    exitLocal: "2026-09-18T16:30",
    exitPrice: "109.38",
    stopLoss: "100",
    takeProfit: "115",
    declaredLeverage: "5",
  },
  {
    id: "sol-compare-reversal",
    group: "comparison",
    number: "B",
    badge: "SOL perpetual · 5×",
    title: "Reversal-window long",
    detail: "Chart structure · negative",
    name: "SOL comparison reversal-window scenario",
    outcome: "negative",
    provider: "HYPERLIQUID",
    asset: "SOL",
    direction: "LONG",
    setup: "CHART_STRUCTURE",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-18T19:30:00Z",
    entryLocal: "2026-09-18T21:30",
    entryPrice: "113.94",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "20",
    exitAtUtc: "2026-09-19T08:00:00Z",
    exitLocal: "2026-09-19T10:00",
    exitPrice: "111.64",
    stopLoss: "110",
    takeProfit: "117",
    declaredLeverage: "5",
  },
  {
    id: "sol-compare-recovery",
    group: "comparison",
    number: "C",
    badge: "SOL perpetual · 5×",
    title: "Recovery-window long",
    detail: "Chart structure · positive",
    name: "SOL comparison recovery-window scenario",
    outcome: "positive",
    provider: "HYPERLIQUID",
    asset: "SOL",
    direction: "LONG",
    setup: "CHART_STRUCTURE",
    sourceInterval: "15m",
    entryAtUtc: "2026-09-20T14:30:00Z",
    entryLocal: "2026-09-20T16:30",
    entryPrice: "108.2",
    entryAmountMode: "MARGIN",
    entryAmountUsd: "20",
    exitAtUtc: "2026-09-21T03:00:00Z",
    exitLocal: "2026-09-21T05:00",
    exitPrice: "111.25",
    stopLoss: "107",
    takeProfit: "114",
    declaredLeverage: "5",
  },
];
