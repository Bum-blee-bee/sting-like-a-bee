import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_CONTRACT_VERSION,
  createAtlasStrategyResearchEvidenceReview,
  createAtlasCoreResearchContextAnnotation,
  createAtlasStrategyResearchEvidenceArchiveAuditReport,
  createAtlasStrategyResearchDataset,
  type AtlasStrategyResearchDataset,
} from "@atlas/contracts";
import {
  admitFounderEvidenceDataset,
  createFounderEvidenceIntakeManifest,
  createTechnicalTattooResearchDataset,
  FOUNDER_TATTOO_DATASET_ID,
  FOUNDER_TATTOO_DATASET_VERSION,
} from "@atlas/strategy-research-dataset";
import {
  auditAtlasCoreResearchContextAnnotationLedger,
  auditStrategyResearchEvidenceArchive,
  auditStrategyResearchEvidenceReviewLedger,
  auditStrategyResearchReviewSessionLedger,
  assessStrategyResearchProtocolReadiness,
  assessStrategyResearchReviewSessionEligibility,
  createAtlasCoreTattooResearchProtocol,
  createEvidenceArchiveDigest,
  createEvidenceReviewLedgerDigest,
  createResearchContextAnnotationLedgerDigest,
  createReviewSessionLedgerDigest,
  freezeStrategyResearchReviewSession,
  LocalStrategyResearchEvidenceArchive,
  LocalAtlasCoreResearchContextAnnotationLedger,
  LocalStrategyResearchEvidenceReviewLedger,
  LocalStrategyResearchReviewSessionLedger,
} from "@atlas/strategy-research-archive";

describe("Local Strategy Research Evidence Archive", () => {
  it("preserves an admitted founder dataset with a deterministic integrity digest", async () => {
    const filePath = await temporaryArchivePath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-archive-admission-0001",
      admittedAt: "2026-08-12T22:45:00.000Z",
    });
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath,
      createdAt: "2026-08-12T22:40:00.000Z",
    });

    const entry = await archive.append({
      archiveEntryId: "research-archive-entry-0001",
      archivedAt: "2026-08-12T22:46:00.000Z",
      manifest,
      admission,
    });
    const reloaded = await archive.load();

    expect(reloaded.entries).toEqual([entry]);
    expect(entry.integrity.contentDigest).toBe(
      createEvidenceArchiveDigest({ manifest, admission }),
    );
    expect(reloaded).toMatchObject({
      mode: "RESEARCH",
      entries: [
        {
          admission: { integrity: { status: "VERIFIED" } },
        },
      ],
    });

    const persisted = JSON.parse(await readFile(filePath, "utf8")) as {
      readonly entries: readonly unknown[];
    };
    expect(persisted.entries).toHaveLength(1);

    const audit = auditStrategyResearchEvidenceArchive({
      archive: reloaded,
      auditId: "research-archive-audit-0001",
      auditedAt: "2026-08-12T22:47:00.000Z",
    });
    expect(audit).toMatchObject({
      state: "VERIFIED",
      coverage: {
        admittedDatasets: 1,
        evidenceRecords: 1,
        longDirections: 1,
        shortDirections: 0,
        firstEntryCandidates: 1,
        timestampedStructureScreenshots: 1,
        timestampedExecutionScreenshots: 0,
      },
      integrity: {
        status: "VERIFIED",
        verifiedArchiveEntries: 1,
        verifiedContentDigests: 1,
      },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("reports an empty archive without inventing a research verdict", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: await temporaryArchivePath(),
      createdAt: "2026-08-12T22:40:00.000Z",
    });

    const audit = auditStrategyResearchEvidenceArchive({
      archive: await archive.load(),
      auditId: "research-archive-audit-empty-0001",
      auditedAt: "2026-08-12T22:41:00.000Z",
    });

    expect(audit).toMatchObject({
      state: "EMPTY",
      coverage: { admittedDatasets: 0, evidenceRecords: 0 },
      integrity: {
        status: "VERIFIED",
        verifiedArchiveEntries: 0,
        verifiedContentDigests: 0,
      },
    });

    const readiness = assessStrategyResearchProtocolReadiness({
      protocol: createAtlasCoreTattooResearchProtocol(),
      audit,
      reportId: "research-protocol-readiness-empty-0001",
      evaluatedAt: "2026-08-13T08:20:00.000Z",
    });

    expect(readiness).toMatchObject({
      mode: "RESEARCH",
      state: "CAPTURE_IN_PROGRESS",
      gates: {
        archiveIntegrity: { status: "MET" },
        evidenceRecords: { minimum: 24, observed: 0, status: "PENDING" },
        longDirections: { minimum: 8, observed: 0, status: "PENDING" },
        shortDirections: { minimum: 8, observed: 0, status: "PENDING" },
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(readiness).not.toHaveProperty("pnl");
    expect(readiness).not.toHaveProperty("proposedAction");
  });

  it("opens only protocol review when a varied corpus meets every readiness gate", () => {
    const audit = createAtlasStrategyResearchEvidenceArchiveAuditReport({
      kind: "atlas.strategy-research-evidence-archive-audit-report",
      schemaVersion:
        ATLAS_STRATEGY_RESEARCH_EVIDENCE_ARCHIVE_AUDIT_CONTRACT_VERSION,
      auditId: "research-archive-audit-ready-0001",
      archiveId: "research-archive-ready-0001",
      mode: "RESEARCH",
      auditedAt: "2026-08-13T08:20:00.000Z",
      inputs: { archiveEntryIds: ["research-archive-entry-ready-0001"] },
      state: "VERIFIED",
      coverage: {
        admittedDatasets: 1,
        evidenceRecords: 24,
        longDirections: 12,
        shortDirections: 12,
        firstEntryCandidates: 4,
        confirmedCandidates: 8,
        noTrade: 4,
        invalidated: 4,
        awaitingConfirmation: 2,
        awaitingData: 2,
        timestampedStructureScreenshots: 24,
        timestampedExecutionScreenshots: 8,
      },
      integrity: {
        status: "VERIFIED",
        verifiedArchiveEntries: 1,
        verifiedContentDigests: 1,
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Evidence archive audit cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason: "Evidence archive audit cannot create execution authority.",
      },
    });

    const readiness = assessStrategyResearchProtocolReadiness({
      protocol: createAtlasCoreTattooResearchProtocol(),
      audit,
      reportId: "research-protocol-readiness-ready-0001",
      evaluatedAt: "2026-08-13T08:21:00.000Z",
    });

    expect(readiness).toMatchObject({
      state: "READY_FOR_PROTOCOL_REVIEW",
      gates: {
        evidenceRecords: { status: "MET" },
        noTrade: { status: "MET" },
        invalidated: { status: "MET" },
        timestampedExecutionScreenshots: { status: "MET" },
      },
      research: { status: "NOT_VALIDATED" },
      execution: { status: "UNAVAILABLE" },
    });
  });

  it("fails closed when an existing archive would duplicate a dataset version", async () => {
    const filePath = await temporaryArchivePath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-archive-admission-0002",
      admittedAt: "2026-08-12T22:45:00.000Z",
    });
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath,
      createdAt: "2026-08-12T22:40:00.000Z",
    });

    await archive.append({
      archiveEntryId: "research-archive-entry-0002",
      archivedAt: "2026-08-12T22:46:00.000Z",
      manifest,
      admission,
    });

    const secondAdmission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-archive-admission-0002b",
      admittedAt: "2026-08-12T22:47:00.000Z",
    });

    await expect(
      archive.append({
        archiveEntryId: "research-archive-entry-0003",
        archivedAt: "2026-08-12T22:48:00.000Z",
        manifest,
        admission: secondAdmission,
      }),
    ).rejects.toThrow(
      "evidence archive dataset versions must not contain duplicates",
    );
  });

  it("detects a changed persisted admission payload", async () => {
    const filePath = await temporaryArchivePath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-archive-admission-0003",
      admittedAt: "2026-08-12T22:45:00.000Z",
    });
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath,
      createdAt: "2026-08-12T22:40:00.000Z",
    });

    await archive.append({
      archiveEntryId: "research-archive-entry-0004",
      archivedAt: "2026-08-12T22:46:00.000Z",
      manifest,
      admission,
    });

    const persisted = JSON.parse(await readFile(filePath, "utf8")) as {
      entries: Array<{ admission: { risk: { reason: string } } }>;
    };
    const persistedEntry = persisted.entries[0];
    if (persistedEntry === undefined) {
      throw new Error("Expected a persisted evidence archive entry.");
    }
    persistedEntry.admission.risk.reason = "Changed after admission.";
    await writeFile(filePath, `${JSON.stringify(persisted)}\n`, "utf8");

    await expect(archive.load()).rejects.toThrow(
      "Evidence archive content digest verification failed",
    );
  });

  it("preserves a fact-only evidence review in a separately auditable ledger", async () => {
    const archivePath = await temporaryArchivePath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-review-admission-0001",
      admittedAt: "2026-08-13T09:00:00.000Z",
    });
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: archivePath,
      createdAt: "2026-08-13T08:55:00.000Z",
    });
    const archiveEntry = await archive.append({
      archiveEntryId: "research-review-archive-entry-0001",
      archivedAt: "2026-08-13T09:01:00.000Z",
      manifest,
      admission,
    });
    const datasetEntry = dataset.entries[0];
    if (datasetEntry === undefined) {
      throw new Error("Expected a founder dataset entry.");
    }

    const review = createAtlasStrategyResearchEvidenceReview({
      kind: "atlas.strategy-research-evidence-review",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_CONTRACT_VERSION,
      reviewId: "founder-evidence-review-0001",
      reviewedAt: "2026-08-13T09:02:00.000Z",
      source: "atlas-research-review",
      mode: "RESEARCH",
      reviewer: { reviewerId: "founder", role: "FOUNDER" },
      evidence: {
        archiveId: "atlas-local-research-evidence-archive-v0-1",
        archiveEntryId: archiveEntry.archiveEntryId,
        admissionId: admission.admissionId,
        datasetId: dataset.datasetId,
        datasetVersion: dataset.datasetVersion,
        datasetEntryId: datasetEntry.entryId,
        recordId: datasetEntry.researchRecord.recordId,
        tattooRuleEvaluationId: datasetEntry.tattooRuleInput.evaluationId,
        contentDigest: archiveEntry.integrity.contentDigest,
      },
      disposition: "FACTS_CONFIRMED",
      rationale: {
        reasonCodes: ["STRUCTURE_CONFIRMED", "CLOSED_BAR_FACTS_CONFIRMED"],
      },
      risk: {
        status: "NOT_EVALUATED",
        reason: "Evidence review cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE",
        reason: "Evidence review cannot create execution authority.",
      },
    });
    const ledger = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: await temporaryReviewLedgerPath(),
      createdAt: "2026-08-13T08:55:00.000Z",
    });
    const ledgerEntry = await ledger.append({
      ledgerEntryId: "research-review-ledger-entry-0001",
      recordedAt: "2026-08-13T09:03:00.000Z",
      archive: await archive.load(),
      review,
    });

    expect(ledgerEntry.integrity.contentDigest).toBe(
      createEvidenceReviewLedgerDigest({ review }),
    );

    const audit = auditStrategyResearchEvidenceReviewLedger({
      ledger: await ledger.load(),
      auditId: "research-review-ledger-audit-0001",
      auditedAt: "2026-08-13T09:04:00.000Z",
    });
    expect(audit).toMatchObject({
      state: "VERIFIED",
      coverage: { reviewedEvidence: 1, factsConfirmed: 1 },
      integrity: {
        status: "VERIFIED",
        verifiedLedgerEntries: 1,
        verifiedContentDigests: 1,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(audit).not.toHaveProperty("pnl");
  });

  it("fails closed when a persisted review decision is changed", async () => {
    const filePath = await temporaryReviewLedgerPath();
    const archivePath = await temporaryArchivePath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-review-admission-tamper-0001",
      admittedAt: "2026-08-13T09:00:00.000Z",
    });
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: archivePath,
      createdAt: "2026-08-13T08:55:00.000Z",
    });
    const archiveEntry = await archive.append({
      archiveEntryId: "research-review-archive-entry-tamper-0001",
      archivedAt: "2026-08-13T09:01:00.000Z",
      manifest,
      admission,
    });
    const datasetEntry = dataset.entries[0];
    if (datasetEntry === undefined) {
      throw new Error("Expected a founder dataset entry.");
    }
    const ledger = new LocalStrategyResearchEvidenceReviewLedger({
      filePath,
      createdAt: "2026-08-13T08:55:00.000Z",
    });
    const review = createReviewFixture({
      archiveEntryId: archiveEntry.archiveEntryId,
      admissionId: admission.admissionId,
      datasetId: dataset.datasetId,
      datasetVersion: dataset.datasetVersion,
      datasetEntryId: datasetEntry.entryId,
      recordId: datasetEntry.researchRecord.recordId,
      tattooRuleEvaluationId: datasetEntry.tattooRuleInput.evaluationId,
      contentDigest: archiveEntry.integrity.contentDigest,
    });
    await ledger.append({
      ledgerEntryId: "research-review-ledger-entry-tamper-0001",
      recordedAt: "2026-08-13T09:03:00.000Z",
      archive: await archive.load(),
      review,
    });

    const persisted = JSON.parse(await readFile(filePath, "utf8")) as {
      entries: Array<{ review: { rationale: { notes?: string } } }>;
    };
    const entry = persisted.entries[0];
    if (entry === undefined) {
      throw new Error("Expected a persisted review ledger entry.");
    }
    entry.review.rationale.notes = "Changed after review.";
    await writeFile(filePath, `${JSON.stringify(persisted)}\n`, "utf8");

    await expect(ledger.load()).rejects.toThrow(
      "Evidence review ledger content digest verification failed",
    );
  });

  it("freezes an exhaustive, independently reviewed sample only after every gate is met", async () => {
    const archivePath = await temporaryArchivePath();
    const reviewLedgerPath = await temporaryReviewLedgerPath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "founder-frozen-session-admission-0001",
      admittedAt: "2026-08-13T10:00:00.000Z",
    });
    const archiveStore = new LocalStrategyResearchEvidenceArchive({
      filePath: archivePath,
      createdAt: "2026-08-13T09:55:00.000Z",
    });
    const archiveEntry = await archiveStore.append({
      archiveEntryId: "frozen-session-archive-entry-0001",
      archivedAt: "2026-08-13T10:01:00.000Z",
      manifest,
      admission,
    });
    const datasetEntry = dataset.entries[0];
    if (datasetEntry === undefined) {
      throw new Error("Expected a founder dataset entry.");
    }
    const reviewStore = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: reviewLedgerPath,
      createdAt: "2026-08-13T09:55:00.000Z",
    });
    const review = createReviewFixture({
      archiveEntryId: archiveEntry.archiveEntryId,
      admissionId: admission.admissionId,
      datasetId: dataset.datasetId,
      datasetVersion: dataset.datasetVersion,
      datasetEntryId: datasetEntry.entryId,
      recordId: datasetEntry.researchRecord.recordId,
      tattooRuleEvaluationId: datasetEntry.tattooRuleInput.evaluationId,
      contentDigest: archiveEntry.integrity.contentDigest,
      reviewedAt: "2026-08-13T10:02:00.000Z",
    });
    const reviewLedgerEntry = await reviewStore.append({
      ledgerEntryId: "frozen-session-review-ledger-entry-0001",
      recordedAt: "2026-08-13T10:03:00.000Z",
      archive: await archiveStore.load(),
      review,
    });
    const archived = await archiveStore.load();
    const reviewed = await reviewStore.load();
    const archiveAudit = auditStrategyResearchEvidenceArchive({
      archive: archived,
      auditId: "frozen-session-archive-audit-0001",
      auditedAt: "2026-08-13T10:04:00.000Z",
    });
    const protocol = createMinimalReviewSessionProtocol();
    const protocolReadiness = assessStrategyResearchProtocolReadiness({
      protocol,
      audit: archiveAudit,
      reportId: "frozen-session-protocol-readiness-0001",
      evaluatedAt: "2026-08-13T10:04:00.000Z",
    });
    const reviewAudit = auditStrategyResearchEvidenceReviewLedger({
      ledger: reviewed,
      auditId: "frozen-session-review-audit-0001",
      auditedAt: "2026-08-13T10:04:00.000Z",
    });
    const eligibility = assessStrategyResearchReviewSessionEligibility({
      protocol,
      protocolReadiness,
      archive: archived,
      archiveAudit,
      evidenceReviewLedger: reviewed,
      evidenceReviewAudit: reviewAudit,
      reportId: "frozen-session-eligibility-0001",
      evaluatedAt: "2026-08-13T10:04:00.000Z",
    });

    expect(eligibility).toMatchObject({
      state: "READY_TO_FREEZE_SAMPLE",
      coverage: {
        archivedEvidence: 1,
        reviewedEvidence: 1,
        unreviewedEvidence: 0,
      },
      gates: { fullReviewCoverage: { status: "MET" } },
    });

    const session = freezeStrategyResearchReviewSession({
      eligibility,
      protocol,
      protocolReadiness,
      archive: archived,
      archiveAudit,
      evidenceReviewLedger: reviewed,
      evidenceReviewAudit: reviewAudit,
      sessionId: "frozen-review-session-0001",
      createdAt: "2026-08-13T10:06:00.000Z",
    });
    expect(session).toMatchObject({
      mode: "RESEARCH",
      sample: {
        selectionMethod: "ALL_ADMITTED_EVIDENCE",
        items: [
          {
            archiveEntryId: archiveEntry.archiveEntryId,
            datasetEntryId: datasetEntry.entryId,
            evidenceReviewLedgerEntryId: reviewLedgerEntry.ledgerEntryId,
            reviewId: review.reviewId,
            reviewDisposition: "FACTS_CONFIRMED",
          },
        ],
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });

    const sessionLedger = new LocalStrategyResearchReviewSessionLedger({
      filePath: await temporaryReviewSessionLedgerPath(),
      createdAt: "2026-08-13T10:05:00.000Z",
    });
    const sessionLedgerEntry = await sessionLedger.append({
      ledgerEntryId: "frozen-review-session-ledger-entry-0001",
      recordedAt: "2026-08-13T10:06:00.000Z",
      eligibility,
      protocol,
      protocolReadiness,
      archive: archived,
      archiveAudit,
      evidenceReviewLedger: reviewed,
      evidenceReviewAudit: reviewAudit,
      sessionId: session.sessionId,
      createdAt: session.createdAt,
    });
    expect(sessionLedgerEntry.integrity.contentDigest).toBe(
      createReviewSessionLedgerDigest({ session }),
    );
    const sessionAudit = auditStrategyResearchReviewSessionLedger({
      ledger: await sessionLedger.load(),
      auditId: "frozen-review-session-ledger-audit-0001",
      auditedAt: "2026-08-13T10:07:00.000Z",
    });
    expect(sessionAudit).toMatchObject({
      state: "VERIFIED",
      coverage: { frozenSessions: 1, frozenEvidence: 1, factsConfirmed: 1 },
      research: { status: "NOT_VALIDATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(sessionAudit).not.toHaveProperty("pnl");
  });

  it("refuses to freeze a sample while any archived evidence lacks a review", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: await temporaryArchivePath(),
      createdAt: "2026-08-13T10:10:00.000Z",
    });
    const emptyReviewLedger = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: await temporaryReviewLedgerPath(),
      createdAt: "2026-08-13T10:10:00.000Z",
    });
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "missing-review-admission-0001",
      admittedAt: "2026-08-13T10:11:00.000Z",
    });
    await archive.append({
      archiveEntryId: "missing-review-archive-entry-0001",
      archivedAt: "2026-08-13T10:12:00.000Z",
      manifest,
      admission,
    });
    const archived = await archive.load();
    const archiveAudit = auditStrategyResearchEvidenceArchive({
      archive: archived,
      auditId: "missing-review-archive-audit-0001",
      auditedAt: "2026-08-13T10:13:00.000Z",
    });
    const protocol = createMinimalReviewSessionProtocol();
    const protocolReadiness = assessStrategyResearchProtocolReadiness({
      protocol,
      audit: archiveAudit,
      reportId: "missing-review-protocol-readiness-0001",
      evaluatedAt: "2026-08-13T10:13:00.000Z",
    });
    const reviewAudit = auditStrategyResearchEvidenceReviewLedger({
      ledger: await emptyReviewLedger.load(),
      auditId: "missing-review-ledger-audit-0001",
      auditedAt: "2026-08-13T10:13:00.000Z",
    });
    const eligibility = assessStrategyResearchReviewSessionEligibility({
      protocol,
      protocolReadiness,
      archive: archived,
      archiveAudit,
      evidenceReviewLedger: await emptyReviewLedger.load(),
      evidenceReviewAudit: reviewAudit,
      reportId: "missing-review-eligibility-0001",
      evaluatedAt: "2026-08-13T10:13:00.000Z",
    });

    expect(eligibility).toMatchObject({
      state: "REVIEW_COVERAGE_INCOMPLETE",
      coverage: {
        archivedEvidence: 1,
        reviewedEvidence: 0,
        unreviewedEvidence: 1,
      },
      gates: {
        protocolReadiness: { status: "MET" },
        fullReviewCoverage: { status: "PENDING" },
      },
    });
    await expect(
      Promise.resolve().then(async () =>
        freezeStrategyResearchReviewSession({
          eligibility,
          protocol,
          protocolReadiness,
          archive: archived,
          archiveAudit,
          evidenceReviewLedger: await emptyReviewLedger.load(),
          evidenceReviewAudit: reviewAudit,
          sessionId: "missing-review-session-0001",
          createdAt: "2026-08-13T10:15:00.000Z",
        }),
      ),
    ).rejects.toThrow("cannot freeze before all gates are met");
  });

  it("refuses a frozen session if archive or review-ledger contents change after eligibility", async () => {
    const archivePath = await temporaryArchivePath();
    const reviewLedgerPath = await temporaryReviewLedgerPath();
    const manifest = createFounderEvidenceIntakeManifest();
    const dataset = createFounderDataset();
    const admission = admitFounderEvidenceDataset({
      manifest,
      dataset,
      admissionId: "post-eligibility-change-admission-0001",
      admittedAt: "2026-08-13T10:20:00.000Z",
    });
    const archiveStore = new LocalStrategyResearchEvidenceArchive({
      filePath: archivePath,
      createdAt: "2026-08-13T10:15:00.000Z",
    });
    const archiveEntry = await archiveStore.append({
      archiveEntryId: "post-eligibility-change-archive-entry-0001",
      archivedAt: "2026-08-13T10:21:00.000Z",
      manifest,
      admission,
    });
    const datasetEntry = dataset.entries[0];
    if (datasetEntry === undefined) {
      throw new Error("Expected a founder dataset entry.");
    }
    const reviewStore = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: reviewLedgerPath,
      createdAt: "2026-08-13T10:15:00.000Z",
    });
    await reviewStore.append({
      ledgerEntryId: "post-eligibility-change-review-entry-0001",
      recordedAt: "2026-08-13T10:23:00.000Z",
      archive: await archiveStore.load(),
      review: createReviewFixture({
        archiveEntryId: archiveEntry.archiveEntryId,
        admissionId: admission.admissionId,
        datasetId: dataset.datasetId,
        datasetVersion: dataset.datasetVersion,
        datasetEntryId: datasetEntry.entryId,
        recordId: datasetEntry.researchRecord.recordId,
        tattooRuleEvaluationId: datasetEntry.tattooRuleInput.evaluationId,
        contentDigest: archiveEntry.integrity.contentDigest,
        reviewedAt: "2026-08-13T10:22:00.000Z",
      }),
    });
    const archived = await archiveStore.load();
    const reviewed = await reviewStore.load();
    const archiveAudit = auditStrategyResearchEvidenceArchive({
      archive: archived,
      auditId: "post-eligibility-change-archive-audit-0001",
      auditedAt: "2026-08-13T10:24:00.000Z",
    });
    const protocol = createMinimalReviewSessionProtocol();
    const protocolReadiness = assessStrategyResearchProtocolReadiness({
      protocol,
      audit: archiveAudit,
      reportId: "post-eligibility-change-protocol-readiness-0001",
      evaluatedAt: "2026-08-13T10:24:00.000Z",
    });
    const reviewAudit = auditStrategyResearchEvidenceReviewLedger({
      ledger: reviewed,
      auditId: "post-eligibility-change-review-audit-0001",
      auditedAt: "2026-08-13T10:24:00.000Z",
    });
    const eligibility = assessStrategyResearchReviewSessionEligibility({
      protocol,
      protocolReadiness,
      archive: archived,
      archiveAudit,
      evidenceReviewLedger: reviewed,
      evidenceReviewAudit: reviewAudit,
      reportId: "post-eligibility-change-eligibility-0001",
      evaluatedAt: "2026-08-13T10:24:00.000Z",
    });
    const additionalDataset = createAtlasStrategyResearchDataset({
      ...dataset,
      datasetId: "atlas-core-tattoo-founder-second-v0-1",
      datasetVersion: "0.1.0",
      entries: dataset.entries.map((entry) => ({
        ...entry,
        entryId: "founder-post-eligibility-entry-0002",
        datasetId: "atlas-core-tattoo-founder-second-v0-1",
        datasetVersion: "0.1.0",
        researchRecord: {
          ...entry.researchRecord,
          recordId: "founder-post-eligibility-record-0002",
        },
        tattooRuleInput: {
          ...entry.tattooRuleInput,
          evaluationId: "founder-post-eligibility-evaluation-0002",
        },
      })),
    });
    const additionalManifest = {
      ...manifest,
      manifestId: "atlas-core-tattoo-founder-intake-second-v0-1",
      datasetId: additionalDataset.datasetId,
      datasetVersion: additionalDataset.datasetVersion,
    };
    const additionalAdmission = admitFounderEvidenceDataset({
      manifest: additionalManifest,
      dataset: additionalDataset,
      admissionId: "post-eligibility-change-admission-0002",
      admittedAt: "2026-08-13T10:25:00.000Z",
    });
    await archiveStore.append({
      archiveEntryId: "post-eligibility-change-archive-entry-0002",
      archivedAt: "2026-08-13T10:26:00.000Z",
      manifest: additionalManifest,
      admission: additionalAdmission,
    });

    const changedArchive = await archiveStore.load();
    expect(() =>
      freezeStrategyResearchReviewSession({
        eligibility,
        protocol,
        protocolReadiness,
        archive: changedArchive,
        archiveAudit,
        evidenceReviewLedger: reviewed,
        evidenceReviewAudit: reviewAudit,
        sessionId: "post-eligibility-change-session-0001",
        createdAt: "2026-08-13T10:28:00.000Z",
      }),
    ).toThrow("Evidence archive audit does not match the preserved archive");
  });
});

describe("Local Atlas Core Research Context Annotation Ledger", () => {
  it("preserves a fact-only annotation with a deterministic digest and audit", async () => {
    const filePath = await temporaryContextAnnotationLedgerPath();
    const ledger = new LocalAtlasCoreResearchContextAnnotationLedger({
      filePath,
      createdAt: "2026-08-13T13:10:00.000Z",
    });
    const annotation = createContextAnnotationFixture();

    const entry = await ledger.append({
      ledgerEntryId: "research-context-annotation-ledger-entry-0001",
      recordedAt: "2026-08-13T13:12:00.000Z",
      annotation,
    });
    const persisted = await ledger.load();

    expect(persisted.entries).toEqual([entry]);
    expect(entry.integrity.contentDigest).toBe(
      createResearchContextAnnotationLedgerDigest({ annotation }),
    );

    const audit = auditAtlasCoreResearchContextAnnotationLedger({
      ledger: persisted,
      auditId: "research-context-annotation-ledger-audit-0001",
      auditedAt: "2026-08-13T13:13:00.000Z",
    });
    expect(audit).toMatchObject({
      state: "VERIFIED",
      coverage: {
        recordedAnnotations: 1,
        reviewedAssemblies: 1,
        recordedFacts: 4,
        founderAnnotations: 0,
        researchReviewerAnnotations: 1,
      },
      integrity: {
        status: "VERIFIED",
        verifiedLedgerEntries: 1,
        verifiedContentDigests: 1,
      },
      research: { status: "NOT_VALIDATED" },
      risk: { status: "NOT_EVALUATED" },
      execution: { status: "UNAVAILABLE" },
    });
    expect(audit).not.toHaveProperty("pnl");
  });

  it("fails closed when a persisted annotation fact changes", async () => {
    const filePath = await temporaryContextAnnotationLedgerPath();
    const ledger = new LocalAtlasCoreResearchContextAnnotationLedger({
      filePath,
      createdAt: "2026-08-13T13:10:00.000Z",
    });
    await ledger.append({
      ledgerEntryId: "research-context-annotation-ledger-entry-tamper-0001",
      recordedAt: "2026-08-13T13:12:00.000Z",
      annotation: createContextAnnotationFixture(),
    });

    const persisted = JSON.parse(await readFile(filePath, "utf8")) as {
      entries: Array<{ annotation: { rationale: string[] } }>;
    };
    const entry = persisted.entries[0];
    if (entry === undefined) {
      throw new Error("Expected a persisted context annotation ledger entry.");
    }
    entry.annotation.rationale[0] = "Changed after annotation.";
    await writeFile(filePath, `${JSON.stringify(persisted)}\n`, "utf8");

    await expect(ledger.load()).rejects.toThrow(
      "Research context annotation ledger content digest verification failed",
    );
  });

  it("rejects a second annotation by the same reviewer for one frozen assembly", async () => {
    const filePath = await temporaryContextAnnotationLedgerPath();
    const ledger = new LocalAtlasCoreResearchContextAnnotationLedger({
      filePath,
      createdAt: "2026-08-13T13:10:00.000Z",
    });
    const firstAnnotation = createContextAnnotationFixture();
    await ledger.append({
      ledgerEntryId: "research-context-annotation-ledger-entry-first-0001",
      recordedAt: "2026-08-13T13:12:00.000Z",
      annotation: firstAnnotation,
    });

    const secondAnnotation = createAtlasCoreResearchContextAnnotation({
      ...firstAnnotation,
      annotationId: "research-context-annotation-ledger-fixture-0002",
      recordedAt: "2026-08-13T13:13:00.000Z",
    });
    await expect(
      ledger.append({
        ledgerEntryId: "research-context-annotation-ledger-entry-second-0001",
        recordedAt: "2026-08-13T13:14:00.000Z",
        annotation: secondAnnotation,
      }),
    ).rejects.toThrow(
      "research context annotation reviewer assembly identities must not contain duplicates",
    );
  });
});

const founderStructureScreenshot = {
  kind: "CHART_SCREENSHOT" as const,
  reference: "founder-evidence/long-example-0001/structure-15m.png",
  capturedAt: "2026-08-12T22:00:00.000Z",
  timeframe: "15m" as const,
  integrity: { algorithm: "SHA-256" as const, contentDigest: "d".repeat(64) },
};

function createFounderDataset(): AtlasStrategyResearchDataset {
  const fixture = createTechnicalTattooResearchDataset().entries.find(
    (entry) => entry.case === "FIRST_ENTRY_CANDIDATE",
  );

  if (fixture === undefined) {
    throw new Error("Expected a first-entry technical fixture.");
  }

  return createAtlasStrategyResearchDataset({
    kind: "atlas.strategy-research-dataset",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_DATASET_CONTRACT_VERSION,
    datasetId: FOUNDER_TATTOO_DATASET_ID,
    datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
    source: "FOUNDER_EVIDENCE",
    mode: "RESEARCH",
    createdAt: "2026-08-12T22:30:00.000Z",
    entries: [
      {
        ...fixture,
        entryId: "founder-archive-entry-0001",
        datasetId: FOUNDER_TATTOO_DATASET_ID,
        datasetVersion: FOUNDER_TATTOO_DATASET_VERSION,
        source: "FOUNDER_EVIDENCE",
        expectedDisposition: undefined,
        researchRecord: {
          ...fixture.researchRecord,
          recordId: "founder-archive-record-0001",
          evidence: {
            ...fixture.researchRecord.evidence,
            artifacts: [founderStructureScreenshot],
          },
        },
        tattooRuleInput: {
          ...fixture.tattooRuleInput,
          evaluationId: "founder-archive-evaluation-0001",
        },
      },
    ],
  });
}

async function temporaryArchivePath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "atlas-research-archive-"));
  return join(directory, "evidence-archive.json");
}

async function temporaryReviewLedgerPath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "atlas-review-ledger-"));
  return join(directory, "evidence-review-ledger.json");
}

async function temporaryReviewSessionLedgerPath(): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "atlas-review-session-ledger-"),
  );
  return join(directory, "review-session-ledger.json");
}

async function temporaryContextAnnotationLedgerPath(): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "atlas-context-annotation-ledger-"),
  );
  return join(directory, "context-annotation-ledger.json");
}

function createContextAnnotationFixture() {
  const input = {
    kind: "atlas-core.research-context-annotation" as const,
    schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
    annotationId: "research-context-annotation-ledger-fixture-0001",
    correlationId: "research-context-assembly-ledger-fixture-0001",
    source: "atlas-research-review" as const,
    mode: "RESEARCH" as const,
    recordedAt: "2026-08-13T13:11:00.000Z",
    reviewer: {
      reviewerId: "research-context-ledger-reviewer-0001",
      role: "RESEARCH_REVIEWER" as const,
    },
    frozenAssembly: {
      assemblyId: "research-context-assembly-ledger-fixture-0001",
      causationContextSnapshotId:
        "research-context-snapshot-ledger-fixture-0001",
      producedAt: "2026-08-13T13:10:00.000Z",
      contentDigest: "b".repeat(64),
      disposition: "COMPLETE_FOR_RESEARCH_REVIEW" as const,
      subject: {
        researchRecordId: "research-context-ledger-record-0001",
        assessmentId: "research-context-ledger-assessment-0001",
        structuralInterval: "15m" as const,
      },
    },
    facts: ["DAILY_AVWAP", "RANGE_REJECTION", "EMA_CLOUD", "STOCH_RSI"].map(
      (family, index) => ({
        factId: `research-context-ledger-reference-${index + 1}`,
        kind: "REFERENCE_IDENTITY_CONFIRMED" as const,
        context: {
          family,
          inputId: `${family.toLowerCase()}-input-ledger-0001`,
          assessmentId: `${family.toLowerCase()}-assessment-ledger-0001`,
          observedAt: "2026-08-13T13:00:00.000Z",
          interval: family === "STOCH_RSI" ? ("1m" as const) : ("15m" as const),
        },
      }),
    ),
    recordingState: "FACTS_RECORDED" as const,
    rationale: ["Fact-only ledger fixture."],
    operationalBoundary: {
      role: "FACT_ONLY_CONTEXT_ANNOTATION" as const,
      canCreateDecisionEvidence: false as const,
      canCreateResearchVerdict: false as const,
      canApproveRisk: false as const,
      canCreateExecutionInstruction: false as const,
    },
    research: {
      status: "NOT_VALIDATED" as const,
      reason: "Fact-only ledger fixture cannot validate research.",
    },
    risk: {
      status: "NOT_EVALUATED" as const,
      reason: "Fact-only ledger fixture cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE" as const,
      reason: "Fact-only ledger fixture cannot enable execution.",
    },
  };

  return createAtlasCoreResearchContextAnnotation(input);
}

function createMinimalReviewSessionProtocol() {
  return {
    ...createAtlasCoreTattooResearchProtocol(),
    protocolId: "atlas-core-tattoo-review-session-test-protocol-v0-1",
    sampleReadiness: {
      minimumEvidenceRecords: 1,
      minimumLongDirections: 1,
      minimumShortDirections: 0,
      minimumNoTrade: 0,
      minimumInvalidated: 0,
      minimumTimestampedStructureScreenshots: 1,
      minimumTimestampedExecutionScreenshots: 0,
    },
  };
}

function createReviewFixture(input: {
  readonly archiveEntryId: string;
  readonly admissionId: string;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly datasetEntryId: string;
  readonly recordId: string;
  readonly tattooRuleEvaluationId: string;
  readonly contentDigest: string;
  readonly reviewedAt?: string;
}) {
  return createAtlasStrategyResearchEvidenceReview({
    kind: "atlas.strategy-research-evidence-review",
    schemaVersion: ATLAS_STRATEGY_RESEARCH_EVIDENCE_REVIEW_CONTRACT_VERSION,
    reviewId: "founder-evidence-review-fixture-0001",
    reviewedAt: input.reviewedAt ?? "2026-08-13T09:02:00.000Z",
    source: "atlas-research-review",
    mode: "RESEARCH",
    reviewer: { reviewerId: "founder", role: "FOUNDER" },
    evidence: {
      archiveId: "atlas-local-research-evidence-archive-v0-1",
      archiveEntryId: input.archiveEntryId,
      admissionId: input.admissionId,
      datasetId: input.datasetId,
      datasetVersion: input.datasetVersion,
      datasetEntryId: input.datasetEntryId,
      recordId: input.recordId,
      tattooRuleEvaluationId: input.tattooRuleEvaluationId,
      contentDigest: input.contentDigest,
    },
    disposition: "FACTS_CONFIRMED",
    rationale: {
      reasonCodes: ["STRUCTURE_CONFIRMED", "CLOSED_BAR_FACTS_CONFIRMED"],
    },
    risk: {
      status: "NOT_EVALUATED",
      reason: "Evidence review cannot approve risk.",
    },
    execution: {
      status: "UNAVAILABLE",
      reason: "Evidence review cannot create execution authority.",
    },
  });
}
