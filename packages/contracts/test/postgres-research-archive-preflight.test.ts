import { describe, expect, it } from "vitest";

import {
  ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS,
  createAtlasPostgresResearchArchivePreflightReport,
  type AtlasPostgresResearchArchivePreflightReport,
} from "@atlas/contracts";

function report(): AtlasPostgresResearchArchivePreflightReport {
  return {
    kind: "atlas.postgres-research-archive-preflight-report",
    schemaVersion: "v1",
    source: "LOCAL_POSTGRES_CATALOG",
    mode: "RESEARCH",
    checkedAt: "2026-08-30T19:00:00.000Z",
    state: "SCHEMA_READY",
    checks: ATLAS_POSTGRES_RESEARCH_ARCHIVE_PREFLIGHT_CHECK_IDS.map((id) => ({
      id,
      status: "PASSED" as const,
    })),
    research: {
      status: "NOT_VALIDATED",
      reason: "Schema inspection does not validate a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Schema inspection does not evaluate risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Schema inspection cannot create execution authority.",
    },
  };
}

describe("PostgreSQL research archive preflight report contract", () => {
  it("accepts a complete research-only schema report", () => {
    expect(createAtlasPostgresResearchArchivePreflightReport(report())).toEqual(
      report(),
    );
  });

  it("rejects incomplete checks and a readiness state that hides a failure", () => {
    expect(() =>
      createAtlasPostgresResearchArchivePreflightReport({
        ...report(),
        checks: report().checks.slice(1),
      }),
    ).toThrow("every required check once");
    expect(() =>
      createAtlasPostgresResearchArchivePreflightReport({
        ...report(),
        checks: report().checks.map((check, index) =>
          index === 0 ? { ...check, status: "FAILED" as const } : check,
        ),
      }),
    ).toThrow("state must match its checks");
  });
});
