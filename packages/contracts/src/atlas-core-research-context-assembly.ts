import type { ContractVersion } from "./market-data.js";

export const ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_VERSION = "0.1" as const;

/**
 * The independently versioned contextual families that may be referenced by
 * Atlas Core Tattoo research. A family is a reference type, not a vote, score,
 * or directional claim.
 */
export type AtlasCoreResearchContextFamily =
  "DAILY_AVWAP" | "RANGE_REJECTION" | "EMA_CLOUD" | "STOCH_RSI";

export type AtlasCoreResearchContextAvailability =
  "AVAILABLE" | "AWAITING_DATA" | "AWAITING_CLOSED_BAR";

export type AtlasCoreResearchContextAssemblyDisposition =
  "AWAITING_CONTEXT" | "COMPLETE_FOR_RESEARCH_REVIEW";

export interface AtlasCoreResearchContextReference {
  readonly family: AtlasCoreResearchContextFamily;
  readonly inputId: string;
  readonly assessmentId: string;
  readonly observedAt: string;
  readonly interval: "1m" | "5m" | "15m";
  readonly availability: AtlasCoreResearchContextAvailability;
}

/**
 * A versioned input that names one Tattoo Rule v0.1 research subject and the
 * independently produced context assessments that are eligible to sit beside
 * it. The input intentionally copies identifiers and readiness only; source
 * dispositions never become an aggregate opinion here.
 */
export interface AtlasCoreResearchContextAssemblyInput {
  readonly kind: "atlas-core.research-context-assembly-input";
  readonly schemaVersion: ContractVersion;
  readonly assemblyId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly observedAt: string;
  readonly configuration: {
    readonly assemblyVersion: "0.1";
    readonly structuralInterval: "15m";
    readonly maximumContextAgeSeconds: 900;
    readonly requiredContextFamilies: readonly AtlasCoreResearchContextFamily[];
  };
  readonly subject: {
    readonly researchRecordId: string;
    readonly assessmentKind: "atlas-core.tattoo-rule-assessment";
    readonly assessmentId: string;
    readonly structuralInterval: "15m";
  };
  readonly contextReferences: readonly AtlasCoreResearchContextReference[];
}

/**
 * An immutable, research-only record of multi-context completeness. It can
 * say only whether the declared context references are ready for a later human
 * research review; it cannot interpret their content or create evidence.
 */
export interface AtlasCoreResearchContextAssembly {
  readonly kind: "atlas-core.research-context-assembly";
  readonly schemaVersion: ContractVersion;
  readonly assemblyId: string;
  readonly correlationId: string;
  readonly causationContextSnapshotId: string;
  readonly source: "atlas-core-strategy";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly configuration: AtlasCoreResearchContextAssemblyInput["configuration"];
  readonly subject: AtlasCoreResearchContextAssemblyInput["subject"];
  readonly contextReferences: readonly AtlasCoreResearchContextReference[];
  readonly coverage: {
    readonly availableRequiredFamilies: readonly AtlasCoreResearchContextFamily[];
    readonly awaitingRequiredFamilies: readonly AtlasCoreResearchContextFamily[];
  };
  readonly disposition: AtlasCoreResearchContextAssemblyDisposition;
  readonly rationale: readonly string[];
  readonly operationalBoundary: {
    readonly role: "CONTEXT_ASSEMBLY_ONLY";
    readonly canCreateDecisionEvidence: false;
    readonly canCreateResearchVerdict: false;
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

const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const familyValues: readonly AtlasCoreResearchContextFamily[] = [
  "DAILY_AVWAP",
  "RANGE_REJECTION",
  "EMA_CLOUD",
  "STOCH_RSI",
];
const availabilityValues: readonly AtlasCoreResearchContextAvailability[] = [
  "AVAILABLE",
  "AWAITING_DATA",
  "AWAITING_CLOSED_BAR",
];
const dispositionValues: readonly AtlasCoreResearchContextAssemblyDisposition[] =
  ["AWAITING_CONTEXT", "COMPLETE_FOR_RESEARCH_REVIEW"];

export function createAtlasCoreResearchContextAssemblyInput(
  input: AtlasCoreResearchContextAssemblyInput,
): AtlasCoreResearchContextAssemblyInput {
  assertAtlasCoreResearchContextAssemblyInput(input);
  return input;
}

export function assertAtlasCoreResearchContextAssemblyInput(
  input: AtlasCoreResearchContextAssemblyInput,
): void {
  if (input.kind !== "atlas-core.research-context-assembly-input") {
    throw new Error(
      "Research context assembly input kind must be atlas-core.research-context-assembly-input.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context assembly input version.",
    );
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Research context assemblies are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.assemblyId, "assemblyId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(
    input.causationContextSnapshotId,
    "causationContextSnapshotId",
  );
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertConfiguration(input.configuration);
  assertSubject(input.subject);
  assertContextReferences(
    input.contextReferences,
    input.configuration.maximumContextAgeSeconds,
    input.observedAt,
  );
}

export function createAtlasCoreResearchContextAssembly(
  input: AtlasCoreResearchContextAssembly,
): AtlasCoreResearchContextAssembly {
  assertAtlasCoreResearchContextAssembly(input);
  return input;
}

export function assertAtlasCoreResearchContextAssembly(
  input: AtlasCoreResearchContextAssembly,
): void {
  if (input.kind !== "atlas-core.research-context-assembly") {
    throw new Error(
      "Research context assembly kind must be atlas-core.research-context-assembly.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Atlas Core research context assembly version.",
    );
  }
  if (input.source !== "atlas-core-strategy" || input.mode !== "RESEARCH") {
    throw new Error(
      "Research context assemblies are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.assemblyId, "assemblyId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(
    input.causationContextSnapshotId,
    "causationContextSnapshotId",
  );
  assertUtcTimestamp(input.producedAt, "producedAt");
  assertConfiguration(input.configuration);
  assertSubject(input.subject);
  assertContextReferences(
    input.contextReferences,
    input.configuration.maximumContextAgeSeconds,
    input.producedAt,
  );
  assertCoverage(
    input.coverage,
    input.configuration.requiredContextFamilies,
    input.contextReferences,
  );
  assertEnum(input.disposition, dispositionValues, "disposition");

  const expectedDisposition =
    input.coverage.awaitingRequiredFamilies.length === 0
      ? "COMPLETE_FOR_RESEARCH_REVIEW"
      : "AWAITING_CONTEXT";
  if (input.disposition !== expectedDisposition) {
    throw new Error(
      "Research context assembly disposition must agree with required-context coverage.",
    );
  }

  assertNonEmptyStringArray(input.rationale, "rationale");
  assertOperationalBoundary(input.operationalBoundary);
  assertResearchSafety(input);
}

function assertConfiguration(
  configuration: AtlasCoreResearchContextAssemblyInput["configuration"],
): void {
  if (
    configuration.assemblyVersion !==
      ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_VERSION ||
    configuration.structuralInterval !== "15m" ||
    configuration.maximumContextAgeSeconds !== 900
  ) {
    throw new Error(
      "Atlas Core Research Context Assembly v0.1 supports only 15-minute structure and a 900-second context window.",
    );
  }
  assertUniqueFamilies(
    configuration.requiredContextFamilies,
    "configuration.requiredContextFamilies",
  );
  if (configuration.requiredContextFamilies.length === 0) {
    throw new Error(
      "configuration.requiredContextFamilies must contain at least one context family.",
    );
  }
}

function assertSubject(
  subject: AtlasCoreResearchContextAssemblyInput["subject"],
): void {
  assertIdentifier(subject.researchRecordId, "subject.researchRecordId");
  assertIdentifier(subject.assessmentId, "subject.assessmentId");
  if (
    subject.assessmentKind !== "atlas-core.tattoo-rule-assessment" ||
    subject.structuralInterval !== "15m"
  ) {
    throw new Error(
      "Research Context Assembly v0.1 supports only a 15-minute Atlas Core Tattoo Rule assessment subject.",
    );
  }
}

function assertContextReferences(
  references: readonly AtlasCoreResearchContextReference[],
  maximumContextAgeSeconds: number,
  assemblyTimestamp: string,
): void {
  assertUniqueFamilies(
    references.map((reference) => reference.family),
    "contextReferences",
  );

  for (const reference of references) {
    assertEnum(reference.family, familyValues, "contextReferences.family");
    assertIdentifier(reference.inputId, "contextReferences.inputId");
    assertIdentifier(reference.assessmentId, "contextReferences.assessmentId");
    assertUtcTimestamp(reference.observedAt, "contextReferences.observedAt");
    assertEnum(
      reference.availability,
      availabilityValues,
      "contextReferences.availability",
    );
    assertAllowedInterval(reference.family, reference.interval);

    const ageMilliseconds =
      Date.parse(assemblyTimestamp) - Date.parse(reference.observedAt);
    if (ageMilliseconds < 0) {
      throw new Error(
        "contextReferences.observedAt must not be later than the assembly timestamp.",
      );
    }
    if (ageMilliseconds > maximumContextAgeSeconds * 1_000) {
      throw new Error(
        "contextReferences.observedAt exceeds the fixed assembly context window.",
      );
    }
  }
}

function assertAllowedInterval(
  family: AtlasCoreResearchContextFamily,
  interval: AtlasCoreResearchContextReference["interval"],
): void {
  const allowedIntervals: Readonly<
    Record<AtlasCoreResearchContextFamily, readonly string[]>
  > = {
    DAILY_AVWAP: ["15m"],
    RANGE_REJECTION: ["15m"],
    EMA_CLOUD: ["15m"],
    STOCH_RSI: ["1m", "5m", "15m"],
  };
  if (!allowedIntervals[family].includes(interval)) {
    throw new Error(
      `contextReferences.interval is not permitted for ${family} in Research Context Assembly v0.1.`,
    );
  }
}

function assertCoverage(
  coverage: AtlasCoreResearchContextAssembly["coverage"],
  requiredFamilies: readonly AtlasCoreResearchContextFamily[],
  references: readonly AtlasCoreResearchContextReference[],
): void {
  assertUniqueFamilies(
    coverage.availableRequiredFamilies,
    "coverage.availableRequiredFamilies",
  );
  assertUniqueFamilies(
    coverage.awaitingRequiredFamilies,
    "coverage.awaitingRequiredFamilies",
  );

  const available = new Set(coverage.availableRequiredFamilies);
  const awaiting = new Set(coverage.awaitingRequiredFamilies);
  const required = new Set(requiredFamilies);
  const byFamily = new Map(
    references.map((reference) => [reference.family, reference]),
  );

  if ([...available].some((family) => !required.has(family))) {
    throw new Error(
      "coverage.availableRequiredFamilies may contain only required families.",
    );
  }
  if ([...awaiting].some((family) => !required.has(family))) {
    throw new Error(
      "coverage.awaitingRequiredFamilies may contain only required families.",
    );
  }
  if ([...available].some((family) => awaiting.has(family))) {
    throw new Error(
      "A required context family cannot be both available and awaiting.",
    );
  }

  for (const family of requiredFamilies) {
    const isAvailable = byFamily.get(family)?.availability === "AVAILABLE";
    if (
      isAvailable !== available.has(family) ||
      (!isAvailable && !awaiting.has(family))
    ) {
      throw new Error(
        "Research context assembly coverage must agree with required reference availability.",
      );
    }
  }
}

function assertUniqueFamilies(
  families: readonly AtlasCoreResearchContextFamily[],
  fieldName: string,
): void {
  const observed = new Set<AtlasCoreResearchContextFamily>();
  for (const family of families) {
    assertEnum(family, familyValues, fieldName);
    if (observed.has(family)) {
      throw new Error(
        `${fieldName} must not contain duplicate context families.`,
      );
    }
    observed.add(family);
  }
}

function assertOperationalBoundary(
  boundary: AtlasCoreResearchContextAssembly["operationalBoundary"],
): void {
  if (
    boundary.role !== "CONTEXT_ASSEMBLY_ONLY" ||
    boundary.canCreateDecisionEvidence ||
    boundary.canCreateResearchVerdict ||
    boundary.canApproveRisk ||
    boundary.canCreateExecutionInstruction
  ) {
    throw new Error(
      "Research context assemblies cannot create decision evidence, research verdicts, risk approvals, or execution instructions.",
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
      "Research context assemblies cannot validate research, approve risk, or enable execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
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
