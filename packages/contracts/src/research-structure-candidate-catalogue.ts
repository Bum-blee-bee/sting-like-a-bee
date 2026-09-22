import {
  assertDecimal,
  assertIdentifier,
  assertUtcTimestamp,
  type DecimalString,
} from "./market-data.js";

export const ATLAS_RESEARCH_STRUCTURE_CANDIDATE_CATALOGUE_CONTRACT_VERSION =
  "v1" as const;

export type AtlasResearchStructureCandidateFamily =
  "TATTOO_LONG" | "TATTOO_SHORT";
export type AtlasResearchStructureCandidateUnassessedFact =
  | "PRIOR_MOVE"
  | "NECKLINE_CLOSE"
  | "RETEST"
  | "LOWER_TIMEFRAME_RESPONSE"
  | "TARGET_ZONE"
  | "OUTCOME";

export interface AtlasResearchStructureCandidatePivot {
  readonly observedAt: string;
  readonly price: DecimalString;
  readonly confirmedAt: string;
  readonly barsConfirmedAfterPivot: number;
}

/**
 * A bounded, deterministic catalogue of chart-review windows. A candidate is
 * only an observed pivot relationship in closed historical bars. It is never a
 * strategy validation, setup verdict, signal, or trade instruction.
 */
export interface AtlasResearchStructureCandidateCatalogue {
  readonly kind: "atlas.research-structure-candidate-catalogue";
  readonly schemaVersion: typeof ATLAS_RESEARCH_STRUCTURE_CANDIDATE_CATALOGUE_CONTRACT_VERSION;
  readonly catalogueId: string;
  readonly correlationId: string;
  readonly source: "research-structure-catalogue";
  readonly mode: "RESEARCH";
  readonly cataloguedAt: string;
  readonly sourceSnapshot: {
    readonly snapshotId: string;
    readonly contentDigest: string;
    readonly receivedAt: string;
    readonly interval: "15m";
    readonly closedBarsOnly: true;
    readonly candleCount: number;
    readonly coverage: {
      readonly status: "UNKNOWN";
      readonly reason: string;
    };
  };
  readonly configuration: {
    readonly pivotConfirmationBars: number;
    readonly maximumStructureBars: number;
  };
  readonly candidates: readonly AtlasResearchStructureCandidate[];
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

export interface AtlasResearchStructureCandidate {
  readonly candidateId: string;
  readonly correlationId: string;
  readonly sourceSnapshotId: string;
  readonly family: AtlasResearchStructureCandidateFamily;
  readonly observedAt: string;
  readonly reviewWindow: {
    readonly startsAt: string;
    /** Stop review here to avoid including later outcome bars by default. */
    readonly endsAt: string;
    readonly boundary: "SECOND_PIVOT_CONFIRMATION";
  };
  readonly structure: {
    readonly firstPivot: AtlasResearchStructureCandidatePivot;
    readonly necklinePivot: AtlasResearchStructureCandidatePivot;
    readonly secondPivot: AtlasResearchStructureCandidatePivot;
  };
  readonly review: {
    readonly status: "REQUIRES_HUMAN_REVIEW";
    readonly unassessedFacts: readonly AtlasResearchStructureCandidateUnassessedFact[];
    readonly reason: string;
  };
}

export function createAtlasResearchStructureCandidateCatalogue(
  input: AtlasResearchStructureCandidateCatalogue,
): AtlasResearchStructureCandidateCatalogue {
  assertAtlasResearchStructureCandidateCatalogue(input);
  return input;
}

export function assertAtlasResearchStructureCandidateCatalogue(
  input: AtlasResearchStructureCandidateCatalogue,
): void {
  if (input.kind !== "atlas.research-structure-candidate-catalogue") {
    throw new Error(
      "Research structure candidate catalogue kind is unsupported.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_RESEARCH_STRUCTURE_CANDIDATE_CATALOGUE_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported research structure candidate catalogue version.",
    );
  }
  if (
    input.source !== "research-structure-catalogue" ||
    input.mode !== "RESEARCH"
  ) {
    throw new Error(
      "Research structure candidate catalogues are restricted to RESEARCH mode.",
    );
  }

  assertIdentifier(input.catalogueId, "catalogueId");
  assertIdentifier(input.correlationId, "correlationId");
  assertUtcTimestamp(input.cataloguedAt, "cataloguedAt");
  assertSourceSnapshot(input.sourceSnapshot);
  assertConfiguration(input.configuration);
  assertResearchSafety(input);

  if (
    Date.parse(input.cataloguedAt) < Date.parse(input.sourceSnapshot.receivedAt)
  ) {
    throw new Error(
      "Research structure candidate catalogue cataloguedAt must not precede source receipt.",
    );
  }

  const candidateIds = new Set<string>();
  for (const [index, candidate] of input.candidates.entries()) {
    assertCandidate(candidate, input, index);
    if (candidateIds.has(candidate.candidateId)) {
      throw new Error(
        "Research structure candidate catalogue candidateIds must be unique.",
      );
    }
    candidateIds.add(candidate.candidateId);
  }
}

function assertSourceSnapshot(
  sourceSnapshot: AtlasResearchStructureCandidateCatalogue["sourceSnapshot"],
): void {
  assertIdentifier(sourceSnapshot.snapshotId, "sourceSnapshot.snapshotId");
  if (!/^[a-f0-9]{64}$/.test(sourceSnapshot.contentDigest)) {
    throw new Error(
      "sourceSnapshot.contentDigest must be a SHA-256 hexadecimal digest.",
    );
  }
  assertUtcTimestamp(sourceSnapshot.receivedAt, "sourceSnapshot.receivedAt");
  if (
    sourceSnapshot.interval !== "15m" ||
    sourceSnapshot.closedBarsOnly !== true
  ) {
    throw new Error(
      "Research structure candidate catalogues require closed 15m source candles.",
    );
  }
  if (
    !Number.isInteger(sourceSnapshot.candleCount) ||
    sourceSnapshot.candleCount < 0
  ) {
    throw new Error(
      "sourceSnapshot.candleCount must be a non-negative integer.",
    );
  }
  if (sourceSnapshot.coverage.status !== "UNKNOWN") {
    throw new Error("sourceSnapshot.coverage.status must remain UNKNOWN.");
  }
  assertIdentifier(
    sourceSnapshot.coverage.reason,
    "sourceSnapshot.coverage.reason",
  );
}

function assertConfiguration(
  configuration: AtlasResearchStructureCandidateCatalogue["configuration"],
): void {
  assertPositiveInteger(
    configuration.pivotConfirmationBars,
    "configuration.pivotConfirmationBars",
  );
  assertPositiveInteger(
    configuration.maximumStructureBars,
    "configuration.maximumStructureBars",
  );
  if (
    configuration.maximumStructureBars <
    configuration.pivotConfirmationBars * 2
  ) {
    throw new Error(
      "configuration.maximumStructureBars must accommodate two confirmed pivots.",
    );
  }
}

function assertCandidate(
  candidate: AtlasResearchStructureCandidate,
  catalogue: AtlasResearchStructureCandidateCatalogue,
  index: number,
): void {
  assertIdentifier(candidate.candidateId, `candidates[${index}].candidateId`);
  assertIdentifier(
    candidate.correlationId,
    `candidates[${index}].correlationId`,
  );
  assertIdentifier(
    candidate.sourceSnapshotId,
    `candidates[${index}].sourceSnapshotId`,
  );
  assertUtcTimestamp(candidate.observedAt, `candidates[${index}].observedAt`);
  if (candidate.correlationId !== catalogue.correlationId) {
    throw new Error(
      "Research structure candidate correlationId must match its catalogue.",
    );
  }
  if (candidate.sourceSnapshotId !== catalogue.sourceSnapshot.snapshotId) {
    throw new Error(
      "Research structure candidate must reference its catalogue snapshot.",
    );
  }
  if (
    candidate.family !== "TATTOO_LONG" &&
    candidate.family !== "TATTOO_SHORT"
  ) {
    throw new Error("Research structure candidate family is unsupported.");
  }

  assertReviewWindow(candidate.reviewWindow, index);
  assertPivot(
    candidate.structure.firstPivot,
    `candidates[${index}].structure.firstPivot`,
  );
  assertPivot(
    candidate.structure.necklinePivot,
    `candidates[${index}].structure.necklinePivot`,
  );
  assertPivot(
    candidate.structure.secondPivot,
    `candidates[${index}].structure.secondPivot`,
  );
  assertReview(candidate.review, index);

  const firstPivot = candidate.structure.firstPivot;
  const necklinePivot = candidate.structure.necklinePivot;
  const secondPivot = candidate.structure.secondPivot;
  if (
    Date.parse(firstPivot.observedAt) >= Date.parse(necklinePivot.observedAt) ||
    Date.parse(necklinePivot.observedAt) >= Date.parse(secondPivot.observedAt)
  ) {
    throw new Error(
      "Research structure candidate pivots must be chronologically ordered.",
    );
  }
  if (candidate.observedAt !== secondPivot.confirmedAt) {
    throw new Error(
      "Research structure candidate observedAt must equal second pivot confirmation.",
    );
  }
  if (
    candidate.reviewWindow.startsAt !== firstPivot.observedAt ||
    candidate.reviewWindow.endsAt !== secondPivot.confirmedAt
  ) {
    throw new Error(
      "Research structure candidate review window must end at second pivot confirmation.",
    );
  }

  const relationship = compareDecimalStrings(
    secondPivot.price,
    firstPivot.price,
  );
  if (
    (candidate.family === "TATTOO_LONG" && relationship <= 0) ||
    (candidate.family === "TATTOO_SHORT" && relationship >= 0)
  ) {
    throw new Error(
      "Research structure candidate second pivot does not satisfy its observed relationship.",
    );
  }

  const necklineToFirst = compareDecimalStrings(
    necklinePivot.price,
    firstPivot.price,
  );
  const necklineToSecond = compareDecimalStrings(
    necklinePivot.price,
    secondPivot.price,
  );
  if (
    (candidate.family === "TATTOO_LONG" &&
      (necklineToFirst <= 0 || necklineToSecond <= 0)) ||
    (candidate.family === "TATTOO_SHORT" &&
      (necklineToFirst >= 0 || necklineToSecond >= 0))
  ) {
    throw new Error(
      "Research structure candidate neckline does not separate its observed pivots.",
    );
  }
}

function assertReviewWindow(
  reviewWindow: AtlasResearchStructureCandidate["reviewWindow"],
  index: number,
): void {
  assertUtcTimestamp(
    reviewWindow.startsAt,
    `candidates[${index}].reviewWindow.startsAt`,
  );
  assertUtcTimestamp(
    reviewWindow.endsAt,
    `candidates[${index}].reviewWindow.endsAt`,
  );
  if (Date.parse(reviewWindow.startsAt) >= Date.parse(reviewWindow.endsAt)) {
    throw new Error(
      "Research structure candidate review window must have a positive duration.",
    );
  }
  if (reviewWindow.boundary !== "SECOND_PIVOT_CONFIRMATION") {
    throw new Error(
      "Research structure candidate review boundary is unsupported.",
    );
  }
}

function assertPivot(
  pivot: AtlasResearchStructureCandidatePivot,
  fieldName: string,
): void {
  assertUtcTimestamp(pivot.observedAt, `${fieldName}.observedAt`);
  assertDecimal(pivot.price, `${fieldName}.price`);
  assertUtcTimestamp(pivot.confirmedAt, `${fieldName}.confirmedAt`);
  assertPositiveInteger(
    pivot.barsConfirmedAfterPivot,
    `${fieldName}.barsConfirmedAfterPivot`,
  );
  if (Date.parse(pivot.confirmedAt) < Date.parse(pivot.observedAt)) {
    throw new Error(`${fieldName}.confirmedAt must not precede observedAt.`);
  }
}

function assertReview(
  review: AtlasResearchStructureCandidate["review"],
  index: number,
): void {
  if (review.status !== "REQUIRES_HUMAN_REVIEW") {
    throw new Error("Research structure candidates must require human review.");
  }
  assertIdentifier(review.reason, `candidates[${index}].review.reason`);
  if (review.unassessedFacts.length === 0) {
    throw new Error(
      "Research structure candidates must declare unassessed facts.",
    );
  }

  const unassessedFacts =
    new Set<AtlasResearchStructureCandidateUnassessedFact>();
  for (const fact of review.unassessedFacts) {
    if (!isUnassessedFact(fact)) {
      throw new Error(
        "Research structure candidate unassessed fact is unsupported.",
      );
    }
    if (unassessedFacts.has(fact)) {
      throw new Error(
        "Research structure candidate unassessed facts must be unique.",
      );
    }
    unassessedFacts.add(fact);
  }
}

function assertResearchSafety(
  input: AtlasResearchStructureCandidateCatalogue,
): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Research structure candidate catalogues cannot validate research, risk, or execution.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function assertPositiveInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
}

function isUnassessedFact(
  value: string,
): value is AtlasResearchStructureCandidateUnassessedFact {
  return (
    value === "PRIOR_MOVE" ||
    value === "NECKLINE_CLOSE" ||
    value === "RETEST" ||
    value === "LOWER_TIMEFRAME_RESPONSE" ||
    value === "TARGET_ZONE" ||
    value === "OUTCOME"
  );
}

function compareDecimalStrings(
  left: DecimalString,
  right: DecimalString,
): number {
  const leftNegative = left.startsWith("-");
  const rightNegative = right.startsWith("-");
  if (leftNegative !== rightNegative) {
    return leftNegative ? -1 : 1;
  }

  const comparison = compareUnsignedDecimals(
    leftNegative ? left.slice(1) : left,
    rightNegative ? right.slice(1) : right,
  );
  return leftNegative ? comparison * -1 : comparison;
}

function compareUnsignedDecimals(left: string, right: string): number {
  const [leftWholeRaw, leftFraction = ""] = left.split(".");
  const [rightWholeRaw, rightFraction = ""] = right.split(".");
  const leftWhole = (leftWholeRaw ?? "0").replace(/^0+(?=\d)/, "");
  const rightWhole = (rightWholeRaw ?? "0").replace(/^0+(?=\d)/, "");

  if (leftWhole.length !== rightWhole.length) {
    return leftWhole.length < rightWhole.length ? -1 : 1;
  }
  if (leftWhole !== rightWhole) {
    return leftWhole < rightWhole ? -1 : 1;
  }

  const precision = Math.max(leftFraction.length, rightFraction.length);
  const leftPadded = leftFraction.padEnd(precision, "0");
  const rightPadded = rightFraction.padEnd(precision, "0");
  if (leftPadded === rightPadded) {
    return 0;
  }
  return leftPadded < rightPadded ? -1 : 1;
}
