import type { ContractVersion } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_PROTOCOL_CONTRACT_VERSION = "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_PROTOCOL_READINESS_CONTRACT_VERSION =
  "v1" as const;

export interface AtlasStrategyResearchProtocol {
  readonly kind: "atlas.strategy-research-protocol";
  readonly schemaVersion: ContractVersion;
  readonly protocolId: string;
  readonly mode: "RESEARCH";
  readonly createdAt: string;
  readonly strategy: {
    readonly strategyId: string;
    readonly specificationVersion: string;
    readonly ruleVersion: string;
  };
  /**
   * These safeguards keep capture separate from hindsight, performance
   * reporting, and any operational decision.
   */
  readonly evidencePolicy: {
    readonly preserveBeforeOutcomeReview: true;
    readonly requireReviewBeforeHypothesisTesting: true;
    readonly forbidPerformanceFields: true;
    readonly forbidExecutionFields: true;
    readonly forbidTechnicalFixtures: true;
  };
  /**
   * A minimum corpus for protocol review only. These numbers are deliberately
   * not a statistical-validation or performance threshold.
   */
  readonly sampleReadiness: {
    readonly minimumEvidenceRecords: number;
    readonly minimumLongDirections: number;
    readonly minimumShortDirections: number;
    readonly minimumNoTrade: number;
    readonly minimumInvalidated: number;
    readonly minimumTimestampedStructureScreenshots: number;
    readonly minimumTimestampedExecutionScreenshots: number;
  };
}

export interface AtlasStrategyResearchProtocolQuantityGate {
  readonly minimum: number;
  readonly observed: number;
  readonly status: "MET" | "PENDING";
}

/**
 * A coverage-only readiness result. READY_FOR_PROTOCOL_REVIEW is permission
 * to start a governed research review, never a claim that the strategy is
 * validated, safe, or ready for execution.
 */
export interface AtlasStrategyResearchProtocolReadinessReport {
  readonly kind: "atlas.strategy-research-protocol-readiness-report";
  readonly schemaVersion: ContractVersion;
  readonly reportId: string;
  readonly protocolId: string;
  readonly archiveId: string;
  readonly mode: "RESEARCH";
  readonly evaluatedAt: string;
  readonly inputs: {
    readonly auditId: string;
    readonly auditState: "EMPTY" | "VERIFIED";
  };
  readonly state: "CAPTURE_IN_PROGRESS" | "READY_FOR_PROTOCOL_REVIEW";
  readonly gates: {
    readonly archiveIntegrity: {
      readonly status: "MET" | "PENDING";
    };
    readonly evidenceRecords: AtlasStrategyResearchProtocolQuantityGate;
    readonly longDirections: AtlasStrategyResearchProtocolQuantityGate;
    readonly shortDirections: AtlasStrategyResearchProtocolQuantityGate;
    readonly noTrade: AtlasStrategyResearchProtocolQuantityGate;
    readonly invalidated: AtlasStrategyResearchProtocolQuantityGate;
    readonly timestampedStructureScreenshots: AtlasStrategyResearchProtocolQuantityGate;
    readonly timestampedExecutionScreenshots: AtlasStrategyResearchProtocolQuantityGate;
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

export function createAtlasStrategyResearchProtocol(
  input: AtlasStrategyResearchProtocol,
): AtlasStrategyResearchProtocol {
  assertAtlasStrategyResearchProtocol(input);
  return input;
}

export function assertAtlasStrategyResearchProtocol(
  input: AtlasStrategyResearchProtocol,
): void {
  if (input.kind !== "atlas.strategy-research-protocol") {
    throw new Error("Strategy Research protocol kind is invalid.");
  }

  if (
    input.schemaVersion !== ATLAS_STRATEGY_RESEARCH_PROTOCOL_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Strategy Research protocol version.");
  }

  assertIdentifier(input.protocolId, "protocolId");
  assertUtcTimestamp(input.createdAt, "createdAt");
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research protocols are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.strategy.strategyId, "strategy.strategyId");
  assertIdentifier(
    input.strategy.specificationVersion,
    "strategy.specificationVersion",
  );
  assertIdentifier(input.strategy.ruleVersion, "strategy.ruleVersion");

  if (
    !input.evidencePolicy.preserveBeforeOutcomeReview ||
    !input.evidencePolicy.requireReviewBeforeHypothesisTesting ||
    !input.evidencePolicy.forbidPerformanceFields ||
    !input.evidencePolicy.forbidExecutionFields ||
    !input.evidencePolicy.forbidTechnicalFixtures
  ) {
    throw new Error(
      "Strategy Research protocol safeguards cannot be disabled.",
    );
  }

  assertSampleReadiness(input.sampleReadiness);
}

export function createAtlasStrategyResearchProtocolReadinessReport(
  input: AtlasStrategyResearchProtocolReadinessReport,
): AtlasStrategyResearchProtocolReadinessReport {
  assertAtlasStrategyResearchProtocolReadinessReport(input);
  return input;
}

export function assertAtlasStrategyResearchProtocolReadinessReport(
  input: AtlasStrategyResearchProtocolReadinessReport,
): void {
  if (input.kind !== "atlas.strategy-research-protocol-readiness-report") {
    throw new Error(
      "Strategy Research protocol readiness report kind is invalid.",
    );
  }

  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_PROTOCOL_READINESS_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported Strategy Research protocol readiness version.",
    );
  }

  assertIdentifier(input.reportId, "reportId");
  assertIdentifier(input.protocolId, "protocolId");
  assertIdentifier(input.archiveId, "archiveId");
  assertIdentifier(input.inputs.auditId, "inputs.auditId");
  assertUtcTimestamp(input.evaluatedAt, "evaluatedAt");

  if (input.mode !== "RESEARCH") {
    throw new Error(
      "Strategy Research protocol readiness reports are restricted to RESEARCH mode.",
    );
  }

  if (
    input.inputs.auditState !== "EMPTY" &&
    input.inputs.auditState !== "VERIFIED"
  ) {
    throw new Error("Protocol readiness auditState is invalid.");
  }

  if (
    input.gates.archiveIntegrity.status !== "MET" &&
    input.gates.archiveIntegrity.status !== "PENDING"
  ) {
    throw new Error("Protocol readiness archive integrity gate is invalid.");
  }

  const quantityGates = [
    input.gates.evidenceRecords,
    input.gates.longDirections,
    input.gates.shortDirections,
    input.gates.noTrade,
    input.gates.invalidated,
    input.gates.timestampedStructureScreenshots,
    input.gates.timestampedExecutionScreenshots,
  ];
  for (const gate of quantityGates) {
    assertQuantityGate(gate);
  }

  const allGatesMet =
    input.gates.archiveIntegrity.status === "MET" &&
    quantityGates.every((gate) => gate.status === "MET");
  if (
    (input.state === "READY_FOR_PROTOCOL_REVIEW" && !allGatesMet) ||
    (input.state === "CAPTURE_IN_PROGRESS" && allGatesMet)
  ) {
    throw new Error("Protocol readiness state must match its gate statuses.");
  }

  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Protocol readiness cannot validate research, approve risk, or enable execution.",
    );
  }

  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertSampleReadiness(
  input: AtlasStrategyResearchProtocol["sampleReadiness"],
): void {
  for (const [fieldName, value] of Object.entries(input)) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(
        `sampleReadiness.${fieldName} must be a non-negative integer.`,
      );
    }
  }

  if (
    input.minimumEvidenceRecords === 0 ||
    (input.minimumLongDirections === 0 && input.minimumShortDirections === 0) ||
    input.minimumTimestampedStructureScreenshots === 0
  ) {
    throw new Error(
      "A protocol must require evidence, at least one direction, and timestamped structure evidence.",
    );
  }

  if (
    input.minimumEvidenceRecords <
      input.minimumLongDirections + input.minimumShortDirections ||
    input.minimumEvidenceRecords <
      input.minimumNoTrade + input.minimumInvalidated ||
    input.minimumTimestampedStructureScreenshots < input.minimumEvidenceRecords
  ) {
    throw new Error(
      "Sample-readiness requirements are internally inconsistent.",
    );
  }
}

function assertQuantityGate(
  gate: AtlasStrategyResearchProtocolQuantityGate,
): void {
  if (
    !Number.isInteger(gate.minimum) ||
    gate.minimum < 0 ||
    !Number.isInteger(gate.observed) ||
    gate.observed < 0
  ) {
    throw new Error(
      "Protocol readiness quantity gates must use non-negative integers.",
    );
  }

  const expectedStatus = gate.observed >= gate.minimum ? "MET" : "PENDING";
  if (gate.status !== expectedStatus) {
    throw new Error("Protocol readiness quantity gate status is inconsistent.");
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
