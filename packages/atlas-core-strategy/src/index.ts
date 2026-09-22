import { createHash } from "node:crypto";

import {
  ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
  ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
  ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
  createAtlasCoreAvwapContextAssessment,
  createAtlasCoreAvwapContextInput,
  createAtlasCoreEmaCloudContextAssessment,
  createAtlasCoreEmaCloudContextInput,
  createAtlasCoreResearchContextAnnotation,
  createAtlasCoreResearchContextAnnotationInput,
  createAtlasCoreResearchContextAssembly,
  createAtlasCoreResearchContextAssemblyInput,
  createAtlasCoreRangeRejectionAssessment,
  createAtlasCoreRangeRejectionInput,
  createAtlasCoreStochRsiContextAssessment,
  createAtlasCoreStochRsiContextInput,
  createAtlasStrategyResearchHypothesisCatalogue,
  createAtlasCoreTattooRuleAssessment,
  createAtlasCoreTattooRuleInput,
  type AtlasStrategyResearchHypothesisCatalogue,
  type AtlasCoreAvwapContextAssessment,
  type AtlasCoreAvwapContextInput,
  type AtlasCoreAvwapContextDisposition,
  type AtlasCoreAvwapRelation,
  type AtlasCoreCloudCloseRelation,
  type AtlasCoreEmaCloudContextAssessment,
  type AtlasCoreEmaCloudContextDisposition,
  type AtlasCoreEmaCloudContextInput,
  type AtlasCoreEmaRelativePosition,
  type AtlasCoreResearchContextAnnotation,
  type AtlasCoreResearchContextAnnotationInput,
  type AtlasCoreResearchContextAssembly,
  type AtlasCoreResearchContextAssemblyDisposition,
  type AtlasCoreResearchContextAssemblyInput,
  type AtlasCoreRangeCloseRelation,
  type AtlasCoreRangeRejectionAssessment,
  type AtlasCoreRangeRejectionInput,
  type AtlasCoreRangeRejectionDisposition,
  type AtlasCoreStochRsiContextAssessment,
  type AtlasCoreStochRsiContextDisposition,
  type AtlasCoreStochRsiContextInput,
  type AtlasCoreStochRsiCross,
  type AtlasCoreStochRsiRelation,
  type AtlasCoreStochRsiZone,
  type AtlasCoreTattooDisposition,
  type AtlasCoreTattooRuleAssessment,
  type AtlasCoreTattooRuleInput,
} from "@atlas/contracts";

/**
 * The governed research portfolio for Atlas Core. This catalogue is a
 * discovery map only: each hypothesis stays independently versioned and can
 * be captured or rejected without changing the strategy-agnostic platform.
 */
export function createAtlasCoreStrategyResearchHypothesisCatalogue(): AtlasStrategyResearchHypothesisCatalogue {
  return createAtlasStrategyResearchHypothesisCatalogue({
    kind: "atlas.strategy-research-hypothesis-catalogue",
    schemaVersion:
      ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
    catalogueId: "atlas-core-strategy-research-hypotheses",
    catalogueVersion: "0.1",
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    publishedAt: "2026-08-13T10:30:00.000Z",
    hypotheses: [
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-tattoo-long",
        hypothesisVersion: "0.1",
        name: "Tattoo Long: reclaimed downside sweep with a confirmed higher low",
        category: "SETUP_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "LONG",
          structuralTimeframes: ["15m"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: [
            "MARKET_STRUCTURE",
            "LEVEL_INTERACTION",
            "CLOSED_BAR_CONFIRMATION",
            "MULTI_TIMEFRAME_CONTEXT",
          ],
          documentationReferences: [
            "docs/ATLAS_CORE_TATTOO_SETUP.md",
            "docs/ATLAS_CORE_TATTOO_RULE_V0_1.md",
            "docs/ATLAS_CORE_TATTOO_RESEARCH_PROTOCOL_V0_1.md",
          ],
        },
        operationalBoundary: {
          role: "SETUP_CANDIDATE_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Tattoo Long is captured as a reproducible research hypothesis, not a validated strategy.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-tattoo-short",
        hypothesisVersion: "0.1",
        name: "Tattoo Short: rejected upside sweep with a confirmed lower high",
        category: "SETUP_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "SHORT",
          structuralTimeframes: ["15m"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: [
            "MARKET_STRUCTURE",
            "LEVEL_INTERACTION",
            "CLOSED_BAR_CONFIRMATION",
            "MULTI_TIMEFRAME_CONTEXT",
          ],
          documentationReferences: [
            "docs/ATLAS_CORE_TATTOO_SETUP.md",
            "docs/ATLAS_CORE_TATTOO_RULE_V0_1.md",
            "docs/ATLAS_CORE_TATTOO_RESEARCH_PROTOCOL_V0_1.md",
          ],
        },
        operationalBoundary: {
          role: "SETUP_CANDIDATE_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Tattoo Short is captured as a reproducible research hypothesis, not a validated strategy.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-range-rejection",
        hypothesisVersion: "0.1",
        name: "Range rejection at a confirmed support or resistance zone",
        category: "SETUP_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "BIDIRECTIONAL",
          structuralTimeframes: ["15m"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: [
            "MARKET_STRUCTURE",
            "LEVEL_INTERACTION",
            "CLOSED_BAR_CONFIRMATION",
            "MULTI_TIMEFRAME_CONTEXT",
          ],
          documentationReferences: [
            "docs/ATLAS_CORE_RANGE_REJECTION_PROTOCOL_V0_1.md",
            "docs/ATLAS_CORE_STRATEGY_RESEARCH_CATALOGUE.md",
          ],
        },
        operationalBoundary: {
          role: "SETUP_CANDIDATE_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Two-reference range observations are capture-ready research facts, not a validated standalone strategy.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-ema-cloud-context",
        hypothesisVersion: "0.1",
        name: "EMA and cloud alignment as a directional context filter",
        category: "CONTEXT_FILTER_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "BIDIRECTIONAL",
          structuralTimeframes: ["15m"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: ["EMA_CONTEXT"],
          documentationReferences: [
            "docs/ATLAS_CORE_STRATEGY_SPECIFICATION.md#approved-observation-model",
            "docs/ATLAS_CORE_TATTOO_SETUP.md",
            "docs/ATLAS_CORE_EMA_CLOUD_CONTEXT_PROTOCOL_V0_1.md",
          ],
        },
        operationalBoundary: {
          role: "CONTEXT_FILTER_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "EMA and cloud observations remain contextual evidence and cannot stand alone as a rule.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-anchored-vwap-context",
        hypothesisVersion: "0.1",
        name: "Anchored VWAP reclaim or rejection as contextual evidence",
        category: "CONTEXT_FILTER_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "BIDIRECTIONAL",
          structuralTimeframes: ["15m", "30m", "1h"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: [
            "ANCHORED_VWAP_CONTEXT",
            "LEVEL_INTERACTION",
            "CLOSED_BAR_CONFIRMATION",
          ],
          documentationReferences: [
            "docs/ATLAS_CORE_STRATEGY_SPECIFICATION.md#anchored-volume-research",
            "docs/ATLAS_CORE_AVWAP_CONTEXT_PROTOCOL_V0_1.md",
            "docs/pine/README.md",
          ],
        },
        operationalBoundary: {
          role: "CONTEXT_FILTER_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Daily HLC3 AVWAP closed-bar context is capture-ready, but remains an unvalidated context observation rather than a standalone rule.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-stoch-rsi-context",
        hypothesisVersion: "0.1",
        name: "Stoch RSI timing as a supporting or contradicting context filter",
        category: "CONTEXT_FILTER_CANDIDATE",
        stage: "EVIDENCE_CAPTURE",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "BIDIRECTIONAL",
          structuralTimeframes: ["15m"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: ["MOMENTUM_CONTEXT", "MULTI_TIMEFRAME_CONTEXT"],
          documentationReferences: [
            "docs/ATLAS_CORE_STRATEGY_SPECIFICATION.md#what-is-deliberately-not-a-rule-yet",
            "docs/ATLAS_CORE_TATTOO_SETUP.md",
            "docs/ATLAS_CORE_STOCH_RSI_CONTEXT_PROTOCOL_V0_1.md",
          ],
        },
        operationalBoundary: {
          role: "CONTEXT_FILTER_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Stoch RSI is recorded as timing context; it is not an independent trigger.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
      {
        kind: "atlas.strategy-research-hypothesis",
        schemaVersion:
          ATLAS_STRATEGY_RESEARCH_HYPOTHESIS_CATALOGUE_CONTRACT_VERSION,
        hypothesisId: "atlas-core-wyckoff-annotation",
        hypothesisVersion: "0.1",
        name: "Wyckoff accumulation or distribution annotation",
        category: "DISCRETIONARY_ANNOTATION",
        stage: "DOCUMENTED",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        documentedAt: "2026-08-13T10:30:00.000Z",
        scope: {
          direction: "NOT_DIRECTIONAL",
          structuralTimeframes: ["15m", "30m", "1h"],
          executionTimeframes: ["1m", "5m"],
        },
        evidence: {
          requiredFamilies: ["DISCRETIONARY_MARKET_ANNOTATION"],
          documentationReferences: [
            "docs/ATLAS_CORE_STRATEGY_SPECIFICATION.md#what-is-deliberately-not-a-rule-yet",
          ],
        },
        operationalBoundary: {
          role: "ANNOTATION_ONLY",
          canCreateDecisionEvidence: false,
          canApproveRisk: false,
          canCreateExecutionInstruction: false,
        },
        research: {
          status: "NOT_VALIDATED",
          reason:
            "Wyckoff labels remain explicit discretionary annotations until a separate objective vocabulary is approved.",
        },
        risk: {
          status: "NOT_EVALUATED",
          reason: "Hypothesis catalogue entries cannot approve risk.",
        },
        execution: {
          status: "UNAVAILABLE",
          reason:
            "Hypothesis catalogue entries cannot create execution authority.",
        },
      },
    ],
    research: {
      status: "NOT_VALIDATED",
      reason:
        "The catalogue records research candidates and does not establish strategy performance or validity.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "The catalogue cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "The catalogue cannot enable execution.",
    },
  });
}

/**
 * Deterministic Tattoo Rule v0.1 evaluation.
 *
 * It only evaluates normalized, closed-bar research facts. It does not obtain
 * market data, identify pivots, size risk, predict outcomes, or create orders.
 */
export function evaluateAtlasCoreTattooRule(input: {
  readonly ruleInput: AtlasCoreTattooRuleInput;
  readonly producedAt: string;
}): AtlasCoreTattooRuleAssessment {
  const ruleInput = createAtlasCoreTattooRuleInput(input.ruleInput);
  const classification = classifyTattooRule(ruleInput);

  return createAtlasCoreTattooRuleAssessment({
    kind: "atlas-core.tattoo-rule-assessment",
    schemaVersion: ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
    assessmentId: `tattoo-assessment-${ruleInput.evaluationId}`,
    correlationId: ruleInput.correlationId,
    causationEvaluationId: ruleInput.evaluationId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    rule: {
      ruleId: "atlas-core-tattoo",
      ruleVersion: "0.1",
      direction: ruleInput.direction,
    },
    disposition: classification.disposition,
    rationale: classification.rationale,
    risk: {
      status: "NOT_EVALUATED",
      reason:
        "Risk Engine approval is outside Tattoo Rule v0.1 research evaluation.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Tattoo Rule v0.1 creates no executable instruction in RESEARCH mode.",
    },
  });
}

/**
 * Deterministic Daily AVWAP Context v0.1 classification.
 *
 * It reduces a closed 15-minute bar to a reproducible position relative to
 * the Day-anchored HLC3 AVWAP. It deliberately creates neither a directional
 * setup nor a decision, risk, or execution artifact.
 */
export function evaluateAtlasCoreAvwapContext(input: {
  readonly contextInput: AtlasCoreAvwapContextInput;
  readonly producedAt: string;
}): AtlasCoreAvwapContextAssessment {
  const contextInput = createAtlasCoreAvwapContextInput(input.contextInput);
  const classification = classifyAvwapContext(contextInput);

  return createAtlasCoreAvwapContextAssessment({
    kind: "atlas-core.avwap-context-assessment",
    schemaVersion: ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
    assessmentId: `avwap-context-assessment-${contextInput.observationId}`,
    correlationId: contextInput.correlationId,
    causationObservationId: contextInput.observationId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    configuration: contextInput.configuration,
    observation: classification.observation,
    disposition: classification.disposition,
    rationale: classification.rationale,
    operationalBoundary: {
      role: "CONTEXT_OBSERVATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Daily HLC3 AVWAP is recorded as a contextual observation; it has not validated a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "AVWAP context observation cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "AVWAP context observation cannot create execution authority.",
    },
  });
}

/**
 * Deterministic EMA/Cloud Context v0.1 classification.
 *
 * It preserves the visual EMA 5/13/50/200 and symmetric 50-cloud relations
 * for a closed 15-minute bar. It remains context only: no setup, decision,
 * risk approval, or execution artifact is created here.
 */
export function evaluateAtlasCoreEmaCloudContext(input: {
  readonly contextInput: AtlasCoreEmaCloudContextInput;
  readonly producedAt: string;
}): AtlasCoreEmaCloudContextAssessment {
  const contextInput = createAtlasCoreEmaCloudContextInput(input.contextInput);
  const classification = classifyEmaCloudContext(contextInput);

  return createAtlasCoreEmaCloudContextAssessment({
    kind: "atlas-core.ema-cloud-context-assessment",
    schemaVersion: ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
    assessmentId: `ema-cloud-context-assessment-${contextInput.observationId}`,
    correlationId: contextInput.correlationId,
    causationObservationId: contextInput.observationId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    configuration: contextInput.configuration,
    observation: classification.observation,
    disposition: classification.disposition,
    rationale: classification.rationale,
    operationalBoundary: {
      role: "CONTEXT_OBSERVATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "EMA and cloud relations are contextual research observations; they have not validated a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "EMA/cloud context observations cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "EMA/cloud context observations cannot create execution authority.",
    },
  });
}

/**
 * Deterministic Stoch RSI Context v0.1 classification.
 *
 * It records K/D zones, their relation, and a closed-bar cross when a prior
 * closed K/D pair was supplied. It remains a timing observation only and does
 * not establish a setup, direction, decision, risk approval, or execution.
 */
export function evaluateAtlasCoreStochRsiContext(input: {
  readonly contextInput: AtlasCoreStochRsiContextInput;
  readonly producedAt: string;
}): AtlasCoreStochRsiContextAssessment {
  const contextInput = createAtlasCoreStochRsiContextInput(input.contextInput);
  const classification = classifyStochRsiContext(contextInput);

  return createAtlasCoreStochRsiContextAssessment({
    kind: "atlas-core.stoch-rsi-context-assessment",
    schemaVersion: ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
    assessmentId: `stoch-rsi-context-assessment-${contextInput.observationId}`,
    correlationId: contextInput.correlationId,
    causationObservationId: contextInput.observationId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    configuration: contextInput.configuration,
    observation: classification.observation,
    disposition: classification.disposition,
    rationale: classification.rationale,
    operationalBoundary: {
      role: "CONTEXT_OBSERVATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Stoch RSI values are contextual research observations; they have not validated a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Stoch RSI context observations cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason:
        "Stoch RSI context observations cannot create execution authority.",
    },
  });
}

/**
 * Creates a traceable, completeness-only assembly of independently evaluated
 * Atlas Core contexts. It deliberately does not read, score, or reconcile the
 * linked context classifications: that interpretation remains a later,
 * separately governed research-review concern.
 */
export function assembleAtlasCoreResearchContexts(input: {
  readonly assemblyInput: AtlasCoreResearchContextAssemblyInput;
  readonly producedAt: string;
}): AtlasCoreResearchContextAssembly {
  const assemblyInput = createAtlasCoreResearchContextAssemblyInput(
    input.assemblyInput,
  );
  const referenceByFamily = new Map(
    assemblyInput.contextReferences.map((reference) => [
      reference.family,
      reference,
    ]),
  );
  const availableRequiredFamilies =
    assemblyInput.configuration.requiredContextFamilies.filter(
      (family) => referenceByFamily.get(family)?.availability === "AVAILABLE",
    );
  const awaitingRequiredFamilies =
    assemblyInput.configuration.requiredContextFamilies.filter(
      (family) => referenceByFamily.get(family)?.availability !== "AVAILABLE",
    );
  const disposition: AtlasCoreResearchContextAssemblyDisposition =
    awaitingRequiredFamilies.length === 0
      ? "COMPLETE_FOR_RESEARCH_REVIEW"
      : "AWAITING_CONTEXT";

  return createAtlasCoreResearchContextAssembly({
    kind: "atlas-core.research-context-assembly",
    schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
    assemblyId: assemblyInput.assemblyId,
    correlationId: assemblyInput.correlationId,
    causationContextSnapshotId: assemblyInput.causationContextSnapshotId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    configuration: assemblyInput.configuration,
    subject: assemblyInput.subject,
    contextReferences: assemblyInput.contextReferences,
    coverage: {
      availableRequiredFamilies,
      awaitingRequiredFamilies,
    },
    disposition,
    rationale: [
      "The assembly preserves context reference availability without interpreting any source classification.",
      `${availableRequiredFamilies.length} of ${assemblyInput.configuration.requiredContextFamilies.length} required context families are available.`,
    ],
    operationalBoundary: {
      role: "CONTEXT_ASSEMBLY_ONLY",
      canCreateDecisionEvidence: false,
      canCreateResearchVerdict: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Context completeness cannot validate the Tattoo strategy or any research conclusion.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Context assembly cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Context assembly cannot create execution authority.",
    },
  });
}

/**
 * Produces the fixed SHA-256 identity used to bind a human annotation to the
 * exact multi-context assembly that was reviewed. The digest is provenance,
 * not a score or a strategy result.
 */
export function createAtlasCoreResearchContextAssemblyDigest(
  assembly: AtlasCoreResearchContextAssembly,
): string {
  return createHash("sha256")
    .update(JSON.stringify(canonicalizeForDigest(assembly)))
    .digest("hex");
}

/**
 * Records a human-governed, fact-only annotation for one exact complete
 * context assembly. The function validates identity and time-frame provenance
 * but intentionally cannot interpret context content or create a verdict.
 */
export function annotateAtlasCoreResearchContextAssembly(input: {
  readonly assembly: AtlasCoreResearchContextAssembly;
  readonly annotationInput: AtlasCoreResearchContextAnnotationInput;
}): AtlasCoreResearchContextAnnotation {
  const assembly = createAtlasCoreResearchContextAssembly(input.assembly);
  const annotationInput = createAtlasCoreResearchContextAnnotationInput(
    input.annotationInput,
  );
  const frozenAssembly = annotationInput.frozenAssembly;

  if (
    frozenAssembly.assemblyId !== assembly.assemblyId ||
    frozenAssembly.causationContextSnapshotId !==
      assembly.causationContextSnapshotId ||
    frozenAssembly.producedAt !== assembly.producedAt ||
    frozenAssembly.disposition !== assembly.disposition ||
    frozenAssembly.subject.researchRecordId !==
      assembly.subject.researchRecordId ||
    frozenAssembly.subject.assessmentId !== assembly.subject.assessmentId ||
    frozenAssembly.subject.structuralInterval !==
      assembly.subject.structuralInterval
  ) {
    throw new Error(
      "Research context annotation frozen assembly identity must match the supplied assembly.",
    );
  }
  if (
    frozenAssembly.contentDigest !==
    createAtlasCoreResearchContextAssemblyDigest(assembly)
  ) {
    throw new Error(
      "Research context annotation frozen assembly digest must match the supplied assembly.",
    );
  }

  const referencesByFamily = new Map(
    assembly.contextReferences.map((reference) => [
      reference.family,
      reference,
    ]),
  );
  for (const fact of annotationInput.facts) {
    const reference = referencesByFamily.get(fact.context.family);
    if (
      reference === undefined ||
      reference.availability !== "AVAILABLE" ||
      reference.inputId !== fact.context.inputId ||
      reference.assessmentId !== fact.context.assessmentId ||
      reference.observedAt !== fact.context.observedAt ||
      reference.interval !== fact.context.interval
    ) {
      throw new Error(
        "Research context annotation facts must reference an exact available context reference in the frozen assembly.",
      );
    }
  }

  return createAtlasCoreResearchContextAnnotation({
    kind: "atlas-core.research-context-annotation",
    schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
    annotationId: annotationInput.annotationId,
    correlationId: annotationInput.correlationId,
    source: "atlas-research-review",
    mode: "RESEARCH",
    recordedAt: annotationInput.recordedAt,
    reviewer: annotationInput.reviewer,
    frozenAssembly,
    facts: annotationInput.facts,
    recordingState: "FACTS_RECORDED",
    rationale: [
      "The annotation records structured provenance facts without interpreting any context observation.",
      `${annotationInput.facts.length} fact-only references are bound to one frozen context assembly digest.`,
    ],
    operationalBoundary: {
      role: "FACT_ONLY_CONTEXT_ANNOTATION",
      canCreateDecisionEvidence: false,
      canCreateResearchVerdict: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Fact-only context annotation cannot validate the Tattoo strategy or any research conclusion.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Fact-only context annotation cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Fact-only context annotation cannot create execution authority.",
    },
  });
}

function canonicalizeForDigest(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeForDigest);
  }
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, canonicalizeForDigest(nestedValue)]),
    );
  }
  return value;
}

/**
 * Deterministic Range Rejection v0.1 classification.
 *
 * It observes a closed 15-minute interaction with a pre-normalized zone that
 * has two independent level references. It cannot establish a trading setup,
 * decision, risk approval, or execution authority.
 */
export function evaluateAtlasCoreRangeRejection(input: {
  readonly rangeInput: AtlasCoreRangeRejectionInput;
  readonly producedAt: string;
}): AtlasCoreRangeRejectionAssessment {
  const rangeInput = createAtlasCoreRangeRejectionInput(input.rangeInput);
  const classification = classifyRangeRejection(rangeInput);

  return createAtlasCoreRangeRejectionAssessment({
    kind: "atlas-core.range-rejection-assessment",
    schemaVersion: ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
    assessmentId: `range-rejection-assessment-${rangeInput.observationId}`,
    correlationId: rangeInput.correlationId,
    causationObservationId: rangeInput.observationId,
    source: "atlas-core-strategy",
    mode: "RESEARCH",
    producedAt: input.producedAt,
    configuration: rangeInput.configuration,
    observation: classification.observation,
    disposition: classification.disposition,
    rationale: classification.rationale,
    operationalBoundary: {
      role: "RESEARCH_CLASSIFICATION_ONLY",
      canCreateDecisionEvidence: false,
      canApproveRisk: false,
      canCreateExecutionInstruction: false,
    },
    research: {
      status: "NOT_VALIDATED",
      reason:
        "Range-zone observations are preserved for research; they have not validated a strategy.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Range-zone observations cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Range-zone observations cannot create execution authority.",
    },
  });
}

function classifyEmaCloudContext(
  input: AtlasCoreEmaCloudContextInput,
): Pick<
  AtlasCoreEmaCloudContextAssessment,
  "observation" | "disposition" | "rationale"
> {
  if (input.dataQuality.status !== "COMPLETE") {
    return {
      observation: { barClosed: input.bar.closed },
      disposition: "AWAITING_DATA",
      rationale: [
        "The EMA or 50-cloud values are missing or stale.",
        "Atlas retains no EMA/cloud classification until complete, timely data is available.",
      ],
    };
  }

  const { close, ema5, ema13, ema50, ema200, cloudUpper, cloudLower } =
    input.bar;
  if (
    close === undefined ||
    ema5 === undefined ||
    ema13 === undefined ||
    ema50 === undefined ||
    ema200 === undefined ||
    cloudUpper === undefined ||
    cloudLower === undefined
  ) {
    throw new Error(
      "Complete EMA/cloud context data requires close, EMA 5/13/50/200, and both cloud bounds.",
    );
  }

  const observation = {
    barClosed: input.bar.closed,
    closeVsCloud: classifyCloudCloseRelation(close, cloudLower, cloudUpper),
    closeVsEma50: classifyEmaRelativePosition(close, ema50),
    closeVsEma200: classifyEmaRelativePosition(close, ema200),
    fastPairRelation: classifyEmaRelativePosition(ema5, ema13),
    baselinePairRelation: classifyEmaRelativePosition(ema50, ema200),
  };

  if (!input.bar.closed) {
    return {
      observation,
      disposition: "AWAITING_CLOSED_BAR",
      rationale: [
        "The EMA/cloud relationship is observed on an open 15-minute bar.",
        "Atlas waits for the bar close before retaining a contextual classification.",
      ],
    };
  }

  if (observation.closeVsCloud === "ABOVE_CLOUD") {
    return closedEmaCloudContext(
      observation,
      "CLOSED_ABOVE_CLOUD",
      "The closed 15-minute bar is above the fixed EMA 50 cloud.",
    );
  }

  if (observation.closeVsCloud === "BELOW_CLOUD") {
    return closedEmaCloudContext(
      observation,
      "CLOSED_BELOW_CLOUD",
      "The closed 15-minute bar is below the fixed EMA 50 cloud.",
    );
  }

  return closedEmaCloudContext(
    observation,
    "CLOSED_WITHIN_CLOUD",
    "The closed 15-minute bar is within the fixed EMA 50 cloud.",
  );
}

function closedEmaCloudContext(
  observation: AtlasCoreEmaCloudContextAssessment["observation"],
  disposition: Exclude<
    AtlasCoreEmaCloudContextDisposition,
    "AWAITING_DATA" | "AWAITING_CLOSED_BAR"
  >,
  detail: string,
): Pick<
  AtlasCoreEmaCloudContextAssessment,
  "observation" | "disposition" | "rationale"
> {
  return {
    observation,
    disposition,
    rationale: [
      detail,
      "This is contextual research evidence only; it does not create a setup, decision, risk approval, or execution instruction.",
    ],
  };
}

function classifyStochRsiContext(
  input: AtlasCoreStochRsiContextInput,
): Pick<
  AtlasCoreStochRsiContextAssessment,
  "observation" | "disposition" | "rationale"
> {
  if (input.dataQuality.status !== "COMPLETE") {
    return {
      observation: { barClosed: input.bar.closed },
      disposition: "AWAITING_DATA",
      rationale: [
        "The Stoch RSI K or D value is missing or stale.",
        "Atlas retains no Stoch RSI context classification until complete, timely data is available.",
      ],
    };
  }

  const { k, d, previousK, previousD } = input.bar;
  if (k === undefined || d === undefined) {
    throw new Error("Complete Stoch RSI context data requires K and D values.");
  }

  const observation = {
    barClosed: input.bar.closed,
    kZone: classifyStochRsiZone(k),
    dZone: classifyStochRsiZone(d),
    currentRelation: classifyStochRsiRelation(k, d),
    cross: classifyStochRsiCross(k, d, previousK, previousD),
  };

  if (!input.bar.closed) {
    return {
      observation,
      disposition: "AWAITING_CLOSED_BAR",
      rationale: [
        "The Stoch RSI relationship is observed on an open bar.",
        "Atlas waits for the bar close before retaining a contextual classification.",
      ],
    };
  }

  const disposition =
    observation.kZone === "LOWER"
      ? "CLOSED_K_LOWER_ZONE"
      : observation.kZone === "UPPER"
        ? "CLOSED_K_UPPER_ZONE"
        : "CLOSED_K_MIDDLE_ZONE";

  return {
    observation,
    disposition,
    rationale: [
      `The closed ${input.configuration.interval} bar records K in the ${observation.kZone.toLowerCase()} Stoch RSI zone.`,
      "This is contextual research evidence only; it does not create a setup, direction, decision, risk approval, or execution instruction.",
    ],
  };
}

function classifyStochRsiZone(value: string): AtlasCoreStochRsiZone {
  if (compareDecimalValues(value, "20") <= 0) return "LOWER";
  if (compareDecimalValues(value, "80") >= 0) return "UPPER";
  return "MIDDLE";
}

function classifyStochRsiRelation(
  k: string,
  d: string,
): AtlasCoreStochRsiRelation {
  const comparison = compareDecimalValues(k, d);
  if (comparison > 0) return "K_ABOVE_D";
  if (comparison < 0) return "K_BELOW_D";
  return "K_AT_OR_TOUCHING_D";
}

function classifyStochRsiCross(
  k: string,
  d: string,
  previousK: string | undefined,
  previousD: string | undefined,
): AtlasCoreStochRsiCross {
  if (previousK === undefined || previousD === undefined) {
    return "NOT_OBSERVED";
  }

  const currentRelation = classifyStochRsiRelation(k, d);
  const previousRelation = classifyStochRsiRelation(previousK, previousD);
  if (
    currentRelation === "K_ABOVE_D" &&
    (previousRelation === "K_BELOW_D" ||
      previousRelation === "K_AT_OR_TOUCHING_D")
  ) {
    return "K_CROSSED_ABOVE_D";
  }
  if (
    currentRelation === "K_BELOW_D" &&
    (previousRelation === "K_ABOVE_D" ||
      previousRelation === "K_AT_OR_TOUCHING_D")
  ) {
    return "K_CROSSED_BELOW_D";
  }
  return "NO_CROSS";
}

function classifyCloudCloseRelation(
  close: string,
  cloudLower: string,
  cloudUpper: string,
): AtlasCoreCloudCloseRelation {
  if (compareDecimalValues(close, cloudUpper) > 0) {
    return "ABOVE_CLOUD";
  }
  if (compareDecimalValues(close, cloudLower) < 0) {
    return "BELOW_CLOUD";
  }
  return "WITHIN_CLOUD";
}

function classifyEmaRelativePosition(
  first: string,
  second: string,
): AtlasCoreEmaRelativePosition {
  const comparison = compareDecimalValues(first, second);
  if (comparison > 0) return "ABOVE";
  if (comparison < 0) return "BELOW";
  return "AT_OR_TOUCHING";
}

function classifyRangeRejection(
  input: AtlasCoreRangeRejectionInput,
): Pick<
  AtlasCoreRangeRejectionAssessment,
  "observation" | "disposition" | "rationale"
> {
  if (input.dataQuality.status !== "COMPLETE") {
    return {
      observation: { barClosed: input.bar.closed },
      disposition: "AWAITING_DATA",
      rationale: [
        "The range-zone definition or closed-bar values are missing or stale.",
        "Atlas retains no range-zone classification until complete, timely data is available.",
      ],
    };
  }

  const zone = input.zone;
  const high = input.bar.high;
  const low = input.bar.low;
  const close = input.bar.close;
  if (
    zone === undefined ||
    high === undefined ||
    low === undefined ||
    close === undefined
  ) {
    throw new Error(
      "Complete Range Rejection data requires a zone plus high, low, and close values.",
    );
  }

  const currentRelation = classifyZoneClose(
    close,
    zone.lowerBound,
    zone.upperBound,
  );
  const touchedZone =
    compareDecimalValues(high, zone.lowerBound) >= 0 &&
    compareDecimalValues(low, zone.upperBound) <= 0;
  const observation = {
    barClosed: input.bar.closed,
    zoneId: zone.zoneId,
    side: zone.side,
    touchedZone,
    currentRelation,
    ...(input.bar.previousClosedRelation === undefined
      ? {}
      : { previousClosedRelation: input.bar.previousClosedRelation }),
  };

  if (!input.bar.closed) {
    return {
      observation,
      disposition: "AWAITING_CLOSED_BAR",
      rationale: [
        "The range-zone interaction is observed on an open 15-minute bar.",
        "Atlas waits for the bar close before retaining a range-zone classification.",
      ],
    };
  }

  if (
    zone.side === "SUPPORT" &&
    touchedZone &&
    currentRelation === "ABOVE_ZONE"
  ) {
    return closedRangeObservation(
      observation,
      "SUPPORT_REJECTION_OBSERVED",
      "The closed 15-minute bar touched the pre-defined support zone and closed above it.",
    );
  }

  if (
    zone.side === "RESISTANCE" &&
    touchedZone &&
    currentRelation === "BELOW_ZONE"
  ) {
    return closedRangeObservation(
      observation,
      "RESISTANCE_REJECTION_OBSERVED",
      "The closed 15-minute bar touched the pre-defined resistance zone and closed below it.",
    );
  }

  if (
    zone.side === "SUPPORT" &&
    touchedZone &&
    currentRelation === "BELOW_ZONE" &&
    input.bar.previousClosedRelation === "ABOVE_ZONE"
  ) {
    return closedRangeObservation(
      observation,
      "SUPPORT_CLOSE_THROUGH_OBSERVED",
      "The closed 15-minute bar crossed from above through the pre-defined support zone and closed below it.",
    );
  }

  if (
    zone.side === "RESISTANCE" &&
    touchedZone &&
    currentRelation === "ABOVE_ZONE" &&
    input.bar.previousClosedRelation === "BELOW_ZONE"
  ) {
    return closedRangeObservation(
      observation,
      "RESISTANCE_CLOSE_THROUGH_OBSERVED",
      "The closed 15-minute bar crossed from below through the pre-defined resistance zone and closed above it.",
    );
  }

  if (currentRelation === "ABOVE_ZONE") {
    return closedRangeObservation(
      observation,
      "CLOSED_ABOVE_ZONE",
      "The closed 15-minute bar is above the pre-defined range zone.",
    );
  }

  if (currentRelation === "BELOW_ZONE") {
    return closedRangeObservation(
      observation,
      "CLOSED_BELOW_ZONE",
      "The closed 15-minute bar is below the pre-defined range zone.",
    );
  }

  return closedRangeObservation(
    observation,
    "CLOSED_IN_ZONE",
    "The closed 15-minute bar is within the pre-defined range zone.",
  );
}

function closedRangeObservation(
  observation: AtlasCoreRangeRejectionAssessment["observation"],
  disposition: Exclude<
    AtlasCoreRangeRejectionDisposition,
    "AWAITING_DATA" | "AWAITING_CLOSED_BAR"
  >,
  detail: string,
): Pick<
  AtlasCoreRangeRejectionAssessment,
  "observation" | "disposition" | "rationale"
> {
  return {
    observation,
    disposition,
    rationale: [
      detail,
      "This is a research classification only; it does not create a setup, decision, risk approval, or execution instruction.",
    ],
  };
}

function classifyZoneClose(
  close: string,
  lowerBound: string,
  upperBound: string,
): AtlasCoreRangeCloseRelation {
  if (compareDecimalValues(close, upperBound) > 0) {
    return "ABOVE_ZONE";
  }
  if (compareDecimalValues(close, lowerBound) < 0) {
    return "BELOW_ZONE";
  }
  return "WITHIN_ZONE";
}

function classifyAvwapContext(
  input: AtlasCoreAvwapContextInput,
): Pick<
  AtlasCoreAvwapContextAssessment,
  "observation" | "disposition" | "rationale"
> {
  if (input.dataQuality.status !== "COMPLETE") {
    return {
      observation: { barClosed: input.bar.closed },
      disposition: "AWAITING_DATA",
      rationale: [
        "The Daily HLC3 AVWAP observation is missing or stale.",
        "Atlas retains no AVWAP context classification until complete, timely data is available.",
      ],
    };
  }

  const close = input.bar.close;
  const primaryAvwap = input.bar.primaryAvwap;
  if (close === undefined || primaryAvwap === undefined) {
    throw new Error(
      "Complete AVWAP context data requires both close and primary AVWAP values.",
    );
  }
  const currentRelation = classifyAvwapRelation(close, primaryAvwap);
  const observation = {
    barClosed: input.bar.closed,
    currentRelation,
    ...(input.bar.previousClosedRelation === undefined
      ? {}
      : { previousClosedRelation: input.bar.previousClosedRelation }),
  };

  if (!input.bar.closed) {
    return {
      observation,
      disposition: "AWAITING_CLOSED_BAR",
      rationale: [
        "The Daily HLC3 AVWAP relation is observed on an open 15-minute bar.",
        "Atlas waits for the bar close before retaining a contextual classification.",
      ],
    };
  }

  if (
    currentRelation === "ABOVE" &&
    input.bar.previousClosedRelation === "BELOW"
  ) {
    return closedContext(
      observation,
      "TRANSITIONED_ABOVE",
      "The closed 15-minute bar transitioned from below to above the Daily HLC3 AVWAP.",
    );
  }

  if (
    currentRelation === "BELOW" &&
    input.bar.previousClosedRelation === "ABOVE"
  ) {
    return closedContext(
      observation,
      "TRANSITIONED_BELOW",
      "The closed 15-minute bar transitioned from above to below the Daily HLC3 AVWAP.",
    );
  }

  if (currentRelation === "ABOVE") {
    return closedContext(
      observation,
      "CLOSED_ABOVE",
      "The closed 15-minute bar is above the Daily HLC3 AVWAP.",
    );
  }

  if (currentRelation === "BELOW") {
    return closedContext(
      observation,
      "CLOSED_BELOW",
      "The closed 15-minute bar is below the Daily HLC3 AVWAP.",
    );
  }

  return closedContext(
    observation,
    "CLOSED_AT_OR_TOUCHING",
    "The closed 15-minute bar is at or touching the Daily HLC3 AVWAP.",
  );
}

function closedContext(
  observation: AtlasCoreAvwapContextAssessment["observation"],
  disposition: Exclude<
    AtlasCoreAvwapContextDisposition,
    "AWAITING_DATA" | "AWAITING_CLOSED_BAR"
  >,
  detail: string,
): Pick<
  AtlasCoreAvwapContextAssessment,
  "observation" | "disposition" | "rationale"
> {
  return {
    observation,
    disposition,
    rationale: [
      detail,
      "This is contextual research evidence only; it does not create a setup, decision, risk approval, or execution instruction.",
    ],
  };
}

function classifyAvwapRelation(
  close: string,
  primaryAvwap: string,
): AtlasCoreAvwapRelation {
  const scale = Math.max(decimalPlaces(close), decimalPlaces(primaryAvwap));
  const closeScaled = decimalToScaledInteger(close, scale);
  const avwapScaled = decimalToScaledInteger(primaryAvwap, scale);

  if (closeScaled > avwapScaled) {
    return "ABOVE";
  }
  if (closeScaled < avwapScaled) {
    return "BELOW";
  }
  return "AT_OR_TOUCHING";
}

function decimalPlaces(value: string): number {
  return value.split(".")[1]?.length ?? 0;
}

function compareDecimalValues(first: string, second: string): number {
  const scale = Math.max(decimalPlaces(first), decimalPlaces(second));
  const firstScaled = decimalToScaledInteger(first, scale);
  const secondScaled = decimalToScaledInteger(second, scale);

  if (firstScaled > secondScaled) {
    return 1;
  }
  if (firstScaled < secondScaled) {
    return -1;
  }
  return 0;
}

function classifyTattooRule(
  input: AtlasCoreTattooRuleInput,
): Pick<AtlasCoreTattooRuleAssessment, "disposition" | "rationale"> {
  const dataBlock = classifyDataStatus(input);
  if (dataBlock !== undefined) {
    return dataBlock;
  }

  if (!hasConfirmedPivots(input)) {
    return awaitingConfirmation(
      "Each structure pivot requires two closed confirmation bars before it can be used.",
    );
  }

  if (!matchesRequiredStructure(input)) {
    return noTrade(
      "The closed 15-minute pivots do not form the required higher-low or lower-high structure.",
    );
  }

  if (input.structure.candleConfirmation === "NOT_CONFIRMED") {
    return awaitingConfirmation(
      "The required 15-minute candle rejection confirmation is not complete.",
    );
  }

  if (!hasViableTarget(input)) {
    return noTrade(
      "The target zone was not defined before entry with two independent references and at least 1.5R.",
    );
  }

  if (input.confirmation.neckline === "CLOSED_AGAINST_DIRECTION") {
    return invalidated(
      "A closed bar crossed the neckline against the research direction.",
    );
  }

  if (input.confirmation.retest === "FAILED") {
    return invalidated("The neckline retest failed on a closed bar.");
  }

  if (input.confirmation.executionResponse === "CLOSED_AGAINST_DIRECTION") {
    return invalidated(
      "The execution-timeframe response closed against the research direction.",
    );
  }

  if (input.confirmation.neckline === "NOT_CLOSED") {
    return {
      disposition: "FIRST_ENTRY_CANDIDATE",
      rationale: [
        "The closed 15-minute structure, candle confirmation, and target-zone prerequisites are present.",
        "The neckline has not closed in direction, so this remains the early 30% research stage only.",
      ],
    };
  }

  if (input.confirmation.retest === "NOT_OBSERVED") {
    return awaitingConfirmation(
      "The neckline closed in direction, but no valid retest has been observed.",
    );
  }

  if (input.confirmation.executionResponse === "NOT_OBSERVED") {
    return awaitingConfirmation(
      "The neckline retest held, but no closed execution-timeframe response is available.",
    );
  }

  return {
    disposition: "CONFIRMED_ADD_CANDIDATE",
    rationale: [
      "The closed 15-minute structure, neckline confirmation, and valid retest are present.",
      "A closed execution-timeframe response confirms the 70% research stage; risk and execution remain unavailable.",
    ],
  };
}

function classifyDataStatus(
  input: AtlasCoreTattooRuleInput,
):
  Pick<AtlasCoreTattooRuleAssessment, "disposition" | "rationale"> | undefined {
  if (input.dataQuality.status === "MISSING") {
    return {
      disposition: "AWAITING_DATA",
      rationale: [
        "Required research inputs are missing.",
        `Missing inputs: ${input.dataQuality.missingInputs.join(", ")}.`,
      ],
    };
  }

  if (input.dataQuality.status === "STALE") {
    return {
      disposition: "AWAITING_DATA",
      rationale: [
        "Research input is stale and cannot be used for a current classification.",
        `Observed age ${input.dataQuality.ageSeconds}s exceeds the ${input.dataQuality.maximumAgeSeconds}s limit.`,
      ],
    };
  }

  return undefined;
}

function hasConfirmedPivots(input: AtlasCoreTattooRuleInput): boolean {
  return [
    input.structure.firstPivot,
    input.structure.neckline,
    input.structure.secondPivot,
  ].every(
    (pivot) =>
      pivot.confirmedOnClosedBar &&
      pivot.barsConfirmedAfterPivot >=
        input.configuration.pivotConfirmationBars,
  );
}

function matchesRequiredStructure(input: AtlasCoreTattooRuleInput): boolean {
  const firstPivot = decimalToScaledInteger(input.structure.firstPivot.price);
  const neckline = decimalToScaledInteger(input.structure.neckline.price);
  const secondPivot = decimalToScaledInteger(input.structure.secondPivot.price);

  if (input.direction === "LONG") {
    return (
      input.structure.priorMove === "DECLINE" &&
      firstPivot < neckline &&
      secondPivot < neckline &&
      secondPivot > firstPivot
    );
  }

  return (
    input.structure.priorMove === "RISE" &&
    firstPivot > neckline &&
    secondPivot > neckline &&
    secondPivot < firstPivot
  );
}

function hasViableTarget(input: AtlasCoreTattooRuleInput): boolean {
  return (
    input.target.identifiedBeforeEntry &&
    input.target.independentReferenceCount >=
      input.configuration.minimumTargetReferenceCount &&
    decimalToScaledInteger(input.target.minimumRMultiple) >=
      decimalToScaledInteger(input.configuration.minimumRMultiple)
  );
}

function awaitingConfirmation(
  reason: string,
): Pick<AtlasCoreTattooRuleAssessment, "disposition" | "rationale"> {
  return {
    disposition: "AWAITING_CONFIRMATION",
    rationale: [
      reason,
      "Atlas retains the research state without promoting a candidate.",
    ],
  };
}

function noTrade(
  reason: string,
): Pick<AtlasCoreTattooRuleAssessment, "disposition" | "rationale"> {
  return {
    disposition: "NO_TRADE",
    rationale: [
      reason,
      "Atlas rejects the research candidate rather than inferring a trade.",
    ],
  };
}

function invalidated(
  reason: string,
): Pick<AtlasCoreTattooRuleAssessment, "disposition" | "rationale"> {
  return {
    disposition: "SETUP_INVALIDATED",
    rationale: [reason, "No candidate survives a closed-bar invalidation."],
  };
}

function decimalToScaledInteger(value: string, scale = 8): bigint {
  const [wholePart = "", fractionPart = ""] = value.split(".");
  const sign = wholePart.startsWith("-") ? -1n : 1n;
  const unsignedWholePart = wholePart.replace("-", "");
  const paddedFraction = `${fractionPart}${"0".repeat(scale)}`.slice(0, scale);

  return (
    sign *
    (BigInt(unsignedWholePart) * 10n ** BigInt(scale) + BigInt(paddedFraction))
  );
}
