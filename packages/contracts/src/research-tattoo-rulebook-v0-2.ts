import {
  assertDecimal,
  assertIdentifier,
  assertUtcTimestamp,
  type DecimalString,
} from "./market-data.js";
import type {
  AtlasResearchStructureCandidateFamily,
  AtlasResearchStructureCandidatePivot,
} from "./research-structure-candidate-catalogue.js";

export const ATLAS_RESEARCH_TATTOO_RULEBOOK_V0_2_OBSERVATION_CONTRACT_VERSION =
  "v1" as const;

export type AtlasResearchTattooRulebookV02PatternFamily =
  "R1_SINGLE_REJECTION" | "R2_TWO_BAR_REVERSAL" | "R3_THREE_BAR_REVERSAL";

export type AtlasResearchTattooRulebookV02LifecycleState =
  | "AWAITING_LIFECYCLE_BARS"
  | "NECKLINE_CONFIRMED"
  | "PRE_CONFIRMATION_INVALIDATED"
  | "EXPIRED_UNCONFIRMED";

export type AtlasResearchTattooRulebookV02UnassessedFact =
  | "PRIOR_MOVE"
  | "EMA_CONTEXT"
  | "STOCH_RSI_CONTEXT"
  | "AVWAP_CONTEXT"
  | "RETEST"
  | "LOWER_TIMEFRAME_RESPONSE"
  | "TARGET_ZONE"
  | "OUTCOME";

/**
 * A source-backed, closed-bar observation of the approved Tattoo Rulebook
 * v0.2 lifecycle. It is deliberately not a setup verdict, trade, prediction,
 * performance measurement, risk decision, or execution instruction.
 */
export interface AtlasResearchTattooRulebookV02Observation {
  readonly kind: "atlas.research-tattoo-rulebook-v0-2-observation";
  readonly schemaVersion: typeof ATLAS_RESEARCH_TATTOO_RULEBOOK_V0_2_OBSERVATION_CONTRACT_VERSION;
  readonly observationId: string;
  readonly correlationId: string;
  readonly source: "research-tattoo-observation-detector";
  readonly mode: "RESEARCH";
  readonly rulebook: {
    readonly identifier: "atlas-core-tattoo-rulebook";
    readonly version: "0.2";
  };
  readonly sourceSnapshot: {
    readonly snapshotId: string;
    readonly contentDigest: string;
    readonly providerSourceId: string;
    readonly canonicalSymbol: string;
    readonly interval: "15m";
    readonly closedBarsOnly: true;
  };
  readonly structure: {
    readonly status: "STRUCTURE_OBSERVED";
    readonly candidateId: string;
    readonly family: AtlasResearchStructureCandidateFamily;
    readonly firstPivot: AtlasResearchStructureCandidatePivot;
    readonly necklinePivot: AtlasResearchStructureCandidatePivot;
    readonly secondPivot: AtlasResearchStructureCandidatePivot;
    readonly patternFamilies: readonly AtlasResearchTattooRulebookV02PatternFamily[];
  };
  readonly lifecycle: {
    readonly state: AtlasResearchTattooRulebookV02LifecycleState;
    readonly expiryAfterClosedBars: 8;
    readonly closedBarsObservedAfterSecondPivot: number;
    readonly assessedThroughAt: string;
    readonly terminalEvent?: {
      readonly state: "NECKLINE_CONFIRMED" | "PRE_CONFIRMATION_INVALIDATED";
      readonly observedAt: string;
      readonly reason: string;
    };
  };
  readonly review: {
    readonly status: "REQUIRES_HUMAN_FACT_REVIEW";
    readonly unassessedFacts: readonly AtlasResearchTattooRulebookV02UnassessedFact[];
    readonly reason: string;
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

export function createAtlasResearchTattooRulebookV02Observation(
  input: AtlasResearchTattooRulebookV02Observation,
): AtlasResearchTattooRulebookV02Observation {
  assertAtlasResearchTattooRulebookV02Observation(input);
  return input;
}

export function assertAtlasResearchTattooRulebookV02Observation(
  input: AtlasResearchTattooRulebookV02Observation,
): void {
  if (input.kind !== "atlas.research-tattoo-rulebook-v0-2-observation") {
    throw new Error("Tattoo Rulebook v0.2 observation kind is unsupported.");
  }
  if (
    input.schemaVersion !==
    ATLAS_RESEARCH_TATTOO_RULEBOOK_V0_2_OBSERVATION_CONTRACT_VERSION
  ) {
    throw new Error("Unsupported Tattoo Rulebook v0.2 observation version.");
  }
  if (
    input.source !== "research-tattoo-observation-detector" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 observations are restricted to RESEARCH mode.",
    );
  }
  if (
    input.rulebook.identifier !== "atlas-core-tattoo-rulebook" ||
    input.rulebook.version !== "0.2"
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 observation rulebook is unsupported.",
    );
  }

  assertIdentifier(input.observationId, "observationId");
  assertIdentifier(input.correlationId, "correlationId");
  assertSourceSnapshot(input.sourceSnapshot);
  assertStructure(input.structure);
  assertLifecycle(input.lifecycle, input.structure.secondPivot);
  assertReview(input.review);
  assertSafety(input);
}

function assertSourceSnapshot(
  sourceSnapshot: AtlasResearchTattooRulebookV02Observation["sourceSnapshot"],
): void {
  assertIdentifier(sourceSnapshot.snapshotId, "sourceSnapshot.snapshotId");
  if (!/^[a-f0-9]{64}$/.test(sourceSnapshot.contentDigest)) {
    throw new Error("sourceSnapshot.contentDigest must be a SHA-256 digest.");
  }
  assertIdentifier(
    sourceSnapshot.providerSourceId,
    "sourceSnapshot.providerSourceId",
  );
  assertIdentifier(
    sourceSnapshot.canonicalSymbol,
    "sourceSnapshot.canonicalSymbol",
  );
  if (
    sourceSnapshot.interval !== "15m" ||
    sourceSnapshot.closedBarsOnly !== true
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 observations require closed 15m source bars.",
    );
  }
}

function assertStructure(
  structure: AtlasResearchTattooRulebookV02Observation["structure"],
): void {
  if (structure.status !== "STRUCTURE_OBSERVED") {
    throw new Error(
      "Tattoo Rulebook v0.2 observations must preserve STRUCTURE_OBSERVED.",
    );
  }
  assertIdentifier(structure.candidateId, "structure.candidateId");
  if (
    structure.family !== "TATTOO_LONG" &&
    structure.family !== "TATTOO_SHORT"
  ) {
    throw new Error("Tattoo Rulebook v0.2 structure family is unsupported.");
  }

  assertPivot(structure.firstPivot, "structure.firstPivot");
  assertPivot(structure.necklinePivot, "structure.necklinePivot");
  assertPivot(structure.secondPivot, "structure.secondPivot");
  if (
    Date.parse(structure.firstPivot.observedAt) >=
      Date.parse(structure.necklinePivot.observedAt) ||
    Date.parse(structure.necklinePivot.observedAt) >=
      Date.parse(structure.secondPivot.observedAt)
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 structure pivots must be chronologically ordered.",
    );
  }

  const families = new Set<AtlasResearchTattooRulebookV02PatternFamily>();
  for (const family of structure.patternFamilies) {
    if (!isPatternFamily(family)) {
      throw new Error("Tattoo Rulebook v0.2 pattern family is unsupported.");
    }
    if (families.has(family)) {
      throw new Error("Tattoo Rulebook v0.2 pattern families must be unique.");
    }
    families.add(family);
  }
}

function assertPivot(
  pivot: AtlasResearchStructureCandidatePivot,
  fieldName: string,
): void {
  assertUtcTimestamp(pivot.observedAt, `${fieldName}.observedAt`);
  assertDecimal(pivot.price, `${fieldName}.price`);
  assertUtcTimestamp(pivot.confirmedAt, `${fieldName}.confirmedAt`);
  if (
    !Number.isInteger(pivot.barsConfirmedAfterPivot) ||
    pivot.barsConfirmedAfterPivot !== 2
  ) {
    throw new Error(`${fieldName}.barsConfirmedAfterPivot must equal 2.`);
  }
  if (Date.parse(pivot.confirmedAt) < Date.parse(pivot.observedAt)) {
    throw new Error(`${fieldName}.confirmedAt must not precede observedAt.`);
  }
}

function assertLifecycle(
  lifecycle: AtlasResearchTattooRulebookV02Observation["lifecycle"],
  secondPivot: AtlasResearchStructureCandidatePivot,
): void {
  if (!isLifecycleState(lifecycle.state)) {
    throw new Error("Tattoo Rulebook v0.2 lifecycle state is unsupported.");
  }
  if (lifecycle.expiryAfterClosedBars !== 8) {
    throw new Error(
      "Tattoo Rulebook v0.2 lifecycle expiry must equal eight closed bars.",
    );
  }
  if (
    !Number.isInteger(lifecycle.closedBarsObservedAfterSecondPivot) ||
    lifecycle.closedBarsObservedAfterSecondPivot < 0 ||
    lifecycle.closedBarsObservedAfterSecondPivot >
      lifecycle.expiryAfterClosedBars
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 observed lifecycle bars must be from zero through eight.",
    );
  }
  assertUtcTimestamp(
    lifecycle.assessedThroughAt,
    "lifecycle.assessedThroughAt",
  );
  if (
    Date.parse(lifecycle.assessedThroughAt) <
    Date.parse(secondPivot.confirmedAt)
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 lifecycle assessment must not precede second pivot confirmation.",
    );
  }

  if (lifecycle.state === "AWAITING_LIFECYCLE_BARS") {
    if (
      lifecycle.terminalEvent !== undefined ||
      lifecycle.closedBarsObservedAfterSecondPivot >=
        lifecycle.expiryAfterClosedBars
    ) {
      throw new Error(
        "Awaiting Tattoo Rulebook v0.2 lifecycle observations cannot be terminal or expired.",
      );
    }
    return;
  }
  if (lifecycle.state === "EXPIRED_UNCONFIRMED") {
    if (
      lifecycle.terminalEvent !== undefined ||
      lifecycle.closedBarsObservedAfterSecondPivot !==
        lifecycle.expiryAfterClosedBars
    ) {
      throw new Error(
        "Expired Tattoo Rulebook v0.2 observations must end at the eighth closed bar.",
      );
    }
    return;
  }

  if (
    lifecycle.terminalEvent === undefined ||
    lifecycle.terminalEvent.state !== lifecycle.state
  ) {
    throw new Error(
      "Terminal Tattoo Rulebook v0.2 lifecycle observations require a matching terminal event.",
    );
  }
  if (
    lifecycle.closedBarsObservedAfterSecondPivot <= 0 ||
    lifecycle.closedBarsObservedAfterSecondPivot >
      lifecycle.expiryAfterClosedBars
  ) {
    throw new Error(
      "Terminal Tattoo Rulebook v0.2 lifecycle events must occur within the eight-bar boundary.",
    );
  }
  assertUtcTimestamp(
    lifecycle.terminalEvent.observedAt,
    "lifecycle.terminalEvent.observedAt",
  );
  assertIdentifier(
    lifecycle.terminalEvent.reason,
    "lifecycle.terminalEvent.reason",
  );
  if (
    Date.parse(lifecycle.terminalEvent.observedAt) >
    Date.parse(lifecycle.assessedThroughAt)
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 terminal event must not follow its assessment boundary.",
    );
  }
}

function assertReview(
  review: AtlasResearchTattooRulebookV02Observation["review"],
): void {
  if (review.status !== "REQUIRES_HUMAN_FACT_REVIEW") {
    throw new Error(
      "Tattoo Rulebook v0.2 observations require human fact review.",
    );
  }
  assertIdentifier(review.reason, "review.reason");
  if (review.unassessedFacts.length === 0) {
    throw new Error(
      "Tattoo Rulebook v0.2 observations must retain unassessed facts.",
    );
  }
  const facts = new Set<AtlasResearchTattooRulebookV02UnassessedFact>();
  for (const fact of review.unassessedFacts) {
    if (!isUnassessedFact(fact)) {
      throw new Error("Tattoo Rulebook v0.2 unassessed fact is unsupported.");
    }
    if (facts.has(fact)) {
      throw new Error("Tattoo Rulebook v0.2 unassessed facts must be unique.");
    }
    facts.add(fact);
  }
}

function assertSafety(input: AtlasResearchTattooRulebookV02Observation): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Tattoo Rulebook v0.2 observations cannot validate research, risk, or execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function isPatternFamily(
  value: string,
): value is AtlasResearchTattooRulebookV02PatternFamily {
  return (
    value === "R1_SINGLE_REJECTION" ||
    value === "R2_TWO_BAR_REVERSAL" ||
    value === "R3_THREE_BAR_REVERSAL"
  );
}

function isLifecycleState(
  value: string,
): value is AtlasResearchTattooRulebookV02LifecycleState {
  return (
    value === "AWAITING_LIFECYCLE_BARS" ||
    value === "NECKLINE_CONFIRMED" ||
    value === "PRE_CONFIRMATION_INVALIDATED" ||
    value === "EXPIRED_UNCONFIRMED"
  );
}

function isUnassessedFact(
  value: string,
): value is AtlasResearchTattooRulebookV02UnassessedFact {
  return (
    value === "PRIOR_MOVE" ||
    value === "EMA_CONTEXT" ||
    value === "STOCH_RSI_CONTEXT" ||
    value === "AVWAP_CONTEXT" ||
    value === "RETEST" ||
    value === "LOWER_TIMEFRAME_RESPONSE" ||
    value === "TARGET_ZONE" ||
    value === "OUTCOME"
  );
}

export type { DecimalString };
