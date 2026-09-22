import { createHash } from "node:crypto";

import {
  createAtlasResearchHistoricalCandleSnapshot,
  type AtlasResearchHistoricalCandleQuery,
  type AtlasResearchHistoricalCandleSnapshot,
} from "@atlas/contracts";

/**
 * Application port for a read-only, closed-bar historical source. Provider
 * transport, field names, authentication, and rate limits remain outside this
 * boundary in an infrastructure adapter.
 */
export interface HistoricalCandleSource {
  fetchClosedCandles(
    query: AtlasResearchHistoricalCandleQuery,
  ): Promise<AtlasResearchHistoricalCandleSnapshot>;
}

export type UnsealedHistoricalCandleSnapshot = Omit<
  AtlasResearchHistoricalCandleSnapshot,
  "integrity"
>;

/**
 * Seals a normalized snapshot after calculating a deterministic digest over
 * every non-integrity field. This preserves reproducibility without storing
 * provider transport payloads or granting any persistence capability.
 */
export function sealHistoricalCandleSnapshot(
  input: UnsealedHistoricalCandleSnapshot,
): AtlasResearchHistoricalCandleSnapshot {
  const contentDigest = createHistoricalCandleSnapshotDigest(input);

  return createAtlasResearchHistoricalCandleSnapshot({
    ...input,
    integrity: { algorithm: "SHA-256", contentDigest },
  });
}

export function createHistoricalCandleSnapshotDigest(
  input:
    AtlasResearchHistoricalCandleSnapshot | UnsealedHistoricalCandleSnapshot,
): string {
  const { integrity: _integrity, ...snapshot } = input as
    | AtlasResearchHistoricalCandleSnapshot
    | (UnsealedHistoricalCandleSnapshot & {
        readonly integrity?: AtlasResearchHistoricalCandleSnapshot["integrity"];
      });

  return createHash("sha256").update(stableJson(snapshot)).digest("hex");
}

export function assertHistoricalCandleSnapshotIntegrity(
  input: AtlasResearchHistoricalCandleSnapshot,
): void {
  const snapshot = createAtlasResearchHistoricalCandleSnapshot(input);
  const expectedDigest = createHistoricalCandleSnapshotDigest(snapshot);

  if (snapshot.integrity.contentDigest !== expectedDigest) {
    throw new Error(
      "Historical candle snapshot content digest does not match.",
    );
  }
}

function stableJson(value: unknown): string {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(
        "Historical candle digest input must not contain non-finite numbers.",
      );
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(",")}]`;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(",")}}`;
  }

  throw new Error(
    "Historical candle digest input contains an unsupported value.",
  );
}
