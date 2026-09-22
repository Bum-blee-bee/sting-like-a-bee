import type { ContractVersion } from "./market-data.js";
import {
  assertAtlasStrategyResearchDataset,
  type AtlasStrategyResearchDataset,
} from "./strategy-research-dataset.js";

export const ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION =
  "v1" as const;

export type FounderEvidenceIntakeState = "OPEN_FOR_CAPTURE" | "CLOSED";

/**
 * Empty or in-progress founder evidence collection. This is intentionally not
 * a dataset: an actual dataset is created only once a complete, validated
 * entry is admitted. The manifest enables versioned collection without
 * contaminating the technical fixture dataset.
 */
export interface AtlasStrategyResearchIntakeManifest {
  readonly kind: "atlas.strategy-research-intake-manifest";
  readonly schemaVersion: ContractVersion;
  readonly manifestId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly strategy: {
    readonly strategyId: "atlas-core";
    readonly specificationVersion: "0.1";
  };
  readonly createdAt: string;
  readonly state: FounderEvidenceIntakeState;
  readonly admissionRequirements: {
    readonly structureTimeframe: "15m";
    readonly allowedExecutionTimeframes: readonly ("1m" | "5m")[];
    readonly requireChartArtifactForStructure: true;
    readonly requireExecutionArtifactWhenExecutionResponseExists: true;
    readonly requireObservedTimestamp: true;
    readonly forbidTechnicalFixtures: true;
  };
}

/**
 * The result of admitting fully captured founder evidence into a dataset.
 * It reports only completeness and integrity, never market performance.
 */
export interface AtlasStrategyResearchIntakeAdmission {
  readonly kind: "atlas.strategy-research-intake-admission";
  readonly schemaVersion: ContractVersion;
  readonly admissionId: string;
  readonly manifestId: string;
  readonly dataset: AtlasStrategyResearchDataset;
  readonly admittedAt: string;
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly admittedEntries: number;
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

export function createAtlasStrategyResearchIntakeManifest(
  input: AtlasStrategyResearchIntakeManifest,
): AtlasStrategyResearchIntakeManifest {
  assertAtlasStrategyResearchIntakeManifest(input);
  return input;
}

export function assertAtlasStrategyResearchIntakeManifest(
  input: AtlasStrategyResearchIntakeManifest,
): void {
  if (input.kind !== "atlas.strategy-research-intake-manifest") {
    throw new Error(
      "Intake manifest kind must be atlas.strategy-research-intake-manifest.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research intake manifest version.");
  }

  assertIdentifier(input.manifestId, "manifestId");
  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertUtcTimestamp(input.createdAt, "createdAt");

  if (
    input.source !== "FOUNDER_EVIDENCE" ||
    input.mode !== "RESEARCH" ||
    input.strategy.strategyId !== "atlas-core" ||
    input.strategy.specificationVersion !== "0.1"
  ) {
    throw new Error(
      "The intake manifest is restricted to Atlas Core founder evidence in RESEARCH mode.",
    );
  }

  if (input.state !== "OPEN_FOR_CAPTURE" && input.state !== "CLOSED") {
    throw new Error("Unsupported founder evidence intake state.");
  }

  const requirements = input.admissionRequirements;
  if (
    requirements.structureTimeframe !== "15m" ||
    requirements.allowedExecutionTimeframes.length === 0 ||
    requirements.allowedExecutionTimeframes.some(
      (timeframe) => timeframe !== "1m" && timeframe !== "5m",
    ) ||
    !requirements.requireChartArtifactForStructure ||
    !requirements.requireExecutionArtifactWhenExecutionResponseExists ||
    !requirements.requireObservedTimestamp ||
    !requirements.forbidTechnicalFixtures
  ) {
    throw new Error("Founder evidence intake requirements are unsupported.");
  }
}

export function createAtlasStrategyResearchIntakeAdmission(
  input: AtlasStrategyResearchIntakeAdmission,
): AtlasStrategyResearchIntakeAdmission {
  assertAtlasStrategyResearchIntakeAdmission(input);
  return input;
}

export function assertAtlasStrategyResearchIntakeAdmission(
  input: AtlasStrategyResearchIntakeAdmission,
): void {
  if (input.kind !== "atlas.strategy-research-intake-admission") {
    throw new Error(
      "Intake admission kind must be atlas.strategy-research-intake-admission.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_INTAKE_MANIFEST_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research intake admission version.");
  }

  assertIdentifier(input.admissionId, "admissionId");
  assertIdentifier(input.manifestId, "manifestId");
  assertUtcTimestamp(input.admittedAt, "admittedAt");
  assertAtlasStrategyResearchDataset(input.dataset);

  if (
    input.dataset.source !== "FOUNDER_EVIDENCE" ||
    input.dataset.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Intake admissions may contain founder evidence in RESEARCH mode only.",
    );
  }

  if (
    input.integrity.status !== "VERIFIED" ||
    !Number.isInteger(input.integrity.admittedEntries) ||
    input.integrity.admittedEntries <= 0 ||
    input.integrity.admittedEntries !== input.dataset.entries.length
  ) {
    throw new Error("Intake admission integrity fields are inconsistent.");
  }

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Intake admissions cannot approve risk or execution.");
  }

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
