import { createHash } from "node:crypto";

import type {
  CoinMarketCapMarketContext,
  CoinMarketCapMarketContextFact,
} from "./coinmarketcap-market-context-source.js";

export const COINMARKETCAP_RESEARCH_CONTEXT_CARD_CONTRACT_VERSION = "v1";

const ALLOWED_INTERVALS = new Set(["1m", "5m", "15m"]);
const ALLOWED_MARKET_TYPES = new Set(["SPOT", "PERPETUAL"]);

/**
 * A non-persistent attachment that records which live CMC facts a researcher
 * saw alongside one already-closed provider observation. It never makes a
 * historical-alignment claim: a current packet cannot be substituted for a
 * historical source snapshot.
 */
export interface CoinMarketCapResearchContextCard {
  readonly kind: "atlas.coinmarketcap-research-context-card";
  readonly schemaVersion: typeof COINMARKETCAP_RESEARCH_CONTEXT_CARD_CONTRACT_VERSION;
  readonly mode: "RESEARCH";
  readonly cardId: string;
  readonly observation: {
    readonly caseId: string;
    readonly provider: string;
    readonly marketType: "SPOT" | "PERPETUAL";
    readonly canonicalInstrument: string;
    readonly interval: "1m" | "5m" | "15m";
    readonly observedAt: string;
    readonly timeZone: string;
    readonly closedBarOnly: true;
  };
  readonly marketContext: {
    readonly provider: "COINMARKETCAP";
    readonly contextId: string;
    readonly evidenceDigest: string;
    readonly sourceRetrievedAt: string;
    readonly responseStatusTimestamp: string;
    readonly facts: readonly CoinMarketCapMarketContextFact[];
  };
  readonly temporalIntegrity: {
    readonly status: "RECORDED_WITHOUT_RETROSPECTIVE_ALIGNMENT_CLAIM";
    readonly reason: string;
  };
  readonly review: {
    readonly status: "CONTEXT_AVAILABLE_FOR_HUMAN_REVIEW";
    readonly scopeCheck: "SINGLE_PROVIDER_OBSERVATION_RECORDED";
    readonly outcome: "NOT_RECORDED";
    readonly recommendation: "UNAVAILABLE";
  };
  readonly boundaries: {
    readonly providerTreatment: "SINGLE_PROVIDER_ONLY";
    readonly historicalContext: "REQUIRES_SOURCE_TIME_MATCHED_SNAPSHOT";
    readonly performance: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
  readonly integrity: {
    readonly contentDigest: string;
  };
}

export interface CreateCoinMarketCapResearchContextCardInput {
  readonly caseId: string;
  readonly provider: string;
  readonly marketType: string;
  readonly canonicalInstrument: string;
  readonly interval: string;
  readonly observedAt: string;
  readonly timeZone?: string;
  readonly closedBarOnly: boolean;
  readonly marketContext: CoinMarketCapMarketContext;
}

export interface CoinMarketCapResearchContextCardScope {
  readonly caseId: string;
  readonly provider: string;
  readonly marketType: "SPOT" | "PERPETUAL";
  readonly canonicalInstrument: string;
  readonly interval: "1m" | "5m" | "15m";
  readonly observedAt: string;
  readonly timeZone: string;
  readonly closedBarOnly: true;
}

export interface CoinMarketCapResearchContextPairReview {
  readonly kind: "atlas.coinmarketcap-research-context-pair-review";
  readonly schemaVersion: typeof COINMARKETCAP_RESEARCH_CONTEXT_CARD_CONTRACT_VERSION;
  readonly mode: "RESEARCH";
  readonly reviewId: string;
  readonly cards: readonly [
    Pick<CoinMarketCapResearchContextCard, "cardId" | "integrity">,
    Pick<CoinMarketCapResearchContextCard, "cardId" | "integrity">,
  ];
  readonly scopeCheck: {
    readonly provider: "MATCH" | "MISMATCH";
    readonly marketType: "MATCH" | "MISMATCH";
    readonly instrument: "MATCH" | "MISMATCH";
    readonly interval: "MATCH" | "MISMATCH";
    readonly closedBars: "MATCH";
  };
  readonly result: {
    readonly status:
      | "SCOPE_MATCHES_REQUIRES_HUMAN_PROTOCOL_REVIEW"
      | "SCOPE_MISMATCH_NOT_COMPARABLE";
    readonly reason: string;
    readonly performance: "NOT_EVALUATED";
    readonly recommendation: "UNAVAILABLE";
  };
  readonly integrity: {
    readonly contentDigest: string;
  };
}

export function createCoinMarketCapResearchContextCard(
  input: CreateCoinMarketCapResearchContextCardInput,
): CoinMarketCapResearchContextCard {
  const scope = validateCoinMarketCapResearchContextCardScope(input);
  assertMarketContext(input.marketContext);

  const withoutIntegrity: Omit<CoinMarketCapResearchContextCard, "integrity"> =
    {
      kind: "atlas.coinmarketcap-research-context-card",
      schemaVersion: COINMARKETCAP_RESEARCH_CONTEXT_CARD_CONTRACT_VERSION,
      mode: "RESEARCH",
      cardId: `${scope.caseId}-coinmarketcap-context`,
      observation: scope,
      marketContext: {
        provider: "COINMARKETCAP",
        contextId: input.marketContext.contextId,
        evidenceDigest: input.marketContext.evidence.contentDigest,
        sourceRetrievedAt: input.marketContext.cache.sourceRetrievedAt,
        responseStatusTimestamp:
          input.marketContext.source.responseStatusTimestamp,
        facts: input.marketContext.evidence.facts.map((fact) => ({ ...fact })),
      },
      temporalIntegrity: {
        status: "RECORDED_WITHOUT_RETROSPECTIVE_ALIGNMENT_CLAIM",
        reason:
          "A live CoinMarketCap packet is recorded beside this closed provider observation, but does not establish historical source-time alignment. Historical comparison requires a separately retained, source-time-matched CMC snapshot.",
      },
      review: {
        status: "CONTEXT_AVAILABLE_FOR_HUMAN_REVIEW",
        scopeCheck: "SINGLE_PROVIDER_OBSERVATION_RECORDED",
        outcome: "NOT_RECORDED",
        recommendation: "UNAVAILABLE",
      },
      boundaries: {
        providerTreatment: "SINGLE_PROVIDER_ONLY",
        historicalContext: "REQUIRES_SOURCE_TIME_MATCHED_SNAPSHOT",
        performance: "NOT_EVALUATED",
        execution: "UNAVAILABLE",
      },
    };
  return {
    ...withoutIntegrity,
    integrity: {
      contentDigest:
        createCoinMarketCapResearchContextCardDigest(withoutIntegrity),
    },
  };
}

export function createCoinMarketCapResearchContextCardDigest(
  card: Omit<CoinMarketCapResearchContextCard, "integrity">,
): string {
  return digest(card);
}

/**
 * Validates the non-market input before a caller requests CMC data. API
 * adapters use this to reject malformed cards without consuming an outbound
 * data call.
 */
export function validateCoinMarketCapResearchContextCardScope(input: {
  readonly caseId: string;
  readonly provider: string;
  readonly marketType: string;
  readonly canonicalInstrument: string;
  readonly interval: string;
  readonly observedAt: string;
  readonly timeZone?: string;
  readonly closedBarOnly: boolean;
}): CoinMarketCapResearchContextCardScope {
  const caseId = assertIdentifier(input.caseId, "caseId");
  const provider = assertProvider(input.provider);
  const marketType = assertMarketType(input.marketType);
  const canonicalInstrument = assertInstrument(input.canonicalInstrument);
  const interval = assertInterval(input.interval);
  const observedAt = assertUtcTimestamp(input.observedAt, "observedAt");
  if (Date.parse(observedAt) > Date.now()) {
    throw new Error("observedAt must not be in the future.");
  }
  const timeZone = assertTimeZone(input.timeZone ?? "UTC");
  if (input.closedBarOnly !== true) {
    throw new Error(
      "A CoinMarketCap research context card requires an already-closed provider bar.",
    );
  }
  return {
    caseId,
    provider,
    marketType,
    canonicalInstrument,
    interval,
    observedAt,
    timeZone,
    closedBarOnly: true,
  };
}

/**
 * Checks only whether two cards describe the same provider scope. A matching
 * scope makes a later human protocol review possible; it does not validate a
 * setup, compare outcomes, or rank either observation.
 */
export function reviewCoinMarketCapResearchContextPair(input: {
  readonly reviewId: string;
  readonly left: CoinMarketCapResearchContextCard;
  readonly right: CoinMarketCapResearchContextCard;
}): CoinMarketCapResearchContextPairReview {
  const reviewId = assertIdentifier(input.reviewId, "reviewId");
  const scopeCheck = {
    provider: match(
      input.left.observation.provider,
      input.right.observation.provider,
    ),
    marketType: match(
      input.left.observation.marketType,
      input.right.observation.marketType,
    ),
    instrument: match(
      input.left.observation.canonicalInstrument,
      input.right.observation.canonicalInstrument,
    ),
    interval: match(
      input.left.observation.interval,
      input.right.observation.interval,
    ),
    closedBars: "MATCH" as const,
  };
  const matchingScope = Object.values(scopeCheck).every(
    (value) => value === "MATCH",
  );
  const withoutIntegrity: Omit<
    CoinMarketCapResearchContextPairReview,
    "integrity"
  > = {
    kind: "atlas.coinmarketcap-research-context-pair-review",
    schemaVersion: COINMARKETCAP_RESEARCH_CONTEXT_CARD_CONTRACT_VERSION,
    mode: "RESEARCH",
    reviewId,
    cards: [
      { cardId: input.left.cardId, integrity: input.left.integrity },
      { cardId: input.right.cardId, integrity: input.right.integrity },
    ],
    scopeCheck,
    result: matchingScope
      ? {
          status: "SCOPE_MATCHES_REQUIRES_HUMAN_PROTOCOL_REVIEW",
          reason:
            "Provider scope matches. A human research protocol must still assess temporal alignment, evidence quality, and any outcome definition.",
          performance: "NOT_EVALUATED",
          recommendation: "UNAVAILABLE",
        }
      : {
          status: "SCOPE_MISMATCH_NOT_COMPARABLE",
          reason:
            "Provider, market type, instrument, or interval differs. Keldavo keeps the observations separate rather than aggregating them.",
          performance: "NOT_EVALUATED",
          recommendation: "UNAVAILABLE",
        },
  };
  return {
    ...withoutIntegrity,
    integrity: { contentDigest: digest(withoutIntegrity) },
  };
}

function assertMarketContext(context: CoinMarketCapMarketContext): void {
  if (
    context.kind !== "atlas.coinmarketcap-market-context" ||
    context.mode !== "MARKET_CONTEXT" ||
    context.evidence.state !== "FACTS_AVAILABLE_FOR_HUMAN_REVIEW" ||
    !/^[a-f0-9]{64}$/u.test(context.evidence.contentDigest)
  ) {
    throw new Error(
      "CoinMarketCap research context card requires a verified fact-only market context.",
    );
  }
}

function assertIdentifier(value: string, field: string): string {
  if (!/^[a-z0-9][a-z0-9-]{2,127}$/u.test(value)) {
    throw new Error(`${field} must be a lowercase identifier.`);
  }
  return value;
}

function assertProvider(value: string): string {
  if (!/^[A-Z][A-Z0-9_]{1,63}$/u.test(value)) {
    throw new Error("provider must be an uppercase provider identifier.");
  }
  return value;
}

function assertMarketType(value: string): "SPOT" | "PERPETUAL" {
  if (!ALLOWED_MARKET_TYPES.has(value)) {
    throw new Error("marketType must be SPOT or PERPETUAL.");
  }
  return value as "SPOT" | "PERPETUAL";
}

function assertInstrument(value: string): string {
  if (!/^[A-Z0-9]{2,16}\/[A-Z0-9]{2,16}$/u.test(value)) {
    throw new Error("canonicalInstrument must use the form ASSET/QUOTE.");
  }
  return value;
}

function assertInterval(value: string): "1m" | "5m" | "15m" {
  if (!ALLOWED_INTERVALS.has(value)) {
    throw new Error("interval must be one of 1m, 5m, or 15m.");
  }
  return value as "1m" | "5m" | "15m";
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

function assertTimeZone(value: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: value,
    }).resolvedOptions().timeZone;
  } catch {
    throw new Error("timeZone must be a valid IANA time-zone identifier.");
  }
}

function match(left: string, right: string): "MATCH" | "MISMATCH" {
  return left === right ? "MATCH" : "MISMATCH";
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
