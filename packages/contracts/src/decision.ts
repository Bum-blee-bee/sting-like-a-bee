import type { ContractVersion, OperatingMode } from "./market-data.js";

export const DECISION_CONTRACT_VERSION = "v1" as const;

export type StrategySignal = "BULLISH" | "BEARISH" | "NEUTRAL";
export type ProposedAction = "CONSIDER_LONG" | "CONSIDER_SHORT" | "HOLD";

export interface StrategyEvidence {
  readonly kind: "strategy.evidence";
  readonly schemaVersion: ContractVersion;
  readonly evidenceId: string;
  readonly correlationId: string;
  readonly causationEventId: string;
  readonly strategyId: string;
  readonly strategyVersion: string;
  readonly signal: StrategySignal;
  readonly confidence: number;
  readonly rationale: readonly string[];
  readonly producedAt: string;
}

export interface DecisionTrace {
  readonly kind: "decision.trace";
  readonly schemaVersion: ContractVersion;
  readonly decisionId: string;
  readonly correlationId: string;
  readonly causationEventId: string;
  readonly source: "decision-engine";
  readonly mode: OperatingMode;
  readonly producedAt: string;
  readonly evidence: readonly StrategyEvidence[];
  readonly proposedAction: ProposedAction;
  readonly confidence: number;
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

export function assertStrategyEvidence(input: StrategyEvidence): void {
  if (input.kind !== "strategy.evidence") {
    throw new Error("Strategy evidence kind must be strategy.evidence.");
  }

  if (input.schemaVersion !== DECISION_CONTRACT_VERSION) {
    throw new Error("Unsupported strategy evidence schema version.");
  }

  if (
    !Number.isInteger(input.confidence) ||
    input.confidence < 0 ||
    input.confidence > 100
  ) {
    throw new Error(
      "Strategy evidence confidence must be an integer between 0 and 100.",
    );
  }

  if (input.rationale.length === 0) {
    throw new Error("Strategy evidence must include rationale.");
  }
}

export function createDecisionTrace(input: DecisionTrace): DecisionTrace {
  if (input.kind !== "decision.trace") {
    throw new Error("Decision trace kind must be decision.trace.");
  }

  if (input.schemaVersion !== DECISION_CONTRACT_VERSION) {
    throw new Error("Unsupported decision trace schema version.");
  }

  if (input.mode === "LIVE") {
    throw new Error("Sprint 0.3 decision traces must not use live mode.");
  }

  if (
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error("Sprint 0.3 traces cannot approve risk or execution.");
  }

  for (const evidence of input.evidence) {
    assertStrategyEvidence(evidence);
  }

  return input;
}
