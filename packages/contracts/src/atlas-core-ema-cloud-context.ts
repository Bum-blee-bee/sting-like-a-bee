import type { ContractVersion, DecimalString } from "./market-data.js";

export const ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_EMA_CLOUD_CONTEXT_VERSION = "0.1" as const;

export type AtlasCoreEmaCloudDataStatus = "COMPLETE" | "MISSING" | "STALE";
export type AtlasCoreEmaCloudRequiredInput =
  | "CLOSE"
  | "EMA_5"
  | "EMA_13"
  | "EMA_50"
  | "EMA_200"
  | "CLOUD_UPPER"
  | "CLOUD_LOWER";
export type AtlasCoreEmaRelativePosition = "ABOVE" | "AT_OR_TOUCHING" | "BELOW";
export type AtlasCoreCloudCloseRelation =
  "ABOVE_CLOUD" | "WITHIN_CLOUD" | "BELOW_CLOUD";
export type AtlasCoreEmaCloudContextDisposition =
  | "AWAITING_DATA"
  | "AWAITING_CLOSED_BAR"
  | "CLOSED_ABOVE_CLOUD"
  | "CLOSED_WITHIN_CLOUD"
  | "CLOSED_BELOW_CLOUD";

/**
 * Versioned, research-only EMA and 50-cloud observation input.
 *
 * v0.1 retains the calculation already shown by the Atlas Core TradingView
 * view: EMA 5/13/50/200 and the EMA 50 cloud derived from
 * ta.stdev(close, 100) / 4. It records closed-bar facts only; it does not
 * classify a setup or issue a directional instruction.
 */
export interface AtlasCoreEmaCloudContextInput {
  readonly kind: "atlas-core.ema-cloud-context-input";
  readonly schemaVersion: ContractVersion;
  readonly observationId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly configuration: {
    readonly contextVersion: "0.1";
    readonly interval: "15m";
    readonly fastEmaPeriod: 5;
    readonly signalEmaPeriod: 13;
    readonly cloudCenterEmaPeriod: 50;
    readonly baselineEmaPeriod: 200;
    readonly cloudVolatilityPeriod: 100;
    readonly cloudWidthDivisor: 4;
    readonly cloudCalculation: "PINE_TA_STDEV_CLOSE_DIV_4";
  };
  readonly dataQuality: {
    readonly status: AtlasCoreEmaCloudDataStatus;
    readonly ageSeconds: number;
    readonly maximumAgeSeconds: number;
    readonly missingInputs: readonly AtlasCoreEmaCloudRequiredInput[];
  };
  readonly bar: {
    readonly closed: boolean;
    readonly close?: DecimalString;
    readonly ema5?: DecimalString;
    readonly ema13?: DecimalString;
    readonly ema50?: DecimalString;
    readonly ema200?: DecimalString;
    readonly cloudUpper?: DecimalString;
    readonly cloudLower?: DecimalString;
  };
}

/**
 * Explainable EMA/cloud context classification. Its relationships are facts
 * about one closed bar and are not an entry, an exit, risk approval, or an
 * execution instruction.
 */
export interface AtlasCoreEmaCloudContextAssessment {
  readonly kind: "atlas-core.ema-cloud-context-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationObservationId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly configuration: AtlasCoreEmaCloudContextInput["configuration"];
  readonly observation: {
    readonly barClosed: boolean;
    readonly closeVsCloud?: AtlasCoreCloudCloseRelation;
    readonly closeVsEma50?: AtlasCoreEmaRelativePosition;
    readonly closeVsEma200?: AtlasCoreEmaRelativePosition;
    readonly fastPairRelation?: AtlasCoreEmaRelativePosition;
    readonly baselinePairRelation?: AtlasCoreEmaRelativePosition;
  };
  readonly disposition: AtlasCoreEmaCloudContextDisposition;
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
const requiredInputValues: readonly AtlasCoreEmaCloudRequiredInput[] = [
  "CLOSE",
  "EMA_5",
  "EMA_13",
  "EMA_50",
  "EMA_200",
  "CLOUD_UPPER",
  "CLOUD_LOWER",
];
const emaRelativePositionValues: readonly AtlasCoreEmaRelativePosition[] = [
  "ABOVE",
  "AT_OR_TOUCHING",
  "BELOW",
];
const cloudCloseRelationValues: readonly AtlasCoreCloudCloseRelation[] = [
  "ABOVE_CLOUD",
  "WITHIN_CLOUD",
  "BELOW_CLOUD",
];
const dispositionValues: readonly AtlasCoreEmaCloudContextDisposition[] = [
  "AWAITING_DATA",
  "AWAITING_CLOSED_BAR",
  "CLOSED_ABOVE_CLOUD",
  "CLOSED_WITHIN_CLOUD",
  "CLOSED_BELOW_CLOUD",
];

export function createAtlasCoreEmaCloudContextInput(
  input: AtlasCoreEmaCloudContextInput,
): AtlasCoreEmaCloudContextInput {
  assertAtlasCoreEmaCloudContextInput(input);
  return input;
}

export function assertAtlasCoreEmaCloudContextInput(
  input: AtlasCoreEmaCloudContextInput,
): void {
  if (input.kind !== "atlas-core.ema-cloud-context-input") {
    throw new Error(
      "EMA/cloud context input kind must be atlas-core.ema-cloud-context-input.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core EMA/cloud context input version.");
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "EMA/cloud context inputs are restricted to RESEARCH mode.",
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

export function createAtlasCoreEmaCloudContextAssessment(
  input: AtlasCoreEmaCloudContextAssessment,
): AtlasCoreEmaCloudContextAssessment {
  assertAtlasCoreEmaCloudContextAssessment(input);
  return input;
}

export function assertAtlasCoreEmaCloudContextAssessment(
  input: AtlasCoreEmaCloudContextAssessment,
): void {
  if (input.kind !== "atlas-core.ema-cloud-context-assessment") {
    throw new Error(
      "EMA/cloud context assessment kind must be atlas-core.ema-cloud-context-assessment.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION) {
    throw new Error(
      "Unsupported Atlas Core EMA/cloud context assessment version.",
    );
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "EMA/cloud context assessments are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.assessmentId, "assessmentId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationObservationId, "causationObservationId");
  assertUtcTimestamp(input.producedAt, "producedAt");
  assertConfiguration(input.configuration);
  assertEnum(input.disposition, dispositionValues, "disposition");
  assertObservation(input.observation, input.disposition);
  assertNonEmptyArray(input.rationale, "rationale");
  assertOperationalBoundary(input.operationalBoundary);
  assertResearchSafety(input);
}

function assertConfiguration(
  configuration: AtlasCoreEmaCloudContextInput["configuration"],
): void {
  if (
    configuration.contextVersion !== ATLAS_CORE_EMA_CLOUD_CONTEXT_VERSION ||
    configuration.interval !== "15m" ||
    configuration.fastEmaPeriod !== 5 ||
    configuration.signalEmaPeriod !== 13 ||
    configuration.cloudCenterEmaPeriod !== 50 ||
    configuration.baselineEmaPeriod !== 200 ||
    configuration.cloudVolatilityPeriod !== 100 ||
    configuration.cloudWidthDivisor !== 4 ||
    configuration.cloudCalculation !== "PINE_TA_STDEV_CLOSE_DIV_4"
  ) {
    throw new Error(
      "Atlas Core EMA/Cloud Context v0.1 supports only EMA 5/13/50/200 and the 50-cloud on 15-minute bars.",
    );
  }
}

function assertDataQuality(
  dataQuality: AtlasCoreEmaCloudContextInput["dataQuality"],
  bar: AtlasCoreEmaCloudContextInput["bar"],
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

  const expectedMissingInputs = new Set<AtlasCoreEmaCloudRequiredInput>();
  if (bar.close === undefined) expectedMissingInputs.add("CLOSE");
  if (bar.ema5 === undefined) expectedMissingInputs.add("EMA_5");
  if (bar.ema13 === undefined) expectedMissingInputs.add("EMA_13");
  if (bar.ema50 === undefined) expectedMissingInputs.add("EMA_50");
  if (bar.ema200 === undefined) expectedMissingInputs.add("EMA_200");
  if (bar.cloudUpper === undefined) expectedMissingInputs.add("CLOUD_UPPER");
  if (bar.cloudLower === undefined) expectedMissingInputs.add("CLOUD_LOWER");

  const declaredMissingInputs = new Set<AtlasCoreEmaCloudRequiredInput>();
  for (const missingInput of dataQuality.missingInputs) {
    assertEnum(missingInput, requiredInputValues, "dataQuality.missingInputs");
    if (declaredMissingInputs.has(missingInput)) {
      throw new Error("dataQuality.missingInputs must not contain duplicates.");
    }
    declaredMissingInputs.add(missingInput);
  }

  if (!setsMatch(expectedMissingInputs, declaredMissingInputs)) {
    throw new Error(
      "EMA/cloud context missing-input declarations must match absent bar values.",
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
      "EMA/cloud context data-quality status and facts disagree.",
    );
  }
}

function assertBar(bar: AtlasCoreEmaCloudContextInput["bar"]): void {
  if (typeof bar.closed !== "boolean") {
    throw new Error("bar.closed must be a boolean.");
  }

  const numericFields = [
    [bar.close, "bar.close"],
    [bar.ema5, "bar.ema5"],
    [bar.ema13, "bar.ema13"],
    [bar.ema50, "bar.ema50"],
    [bar.ema200, "bar.ema200"],
    [bar.cloudUpper, "bar.cloudUpper"],
    [bar.cloudLower, "bar.cloudLower"],
  ] as const;
  for (const [value, fieldName] of numericFields) {
    if (value !== undefined) assertDecimal(value, fieldName);
  }

  if (
    bar.cloudLower !== undefined &&
    bar.cloudUpper !== undefined &&
    compareDecimalStrings(bar.cloudLower, bar.cloudUpper) > 0
  ) {
    throw new Error("bar.cloudLower must not exceed bar.cloudUpper.");
  }
  if (
    bar.ema50 !== undefined &&
    bar.cloudLower !== undefined &&
    compareDecimalStrings(bar.ema50, bar.cloudLower) < 0
  ) {
    throw new Error("bar.ema50 must not be below bar.cloudLower.");
  }
  if (
    bar.ema50 !== undefined &&
    bar.cloudUpper !== undefined &&
    compareDecimalStrings(bar.ema50, bar.cloudUpper) > 0
  ) {
    throw new Error("bar.ema50 must not exceed bar.cloudUpper.");
  }
  if (
    bar.ema50 !== undefined &&
    bar.cloudLower !== undefined &&
    bar.cloudUpper !== undefined &&
    compareDecimalStrings(
      decimalDifference(bar.cloudUpper, bar.ema50),
      decimalDifference(bar.ema50, bar.cloudLower),
    ) !== 0
  ) {
    throw new Error("EMA 50 cloud bounds must be symmetric around bar.ema50.");
  }
}

function assertObservation(
  observation: AtlasCoreEmaCloudContextAssessment["observation"],
  disposition: AtlasCoreEmaCloudContextDisposition,
): void {
  if (typeof observation.barClosed !== "boolean") {
    throw new Error("observation.barClosed must be a boolean.");
  }
  if (observation.closeVsCloud !== undefined) {
    assertEnum(
      observation.closeVsCloud,
      cloudCloseRelationValues,
      "observation.closeVsCloud",
    );
  }
  for (const [value, fieldName] of [
    [observation.closeVsEma50, "observation.closeVsEma50"],
    [observation.closeVsEma200, "observation.closeVsEma200"],
    [observation.fastPairRelation, "observation.fastPairRelation"],
    [observation.baselinePairRelation, "observation.baselinePairRelation"],
  ] as const) {
    if (value !== undefined) {
      assertEnum(value, emaRelativePositionValues, fieldName);
    }
  }

  if (disposition === "AWAITING_DATA") {
    if (
      observation.closeVsCloud !== undefined ||
      observation.closeVsEma50 !== undefined ||
      observation.closeVsEma200 !== undefined ||
      observation.fastPairRelation !== undefined ||
      observation.baselinePairRelation !== undefined
    ) {
      throw new Error(
        "Awaiting-data EMA/cloud assessments cannot report relations.",
      );
    }
    return;
  }

  if (
    observation.closeVsCloud === undefined ||
    observation.closeVsEma50 === undefined ||
    observation.closeVsEma200 === undefined ||
    observation.fastPairRelation === undefined ||
    observation.baselinePairRelation === undefined
  ) {
    throw new Error(
      "EMA/cloud assessments with available data require complete relations.",
    );
  }

  if (disposition === "AWAITING_CLOSED_BAR") {
    if (observation.barClosed) {
      throw new Error(
        "Awaiting-closed-bar EMA/cloud assessments require an open bar.",
      );
    }
    return;
  }

  if (!observation.barClosed) {
    throw new Error("Closed EMA/cloud dispositions require a closed bar.");
  }
  if (
    (disposition === "CLOSED_ABOVE_CLOUD" &&
      observation.closeVsCloud !== "ABOVE_CLOUD") ||
    (disposition === "CLOSED_WITHIN_CLOUD" &&
      observation.closeVsCloud !== "WITHIN_CLOUD") ||
    (disposition === "CLOSED_BELOW_CLOUD" &&
      observation.closeVsCloud !== "BELOW_CLOUD")
  ) {
    throw new Error(
      "EMA/cloud context disposition must agree with the closed-bar cloud relation.",
    );
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreEmaCloudContextAssessment["operationalBoundary"],
): void {
  if (
    boundary.role !== "CONTEXT_OBSERVATION_ONLY" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "EMA/cloud context assessments cannot create decisions, approve risk, or create execution instructions.",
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
      "EMA/cloud context assessments cannot validate research, approve risk, or enable execution.",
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

function decimalDifference(larger: string, smaller: string): string {
  const scale = Math.max(decimalPlaces(larger), decimalPlaces(smaller));
  const difference =
    decimalToScaledInteger(larger, scale) -
    decimalToScaledInteger(smaller, scale);

  if (difference < 0n) {
    throw new Error(
      "Decimal difference requires the first value not be lower.",
    );
  }

  const scaleFactor = 10n ** BigInt(scale);
  const whole = difference / scaleFactor;
  const fraction = (difference % scaleFactor)
    .toString()
    .padStart(scale, "0")
    .replace(/0+$/, "");

  return fraction.length === 0 ? whole.toString() : `${whole}.${fraction}`;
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

function assertNonEmptyArray(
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

function assertEnum(
  value: string,
  allowedValues: readonly string[],
  fieldName: string,
): void {
  if (!allowedValues.includes(value)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
