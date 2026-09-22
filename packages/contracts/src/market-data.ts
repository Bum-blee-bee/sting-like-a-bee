export const MARKET_DATA_CONTRACT_VERSION = "v1" as const;

/**
 * Each contract validator remains responsible for accepting only its own
 * declared version. This shared union permits additive v2 research contracts
 * to coexist with unchanged v1 market-data contracts.
 */
export type ContractVersion = typeof MARKET_DATA_CONTRACT_VERSION | "v2";
export type OperatingMode =
  "RESEARCH" | "SIMULATION" | "ALERT_ONLY" | "PAPER" | "LIVE";
export type MarketVenue =
  "BINANCE_USDSM" | "BITSTAMP" | "HYPERLIQUID" | "OKX" | "SIMULATOR";
export type MarketType = "PERPETUAL" | "SPOT";
export type DecimalString = string;
export type CandleInterval = "1m" | "5m" | "15m" | "30m" | "1h";

export interface CanonicalInstrument {
  readonly canonicalSymbol: string;
  readonly baseAsset: string;
  readonly quoteAsset: string;
  readonly venue: MarketVenue;
  readonly venueSymbol: string;
  readonly marketType: MarketType;
}

export interface Candle {
  readonly open: DecimalString;
  readonly high: DecimalString;
  readonly low: DecimalString;
  readonly close: DecimalString;
  readonly volume: DecimalString;
  readonly interval: CandleInterval;
}

export interface MarketObservation {
  readonly kind: "market.observation";
  readonly schemaVersion: ContractVersion;
  readonly eventId: string;
  readonly correlationId: string;
  readonly source: string;
  readonly mode: OperatingMode;
  readonly occurredAt: string;
  readonly ingestedAt: string;
  readonly instrument: CanonicalInstrument;
  readonly candle: Candle;
}

const decimalPattern = /^-?\d+(\.\d+)?$/;
const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

export function createMarketObservation(
  input: MarketObservation,
): MarketObservation {
  assertMarketObservation(input);
  return input;
}

export function assertMarketObservation(input: MarketObservation): void {
  if (input.kind !== "market.observation") {
    throw new Error("Market observation kind must be market.observation.");
  }

  if (input.schemaVersion !== MARKET_DATA_CONTRACT_VERSION) {
    throw new Error("Unsupported market observation schema version.");
  }

  if (input.mode === "LIVE") {
    throw new Error(
      "Sprint 0.3 contracts do not accept live market observations.",
    );
  }

  assertIdentifier(input.eventId, "eventId");
  assertIdentifier(input.correlationId, "correlationId");
  assertUtcTimestamp(input.occurredAt, "occurredAt");
  assertUtcTimestamp(input.ingestedAt, "ingestedAt");
  assertCanonicalInstrument(input.instrument);
  assertCandle(input.candle);
}

export function assertCanonicalInstrument(input: CanonicalInstrument): void {
  assertIdentifier(input.canonicalSymbol, "instrument.canonicalSymbol");
  assertIdentifier(input.baseAsset, "instrument.baseAsset");
  assertIdentifier(input.quoteAsset, "instrument.quoteAsset");
  assertIdentifier(input.venueSymbol, "instrument.venueSymbol");

  if (!isMarketVenue(input.venue)) {
    throw new Error("instrument.venue must be a supported market venue.");
  }

  if (!isMarketType(input.marketType)) {
    throw new Error("instrument.marketType must be a supported market type.");
  }
}

export function assertCandle(input: Candle): void {
  assertDecimal(input.open, "candle.open");
  assertDecimal(input.high, "candle.high");
  assertDecimal(input.low, "candle.low");
  assertDecimal(input.close, "candle.close");
  assertDecimal(input.volume, "candle.volume");

  if (!isCandleInterval(input.interval)) {
    throw new Error("candle.interval must be a supported candle interval.");
  }
}

export function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

export function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}

export function assertDecimal(value: string, fieldName: string): void {
  if (!decimalPattern.test(value)) {
    throw new Error(`${fieldName} must be a decimal string.`);
  }
}

function isMarketVenue(value: string): value is MarketVenue {
  return (
    value === "BINANCE_USDSM" ||
    value === "BITSTAMP" ||
    value === "HYPERLIQUID" ||
    value === "OKX" ||
    value === "SIMULATOR"
  );
}

function isMarketType(value: string): value is MarketType {
  return value === "PERPETUAL" || value === "SPOT";
}

function isCandleInterval(value: string): value is CandleInterval {
  return (
    value === "1m" ||
    value === "5m" ||
    value === "15m" ||
    value === "30m" ||
    value === "1h"
  );
}
