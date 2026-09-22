import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  createAtlasStrategyResearchDataset,
  createAtlasStrategyResearchDatasetQualityReport,
  type AtlasStrategyResearchDataset,
} from "@atlas/contracts";
import {
  assessStrategyResearchDataset,
  admitFounderEvidenceDataset,
  createFounderEvidenceCaptureDraftTemplate,
  createFounderEvidenceCaptureProfile,
  createFounderEvidenceDatasetFromCapturePackets,
  createFounderEvidenceIntakeManifest,
  createTechnicalTattooResearchDataset,
  FOUNDER_TATTOO_DATASET_ID,
  FOUNDER_TATTOO_DATASET_VERSION,
  preflightFounderEvidenceCapturePacket,
  preflightFounderEvidenceCapturePacketBatch,
  verifyFounderEvidenceCapturePacketArtifactIntegrity,
} from "@atlas/strategy-research-dataset";

describe("Strategy Research Dataset", () => {
  it("verifies complete coverage of its deterministic technical fixture set", () => {
    const report = assessStrategyResearchDataset({
      dataset: createTechnicalTattooResearchDataset(),
      generatedAt: "2026-08-12T22:05:00.000Z",
    });

    expect(report.source).toBe("TECHNICAL_FIXTURE");
    expect(report.coverage).toEqual({
      totalEntries: 7,
      longDirections: 4,
      shortDirections: 3,
      firstEntryCandidates: 1,
      confirmedCandidates: 2,
      noTrade: 1,
      invalidated: 1,
      awaitingConfirmation: 1,
      awaitingData: 1,
    });
    expect(report.integrity).toEqual({
      status: "VERIFIED",
      validatedEntries: 7,
      verifiedTechnicalExpectations: 7,
    });
    expect(report.risk.status).toBe("NOT_EVALUATED");
    expect(report.execution.status).toBe("UNAVAILABLE");
  });

  it("rejects a dataset that mixes technical fixtures with founder evidence", () => {
    const technicalDataset = createTechnicalTattooResearchDataset();
    const mixedSourceDataset = {
      ...technicalDataset,
      source: "FOUNDER_EVIDENCE" as const,
    } satisfies AtlasStrategyResearchDataset;

    expect(() =>
      createAtlasStrategyResearchDataset(mixedSourceDataset),
    ).toThrow(
      "Every dataset entry must match its dataset identity, version, and source.",
    );
  });

  it("fails closed when a technical fixture expectation disagrees with the rule", () => {
    const technicalDataset = createTechnicalTattooResearchDataset();
    const invalidExpectationDataset = {
      ...technicalDataset,
      entries: technicalDataset.entries.map((entry, index) =>
        index === 0
          ? { ...entry, expectedDisposition: "NO_TRADE" as const }
          : entry,
      ),
    };

    expect(() =>
      assessStrategyResearchDataset({
        dataset: invalidExpectationDataset,
        generatedAt: "2026-08-12T22:05:00.000Z",
      }),
    ).toThrow("Technical dataset expectation failed");
  });

  it("rejects a report whose coverage does not form complete partitions", () => {
    const report = assessStrategyResearchDataset({
      dataset: createTechnicalTattooResearchDataset(),
      generatedAt: "2026-08-12T22:05:00.000Z",
    });

    expect(() =>
      createAtlasStrategyResearchDatasetQualityReport({
        ...report,
        coverage: { ...report.coverage, noTrade: 2 },
      }),
    ).toThrow("Dataset report coverage partitions are inconsistent.");
  });

  it("admits a complete founder-evidence dataset without unlocking risk or execution", () => {
    const dataset = createFounderDataset();

    const admission = admitFounderEvidenceDataset({
      manifest: createFounderEvidenceIntakeManifest(),
      dataset,
      admissionId: "founder-admission-0001",
      admittedAt: "2026-08-12T22:35:00.000Z",
    });

    expect(admission).toMatchObject({
      manifestId: "atlas-core-tattoo-founder-intake-v0-1",
      dataset: {
        source: "FOUNDER_EVIDENCE",
        mode: "RESEARCH",
        entries: [{ expectedDisposition: undefined }],
      },
      integrity: { status: "VERIFIED", admittedEntries: 1 },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("assembles complete founder capture packets before admission", () => {
    const manifest = createFounderEvidenceIntakeManifest();
    const packet = createFounderCapturePacket();
    const dataset = createFounderEvidenceDatasetFromCapturePackets({
      manifest,
      createdAt: "2026-08-12T22:31:00.000Z",
      packets: [packet],
      verifiedAt: "2026-08-12T22:31:00.000Z",
      artifactContents: [createFounderArtifactContents(packet)],
    });

    expect(dataset).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      entries: [
        {
          entryId: "founder-entry-first-stage-0001",
          researchRecord: { review: { status: "PENDING" } },
        },
      ],
    });
    expect(
      admitFounderEvidenceDataset({
        manifest,
        dataset,
        admissionId: "founder-admission-from-capture-0001",
        admittedAt: "2026-08-12T22:35:00.000Z",
      }).execution.status,
    ).toBe("UNAVAILABLE");
  });

  it("rejects a capture packet that contains a completed review", () => {
    const packet = createFounderCapturePacket();

    expect(() =>
      createFounderEvidenceDatasetFromCapturePackets({
        manifest: createFounderEvidenceIntakeManifest(),
        createdAt: "2026-08-12T22:31:00.000Z",
        packets: [
          {
            ...packet,
            datasetEntry: {
              ...packet.datasetEntry,
              researchRecord: {
                ...packet.datasetEntry.researchRecord,
                review: {
                  status: "SUPPORTED",
                  reviewedAt: "2026-08-12T22:01:00.000Z",
                },
              },
            },
          },
        ],
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifactContents: [createFounderArtifactContents(packet)],
      }),
    ).toThrow("Founder evidence must remain PENDING");
  });

  it("rejects a founder capture packet without verified screenshot content", () => {
    const packet = createFounderCapturePacket();
    const artifact = packet.datasetEntry.researchRecord.evidence.artifacts[0];
    if (artifact === undefined) {
      throw new Error("Expected a founder chart artifact.");
    }

    expect(() =>
      createFounderEvidenceDatasetFromCapturePackets({
        manifest: createFounderEvidenceIntakeManifest(),
        createdAt: "2026-08-12T22:31:00.000Z",
        packets: [
          {
            ...packet,
            datasetEntry: {
              ...packet.datasetEntry,
              researchRecord: {
                ...packet.datasetEntry.researchRecord,
                evidence: {
                  ...packet.datasetEntry.researchRecord.evidence,
                  artifacts: [{ ...artifact, integrity: undefined }],
                },
              },
            },
          },
        ],
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifactContents: [createFounderArtifactContents(packet)],
      }),
    ).toThrow("requires a timestamped, SHA-256-verified 15m structure");
  });

  it("verifies founder screenshot bytes locally against the declared digest", () => {
    const packet = createFounderCapturePacket();
    const report = verifyFounderEvidenceCapturePacketArtifactIntegrity({
      packet,
      verifiedAt: "2026-08-12T22:31:00.000Z",
      artifacts: [
        {
          reference: founderStructureScreenshot.reference,
          content: founderStructureScreenshotContent,
        },
      ],
    });

    expect(report).toMatchObject({
      packetId: packet.packetId,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      state: "VERIFIED",
      integrity: { algorithm: "SHA-256", verifiedArtifacts: 1 },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("rejects founder screenshot bytes that do not match their declared digest", () => {
    expect(() =>
      verifyFounderEvidenceCapturePacketArtifactIntegrity({
        packet: createFounderCapturePacket(),
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifacts: [
          {
            reference: founderStructureScreenshot.reference,
            content: new Uint8Array([0, 1, 2]),
          },
        ],
      }),
    ).toThrow("does not match its declared SHA-256 digest");
  });

  it("reports a v2 founder capture as ready only after local screenshot verification", () => {
    const packet = createFounderCapturePacket();

    const report = preflightFounderEvidenceCapturePacket({
      packet,
      checkedAt: "2026-08-12T22:31:00.000Z",
      artifacts: createFounderArtifactContents(packet).artifacts,
    });

    expect(report).toMatchObject({
      packetId: packet.packetId,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      state: "READY_FOR_ADMISSION",
      packet: { schemaVersion: "v2", chartScreenshotCount: 1 },
      integrity: { status: "VERIFIED", verifiedArtifacts: 1 },
      issues: [],
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("reports a structured correction code when screenshot bytes do not match", () => {
    const packet = createFounderCapturePacket();

    const report = preflightFounderEvidenceCapturePacket({
      packet,
      checkedAt: "2026-08-12T22:31:00.000Z",
      artifacts: [
        {
          reference: founderStructureScreenshot.reference,
          content: new Uint8Array([0, 1, 2]),
        },
      ],
    });

    expect(report).toMatchObject({
      state: "REQUIRES_CORRECTION",
      integrity: { status: "NOT_VERIFIED", verifiedArtifacts: 0 },
      issues: ["SCREENSHOT_DIGEST_MISMATCH"],
    });
  });

  it("reports a structured correction code when original screenshot bytes are missing", () => {
    const packet = createFounderCapturePacket();

    const report = preflightFounderEvidenceCapturePacket({
      packet,
      checkedAt: "2026-08-12T22:31:00.000Z",
      artifacts: [],
    });

    expect(report).toMatchObject({
      state: "REQUIRES_CORRECTION",
      integrity: { status: "NOT_VERIFIED", verifiedArtifacts: 0 },
      issues: ["SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED"],
    });
  });

  it("reports a structured correction code for legacy packets and premature checks", () => {
    const packet = createFounderCapturePacket();

    const legacyReport = preflightFounderEvidenceCapturePacket({
      packet: { ...packet, schemaVersion: "v1" },
      checkedAt: "2026-08-12T22:31:00.000Z",
      artifacts: createFounderArtifactContents(packet).artifacts,
    });
    const prematureReport = preflightFounderEvidenceCapturePacket({
      packet,
      checkedAt: "2026-08-12T22:30:29.000Z",
      artifacts: createFounderArtifactContents(packet).artifacts,
    });

    expect(legacyReport).toMatchObject({
      state: "REQUIRES_CORRECTION",
      issues: ["LEGACY_PACKET_VERSION"],
    });
    expect(prematureReport).toMatchObject({
      state: "REQUIRES_CORRECTION",
      issues: ["VERIFICATION_TIME_PREMATURE"],
    });
  });

  it("summarizes a ready founder capture batch without admitting it", () => {
    const packet = createFounderCapturePacket();

    const report = preflightFounderEvidenceCapturePacketBatch({
      batchId: "founder-capture-batch-0001",
      checkedAt: "2026-08-12T22:31:00.000Z",
      packets: [packet],
      artifactContents: [createFounderArtifactContents(packet)],
    });

    expect(report).toMatchObject({
      batchId: "founder-capture-batch-0001",
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      packetCount: 1,
      state: "READY_FOR_ADMISSION",
      integrity: {
        status: "VERIFIED",
        readyPackets: 1,
        packetsRequiringCorrection: 0,
      },
      packets: [
        {
          packetId: packet.packetId,
          state: "READY_FOR_ADMISSION",
          issues: [],
        },
      ],
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(report).not.toHaveProperty("entries");
    expect(report).not.toHaveProperty("pnl");
  });

  it("returns packet correction codes for an incomplete founder capture batch", () => {
    const packet = createFounderCapturePacket();

    const report = preflightFounderEvidenceCapturePacketBatch({
      batchId: "founder-capture-batch-0002",
      checkedAt: "2026-08-12T22:31:00.000Z",
      packets: [packet],
      artifactContents: [{ packetId: packet.packetId, artifacts: [] }],
    });

    expect(report).toMatchObject({
      state: "REQUIRES_CORRECTION",
      integrity: {
        status: "NOT_VERIFIED",
        readyPackets: 0,
        packetsRequiringCorrection: 1,
      },
      packets: [
        {
          packetId: packet.packetId,
          state: "REQUIRES_CORRECTION",
          issues: ["SCREENSHOT_BYTES_INCOMPLETE_OR_UNEXPECTED"],
        },
      ],
    });
  });

  it("rejects capture batches whose packet and byte collections do not align", () => {
    const packet = createFounderCapturePacket();

    expect(() =>
      preflightFounderEvidenceCapturePacketBatch({
        batchId: "founder-capture-batch-0003",
        checkedAt: "2026-08-12T22:31:00.000Z",
        packets: [packet],
        artifactContents: [],
      }),
    ).toThrow("requires exactly one local screenshot-byte collection");
  });

  it("keeps v1 packets readable but blocks them from the active v2 assembly path", () => {
    const packet = createFounderCapturePacket();

    expect(() =>
      createFounderEvidenceDatasetFromCapturePackets({
        manifest: createFounderEvidenceIntakeManifest(),
        createdAt: "2026-08-12T22:31:00.000Z",
        packets: [{ ...packet, schemaVersion: "v1" }],
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifactContents: [createFounderArtifactContents(packet)],
      }),
    ).toThrow("requires a v2 capture packet with verified screenshot content");
  });

  it("requires original screenshot bytes for every v2 capture packet", () => {
    const packet = createFounderCapturePacket();

    expect(() =>
      createFounderEvidenceDatasetFromCapturePackets({
        manifest: createFounderEvidenceIntakeManifest(),
        createdAt: "2026-08-12T22:31:00.000Z",
        packets: [packet],
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifactContents: [],
      }),
    ).toThrow("requires exactly one local screenshot-byte collection");
  });

  it("rejects screenshot bytes that do not cover exactly the packet screenshots", () => {
    const packet = createFounderCapturePacket();

    expect(() =>
      createFounderEvidenceDatasetFromCapturePackets({
        manifest: createFounderEvidenceIntakeManifest(),
        createdAt: "2026-08-12T22:31:00.000Z",
        packets: [packet],
        verifiedAt: "2026-08-12T22:31:00.000Z",
        artifactContents: [
          {
            packetId: packet.packetId,
            artifacts: [
              {
                reference: "founder-evidence/other.png",
                content: founderStructureScreenshotContent,
              },
            ],
          },
        ],
      }),
    ).toThrow("must receive bytes for exactly the packet chart screenshots");
  });

  it("publishes a capture profile without any market example or write authority", () => {
    const profile = createFounderEvidenceCaptureProfile();

    expect(profile).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      packet: {
        state: "COMPLETE_FOR_ADMISSION",
        artifactIntegrity: {
          requiredForChartScreenshots: true,
          algorithm: "SHA-256",
        },
        requiredArtifacts: {
          structure: "15m",
          executionWhenObserved: ["1m", "5m"],
        },
        pendingReviewRequired: true,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(profile).not.toHaveProperty("entries");
    expect(profile).not.toHaveProperty("pnl");
  });

  it("publishes a requirements-only founder capture draft template", () => {
    const draft = createFounderEvidenceCaptureDraftTemplate();

    expect(draft).toMatchObject({
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      intake: { datasetId: FOUNDER_TATTOO_DATASET_ID },
      targetPacket: {
        kind: "atlas.strategy-research-founder-evidence-capture-packet",
        schemaVersion: "v2",
        captureState: "COMPLETE_FOR_ADMISSION",
      },
      captureRequirements: {
        structureInterval: "15m",
        executionIntervalsWhenObserved: ["1m", "5m"],
        screenshotDigestAlgorithm: "SHA-256",
        reviewStatusBeforeAdmission: "PENDING",
      },
      safeguards: {
        templateContainsEvidence: false,
        preflightRequiredBeforeAssembly: true,
        researchStatus: "NOT_VALIDATED",
        riskStatus: "NOT_EVALUATED",
        executionStatus: "UNAVAILABLE",
      },
    });
    expect(draft.sections.map((section) => section.id)).toEqual([
      "IDENTITY_AND_TIMING",
      "CLOSED_BAR_FACTS",
      "CHART_ARTIFACTS",
      "LOCAL_PREFLIGHT",
    ]);
    expect(draft).not.toHaveProperty("entries");
    expect(draft).not.toHaveProperty("pnl");
  });

  it("rejects founder evidence that claims an execution response without a matching chart", () => {
    const technicalDataset = createTechnicalTattooResearchDataset();
    const fixture = technicalDataset.entries.find(
      (entry) => entry.case === "CONFIRMED_CANDIDATE",
    );

    if (fixture === undefined) {
      throw new Error("Expected a confirmed technical fixture.");
    }

    const dataset = createAtlasStrategyResearchDataset({
      kind: "atlas.strategy-research-dataset",
      schemaVersion: "v1",
      datasetId: FOUNDER_TATTOO_DATASET_ID,
      datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
      source: "FOUNDER_EVIDENCE",
      mode: "RESEARCH",
      createdAt: "2026-08-12T22:30:00.000Z",
      entries: [
        {
          ...fixture,
          entryId: "founder-entry-without-execution-chart-0001",
          datasetId: FOUNDER_TATTOO_DATASET_ID,
          datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
          source: "FOUNDER_EVIDENCE",
          expectedDisposition: undefined,
          researchRecord: {
            ...fixture.researchRecord,
            recordId: "founder-record-without-execution-chart-0001",
            evidence: {
              ...fixture.researchRecord.evidence,
              artifacts: [founderStructureScreenshot],
            },
          },
          tattooRuleInput: {
            ...fixture.tattooRuleInput,
            evaluationId: "founder-evaluation-without-execution-chart-0001",
          },
        },
      ],
    });

    expect(() =>
      admitFounderEvidenceDataset({
        manifest: createFounderEvidenceIntakeManifest(),
        dataset,
        admissionId: "founder-admission-0002",
        admittedAt: "2026-08-12T22:35:00.000Z",
      }),
    ).toThrow(
      "requires a timestamped, SHA-256-verified execution chart screenshot",
    );
  });
});

const founderStructureScreenshotContent = new Uint8Array([
  65, 116, 108, 97, 115, 32, 102, 111, 117, 110, 100, 101, 114, 32, 101, 118,
  105, 100, 101, 110, 99, 101, 32, 115, 116, 114, 117, 99, 116, 117, 114, 101,
]);

const founderStructureScreenshot = {
  kind: "CHART_SCREENSHOT" as const,
  reference: "founder-evidence/long-example-0001/structure-15m.png",
  capturedAt: "2026-08-12T22:00:00.000Z",
  timeframe: "15m" as const,
  integrity: {
    algorithm: "SHA-256" as const,
    contentDigest: createHash("sha256")
      .update(founderStructureScreenshotContent)
      .digest("hex"),
  },
};

function createFounderDataset(): AtlasStrategyResearchDataset {
  const technicalDataset = createTechnicalTattooResearchDataset();
  const fixture = technicalDataset.entries.find(
    (entry) => entry.case === "FIRST_ENTRY_CANDIDATE",
  );

  if (fixture === undefined) {
    throw new Error("Expected a first-entry technical fixture.");
  }

  return createAtlasStrategyResearchDataset({
    kind: "atlas.strategy-research-dataset",
    schemaVersion: "v1",
    datasetId: FOUNDER_TATTOO_DATASET_ID,
    datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    createdAt: "2026-08-12T22:30:00.000Z",
    entries: [
      {
        ...fixture,
        entryId: "founder-entry-first-stage-0001",
        datasetId: FOUNDER_TATTOO_DATASET_ID,
        datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
        source: "FOUNDER_EVIDENCE",
        expectedDisposition: undefined,
        researchRecord: {
          ...fixture.researchRecord,
          recordId: "founder-record-first-stage-0001",
          evidence: {
            ...fixture.researchRecord.evidence,
            artifacts: [founderStructureScreenshot],
          },
        },
        tattooRuleInput: {
          ...fixture.tattooRuleInput,
          evaluationId: "founder-evaluation-first-stage-0001",
        },
      },
    ],
  });
}

function createFounderCapturePacket() {
  const dataset = createFounderDataset();
  const [datasetEntry] = dataset.entries;
  if (datasetEntry === undefined) {
    throw new Error("Expected a founder evidence entry.");
  }

  return {
    kind: "atlas.strategy-research-founder-evidence-capture-packet" as const,
    schemaVersion: "v2" as const,
    packetId: "founder-capture-first-stage-0001",
    source: "FOUNDER_EVIDENCE" as const,
    mode: "RESEARCH" as const,
    capturedAt: "2026-08-12T22:30:30.000Z",
    intake: {
      manifestId: "atlas-core-tattoo-founder-intake-v0-1",
      datasetId: FOUNDER_TATTOO_DATASET_ID,
      datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
    },
    capture: {
      state: "COMPLETE_FOR_ADMISSION" as const,
      observedAt: "2026-08-12T22:00:00.000Z",
      provenance: "MANUAL_CHART_OBSERVATION" as const,
    },
    datasetEntry,
    research: {
      status: "NOT_VALIDATED" as const,
      reason: "Capture completeness is not strategy validation.",
    },
    risk: {
      status: "NOT_EVALUATED" as const,
      reason: "Capture completeness cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE" as const,
      reason: "Capture completeness cannot create execution authority.",
    },
  };
}

function createFounderArtifactContents(
  packet: ReturnType<typeof createFounderCapturePacket>,
) {
  return {
    packetId: packet.packetId,
    artifacts: [
      {
        reference: founderStructureScreenshot.reference,
        content: founderStructureScreenshotContent,
      },
    ],
  };
}
