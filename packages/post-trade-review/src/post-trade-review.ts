import {
  assertCanonicalInstrument,
  assertIdentifier,
  assertUtcTimestamp,
  type AtlasResearchHistoricalCandle,
  type AtlasResearchHistoricalCandleSnapshot,
  type CanonicalInstrument,
  type ResearchCandleInterval,
} from "@atlas/contracts";
import { assertHistoricalCandleSnapshotIntegrity } from "@atlas/market-data-research";

export const KELDAVO_POST_TRADE_REVIEW_CONTRACT_VERSION = "v1" as const;

export type PostTradeReviewDirection = "LONG" | "SHORT";
export type PostTradeReviewExitKind = "TAKE_PROFIT" | "STOP_LOSS" | "MANUAL";
export type PostTradeReviewEntryAmountBasis = "POSITION_VALUE" | "MARGIN";
export type PostTradeReviewSetup =
  | "CHART_STRUCTURE"
  | "CANDLE_STRUCTURE"
  | "SWING_TRADE"
  | "EMA_BOUNCE"
  | "BREAKOUT_RETEST"
  | "DISCRETIONARY";

export interface KeldavoPostTradeReview {
  readonly kind: "keldavo.post-trade-review";
  readonly schemaVersion: typeof KELDAVO_POST_TRADE_REVIEW_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly mode: "POST_TRADE_REVIEW";
  readonly instrument: CanonicalInstrument;
  readonly interval: ResearchCandleInterval;
  readonly direction: PostTradeReviewDirection;
  readonly setup: PostTradeReviewSetup;
  readonly declaredLeverage?: number;
  /** The single declared basis for every entry amount in this review. */
  readonly entryAmountBasis?: PostTradeReviewEntryAmountBasis;
  readonly entry: {
    readonly occurredAt: string;
    readonly price: number;
    /** The single amount typed by the trader, before any margin conversion. */
    readonly declaredAmountUsd?: number;
    /** Declared position value at this fill, not account capital or margin. */
    readonly notionalUsd?: number;
  };
  /** Additional entries are separate declared fills. When every fill has a
   * declared USD position value, Keldavo can reconstruct a weighted entry. */
  readonly additionalEntries?: readonly {
    readonly occurredAt: string;
    readonly price: number;
    readonly declaredAmountUsd?: number;
    readonly notionalUsd?: number;
  }[];
  /** The chronologically final declared exit. Earlier partial exits are retained below. */
  readonly exit: {
    readonly occurredAt: string;
    readonly price: number;
    readonly closedSharePercent?: number;
    readonly kind?: PostTradeReviewExitKind;
  };
  readonly additionalExits?: readonly {
    readonly occurredAt: string;
    readonly price: number;
    readonly closedSharePercent: number;
    readonly kind: PostTradeReviewExitKind;
  }[];
  readonly plan: {
    readonly stopLoss?: number;
    readonly takeProfit?: number;
    /** Revised levels are timestamped and retained as history, not inferred fills. */
    readonly additionalStopLosses?: readonly {
      readonly occurredAt: string;
      readonly price: number;
    }[];
    readonly additionalTakeProfits?: readonly {
      readonly occurredAt: string;
      readonly price: number;
    }[];
  };
  readonly boundaries: {
    readonly accountCapital: "NOT_COLLECTED";
    readonly positionSize: "NOT_COLLECTED";
    readonly financialAdvice: "NOT_PROVIDED";
    readonly execution: "UNAVAILABLE";
  };
}

export type PostTradeReviewLevelTouch =
  "NOT_DECLARED" | "NOT_REACHED_IN_FULL_BARS" | "TOUCHED_IN_FULL_BARS";

export type PostTradeReviewChartStructure =
  "HIGHER_HIGHS_AND_LOWS" | "LOWER_HIGHS_AND_LOWS" | "MIXED";

export type PostTradeReviewChartStructureDirectionRelation =
  | "CONSISTENT_WITH_DECLARED_DIRECTION"
  | "OPPOSED_TO_DECLARED_DIRECTION"
  | "MIXED";

export type PostTradeReviewCandleDirection = "BULLISH" | "BEARISH" | "NEUTRAL";

export type PostTradeReviewCandleBodyParticipation =
  "LARGE" | "BALANCED" | "SMALL";

export type PostTradeReviewCandleDirectionRelation =
  | "CONSISTENT_WITH_DECLARED_DIRECTION"
  | "OPPOSED_TO_DECLARED_DIRECTION"
  | "NEUTRAL";

export interface KeldavoPostTradeReviewFacts {
  readonly realizedDirectionalPriceChange: number;
  readonly realizedDirectionalPercentChange: number;
  readonly declaredLeverage?: number;
  readonly maximumFavourablePriceMove?: number;
  readonly maximumAdversePriceMove?: number;
  readonly stopLoss: PostTradeReviewLevelTouch;
  readonly takeProfit: PostTradeReviewLevelTouch;
  readonly declaredPosition?: {
    readonly totalEntryNotionalUsd: number;
    /** The user-declared margin, when it can be reconstructed without a second editable field. */
    readonly totalDeclaredMarginUsd?: number;
    readonly totalBaseUnits: number;
    readonly averageEntryPrice: number;
    readonly averageExitPrice: number;
    readonly declaredGrossPnlUsd: number;
    /** P&L as a percentage of the full declared position value. */
    readonly declaredGrossPnlPercent: number;
    /** P&L as a percentage of the declared margin, only for perpetual reviews. */
    readonly returnOnDeclaredMarginPercent?: number;
  };
}

/**
 * A narrow, historical market reference attached by the server after it has
 * retrieved the completed trade's CMC100 window. It is deliberately a market
 * comparison, not a trading signal, rating, or execution instruction.
 */
export interface KeldavoPostTradeMarketBenchmark {
  readonly provider: "COINMARKETCAP";
  readonly benchmark: "CMC100";
  readonly endpoint: "/v3/index/cmc100-historical";
  readonly interval: "5m" | "15m";
  readonly entryObservedAt: string;
  readonly entryValue: number;
  readonly exitObservedAt: string;
  readonly exitValue: number;
  readonly percentChange: number;
  readonly evidenceDigest: string;
}

export interface KeldavoPostTradePerformanceAnalytics {
  readonly state: "OBSERVED" | "LIMITED";
  readonly preEntryClosedBarCount: number;
  readonly ema20?: number;
  readonly entryVsEma20Percent?: number;
  readonly atr14?: number;
  readonly realizedMoveInAtr14?: number;
  readonly realizedRMultiple?: number;
  readonly postExitReference?: {
    readonly observedAt: string;
    readonly minutesAfterExit: number;
    readonly favorableExtensionInAtr14?: number;
  };
  readonly benchmark?: KeldavoPostTradeMarketBenchmark & {
    readonly venuePercentChange: number;
    readonly venueMinusBenchmarkPercent: number;
  };
  readonly limitations: readonly string[];
}

export type PostTradeReviewObservation =
  | {
      readonly kind: "DECLARED_OUTCOME";
      readonly status: "DECLARED";
      readonly directionalPriceChange: number;
      readonly directionalPercentChange: number;
    }
  | {
      readonly kind: "STOP_CONTEXT";
      readonly status: "OBSERVED" | "LIMITED";
      readonly levelTouch: PostTradeReviewLevelTouch;
      readonly declaredDistance?: number;
      readonly maximumAdversePriceMove?: number;
    }
  | {
      readonly kind: "TARGET_CONTEXT";
      readonly status: "OBSERVED" | "LIMITED";
      readonly levelTouch: PostTradeReviewLevelTouch;
      readonly reportedExitRelativeToTarget?: "AT_OR_BEYOND" | "BEFORE";
    }
  | {
      readonly kind: "PLAN_GEOMETRY";
      readonly status: "DECLARED" | "LIMITED";
      readonly stopDistance?: number;
      readonly targetDistance?: number;
      readonly targetToStopDistance?: number;
    }
  | {
      readonly kind: "SETUP_SCOPE";
      readonly status: "LIMITED";
      readonly setup: PostTradeReviewSetup;
    }
  | {
      readonly kind: "CHART_STRUCTURE";
      readonly status: "OBSERVED" | "LIMITED";
      readonly ruleVersion: "v1";
      readonly preEntryClosedBarCount: number;
      readonly structure?: PostTradeReviewChartStructure;
      readonly directionRelation?: PostTradeReviewChartStructureDirectionRelation;
    }
  | {
      readonly kind: "CANDLE_STRUCTURE";
      readonly status: "OBSERVED" | "LIMITED";
      readonly ruleVersion: "v1";
      readonly preEntryClosedBarCount: number;
      readonly direction?: PostTradeReviewCandleDirection;
      readonly bodyRangeRatioPercent?: number;
      readonly bodyParticipation?: PostTradeReviewCandleBodyParticipation;
      readonly directionRelation?: PostTradeReviewCandleDirectionRelation;
    };

export interface KeldavoPostTradeReviewAssessment {
  readonly kind: "keldavo.post-trade-review-assessment";
  readonly schemaVersion: typeof KELDAVO_POST_TRADE_REVIEW_CONTRACT_VERSION;
  readonly review: KeldavoPostTradeReview;
  readonly source: {
    readonly snapshotDigest: string;
    readonly provider: string;
    readonly candleCount: number;
    readonly fullBarsBetweenEntryAndExit: number;
    readonly fullBarsBeforeEntry: number;
    readonly coverage: "UNKNOWN";
  };
  readonly facts: KeldavoPostTradeReviewFacts;
  readonly analytics: KeldavoPostTradePerformanceAnalytics;
  readonly observations: readonly PostTradeReviewObservation[];
  readonly reviewChecks: readonly {
    readonly label: string;
    readonly status: "VERIFIED" | "MISSING" | "LIMITED";
    readonly detail: string;
  }[];
  readonly boundaries: {
    readonly setupAssessment:
      | "NOT_YET_IMPLEMENTED"
      | "CHART_STRUCTURE_V1_ONLY"
      | "CANDLE_STRUCTURE_V1_ONLY";
    readonly accountCapital: "NOT_COLLECTED";
    readonly positionSize: "NOT_COLLECTED";
    readonly coverage: "UNKNOWN";
    readonly financialAdvice: "NOT_PROVIDED";
    readonly execution: "UNAVAILABLE";
    readonly performanceAnalytics: "PAST_PRICE_AND_BENCHMARK_FACTS_ONLY";
  };
}

export function createKeldavoPostTradeReview(
  input: KeldavoPostTradeReview,
  now: Date = new Date(),
): KeldavoPostTradeReview {
  assertPostTradeReview(input, now);
  return input;
}

export function assessKeldavoPostTradeReview(input: {
  readonly review: KeldavoPostTradeReview;
  readonly snapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly benchmark?: KeldavoPostTradeMarketBenchmark;
}): KeldavoPostTradeReviewAssessment {
  const review = createKeldavoPostTradeReview(input.review);
  assertHistoricalCandleSnapshotIntegrity(input.snapshot);
  assertSnapshotMatchesReview(review, input.snapshot);

  const fullBars = input.snapshot.candles.filter(
    (candle) =>
      Date.parse(candle.openedAt) >= Date.parse(review.entry.occurredAt) &&
      Date.parse(candle.closedAt) <= Date.parse(review.exit.occurredAt),
  );
  const preEntryBars = input.snapshot.candles.filter(
    (candle) =>
      Date.parse(candle.closedAt) <= Date.parse(review.entry.occurredAt),
  );
  const directionalMultiplier = review.direction === "LONG" ? 1 : -1;
  const realizedDirectionalPriceChange =
    (review.exit.price - review.entry.price) * directionalMultiplier;
  const realizedDirectionalPercentChange =
    (realizedDirectionalPriceChange / review.entry.price) * 100;
  const declaredPosition = reconstructDeclaredPosition(review);
  const priceExtremes = fullBars.flatMap((candle) => [
    Number(candle.candle.high),
    Number(candle.candle.low),
  ]);
  const highest =
    priceExtremes.length === 0 ? undefined : Math.max(...priceExtremes);
  const lowest =
    priceExtremes.length === 0 ? undefined : Math.min(...priceExtremes);
  const maximumFavourablePriceMove =
    highest === undefined || lowest === undefined
      ? undefined
      : review.direction === "LONG"
        ? Math.max(0, highest - review.entry.price)
        : Math.max(0, review.entry.price - lowest);
  const maximumAdversePriceMove =
    highest === undefined || lowest === undefined
      ? undefined
      : review.direction === "LONG"
        ? Math.max(0, review.entry.price - lowest)
        : Math.max(0, highest - review.entry.price);
  const stopLoss = assessLevelTouch({
    level: review.plan.stopLoss,
    candles: fullBars,
  });
  const takeProfit = assessLevelTouch({
    level: review.plan.takeProfit,
    candles: fullBars,
  });
  const postExitBars = input.snapshot.candles.filter(
    (candle) =>
      Date.parse(candle.openedAt) >= Date.parse(review.exit.occurredAt),
  );
  const analytics = createPerformanceAnalytics({
    review,
    preEntryBars,
    postExitBars,
    realizedDirectionalPriceChange,
    ...(input.benchmark === undefined ? {} : { benchmark: input.benchmark }),
  });

  const facts: KeldavoPostTradeReviewFacts = {
    realizedDirectionalPriceChange,
    realizedDirectionalPercentChange,
    ...(review.declaredLeverage === undefined
      ? {}
      : { declaredLeverage: review.declaredLeverage }),
    ...(maximumFavourablePriceMove === undefined
      ? {}
      : { maximumFavourablePriceMove }),
    ...(maximumAdversePriceMove === undefined
      ? {}
      : { maximumAdversePriceMove }),
    stopLoss,
    takeProfit,
    ...(declaredPosition === undefined ? {} : { declaredPosition }),
  };

  return {
    kind: "keldavo.post-trade-review-assessment",
    schemaVersion: KELDAVO_POST_TRADE_REVIEW_CONTRACT_VERSION,
    review,
    source: {
      snapshotDigest: input.snapshot.integrity.contentDigest,
      provider: input.snapshot.provider.sourceId,
      candleCount: input.snapshot.candles.length,
      fullBarsBetweenEntryAndExit: fullBars.length,
      fullBarsBeforeEntry: preEntryBars.length,
      coverage: input.snapshot.coverage.status,
    },
    facts,
    analytics,
    observations: createReviewObservations({
      review,
      facts,
      fullBars: fullBars.length,
      preEntryBars,
    }),
    reviewChecks: createReviewChecks({
      review,
      fullBars: fullBars.length,
      preEntryBars: preEntryBars.length,
    }),
    boundaries: {
      setupAssessment:
        review.setup === "CHART_STRUCTURE"
          ? "CHART_STRUCTURE_V1_ONLY"
          : review.setup === "CANDLE_STRUCTURE"
            ? "CANDLE_STRUCTURE_V1_ONLY"
            : "NOT_YET_IMPLEMENTED",
      accountCapital: "NOT_COLLECTED",
      positionSize: "NOT_COLLECTED",
      coverage: "UNKNOWN",
      financialAdvice: "NOT_PROVIDED",
      execution: "UNAVAILABLE",
      performanceAnalytics: "PAST_PRICE_AND_BENCHMARK_FACTS_ONLY",
    },
  };
}

function createPerformanceAnalytics(input: {
  readonly review: KeldavoPostTradeReview;
  readonly preEntryBars: readonly AtlasResearchHistoricalCandle[];
  readonly postExitBars: readonly AtlasResearchHistoricalCandle[];
  readonly realizedDirectionalPriceChange: number;
  readonly benchmark?: KeldavoPostTradeMarketBenchmark;
}): KeldavoPostTradePerformanceAnalytics {
  const ema20 = calculateEma(input.preEntryBars, 20);
  const atr14 = calculateAtr(input.preEntryBars, 14);
  const realizedRMultiple = calculateRealizedRMultiple({
    review: input.review,
    realizedDirectionalPriceChange: input.realizedDirectionalPriceChange,
  });
  const postExitReference = calculatePostExitReference({
    review: input.review,
    postExitBars: input.postExitBars,
    atr14,
  });
  const limitations: string[] = [];
  if (ema20 === undefined) {
    limitations.push(
      "EMA20 needs 20 closed provider candles before the declared entry.",
    );
  }
  if (atr14 === undefined) {
    limitations.push(
      "ATR14 needs 15 closed provider candles before the declared entry.",
    );
  }
  if (input.review.plan.stopLoss === undefined) {
    limitations.push(
      "Realized R is unavailable because no stop loss was declared.",
    );
  }
  if (input.postExitBars.length === 0) {
    limitations.push(
      "No closed provider candle opened after the declared exit was returned.",
    );
  }

  const venuePercentChange =
    ((input.review.exit.price - input.review.entry.price) /
      input.review.entry.price) *
    100;
  const benchmark =
    input.benchmark === undefined
      ? undefined
      : {
          ...input.benchmark,
          venuePercentChange,
          venueMinusBenchmarkPercent:
            venuePercentChange - input.benchmark.percentChange,
        };

  return {
    state:
      ema20 !== undefined ||
      atr14 !== undefined ||
      realizedRMultiple !== undefined ||
      postExitReference !== undefined ||
      benchmark !== undefined
        ? "OBSERVED"
        : "LIMITED",
    preEntryClosedBarCount: input.preEntryBars.length,
    ...(ema20 === undefined ? {} : { ema20 }),
    ...(ema20 === undefined
      ? {}
      : {
          entryVsEma20Percent:
            ((input.review.entry.price - ema20) / ema20) * 100,
        }),
    ...(atr14 === undefined ? {} : { atr14 }),
    ...(atr14 === undefined
      ? {}
      : {
          realizedMoveInAtr14: input.realizedDirectionalPriceChange / atr14,
        }),
    ...(realizedRMultiple === undefined ? {} : { realizedRMultiple }),
    ...(postExitReference === undefined ? {} : { postExitReference }),
    ...(benchmark === undefined ? {} : { benchmark }),
    limitations,
  };
}

function calculateEma(
  candles: readonly AtlasResearchHistoricalCandle[],
  period: number,
): number | undefined {
  if (candles.length < period) return undefined;
  const closes = candles.map((candle) => Number(candle.candle.close));
  let ema =
    closes.slice(0, period).reduce((sum, close) => sum + close, 0) / period;
  const multiplier = 2 / (period + 1);
  for (const close of closes.slice(period)) {
    ema = close * multiplier + ema * (1 - multiplier);
  }
  return ema;
}

function calculateAtr(
  candles: readonly AtlasResearchHistoricalCandle[],
  period: number,
): number | undefined {
  if (candles.length < period + 1) return undefined;
  const selected = candles.slice(-(period + 1));
  const trueRanges = selected.slice(1).map((candle, index) => {
    const previousClose = Number(selected[index]!.candle.close);
    const high = Number(candle.candle.high);
    const low = Number(candle.candle.low);
    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose),
    );
  });
  return trueRanges.reduce((sum, range) => sum + range, 0) / period;
}

function calculateRealizedRMultiple(input: {
  readonly review: KeldavoPostTradeReview;
  readonly realizedDirectionalPriceChange: number;
}): number | undefined {
  const stopLoss = input.review.plan.stopLoss;
  if (stopLoss === undefined) return undefined;
  return (
    input.realizedDirectionalPriceChange /
    Math.abs(input.review.entry.price - stopLoss)
  );
}

function calculatePostExitReference(input: {
  readonly review: KeldavoPostTradeReview;
  readonly postExitBars: readonly AtlasResearchHistoricalCandle[];
  readonly atr14: number | undefined;
}): KeldavoPostTradePerformanceAnalytics["postExitReference"] {
  if (input.postExitBars.length === 0) return undefined;
  const selected = input.postExitBars.reduce(
    (best, candle) => {
      if (best === undefined) return candle;
      const bestPrice =
        input.review.direction === "LONG"
          ? Number(best.candle.high)
          : Number(best.candle.low);
      const candidatePrice =
        input.review.direction === "LONG"
          ? Number(candle.candle.high)
          : Number(candle.candle.low);
      return input.review.direction === "LONG"
        ? candidatePrice > bestPrice
          ? candle
          : best
        : candidatePrice < bestPrice
          ? candle
          : best;
    },
    undefined as AtlasResearchHistoricalCandle | undefined,
  );
  if (selected === undefined) return undefined;
  const favorableExtension =
    input.review.direction === "LONG"
      ? Math.max(0, Number(selected.candle.high) - input.review.exit.price)
      : Math.max(0, input.review.exit.price - Number(selected.candle.low));
  const minutesAfterExit = Math.round(
    (Date.parse(selected.openedAt) - Date.parse(input.review.exit.occurredAt)) /
      60_000,
  );
  return {
    observedAt: selected.openedAt,
    minutesAfterExit,
    ...(input.atr14 === undefined
      ? {}
      : { favorableExtensionInAtr14: favorableExtension / input.atr14 }),
  };
}

function assertPostTradeReview(input: KeldavoPostTradeReview, now: Date): void {
  if (input.kind !== "keldavo.post-trade-review") {
    throw new Error("Post-trade review kind is invalid.");
  }
  if (input.schemaVersion !== KELDAVO_POST_TRADE_REVIEW_CONTRACT_VERSION) {
    throw new Error("Post-trade review schema version is unsupported.");
  }
  if (input.mode !== "POST_TRADE_REVIEW") {
    throw new Error("Post-trade review mode is invalid.");
  }
  assertIdentifier(input.reviewId, "reviewId");
  assertCanonicalInstrument(input.instrument);
  assertUtcTimestamp(input.entry.occurredAt, "entry.occurredAt");
  assertUtcTimestamp(input.exit.occurredAt, "exit.occurredAt");
  assertPositiveFinite(input.entry.price, "entry.price");
  assertPositiveFinite(input.exit.price, "exit.price");
  if (input.entry.notionalUsd !== undefined) {
    assertPositiveFinite(input.entry.notionalUsd, "entry.notionalUsd");
  }
  if (input.entry.declaredAmountUsd !== undefined) {
    assertPositiveFinite(
      input.entry.declaredAmountUsd,
      "entry.declaredAmountUsd",
    );
  }
  assertAdditionalLevels(input, now);
  if (input.declaredLeverage !== undefined) {
    assertPositiveFinite(input.declaredLeverage, "declaredLeverage");
    if (input.declaredLeverage < 1) {
      throw new Error("declaredLeverage must be at least 1.");
    }
  }
  if (
    input.entryAmountBasis !== undefined &&
    input.entryAmountBasis !== "POSITION_VALUE" &&
    input.entryAmountBasis !== "MARGIN"
  ) {
    throw new Error("entryAmountBasis is unsupported.");
  }
  if (
    input.entryAmountBasis === "MARGIN" &&
    input.declaredLeverage === undefined
  ) {
    throw new Error("Margin-based entries require declared leverage.");
  }
  if (
    input.instrument.marketType === "SPOT" &&
    input.declaredLeverage !== undefined
  ) {
    throw new Error("Spot reviews cannot declare leverage.");
  }
  if (
    input.instrument.marketType === "SPOT" &&
    input.entryAmountBasis === "MARGIN"
  ) {
    throw new Error("Spot reviews use cash position value, not margin.");
  }
  if (!isReviewInterval(input.interval)) {
    throw new Error("Post-trade review interval must be 1m, 5m, 15m, or 1h.");
  }
  if (input.direction !== "LONG" && input.direction !== "SHORT") {
    throw new Error("Post-trade review direction must be LONG or SHORT.");
  }
  if (!isPostTradeReviewSetup(input.setup)) {
    throw new Error("Post-trade review setup is unsupported.");
  }
  if (Date.parse(input.entry.occurredAt) >= Date.parse(input.exit.occurredAt)) {
    throw new Error("Post-trade exit must be after entry.");
  }
  if (Date.parse(input.exit.occurredAt) > now.getTime()) {
    throw new Error("Post-trade review cannot use a future exit time.");
  }
  assertProviderScope(input.instrument);
  assertPlanGeometry(input);
  if (
    input.boundaries.accountCapital !== "NOT_COLLECTED" ||
    input.boundaries.positionSize !== "NOT_COLLECTED" ||
    input.boundaries.financialAdvice !== "NOT_PROVIDED" ||
    input.boundaries.execution !== "UNAVAILABLE"
  ) {
    throw new Error("Post-trade review safety boundaries are invalid.");
  }
}

function assertAdditionalLevels(
  input: KeldavoPostTradeReview,
  now: Date,
): void {
  const entryAt = Date.parse(input.entry.occurredAt);
  const exitAt = Date.parse(input.exit.occurredAt);
  const assertLevels = (
    levels:
      | readonly { readonly occurredAt: string; readonly price: number }[]
      | undefined,
    label: string,
  ) => {
    if (levels === undefined) return;
    if (levels.length > 2)
      throw new Error(`${label} supports at most two additional records.`);
    let previous = entryAt;
    for (const [index, level] of levels.entries()) {
      assertUtcTimestamp(level.occurredAt, `${label}[${index}].occurredAt`);
      assertPositiveFinite(level.price, `${label}[${index}].price`);
      const occurredAt = Date.parse(level.occurredAt);
      if (
        occurredAt <= entryAt ||
        occurredAt >= exitAt ||
        occurredAt > now.getTime()
      ) {
        throw new Error(
          `${label}[${index}] must fall after the first entry and before the final exit.`,
        );
      }
      if (occurredAt <= previous)
        throw new Error(`${label} records must be in chronological order.`);
      previous = occurredAt;
    }
  };
  assertLevels(input.additionalEntries, "additionalEntries");
  assertLevels(input.plan.additionalStopLosses, "additionalStopLosses");
  assertLevels(input.plan.additionalTakeProfits, "additionalTakeProfits");
  for (const [index, entry] of (input.additionalEntries ?? []).entries()) {
    if (entry.notionalUsd !== undefined) {
      assertPositiveFinite(
        entry.notionalUsd,
        `additionalEntries[${index}].notionalUsd`,
      );
    }
    if (entry.declaredAmountUsd !== undefined) {
      assertPositiveFinite(
        entry.declaredAmountUsd,
        `additionalEntries[${index}].declaredAmountUsd`,
      );
    }
  }
  const exits = [...(input.additionalExits ?? []), input.exit];
  if ((input.additionalExits?.length ?? 0) > 2) {
    throw new Error("additionalExits supports at most two additional records.");
  }
  let previousExitAt = entryAt;
  let totalExitShare = 0;
  for (const [index, exit] of exits.entries()) {
    assertUtcTimestamp(exit.occurredAt, `exit[${index}].occurredAt`);
    assertPositiveFinite(exit.price, `exit[${index}].price`);
    const occurredAt = Date.parse(exit.occurredAt);
    if (occurredAt > now.getTime()) {
      throw new Error("Post-trade review cannot use a future exit time.");
    }
    if (occurredAt <= entryAt) {
      throw new Error(`exit[${index}] must fall after the first entry.`);
    }
    if (occurredAt <= previousExitAt) {
      throw new Error("Actual exits must be in chronological order.");
    }
    previousExitAt = occurredAt;
    const share =
      exit.closedSharePercent ?? (exits.length === 1 ? 100 : undefined);
    if (
      share === undefined ||
      !Number.isFinite(share) ||
      share <= 0 ||
      share > 100
    ) {
      throw new Error("Each actual exit needs a share between 0 and 100%.");
    }
    totalExitShare += share;
    if (exit.kind !== undefined && !isPostTradeReviewExitKind(exit.kind)) {
      throw new Error("Actual exit kind is unsupported.");
    }
  }
  if (Math.abs(totalExitShare - 100) > 0.0001) {
    throw new Error("Actual exit shares must add up to 100%.");
  }
}

function isPostTradeReviewExitKind(
  value: string,
): value is PostTradeReviewExitKind {
  return value === "TAKE_PROFIT" || value === "STOP_LOSS" || value === "MANUAL";
}

function reconstructDeclaredPosition(
  review: KeldavoPostTradeReview,
): KeldavoPostTradeReviewFacts["declaredPosition"] | undefined {
  const entries = [review.entry, ...(review.additionalEntries ?? [])];
  if (entries.some((entry) => entry.notionalUsd === undefined))
    return undefined;
  const totalEntryNotionalUsd = entries.reduce(
    (total, entry) => total + (entry.notionalUsd ?? 0),
    0,
  );
  const totalBaseUnits = entries.reduce(
    (total, entry) => total + (entry.notionalUsd ?? 0) / entry.price,
    0,
  );
  if (totalEntryNotionalUsd <= 0 || totalBaseUnits <= 0) return undefined;
  const exits = [...(review.additionalExits ?? []), review.exit];
  const averageExitPrice = exits.reduce(
    (total, exit) =>
      total + exit.price * ((exit.closedSharePercent ?? 100) / 100),
    0,
  );
  const averageEntryPrice = totalEntryNotionalUsd / totalBaseUnits;
  const directionalMultiplier = review.direction === "LONG" ? 1 : -1;
  const declaredGrossPnlUsd =
    (averageExitPrice - averageEntryPrice) *
    totalBaseUnits *
    directionalMultiplier;
  const totalDeclaredMarginUsd =
    review.instrument.marketType !== "PERPETUAL" ||
    review.declaredLeverage === undefined
      ? undefined
      : review.entryAmountBasis === "MARGIN"
        ? entries.reduce(
            (total, entry) => total + (entry.declaredAmountUsd ?? 0),
            0,
          )
        : totalEntryNotionalUsd / review.declaredLeverage;
  return {
    totalEntryNotionalUsd,
    ...(totalDeclaredMarginUsd === undefined ? {} : { totalDeclaredMarginUsd }),
    totalBaseUnits,
    averageEntryPrice,
    averageExitPrice,
    declaredGrossPnlUsd,
    declaredGrossPnlPercent:
      (declaredGrossPnlUsd / totalEntryNotionalUsd) * 100,
    ...(totalDeclaredMarginUsd === undefined || totalDeclaredMarginUsd <= 0
      ? {}
      : {
          returnOnDeclaredMarginPercent:
            (declaredGrossPnlUsd / totalDeclaredMarginUsd) * 100,
        }),
  };
}

function assertProviderScope(instrument: CanonicalInstrument): void {
  if (instrument.venue === "BITSTAMP" && instrument.marketType === "SPOT")
    return;
  if (
    instrument.venue === "HYPERLIQUID" &&
    instrument.marketType === "PERPETUAL"
  )
    return;
  if (
    instrument.venue === "BINANCE_USDSM" &&
    instrument.marketType === "PERPETUAL"
  )
    return;
  throw new Error(
    "Post-trade review supports Bitstamp spot plus separate Hyperliquid and Binance USDⓈ-M perpetual sources.",
  );
}

function assertPlanGeometry(input: KeldavoPostTradeReview): void {
  if (input.plan.stopLoss !== undefined) {
    assertPositiveFinite(input.plan.stopLoss, "plan.stopLoss");
  }
  if (input.plan.takeProfit !== undefined) {
    assertPositiveFinite(input.plan.takeProfit, "plan.takeProfit");
  }
  if (
    input.direction === "LONG" &&
    input.plan.stopLoss !== undefined &&
    input.plan.stopLoss >= input.entry.price
  ) {
    throw new Error("A long review stop loss must be below entry.");
  }
  if (
    input.direction === "SHORT" &&
    input.plan.stopLoss !== undefined &&
    input.plan.stopLoss <= input.entry.price
  ) {
    throw new Error("A short review stop loss must be above entry.");
  }
  if (
    input.direction === "LONG" &&
    input.plan.takeProfit !== undefined &&
    input.plan.takeProfit <= input.entry.price
  ) {
    throw new Error("A long review take profit must be above entry.");
  }
  if (
    input.direction === "SHORT" &&
    input.plan.takeProfit !== undefined &&
    input.plan.takeProfit >= input.entry.price
  ) {
    throw new Error("A short review take profit must be below entry.");
  }
}

function assertSnapshotMatchesReview(
  review: KeldavoPostTradeReview,
  snapshot: AtlasResearchHistoricalCandleSnapshot,
): void {
  const query = snapshot.query;
  if (
    query.instrument.venue !== review.instrument.venue ||
    query.instrument.marketType !== review.instrument.marketType ||
    query.instrument.canonicalSymbol !== review.instrument.canonicalSymbol ||
    query.interval !== review.interval
  ) {
    throw new Error(
      "Provider candle snapshot does not match the reviewed trade.",
    );
  }
}

function assessLevelTouch(input: {
  readonly level: number | undefined;
  readonly candles: readonly AtlasResearchHistoricalCandleSnapshot["candles"][number][];
}): PostTradeReviewLevelTouch {
  const level = input.level;
  if (level === undefined) return "NOT_DECLARED";
  return input.candles.some(
    (candle) =>
      Number(candle.candle.low) <= level && Number(candle.candle.high) >= level,
  )
    ? "TOUCHED_IN_FULL_BARS"
    : "NOT_REACHED_IN_FULL_BARS";
}

function createReviewObservations(input: {
  readonly review: KeldavoPostTradeReview;
  readonly facts: KeldavoPostTradeReviewFacts;
  readonly fullBars: number;
  readonly preEntryBars: readonly AtlasResearchHistoricalCandleSnapshot["candles"][number][];
}): readonly PostTradeReviewObservation[] {
  const declaredStopLoss = input.review.plan.stopLoss;
  const stopContext: PostTradeReviewObservation =
    declaredStopLoss === undefined ||
    input.fullBars === 0 ||
    input.facts.maximumAdversePriceMove === undefined
      ? {
          kind: "STOP_CONTEXT",
          status: "LIMITED",
          levelTouch: input.facts.stopLoss,
        }
      : {
          kind: "STOP_CONTEXT",
          status: "OBSERVED",
          levelTouch: input.facts.stopLoss,
          declaredDistance: Math.abs(
            input.review.entry.price - declaredStopLoss,
          ),
          maximumAdversePriceMove: input.facts.maximumAdversePriceMove,
        };
  const targetContext: PostTradeReviewObservation =
    input.review.plan.takeProfit === undefined || input.fullBars === 0
      ? {
          kind: "TARGET_CONTEXT",
          status: "LIMITED",
          levelTouch: input.facts.takeProfit,
        }
      : {
          kind: "TARGET_CONTEXT",
          status: "OBSERVED",
          levelTouch: input.facts.takeProfit,
          reportedExitRelativeToTarget: isExitAtOrBeyondTarget(input.review)
            ? "AT_OR_BEYOND"
            : "BEFORE",
        };
  const planGeometry: PostTradeReviewObservation =
    input.review.plan.stopLoss === undefined ||
    input.review.plan.takeProfit === undefined
      ? { kind: "PLAN_GEOMETRY", status: "LIMITED" }
      : createPlanGeometryObservation(input.review);

  const setupObservation =
    input.review.setup === "CHART_STRUCTURE"
      ? createChartStructureObservation({
          review: input.review,
          preEntryBars: input.preEntryBars,
        })
      : input.review.setup === "CANDLE_STRUCTURE"
        ? createCandleStructureObservation({
            review: input.review,
            preEntryBars: input.preEntryBars,
          })
        : ({
            kind: "SETUP_SCOPE",
            status: "LIMITED",
            setup: input.review.setup,
          } satisfies PostTradeReviewObservation);

  return [
    {
      kind: "DECLARED_OUTCOME",
      status: "DECLARED",
      directionalPriceChange: input.facts.realizedDirectionalPriceChange,
      directionalPercentChange: input.facts.realizedDirectionalPercentChange,
    },
    stopContext,
    targetContext,
    planGeometry,
    setupObservation,
  ];
}

function createChartStructureObservation(input: {
  readonly review: KeldavoPostTradeReview;
  readonly preEntryBars: readonly AtlasResearchHistoricalCandleSnapshot["candles"][number][];
}): PostTradeReviewObservation {
  const bars = input.preEntryBars.slice(-3);
  if (bars.length < 3) {
    return {
      kind: "CHART_STRUCTURE",
      status: "LIMITED",
      ruleVersion: "v1",
      preEntryClosedBarCount: bars.length,
    };
  }

  const structure = classifyThreeBarStructure(bars);
  return {
    kind: "CHART_STRUCTURE",
    status: "OBSERVED",
    ruleVersion: "v1",
    preEntryClosedBarCount: bars.length,
    structure,
    directionRelation: relateStructureToDirection({
      structure,
      direction: input.review.direction,
    }),
  };
}

function createCandleStructureObservation(input: {
  readonly review: KeldavoPostTradeReview;
  readonly preEntryBars: readonly AtlasResearchHistoricalCandleSnapshot["candles"][number][];
}): PostTradeReviewObservation {
  const bar = input.preEntryBars.at(-1);
  if (bar === undefined) {
    return {
      kind: "CANDLE_STRUCTURE",
      status: "LIMITED",
      ruleVersion: "v1",
      preEntryClosedBarCount: 0,
    };
  }

  const open = Number(bar.candle.open);
  const high = Number(bar.candle.high);
  const low = Number(bar.candle.low);
  const close = Number(bar.candle.close);
  const range = high - low;
  const bodyRangeRatioPercent =
    range > 0 ? (Math.abs(close - open) / range) * 100 : 0;
  const direction: PostTradeReviewCandleDirection =
    close > open ? "BULLISH" : close < open ? "BEARISH" : "NEUTRAL";

  return {
    kind: "CANDLE_STRUCTURE",
    status: "OBSERVED",
    ruleVersion: "v1",
    preEntryClosedBarCount: 1,
    direction,
    bodyRangeRatioPercent,
    bodyParticipation: classifyCandleBodyParticipation(bodyRangeRatioPercent),
    directionRelation: relateCandleToDirection({
      direction,
      declaredDirection: input.review.direction,
    }),
  };
}

function classifyCandleBodyParticipation(
  bodyRangeRatioPercent: number,
): PostTradeReviewCandleBodyParticipation {
  if (bodyRangeRatioPercent >= 60) return "LARGE";
  if (bodyRangeRatioPercent >= 30) return "BALANCED";
  return "SMALL";
}

function relateCandleToDirection(input: {
  readonly direction: PostTradeReviewCandleDirection;
  readonly declaredDirection: PostTradeReviewDirection;
}): PostTradeReviewCandleDirectionRelation {
  if (input.direction === "NEUTRAL") return "NEUTRAL";
  const upward = input.direction === "BULLISH";
  return (input.declaredDirection === "LONG") === upward
    ? "CONSISTENT_WITH_DECLARED_DIRECTION"
    : "OPPOSED_TO_DECLARED_DIRECTION";
}

function classifyThreeBarStructure(
  bars: readonly AtlasResearchHistoricalCandleSnapshot["candles"][number][],
): PostTradeReviewChartStructure {
  const [first, second, third] = bars;
  if (first === undefined || second === undefined || third === undefined) {
    return "MIXED";
  }
  const highs = [first, second, third].map((bar) => Number(bar.candle.high));
  const lows = [first, second, third].map((bar) => Number(bar.candle.low));
  const higherHighsAndLows =
    highs[0]! < highs[1]! &&
    highs[1]! < highs[2]! &&
    lows[0]! < lows[1]! &&
    lows[1]! < lows[2]!;
  if (higherHighsAndLows) return "HIGHER_HIGHS_AND_LOWS";
  const lowerHighsAndLows =
    highs[0]! > highs[1]! &&
    highs[1]! > highs[2]! &&
    lows[0]! > lows[1]! &&
    lows[1]! > lows[2]!;
  return lowerHighsAndLows ? "LOWER_HIGHS_AND_LOWS" : "MIXED";
}

function relateStructureToDirection(input: {
  readonly structure: PostTradeReviewChartStructure;
  readonly direction: PostTradeReviewDirection;
}): PostTradeReviewChartStructureDirectionRelation {
  if (input.structure === "MIXED") return "MIXED";
  const upward = input.structure === "HIGHER_HIGHS_AND_LOWS";
  return (input.direction === "LONG") === upward
    ? "CONSISTENT_WITH_DECLARED_DIRECTION"
    : "OPPOSED_TO_DECLARED_DIRECTION";
}

function createPlanGeometryObservation(
  review: KeldavoPostTradeReview,
): PostTradeReviewObservation {
  const stopLoss = review.plan.stopLoss;
  const takeProfit = review.plan.takeProfit;
  if (stopLoss === undefined || takeProfit === undefined) {
    return { kind: "PLAN_GEOMETRY", status: "LIMITED" };
  }
  const stopDistance = Math.abs(review.entry.price - stopLoss);
  const targetDistance = Math.abs(takeProfit - review.entry.price);
  return {
    kind: "PLAN_GEOMETRY",
    status: "DECLARED",
    stopDistance,
    targetDistance,
    targetToStopDistance: targetDistance / stopDistance,
  };
}

function isExitAtOrBeyondTarget(review: KeldavoPostTradeReview): boolean {
  const target = review.plan.takeProfit;
  if (target === undefined) return false;
  return review.direction === "LONG"
    ? review.exit.price >= target
    : review.exit.price <= target;
}

function createReviewChecks(input: {
  readonly review: KeldavoPostTradeReview;
  readonly fullBars: number;
  readonly preEntryBars: number;
}): KeldavoPostTradeReviewAssessment["reviewChecks"] {
  return [
    {
      label: "Trade facts",
      status: "VERIFIED",
      detail:
        "Direction, entry, exit and their timestamps were declared by the trader.",
    },
    {
      label: "Plan",
      status:
        input.review.plan.stopLoss === undefined &&
        input.review.plan.takeProfit === undefined
          ? "MISSING"
          : "VERIFIED",
      detail:
        input.review.plan.stopLoss === undefined &&
        input.review.plan.takeProfit === undefined
          ? "No stop loss or take profit was declared, so plan adherence cannot be checked."
          : "Declared stop loss and/or take profit can be compared with the provider candles.",
    },
    {
      label: "Between-entry-and-exit evidence",
      status: input.fullBars === 0 ? "LIMITED" : "VERIFIED",
      detail:
        input.fullBars === 0
          ? "No complete source candle falls fully between entry and exit at the selected interval."
          : `${input.fullBars} complete source candle${input.fullBars === 1 ? "" : "s"} fall between entry and exit.`,
    },
    createSetupReviewCheck(input),
  ];
}

function createSetupReviewCheck(input: {
  readonly review: KeldavoPostTradeReview;
  readonly preEntryBars: number;
}): KeldavoPostTradeReviewAssessment["reviewChecks"][number] {
  if (input.review.setup === "CHART_STRUCTURE") {
    return input.preEntryBars >= 3
      ? {
          label: "Setup",
          status: "VERIFIED",
          detail:
            "Chart structure v1 compared the three latest source candles fully closed before entry for higher highs/lows, lower highs/lows or a mixed sequence. This is a factual pre-entry description, not a setup score or trade judgment.",
        }
      : {
          label: "Setup",
          status: "LIMITED",
          detail: `Chart structure v1 needs three source candles fully closed before entry; only ${input.preEntryBars} ${input.preEntryBars === 1 ? "bar was" : "bars were"} available.`,
        };
  }

  if (input.review.setup === "CANDLE_STRUCTURE") {
    return input.preEntryBars >= 1
      ? {
          label: "Setup",
          status: "VERIFIED",
          detail:
            "Candle structure v1 described the final source candle fully closed before entry: its direction and body share of range. This is a factual pre-entry description, not a pattern score or trade judgment.",
        }
      : {
          label: "Setup",
          status: "LIMITED",
          detail:
            "Candle structure v1 needs one source candle fully closed before entry; none was available.",
        };
  }

  return {
    label: "Setup",
    status: "LIMITED",
    detail: `${setupLabel(input.review.setup)} was declared, but its protocol-specific review is not yet implemented in this first review stage.`,
  };
}

function setupLabel(value: PostTradeReviewSetup): string {
  return {
    CHART_STRUCTURE: "Chart structure",
    CANDLE_STRUCTURE: "Candle structure",
    SWING_TRADE: "Swing trade",
    EMA_BOUNCE: "EMA bounce",
    BREAKOUT_RETEST: "Breakout and retest",
    DISCRETIONARY: "Discretionary context",
  }[value];
}

function assertPositiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a finite positive number.`);
  }
}

function isReviewInterval(value: string): value is ResearchCandleInterval {
  return value === "1m" || value === "5m" || value === "15m" || value === "1h";
}

function isPostTradeReviewSetup(value: string): value is PostTradeReviewSetup {
  return (
    value === "CHART_STRUCTURE" ||
    value === "CANDLE_STRUCTURE" ||
    value === "SWING_TRADE" ||
    value === "EMA_BOUNCE" ||
    value === "BREAKOUT_RETEST" ||
    value === "DISCRETIONARY"
  );
}
