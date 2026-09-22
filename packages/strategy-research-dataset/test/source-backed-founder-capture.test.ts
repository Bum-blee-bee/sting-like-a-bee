import { describe, expect, it } from "vitest";

import type {
  AtlasResearchHistoricalCandleSnapshot,
  AtlasStrategyResearchDatasetEntry,
} from "@atlas/contracts";
import { sealHistoricalCandleSnapshot } from "@atlas/market-data-research";
import { createSourceBackedReviewPacket } from "@atlas/research-source-backed-review";
import {
  admitSourceBackedFounderEvidenceDataset,
  createSourceBackedFounderCaptureDraftTemplate,
  createSourceBackedFounderCaptureProfile,
  createSourceBackedFounderCapturePacketFromAuthoringInput,
  createSourceBackedFounderEvidenceDatasetFromCapturePackets,
  createSourceBackedFounderPilotIntakeManifest,
  preflightSourceBackedFounderCapturePacket,
  sealSourceBackedFounderCapturePacket,
  verifySourceBackedFounderCapturePacketIntegrity,
} from "@atlas/strategy-research-dataset";

const observedAt = "2026-08-20T09:15:00.000Z";
const receivedAt = "2026-08-20T10:00:00.000Z";
const preparedAt = "2026-08-20T10:01:00.000Z";
const capturedAt = "2026-08-20T10:02:00.000Z";
const verifiedAt = "2026-08-20T10:03:00.000Z";

describe("source-backed founder capture pilot", () => {
  it("publishes a distinct screenshot-free v0.3 requirements boundary", () => {
    const manifest = createSourceBackedFounderPilotIntakeManifest();
    const profile = createSourceBackedFounderCaptureProfile();
    const draft = createSourceBackedFounderCaptureDraftTemplate();

    expect(manifest).toMatchObject({
      manifestId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
      datasetId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
      pilot: {
        protocolVersion: "0.3",
        provider: "BITSTAMP",
        instrument: { canonicalSymbol: "SOL-USD-SPOT", venueSymbol: "solusd" },
      },
      admissionRequirements: {
        forbidChartScreenshots: true,
        correctionPolicy: "APPEND_ONLY_SUPERSESSION",
        retentionModel: "EXPLICIT_LOCAL_APPEND_ONLY_PACKET_LOG",
      },
    });
    expect(profile.packet.provenance).toBe("PUBLIC_CLOSED_BAR_SOURCE");
    expect(draft.safeguards).toMatchObject({
      screenshotsRequired: false,
      automaticPersistence: false,
      executionStatus: "UNAVAILABLE",
    });
    expect(draft).not.toHaveProperty("entries");
  });

  it("verifies, assembles, and separately admits sealed public-source-backed founder facts", () => {
    const manifest = createSourceBackedFounderPilotIntakeManifest();
    const packet = capturePacket();
    const integrity = verifySourceBackedFounderCapturePacketIntegrity({
      packet,
      verifiedAt,
    });
    const preflight = preflightSourceBackedFounderCapturePacket({
      packet,
      checkedAt: verifiedAt,
    });
    const dataset = createSourceBackedFounderEvidenceDatasetFromCapturePackets({
      manifest,
      createdAt: "2026-08-20T10:04:00.000Z",
      packets: [packet],
      verifiedAt,
    });
    const admission = admitSourceBackedFounderEvidenceDataset({
      manifest,
      dataset,
      packets: [packet],
      verifiedAt,
      admissionId: "source-backed-founder-admission-0001",
      admittedAt: "2026-08-20T10:05:00.000Z",
    });

    expect(integrity).toMatchObject({
      state: "VERIFIED",
      integrity: { algorithm: "SHA-256", verifiedSnapshots: 2 },
    });
    expect(preflight).toMatchObject({
      state: "READY_FOR_ADMISSION",
      integrity: { status: "VERIFIED", verifiedSnapshots: 2 },
      issues: [],
    });
    expect(dataset.entries[0]?.researchRecord.evidence.artifacts).toEqual([
      {
        kind: "PUBLIC_MARKET_SNAPSHOT",
        reference: packet.sourceReviewPacket.snapshots.structure.snapshotId,
        capturedAt: receivedAt,
        timeframe: "15m",
        integrity: packet.sourceReviewPacket.snapshots.structure.integrity,
      },
      {
        kind: "PUBLIC_MARKET_SNAPSHOT",
        reference: packet.sourceReviewPacket.snapshots.execution?.snapshotId,
        capturedAt: receivedAt,
        timeframe: "5m",
        integrity: packet.sourceReviewPacket.snapshots.execution?.integrity,
      },
    ]);
    expect(admission).toMatchObject({
      integrity: { status: "VERIFIED", admittedEntries: 1 },
      sourceEvidence: { verifiedSourceSnapshots: 2 },
      retention: {
        state: "REQUIRES_EXPLICIT_PERSISTENCE",
        correctionPolicy: "APPEND_ONLY_SUPERSESSION",
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("derives immutable source facts when authoring one source-backed capture", () => {
    const sourceReviewPacket = sourceReview();
    const packet = createSourceBackedFounderCapturePacketFromAuthoringInput({
      sourceReviewPacket,
      authoringInput: {
        packetId: "source-backed-founder-authored-0001",
        capturedAt,
        correction: { kind: "ORIGINAL" },
        entry: {
          entryId: "source-backed-founder-authored-entry-0001",
          recordId: "source-backed-founder-authored-record-0001",
          evaluationId: "source-backed-founder-authored-evaluation-0001",
          case: "FIRST_ENTRY_CANDIDATE",
          direction: "LONG",
          executionInterval: "5m",
          stages: ["STRUCTURE_OBSERVED", "FIRST_ENTRY_CANDIDATE"],
          stochRsiTiming: "NOT_EVALUATED",
          dataQuality: {
            status: "COMPLETE",
            ageSeconds: 5,
            maximumAgeSeconds: 60,
            missingInputs: [],
          },
          structure: {
            priorMove: "DECLINE",
            firstPivot: {
              price: "74.00",
              confirmedOnClosedBar: true,
              barsConfirmedAfterPivot: 2,
            },
            neckline: {
              price: "75.00",
              confirmedOnClosedBar: true,
              barsConfirmedAfterPivot: 2,
            },
            secondPivot: {
              price: "74.30",
              confirmedOnClosedBar: true,
              barsConfirmedAfterPivot: 2,
            },
            candleConfirmation: "CONFIRMED",
          },
          confirmation: {
            neckline: "NOT_CLOSED",
            retest: "NOT_OBSERVED",
            executionResponse: "NOT_OBSERVED",
          },
          target: {
            identifiedBeforeEntry: true,
            independentReferenceCount: 2,
            minimumRMultiple: "1.5",
          },
        },
      },
    });

    expect(packet).toMatchObject({
      intake: {
        manifestId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
      },
      capture: { observedAt, correction: { kind: "ORIGINAL" } },
      datasetEntry: {
        recordedAt: observedAt,
        researchRecord: {
          correlationId: sourceReviewPacket.correlationId,
          causationEventId: sourceReviewPacket.snapshots.structure.snapshotId,
          instrument: sourceReviewPacket.snapshots.structure.query.instrument,
          review: { status: "PENDING" },
        },
        tattooRuleInput: {
          correlationId: sourceReviewPacket.correlationId,
          observedAt,
          causationContextSnapshotId:
            sourceReviewPacket.snapshots.structure.snapshotId,
        },
      },
    });
    expect(packet.datasetEntry.researchRecord.evidence.artifacts).toEqual([
      sourceArtifact(sourceReviewPacket.snapshots.structure),
      sourceArtifact(sourceReviewPacket.snapshots.execution!),
    ]);
    expect(
      preflightSourceBackedFounderCapturePacket({
        packet,
        checkedAt: verifiedAt,
      }),
    ).toMatchObject({ state: "READY_FOR_ADMISSION", issues: [] });
  });

  it("refuses an authoring interval that disagrees with the sealed execution snapshot", () => {
    expect(() =>
      createSourceBackedFounderCapturePacketFromAuthoringInput({
        sourceReviewPacket: sourceReview(),
        authoringInput: {
          packetId: "source-backed-founder-authored-mismatch-0001",
          capturedAt,
          correction: { kind: "ORIGINAL" },
          entry: {
            entryId: "source-backed-founder-authored-mismatch-entry-0001",
            recordId: "source-backed-founder-authored-mismatch-record-0001",
            evaluationId:
              "source-backed-founder-authored-mismatch-evaluation-0001",
            case: "FIRST_ENTRY_CANDIDATE",
            direction: "LONG",
            executionInterval: "1m",
            stages: ["STRUCTURE_OBSERVED"],
            stochRsiTiming: "NOT_EVALUATED",
            dataQuality: {
              status: "COMPLETE",
              ageSeconds: 5,
              maximumAgeSeconds: 60,
              missingInputs: [],
            },
            structure: {
              priorMove: "DECLINE",
              firstPivot: {
                price: "74.00",
                confirmedOnClosedBar: true,
                barsConfirmedAfterPivot: 2,
              },
              neckline: {
                price: "75.00",
                confirmedOnClosedBar: true,
                barsConfirmedAfterPivot: 2,
              },
              secondPivot: {
                price: "74.30",
                confirmedOnClosedBar: true,
                barsConfirmedAfterPivot: 2,
              },
              candleConfirmation: "CONFIRMED",
            },
            confirmation: {
              neckline: "NOT_CLOSED",
              retest: "NOT_OBSERVED",
              executionResponse: "NOT_OBSERVED",
            },
            target: {
              identifiedBeforeEntry: true,
              independentReferenceCount: 2,
              minimumRMultiple: "1.5",
            },
          },
        },
      }),
    ).toThrow(
      "executionInterval must match the sealed source execution snapshot",
    );
  });

  it("returns a correction queue rather than accepting a changed sealed packet", () => {
    const packet = capturePacket();
    const report = preflightSourceBackedFounderCapturePacket({
      packet: {
        ...packet,
        datasetEntry: {
          ...packet.datasetEntry,
          entryId: "changed-after-sealing-entry-0001",
        },
      },
      checkedAt: verifiedAt,
    });

    expect(report).toMatchObject({
      state: "REQUIRES_CORRECTION",
      integrity: { status: "NOT_VERIFIED", verifiedSnapshots: 0 },
      issues: ["PACKET_DIGEST_MISMATCH"],
    });
  });

  it("rejects chart screenshots instead of silently mixing them with source snapshots", () => {
    const { integrity: _integrity, ...unsealedPacket } = capturePacket();
    const [firstArtifact, ...remainingArtifacts] =
      unsealedPacket.datasetEntry.researchRecord.evidence.artifacts;
    if (firstArtifact === undefined) {
      throw new Error("Expected a source artifact.");
    }

    expect(() =>
      sealSourceBackedFounderCapturePacket({
        ...unsealedPacket,
        datasetEntry: {
          ...unsealedPacket.datasetEntry,
          researchRecord: {
            ...unsealedPacket.datasetEntry.researchRecord,
            evidence: {
              ...unsealedPacket.datasetEntry.researchRecord.evidence,
              artifacts: [
                { ...firstArtifact, kind: "CHART_SCREENSHOT" },
                ...remainingArtifacts,
              ],
            },
          },
        },
      }),
    ).toThrow("must contain only its exact public market snapshot artifacts");
  });

  it("requires an exact retained predecessor before an append-only correction can proceed", () => {
    const original = capturePacket();
    const corrected = capturePacket({
      packetId: "source-backed-founder-capture-corrected-0001",
      entrySuffix: "corrected",
      correction: {
        kind: "SUPERSEDES",
        supersedes: {
          packetId: original.packetId,
          contentDigest: original.integrity.contentDigest,
          reason: "FOUNDER_FACT_CORRECTION",
        },
      },
      capturedAt: "2026-08-20T10:02:30.000Z",
    });

    expect(
      preflightSourceBackedFounderCapturePacket({
        packet: corrected,
        checkedAt: verifiedAt,
      }),
    ).toMatchObject({
      state: "REQUIRES_CORRECTION",
      issues: ["CORRECTION_REFERENCE_INVALID"],
    });
    expect(
      preflightSourceBackedFounderCapturePacket({
        packet: corrected,
        checkedAt: verifiedAt,
        retainedPacketReferences: [
          {
            packetId: original.packetId,
            contentDigest: original.integrity.contentDigest,
            capturedAt: corrected.capturedAt,
          },
        ],
      }),
    ).toMatchObject({
      state: "REQUIRES_CORRECTION",
      issues: ["CORRECTION_REFERENCE_INVALID"],
    });
    expect(
      preflightSourceBackedFounderCapturePacket({
        packet: corrected,
        checkedAt: verifiedAt,
        retainedPacketReferences: [
          {
            packetId: original.packetId,
            contentDigest: original.integrity.contentDigest,
            capturedAt: original.capturedAt,
          },
        ],
      }),
    ).toMatchObject({ state: "READY_FOR_ADMISSION", issues: [] });
  });
});

function capturePacket(input?: {
  readonly packetId?: string;
  readonly entrySuffix?: string;
  readonly capturedAt?: string;
  readonly correction?:
    | { readonly kind: "ORIGINAL" }
    | {
        readonly kind: "SUPERSEDES";
        readonly supersedes: {
          readonly packetId: string;
          readonly contentDigest: string;
          readonly reason: "FOUNDER_FACT_CORRECTION";
        };
      };
}) {
  const sourceReviewPacket = sourceReview();
  const suffix = input?.entrySuffix ?? "original";
  return sealSourceBackedFounderCapturePacket({
    kind: "atlas.strategy-research-source-backed-founder-capture-packet",
    schemaVersion: "v1",
    packetId: input?.packetId ?? "source-backed-founder-capture-original-0001",
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    capturedAt: input?.capturedAt ?? capturedAt,
    intake: {
      manifestId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
      datasetId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
      datasetVersion: "0.3.0",
    },
    capture: {
      state: "COMPLETE_FOR_ADMISSION",
      observedAt,
      provenance: "PUBLIC_CLOSED_BAR_SOURCE",
      correction: input?.correction ?? { kind: "ORIGINAL" },
    },
    sourceReviewPacket,
    datasetEntry: founderEntry({ sourceReviewPacket, suffix }),
    research: {
      status: "NOT_VALIDATED",
      reason: "Capture completeness is not strategy validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Capture completeness cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Capture completeness cannot create execution authority.",
    },
  });
}

function sourceReview() {
  return createSourceBackedReviewPacket({
    packetId: "source-backed-review-pilot-0001",
    observedAt,
    preparedAt,
    structureSnapshot: sourceSnapshot({ interval: "15m" }),
    executionSnapshot: sourceSnapshot({ interval: "5m" }),
  });
}

function sourceSnapshot(input: {
  readonly interval: "5m" | "15m";
}): AtlasResearchHistoricalCandleSnapshot {
  const startAt =
    input.interval === "15m"
      ? "2026-08-20T08:30:00.000Z"
      : "2026-08-20T09:00:00.000Z";
  const intervalMilliseconds = input.interval === "15m" ? 900_000 : 300_000;
  return sealHistoricalCandleSnapshot({
    kind: "atlas.research-historical-candle-snapshot",
    schemaVersion: "v1",
    snapshotId: `source-backed-founder-${input.interval}-snapshot-0001`,
    correlationId: "source-backed-founder-correlation-0001",
    source: "research-data-ingestion",
    mode: "RESEARCH",
    query: {
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: `source-backed-founder-${input.interval}-query-0001`,
      correlationId: "source-backed-founder-correlation-0001",
      source: "research-data-ingestion",
      mode: "RESEARCH",
      requestedAt: receivedAt,
      instrument: {
        canonicalSymbol: "SOL-USD-SPOT",
        baseAsset: "SOL",
        quoteAsset: "USD",
        venue: "BITSTAMP",
        venueSymbol: "solusd",
        marketType: "SPOT",
      },
      interval: input.interval,
      startAt,
      endAt: observedAt,
      closedBarsOnly: true,
    },
    provider: {
      sourceId: "PUBLIC_SPOT_OHLC_SNAPSHOT",
      adapterVersion: "v1",
      access: "PUBLIC_READ_ONLY",
    },
    receivedAt,
    candles: [0, 1, 2].map((index) => {
      const openedAt = Date.parse(startAt) + index * intervalMilliseconds;
      return {
        openedAt: new Date(openedAt).toISOString(),
        closedAt: new Date(openedAt + intervalMilliseconds - 1).toISOString(),
        candle: {
          open: "75.00",
          high: "76.00",
          low: "74.50",
          close: "75.50",
          volume: "100.00",
          interval: input.interval,
        },
      };
    }),
    coverage: {
      status: "UNKNOWN",
      reason: "Technical fixture cannot establish complete provider coverage.",
    },
    research: {
      status: "NOT_VALIDATED",
      reason: "Technical fixture is not research validation.",
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Technical fixture does not evaluate risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Technical fixture cannot create execution authority.",
    },
  });
}

function founderEntry(input: {
  readonly sourceReviewPacket: ReturnType<typeof sourceReview>;
  readonly suffix: string;
}): AtlasStrategyResearchDatasetEntry {
  const structure = input.sourceReviewPacket.snapshots.structure;
  const execution = input.sourceReviewPacket.snapshots.execution;
  if (execution === undefined) {
    throw new Error("Expected execution snapshot.");
  }
  return {
    kind: "atlas.strategy-research-dataset-entry",
    schemaVersion: "v1",
    entryId: `source-backed-founder-entry-${input.suffix}-0001`,
    datasetId: "atlas-core-tattoo-founder-source-backed-pilot-v0-3",
    datasetVersion: "0.3.0",
    source: "FOUNDER_EVIDENCE",
    case: "FIRST_ENTRY_CANDIDATE",
    recordedAt: observedAt,
    researchRecord: {
      kind: "atlas.strategy-research-record",
      schemaVersion: "v1",
      recordId: `source-backed-founder-record-${input.suffix}-0001`,
      correlationId: input.sourceReviewPacket.correlationId,
      causationEventId: structure.snapshotId,
      source: "atlas-research",
      mode: "RESEARCH",
      recordedAt: observedAt,
      instrument: structure.query.instrument,
      strategy: {
        strategyId: "atlas-core",
        setup: "TATTOO_LONG",
        specificationVersion: "0.1",
      },
      timeframes: { structure: "15m", execution: "5m" },
      observations: {
        stages: ["STRUCTURE_OBSERVED", "FIRST_ENTRY_CANDIDATE"],
        stochRsiTiming: "NOT_EVALUATED",
      },
      evidence: {
        contextSnapshotIds: [structure.snapshotId, execution.snapshotId],
        artifacts: [sourceArtifact(structure), sourceArtifact(execution)],
      },
      review: { status: "PENDING" },
    },
    tattooRuleInput: {
      kind: "atlas-core.tattoo-rule-input",
      schemaVersion: "v1",
      evaluationId: `source-backed-founder-evaluation-${input.suffix}-0001`,
      correlationId: input.sourceReviewPacket.correlationId,
      causationContextSnapshotId: structure.snapshotId,
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt,
      direction: "LONG",
      configuration: {
        ruleVersion: "0.1",
        structureInterval: "15m",
        executionInterval: "5m",
        pivotConfirmationBars: 2,
        minimumTargetReferenceCount: 2,
        minimumRMultiple: "1.5",
      },
      dataQuality: {
        status: "COMPLETE",
        ageSeconds: 5,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      structure: {
        priorMove: "DECLINE",
        firstPivot: {
          price: "74.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        neckline: {
          price: "75.00",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        secondPivot: {
          price: "74.30",
          confirmedOnClosedBar: true,
          barsConfirmedAfterPivot: 2,
        },
        candleConfirmation: "CONFIRMED",
      },
      confirmation: {
        neckline: "NOT_CLOSED",
        retest: "NOT_OBSERVED",
        executionResponse: "NOT_OBSERVED",
      },
      target: {
        identifiedBeforeEntry: true,
        independentReferenceCount: 2,
        minimumRMultiple: "1.5",
      },
    },
  };
}

function sourceArtifact(snapshot: AtlasResearchHistoricalCandleSnapshot) {
  return {
    kind: "PUBLIC_MARKET_SNAPSHOT" as const,
    reference: snapshot.snapshotId,
    capturedAt: snapshot.receivedAt,
    timeframe: snapshot.query.interval,
    integrity: snapshot.integrity,
  };
}
