import { assertUtcTimestamp } from "./market-data.js";

export const ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_REPORT_CONTRACT_VERSION =
  "v1" as const;

export const ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS = [
  "SCHEMA_PRESENT",
  "ARCHIVE_TABLE_PRESENT",
  "ENTRY_TABLE_PRESENT",
  "IDENTITY_COLUMNS_PRESENT",
  "ENTRY_APPEND_ONLY_TRIGGER_PRESENT",
  "ARCHIVE_IDENTITY_TRIGGER_PRESENT",
  "ADMISSION_IDENTITY_CONSTRAINT_PRESENT",
  "DATASET_VERSION_IDENTITY_CONSTRAINT_PRESENT",
] as const;

export type AtlasPostgresResearchArchivePreflightCheckId =
  (typeof ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS)[number];

export interface AtlasPostgresResearchArchivePreflightReport {
  readonly kind: "atlas.postgres-research-archive-preflight-report";
  readonly schemaVersion: typeof ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_REPORT_CONTRACT_VERSION;
  readonly source: "LOCAL_POSTGRES_CATALOG";
  readonly mode: "RESEARCH";
  readonly checkedAt: string;
  readonly state: "SCHEMA_READY" | "REQUIRES_CORRECTION";
  readonly checks: readonly {
    readonly id: AtlasPostgresResearchArchivePreflightCheckId;
    readonly status: "PASSED" | "FAILED";
  }[];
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
 * Validates a fact-only report about the local research-archive schema. The
 * report is deliberately not a persistence or runtime-selection decision.
 */
export function createAtlasPostgresResearchArchivePreflightReport(
  input: AtlasPostgresResearchArchivePreflightReport,
): AtlasPostgresResearchArchivePreflightReport {
  if (input.kind !== "atlas.postgres-research-archive-preflight-report") {
    throw new Error(
      "PostgreSQL research archive preflight report kind is unsupported.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "PostgreSQL research archive preflight report schema version is unsupported.",
    );
  }
  if (input.source !== "LOCAL_POSTGRES_CATALOG") {
    throw new Error(
      "PostgreSQL research archive preflight report source must be LOCAL_POSTGRES_CATALOG.",
    );
  }
  if (input.mode !== "RESEARCH") {
    throw new Error(
      "PostgreSQL research archive preflight report must remain in RESEARCH mode.",
    );
  }
  assertUtcTimestamp(input.checkedAt, "checkedAt");
  assertChecks(input.checks);

  const allChecksPassed = input.checks.every(
    (check) => check.status === "PASSED",
  );
  if (
    (allChecksPassed && input.state !== "SCHEMA_READY") ||
    (!allChecksPassed && input.state !== "REQUIRES_CORRECTION")
  ) {
    throw new Error(
      "PostgreSQL research archive preflight report state must match its checks.",
    );
  }
  assertSafety(input);
  return input;
}

function assertChecks(
  checks: AtlasPostgresResearchArchivePreflightReport["checks"],
): void {
  if (
    checks.length !== ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS.length
  ) {
    throw new Error(
      "PostgreSQL research archive preflight report must contain every required check once.",
    );
  }

  const observedIds = new Set(checks.map((check) => check.id));
  for (const checkId of ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS) {
    if (!observedIds.has(checkId)) {
      throw new Error(
        "PostgreSQL research archive preflight report must contain every required check once.",
      );
    }
  }
  if (observedIds.size !== checks.length) {
    throw new Error(
      "PostgreSQL research archive preflight report checks must be unique.",
    );
  }

  for (const check of checks) {
    if (check.status !== "PASSED" && check.status !== "FAILED") {
      throw new Error(
        "PostgreSQL research archive preflight check status must be PASSED or FAILED.",
      );
    }
  }
}

function assertSafety(
  input: AtlasPostgresResearchArchivePreflightReport,
): void {
  if (input.research.status !== "NOT_VALIDATED") {
    throw new Error(
      "PostgreSQL research archive preflight cannot validate a strategy.",
    );
  }
  if (input.risk.status !== "NOT_EVALUATED") {
    throw new Error(
      "PostgreSQL research archive preflight cannot evaluate risk.",
    );
  }
  if (input.execution.status !== "UNAVAILABLE") {
    throw new Error(
      "PostgreSQL research archive preflight cannot enable execution.",
    );
  }
  for (const reason of [
    input.research.reason,
    input.risk.reason,
    input.execution.reason,
  ]) {
    if (reason.trim().length === 0) {
      throw new Error(
        "PostgreSQL research archive preflight safety reasons must be non-empty.",
      );
    }
  }
}
