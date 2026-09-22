import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import {
  createCoinMarketCapResearchContextCardDigest,
  type CoinMarketCapResearchContextCard,
} from "./coinmarketcap-research-context-card.js";

export const COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION =
  "v1";

export interface CoinMarketCapResearchContextEvidenceLedger {
  readonly kind: "atlas.coinmarketcap-research-context-evidence-ledger";
  readonly schemaVersion: typeof COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION;
  readonly mode: "RESEARCH";
  readonly ledgerId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly entries: readonly CoinMarketCapResearchContextEvidenceLedgerEntry[];
  readonly boundaries: {
    readonly writeMode: "EXPLICIT_LOCAL_APPEND_ONLY";
    readonly sourceSnapshotRetention: "PRESERVE_CARD_AND_SOURCE_FACTS";
    readonly performance: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
}

export interface CoinMarketCapResearchContextEvidenceLedgerEntry {
  readonly kind: "atlas.coinmarketcap-research-context-evidence-ledger-entry";
  readonly schemaVersion: typeof COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION;
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly card: CoinMarketCapResearchContextCard;
  readonly integrity: {
    readonly algorithm: "SHA-256";
    readonly contentDigest: string;
  };
}

export interface CoinMarketCapResearchContextEvidenceLedgerAudit {
  readonly kind: "atlas.coinmarketcap-research-context-evidence-ledger-audit";
  readonly schemaVersion: typeof COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION;
  readonly mode: "RESEARCH";
  readonly auditId: string;
  readonly auditedAt: string;
  readonly ledger: {
    readonly ledgerId: string;
    readonly createdAt: string;
    readonly updatedAt: string;
  };
  readonly state: "EMPTY" | "VERIFIED";
  readonly coverage: {
    readonly storedCards: number;
    readonly sourceFactReferences: number;
    readonly distinctProviderScopes: number;
  };
  readonly integrity: {
    readonly status: "VERIFIED";
    readonly verifiedEntries: number;
    readonly verifiedCardDigests: number;
    readonly verifiedEntryDigests: number;
  };
  readonly research: {
    readonly status: "EVIDENCE_LOG_ONLY";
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

export interface CoinMarketCapResearchContextEvidenceLedgerStore {
  load(): Promise<CoinMarketCapResearchContextEvidenceLedger>;
  append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly card: CoinMarketCapResearchContextCard;
  }): Promise<CoinMarketCapResearchContextEvidenceLedgerEntry>;
}

/**
 * File-backed development seam for explicit CMC research evidence retention.
 * It never fetches CMC, accepts no network/API write path, and can only append
 * a fact-only card produced by the closed-bar context-card contract.
 */
export class LocalCoinMarketCapResearchContextEvidenceLedger implements CoinMarketCapResearchContextEvidenceLedgerStore {
  private writes: Promise<void> = Promise.resolve();

  public constructor(
    private readonly configuration: {
      readonly filePath: string;
      readonly ledgerId?: string;
      readonly createdAt: string;
    },
  ) {
    assertUtcTimestamp(configuration.createdAt, "createdAt");
  }

  public async load(): Promise<CoinMarketCapResearchContextEvidenceLedger> {
    try {
      const serialized = await readFile(this.configuration.filePath, "utf8");
      const ledger = JSON.parse(
        serialized,
      ) as CoinMarketCapResearchContextEvidenceLedger;
      assertLedgerIntegrity(ledger);
      return ledger;
    } catch (error) {
      if (isMissingFileError(error)) {
        return this.createEmptyLedger();
      }
      throw error;
    }
  }

  public append(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly card: CoinMarketCapResearchContextCard;
  }): Promise<CoinMarketCapResearchContextEvidenceLedgerEntry> {
    const operation = this.writes.then(() => this.appendOne(input));
    this.writes = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }

  private async appendOne(input: {
    readonly ledgerEntryId: string;
    readonly recordedAt: string;
    readonly card: CoinMarketCapResearchContextCard;
  }): Promise<CoinMarketCapResearchContextEvidenceLedgerEntry> {
    const ledger = await this.load();
    const ledgerEntryId = assertIdentifier(
      input.ledgerEntryId,
      "ledgerEntryId",
    );
    const recordedAt = assertUtcTimestamp(input.recordedAt, "recordedAt");
    assertCardIntegrity(input.card);
    if (ledger.entries.some((entry) => entry.ledgerEntryId === ledgerEntryId)) {
      throw new Error(
        "CoinMarketCap research evidence ledger entry ID already exists.",
      );
    }
    if (
      ledger.entries.some((entry) => entry.card.cardId === input.card.cardId)
    ) {
      throw new Error(
        "CoinMarketCap research evidence card is already retained.",
      );
    }
    if (Date.parse(recordedAt) < Date.parse(ledger.updatedAt)) {
      throw new Error(
        "CoinMarketCap research evidence ledger recordedAt must not precede the current ledger state.",
      );
    }

    const entry = createLedgerEntry({
      ledgerEntryId,
      recordedAt,
      card: input.card,
    });
    const nextLedger: CoinMarketCapResearchContextEvidenceLedger = {
      ...ledger,
      updatedAt: recordedAt,
      entries: [...ledger.entries, entry],
    };
    await this.writeAtomically(nextLedger);
    return entry;
  }

  private createEmptyLedger(): CoinMarketCapResearchContextEvidenceLedger {
    return {
      kind: "atlas.coinmarketcap-research-context-evidence-ledger",
      schemaVersion:
        COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION,
      mode: "RESEARCH",
      ledgerId:
        this.configuration.ledgerId ??
        "atlas-local-coinmarketcap-research-context-evidence-ledger-v1",
      createdAt: this.configuration.createdAt,
      updatedAt: this.configuration.createdAt,
      entries: [],
      boundaries: {
        writeMode: "EXPLICIT_LOCAL_APPEND_ONLY",
        sourceSnapshotRetention: "PRESERVE_CARD_AND_SOURCE_FACTS",
        performance: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    };
  }

  private async writeAtomically(
    ledger: CoinMarketCapResearchContextEvidenceLedger,
  ): Promise<void> {
    const directory = dirname(this.configuration.filePath);
    const pendingPath = `${this.configuration.filePath}.pending`;
    await mkdir(directory, { recursive: true });
    await writeFile(
      pendingPath,
      `${JSON.stringify(ledger, null, 2)}\n`,
      "utf8",
    );
    await rename(pendingPath, this.configuration.filePath);
  }
}

/**
 * Audits provenance and digest integrity only. It cannot derive an outcome,
 * validate a method, approve risk, or expose execution instructions.
 */
export function auditCoinMarketCapResearchContextEvidenceLedger(input: {
  readonly ledger: CoinMarketCapResearchContextEvidenceLedger;
  readonly auditId: string;
  readonly auditedAt: string;
}): CoinMarketCapResearchContextEvidenceLedgerAudit {
  assertLedgerIntegrity(input.ledger);
  const auditId = assertIdentifier(input.auditId, "auditId");
  const auditedAt = assertUtcTimestamp(input.auditedAt, "auditedAt");
  const entries = input.ledger.entries;
  return {
    kind: "atlas.coinmarketcap-research-context-evidence-ledger-audit",
    schemaVersion:
      COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION,
    mode: "RESEARCH",
    auditId,
    auditedAt,
    ledger: {
      ledgerId: input.ledger.ledgerId,
      createdAt: input.ledger.createdAt,
      updatedAt: input.ledger.updatedAt,
    },
    state: entries.length === 0 ? "EMPTY" : "VERIFIED",
    coverage: {
      storedCards: entries.length,
      sourceFactReferences: entries.reduce(
        (total, entry) => total + entry.card.marketContext.facts.length,
        0,
      ),
      distinctProviderScopes: new Set(
        entries.map(
          (entry) =>
            `${entry.card.observation.provider}:${entry.card.observation.marketType}:${entry.card.observation.canonicalInstrument}:${entry.card.observation.interval}`,
        ),
      ).size,
    },
    integrity: {
      status: "VERIFIED",
      verifiedEntries: entries.length,
      verifiedCardDigests: entries.length,
      verifiedEntryDigests: entries.length,
    },
    research: {
      status: "EVIDENCE_LOG_ONLY",
      reason:
        "The ledger verifies retained source facts and scope only; it does not evaluate outcomes or validate a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "An evidence ledger cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "An evidence ledger cannot create execution authority.",
    },
  };
}

export function createCoinMarketCapResearchContextEvidenceLedgerEntryDigest(
  input: Omit<CoinMarketCapResearchContextEvidenceLedgerEntry, "integrity">,
): string {
  return digest(input);
}

function createLedgerEntry(input: {
  readonly ledgerEntryId: string;
  readonly recordedAt: string;
  readonly card: CoinMarketCapResearchContextCard;
}): CoinMarketCapResearchContextEvidenceLedgerEntry {
  const unsigned: Omit<
    CoinMarketCapResearchContextEvidenceLedgerEntry,
    "integrity"
  > = {
    kind: "atlas.coinmarketcap-research-context-evidence-ledger-entry",
    schemaVersion:
      COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION,
    ledgerEntryId: input.ledgerEntryId,
    recordedAt: input.recordedAt,
    card: input.card,
  };
  return {
    ...unsigned,
    integrity: {
      algorithm: "SHA-256",
      contentDigest:
        createCoinMarketCapResearchContextEvidenceLedgerEntryDigest(unsigned),
    },
  };
}

function assertLedgerIntegrity(
  ledger: CoinMarketCapResearchContextEvidenceLedger,
): void {
  if (
    ledger.kind !== "atlas.coinmarketcap-research-context-evidence-ledger" ||
    ledger.schemaVersion !==
      COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION ||
    ledger.mode !== "RESEARCH" ||
    !Array.isArray(ledger.entries)
  ) {
    throw new Error(
      "CoinMarketCap research evidence ledger has an invalid contract.",
    );
  }
  assertIdentifier(ledger.ledgerId, "ledgerId");
  assertUtcTimestamp(ledger.createdAt, "createdAt");
  assertUtcTimestamp(ledger.updatedAt, "updatedAt");
  if (Date.parse(ledger.updatedAt) < Date.parse(ledger.createdAt)) {
    throw new Error(
      "CoinMarketCap research evidence ledger timestamps are invalid.",
    );
  }
  const entryIds = new Set<string>();
  const cardIds = new Set<string>();
  for (const entry of ledger.entries) {
    if (!entryIds.add(entry.ledgerEntryId)) {
      throw new Error(
        "CoinMarketCap research evidence ledger has duplicate entry IDs.",
      );
    }
    if (!cardIds.add(entry.card.cardId)) {
      throw new Error(
        "CoinMarketCap research evidence ledger has duplicate cards.",
      );
    }
    assertLedgerEntryIntegrity(entry);
  }
}

function assertLedgerEntryIntegrity(
  entry: CoinMarketCapResearchContextEvidenceLedgerEntry,
): void {
  if (
    entry.kind !==
      "atlas.coinmarketcap-research-context-evidence-ledger-entry" ||
    entry.schemaVersion !==
      COINMARKETCAP_RESEARCH_CONTEXT_EVIDENCE_LEDGER_CONTRACT_VERSION ||
    entry.integrity?.algorithm !== "SHA-256"
  ) {
    throw new Error(
      "CoinMarketCap research evidence ledger entry has an invalid contract.",
    );
  }
  assertIdentifier(entry.ledgerEntryId, "ledgerEntryId");
  assertUtcTimestamp(entry.recordedAt, "recordedAt");
  assertCardIntegrity(entry.card);
  const { integrity: _integrity, ...unsigned } = entry;
  if (
    entry.integrity.contentDigest !==
    createCoinMarketCapResearchContextEvidenceLedgerEntryDigest(unsigned)
  ) {
    throw new Error(
      `CoinMarketCap research evidence ledger entry digest verification failed for ${entry.ledgerEntryId}.`,
    );
  }
}

function assertCardIntegrity(card: CoinMarketCapResearchContextCard): void {
  if (
    card.kind !== "atlas.coinmarketcap-research-context-card" ||
    card.mode !== "RESEARCH" ||
    card.marketContext.provider !== "COINMARKETCAP" ||
    card.marketContext.facts.length === 0 ||
    card.review.outcome !== "NOT_RECORDED" ||
    card.review.recommendation !== "UNAVAILABLE" ||
    card.boundaries.performance !== "NOT_EVALUATED" ||
    card.boundaries.execution !== "UNAVAILABLE"
  ) {
    throw new Error(
      "CoinMarketCap research evidence ledger only accepts a fact-only research context card.",
    );
  }
  const { integrity: _integrity, ...unsigned } = card;
  if (
    card.integrity?.contentDigest !==
    createCoinMarketCapResearchContextCardDigest(unsigned)
  ) {
    throw new Error(
      `CoinMarketCap research context card digest verification failed for ${card.cardId}.`,
    );
  }
}

function assertIdentifier(value: string, field: string): string {
  if (!/^[a-z0-9][a-z0-9-]{2,127}$/u.test(value)) {
    throw new Error(`${field} must be a lowercase identifier.`);
  }
  return value;
}

function assertUtcTimestamp(value: string, field: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value)) {
    throw new Error(`${field} must be a UTC ISO timestamp.`);
  }
  if (!Number.isFinite(Date.parse(value))) {
    throw new Error(`${field} must be a valid UTC timestamp.`);
  }
  return value;
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function digest(input: unknown): string {
  return createHash("sha256").update(stableJson(input)).digest("hex");
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
    .join(",")}}`;
}
