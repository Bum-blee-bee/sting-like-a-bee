import type { ContractVersion } from "./market-data.js";
import { assertIdentifier, assertUtcTimestamp } from "./market-data.js";

export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_INTAKE_MANIFEST_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CAPTURE_PROFILE_CONTRACT_VERSION =
  "v1" as const;
export const ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_ELIGIBILITY_REPORT_CONTRACT_VERSION =
  "v1" as const;

export type SourceBackedMultiProviderSourceProfileId =
  "HYPERLIQUID_SOL_USD_PERP" | "BITSTAMP_SOL_USD_SPOT";

export interface SourceBackedMultiProviderSourceProfile {
  readonly profileId: SourceBackedMultiProviderSourceProfileId;
  readonly provider: "HYPERLIQUID" | "BITSTAMP";
  readonly canonicalSymbol: "SOL-USD-PERP" | "SOL-USD-SPOT";
  readonly venueSymbol: "SOL" | "solusd";
  readonly marketType: "PERPETUAL" | "SPOT";
  readonly role: "PRIMARY_RESEARCH_SOURCE" | "SECONDARY_RESEARCH_SOURCE";
}

export interface AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-intake-manifest";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_INTAKE_MANIFEST_CONTRACT_VERSION;
  readonly manifestId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly strategy: {
    readonly strategyId: "atlas-core";
    readonly specificationVersion: "0.1";
  };
  readonly protocol: {
    readonly version: "0.4";
    readonly sourceIsolation: "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET";
    readonly primaryResearchSource: "HYPERLIQUID_SOL_USD_PERP";
    readonly sourceProfiles: readonly SourceBackedMultiProviderSourceProfile[];
  };
  readonly createdAt: string;
  readonly state: "OPEN_FOR_CAPTURE" | "CLOSED";
  readonly admissionRequirements: {
    readonly structureTimeframe: "15m";
    readonly allowedExecutionTimeframes: readonly ("1m" | "5m")[];
    readonly requireSealedStructureSnapshot: true;
    readonly requireSealedExecutionSnapshotWhenExecutionResponseExists: true;
    readonly requireHumanClosedBarFacts: true;
    readonly requireObservedTimestamp: true;
    readonly forbidChartScreenshots: true;
    readonly forbidTechnicalFixtures: true;
    readonly providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW";
    readonly correctionPolicy: "APPEND_ONLY_SUPERSESSION";
    readonly retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG";
  };
}

export interface AtlasStrategyResearchSourceBackedMultiProviderCaptureProfile {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-capture-profile";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CAPTURE_PROFILE_CONTRACT_VERSION;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly intake: {
    readonly manifestId: string;
    readonly datasetId: string;
    readonly datasetVersion: string;
  };
  readonly protocol: AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest["protocol"];
  readonly packet: {
    readonly provenance: "PUBLIC_CLOSED_BAR_SOURCE";
    readonly sourceIsolation: "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET";
    readonly requiredSnapshots: {
      readonly structure: "15m";
      readonly executionWhenObserved: readonly ("1m" | "5m")[];
      readonly integrityAlgorithm: "SHA-256";
    };
    readonly humanFactReviewRequired: true;
    readonly correctionPolicy: "APPEND_ONLY_SUPERSESSION";
  };
  readonly corpus: {
    readonly providerStratification: "REQUIRED_BEFORE_CORPUS_REVIEW";
    readonly crossProviderAggregation: "NOT_PERMITTED";
  };
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

export type SourceBackedMultiProviderEligibilityIssueCode =
  "UNSUPPORTED_SOURCE_INSTRUMENT" | "ASSESSMENT_TIME_PREMATURE";

/**
 * A technical source-scope report. It never recognizes a strategy setup or
 * a fact as correct; it only states whether a verified review packet belongs
 * to one of the frozen v0.4 provider strata.
 */
export interface AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport {
  readonly kind: "atlas.strategy-research-source-backed-multi-provider-eligibility-report";
  readonly schemaVersion: typeof ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_ELIGIBILITY_REPORT_CONTRACT_VERSION;
  readonly manifestId: string;
  readonly source: "FOUNDER_EVIDENCE";
  readonly mode: "RESEARCH";
  readonly sourceReviewPacketId: string;
  readonly correlationId: string;
  readonly observedAt: string;
  readonly assessedAt: string;
  readonly sourceScope: {
    readonly canonicalSymbol: string;
    readonly provider: string;
    readonly venueSymbol: string;
    readonly marketType: string;
    readonly sourceProfileId?: SourceBackedMultiProviderSourceProfileId;
  };
  readonly state:
    "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE" | "REQUIRES_SCOPE_CORRECTION";
  readonly issues: readonly SourceBackedMultiProviderEligibilityIssueCode[];
  readonly research: ResearchOnlyBoundary["research"];
  readonly risk: ResearchOnlyBoundary["risk"];
  readonly execution: ResearchOnlyBoundary["execution"];
}

type ResearchOnlyBoundary = {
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
};

export function createAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest(
  input: AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest,
): AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest {
  assertAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedMultiProviderCaptureProfile(
  input: AtlasStrategyResearchSourceBackedMultiProviderCaptureProfile,
): AtlasStrategyResearchSourceBackedMultiProviderCaptureProfile {
  assertAtlasStrategyResearchSourceBackedMultiProviderCaptureProfile(input);
  return input;
}

export function createAtlasStrategyResearchSourceBackedMultiProviderEligibilityReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport,
): AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport {
  assertAtlasStrategyResearchSourceBackedMultiProviderEligibilityReport(input);
  return input;
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderIntakeManifest(
  input: AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-multi-provider-intake-manifest"
  ) {
    throw new Error(
      "Source-backed multi-provider intake manifest kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_INTAKE_MANIFEST_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider intake manifest version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.manifestId, "manifestId");
  assertIdentifier(input.datasetId, "datasetId");
  assertIdentifier(input.datasetVersion, "datasetVersion");
  assertUtcTimestamp(input.createdAt, "createdAt");
  if (input.state !== "OPEN_FOR_CAPTURE" && input.state !== "CLOSED") {
    throw new Error("Unsupported source-backed multi-provider intake state.");
  }
  assertProtocol(input.protocol);
  assertAdmissionRequirements(input.admissionRequirements);
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderCaptureProfile(
  input: AtlasStrategyResearchSourceBackedMultiProviderCaptureProfile,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-multi-provider-capture-profile"
  ) {
    throw new Error(
      "Source-backed multi-provider capture profile kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_CAPTURE_PROFILE_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider capture profile version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.intake.manifestId, "intake.manifestId");
  assertIdentifier(input.intake.datasetId, "intake.datasetId");
  assertIdentifier(input.intake.datasetVersion, "intake.datasetVersion");
  assertProtocol(input.protocol);
  if (
    input.packet.provenance !== "PUBLIC_CLOSED_BAR_SOURCE" ||
    input.packet.sourceIsolation !== "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET" ||
    input.packet.requiredSnapshots.structure !== "15m" ||
    !hasAllowedExecutionTimeframes(
      input.packet.requiredSnapshots.executionWhenObserved,
    ) ||
    input.packet.requiredSnapshots.integrityAlgorithm !== "SHA-256" ||
    !input.packet.humanFactReviewRequired ||
    input.packet.correctionPolicy !== "APPEND_ONLY_SUPERSESSION"
  ) {
    throw new Error(
      "Source-backed multi-provider capture profile packet requirements are invalid.",
    );
  }
  if (
    input.corpus.providerStratification !== "REQUIRED_BEFORE_CORPUS_REVIEW" ||
    input.corpus.crossProviderAggregation !== "NOT_PERMITTED"
  ) {
    throw new Error("Source-backed multi-provider corpus boundary is invalid.");
  }
  assertResearchOnlyBoundary(input);
}

export function assertAtlasStrategyResearchSourceBackedMultiProviderEligibilityReport(
  input: AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport,
): void {
  if (
    input.kind !==
    "atlas.strategy-research-source-backed-multi-provider-eligibility-report"
  ) {
    throw new Error(
      "Source-backed multi-provider eligibility report kind is invalid.",
    );
  }
  if (
    input.schemaVersion !==
    ATLAS_STRATEGY_RESEARCH_SOURCE_BACKED_MULTI_PROVIDER_ELIGIBILITY_REPORT_CONTRACT_VERSION
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider eligibility report version.",
    );
  }
  assertFounderResearchIdentity(input);
  assertIdentifier(input.manifestId, "manifestId");
  assertIdentifier(input.sourceReviewPacketId, "sourceReviewPacketId");
  assertIdentifier(input.correlationId, "correlationId");
  assertUtcTimestamp(input.observedAt, "observedAt");
  assertUtcTimestamp(input.assessedAt, "assessedAt");
  assertSourceScope(input.sourceScope);
  assertResearchOnlyBoundary(input);

  const issues = new Set(input.issues);
  if (issues.size !== input.issues.length) {
    throw new Error(
      "Source-backed multi-provider eligibility issues must be unique.",
    );
  }
  for (const issue of input.issues) {
    if (
      issue !== "UNSUPPORTED_SOURCE_INSTRUMENT" &&
      issue !== "ASSESSMENT_TIME_PREMATURE"
    ) {
      throw new Error(
        "Unsupported source-backed multi-provider eligibility issue.",
      );
    }
  }
  if (input.state === "ELIGIBLE_FOR_HUMAN_FACT_CAPTURE") {
    if (
      input.issues.length !== 0 ||
      input.sourceScope.sourceProfileId === undefined
    ) {
      throw new Error(
        "Eligible multi-provider source scope must be complete and issue-free.",
      );
    }
    return;
  }
  if (
    input.state !== "REQUIRES_SCOPE_CORRECTION" ||
    input.issues.length === 0
  ) {
    throw new Error("Multi-provider source scope correction state is invalid.");
  }
}

function assertProtocol(
  protocol: AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest["protocol"],
): void {
  if (
    protocol.version !== "0.4" ||
    protocol.sourceIsolation !== "ONE_PROVIDER_AND_INSTRUMENT_PER_PACKET" ||
    protocol.primaryResearchSource !== "HYPERLIQUID_SOL_USD_PERP"
  ) {
    throw new Error("Source-backed multi-provider intake protocol is invalid.");
  }
  if (protocol.sourceProfiles.length !== 2) {
    throw new Error(
      "Source-backed multi-provider intake must declare exactly two source profiles.",
    );
  }
  const profiles = new Set(
    protocol.sourceProfiles.map((profile) => profile.profileId),
  );
  if (
    profiles.size !== 2 ||
    !profiles.has("HYPERLIQUID_SOL_USD_PERP") ||
    !profiles.has("BITSTAMP_SOL_USD_SPOT")
  ) {
    throw new Error(
      "Source-backed multi-provider source profiles are incomplete or duplicated.",
    );
  }
  for (const profile of protocol.sourceProfiles) {
    assertSourceProfile(profile);
  }
}

function assertSourceProfile(
  profile: SourceBackedMultiProviderSourceProfile,
): void {
  const expected =
    profile.profileId === "HYPERLIQUID_SOL_USD_PERP"
      ? {
          provider: "HYPERLIQUID",
          canonicalSymbol: "SOL-USD-PERP",
          venueSymbol: "SOL",
          marketType: "PERPETUAL",
          role: "PRIMARY_RESEARCH_SOURCE",
        }
      : {
          provider: "BITSTAMP",
          canonicalSymbol: "SOL-USD-SPOT",
          venueSymbol: "solusd",
          marketType: "SPOT",
          role: "SECONDARY_RESEARCH_SOURCE",
        };
  if (
    profile.provider !== expected.provider ||
    profile.canonicalSymbol !== expected.canonicalSymbol ||
    profile.venueSymbol !== expected.venueSymbol ||
    profile.marketType !== expected.marketType ||
    profile.role !== expected.role
  ) {
    throw new Error(
      "Source-backed multi-provider source profile mapping is invalid.",
    );
  }
}

function assertAdmissionRequirements(
  requirements: AtlasStrategyResearchSourceBackedMultiProviderIntakeManifest["admissionRequirements"],
): void {
  if (
    requirements.structureTimeframe !== "15m" ||
    !hasAllowedExecutionTimeframes(requirements.allowedExecutionTimeframes) ||
    !requirements.requireSealedStructureSnapshot ||
    !requirements.requireSealedExecutionSnapshotWhenExecutionResponseExists ||
    !requirements.requireHumanClosedBarFacts ||
    !requirements.requireObservedTimestamp ||
    !requirements.forbidChartScreenshots ||
    !requirements.forbidTechnicalFixtures ||
    requirements.providerStratification !== "REQUIRED_BEFORE_CORPUS_REVIEW" ||
    requirements.correctionPolicy !== "APPEND_ONLY_SUPERSESSION" ||
    requirements.retentionModel !== "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG"
  ) {
    throw new Error(
      "Source-backed multi-provider intake requirements are invalid.",
    );
  }
}

function assertSourceScope(
  sourceScope: AtlasStrategyResearchSourceBackedMultiProviderEligibilityReport["sourceScope"],
): void {
  assertIdentifier(sourceScope.canonicalSymbol, "sourceScope.canonicalSymbol");
  assertIdentifier(sourceScope.provider, "sourceScope.provider");
  assertIdentifier(sourceScope.venueSymbol, "sourceScope.venueSymbol");
  assertIdentifier(sourceScope.marketType, "sourceScope.marketType");
  if (
    sourceScope.sourceProfileId !== undefined &&
    sourceScope.sourceProfileId !== "HYPERLIQUID_SOL_USD_PERP" &&
    sourceScope.sourceProfileId !== "BITSTAMP_SOL_USD_SPOT"
  ) {
    throw new Error(
      "Unsupported source-backed multi-provider source profile ID.",
    );
  }
}

function assertFounderResearchIdentity(input: {
  readonly source: string;
  readonly mode: string;
}): void {
  if (input.source !== "FOUNDER_EVIDENCE" || input.mode !== "RESEARCH") {
    throw new Error(
      "Source-backed multi-provider objects are restricted to FOUNDER_EVIDENCE research.",
    );
  }
}

function assertResearchOnlyBoundary(input: ResearchOnlyBoundary): void {
  if (
    input.research.status !== "NOT_VALIDATED" ||
    input.risk.status !== "NOT_EVALUATED" ||
    input.execution.status !== "UNAVAILABLE"
  ) {
    throw new Error(
      "Source-backed multi-provider operational boundary is invalid.",
    );
  }
  assertIdentifier(input.research.reason, "research.reason");
  assertIdentifier(input.risk.reason, "risk.reason");
  assertIdentifier(input.execution.reason, "execution.reason");
}

function hasAllowedExecutionTimeframes(
  values: readonly ("1m" | "5m")[],
): boolean {
  return values.length === 2 && values.includes("1m") && values.includes("5m");
}
