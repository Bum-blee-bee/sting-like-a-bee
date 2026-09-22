import {
  ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION,
  DECISION_CONTRACT_VERSION,
  createAtlasCoreResearchAssessment,
  createDecisionTrace,
  type AtlasCoreResearchAssessment,
  type AtlasStrategyResearchRecord,
  type DecisionTrace,
  type MarketObservation,
  type ProposedAction,
  type StrategyEvidence,
} from "@atlas/contracts";

const confirmedAddStages = [
  "STRUCTURE_OBSERVED",
  "FIRST_ENTRY_CANDIDATE",
  "NECKLINE_CONFIRMED",
  "RETEST_HELD",
  "CONFIRMED_ADD_CANDIDATE",
] as const;

/**
 * Classifies one Atlas Core research record without creating a trading signal.
 *
 * The assessment has no confidence score by design: the available founder
 * examples are qualitative research evidence, not a calibrated data set.
 */
export function assessAtlasCoreResearchRecord(input: {
  readonly record: AtlasStrategyResearchRecord;
  readonly producedAt: string;
}): AtlasCoreResearchAssessment {
  const { record } = input;
  const hasCompleteConfirmedAdd = confirmedAddStages.every((stage) =>
    record.observations.stages.includes(stage),
  );
  const classification = classifyResearchRecord(
    record,
    hasCompleteConfirmedAdd,
  );

  return createAtlasCoreResearchAssessment({
    kind: "atlas-core.research-assessment",
    schemaVersion: ATLAS_CORE_RESEARCH_ASSESSMENT_CONTRACT_VERSION,
    assessmentId: `assessment-${record.recordId}`,
    correlationId: record.correlationId,
    causationRecordId: record.recordId,
    source: "decision-engine",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    strategy: record.strategy,
    disposition: classification.disposition,
    rationale: classification.rationale,
    risk: {
      status: "NOT_EVALUATED",
      reason:
        "Risk Engine approval is intentionally outside Strategy Research.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Strategy Research assessments cannot create executable instructions.",
    },
  });
}

export function createReadOnlyDecisionTrace(input: {
  readonly observation: MarketObservation;
  readonly evidence: readonly StrategyEvidence[];
  readonly producedAt: string;
}): DecisionTrace {
  const actionableEvidence = input.evidence.find(
    (item) => item.confidence >= 60 && item.signal !== "NEUTRAL",
  );
  const proposedAction = actionableEvidence
    ? actionFor(actionableEvidence.signal)
    : "HOLD";
  const rationale = actionableEvidence
    ? [
        `Simulation evidence from ${actionableEvidence.strategyId} supports ${proposedAction}.`,
        "No risk approval has been requested in Sprint 0.3.",
      ]
    : [
        "No simulation evidence met the minimum confidence threshold.",
        "The proposed action is HOLD and no risk approval has been requested.",
      ];

  return createDecisionTrace({
    kind: "decision.trace",
    schemaVersion: DECISION_CONTRACT_VERSION,
    decisionId: `decision-${input.observation.eventId}`,
    correlationId: input.observation.correlationId,
    causationEventId: input.observation.eventId,
    source: "decision-engine",
    mode: input.observation.mode,
    producedAt: input.producedAt,
    evidence: input.evidence,
    proposedAction,
    confidence: actionableEvidence?.confidence ?? 0,
    rationale,
    risk: {
      status: "NOT_EVALUATED",
      reason:
        "Risk Engine is intentionally outside the Sprint 0.3 execution path.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Execution adapters are intentionally absent from Sprint 0.3.",
    },
  });
}

function actionFor(signal: StrategyEvidence["signal"]): ProposedAction {
  if (signal === "BULLISH") {
    return "CONSIDER_LONG";
  }

  if (signal === "BEARISH") {
    return "CONSIDER_SHORT";
  }

  return "HOLD";
}

function classifyResearchRecord(
  record: AtlasStrategyResearchRecord,
  hasCompleteConfirmedAdd: boolean,
): Pick<AtlasCoreResearchAssessment, "disposition" | "rationale"> {
  if (record.strategy.setup === "NO_TRADE") {
    return {
      disposition: "NO_TRADE",
      rationale: [
        "The recorded context is explicitly classified as no trade.",
        "Atlas preserves the evidence without promoting a long or short candidate.",
      ],
    };
  }

  if (record.review.status === "INVALIDATED") {
    return {
      disposition: "SETUP_INVALIDATED",
      rationale: [
        "The setup was invalidated during research review.",
        "No candidate is promoted from invalidated research evidence.",
      ],
    };
  }

  if (record.review.status === "PENDING") {
    return {
      disposition: "AWAITING_REVIEW",
      rationale: [
        "The evidence record is awaiting research review.",
        "Atlas does not promote unreviewed examples to a decision candidate.",
      ],
    };
  }

  if (!hasCompleteConfirmedAdd) {
    return {
      disposition: "INSUFFICIENT_EVIDENCE",
      rationale: [
        "The reviewed setup is missing one or more confirmed-add research stages.",
        "Atlas retains the observation but does not infer a missing neckline or retest.",
      ],
    };
  }

  return record.strategy.setup === "TATTOO_LONG"
    ? {
        disposition: "RESEARCH_LONG_CANDIDATE",
        rationale: [
          "The reviewed Tattoo Long record includes structure, neckline, retest, and confirmed-add stages.",
          "This is a research candidate only; risk and execution remain unavailable.",
        ],
      }
    : {
        disposition: "RESEARCH_SHORT_CANDIDATE",
        rationale: [
          "The reviewed Tattoo Short record includes structure, neckline, retest, and confirmed-add stages.",
          "This is a research candidate only; risk and execution remain unavailable.",
        ],
      };
}
