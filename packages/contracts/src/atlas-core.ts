import type {
  CandleInterval,
  CanonicalInstrument,
  ContractVersion,
  DecimalString,
  OperatingMode,
} from "./market-data.js";

export const ATLAS_CORE_CONTEXT_CONTRACT_VERSION = "v1" as const;

export type PriceRelation = "ABOVE" | "AT_OR_TOUCHING" | "BELOW";
export type EmaAlignment = "BULLISH" | "BEARISH" | "MIXED";
export type LegacyVolumeState =
  | "CLIMAX_BULLISH"
  | "CLIMAX_BEARISH"
  | "ABOVE_BASELINE_BULLISH"
  | "ABOVE_BASELINE_BEARISH"
  | "NORMAL_BULLISH"
  | "NORMAL_BEARISH";
export type ContextReadiness = "COMPLETE" | "INCOMPLETE";
export type AtlasCoreInput =
  | "TREND"
  | "REFERENCE_LEVELS"
  | "RANGE_PROJECTIONS"
  | "PRIMARY_AVWAP"
  | "VOLUME_CONTEXT";

export interface AtlasCoreContextSnapshot {
  readonly kind: "atlas-core.context-snapshot";
  readonly schemaVersion: ContractVersion;
  readonly snapshotId: string;
  readonly correlationId: string;
  readonly causationEventId: string;
  readonly source: "atlas-core";
  readonly mode: OperatingMode;
  readonly calculatedAt: string;
  readonly instrument: CanonicalInstrument;
  readonly configuration: {
    readonly strategyId: "atlas-core";
    readonly strategyVersion: string;
    readonly calculationVersion: string;
    readonly contextInterval: CandleInterval;
  };
  readonly readiness: {
    readonly status: ContextReadiness;
    readonly missingInputs: readonly AtlasCoreInput[];
  };
  readonly trend: {
    readonly close: DecimalString;
    readonly ema5: DecimalString;
    readonly ema13: DecimalString;
    readonly ema50: DecimalString;
    readonly ema200: DecimalString;
    readonly ema800?: DecimalString;
    readonly alignment: EmaAlignment;
    readonly closeVsEma50: PriceRelation;
    readonly closeVsEma200: PriceRelation;
  };
  readonly referenceLevels: {
    readonly pivotPoint: DecimalString;
    readonly r1: DecimalString;
    readonly s1: DecimalString;
    readonly r2?: DecimalString;
    readonly s2?: DecimalString;
    readonly r3?: DecimalString;
    readonly s3?: DecimalString;
    readonly m0: DecimalString;
    readonly m1: DecimalString;
    readonly m2: DecimalString;
    readonly m3: DecimalString;
    readonly m4: DecimalString;
    readonly m5: DecimalString;
    readonly previousDayHigh: DecimalString;
    readonly previousDayLow: DecimalString;
    readonly previousWeekHigh: DecimalString;
    readonly previousWeekLow: DecimalString;
  };
  readonly rangeProjections: {
    readonly dailyAdrHigh: DecimalString;
    readonly dailyAdrLow: DecimalString;
    readonly weeklyAwrHigh: DecimalString;
    readonly weeklyAwrLow: DecimalString;
    readonly monthlyAmrHigh: DecimalString;
    readonly monthlyAmrLow: DecimalString;
  };
  readonly primaryAvwap: {
    readonly anchor: "DAY";
    readonly source: "HLC3";
    readonly value: DecimalString;
    readonly closeRelation: PriceRelation;
  };
  readonly volumeContext: {
    readonly method: "LEGACY_TRADERS_REALITY";
    readonly state: LegacyVolumeState;
  };
}

const decimalPattern = /^-?\d+(\.\d+)?$/;
const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;

export function createAtlasCoreContextSnapshot(
  input: AtlasCoreContextSnapshot,
): AtlasCoreContextSnapshot {
  assertAtlasCoreContextSnapshot(input);
  return input;
}

export function assertAtlasCoreContextSnapshot(
  input: AtlasCoreContextSnapshot,
): void {
  if (input.kind !== "atlas-core.context-snapshot") {
    throw new Error(
      "Atlas Core context kind must be atlas-core.context-snapshot.",
    );
  }

  if (input.schemaVersion !== ATLAS_CORE_CONTEXT_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core context schema version.");
  }

  if (input.mode === "LIVE") {
    throw new Error("Atlas Core context is read-only during Sprint 0.4.");
  }

  if (
    input.source !== "atlas-core" ||
    input.configuration.strategyId !== "atlas-core"
  ) {
    throw new Error("Atlas Core context has an unsupported strategy source.");
  }

  assertIdentifier(
    input.configuration.strategyVersion,
    "configuration.strategyVersion",
  );
  assertIdentifier(
    input.configuration.calculationVersion,
    "configuration.calculationVersion",
  );
  assertEnumValue(
    input.configuration.contextInterval,
    ["1m", "5m", "15m", "30m", "1h"],
    "configuration.contextInterval",
  );

  assertIdentifier(input.snapshotId, "snapshotId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationEventId, "causationEventId");
  assertIdentifier(
    input.instrument.canonicalSymbol,
    "instrument.canonicalSymbol",
  );
  assertUtcTimestamp(input.calculatedAt, "calculatedAt");
  assertReadiness(input.readiness);

  assertDecimalValues(input.trend, "trend");
  assertDecimalValues(input.referenceLevels, "referenceLevels");
  assertDecimalValues(input.rangeProjections, "rangeProjections");
  assertDecimalValues(input.primaryAvwap, "primaryAvwap");
  assertEnumValue(
    input.trend.alignment,
    ["BULLISH", "BEARISH", "MIXED"],
    "trend.alignment",
  );
  assertEnumValue(
    input.trend.closeVsEma50,
    ["ABOVE", "AT_OR_TOUCHING", "BELOW"],
    "trend.closeVsEma50",
  );
  assertEnumValue(
    input.trend.closeVsEma200,
    ["ABOVE", "AT_OR_TOUCHING", "BELOW"],
    "trend.closeVsEma200",
  );
  assertEnumValue(
    input.primaryAvwap.closeRelation,
    ["ABOVE", "AT_OR_TOUCHING", "BELOW"],
    "primaryAvwap.closeRelation",
  );

  if (
    input.primaryAvwap.anchor !== "DAY" ||
    input.primaryAvwap.source !== "HLC3" ||
    input.volumeContext.method !== "LEGACY_TRADERS_REALITY"
  ) {
    throw new Error("Atlas Core context has unsupported evidence provenance.");
  }

  assertEnumValue(
    input.volumeContext.state,
    [
      "CLIMAX_BULLISH",
      "CLIMAX_BEARISH",
      "ABOVE_BASELINE_BULLISH",
      "ABOVE_BASELINE_BEARISH",
      "NORMAL_BULLISH",
      "NORMAL_BEARISH",
    ],
    "volumeContext.state",
  );
}

function assertReadiness(
  readiness: AtlasCoreContextSnapshot["readiness"],
): void {
  if (
    (readiness.status === "COMPLETE" && readiness.missingInputs.length > 0) ||
    (readiness.status === "INCOMPLETE" && readiness.missingInputs.length === 0)
  ) {
    throw new Error(
      "Atlas Core context readiness and missing inputs disagree.",
    );
  }
}

function assertDecimalValues(values: object, fieldPrefix: string): void {
  for (const [fieldName, value] of Object.entries(values)) {
    if (typeof value === "string" && decimalPattern.test(value)) {
      continue;
    }

    if (
      fieldName === "alignment" ||
      fieldName === "closeVsEma50" ||
      fieldName === "closeVsEma200" ||
      fieldName === "anchor" ||
      fieldName === "source" ||
      fieldName === "closeRelation"
    ) {
      continue;
    }

    if (value !== undefined) {
      throw new Error(`${fieldPrefix}.${fieldName} must be a decimal string.`);
    }
  }
}

function assertEnumValue(
  value: string,
  allowedValues: readonly string[],
  fieldName: string,
): void {
  if (!allowedValues.includes(value)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}

function assertIdentifier(value: string, fieldName: string): void {
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
}

function assertUtcTimestamp(value: string, fieldName: string): void {
  if (!utcTimestampPattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 UTC timestamp.`);
  }
}
