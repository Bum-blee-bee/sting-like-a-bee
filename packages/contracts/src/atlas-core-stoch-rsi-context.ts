import type { ContractVersion, DecimalString } from "./market-data.js";

export const ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_STOCH_RSI_CONTEXT_VERSION = "0.1" as const;

export type AtlasCoreStochRsiDataStatus = "COMPLETE" | "MISSING" | "STALE";
export type AtlasCoreStochRsiRequiredInput = "K" | "D";
export type AtlasCoreStochRsiZone = "LOWER" | "MIDDLE" | "UPPER";
export type AtlasCoreStochRsiRelation =
  "K_ABOVE_D" | "K_AT_OR_TOUCHING_D" | "K_BELOW_D";
export type AtlasCoreStochRsiCross =
  "K_CROSSED_ABOVE_D" | "K_CROSSED_BELOW_D" | "NO_CROSS" | "NOT_OBSERVED";
export type AtlasCoreStochRsiContextDisposition =
  | "AWAITING_DATA"
  | "AWAITING_CLOSED_BAR"
  | "CLOSED_K_LOWER_ZONE"
  | "CLOSED_K_MIDDLE_ZONE"
  | "CLOSED_K_UPPER_ZONE";

/**
 * Versioned, research-only Stoch RSI observation input.
 *
 * The input preserves K and D values calculated upstream from the approved
 * TradingView-compatible configuration. It never calculates a setup, a
 * direction, risk, position size, P&L, or an order.
 */
export interface AtlasCoreStochRsiContextInput {
  readonly kind: "atlas-core.stoch-rsi-context-input";
  readonly schemaVersion: ContractVersion;
  readonly observationId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly configuration: {
    readonly contextVersion: "0.1";
    readonly interval: "1m" | "5m" | "15m";
    readonly source: "CLOSE";
    readonly rsiPeriod: 14;
    readonly stochasticPeriod: 14;
    readonly kSmoothingPeriod: 3;
    readonly dSmoothingPeriod: 3;
    readonly smoothing: "SMA";
    readonly lowerZoneThreshold: 20;
    readonly upperZoneThreshold: 80;
    readonly calculation: "TRADINGVIEW_STOCH_RSI_RSI_STOCH_SMA";
  };
  readonly dataQuality: {
    readonly status: AtlasCoreStochRsiDataStatus;
    readonly ageSeconds: number;
    readonly maximumAgeSeconds: number;
    readonly missingInputs: readonly AtlasCoreStochRsiRequiredInput[];
  };
  readonly bar: {
    readonly closed: boolean;
    readonly k?: DecimalString;
    readonly d?: DecimalString;
    readonly previousK?: DecimalString;
    readonly previousD?: DecimalString;
  };
}

/**
 * Explainable Stoch RSI context classification. Its vocabulary describes an
 * oscillator observation only; it cannot create decision evidence, approve
 * risk, or produce an execution instruction.
 */
export interface AtlasCoreStochRsiContextAssessment {
  readonly kind: "atlas-core.stoch-rsi-context-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationObservationId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly configuration: AtlasCoreStochRsiContextInput["configuration"];
  readonly observation: {
    readonly barClosed: boolean;
    readonly kZone?: AtlasCoreStochRsiZone;
    readonly dZone?: AtlasCoreStochRsiZone;
    readonly currentRelation?: AtlasCoreStochRsiRelation;
    readonly cross?: AtlasCoreStochRsiCross;
  };
  readonly disposition: AtlasCoreStochRsiContextDisposition;
  readonly rationale: readonly string[];
  readonly operationalBoundary: {
    readonly role: "CONTEXT_OBSERVATION_ONLY";
    readonly canCreateDecisionEvidence: false;
    readonly canApproveRisk: false;
    readonly canCreateExecutionInstruction: false;
  };
  readonly research: {
    readonly status: "NOT_VALIDATED";
    readonly reason: string;
  };
  readonly risk: {
    readonly status: "NOT_EVALUATED";
    readonly reason: string;
  };
  readonly execution: {
    readonly status: "UNAVAILABLE";
    readonly reason: string;
  };
}

const decimalPattern = /^-?\d+(\.\d+)?$/;
const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const requiredInputValues: readonly AtlasCoreStochRsiRequiredInput[] = [
  "K",
  "D",
];
const zoneValues: readonly AtlasCoreStochRsiZone[] = [
  "LOWER",
  "MIDDLE",
  "UPPER",
];
const relationValues: readonly AtlasCoreStochRsiRelation[] = [
  "K_ABOVE_D",
  "K_AT_OR_TOUCHING_D",
  "K_BELOW_D",
];
const crossValues: readonly AtlasCoreStochRsiCross[] = [
  "K_CROSSED_ABOVE_D",
  "K_CROSSED_BELOW_D",
  "NO_CROSS",
  "NOT_OBSERVED",
];
const dispositionValues: readonly AtlasCoreStochRsiContextDisposition[] = [
  "AWAITING_DATA",
  "AWAITING_CLOSED_BAR",
  "CLOSED_K_LOWER_ZONE",
  "CLOSED_K_MIDDLE_ZONE",
  "CLOSED_K_UPPER_ZONE",
];

export function createAtlasCoreStochRsiContextInput(
  input: AtlasCoreStochRsiContextInput,
): AtlasCoreStochRsiContextInput {
  assertAtlasCoreStochRsiContextInput(input);
  return input;
}

export function assertAtlasCoreStochRsiContextInput(
  input: AtlasCoreStochRsiContextInput,
): void {
  if (input.kind !== "atlas-core.stoch-rsi-context-input") {
    throw new Error(
      "Stoch RSI context input kind must be atlas-core.stoch-rsi-context-input.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core Stoch RSI context input version.");
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Stoch RSI context inputs are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.observationId, "observationId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(
    input.causationContextSnapshotId,
    "causationContextSnapshotId",
  );
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertConfiguration(input.configuration);
  assertDataQuality(input.dataQuality, input.bar);
  assertBar(input.bar);
}

export function createAtlasCoreStochRsiContextAssessment(
  input: AtlasCoreStochRsiContextAssessment,
): AtlasCoreStochRsiContextAssessment {
  assertAtlasCoreStochRsiContextAssessment(input);
  return input;
}

export function assertAtlasCoreStochRsiContextAssessment(
  input: AtlasCoreStochRsiContextAssessment,
): void {
  if (input.kind !== "atlas-core.stoch-rsi-context-assessment") {
    throw new Error(
      "Stoch RSI context assessment kind must be atlas-core.stoch-rsi-context-assessment.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION) {
    throw new Error(
      "Unsupported Atlas Core Stoch RSI context assessment version.",
    );
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Stoch RSI context assessments are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.assessmentId, "assessmentId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationObservationId, "causationObservationId");
  assertUtcTimestamp(input.producedAt, "producedAt");
  assertConfiguration(input.configuration);
  assertEnum(input.disposition, dispositionValues, "disposition");
  assertObservation(input.observation, input.disposition);
  assertNonEmptyStringArray(input.rationale, "rationale");
  assertOperationalBoundary(input.operationalBoundary);
  assertResearchSafety(input);
}

function assertConfiguration(
  configuration: AtlasCoreStochRsiContextInput["configuration"],
): void {
  if (
    configuration.contextVersion !== ATLAS_CORE_STOCH_RSI_CONTEXT_VERSION ||
    !["1m", "5m", "15m"].includes(configuration.interval) ||
    configuration.source !== "CLOSE" ||
    configuration.rsiPeriod !== 14 ||
    configuration.stochasticPeriod !== 14 ||
    configuration.kSmoothingPeriod !== 3 ||
    configuration.dSmoothingPeriod !== 3 ||
    configuration.smoothing !== "SMA" ||
    configuration.lowerZoneThreshold !== 20 ||
    configuration.upperZoneThreshold !== 80 ||
    configuration.calculation !== "TRADINGVIEW_STOCH_RSI_RSI_STOCH_SMA"
  ) {
    throw new Error(
      "Atlas Core Stoch RSI Context v0.1 supports only close RSI 14, stochastic 14, SMA K/D 3, and 20/80 zones on 1m, 5m, or 15m bars.",
    );
  }
}

function assertDataQuality(
  dataQuality: AtlasCoreStochRsiContextInput["dataQuality"],
  bar: AtlasCoreStochRsiContextInput["bar"],
): void {
  assertEnum(
    dataQuality.status,
    ["COMPLETE", "MISSING", "STALE"],
    "dataQuality.status",
  );
  assertNonNegativeInteger(dataQuality.ageSeconds, "dataQuality.ageSeconds");
  assertNonNegativeInteger(
    dataQuality.maximumAgeSeconds,
    "dataQuality.maximumAgeSeconds",
  );

  const expectedMissingInputs = new Set<AtlasCoreStochRsiRequiredInput>();
  if (bar.k === undefined) expectedMissingInputs.add("K");
  if (bar.d === undefined) expectedMissingInputs.add("D");

  const declaredMissingInputs = new Set<AtlasCoreStochRsiRequiredInput>();
  for (const missingInput of dataQuality.missingInputs) {
    assertEnum(missingInput, requiredInputValues, "dataQuality.missingInputs");
    if (declaredMissingInputs.has(missingInput)) {
      throw new Error("dataQuality.missingInputs must not contain duplicates.");
    }
    declaredMissingInputs.add(missingInput);
  }

  if (!setsMatch(expectedMissingInputs, declaredMissingInputs)) {
    throw new Error(
      "Stoch RSI context missing-input declarations must match absent bar values.",
    );
  }
  if (
    (dataQuality.status === "COMPLETE" &&
      (declaredMissingInputs.size > 0 ||
        dataQuality.ageSeconds > dataQuality.maximumAgeSeconds)) ||
    (dataQuality.status === "MISSING" && declaredMissingInputs.size === 0) ||
    (dataQuality.status === "STALE" &&
      (declaredMissingInputs.size > 0 ||
        dataQuality.ageSeconds <= dataQuality.maximumAgeSeconds))
  ) {
    throw new Error(
      "Stoch RSI context data-quality status and facts disagree.",
    );
  }
}

function assertBar(bar: AtlasCoreStochRsiContextInput["bar"]): void {
  if (typeof bar.closed !== "boolean") {
    throw new Error("bar.closed must be a boolean.");
  }
  for (const [value, fieldName] of [
    [bar.k, "bar.k"],
    [bar.d, "bar.d"],
    [bar.previousK, "bar.previousK"],
    [bar.previousD, "bar.previousD"],
  ] as const) {
    if (value !== undefined) assertOscillatorValue(value, fieldName);
  }
  if ((bar.previousK === undefined) !== (bar.previousD === undefined)) {
    throw new Error(
      "bar.previousK and bar.previousD must both be present or both be absent.",
    );
  }
}

function assertObservation(
  observation: AtlasCoreStochRsiContextAssessment["observation"],
  disposition: AtlasCoreStochRsiContextDisposition,
): void {
  if (typeof observation.barClosed !== "boolean") {
    throw new Error("observation.barClosed must be a boolean.");
  }
  if (observation.kZone !== undefined) {
    assertEnum(observation.kZone, zoneValues, "observation.kZone");
  }
  if (observation.dZone !== undefined) {
    assertEnum(observation.dZone, zoneValues, "observation.dZone");
  }
  if (observation.currentRelation !== undefined) {
    assertEnum(
      observation.currentRelation,
      relationValues,
      "observation.currentRelation",
    );
  }
  if (observation.cross !== undefined) {
    assertEnum(observation.cross, crossValues, "observation.cross");
  }

  if (disposition === "AWAITING_DATA") {
    if (
      observation.kZone !== undefined ||
      observation.dZone !== undefined ||
      observation.currentRelation !== undefined ||
      observation.cross !== undefined
    ) {
      throw new Error(
        "Awaiting-data Stoch RSI assessments cannot report facts.",
      );
    }
    return;
  }

  if (
    observation.kZone === undefined ||
    observation.dZone === undefined ||
    observation.currentRelation === undefined ||
    observation.cross === undefined
  ) {
    throw new Error(
      "Stoch RSI assessments with available data require complete observations.",
    );
  }
  if (disposition === "AWAITING_CLOSED_BAR") {
    if (observation.barClosed) {
      throw new Error(
        "Awaiting-closed-bar Stoch RSI assessments require an open bar.",
      );
    }
    return;
  }
  if (!observation.barClosed) {
    throw new Error("Closed Stoch RSI dispositions require a closed bar.");
  }
  if (
    (disposition === "CLOSED_K_LOWER_ZONE" && observation.kZone !== "LOWER") ||
    (disposition === "CLOSED_K_MIDDLE_ZONE" &&
      observation.kZone !== "MIDDLE") ||
    (disposition === "CLOSED_K_UPPER_ZONE" && observation.kZone !== "UPPER")
  ) {
    throw new Error(
      "Stoch RSI context disposition must agree with the closed-bar K zone.",
    );
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreStochRsiContextAssessment["operationalBoundary"],
): void {
  if (
    boundary.role !== "CONTEXT_OBSERVATION_ONLY" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "Stoch RSI context assessments cannot create decisions, approve risk, or create execution instructions.",
    );
  }
}

function assertResearchSafety(input: {
  readonly research: { readonly status: string; readonly reason: string };
  readonly risk: { readonly status: string; readonly reason: string };
  readonly execution: { readonly status: string; readonly reason: string };
}): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Stoch RSI context assessments cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function compareDecimalStrings(first: string, second: string): number {
  const scale = Math.max(decimalPlaces(first), decimalPlaces(second));
  const firstScaled = decimalToScaledInteger(first, scale);
  const secondScaled = decimalToScaledInteger(second, scale);

  if (firstScaled > secondScaled) return 1;
  if (firstScaled < secondScaled) return -1;
  return 0;
}

function decimalPlaces(value: string): number {
  return value.split(".")[1]?.length ?? 0;
}

function decimalToScaledInteger(value: string, scale: number): bigint {
  const [wholePart = "", fractionPart = ""] = value.split(".");
  const sign = wholePart.startsWith("-") ? -1n : 1n;
  const unsignedWholePart = wholePart.replace("-", "");
  const paddedFraction = `${fractionPart}${"0".repeat(scale)}`.slice(0, scale);

  return (
    sign *
    (BigInt(unsignedWholePart) * 10n ** BigInt(scale) + BigInt(paddedFraction))
  );
}

function assertOscillatorValue(value: string, fieldName: string): void {
  assertDecimal(value, fieldName);
  if (
    compareDecimalStrings(value, "0") < 0 ||
    compareDecimalStrings(value, "100") > 0
  ) {
    throw new Error(`${fieldName} must be between 0 and 100.`);
  }
}

function setsMatch<T>(first: ReadonlySet<T>, second: ReadonlySet<T>): boolean {
  return (
    first.size === second.size && [...first].every((value) => second.has(value))
  );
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

function assertDecimal(value: string, fieldName: string): void {
  if (!decimalPattern.test(value)) {
    throw new Error(`${fieldName} must be a decimal string.`);
  }
}

function assertNonNegativeInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${fieldName} must be a non-negative integer.`);
  }
}

function assertNonEmptyStringArray(
  values: readonly string[],
  fieldName: string,
): void {
  if (
    values.length === 0 ||
    values.some((value) => value.trim().length === 0)
  ) {
    throw new Error(`${fieldName} must contain at least one non-empty value.`);
  }
}

function assertEnum<T extends string>(
  value: string,
  allowedValues: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!allowedValues.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
