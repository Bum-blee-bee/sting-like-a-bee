import type { ContractVersion, DecimalString } from "./market-data.js";

export const ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_AVWAP_CONTEXT_VERSION = "0.1" as const;

export type AtlasCoreAvwapDataStatus = "COMPLETE" | "MISSING" | "STALE";
export type AtlasCoreAvwapRequiredInput = "CLOSE" | "PRIMARY_AVWAP";
export type AtlasCoreAvwapRelation = "ABOVE" | "AT_OR_TOUCHING" | "BELOW";
export type AtlasCoreAvwapContextDisposition =
  | "AWAITING_DATA"
  | "AWAITING_CLOSED_BAR"
  | "CLOSED_ABOVE"
  | "CLOSED_BELOW"
  | "CLOSED_AT_OR_TOUCHING"
  | "TRANSITIONED_ABOVE"
  | "TRANSITIONED_BELOW";

/**
 * Versioned, research-only AVWAP observation input.
 *
 * v0.1 intentionally admits one configuration only: Daily HLC3 AVWAP on a
 * 15-minute context bar. The input contains no setup direction, target, risk,
 * position, leverage, P&L, or order fields. An upstream adapter supplies the
 * observed values; this contract never reads a chart or provider directly.
 */
export interface AtlasCoreAvwapContextInput {
  readonly kind: "atlas-core.avwap-context-input";
  readonly schemaVersion: ContractVersion;
  readonly observationId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly configuration: {
    readonly contextVersion: "0.1";
    readonly anchor: "DAY";
    readonly source: "HLC3";
    readonly interval: "15m";
  };
  readonly dataQuality: {
    readonly status: AtlasCoreAvwapDataStatus;
    readonly ageSeconds: number;
    readonly maximumAgeSeconds: number;
    readonly missingInputs: readonly AtlasCoreAvwapRequiredInput[];
  };
  readonly bar: {
    readonly closed: boolean;
    readonly close?: DecimalString;
    readonly primaryAvwap?: DecimalString;
    readonly previousClosedRelation?: AtlasCoreAvwapRelation;
  };
}

/**
 * Explainable AVWAP context classification. It is a context observation only:
 * the Strategy Research boundary must not treat it as a standalone setup,
 * decision, risk approval, or execution instruction.
 */
export interface AtlasCoreAvwapContextAssessment {
  readonly kind: "atlas-core.avwap-context-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationObservationId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly configuration: AtlasCoreAvwapContextInput["configuration"];
  readonly observation: {
    readonly barClosed: boolean;
    readonly currentRelation?: AtlasCoreAvwapRelation;
    readonly previousClosedRelation?: AtlasCoreAvwapRelation;
  };
  readonly disposition: AtlasCoreAvwapContextDisposition;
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
const requiredInputValues: readonly AtlasCoreAvwapRequiredInput[] = [
  "CLOSE",
  "PRIMARY_AVWAP",
];
const relationValues: readonly AtlasCoreAvwapRelation[] = [
  "ABOVE",
  "AT_OR_TOUCHING",
  "BELOW",
];
const dispositionValues: readonly AtlasCoreAvwapContextDisposition[] = [
  "AWAITING_DATA",
  "AWAITING_CLOSED_BAR",
  "CLOSED_ABOVE",
  "CLOSED_BELOW",
  "CLOSED_AT_OR_TOUCHING",
  "TRANSITIONED_ABOVE",
  "TRANSITIONED_BELOW",
];

export function createAtlasCoreAvwapContextInput(
  input: AtlasCoreAvwapContextInput,
): AtlasCoreAvwapContextInput {
  assertAtlasCoreAvwapContextInput(input);
  return input;
}

export function assertAtlasCoreAvwapContextInput(
  input: AtlasCoreAvwapContextInput,
): void {
  if (input.kind !== "atlas-core.avwap-context-input") {
    throw new Error(
      "AVWAP context input kind must be atlas-core.avwap-context-input.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core AVWAP context input version.");
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error("AVWAP context inputs are restricted to RESEARCH mode.");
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

export function createAtlasCoreAvwapContextAssessment(
  input: AtlasCoreAvwapContextAssessment,
): AtlasCoreAvwapContextAssessment {
  assertAtlasCoreAvwapContextAssessment(input);
  return input;
}

export function assertAtlasCoreAvwapContextAssessment(
  input: AtlasCoreAvwapContextAssessment,
): void {
  if (input.kind !== "atlas-core.avwap-context-assessment") {
    throw new Error(
      "AVWAP context assessment kind must be atlas-core.avwap-context-assessment.",
    );
  }
  if (input.schemaVersion !== ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core AVWAP context assessment version.");
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "AVWAP context assessments are restricted to RESEARCH mode.",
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
  configuration: AtlasCoreAvwapContextInput["configuration"],
): void {
  if (
    configuration.contextVersion !== ATLAS_CORE_AVWAP_CONTEXT_VERSION ||
    configuration.anchor !== "DAY" ||
    configuration.source !== "HLC3" ||
    configuration.interval !== "15m"
  ) {
    throw new Error(
      "Atlas Core AVWAP Context v0.1 supports only Daily HLC3 AVWAP on 15-minute bars.",
    );
  }
}

function assertDataQuality(
  dataQuality: AtlasCoreAvwapContextInput["dataQuality"],
  bar: AtlasCoreAvwapContextInput["bar"],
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

  const expectedMissingInputs = new Set<AtlasCoreAvwapRequiredInput>();
  if (bar.close === undefined) {
    expectedMissingInputs.add("CLOSE");
  }
  if (bar.primaryAvwap === undefined) {
    expectedMissingInputs.add("PRIMARY_AVWAP");
  }

  const declaredMissingInputs = new Set<AtlasCoreAvwapRequiredInput>();
  for (const missingInput of dataQuality.missingInputs) {
    assertEnum(missingInput, requiredInputValues, "dataQuality.missingInputs");
    if (declaredMissingInputs.has(missingInput)) {
      throw new Error("dataQuality.missingInputs must not contain duplicates.");
    }
    declaredMissingInputs.add(missingInput);
  }

  if (!setsMatch(expectedMissingInputs, declaredMissingInputs)) {
    throw new Error(
      "AVWAP context missing-input declarations must match absent bar values.",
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
    throw new Error("AVWAP context data-quality status and facts disagree.");
  }
}

function assertBar(bar: AtlasCoreAvwapContextInput["bar"]): void {
  if (typeof bar.closed !== "boolean") {
    throw new Error("bar.closed must be a boolean.");
  }
  if (bar.close !== undefined) {
    assertDecimal(bar.close, "bar.close");
  }
  if (bar.primaryAvwap !== undefined) {
    assertDecimal(bar.primaryAvwap, "bar.primaryAvwap");
  }
  if (bar.previousClosedRelation !== undefined) {
    assertEnum(
      bar.previousClosedRelation,
      relationValues,
      "bar.previousClosedRelation",
    );
  }
}

function assertObservation(
  observation: AtlasCoreAvwapContextAssessment["observation"],
  disposition: AtlasCoreAvwapContextDisposition,
): void {
  if (typeof observation.barClosed !== "boolean") {
    throw new Error("observation.barClosed must be a boolean.");
  }
  if (observation.currentRelation !== undefined) {
    assertEnum(
      observation.currentRelation,
      relationValues,
      "observation.currentRelation",
    );
  }
  if (observation.previousClosedRelation !== undefined) {
    assertEnum(
      observation.previousClosedRelation,
      relationValues,
      "observation.previousClosedRelation",
    );
  }

  if (disposition === "AWAITING_DATA") {
    if (observation.currentRelation !== undefined) {
      throw new Error(
        "Awaiting-data AVWAP assessments cannot report a relation.",
      );
    }
    return;
  }

  if (observation.currentRelation === undefined) {
    throw new Error(
      "AVWAP assessments with available data require a relation.",
    );
  }

  if (disposition === "AWAITING_CLOSED_BAR") {
    if (observation.barClosed) {
      throw new Error(
        "Awaiting-closed-bar AVWAP assessments require an open bar.",
      );
    }
    return;
  }

  if (!observation.barClosed) {
    throw new Error("Closed AVWAP dispositions require a closed bar.");
  }

  if (
    (disposition === "CLOSED_ABOVE" &&
      observation.currentRelation !== "ABOVE") ||
    (disposition === "CLOSED_BELOW" &&
      observation.currentRelation !== "BELOW") ||
    (disposition === "CLOSED_AT_OR_TOUCHING" &&
      observation.currentRelation !== "AT_OR_TOUCHING") ||
    (disposition === "TRANSITIONED_ABOVE" &&
      (observation.currentRelation !== "ABOVE" ||
        observation.previousClosedRelation !== "BELOW")) ||
    (disposition === "TRANSITIONED_BELOW" &&
      (observation.currentRelation !== "BELOW" ||
        observation.previousClosedRelation !== "ABOVE"))
  ) {
    throw new Error(
      "AVWAP context disposition must agree with the closed-bar relations.",
    );
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreAvwapContextAssessment["operationalBoundary"],
): void {
  if (
    boundary.role !== "CONTEXT_OBSERVATION_ONLY" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "AVWAP context assessments cannot create decisions, approve risk, or create execution instructions.",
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
      "AVWAP context assessments cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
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
