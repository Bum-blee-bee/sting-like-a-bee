import {
  type CandleInterval,
  type CanonicalInstrument,
  type ContractVersion,
} from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION = "v1" as const;
export const ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION = "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION =
  "v1" as const;

export type AtlasCoreResearchSetup =
  "TATTOO_LONG" | "TATTOO_SHORT" | "NO_TRADE";

export type AtlasCoreResearchStage =
  | "STRUCTURE_OBSERVED"
  | "FIRST_ENTRY_CANDIDATE"
  | "NECKLINE_CONFIRMED"
  | "RETEST_HELD"
  | "CONFIRMED_ADD_CANDIDATE";

export type ResearchArtifactKind =
  | "CHART_SCREENSHOT"
  | "PUBLIC_MARKET_SNAPSHOT"
  | "TRADE_REPLAY"
  | "VENUE_POSITION"
  | "REPLAY_FIXTURE";

export type ResearchReviewStatus =
  "PENDING" | "SUPPORTED" | "INVALIDATED" | "NO_TRADE";

/**
 * Content identity for a preserved research artifact. It binds a reference to
 * the exact captured bytes, never to a market interpretation or trade result.
 */
export interface ResearchArtifactIntegrity {
  readonly algorithm: "SHA-256";
  readonly contentDigest: string;
}

/**
 * A research classification, deliberately distinct from a proposed order.
 *
 * It records what the available evidence permits Atlas to say today. It does
 * not express expected return, probability, position sizing, leverage, risk
 * approval, or execution authority.
 */
export type AtlasCoreResearchDisposition =
  | "AWAITING_REVIEW"
  | "RESEARCH_LONG_CANDIDATE"
  | "RESEARCH_SHORT_CANDIDATE"
  | "NO_TRADE"
  | "SETUP_INVALIDATED"
  | "INSUFFICIENT_EVIDENCE";

export interface ResearchArtifact {
  readonly kind: ResearchArtifactKind;
  readonly reference: string;
  readonly capturedAt?: string;
  readonly timeframe?: CandleInterval;
  readonly integrity?: ResearchArtifactIntegrity;
}

/**
 * A manual or replay-based observation of an Atlas Core candidate.
 *
 * This preserves research evidence only. It cannot represent a signal, order,
 * position size, leverage setting, price target, or realised performance.
 */
export interface AtlasStrategyResearchRecord {
  readonly kind: "atlas.strategy-research-record";
  readonly schemaVersion: ContractVersion;
  readonly recordId: string;
  readonly correlationId: string;
  readonly causationEventId: string;
  readonly source: "atlas-research";
  readonly mode: "RESEARCH";
  readonly recordedAt: string;
  readonly instrument: CanonicalInstrument;
  readonly strategy: {
    readonly strategyId: "atlas-core";
    readonly setup: AtlasCoreResearchSetup;
    readonly specificationVersion: "0.1";
  };
  readonly timeframes: {
    readonly structure: "15m";
    readonly execution: "1m" | "5m";
  };
  readonly observations: {
    readonly stages: readonly AtlasCoreResearchStage[];
    readonly stochRsiTiming: "NOT_EVALUATED" | "SUPPORTING" | "CONTRADICTING";
  };
  readonly evidence: {
    readonly contextSnapshotIds: readonly string[];
    readonly artifacts: readonly ResearchArtifact[];
  };
  readonly review: {
    readonly status: ResearchReviewStatus;
    readonly reviewedAt?: string;
    readonly notes?: string;
  };
}

/**
 * Explainable result of evaluating one versioned research record.
 *
 * This is the first Atlas Core output consumed by the Decision Engine. The
 * output stays in RESEARCH mode and has no path to an order.
 */
export interface AtlasCoreResearchAssessment {
  readonly kind: "atlas-core.research-assessment";
  readonly schemaVersion: ContractVersion;
  readonly assessmentId: string;
  readonly correlationId: string;
  readonly causationRecordId: string;
  readonly source: "decision-engine";
  readonly mode: "RESEARCH";
  readonly producedAt: string;
  readonly strategy: AtlasStrategyResearchRecord["strategy"];
  readonly disposition: AtlasCoreResearchDisposition;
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

/**
 * Deterministic, research-only replay of preserved strategy records.
 *
 * This aggregates classifications, never market outcomes. P&L, expectancy,
 * position sizing, risk approval, and execution remain intentionally absent.
 */
export interface AtlasStrategyResearchReplayReport {
  readonly kind: "atlas.strategy-research-replay-report";
  readonly schemaVersion: ContractVersion;
  readonly replayId: string;
  readonly correlationId: string;
  readonly source: "strategy-research-replay";
  readonly mode: "RESEARCH";
  readonly replayedAt: string;
  readonly inputs: {
    readonly recordIds: readonly string[];
  };
  readonly assessments: readonly AtlasCoreResearchAssessment[];
  readonly summary: {
    readonly totalRecords: number;
    readonly awaitingReview: number;
    readonly researchLongCandidates: number;
    readonly researchShortCandidates: number;
    readonly noTrade: number;
    readonly invalidated: number;
    readonly insufficientEvidence: number;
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
const setupValues: readonly AtlasCoreResearchSetup[] = [
  "TATTOO_LONG",
  "TATTOO_SHORT",
  "NO_TRADE",
];
const stageValues: readonly AtlasCoreResearchStage[] = [
  "STRUCTURE_OBSERVED",
  "FIRST_ENTRY_CANDIDATE",
  "NECKLINE_CONFIRMED",
  "RETEST_HELD",
  "CONFIRMED_ADD_CANDIDATE",
];
const artifactKindValues: readonly ResearchArtifactKind[] = [
  "CHART_SCREENSHOT",
  "PUBLIC_MARKET_SNAPSHOT",
  "TRADE_REPLAY",
  "VENUE_POSITION",
  "REPLAY_FIXTURE",
];
const sha256Pattern = /^[a-f0-9]{64}$/;
const reviewStatusValues: readonly ResearchReviewStatus[] = [
  "PENDING",
  "SUPPORTED",
  "INVALIDATED",
  "NO_TRADE",
];
const researchDispositionValues: readonly AtlasCoreResearchDisposition[] = [
  "AWAITING_REVIEW",
  "RESEARCH_LONG_CANDIDATE",
  "RESEARCH_SHORT_CANDIDATE",
  "NO_TRADE",
  "SETUP_INVALIDATED",
  "INSUFFICIENT_EVIDENCE",
];

export function createAtlasStrategyResearchRecord(
  input: AtlasStrategyResearchRecord,
): AtlasStrategyResearchRecord {
  assertAtlasStrategyResearchRecord(input);
  return input;
}

export function assertAtlasStrategyResearchRecord(
  input: AtlasStrategyResearchRecord,
): void {
  if (input.kind !== "atlas.strategy-research-record") {
    throw new Error(
      "Strategy research record kind must be atlas.strategy-research-record.",
    );
  }

  if (input.schemaVersion !== ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION) {
    throw new Error("Unsupported strategy research record schema version.");
  }

  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy research records are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.recordId, "recordId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationEventId, "causationEventId");
  assertUtcTimestamp(input.recordedAt, "recordedAt");
  assertIdentifier(
    input.instrument.canonicalSymbol,
    "instrument.canonicalSymbol",
  );
  assertIdentifier(input.instrument.venueSymbol, "instrument.venueSymbol");

  if (input.strategy.strategyId !== "atlas-core") {
    throw new Error(
      "Strategy research records currently support atlas-core only.",
    );
  }

  assertEnumValue(input.strategy.setup, setupValues, "strategy.setup");

  if (input.timeframes.structure !== "15m") {
    throw new Error("Tattoo research structure must use the 15m timeframe.");
  }

  if (
    input.timeframes.execution !== "1m" &&
    input.timeframes.execution !== "5m"
  ) {
    throw new Error(
      "Tattoo research execution must use the 1m or 5m timeframe.",
    );
  }

  assertNonEmptyArray(input.observations.stages, "observations.stages");

  const observedStages = new Set<AtlasCoreResearchStage>();
  for (const stage of input.observations.stages) {
    assertEnumValue(stage, stageValues, "observations.stages");
    if (observedStages.has(stage)) {
      throw new Error("observations.stages must not contain duplicate stages.");
    }
    observedStages.add(stage);
  }

  if (!observedStages.has("STRUCTURE_OBSERVED")) {
    throw new Error("Strategy research must include STRUCTURE_OBSERVED.");
  }

  if (input.strategy.setup === "NO_TRADE") {
    assertNoTradeRecord(input, observedStages);
  } else if (input.review.status === "NO_TRADE") {
    throw new Error("Only a NO_TRADE setup may have a NO_TRADE review status.");
  }

  if (
    input.observations.stochRsiTiming !== "NOT_EVALUATED" &&
    input.observations.stochRsiTiming !== "SUPPORTING" &&
    input.observations.stochRsiTiming !== "CONTRADICTING"
  ) {
    throw new Error("Unsupported Stoch RSI timing observation.");
  }

  for (const contextSnapshotId of input.evidence.contextSnapshotIds) {
    assertIdentifier(contextSnapshotId, "evidence.contextSnapshotIds");
  }

  assertNonEmptyArray(input.evidence.artifacts, "evidence.artifacts");
  for (const artifact of input.evidence.artifacts) {
    assertEnumValue(
      artifact.kind,
      artifactKindValues,
      "evidence.artifacts.kind",
    );
    assertIdentifier(artifact.reference, "evidence.artifacts.reference");
    if (artifact.capturedAt !== undefined) {
      assertUtcTimestamp(artifact.capturedAt, "evidence.artifacts.capturedAt");
    }
    if (artifact.integrity !== undefined) {
      if (
        artifact.integrity.algorithm !== "SHA-256" ||
        !sha256Pattern.test(artifact.integrity.contentDigest)
      ) {
        throw new Error(
          "Research artifact integrity requires a lowercase SHA-256 content digest.",
        );
      }
    }
  }

  assertEnumValue(input.review.status, reviewStatusValues, "review.status");
  if (
    input.review.status === "PENDING" &&
    input.review.reviewedAt !== undefined
  ) {
    throw new Error(
      "Pending research records must not have a review timestamp.",
    );
  }

  if (
    input.review.status !== "PENDING" &&
    input.review.reviewedAt === undefined
  ) {
    throw new Error("Completed research reviews require a review timestamp.");
  }

  if (input.review.reviewedAt !== undefined) {
    assertUtcTimestamp(input.review.reviewedAt, "review.reviewedAt");
  }

  if (input.review.notes !== undefined) {
    assertIdentifier(input.review.notes, "review.notes");
  }
}

export function createAtlasCoreResearchAssessment(
  input: AtlasCoreResearchAssessment,
): AtlasCoreResearchAssessment {
  assertAtlasCoreResearchAssessment(input);
  return input;
}

export function assertAtlasCoreResearchAssessment(
  input: AtlasCoreResearchAssessment,
): void {
  if (input.kind !== "atlas-core.research-assessment") {
    throw new Error(
      "Research assessment kind must be atlas-core.research-assessment.",
    );
  }

  if (input.schemaVersion !== ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION) {
    throw new Error(
      "Unsupported Atlas Core research assessment schema version.",
    );
  }

  if (input.source !== "decision-engine" || input.mode !== "RESEARCH") {
    throw new Error(
      "Research assessments are restricted to the Decision Engine in RESEARCH mode.",
    );
  }

  assertIdentifier(input.assessmentId, "assessmentId");
  assertIdentifier(input.correlationId, "correlationId");
  assertIdentifier(input.causationRecordId, "causationRecordId");
  assertUtcTimestamp(input.producedAt, "producedAt");
  assertEnumValue(input.strategy.setup, setupValues, "strategy.setup");
  assertNonEmptyArray(input.rationale, "rationale");
  assertEnumValue(input.disposition, researchDispositionValues, "disposition");

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Research assessments cannot approve risk or execution.");
  }

  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

export function createAtlasStrategyResearchReplayReport(
  input: AtlasStrategyResearchReplayReport,
): AtlasStrategyResearchReplayReport {
  assertAtlasStrategyResearchReplayReport(input);
  return input;
}

export function assertAtlasStrategyResearchReplayReport(
  input: AtlasStrategyResearchReplayReport,
): void {
  if (input.kind !== "atlas.strategy-research-replay-report") {
    throw new Error(
      "Strategy research replay report kind must be atlas.strategy-research-replay-report.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_REPLAY_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported strategy research replay report schema version.",
    );
  }

  if (
    input.source !== "strategy-research-replay" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Strategy research replay reports are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.replayId, "replayId");
  assertIdentifier(input.correlationId, "correlationId");
  assertUtcTimestamp(input.replayedAt, "replayedAt");
  assertNonEmptyArray(input.inputs.recordIds, "inputs.recordIds");

  const recordIds = new Set<string>();
  for (const recordId of input.inputs.recordIds) {
    assertIdentifier(recordId, "inputs.recordIds");
    if (recordIds.has(recordId)) {
      throw new Error("inputs.recordIds must not contain duplicates.");
    }
    recordIds.add(recordId);
  }

  if (input.assessments.length !== input.inputs.recordIds.length) {
    throw new Error(
      "Strategy research replay reports must contain one assessment per input record.",
    );
  }

  for (const assessment of input.assessments) {
    assertAtlasCoreResearchAssessment(assessment);
    if (!recordIds.has(assessment.causationRecordId)) {
      throw new Error(
        "Every research assessment must be caused by a replay input record.",
      );
    }
  }

  assertReplaySummary(input);

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Strategy research replay reports cannot approve risk or execution.",
    );
  }

  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertNoTradeRecord(
  input: AtlasStrategyResearchRecord,
  observedStages: ReadonlySet<AtlasCoreResearchStage>,
): void {
  if (input.review.status !== "PENDING" && input.review.status !== "NO_TRADE") {
    throw new Error(
      "NO_TRADE research records must be pending or have a NO_TRADE review status.",
    );
  }

  for (const stage of observedStages) {
    if (stage !== "STRUCTURE_OBSERVED") {
      throw new Error(
        "NO_TRADE research records may not contain entry candidate stages.",
      );
    }
  }
}

function assertReplaySummary(input: AtlasStrategyResearchReplayReport): void {
  const expectedSummary = summarizeResearchAssessments(input.assessments);

  for (const [fieldName, expectedValue] of Object.entries(expectedSummary)) {
    if (
      input.summary[fieldName as keyof typeof input.summary] !== expectedValue
    ) {
      throw new Error(`summary.${fieldName} does not match the assessments.`);
    }
  }
}

export function summarizeResearchAssessments(
  assessments: readonly AtlasCoreResearchAssessment[],
): AtlasStrategyResearchReplayReport["summary"] {
  const summary = {
    totalRecords: assessments.length,
    awaitingReview: 0,
    researchLongCandidates: 0,
    researchShortCandidates: 0,
    noTrade: 0,
    invalidated: 0,
    insufficientEvidence: 0,
  };

  for (const assessment of assessments) {
    switch (assessment.disposition) {
      case "AWAITING_REVIEW":
        summary.awaitingReview += 1;
        break;
      case "RESEARCH_LONG_CANDIDATE":
        summary.researchLongCandidates += 1;
        break;
      case "RESEARCH_SHORT_CANDIDATE":
        summary.researchShortCandidates += 1;
        break;
      case "NO_TRADE":
        summary.noTrade += 1;
        break;
      case "SETUP_INVALIDATED":
        summary.invalidated += 1;
        break;
      case "INSUFFICIENT_EVIDENCE":
        summary.insufficientEvidence += 1;
        break;
    }
  }

  return summary;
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
