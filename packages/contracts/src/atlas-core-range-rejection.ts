import type { ContractVersion, DecimalString } from "./market-data.js";

export const ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_RANGE_REJECTION_VERSION = "0.1" as const;

export type AtlasCoreRangeDataStatus = "COMPLETE" | "MISSING" | "STALE";
export type AtlasCoreRangeRequiredInput =
  "ZONE_DEFINITION" | "BAR_HIGH" | "BAR_LOW" | "BAR_CLOSE";
export type AtlasCoreRangeZoneSide = "SUPPORT" | "RESISTANCE";
export type AtlasCoreRangeZoneReferenceKind =
  | "PIVOT_POINT"
  | "R1_OR_S1"
  | "M_LEVEL"
  | "PREVIOUS_DAY_EXTREME"
  | "PREVIOUS_WEEK_EXTREME"
  | "STRUCTURAL_SWING";
export type AtlasCoreRangeCloseRelation =
  "ABOVE_ZONE" | "WITHIN_ZONE" | "BELOW_ZONE";
export type AtlasCoreRangeRejectionDisposition =
  | "AWAITING_DATA"
  | "AWAITING_CLOSED_BAR"
  | "CLOSED_ABOVE_ZONE"
  | "CLOSED_IN_ZONE"
  | "CLOSED_BELOW_ZONE"
  | "SUPPORT_REJECTION_OBSERVED"
  | "RESISTANCE_REJECTION_OBSERVED"
  | "SUPPORT_CLOSE_THROUGH_OBSERVED"
  | "RESISTANCE_CLOSE_THROUGH_OBSERVED";

export interface AtlasCoreRangeZoneDefinition {
  readonly zoneId: string;
  /**
   * The point at which the two-reference zone was fixed for research. The
   * timestamp must not be later than the observed bar, preventing this
   * contract from accepting a zone first selected after the interaction.
   */
  readonly definedAt: string;
  readonly side: AtlasCoreRangeZoneSide;
  readonly lowerBound: DecimalString;
  readonly upperBound: DecimalString;
  readonly references: readonly AtlasCoreRangeZoneReference[];
}

/**
 * One independently normalized contributor to a range zone. Retaining its
 * exact level makes the two-reference rule auditable without implying that a
 * reference level itself has predictive power.
 */
export interface AtlasCoreRangeZoneReference {
  readonly kind: AtlasCoreRangeZoneReferenceKind;
  readonly level: DecimalString;
}

/**
 * Facts needed to preserve one research-only support or resistance zone
 * interaction. An upstream adapter identifies normalized reference levels and
 * candle values. This contract does not discover zones from charts, issue a
 * trading direction, calculate risk, or create an execution instruction.
 */
export interface AtlasCoreRangeRejectionInput {
  readonly kind: "atlas-core.range-rejection-input";
  readonly schemaVersion: ContractVersion;
  readonly observationId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly configuration: {
    readonly ruleVersion: "0.1";
    readonly structuralInterval: "15m";
    readonly minimumIndependentReferenceCount: 2;
  };
  readonly dataQuality: {
    readonly status: AtlasCoreRangeDataStatus;
    readonly ageSeconds: number;
    readonly maximumAgeSeconds: number;
    readonly missingInputs: readonly AtlasCoreRangeRequiredInput[];
  };
  readonly zone?: AtlasCoreRangeZoneDefinition;
  readonly bar: {
    readonly closed: boolean;
    readonly high?: DecimalString;
    readonly low?: DecimalString;
    readonly close?: DecimalString;
    readonly previousClosedRelation?: AtlasCoreRangeCloseRelation;
  };
}

/**
 * Explainable, closed-bar range-zone observation. It describes whether a
 * normalized zone was touched, rejected, or closed through. It remains a
 * research classification only and cannot become a standalone signal.
 */
export interface AtlasCoreRangeRejectionAssessment {
  readonly kind: "atlas-core.range-rejection-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationObservationId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly configuration: AtlasCoreRangeRejectionInput["configuration"];
  readonly observation: {
    readonly barClosed: boolean;
    readonly zoneId?: string;
    readonly side?: AtlasCoreRangeZoneSide;
    readonly touchedZone?: boolean;
    readonly currentRelation?: AtlasCoreRangeCloseRelation;
    readonly previousClosedRelation?: AtlasCoreRangeCloseRelation;
  };
  readonly disposition: AtlasCoreRangeRejectionDisposition;
  readonly rationale: readonly string[];
  readonly operationalBoundary: {
    readonly role: "RESEARCH_CLASSIFICATION_ONLY";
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
const requiredInputValues: readonly AtlasCoreRangeRequiredInput[] = [
  "ZONE_DEFINITION",
  "BAR_HIGH",
  "BAR_LOW",
  "BAR_CLOSE",
];
const zoneSideValues: readonly AtlasCoreRangeZoneSide[] = [
  "SUPPORT",
  "RESISTANCE",
];
const zoneReferenceKindValues: readonly AtlasCoreRangeZoneReferenceKind[] = [
  "PIVOT_POINT",
  "R1_OR_S1",
  "M_LEVEL",
  "PREVIOUS_DAY_EXTREME",
  "PREVIOUS_WEEK_EXTREME",
  "STRUCTURAL_SWING",
];
const closeRelationValues: readonly AtlasCoreRangeCloseRelation[] = [
  "ABOVE_ZONE",
  "WITHIN_ZONE",
  "BELOW_ZONE",
];
const dispositionValues: readonly AtlasCoreRangeRejectionDisposition[] = [
  "AWAITING_DATA",
  "AWAITING_CLOSED_BAR",
  "CLOSED_ABOVE_ZONE",
  "CLOSED_IN_ZONE",
  "CLOSED_BELOW_ZONE",
  "SUPPORT_REJECTION_OBSERVED",
  "RESISTANCE_REJECTION_OBSERVED",
  "SUPPORT_CLOSE_THROUGH_OBSERVED",
  "RESISTANCE_CLOSE_THROUGH_OBSERVED",
];

export function createAtlasCoreRangeRejectionInput(
  input: AtlasCoreRangeRejectionInput,
): AtlasCoreRangeRejectionInput {
  assertAtlasCoreRangeRejectionInput(input);
  return input;
}

export function assertAtlasCoreRangeRejectionInput(
  input: AtlasCoreRangeRejectionInput,
): void {
  if (input.kind !== "atlas-core.range-rejection-input") {
    throw new Error(
      "Range Rejection input kind must be atlas-core.range-rejection-input.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core Range Rejection input version.");
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error("Range Rejection inputs are restricted to RESEARCH mode.");
  }

  assertIdentifier(input.observationId, "observationId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(
    input.causationContextSnapshotId,
    "causationContextSnapshotId",
  );
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertConfiguration(input.configuration);
  assertDataQuality(input.dataQuality, input.zone, input.bar);
  if (input.zone !== undefined) {
    assertZone(
      input.zone,
      input.configuration.minimumIndependentReferenceCount,
      input.observedAt,
    );
  }
  assertBar(input.bar);
}

export function createAtlasCoreRangeRejectionAssessment(
  input: AtlasCoreRangeRejectionAssessment,
): AtlasCoreRangeRejectionAssessment {
  assertAtlasCoreRangeRejectionAssessment(input);
  return input;
}

export function assertAtlasCoreRangeRejectionAssessment(
  input: AtlasCoreRangeRejectionAssessment,
): void {
  if (input.kind !== "atlas-core.range-rejection-assessment") {
    throw new Error(
      "Range Rejection assessment kind must be atlas-core.range-rejection-assessment.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION) {
    throw new Error(
      "Unsupported Atlas Core Range Rejection assessment version.",
    );
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Range Rejection assessments are restricted to RESEARCH mode.",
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
  configuration: AtlasCoreRangeRejectionInput["configuration"],
): void {
  if (
    configuration.ruleVersion !== ATLAS_CORE_RANGE_REJECTION_VERSION ||
    configuration.structuralInterval !== "15m" ||
    configuration.minimumIndependentReferenceCount !== 2
  ) {
    throw new Error(
      "Atlas Core Range Rejection v0.1 supports two-reference zones on 15-minute bars only.",
    );
  }
}

function assertDataQuality(
  dataQuality: AtlasCoreRangeRejectionInput["dataQuality"],
  zone: AtlasCoreRangeRejectionInput["zone"],
  bar: AtlasCoreRangeRejectionInput["bar"],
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

  const expectedMissingInputs = new Set<AtlasCoreRangeRequiredInput>();
  if (zone === undefined) {
    expectedMissingInputs.add("ZONE_DEFINITION");
  }
  if (bar.high === undefined) {
    expectedMissingInputs.add("BAR_HIGH");
  }
  if (bar.low === undefined) {
    expectedMissingInputs.add("BAR_LOW");
  }
  if (bar.close === undefined) {
    expectedMissingInputs.add("BAR_CLOSE");
  }

  const declaredMissingInputs = new Set<AtlasCoreRangeRequiredInput>();
  for (const missingInput of dataQuality.missingInputs) {
    assertEnum(missingInput, requiredInputValues, "dataQuality.missingInputs");
    if (declaredMissingInputs.has(missingInput)) {
      throw new Error("dataQuality.missingInputs must not contain duplicates.");
    }
    declaredMissingInputs.add(missingInput);
  }

  if (!setsMatch(expectedMissingInputs, declaredMissingInputs)) {
    throw new Error(
      "Range Rejection missing-input declarations must match absent source values.",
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
    throw new Error("Range Rejection data-quality status and facts disagree.");
  }
}

function assertZone(
  zone: AtlasCoreRangeZoneDefinition,
  minimumIndependentReferenceCount: number,
  observedAt: string,
): void {
  assertIdentifier(zone.zoneId, "zone.zoneId");
  assertUtcTimestamp(zone.definedAt, "zone.definedAt");
  if (Date.parse(zone.definedAt) > Date.parse(observedAt)) {
    throw new Error("zone.definedAt must not be later than observedAt.");
  }
  assertEnum(zone.side, zoneSideValues, "zone.side");
  assertDecimal(zone.lowerBound, "zone.lowerBound");
  assertDecimal(zone.upperBound, "zone.upperBound");
  if (compareDecimalStrings(zone.lowerBound, zone.upperBound) > 0) {
    throw new Error("zone.lowerBound must not exceed zone.upperBound.");
  }
  if (zone.references.length < minimumIndependentReferenceCount) {
    throw new Error(
      "A Range Rejection zone requires two independent reference kinds.",
    );
  }
  const referenceKinds = new Set<AtlasCoreRangeZoneReferenceKind>();
  for (const reference of zone.references) {
    assertEnum(reference.kind, zoneReferenceKindValues, "zone.references.kind");
    assertDecimal(reference.level, "zone.references.level");
    if (
      compareDecimalStrings(reference.level, zone.lowerBound) < 0 ||
      compareDecimalStrings(reference.level, zone.upperBound) > 0
    ) {
      throw new Error(
        "Every Range Rejection reference level must be within its zone bounds.",
      );
    }
    const referenceKind = reference.kind;
    if (referenceKinds.has(referenceKind)) {
      throw new Error("zone.references must not contain duplicate kinds.");
    }
    referenceKinds.add(referenceKind);
  }
}

function assertBar(bar: AtlasCoreRangeRejectionInput["bar"]): void {
  if (typeof bar.closed !== "boolean") {
    throw new Error("bar.closed must be a boolean.");
  }
  if (bar.high !== undefined) {
    assertDecimal(bar.high, "bar.high");
  }
  if (bar.low !== undefined) {
    assertDecimal(bar.low, "bar.low");
  }
  if (bar.close !== undefined) {
    assertDecimal(bar.close, "bar.close");
  }
  if (bar.previousClosedRelation !== undefined) {
    assertEnum(
      bar.previousClosedRelation,
      closeRelationValues,
      "bar.previousClosedRelation",
    );
  }
  if (
    bar.high !== undefined &&
    bar.low !== undefined &&
    compareDecimalStrings(bar.low, bar.high) > 0
  ) {
    throw new Error("bar.low must not exceed bar.high.");
  }
  if (
    bar.high !== undefined &&
    bar.close !== undefined &&
    compareDecimalStrings(bar.close, bar.high) > 0
  ) {
    throw new Error("bar.close must not exceed bar.high.");
  }
  if (
    bar.low !== undefined &&
    bar.close !== undefined &&
    compareDecimalStrings(bar.close, bar.low) < 0
  ) {
    throw new Error("bar.close must not be below bar.low.");
  }
}

function assertObservation(
  observation: AtlasCoreRangeRejectionAssessment["observation"],
  disposition: AtlasCoreRangeRejectionDisposition,
): void {
  if (typeof observation.barClosed !== "boolean") {
    throw new Error("observation.barClosed must be a boolean.");
  }
  if (observation.zoneId !== undefined) {
    assertIdentifier(observation.zoneId, "observation.zoneId");
  }
  if (observation.side !== undefined) {
    assertEnum(observation.side, zoneSideValues, "observation.side");
  }
  if (observation.currentRelation !== undefined) {
    assertEnum(
      observation.currentRelation,
      closeRelationValues,
      "observation.currentRelation",
    );
  }
  if (observation.previousClosedRelation !== undefined) {
    assertEnum(
      observation.previousClosedRelation,
      closeRelationValues,
      "observation.previousClosedRelation",
    );
  }

  if (disposition === "AWAITING_DATA") {
    if (
      observation.zoneId !== undefined ||
      observation.side !== undefined ||
      observation.touchedZone !== undefined ||
      observation.currentRelation !== undefined ||
      observation.previousClosedRelation !== undefined
    ) {
      throw new Error(
        "Awaiting-data Range Rejection assessments cannot report zone facts.",
      );
    }
    return;
  }

  if (
    observation.zoneId === undefined ||
    observation.side === undefined ||
    observation.touchedZone === undefined ||
    observation.currentRelation === undefined
  ) {
    throw new Error(
      "Range Rejection assessments with available data require complete zone facts.",
    );
  }

  if (disposition === "AWAITING_CLOSED_BAR") {
    if (observation.barClosed) {
      throw new Error(
        "Awaiting-closed-bar Range Rejection assessments require an open bar.",
      );
    }
    return;
  }

  if (!observation.barClosed) {
    throw new Error(
      "Closed Range Rejection dispositions require a closed bar.",
    );
  }

  if (
    (disposition === "CLOSED_ABOVE_ZONE" &&
      observation.currentRelation !== "ABOVE_ZONE") ||
    (disposition === "CLOSED_IN_ZONE" &&
      observation.currentRelation !== "WITHIN_ZONE") ||
    (disposition === "CLOSED_BELOW_ZONE" &&
      observation.currentRelation !== "BELOW_ZONE") ||
    (disposition === "SUPPORT_REJECTION_OBSERVED" &&
      (observation.side !== "SUPPORT" ||
        !observation.touchedZone ||
        observation.currentRelation !== "ABOVE_ZONE")) ||
    (disposition === "RESISTANCE_REJECTION_OBSERVED" &&
      (observation.side !== "RESISTANCE" ||
        !observation.touchedZone ||
        observation.currentRelation !== "BELOW_ZONE")) ||
    (disposition === "SUPPORT_CLOSE_THROUGH_OBSERVED" &&
      (observation.side !== "SUPPORT" ||
        observation.currentRelation !== "BELOW_ZONE" ||
        observation.previousClosedRelation !== "ABOVE_ZONE")) ||
    (disposition === "RESISTANCE_CLOSE_THROUGH_OBSERVED" &&
      (observation.side !== "RESISTANCE" ||
        observation.currentRelation !== "ABOVE_ZONE" ||
        observation.previousClosedRelation !== "BELOW_ZONE"))
  ) {
    throw new Error(
      "Range Rejection disposition must agree with the recorded zone interaction.",
    );
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreRangeRejectionAssessment["operationalBoundary"],
): void {
  if (
    boundary.role !== "RESEARCH_CLASSIFICATION_ONLY" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "Range Rejection assessments cannot create decisions, approve risk, or create execution instructions.",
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
      "Range Rejection assessments cannot validate research, approve risk, or enable execution.",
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

  if (firstScaled > secondScaled) {
    return 1;
  }
  if (firstScaled < secondScaled) {
    return -1;
  }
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

function assertNonEmptyArray<T>(value: readonly T[], fieldName: string): void {
  if (value.length === 0) {
    throw new Error(`${fieldName} must contain at least one item.`);
  }
}

function assertEnum<T extends string>(
  value: string,
  values: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!values.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
