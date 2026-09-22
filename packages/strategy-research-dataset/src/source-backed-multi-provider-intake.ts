import {
  createAtlasStrategyResearchSourceBackedMultiProviderCaptureProfile,
  createAtlasStrategyResearchSourceBackedMultiProviderEligibilityReport,
  createAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest,
  type AtlasResearchSourceBackedReviewPacket,
  type AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport,
  type SourceBackedMultiProviderSourceProfile,
} from "@atlas/contracts";
import { assertSourceBackedReviewPacketIntegrity } from "@atlas/research-source-backed-review";

export const SOURCE_BACKED_MULTI_PROVIDER_TATTOO_INTAKE_MANIFEST_ID =
  "atlas-core-tattoo-founder-source-backed-multi-provider-v0-4" as const;
export const SOURCE_BACKED_MULTI_PROVIDER_TATTOO_DATASET_ID =
  "atlas-core-tattoo-founder-source-backed-multi-provider-v0-4" as const;
export const SOURCE_BACKED_MULTI_PROVIDER_TATTOO_DATASET_VERSION =
  "0.4.0" as const;

const sourceProfiles: readonly SourceBackedMultiProviderSourceProfile[] = [
  {
    profileId: "HYPERLIQUID_SOL_USD_PERP",
    provider: "HYPERLIQUID",
    canonicalSymbol: "SOL-USD-PERP",
    venueSymbol: "SOL",
    marketType: "PERPETUAL",
    role: "PRIMARY_RESEARCH_SOURCE",
  },
  {
    profileId: "BITSTAMP_SOL_USD_SPOT",
    provider: "BITSTAMP",
    canonicalSymbol: "SOL-USD-SPOT",
    venueSymbol: "solusd",
    marketType: "SPOT",
    role: "SECONDARY_RESEARCH_SOURCE",
  },
] as const;

/**
 * Creates the independent v0.4 source-backed intake boundary. It intentionally
 * leaves v0.3 untouched: each future packet must belong to exactly one frozen
 * provider/instrument stratum, and a corpus must not aggregate strata.
 */
export function createSourceBackedMultiProviderIntakeManifest() {
  return createAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest({
    kind: "atlas.strategy-research-source-backed-multi-provider-intake-manifest",
    schemaVersion: "v1",
    manifestId: SOURCE_BACKED_MULTI_PROVIDER_TATTOO_INTAKE_MANIFEST_ID,
    datasetId: SOURCE_BACKED_MULTI_PROVIDER_TATTOO_DATASET_ID,
    datasetVersion: SOURCE_BACKED_MULTI_PROVIDER_TATTOO_DATASET_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    strategy: { strategyId: "atlas-core", specificationVersion: "0.1" },
    protocol: {
      version: "0.4",
      sourceIsolation: "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET",
      primaryResearchSource: "HYPERLIQUID_SOL_USD_PERP",
      sourceProfiles,
    },
    createdAt: "2026-08-31T11:00:00.000Z",
    state: "OPEN_FOR_CAPTURE",
    admissionRequirements: {
      structureTimeframe: "15m",
      allowedExecutionTimeframes: ["1m", "5m"],
      requireSealedStructureSnapshot: true,
      requireSealedExecutionSnapshotWhenExecutionResponseExists: true,
      requireHumanClosedBarFacts: true,
      requireObservedTimestamp: true,
      forbidChartScreenshots: true,
      forbidTechnicalFixtures: true,
      providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW",
      correctionPolicy: "APPEND_ONLY_SUPERSESSION",
      retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG",
    },
  });
}

/** Publishes source, isolation, and corpus safeguards only; it contains no market data or founder facts. */
export function createSourceBackedMultiProviderCaptureProfile() {
  const manifest = createSourceBackedMultiProviderIntakeManifest();
  return createAtlasStrategyResearchSourceBackedMultiProviderCaptureProfile({
    kind: "atlas.strategy-research-source-backed-multi-provider-capture-profile",
    schemaVersion: "v1",
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    intake: {
      manifestId: manifest.manifestId,
      datasetId: manifest.datasetId,
      datasetVersion: manifest.datasetVersion,
    },
    protocol: manifest.protocol,
    packet: {
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
      sourceIsolation: "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET",
      requiredSnapshots: {
        structure: "15m",
        executionWhenObserved: ["1m", "5m"],
        integrityAlgorithm: "SHA-256",
      },
      humanFactReviewRequired: true,
      correctionPolicy: "APPEND_ONLY_SUPERSESSION",
    },
    corpus: {
      providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW",
      crossProviderAggregation: "NOT_PERMITTED",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Source-scope eligibility does not validate a Tattoo hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Source-scope eligibility cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Source-scope eligibility cannot create execution authority.",
    },
  });
}

/**
 * Verifies the existing sealed source-review packet, then reports only whether
 * its single source scope belongs to a frozen v0.4 stratum. It does not infer
 * structure, EMA context, facts, a review outcome, risk, or execution.
 */
export function assessSourceBackedMultiProviderReviewEligibility(input: {
  readonly sourceReviewPacket: AtlasResearchSourceBackedReviewPacket;
  readonly assessedAt: string;
}): AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport {
  assertSourceBackedReviewPacketIntegrity(input.sourceReviewPacket);
  const manifest = createSourceBackedMultiProviderIntakeManifest();
  const packet = input.sourceReviewPacket;
  const instrument = packet.snapshots.structure.query.instrument;
  const sourceProfile = sourceProfiles.find(
    (profile) =>
      profile.provider === instrument.venue &&
      profile.canonicalSymbol === instrument.canonicalSymbol &&
      profile.venueSymbol === instrument.venueSymbol &&
      profile.marketType === instrument.marketType,
  );
  const issues = [
    ...(sourceProfile === undefined
      ? (["UNSUPPORTED_SOURCE_INSTRUMENT"] as const)
      : []),
    ...(Date.parse(input.assessedAt) < Date.parse(packet.preparedAt)
      ? (["ASSESSMENT_TIME_PREMATURE"] as const)
      : []),
  ];
  const eligible = issues.length === 0;

  return createAtlasStrategyResearchSourceBackedMultiProviderEligibilityReport({
    kind: "atlas.strategy-research-source-backed-multi-provider-eligibility-report",
    schemaVersion: "v1",
    manifestId: manifest.manifestId,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    sourceReviewPacketId: packet.packetId,
    correlationId: packet.correlationId,
    observedAt: packet.observedAt,
    assessedAt: input.assessedAt,
    sourceScope: {
      canonicalSymbol: instrument.canonicalSymbol,
      provider: instrument.venue,
      venueSymbol: instrument.venueSymbol,
      marketType: instrument.marketType,
      ...(sourceProfile === undefined
        ? {}
        : { sourceProfileId: sourceProfile.profileId }),
    },
    state: eligible
      ? "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE"
      : "REQUIRES_SCOPE_CORRECTION",
    issues,
    research: {
      status: "NOT_VALIDATED",
      reason: "Source-scope eligibility does not validate a Tattoo hypothesis.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Source-scope eligibility cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Source-scope eligibility cannot create execution authority.",
    },
  });
}
