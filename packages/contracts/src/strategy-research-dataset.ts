import {
  assertAtlasCoreTattooRuleInput,
  type AtlasCoreTattooDirection,
  type AtlasCoreTattooDisposition,
  type AtlasCoreTattooRuleInput,
} from "./atlas-core-tattoo-rule.js";
import {
  assertAtlasStrategyResearchRecord,
  type AtlasStrategyResearchRecord,
} from "./strategy-research.js";
import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION = "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_DATASET_REPORT_CONTRACT_VERSION =
  "v1" as const;

export type StrategyResearchDatasetSource =
  "TECHNICAL_FIXTURE" | "FOUNDER_EVIDENCE";

export type StrategyResearchDatasetCase =
  | "FIRST_ENTRY_CANDIDATE"
  | "CONFIRMED_CANDIDATE"
  | "NO_TRADE"
  | "SETUP_INVALIDATED"
  | "AWAITING_CONFIRMATION"
  | "AWAITING_DATA";

/**
 * An immutable unit of a versioned Strategy Research dataset.
 *
 * It combines a preserved research record with the normalized facts used by a
 * deterministic Tattoo evaluation. It excludes any realised outcome, P&L,
 * position, leverage, price, risk approval, or executable instruction.
 */
export interface AtlasStrategyResearchDatasetEntry {
  readonly kind: "atlas.strategy-research-dataset-entry";
  readonly schemaVersion: ContractVersion;
  readonly entryId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: StrategyResearchDatasetSource;
  readonly case: StrategyResearchDatasetCase;
  readonly recordedAt: string;
  readonly researchRecord: AtlasStrategyResearchRecord;
  readonly tattooRuleInput: AtlasCoreTattooRuleInput;
  /**
   * Test expectation reserved for artificial technical fixtures. Founder
   * evidence must remain unlabelled until its independent review is complete.
   */
  readonly expectedDisposition?: AtlasCoreTattooDisposition;
}

/**
 * A versioned, source-homogeneous collection of immutable research entries.
 * Technical fixtures and founder evidence are intentionally never mixed.
 */
export interface AtlasStrategyResearchDataset {
  readonly kind: "atlas.strategy-research-dataset";
  readonly schemaVersion: ContractVersion;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: StrategyResearchDatasetSource;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly entries: readonly AtlasStrategyResearchDatasetEntry[];
}

/**
 * A quality and integrity result for a deterministic research dataset. It
 * communicates coverage only, never market performance or trade outcomes.
 */
export interface AtlasStrategyResearchDatasetQualityReport {
  readonly kind: "atlas.strategy-research-dataset-quality-report";
  readonly schemaVersion: ContractVersion;
  readonly reportId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: StrategyResearchDatasetSource;
  readonly mode: "RESEARCH";
  readonly generatedAt: string;
  readonly inputs: {
    readonly entryIds: readonly string[];
  };
  readonly coverage: {
    readonly totalEntries: number;
    readonly longDirections: number;
    readonly shortDirections: number;
    readonly firstEntryCandidates: number;
    readonly confirmedCandidates: number;
    readonly noTrade: number;
    readonly invalidated: number;
    readonly awaitingConfirmation: number;
    readonly awaitingData: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly validatedEntries: number;
    readonly verifiedTechnicalExpectations: number;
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
const sourceValues: readonly StrategyResearchDatasetSource[] = [
  "TECHNICAL_FIXTURE",
  "FOUNDER_EVIDENCE",
];
const caseValues: readonly StrategyResearchDatasetCase[] = [
  "FIRST_ENTRY_CANDIDATE",
  "CONFIRMED_CANDIDATE",
  "NO_TRADE",
  "SETUP_INVALIDATED",
  "AWAITING_CONFIRMATION",
  "AWAITING_DATA",
];
const dispositionValues: readonly AtlasCoreTattooDisposition[] = [
  "AWAITING_DATA",
  "AWAITING_CONFIRMATION",
  "NO_TRADE",
  "SETUP_INVALIDATED",
  "FIRST_ENTRY_CANDIDATE",
  "CONFIRMED_ADD_CANDIDATE",
];

export function createAtlasStrategyResearchDatasetEntry(
  input: AtlasStrategyResearchDatasetEntry,
): AtlasStrategyResearchDatasetEntry {
  assertAtlasStrategyResearchDatasetEntry(input);
  return input;
}

export function assertAtlasStrategyResearchDatasetEntry(
  input: AtlasStrategyResearchDatasetEntry,
): void {
  if (input.kind !== "atlas.strategy-research-dataset-entry") {
    throw new Error(
      "Dataset entry kind must be atlas.strategy-research-dataset-entry.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_DATASET_ENTRY_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research dataset entry version.");
  }

  assertIdentifier(input.entryId, "entryId");
  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertEnumValue(input.source, sourceValues, "source");
  assertEnumValue(input.case, caseValues, "case");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertAtlasStrategyResearchRecord(input.researchRecord);
  assertAtlasCoreTattooRuleInput(input.tattooRuleInput);

  if (
    input.researchRecord.correlationId !== input.tattooRuleInput.correlationId
  ) {
    throw new Error(
      "Dataset record and Tattoo rule input must share a correlationId.",
    );
  }

  if (
    input.researchRecord.causationEventId !==
    input.tattooRuleInput.causationContextSnapshotId
  ) {
    throw new Error(
      "Dataset record and Tattoo rule input must share a context snapshot cause.",
    );
  }

  assertCaseMatchesResearchFacts(input);

  if (input.source === "TECHNICAL_FIXTURE") {
    if (input.expectedDisposition === undefined) {
      throw new Error(
        "Technical dataset fixtures require an expected deterministic disposition.",
      );
    }
    assertEnumValue(
      input.expectedDisposition,
      dispositionValues,
      "expectedDisposition",
    );
  } else if (input.expectedDisposition !== undefined) {
    throw new Error(
      "Founder evidence must not declare a deterministic expected disposition.",
    );
  }
}

export function createAtlasStrategyResearchDataset(
  input: AtlasStrategyResearchDataset,
): AtlasStrategyResearchDataset {
  assertAtlasStrategyResearchDataset(input);
  return input;
}

export function assertAtlasStrategyResearchDataset(
  input: AtlasStrategyResearchDataset,
): void {
  if (input.kind !== "atlas.strategy-research-dataset") {
    throw new Error("Dataset kind must be atlas.strategy-research-dataset.");
  }

  if (
    input.schemaVersion !== ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research dataset version.");
  }

  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertEnumValue(input.source, sourceValues, "source");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research datasets are restricted to RESEARCH mode.",
    );
  }
  assertUtcTimestamp(input.createdAt, "createdAt");

  if (input.entries.length === 0) {
    throw new Error("A Strategy Research dataset requires at least one entry.");
  }

  const entryIds = new Set<string>();
  const recordIds = new Set<string>();
  const evaluationIds = new Set<string>();
  for (const entry of input.entries) {
    assertAtlasStrategyResearchDatasetEntry(entry);
    if (
      entry.datasetId !== input.datasetId ||
      entry.datasetVersion !== input.datasetVersion ||
      entry.source !== input.source
    ) {
      throw new Error(
        "Every dataset entry must match its dataset identity, version, and source.",
      );
    }
    assertUnique(entry.entryId, entryIds, "dataset entries");
    assertUnique(
      entry.researchRecord.recordId,
      recordIds,
      "research record IDs",
    );
    assertUnique(
      entry.tattooRuleInput.evaluationId,
      evaluationIds,
      "Tattoo evaluation IDs",
    );
  }
}

export function createAtlasStrategyResearchDatasetQualityReport(
  input: AtlasStrategyResearchDatasetQualityReport,
): AtlasStrategyResearchDatasetQualityReport {
  assertAtlasStrategyResearchDatasetQualityReport(input);
  return input;
}

export function assertAtlasStrategyResearchDatasetQualityReport(
  input: AtlasStrategyResearchDatasetQualityReport,
): void {
  if (input.kind !== "atlas.strategy-research-dataset-quality-report") {
    throw new Error(
      "Dataset report kind must be atlas.strategy-research-dataset-quality-report.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_DATASET_REPORT_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research dataset report version.");
  }

  assertIdentifier(input.reportId, "reportId");
  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertEnumValue(input.source, sourceValues, "source");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research dataset reports are restricted to RESEARCH mode.",
    );
  }
  assertUtcTimestamp(input.generatedAt, "generatedAt");

  if (input.inputs.entryIds.length === 0) {
    throw new Error("Dataset report requires at least one input entry.");
  }

  const reportEntryIds = new Set<string>();
  for (const entryId of input.inputs.entryIds) {
    assertIdentifier(entryId, "inputs.entryIds");
    assertUnique(entryId, reportEntryIds, "dataset report entry IDs");
  }

  for (const [fieldName, value] of Object.entries(input.coverage)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`coverage.${fieldName} must be a non-negative integer.`);
    }
  }

  if (input.coverage.totalEntries !== input.inputs.entryIds.length) {
    throw new Error(
      "Dataset report totalEntries must match the input entry IDs.",
    );
  }

  if (
    input.coverage.longDirections + input.coverage.shortDirections !==
      input.coverage.totalEntries ||
    input.coverage.firstEntryCandidates +
      input.coverage.confirmedCandidates +
      input.coverage.noTrade +
      input.coverage.invalidated +
      input.coverage.awaitingConfirmation +
      input.coverage.awaitingData !==
      input.coverage.totalEntries
  ) {
    throw new Error("Dataset report coverage partitions are inconsistent.");
  }

  if (
    input.integrity.status !== "VERIFIED" ||
    !Number.isInteger(input.integrity.validatedEntries) ||
    input.integrity.validatedEntries !== input.coverage.totalEntries ||
    !Number.isInteger(input.integrity.verifiedTechnicalExpectations) ||
    input.integrity.verifiedTechnicalExpectations < 0 ||
    input.integrity.verifiedTechnicalExpectations > input.coverage.totalEntries
  ) {
    throw new Error("Dataset report integrity fields are inconsistent.");
  }

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Dataset reports cannot approve risk or execution.");
  }

  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertCaseMatchesResearchFacts(
  input: AtlasStrategyResearchDatasetEntry,
): void {
  const { researchRecord, tattooRuleInput } = input;

  if (
    researchRecord.timeframes.structure !==
      tattooRuleInput.configuration.structureInterval ||
    researchRecord.timeframes.execution !==
      tattooRuleInput.configuration.executionInterval
  ) {
    throw new Error(
      "Dataset research timeframes must match the Tattoo rule configuration.",
    );
  }

  /**
   * Founder evidence is immutable at capture time but deliberately
   * unreviewed. A later, separately auditable Evidence Review is the only
   * place that can record a final no-trade or invalidation disposition. This
   * prevents a contributor from labelling a chart retrospectively before it
   * enters the archive.
   */
  if (input.source === "FOUNDER_EVIDENCE") {
    const expectedSetup =
      input.case === "NO_TRADE"
        ? "NO_TRADE"
        : setupForDirection(tattooRuleInput.direction);
    if (researchRecord.strategy.setup !== expectedSetup) {
      throw new Error(
        "Founder evidence must preserve the directional Tattoo hypothesis under review.",
      );
    }
    if (researchRecord.review.status !== "PENDING") {
      throw new Error(
        "Founder evidence must remain PENDING until a separate evidence review is recorded.",
      );
    }
    return;
  }

  if (input.case === "NO_TRADE") {
    if (
      researchRecord.strategy.setup !== "NO_TRADE" ||
      researchRecord.review.status !== "NO_TRADE"
    ) {
      throw new Error(
        "A NO_TRADE dataset case requires a reviewed NO_TRADE record.",
      );
    }
    return;
  }

  const expectedSetup = setupForDirection(tattooRuleInput.direction);
  if (researchRecord.strategy.setup !== expectedSetup) {
    throw new Error(
      "Directional dataset cases must use the matching Tattoo Long or Tattoo Short setup.",
    );
  }

  if (
    input.case === "SETUP_INVALIDATED" &&
    researchRecord.review.status !== "INVALIDATED"
  ) {
    throw new Error(
      "An invalidated dataset case requires an INVALIDATED research review.",
    );
  }

  if (
    (input.case === "FIRST_ENTRY_CANDIDATE" ||
      input.case === "CONFIRMED_CANDIDATE" ||
      input.case === "AWAITING_CONFIRMATION" ||
      input.case === "AWAITING_DATA") &&
    researchRecord.review.status !== "PENDING"
  ) {
    throw new Error(
      "Unreviewed dataset cases must retain a PENDING research review.",
    );
  }
}

function setupForDirection(
  direction: AtlasCoreTattooDirection,
): AtlasStrategyResearchRecord["strategy"]["setup"] {
  return direction === "LONG" ? "TATTOO_LONG" : "TATTOO_SHORT";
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

function assertEnumValue<T extends string>(
  value: string,
  validValues: readonly T[],
  fieldName: string,
): asserts value is T {
  if (!validValues.includes(value as T)) {
    throw new Error(`${fieldName} has an unsupported value.`);
  }
}
