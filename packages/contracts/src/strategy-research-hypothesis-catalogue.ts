import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION =
  "v1" as const;

export type AtlasStrategyResearchHypothesisCategory =
  | "SETUP_CANDIDATE"
  | "CONTEXT_FILTER_CANDIDATE"
  | "OBSERVATION_MODULE"
  | "DISCRETIONARY_ANNOTATION";

export type AtlasStrategyResearchHypothesisStage =
  "DOCUMENTED" | "CAPTURE_READY" | "EVIDENCE_CAPTURE";

export type AtlasStrategyResearchHypothesisDirection =
  "LONG" | "SHORT" | "BIDIRECTIONAL" | "NOT_DIRECTIONAL";

export type AtlasStrategyResearchEvidenceFamily =
  | "MARKET_STRUCTURE"
  | "LEVEL_INTERACTION"
  | "CLOSED_BAR_CONFIRMATION"
  | "MULTI_TIMEFRAME_CONTEXT"
  | "EMA_CONTEXT"
  | "ANCHORED_VWAP_CONTEXT"
  | "MOMENTUM_CONTEXT"
  | "VOLUME_CONTEXT"
  | "SESSION_CONTEXT"
  | "DISCRETIONARY_MARKET_ANNOTATION";

export type AtlasStrategyResearchTimeframe = "1m" | "5m" | "15m" | "30m" | "1h";

/**
 * A named research hypothesis, its explicit evidence boundary, and the stage
 * at which it may be studied. It is neither a strategy verdict nor a
 * tradable instruction.
 */
export interface AtlasStrategyResearchHypothesis {
  readonly kind: "atlas.strategy-research-hypothesis";
  readonly schemaVersion: ContractVersion;
  readonly hypothesisId: string;
  readonly hypothesisVersion: string;
  readonly name: string;
  readonly category: AtlasStrategyResearchHypothesisCategory;
  readonly stage: AtlasStrategyResearchHypothesisStage;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly documentedAt: string;
  readonly scope: {
    readonly direction: AtlasStrategyResearchHypothesisDirection;
    readonly structuralTimeframes: readonly AtlasStrategyResearchTimeframe[];
    readonly executionTimeframes: readonly AtlasStrategyResearchTimeframe[];
  };
  readonly evidence: {
    readonly requiredFamilies: readonly AtlasStrategyResearchEvidenceFamily[];
    readonly documentationReferences: readonly string[];
  };
  readonly operationalBoundary: {
    readonly role:
      | "SETUP_CANDIDATE_ONLY"
      | "CONTEXT_FILTER_ONLY"
      | "OBSERVATION_ONLY"
      | "ANNOTATION_ONLY";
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

/**
 * An immutable, versioned map of hypotheses. It gives Atlas a discoverable
 * research portfolio without allowing an indicator or discretionary idea to
 * silently become an executable strategy.
 */
export interface AtlasStrategyResearchHypothesisCatalogue {
  readonly kind: "atlas.strategy-research-hypothesis-catalogue";
  readonly schemaVersion: ContractVersion;
  readonly catalogueId: string;
  readonly catalogueVersion: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly publishedAt: string;
  readonly hypotheses: readonly AtlasStrategyResearchHypothesis[];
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

const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const categoryValues: readonly AtlasStrategyResearchHypothesisCategory[] = [
  "SETUP_CANDIDATE",
  "CONTEXT_FILTER_CANDIDATE",
  "OBSERVATION_MODULE",
  "DISCRETIONARY_ANNOTATION",
];
const stageValues: readonly AtlasStrategyResearchHypothesisStage[] = [
  "DOCUMENTED",
  "CAPTURE_READY",
  "EVIDENCE_CAPTURE",
];
const directionValues: readonly AtlasStrategyResearchHypothesisDirection[] = [
  "LONG",
  "SHORT",
  "BIDIRECTIONAL",
  "NOT_DIRECTIONAL",
];
const timeframeValues: readonly AtlasStrategyResearchTimeframe[] = [
  "1m",
  "5m",
  "15m",
  "30m",
  "1h",
];
const evidenceFamilyValues: readonly AtlasStrategyResearchEvidenceFamily[] = [
  "MARKET_STRUCTURE",
  "LEVEL_INTERACTION",
  "CLOSED_BAR_CONFIRMATION",
  "MULTI_TIMEFRAME_CONTEXT",
  "EMA_CONTEXT",
  "ANCHORED_VWAP_CONTEXT",
  "MOMENTUM_CONTEXT",
  "VOLUME_CONTEXT",
  "SESSION_CONTEXT",
  "DISCRETIONARY_MARKET_ANNOTATION",
];

export function createAtlasStrategyResearchHypothesis(
  input: AtlasStrategyResearchHypothesis,
): AtlasStrategyResearchHypothesis {
  assertAtlasStrategyResearchHypothesis(input);
  return input;
}

export function assertAtlasStrategyResearchHypothesis(
  input: AtlasStrategyResearchHypothesis,
): void {
  if (input.kind !== "atlas.strategy-research-hypothesis") {
    throw new Error("Strategy Research hypothesis kind is invalid.");
  }
  if (
    input.schemaVersion !== ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research hypothesis version.");
  }
  assertIdentifier(input.hypothesisId, "hypothesisId");
  assertIdentifier(input.hypothesisVersion, "hypothesisVersion");
  assertIdentifier(input.name, "name");
  assertUtcTimestamp(input.documentedAt, "documentedAt");
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research hypotheses are restricted to RESEARCH mode.",
    );
  }

  assertEnum(input.category, categoryValues, "category");
  assertEnum(input.stage, stageValues, "stage");
  assertScope(input.scope);
  assertEvidence(input.evidence);
  assertOperationalBoundary(input);
  assertResearchSafety(input);
}

export function createAtlasStrategyResearchHypothesisCatalogue(
  input: AtlasStrategyResearchHypothesisCatalogue,
): AtlasStrategyResearchHypothesisCatalogue {
  assertAtlasStrategyResearchHypothesisCatalogue(input);
  return input;
}

export function assertAtlasStrategyResearchHypothesisCatalogue(
  input: AtlasStrategyResearchHypothesisCatalogue,
): void {
  if (input.kind !== "atlas.strategy-research-hypothesis-catalogue") {
    throw new Error("Strategy Research hypothesis catalogue kind is invalid.");
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research hypothesis catalogue version.",
    );
  }
  assertIdentifier(input.catalogueId, "catalogueId");
  assertIdentifier(input.catalogueVersion, "catalogueVersion");
  assertUtcTimestamp(input.publishedAt, "publishedAt");
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research hypothesis catalogues are restricted to RESEARCH mode.",
    );
  }
  if (input.hypotheses.length === 0) {
    throw new Error(
      "Strategy Research hypothesis catalogues require a hypothesis.",
    );
  }

  const hypothesisIds = new Set<string>();
  for (const hypothesis of input.hypotheses) {
    assertAtlasStrategyResearchHypothesis(hypothesis);
    assertUnique(hypothesis.hypothesisId, hypothesisIds, "hypothesis IDs");
    if (Date.parse(hypothesis.documentedAt) > Date.parse(input.publishedAt)) {
      throw new Error(
        "A hypothesis catalogue cannot be published before one of its hypotheses is documented.",
      );
    }
  }
  assertResearchSafety(input);
}

function assertScope(input: AtlasStrategyResearchHypothesis["scope"]): void {
  assertEnum(input.direction, directionValues, "scope.direction");
  assertEnumArray(
    input.structuralTimeframes,
    timeframeValues,
    "scope.structuralTimeframes",
  );
  assertEnumArray(
    input.executionTimeframes,
    timeframeValues,
    "scope.executionTimeframes",
  );
}

function assertEvidence(
  input: AtlasStrategyResearchHypothesis["evidence"],
): void {
  assertEnumArray(
    input.requiredFamilies,
    evidenceFamilyValues,
    "evidence.requiredFamilies",
  );
  assertIdentifierArray(
    input.documentationReferences,
    "evidence.documentationReferences",
  );
}

function assertOperationalBoundary(
  input: AtlasStrategyResearchHypothesis,
): void {
  const expectedRole = {
    SETUP_CANDIDATE: "SETUP_CANDIDATE_ONLY",
    CONTEXT_FILTER_CANDIDATE: "CONTEXT_FILTER_ONLY",
    OBSERVATION_MODULE: "OBSERVATION_ONLY",
    DISCRETIONARY_ANNOTATION: "ANNOTATION_ONLY",
  } as const;
  if (input.operationalBoundary.role !== expectedRole[input.category]) {
    throw new Error(
      "A research hypothesis operational role must match its category.",
    );
  }
  if (
    input.operationalBoundary.canCreateDecisionEvidence ||
    input.operationalBoundary.canApproveRisk ||
    input.operationalBoundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "Research hypotheses cannot create decisions, approve risk, or create execution instructions.",
    );
  }

  if (
    input.category === "SETUP_CANDIDATE" &&
    input.scope.direction === "NOT_DIRECTIONAL"
  ) {
    throw new Error(
      "A setup candidate must declare a trading direction scope.",
    );
  }
  if (
    input.category === "SETUP_CANDIDATE" &&
    !hasEveryEvidenceFamily(input.evidence.requiredFamilies, [
      "MARKET_STRUCTURE",
      "LEVEL_INTERACTION",
      "CLOSED_BAR_CONFIRMATION",
    ])
  ) {
    throw new Error(
      "A setup candidate requires structure, level interaction, and closed-bar confirmation evidence.",
    );
  }
  if (
    input.category === "CONTEXT_FILTER_CANDIDATE" &&
    !input.evidence.requiredFamilies.some((family) =>
      [
        "EMA_CONTEXT",
        "ANCHORED_VWAP_CONTEXT",
        "MOMENTUM_CONTEXT",
        "VOLUME_CONTEXT",
        "SESSION_CONTEXT",
      ].includes(family),
    )
  ) {
    throw new Error(
      "A context-filter candidate requires at least one contextual evidence family.",
    );
  }
  if (
    input.category === "DISCRETIONARY_ANNOTATION" &&
    !input.evidence.requiredFamilies.includes("DISCRETIONARY_MARKET_ANNOTATION")
  ) {
    throw new Error(
      "A discretionary annotation requires its explicit annotation evidence family.",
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
      "Research hypothesis records cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function hasEveryEvidenceFamily(
  observed: readonly AtlasStrategyResearchEvidenceFamily[],
  required: readonly AtlasStrategyResearchEvidenceFamily[],
): boolean {
  return required.every((family) => observed.includes(family));
}

function assertIdentifierArray(
  values: readonly string[],
  fieldName: string,
): void {
  if (values.length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
  const uniqueValues = new Set<string>();
  for (const value of values) {
    assertIdentifier(value, fieldName);
    assertUnique(value, uniqueValues, fieldName);
  }
}

function assertEnumArray<T extends string>(
  values: readonly string[],
  allowed: readonly T[],
  fieldName: string,
): void {
  if (values.length === 0) {
    throw new Error(`${fieldName} must not be empty.`);
  }
  const uniqueValues = new Set<string>();
  for (const value of values) {
    assertEnum(value, allowed, fieldName);
    assertUnique(value, uniqueValues, fieldName);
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

function assertUnique(
  value: string,
  values: Set<string>,
  fieldName: string,
): void {
  if (values.has(value)) {
    throw new Error(`${fieldName} must not contain duplicates.`);
  }
  values.add(value);
}
