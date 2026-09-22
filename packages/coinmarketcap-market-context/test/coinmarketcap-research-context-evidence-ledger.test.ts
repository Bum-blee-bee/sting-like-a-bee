import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  LocalCoinMarketCapResearchContextEvidenceLedger,
  auditCoinMarketCapResearchContextEvidenceLedger,
  createCoinMarketCapResearchContextCard,
  type CoinMarketCapMarketContext,
} from "../src/index.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("CoinMarketCap research context evidence ledger", () => {
  it("retains a closed-bar fact card append-only and produces a fact-only audit", async () => {
    const filePath = await temporaryLedgerPath();
    const ledger = new LocalCoinMarketCapResearchContextEvidenceLedger({
      filePath,
      createdAt: "2026-09-09T15:30:00.000Z",
    });

    const entry = await ledger.append({
      ledgerEntryId: "cmc-context-ledger-entry-001",
      recordedAt: "2026-09-09T15:31:00.000Z",
      card: cardFixture(),
    });
    const persisted = await ledger.load();
    const audit = auditCoinMarketCapResearchContextEvidenceLedger({
      ledger: persisted,
      auditId: "cmc-context-ledger-audit-001",
      auditedAt: "2026-09-09T15:32:00.000Z",
    });

    expect(entry.integrity.contentDigest).toHaveLength(64);
    expect(persisted.entries).toHaveLength(1);
    expect(audit).toMatchObject({
      state: "VERIFIED",
      coverage: {
        storedCards: 1,
        sourceFactReferences: 1,
        distinctProviderScopes: 1,
      },
      integrity: {
        status: "VERIFIED",
        verifiedEntries: 1,
        verifiedCardDigests: 1,
        verifiedEntryDigests: 1,
      },
      research: { status: "EVIDENCE_LOG_ONLY" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(JSON.stringify(audit)).not.toContain("pnl");
  });

  it("refuses a duplicate card rather than altering the existing entry", async () => {
    const ledger = new LocalCoinMarketCapResearchContextEvidenceLedger({
      filePath: await temporaryLedgerPath(),
      createdAt: "2026-09-09T15:30:00.000Z",
    });
    const card = cardFixture();
    await ledger.append({
      ledgerEntryId: "cmc-context-ledger-entry-002",
      recordedAt: "2026-09-09T15:31:00.000Z",
      card,
    });

    await expect(
      ledger.append({
        ledgerEntryId: "cmc-context-ledger-entry-003",
        recordedAt: "2026-09-09T15:32:00.000Z",
        card,
      }),
    ).rejects.toThrow("card is already retained");
  });

  it("fails closed when a retained card is altered", async () => {
    const filePath = await temporaryLedgerPath();
    const ledger = new LocalCoinMarketCapResearchContextEvidenceLedger({
      filePath,
      createdAt: "2026-09-09T15:30:00.000Z",
    });
    await ledger.append({
      ledgerEntryId: "cmc-context-ledger-entry-004",
      recordedAt: "2026-09-09T15:31:00.000Z",
      card: cardFixture(),
    });

    const persisted = JSON.parse(await readFile(filePath, "utf8")) as {
      entries: Array<{ card: { observation: { provider: string } } }>;
    };
    const entry = persisted.entries[0];
    if (entry === undefined) {
      throw new Error("Expected a retained CMC context card.");
    }
    entry.card.observation.provider = "ALTERED_PROVIDER";
    await writeFile(filePath, `${JSON.stringify(persisted)}\n`, "utf8");

    await expect(ledger.load()).rejects.toThrow(
      "research context card digest verification failed",
    );
  });
});

function cardFixture() {
  return createCoinMarketCapResearchContextCard({
    caseId: "sol-bitstamp-20260909-1530",
    provider: "BITSTAMP",
    marketType: "SPOT",
    canonicalInstrument: "SOL/USD",
    interval: "5m",
    observedAt: "2026-09-09T15:30:00.000Z",
    closedBarOnly: true,
    marketContext: {
      kind: "atlas.coinmarketcap-market-context",
      mode: "MARKET_CONTEXT",
      contextId: "coinmarketcap-market-canvas-btc-eth-sol-usd",
      source: {
        provider: "COINMARKETCAP",
        responseStatusTimestamp: "2026-09-09T15:30:00.000Z",
      },
      evidence: {
        state: "FACTS_AVAILABLE_FOR_HUMAN_REVIEW",
        contentDigest: "b".repeat(64),
        facts: [
          {
            factId: "coinmarketcap-asset-quote-sol-usd",
            kind: "ASSET_QUOTE",
            endpoint: "/v3/cryptocurrency/quotes/latest",
            observedAt: "2026-09-09T15:30:00.000Z",
          },
        ],
      },
      cache: { sourceRetrievedAt: "2026-09-09T15:30:00.000Z" },
    } as CoinMarketCapMarketContext,
  });
}

async function temporaryLedgerPath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "keldavo-cmc-ledger-"));
  temporaryDirectories.push(directory);
  return join(directory, "research-context-evidence-ledger.json");
}
