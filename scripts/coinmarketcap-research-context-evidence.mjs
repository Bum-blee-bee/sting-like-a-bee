#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { resolve, relative } from "node:path";

import {
  LocalCoinMarketCapResearchContextEvidenceLedger,
  auditCoinMarketCapResearchContextEvidenceLedger,
} from "../packages/coinmarketcap-market-context/dist/index.js";

const DEFAULT_LEDGER_PATH =
  ".atlas-local/coinmarketcap-research-context-evidence-ledger.json";

try {
  const command = process.argv[2];
  const options = parseOptions(process.argv.slice(3));
  if (command === "append") {
    await appendCard(options);
  } else if (command === "audit") {
    await auditLedger(options);
  } else {
    printUsage();
    process.exitCode = 1;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error.";
  console.error(`Keldavo evidence operation rejected: ${message}`);
  process.exitCode = 1;
}

async function appendCard(options) {
  const cardPath = requiredOption(options, "card");
  const recordedAt =
    optionalOption(options, "recorded-at") ?? new Date().toISOString();
  const card = await readJson(cardPath, "card");
  const ledger = createLedger(recordedAt);
  const entry = await ledger.append({
    ledgerEntryId:
      optionalOption(options, "entry-id") ??
      `cmc-context-${card.integrity.contentDigest.slice(0, 16)}`,
    recordedAt,
    card,
  });

  printJson({
    operation: "APPENDED_VERIFIED_CONTEXT_CARD",
    ledgerPath: DEFAULT_LEDGER_PATH,
    entry,
    boundary:
      "The local ledger retained a verified fact card only. No outcome, performance, recommendation, risk approval, order, or CoinMarketCap request was created.",
  });
}

async function auditLedger(options) {
  const auditedAt =
    optionalOption(options, "audited-at") ?? new Date().toISOString();
  const ledger = createLedger(auditedAt);
  const audit = auditCoinMarketCapResearchContextEvidenceLedger({
    ledger: await ledger.load(),
    auditId:
      optionalOption(options, "audit-id") ??
      `cmc-context-audit-${compactUtcTimestamp(auditedAt)}`,
    auditedAt,
  });

  printJson({
    operation: "AUDITED_LOCAL_CONTEXT_LEDGER",
    ledgerPath: DEFAULT_LEDGER_PATH,
    audit,
    boundary:
      "The audit verifies retained evidence integrity only. It does not evaluate a strategy, outcome, performance, risk, recommendation, or execution.",
  });
}

function createLedger(createdAt) {
  return new LocalCoinMarketCapResearchContextEvidenceLedger({
    filePath: resolveWorkspacePath(DEFAULT_LEDGER_PATH),
    createdAt,
  });
}

async function readJson(filePath, label) {
  const resolvedPath = resolve(filePath);
  let serialized;
  try {
    serialized = await readFile(resolvedPath, "utf8");
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Unknown read error.";
    throw new Error(`Could not read ${label} JSON: ${detail}`);
  }
  try {
    return JSON.parse(serialized);
  } catch {
    throw new Error(`The ${label} file is not valid JSON.`);
  }
}

function parseOptions(argumentsList) {
  const options = new Map();
  for (let index = 0; index < argumentsList.length; index += 2) {
    const flag = argumentsList[index];
    const value = argumentsList[index + 1];
    if (
      !flag?.startsWith("--") ||
      value === undefined ||
      value.startsWith("--")
    ) {
      throw new Error("Options must use the form --name value.");
    }
    const name = flag.slice(2);
    if (options.has(name)) {
      throw new Error(`Option --${name} was supplied more than once.`);
    }
    options.set(name, value);
  }
  return options;
}

function requiredOption(options, name) {
  const value = optionalOption(options, name);
  if (value === undefined) {
    throw new Error(`--${name} is required.`);
  }
  return value;
}

function optionalOption(options, name) {
  const value = options.get(name);
  if (value === undefined) {
    return undefined;
  }
  return value;
}

function resolveWorkspacePath(path) {
  const workspacePath = resolve(path);
  const permittedRoot = resolve(".atlas-local");
  const pathFromPermittedRoot = relative(permittedRoot, workspacePath);
  if (
    pathFromPermittedRoot.startsWith("..") ||
    pathFromPermittedRoot === "" ||
    pathFromPermittedRoot.includes(":")
  ) {
    throw new Error("The evidence ledger must remain inside .atlas-local.");
  }
  return workspacePath;
}

function compactUtcTimestamp(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value)) {
    throw new Error("recorded-at and audited-at must be UTC ISO timestamps.");
  }
  if (!Number.isFinite(Date.parse(value))) {
    throw new Error(
      "recorded-at and audited-at must be valid UTC ISO timestamps.",
    );
  }
  return value.replace(/[-:.TZ]/gu, "").slice(0, 14);
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function printUsage() {
  process.stderr.write(`Keldavo local CMC evidence tool\n\n`);
  process.stderr.write(
    `Append a downloaded, verified Research Context Card:\n`,
  );
  process.stderr.write(
    `  node scripts/coinmarketcap-research-context-evidence.mjs append --card path/to/card.json [--entry-id lowercase-id] [--recorded-at 2026-09-10T12:00:00.000Z]\n\n`,
  );
  process.stderr.write(`Verify the local append-only ledger:\n`);
  process.stderr.write(
    `  node scripts/coinmarketcap-research-context-evidence.mjs audit [--audit-id lowercase-id] [--audited-at 2026-09-10T12:01:00.000Z]\n`,
  );
}
