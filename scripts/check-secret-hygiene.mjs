import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";

const SCANNABLE_EXTENSIONS = new Set([
  ".cjs",
  ".css",
  ".env",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".sql",
  ".ts",
  ".tsx",
  ".yaml",
  ".yml",
]);

const FORBIDDEN_FILE_PATHS = [/(^|\/)\.env$/, /\.(?:key|pem|p12|pfx)$/i];

const HIGH_CONFIDENCE_SECRET_PATTERNS = [
  {
    name: "private-key header",
    expression: /-----BEGIN(?: [A-Z]+)? PRIVATE KEY-----/g,
  },
  {
    name: "AWS access key ID",
    expression: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    name: "GitHub classic token",
    expression: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g,
  },
  {
    name: "GitHub fine-grained token",
    expression: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  },
  {
    name: "Slack token",
    expression: /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/g,
  },
  {
    name: "OpenAI-style secret token",
    expression: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g,
  },
];

const CREDENTIAL_ASSIGNMENT =
  /\b(?:api[_-]?key|secret(?:[_-]?key)?|access[_-]?token|auth[_-]?token|password)\s*[:=]\s*["']?([A-Za-z0-9_./+=-]{16,})["']?/gi;

const COINMARKETCAP_CREDENTIAL_ASSIGNMENT =
  /\bCOINMARKETCAP_API_KEY\s*[:=]\s*["']?([A-Za-z0-9_./+=-]{16,})["']?/gi;

const PLACEHOLDER_VALUE =
  /^(?:replace|example|placeholder|change|your|local|test|fake|dummy)[-_a-z0-9./+=]*$/i;

const repositoryFiles = execFileSync(
  "git",
  ["ls-files", "-co", "--exclude-standard", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);

const findings = [];

for (const filePath of repositoryFiles) {
  if (FORBIDDEN_FILE_PATHS.some((expression) => expression.test(filePath))) {
    findings.push({ filePath, line: 1, name: "forbidden credential file" });
    continue;
  }

  if (!isScannable(filePath)) {
    continue;
  }

  const contents = readFileSync(filePath, "utf8");
  for (const pattern of HIGH_CONFIDENCE_SECRET_PATTERNS) {
    reportPatternMatches(findings, filePath, contents, pattern);
  }
  reportCredentialAssignments(findings, filePath, contents);
  reportCredentialAssignments(
    findings,
    filePath,
    contents,
    COINMARKETCAP_CREDENTIAL_ASSIGNMENT,
  );
}

if (findings.length > 0) {
  console.error(
    "Secret hygiene check failed. Remove the value from Git history if it was committed.",
  );
  for (const finding of findings) {
    console.error(`- ${finding.filePath}:${finding.line} (${finding.name})`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Secret hygiene check passed (${repositoryFiles.length} repository files scanned).`,
  );
}

function isScannable(filePath) {
  return (
    basename(filePath) === ".env.example" ||
    SCANNABLE_EXTENSIONS.has(extname(filePath).toLowerCase())
  );
}

function reportPatternMatches(findings_, filePath, contents, pattern) {
  pattern.expression.lastIndex = 0;
  for (const match of contents.matchAll(pattern.expression)) {
    findings_.push({
      filePath,
      line: lineNumber(contents, match.index ?? 0),
      name: pattern.name,
    });
  }
}

function reportCredentialAssignments(
  findings_,
  filePath,
  contents,
  expression = CREDENTIAL_ASSIGNMENT,
) {
  expression.lastIndex = 0;
  for (const match of contents.matchAll(expression)) {
    const value = match[1];
    if (value !== undefined && !PLACEHOLDER_VALUE.test(value)) {
      findings_.push({
        filePath,
        line: lineNumber(contents, match.index ?? 0),
        name: "credential-like literal assignment",
      });
    }
  }
}

function lineNumber(contents, index) {
  return contents.slice(0, index).split("\n").length;
}
