import type { CoinMarketCapMarketContext } from "./coinmarketcap-market-context-source.js";

export const COINMARKETCAP_API_EVIDENCE_RECEIPT_CONTRACT_VERSION = "v1";

/**
 * A deliberately compact, shareable explanation of one normalized CMC packet.
 * It is derived from a packet already fetched by the source adapter: it never
 * makes another request, accepts a credential, or converts facts into a
 * market recommendation.
 */
export interface CoinMarketCapApiEvidenceReceipt {
  readonly kind: "atlas.coinmarketcap-api-evidence-receipt";
  readonly schemaVersion: typeof COINMARKETCAP_API_EVIDENCE_RECEIPT_CONTRACT_VERSION;
  readonly mode: "MARKET_CONTEXT";
  readonly receiptId: string;
  readonly source: {
    readonly provider: "COINMARKETCAP";
    readonly access: CoinMarketCapMarketContext["source"]["access"];
    readonly evidenceProfile: CoinMarketCapMarketContext["source"]["evidenceProfile"];
    readonly endpoints: readonly string[];
    readonly responseStatusTimestamp: string;
  };
  readonly observation: {
    readonly sourceRetrievedAt: string;
    readonly deliveredAt: string;
    readonly deliveryState: CoinMarketCapMarketContext["cache"]["state"];
    readonly cacheExpiresAt: string;
  };
  readonly evidence: {
    readonly packetDigest: string;
    readonly factReferenceCount: number;
    readonly state: "REVIEWABLE_FACT_PACKET";
  };
  readonly credential: {
    readonly handling: "SERVER_ONLY_OR_NOT_CONFIGURED";
    readonly value: "NOT_EXPOSED";
  };
  readonly boundaries: {
    readonly historicalResearch: "NO_RETROSPECTIVE_RECONSTRUCTION";
    readonly review: "HUMAN_REQUIRED";
    readonly risk: "NOT_EVALUATED";
    readonly execution: "UNAVAILABLE";
  };
}

export function createCoinMarketCapApiEvidenceReceipt(
  context: CoinMarketCapMarketContext,
): CoinMarketCapApiEvidenceReceipt {
  return {
    kind: "atlas.coinmarketcap-api-evidence-receipt",
    schemaVersion: COINMARKETCAP_API_EVIDENCE_RECEIPT_CONTRACT_VERSION,
    mode: "MARKET_CONTEXT",
    receiptId: `coinmarketcap-evidence-${context.evidence.contentDigest.slice(0, 16)}`,
    source: {
      provider: context.source.provider,
      access: context.source.access,
      evidenceProfile: context.source.evidenceProfile,
      endpoints: context.source.endpoints,
      responseStatusTimestamp: context.source.responseStatusTimestamp,
    },
    observation: {
      sourceRetrievedAt: context.cache.sourceRetrievedAt,
      deliveredAt: context.cache.deliveredAt,
      deliveryState: context.cache.state,
      cacheExpiresAt: context.cache.expiresAt,
    },
    evidence: {
      packetDigest: context.evidence.contentDigest,
      factReferenceCount: context.evidence.facts.length,
      state: "REVIEWABLE_FACT_PACKET",
    },
    credential: {
      handling: "SERVER_ONLY_OR_NOT_CONFIGURED",
      value: "NOT_EXPOSED",
    },
    boundaries: {
      historicalResearch: "NO_RETROSPECTIVE_RECONSTRUCTION",
      review: "HUMAN_REQUIRED",
      risk: "NOT_EVALUATED",
      execution: "UNAVAILABLE",
    },
  };
}
