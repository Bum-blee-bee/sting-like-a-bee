import type { CoinMarketCapMarketContext } from "./coinmarketcap-market-context-source.js";

export const COINMARKETCAP_MARKET_CONTEXT_SNAPSHOT_COMPARISON_CONTRACT_VERSION =
  "v1";

export type CoinMarketCapMarketContextSnapshotMetricId =
  | "BTC_USD_QUOTE"
  | "ETH_USD_QUOTE"
  | "SOL_USD_QUOTE"
  | "TOTAL_MARKET_CAP_USD"
  | "CMC100_INDEX"
  | "FEAR_AND_GREED_INDEX"
  | "ALTCOIN_SEASON_INDEX"
  | "TOP_100_ADVANCING_ASSET_COUNT"
  | "TOP_100_DECLINING_ASSET_COUNT"
  | "TOP_100_EQUAL_WEIGHTED_CHANGE_24H";

export type CoinMarketCapMarketContextSnapshotMetricUnit =
  "USD" | "INDEX_POINTS" | "ASSET_COUNT" | "PERCENTAGE_POINTS";

export interface CoinMarketCapMarketContextSnapshotReference {
  readonly evidenceDigest: string;
  readonly sourceRetrievedAt: string;
  readonly responseStatusTimestamp: string;
}

export interface CoinMarketCapMarketContextSnapshotMetricChange {
  readonly metricId: CoinMarketCapMarketContextSnapshotMetricId;
  readonly unit: CoinMarketCapMarketContextSnapshotMetricUnit;
  readonly referenceValue: number;
  readonly latestValue: number;
  readonly absoluteChange: number;
  /**
   * Present only where a ratio is meaningful. Counts, index-point changes and
   * percentage-point changes intentionally remain raw values.
   */
  readonly relativeChangePercent?: number;
}

/**
 * A factual relationship between two genuine packets observed during the
 * current server process. It has no persistence, historical reconstruction,
 * forecast, action, risk or execution semantics.
 */
export interface CoinMarketCapMarketContextSnapshotComparison {
  readonly kind: "atlas.coinmarketcap-market-context-snapshot-comparison";
  readonly schemaVersion: typeof COINMARKETCAP_MARKET_CONTEXT_SNAPSHOT_COMPARISON_CONTRACT_VERSION;
  readonly mode: "MARKET_CONTEXT";
  readonly state:
    "AWAITING_SECOND_VERIFIED_SNAPSHOT" | "FACTUAL_CHANGE_AVAILABLE";
  readonly session: {
    readonly retainedSnapshotCount: number;
    readonly retention: "PROCESS_MEMORY_ONLY";
    readonly retrieval: "NO_ADDITIONAL_CMC_REQUEST";
  };
  readonly latest: CoinMarketCapMarketContextSnapshotReference;
  readonly reference?: CoinMarketCapMarketContextSnapshotReference;
  readonly observationWindow?: {
    readonly startedAt: string;
    readonly endedAt: string;
    readonly elapsedSeconds: number;
  };
  readonly metricChanges?: readonly CoinMarketCapMarketContextSnapshotMetricChange[];
  readonly boundaries: {
    readonly historicalReconstruction: "NOT_PROVIDED";
    readonly interpretation: "FACTS_REQUIRE_HUMAN_REVIEW";
    readonly risk: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
}

export function createCoinMarketCapMarketContextSnapshotComparison(input: {
  readonly latest: CoinMarketCapMarketContext;
  readonly reference?: CoinMarketCapMarketContext;
  readonly retainedSnapshotCount: number;
}): CoinMarketCapMarketContextSnapshotComparison {
  const latest = snapshotReference(input.latest);
  const boundaries = {
    historicalReconstruction: "NOT_PROVIDED" as const,
    interpretation: "FACTS_REQUIRE_HUMAN_REVIEW" as const,
    risk: "NOT_EVALUATED" as const,
    execution: "UNAVAILABLE" as const,
  };
  const session = {
    retainedSnapshotCount: input.retainedSnapshotCount,
    retention: "PROCESS_MEMORY_ONLY" as const,
    retrieval: "NO_ADDITIONAL_CMC_REQUEST" as const,
  };

  if (input.reference === undefined) {
    return {
      kind: "atlas.coinmarketcap-market-context-snapshot-comparison",
      schemaVersion:
        COINMARKETCAP_MARKET_CONTEXT_SNAPSHOT_COMPARISON_CONTRACT_VERSION,
      mode: "MARKET_CONTEXT",
      state: "AWAITING_SECOND_VERIFIED_SNAPSHOT",
      session,
      latest,
      boundaries,
    };
  }

  const reference = snapshotReference(input.reference);
  const startedAt = new Date(reference.sourceRetrievedAt);
  const endedAt = new Date(latest.sourceRetrievedAt);
  const elapsedSeconds = Math.max(
    0,
    Math.floor((endedAt.getTime() - startedAt.getTime()) / 1_000),
  );

  return {
    kind: "atlas.coinmarketcap-market-context-snapshot-comparison",
    schemaVersion:
      COINMARKETCAP_MARKET_CONTEXT_SNAPSHOT_COMPARISON_CONTRACT_VERSION,
    mode: "MARKET_CONTEXT",
    state: "FACTUAL_CHANGE_AVAILABLE",
    session,
    latest,
    reference,
    observationWindow: {
      startedAt: reference.sourceRetrievedAt,
      endedAt: latest.sourceRetrievedAt,
      elapsedSeconds,
    },
    metricChanges: createMetricChanges(input.reference, input.latest),
    boundaries,
  };
}

function snapshotReference(
  context: CoinMarketCapMarketContext,
): CoinMarketCapMarketContextSnapshotReference {
  return {
    evidenceDigest: context.evidence.contentDigest,
    sourceRetrievedAt: context.cache.sourceRetrievedAt,
    responseStatusTimestamp: context.source.responseStatusTimestamp,
  };
}

function createMetricChanges(
  reference: CoinMarketCapMarketContext,
  latest: CoinMarketCapMarketContext,
): readonly CoinMarketCapMarketContextSnapshotMetricChange[] {
  return [
    createMetricChange(
      "BTC_USD_QUOTE",
      "USD",
      assetPrice(reference, "BTC"),
      assetPrice(latest, "BTC"),
      true,
    ),
    createMetricChange(
      "ETH_USD_QUOTE",
      "USD",
      assetPrice(reference, "ETH"),
      assetPrice(latest, "ETH"),
      true,
    ),
    createMetricChange(
      "SOL_USD_QUOTE",
      "USD",
      assetPrice(reference, "SOL"),
      assetPrice(latest, "SOL"),
      true,
    ),
    createMetricChange(
      "TOTAL_MARKET_CAP_USD",
      "USD",
      reference.globalMarket.totalMarketCap,
      latest.globalMarket.totalMarketCap,
      true,
    ),
    createMetricChange(
      "CMC100_INDEX",
      "INDEX_POINTS",
      reference.benchmark.value,
      latest.benchmark.value,
      true,
    ),
    createMetricChange(
      "FEAR_AND_GREED_INDEX",
      "INDEX_POINTS",
      reference.marketMood.fearAndGreedValue,
      latest.marketMood.fearAndGreedValue,
      false,
    ),
    createMetricChange(
      "ALTCOIN_SEASON_INDEX",
      "INDEX_POINTS",
      reference.altcoinSeason.indexValue,
      latest.altcoinSeason.indexValue,
      false,
    ),
    createMetricChange(
      "TOP_100_ADVANCING_ASSET_COUNT",
      "ASSET_COUNT",
      reference.breadth.advancing24hCount,
      latest.breadth.advancing24hCount,
      false,
    ),
    createMetricChange(
      "TOP_100_DECLINING_ASSET_COUNT",
      "ASSET_COUNT",
      reference.breadth.declining24hCount,
      latest.breadth.declining24hCount,
      false,
    ),
    createMetricChange(
      "TOP_100_EQUAL_WEIGHTED_CHANGE_24H",
      "PERCENTAGE_POINTS",
      reference.breadth.equalWeightedAverageChange24h,
      latest.breadth.equalWeightedAverageChange24h,
      false,
    ),
  ];
}

function createMetricChange(
  metricId: CoinMarketCapMarketContextSnapshotMetricId,
  unit: CoinMarketCapMarketContextSnapshotMetricUnit,
  referenceValue: number,
  latestValue: number,
  includeRelativeChange: boolean,
): CoinMarketCapMarketContextSnapshotMetricChange {
  const absoluteChange = latestValue - referenceValue;
  const relativeChangePercent =
    includeRelativeChange && referenceValue !== 0
      ? (absoluteChange / Math.abs(referenceValue)) * 100
      : undefined;
  return {
    metricId,
    unit,
    referenceValue,
    latestValue,
    absoluteChange,
    ...(relativeChangePercent === undefined ? {} : { relativeChangePercent }),
  };
}

function assetPrice(
  context: CoinMarketCapMarketContext,
  symbol: "BTC" | "ETH" | "SOL",
): number {
  const asset = context.assets.find((candidate) => candidate.symbol === symbol);
  if (asset === undefined) {
    throw new Error(`CoinMarketCap snapshot is missing ${symbol}.`);
  }
  return asset.quote.price;
}
