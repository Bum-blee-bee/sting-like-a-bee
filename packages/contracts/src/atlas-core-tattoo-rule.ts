import type { ContractVersion, DecimalString } from "./market-data.js";

export const ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_TATTOO_RULE_VERSION = "0.1" as const;

export type AtlasCoreTattooDirection = "LONG" | "SHORT";
export type TattooDataStatus = "COMPLETE" | "MISSING" | "STALE";
export type TattooRequiredInput =
  | "STRUCTURE_PIVOTS"
  | "CANDLE_CONFIRMATION"
  | "NECKLINE_CLOSE"
  | "RETEST"
  | "EXECUTION_RESPONSE"
  | "TARGET_ZONE";
export type TattooCandleConfirmation = "CONFIRMED" | "NOT_CONFIRMED";
export type TattooNecklineState =
  "NOT_CLOSED" | "CLOSED_IN_DIRECTION" | "CLOSED_AGAINST_DIRECTION";
export type TattooRetestState = "NOT_OBSERVED" | "HELD" | "FAILED";
export type TattooExecutionResponse =
  "NOT_OBSERVED" | "CLOSED_IN_DIRECTION" | "CLOSED_AGAINST_DIRECTION";
export type AtlasCoreTattooDisposition =
  | "AWAITING_DATA"
  | "AWAITING_CONFIRMATION"
  | "NO_TRADE"
  | "SETUP_INVALIDATED"
  | "FIRST_ENTRY_CANDIDATE"
  | "CONFIRMED_ADD_CANDIDATE";

export interface TattooPivot {
  readonly price: DecimalString;
  readonly confirmedOnClosedBar: boolean;
  readonly barsConfirmedAfterPivot: number;
}

/**
 * Normalized facts required by Tattoo Rule v0.1.
 *
 * An upstream research adapter supplies these facts. This contract deliberately
 * does not parse charts, call a provider, calculate an order, or infer a pivot
 * from an incomplete candle.
 */
export interface AtlasCoreTattooRuleInput {
  readonly kind: "atlas-core.tattoo-rule-input";
  readonly schemaVersion: ContractVersion;
  readonly evaluationId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly direction: AtlasCoreTattooDirection;
  readonly configuration: {
    readonly ruleVersion: "0.1";
    readonly structureInterval: "15m";
    readonly executionInterval: "1m" | "5m";
    readonly pivotConfirmationBars: 2;
    readonly minimumTargetReferenceCount: 2;
    readonly minimumRMultiple: "1.5";
  };
  readonly dataQuality: {
    readonly status: TattooDataStatus;
    readonly ageSeconds: number;
    readonly maximumAgeSeconds: number;
    readonly missingInputs: readonly TattooRequiredInput[];
  };
  readonly structure: {
    readonly priorMove: "DECLINE" | "RISE";
    readonly firstPivot: TattooPivot;
    readonly neckline: TattooPivot;
    readonly secondPivot: TattooPivot;
    readonly candleConfirmation: TattooCandleConfirmation;
  };
  readonly confirmation: {
    readonly neckline: TattooNecklineState;
    readonly retest: TattooRetestState;
    readonly executionResponse: TattooExecutionResponse;
  };
  readonly target: {
    readonly identifiedBeforeEntry: boolean;
    readonly independentReferenceCount: number;
    readonly minimumRMultiple: DecimalString;
  };
}

/**
 * Explainable result of applying Tattoo Rule v0.1 to normalized research facts.
 * It is a classification for the Strategy Research boundary, never a signal or
 * executable decision.
 */
export interface AtlasCoreTattooRuleAssessment {
  readonly kind: "atlas-core.tattoo-rule-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationEvaluationId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly rule: {
    readonly ruleId: "atlas-core-tattoo";
    readonly ruleVersion: "0.1";
    readonly direction: AtlasCoreTattooDirection;
  };
  readonly disposition: AtlasCoreTattooDisposition;
  readonly rationale: readonly string[];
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
const requiredInputValues: readonly TattooRequiredInput[] = [
  "STRUCTURE_PIVOTS",
  "CANDLE_CONFIRMATION",
  "NECKLINE_CLOSE",
  "RETEST",
  "EXECUTION_RESPONSE",
  "TARGET_ZONE",
];

export function createAtlasCoreTattooRuleInput(
  input: AtlasCoreTattooRuleInput,
): AtlasCoreTattooRuleInput {
  assertAtlasCoreTattooRuleInput(input);
  return input;
}

export function assertAtlasCoreTattooRuleInput(
  input: AtlasCoreTattooRuleInput,
): void {
  if (input.kind !== "atlas-core.tattoo-rule-input") {
    throw new Error(
      "Tattoo rule input kind must be atlas-core.tattoo-rule-input.",
    );
  }

  if (input.schemaVersion !== ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION) {
    throw new Error("Unsupported Atlas Core Tattoo rule input schema version.");
  }

  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error("Tattoo rule inputs are restricted to RESEARCH mode.");
  }

  assertIdentifier(input.evaluationId, "evaluationId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(
    input.causationContextSnapshotId,
    "causationContextSnapshotId",
  );
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertEnumValue(input.direction, ["LONG", "SHORT"], "direction");
  assertConfiguration(input.configuration);
  assertDataQuality(input.dataQuality);
  assertStructure(input.structure);
  assertConfirmation(input.confirmation);
  assertTarget(input.target);
}

export function createAtlasCoreTattooRuleAssessment(
  input: AtlasCoreTattooRuleAssessment,
): AtlasCoreTattooRuleAssessment {
  assertAtlasCoreTattooRuleAssessment(input);
  return input;
}

export function assertAtlasCoreTattooRuleAssessment(
  input: AtlasCoreTattooRuleAssessment,
): void {
  if (input.kind !== "atlas-core.tattoo-rule-assessment") {
    throw new Error(
      "Tattoo rule assessment kind must be atlas-core.tattoo-rule-assessment.",
    );
  }

  if (input.schemaVersion !== ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION) {
    throw new Error(
      "Unsupported Atlas Core Tattoo rule assessment schema version.",
    );
  }

  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error("Tattoo rule assessments are restricted to RESEARCH mode.");
  }

  assertIdentifier(input.assessmentId, "assessmentId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationEvaluationId, "causationEvaluationId");
  assertUtcTimestamp(input.producedAt, "producedAt");
  if (
    input.rule.ruleId !== "atlas-core-tattoo" ||
    input.rule.ruleVersion !== ATLAS_CORE_TATTOO_RULE_VERSION
  ) {
    throw new Error("Tattoo rule assessment has an unsupported rule identity.");
  }
  assertEnumValue(input.rule.direction, ["LONG", "SHORT"], "rule.direction");
  assertEnumValue(
    input.disposition,
    [
      "AWAITING_DATA",
      "AWAITING_CONFIRMATION",
      "NO_TRADE",
      "SETUP_INVALIDATED",
      "FIRST_ENTRY_CANDIDATE",
      "CONFIRMED_ADD_CANDIDATE",
    ],
    "disposition",
  );
  assertNonEmptyArray(input.rationale, "rationale");

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Tattoo rule assessments cannot approve risk or execution.",
    );
  }

  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertConfiguration(
  configuration: AtlasCoreTattooRuleInput["configuration"],
): void {
  if (
    configuration.ruleVersion !== ATLAS_CORE_TATTOO_RULE_VERSION ||
    configuration.structureInterval !== "15m" ||
    (configuration.executionInterval !== "1m" &&
      configuration.executionInterval !== "5m") ||
    configuration.pivotConfirmationBars !== 2 ||
    configuration.minimumTargetReferenceCount !== 2 ||
    configuration.minimumRMultiple !== "1.5"
  ) {
    throw new Error("Tattoo Rule v0.1 configuration is unsupported.");
  }
}

function assertDataQuality(
  dataQuality: AtlasCoreTattooRuleInput["dataQuality"],
): void {
  assertEnumValue(
    dataQuality.status,
    ["COMPLETE", "MISSING", "STALE"],
    "dataQuality.status",
  );
  assertNonNegativeInteger(dataQuality.ageSeconds, "dataQuality.ageSeconds");
  assertNonNegativeInteger(
    dataQuality.maximumAgeSeconds,
    "dataQuality.maximumAgeSeconds",
  );

  const missingInputs = new Set<TattooRequiredInput>();
  for (const missingInput of dataQuality.missingInputs) {
    assertEnumValue(
      missingInput,
      requiredInputValues,
      "dataQuality.missingInputs",
    );
    if (missingInputs.has(missingInput)) {
      throw new Error("dataQuality.missingInputs must not contain duplicates.");
    }
    missingInputs.add(missingInput);
  }

  if (
    (dataQuality.status === "COMPLETE" &&
      (missingInputs.size > 0 ||
        dataQuality.ageSeconds > dataQuality.maximumAgeSeconds)) ||
    (dataQuality.status === "MISSING" && missingInputs.size === 0) ||
    (dataQuality.status === "STALE" &&
      (missingInputs.size > 0 ||
        dataQuality.ageSeconds <= dataQuality.maximumAgeSeconds))
  ) {
    throw new Error("Tattoo rule data-quality status and facts disagree.");
  }
}

function assertStructure(
  structure: AtlasCoreTattooRuleInput["structure"],
): void {
  assertEnumValue(
    structure.priorMove,
    ["DECLINE", "RISE"],
    "structure.priorMove",
  );
  assertPivot(structure.firstPivot, "structure.firstPivot");
  assertPivot(structure.neckline, "structure.neckline");
  assertPivot(structure.secondPivot, "structure.secondPivot");
  assertEnumValue(
    structure.candleConfirmation,
    ["CONFIRMED", "NOT_CONFIRMED"],
    "structure.candleConfirmation",
  );
}

function assertPivot(pivot: TattooPivot, fieldName: string): void {
  assertDecimal(pivot.price, `${fieldName}.price`);
  assertNonNegativeInteger(
    pivot.barsConfirmedAfterPivot,
    `${fieldName}.barsConfirmedAfterPivot`,
  );
}

function assertConfirmation(
  confirmation: AtlasCoreTattooRuleInput["confirmation"],
): void {
  assertEnumValue(
    confirmation.neckline,
    ["NOT_CLOSED", "CLOSED_IN_DIRECTION", "CLOSED_AGAINST_DIRECTION"],
    "confirmation.neckline",
  );
  assertEnumValue(
    confirmation.retest,
    ["NOT_OBSERVED", "HELD", "FAILED"],
    "confirmation.retest",
  );
  assertEnumValue(
    confirmation.executionResponse,
    ["NOT_OBSERVED", "CLOSED_IN_DIRECTION", "CLOSED_AGAINST_DIRECTION"],
    "confirmation.executionResponse",
  );

  const necklineSupportsFurtherConfirmation =
    confirmation.neckline === "CLOSED_IN_DIRECTION";
  const retestSupportsExecutionResponse = confirmation.retest === "HELD";

  if (
    !necklineSupportsFurtherConfirmation &&
    (confirmation.retest !== "NOT_OBSERVED" ||
      confirmation.executionResponse !== "NOT_OBSERVED")
  ) {
    throw new Error(
      "A retest or execution response requires a closed neckline in direction.",
    );
  }

  if (
    !retestSupportsExecutionResponse &&
    confirmation.executionResponse !== "NOT_OBSERVED"
  ) {
    throw new Error("An execution response requires a held neckline retest.");
  }
}

function assertTarget(target: AtlasCoreTattooRuleInput["target"]): void {
  assertNonNegativeInteger(
    target.independentReferenceCount,
    "target.independentReferenceCount",
  );
  assertDecimal(target.minimumRMultiple, "target.minimumRMultiple");
  if (!isStrictlyPositiveDecimal(target.minimumRMultiple)) {
    throw new Error("target.minimumRMultiple must be greater than zero.");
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

function assertDecimal(value: string, fieldName: string): void {
  if (!decimalPattern.test(value)) {
    throw new Error(`${fieldName} must be a decimal string.`);
  }
}

function isStrictlyPositiveDecimal(value: string): boolean {
  if (value.startsWith("-")) {
    return false;
  }

  return /[1-9]/.test(value.replace(".", ""));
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

function assertEnumValue<T extends string>(
  value: string,
  validValues: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!validValues.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
