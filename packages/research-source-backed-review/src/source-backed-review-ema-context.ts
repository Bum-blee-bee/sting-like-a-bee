import type { AtlasResearchHistoricalCandleSnapshot } from "@atlas/contracts";

export const SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS = 200;
const CLOUD_STANDARD_DEVIATION_PERIOD = 100;

export interface SourceBackedReviewEmaCloudPoint {
  readonly openedAt: string;
  readonly close: number;
  readonly ema5: number;
  readonly ema13: number;
  readonly ema50: number;
  readonly ema200: number;
  readonly cloudUpper: number;
  readonly cloudLower: number;
}

export type SourceBackedReviewEmaCloudContext =
  | {
      readonly status: "AVAILABLE";
      readonly reason: string;
      readonly sourceBarCount: number;
      readonly requiredBarCount: typeof SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS;
      readonly focusStartAt: string;
      readonly points: readonly SourceBackedReviewEmaCloudPoint[];
    }
  | {
      readonly status: "UNAVAILABLE";
      readonly reason: string;
      readonly sourceBarCount: number;
      readonly requiredBarCount: typeof SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS;
      readonly focusStartAt: string;
    };

/**
 * Derives display-only EMA/cloud values from one digest-verified 15m source
 * snapshot. This is a contextual observation aid, never a setup or trade
 * classification. The calculation mirrors the documented fixed periods and
 * requires 200 contiguous closed bars before exposing a context series.
 */
export function deriveSourceBackedReviewEmaCloudContext(input: {
  readonly structureSnapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly focusStartAt: string;
}): SourceBackedReviewEmaCloudContext {
  const snapshot = input.structureSnapshot;
  const sourceBarCount = snapshot.candles.length;
  const unavailable = (reason: string): SourceBackedReviewEmaCloudContext => ({
    status: "UNAVAILABLE",
    reason,
    sourceBarCount,
    requiredBarCount: SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS,
    focusStartAt: input.focusStartAt,
  });
  const focusStartMilliseconds = Date.parse(input.focusStartAt);

  if (snapshot.query.interval !== "15m") {
    return unavailable("EMA/cloud context requires a 15m structure snapshot.");
  }
  if (!Number.isFinite(focusStartMilliseconds)) {
    return unavailable("The requested review focus timestamp is invalid.");
  }
  if (focusStartMilliseconds < Date.parse(snapshot.query.startAt)) {
    return unavailable(
      "The requested review focus starts before the sealed 15m source context.",
    );
  }
  if (focusStartMilliseconds > Date.parse(snapshot.query.endAt)) {
    return unavailable(
      "The requested review focus starts after the sealed 15m source context.",
    );
  }
  if (sourceBarCount < SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS) {
    return unavailable(
      "EMA/cloud context is unavailable because the sealed 15m source context contains fewer than 200 closed bars.",
    );
  }
  if (!hasContiguousFifteenMinuteBars(snapshot)) {
    return unavailable(
      "EMA/cloud context is unavailable because the sealed 15m source context is not contiguous.",
    );
  }

  const closes = snapshot.candles.map((historicalCandle) =>
    parseClose(historicalCandle.candle.close),
  );
  if (closes.some((close) => close === undefined)) {
    return unavailable(
      "EMA/cloud context is unavailable because a sealed 15m close is not finite.",
    );
  }
  const numericCloses = closes as readonly number[];
  const ema5 = ema(numericCloses, 5);
  const ema13 = ema(numericCloses, 13);
  const ema50 = ema(numericCloses, 50);
  const ema200 = ema(numericCloses, 200);
  const deviations = rollingPopulationStandardDeviation(
    numericCloses,
    CLOUD_STANDARD_DEVIATION_PERIOD,
  );
  const points = snapshot.candles.flatMap((historicalCandle, index) => {
    if (Date.parse(historicalCandle.openedAt) < focusStartMilliseconds) {
      return [];
    }
    const values = [
      numericCloses[index],
      ema5[index],
      ema13[index],
      ema50[index],
      ema200[index],
      deviations[index],
    ];
    if (values.some((value) => value === undefined)) {
      return [];
    }
    const [close, fast, signal, cloudCentre, baseline, deviation] = values as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const cloudWidth = deviation / 4;
    return [
      {
        openedAt: historicalCandle.openedAt,
        close,
        ema5: fast,
        ema13: signal,
        ema50: cloudCentre,
        ema200: baseline,
        cloudUpper: cloudCentre + cloudWidth,
        cloudLower: cloudCentre - cloudWidth,
      },
    ];
  });

  if (points.length === 0) {
    return unavailable(
      "EMA/cloud context is unavailable because no fully warmed closed 15m bar exists in the requested review focus.",
    );
  }
  return {
    status: "AVAILABLE",
    reason:
      "EMA 5/13/50/200 and the symmetric EMA50 cloud are derived from the sealed contiguous closed 15m context only.",
    sourceBarCount,
    requiredBarCount: SOURCE_BACKED_REVIEW_EMA_CONTEXT_MINIMUM_BARS,
    focusStartAt: input.focusStartAt,
    points,
  };
}

function hasContiguousFifteenMinuteBars(
  snapshot: AtlasResearchHistoricalCandleSnapshot,
): boolean {
  const intervalMilliseconds = 15 * 60_000;
  return snapshot.candles.every((historicalCandle, index) => {
    if (index === 0) {
      return true;
    }
    const previous = snapshot.candles[index - 1]!;
    return (
      Date.parse(historicalCandle.openedAt) - Date.parse(previous.openedAt) ===
      intervalMilliseconds
    );
  });
}

function parseClose(value: string): number | undefined {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function ema(
  values: readonly number[],
  period: number,
): readonly (number | undefined)[] {
  const results: (number | undefined)[] = Array.from(
    { length: values.length },
    () => undefined,
  );
  if (values.length < period) {
    return results;
  }
  const multiplier = 2 / (period + 1);
  let previous = average(values.slice(0, period));
  results[period - 1] = previous;
  for (let index = period; index < values.length; index += 1) {
    previous = values[index]! * multiplier + previous * (1 - multiplier);
    results[index] = previous;
  }
  return results;
}

function rollingPopulationStandardDeviation(
  values: readonly number[],
  period: number,
): readonly (number | undefined)[] {
  return values.map((_, index) => {
    if (index + 1 < period) {
      return undefined;
    }
    const window = values.slice(index + 1 - period, index + 1);
    const mean = average(window);
    return Math.sqrt(
      window.reduce((sum, value) => sum + (value - mean) ** 2, 0) / period,
    );
  });
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
