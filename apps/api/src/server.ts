import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";

import Fastify, { type FastifyInstance } from "fastify";

import {
  CoinMarketCapMarketContextSource,
  CoinMarketCapPostTradeBenchmarkSource,
  CoinMarketCapPostTradeEnrichmentSource,
  LocalCoinMarketCapResearchContextEvidenceLedger,
  assessCoinMarketCapCredentialRotationPolicy,
  auditCoinMarketCapResearchContextEvidenceLedger,
  createCoinMarketCapApiEvidenceReceipt,
  createCoinMarketCapMarketContextSnapshotComparison,
  createCoinMarketCapResearchContextCard,
  createCoinMarketCapFetchHttpClient,
  validateCoinMarketCapResearchContextCardScope,
  type CoinMarketCapResearchContextEvidenceLedger,
  type CoinMarketCapMarketContextEvidenceProfile,
  type CoinMarketCapMarketContext,
  type CoinMarketCapMarketContextSnapshotComparison,
  type CoinMarketCapPostTradeBenchmark,
  type CoinMarketCapPostTradeEnrichment,
} from "@atlas/coinmarketcap-market-context";
import {
  ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
  ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
  ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
  ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
  ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
  ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
  MARKET_DATA_CONTRACT_VERSION,
  createAtlasCoreAvwapContextInput,
  createAtlasCoreEmaCloudContextInput,
  createAtlasCoreResearchContextAnnotationInput,
  createAtlasCoreResearchContextAssemblyInput,
  createAtlasCoreRangeRejectionInput,
  createAtlasCoreStochRsiContextInput,
  createAtlasCoreTattooRuleInput,
  createAtlasStrategyResearchRecord,
  createMarketObservation,
  createAtlasResearchHistoricalCandleQuery,
  type CanonicalInstrument,
  type ResearchCandleInterval,
} from "@atlas/contracts";
import {
  BitstampHistoricalCandleSource,
  createPublicFetchHttpClient as createBitstampPublicFetchHttpClient,
} from "@atlas/bitstamp-historical-candles";
import {
  HyperliquidHistoricalCandleSource,
  createPublicFetchHttpClient as createHyperliquidPublicFetchHttpClient,
} from "@atlas/hyperliquid-historical-candles";
import type { HistoricalCandleSource } from "@atlas/market-data-research";
import {
  createKeldavoPostTradeReview,
  renderKeldavoPostTradeReviewHtml,
  type KeldavoPostTradeReview,
  type KeldavoPostTradeMarketBenchmark,
} from "@atlas/post-trade-review";
import {
  createAtlasCoreStrategyResearchHypothesisCatalogue,
  annotateAtlasCoreResearchContextAssembly,
  assembleAtlasCoreResearchContexts,
  createAtlasCoreResearchContextAssemblyDigest,
  evaluateAtlasCoreAvwapContext,
  evaluateAtlasCoreEmaCloudContext,
  evaluateAtlasCoreRangeRejection,
  evaluateAtlasCoreStochRsiContext,
  evaluateAtlasCoreTattooRule,
} from "@atlas/atlas-core-strategy";
import {
  assessAtlasCoreResearchRecord,
  createReadOnlyDecisionTrace,
} from "@atlas/decision-engine";
import { evaluateSimulationStrategy } from "@atlas/simulation-strategy";
import {
  assessStrategyResearchDataset,
  createFounderEvidenceCaptureDraftTemplate,
  createFounderEvidenceCaptureProfile,
  createFounderEvidenceIntakeManifest,
  createSourceBackedFounderCaptureDraftTemplate,
  createSourceBackedFounderCaptureProfile,
  createSourceBackedFounderPilotIntakeManifest,
  createTechnicalTattooResearchDataset,
} from "@atlas/strategy-research-dataset";
import {
  auditAtlasCoreResearchContextAnnotationLedger,
  auditStrategyResearchEvidenceArchive,
  auditStrategyResearchEvidenceReviewLedger,
  assessStrategyResearchReviewSessionEligibility,
  assessStrategyResearchProtocolReadiness,
  createAtlasCoreTattooResearchProtocol,
  LocalStrategyResearchEvidenceArchive,
  LocalAtlasCoreResearchContextAnnotationLedger,
  LocalStrategyResearchEvidenceReviewLedger,
} from "@atlas/strategy-research-archive";
import {
  createTechnicalReplayFixtures,
  replayAtlasStrategyResearch,
} from "@atlas/strategy-research-replay";
import {
  renderCoinMarketCapMarketContextPage,
  renderCoinMarketCapMarketContextUnavailablePage,
  renderCoinMarketCapResearchContextCardInputErrorPage,
  renderCoinMarketCapResearchContextCardPage,
  renderCoinMarketCapResearchContextCardDataPage,
  renderCoinMarketCapResearchContextEvidenceAuditPage,
} from "./coinmarketcap-market-context-page.js";
import { renderCoinMarketCapHackathonWalkthroughPage } from "./coinmarketcap-hackathon-walkthrough-page.js";
import { addKeldavoDemoNavigation } from "./demo-navigation.js";
import { renderPostTradeJournalPage } from "./post-trade-journal-page.js";
import { renderPostTradeReviewFormPage } from "./post-trade-review-page.js";
import { renderPostTradeSavedReviewPage } from "./post-trade-saved-review-page.js";

export interface BuildServerOptions {
  /** Exposes only public demo pages and the non-sensitive health check. */
  readonly publicDemoOnly?: boolean;
  /** Public-host safeguard for repeated report generation. Disabled in local mode. */
  readonly reportRequestRateLimit?: {
    readonly maxRequests: number;
    readonly windowMs: number;
  };
  /** Optional Cloudflare Turnstile verifier for public review generation. */
  readonly turnstile?: {
    readonly siteKey: string;
    verify(input: {
      readonly token: string;
      readonly remoteIp: string;
      readonly action: string;
    }): Promise<boolean>;
  };
  readonly coinMarketCapMarketContextSource?: {
    fetchLatestMarketContext(): Promise<CoinMarketCapMarketContext>;
    getSessionSnapshotComparison?():
      CoinMarketCapMarketContextSnapshotComparison | undefined;
  };
  readonly coinMarketCapResearchContextEvidenceLedger?: {
    load(): Promise<CoinMarketCapResearchContextEvidenceLedger>;
  };
  readonly postTradeReviewHistoricalCandleSources?: {
    readonly bitstamp: HistoricalCandleSource;
    readonly hyperliquid: HistoricalCandleSource;
  };
  readonly coinMarketCapPostTradeBenchmarkSource?: {
    fetchHistoricalBenchmark(input: {
      readonly entryAt: string;
      readonly exitAt: string;
      readonly reviewInterval: ResearchCandleInterval;
    }): Promise<CoinMarketCapPostTradeBenchmark>;
  };
  readonly coinMarketCapPostTradeEnrichmentSource?: {
    fetchHistoricalEnrichment(input: {
      readonly asset: string;
      readonly entryAt: string;
      readonly exitAt: string;
    }): Promise<CoinMarketCapPostTradeEnrichment>;
  };
}

interface CoinMarketCapResearchContextCardQuerystring {
  readonly caseId?: string;
  readonly provider?: string;
  readonly marketType?: string;
  readonly canonicalInstrument?: string;
  readonly interval?: string;
  readonly observedAt?: string;
  readonly timeZone?: string;
  readonly closedBarOnly?: string;
}

interface PostTradeReviewQuerystring {
  readonly provider?: string;
  readonly asset?: string;
  readonly interval?: string;
  readonly direction?: string;
  readonly setup?: string;
  readonly entryAt?: string;
  readonly entryPrice?: string;
  readonly entryAmountMode?: string;
  readonly entryAmountUsd?: string;
  readonly entryNotionalUsd?: string;
  readonly entry2At?: string;
  readonly entry2Price?: string;
  readonly entry2AmountUsd?: string;
  readonly entry2NotionalUsd?: string;
  readonly entry3At?: string;
  readonly entry3Price?: string;
  readonly entry3AmountUsd?: string;
  readonly entry3NotionalUsd?: string;
  readonly exitAt?: string;
  readonly exitPrice?: string;
  readonly exitSharePercent?: string;
  readonly exitKind?: string;
  readonly exit2At?: string;
  readonly exit2Price?: string;
  readonly exit2SharePercent?: string;
  readonly exit2Kind?: string;
  readonly exit3At?: string;
  readonly exit3Price?: string;
  readonly exit3SharePercent?: string;
  readonly exit3Kind?: string;
  readonly stopLoss?: string;
  readonly stopLoss2At?: string;
  readonly stopLoss2?: string;
  readonly stopLoss3At?: string;
  readonly stopLoss3?: string;
  readonly takeProfit?: string;
  readonly takeProfit2At?: string;
  readonly takeProfit2?: string;
  readonly takeProfit3At?: string;
  readonly takeProfit3?: string;
  readonly declaredLeverage?: string;
  readonly editReviewId?: string;
  readonly timeZone?: string;
  readonly turnstileToken?: string;
}

interface TurnstileReviewSession {
  readonly expiresAt: number;
  readonly input: PostTradeReviewQuerystring;
}

export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const server = Fastify({ logger: false });
  server.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    (_request, body, done) => {
      done(null, Object.fromEntries(new URLSearchParams(String(body))));
    },
  );
  const publicDemoOnly =
    options.publicDemoOnly ??
    process.env["KELDAVO_PUBLIC_DEMO_ONLY"] === "true";
  const reportRequestGuard = publicDemoOnly
    ? createReportRequestGuard(
        options.reportRequestRateLimit ?? {
          maxRequests: 20,
          windowMs: 5 * 60 * 1000,
        },
      )
    : undefined;
  const turnstile = options.turnstile ?? createTurnstileFromEnvironment();
  const turnstileReviewSessions = new Map<string, TurnstileReviewSession>();
  const renderPostTradeReviewForm = (
    input: { readonly error?: string; readonly editReviewId?: string } = {},
  ) =>
    renderPostTradeReviewFormPage({
      ...input,
      ...(turnstile === undefined
        ? {}
        : { turnstileSiteKey: turnstile.siteKey }),
    });

  server.addHook("onRequest", async (request, reply) => {
    if (!publicDemoOnly || isPublicDemoRequest(request.url)) {
      return;
    }
    return reply.code(404).send({ status: "NOT_FOUND" });
  });

  server.addHook("onSend", async (request, reply, payload) => {
    addBrowserSecurityHeaders(reply);
    const isDemoPage = request.url.startsWith("/demo/");
    const contentType = String(reply.getHeader("content-type") ?? "");
    if (
      !isDemoPage ||
      !contentType.startsWith("text/html") ||
      typeof payload !== "string"
    ) {
      return payload;
    }
    return addKeldavoDemoNavigation({
      html: payload,
      requestUrl: request.url,
    });
  });

  const coinMarketCapMarketContextSource =
    options.coinMarketCapMarketContextSource ??
    createCoinMarketCapMarketContextSourceFromEnvironment();
  const coinMarketCapResearchContextEvidenceLedger =
    options.coinMarketCapResearchContextEvidenceLedger ??
    new LocalCoinMarketCapResearchContextEvidenceLedger({
      filePath:
        ".atlas-local/coinmarketcap-research-context-evidence-ledger.json",
      createdAt: "2026-09-09T00:00:00.000Z",
    });
  const postTradeReviewHistoricalCandleSources =
    options.postTradeReviewHistoricalCandleSources ??
    createPostTradeReviewHistoricalCandleSources();
  const coinMarketCapPostTradeBenchmarkSource =
    options.coinMarketCapPostTradeBenchmarkSource ??
    createCoinMarketCapPostTradeBenchmarkSourceFromEnvironment();
  const coinMarketCapPostTradeEnrichmentSource =
    options.coinMarketCapPostTradeEnrichmentSource ??
    createCoinMarketCapPostTradeEnrichmentSourceFromEnvironment();

  server.get("/health", async () => ({
    status: "ok",
    service: "atlas-api",
    execution: "disabled",
  }));

  server.get("/assets/keldavo-k-emerald.png", async (_request, reply) =>
    reply
      .type("image/png")
      .header("cache-control", "public, max-age=86400")
      .send(
        await readFile(
          new URL("../assets/keldavo-k-emerald.png", import.meta.url),
        ),
      ),
  );

  server.get("/assets/keldavo-favicon.ico", async (_request, reply) =>
    reply
      .type("image/x-icon")
      .header("cache-control", "public, max-age=86400")
      .send(
        await readFile(
          new URL("../assets/keldavo-favicon.ico", import.meta.url),
        ),
      ),
  );

  server.get("/", async (_request, reply) =>
    reply.redirect("/demo/coinmarketcap-hackathon"),
  );

  server.get("/demo/coinmarketcap-hackathon", async (_request, reply) =>
    reply.type("text/html; charset=utf-8").send(
      renderCoinMarketCapHackathonWalkthroughPage({
        contextEnabled: coinMarketCapMarketContextSource !== undefined,
      }),
    ),
  );

  server.get<{
    Querystring: { readonly editReviewId?: string };
  }>("/demo/post-trade-review", async (request, reply) =>
    reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-store, max-age=0")
      .header("x-robots-tag", "noindex, nofollow")
      .send(
        renderPostTradeReviewForm({
          ...(request.query.editReviewId === undefined
            ? {}
            : { editReviewId: request.query.editReviewId }),
        }),
      ),
  );

  server.get("/demo/post-trade-review/journal", async (_request, reply) =>
    reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-store, max-age=0")
      .header("x-robots-tag", "noindex, nofollow")
      .send(renderPostTradeJournalPage()),
  );

  server.get("/demo/post-trade-review/saved", async (_request, reply) =>
    reply
      .type("text/html; charset=utf-8")
      .header("cache-control", "no-store, max-age=0")
      .header("x-robots-tag", "noindex, nofollow")
      .send(renderPostTradeSavedReviewPage()),
  );

  server.get<{
    Querystring: PostTradeReviewQuerystring;
  }>("/demo/post-trade-review/report", async (request, reply) => {
    reply
      .header("cache-control", "no-store, max-age=0")
      .header("x-robots-tag", "noindex, nofollow");
    const sessionInput = readTurnstileReviewSession(
      request.headers.cookie,
      turnstileReviewSessions,
    );
    const reviewInput =
      sessionInput ?? (turnstile === undefined ? request.query : undefined);
    if (reviewInput === undefined) {
      return reply
        .code(403)
        .type("text/html; charset=utf-8")
        .send(
          renderPostTradeReviewForm({
            error:
              "The human check has expired. Refresh the page and try again; no review was produced and nothing was saved.",
          }),
        );
    }
    let prepared: PreparedPostTradeReviewRequest;
    try {
      prepared = preparePostTradeReviewRequest(reviewInput);
    } catch (error) {
      return reply
        .code(400)
        .type("text/html; charset=utf-8")
        .send(
          renderPostTradeReviewForm({
            error: messageForPostTradeReviewInputError(error),
            ...(reviewInput.editReviewId === undefined
              ? {}
              : { editReviewId: reviewInput.editReviewId }),
          }),
        );
    }

    const reportRequestAllowance = reportRequestGuard?.allow(request.ip);
    if (
      reportRequestAllowance !== undefined &&
      !reportRequestAllowance.allowed
    ) {
      return reply
        .code(429)
        .header("retry-after", String(reportRequestAllowance.retryAfterSeconds))
        .type("text/html; charset=utf-8")
        .send(
          renderPostTradeReviewForm({
            error: `To protect this public demo, please wait ${reportRequestAllowance.retryAfterSeconds} seconds before building another review. Nothing was saved.`,
            ...(reviewInput.editReviewId === undefined
              ? {}
              : { editReviewId: reviewInput.editReviewId }),
          }),
        );
    }

    const source =
      prepared.review.instrument.venue === "BITSTAMP"
        ? postTradeReviewHistoricalCandleSources.bitstamp
        : postTradeReviewHistoricalCandleSources.hyperliquid;
    try {
      const snapshot = await source.fetchClosedCandles(prepared.query);
      const [benchmark, evidenceEnrichment] = await Promise.all([
        coinMarketCapPostTradeBenchmarkSource === undefined
          ? Promise.resolve(undefined)
          : fetchPostTradeBenchmark(
              coinMarketCapPostTradeBenchmarkSource,
              prepared.review,
            ),
        coinMarketCapPostTradeEnrichmentSource === undefined
          ? Promise.resolve(undefined)
          : fetchPostTradeEnrichment(
              coinMarketCapPostTradeEnrichmentSource,
              prepared.review,
            ),
      ]);
      return reply.type("text/html; charset=utf-8").send(
        renderKeldavoPostTradeReviewHtml({
          review: prepared.review,
          snapshot,
          draft: postTradeReviewDraft(reviewInput),
          ...(benchmark === undefined ? {} : { benchmark }),
          ...(evidenceEnrichment === undefined ? {} : { evidenceEnrichment }),
        }),
      );
    } catch {
      const providerLabel = postTradeProviderLabel(
        prepared.review.instrument.venue,
      );
      return reply
        .code(502)
        .type("text/html; charset=utf-8")
        .send(
          renderPostTradeReviewForm({
            error: `Keldavo could not retrieve closed ${prepared.review.instrument.baseAsset} candles from ${providerLabel}. Check the exact symbol and whether its USD market existed there at the declared times. No review was produced and nothing was saved.`,
            ...(reviewInput.editReviewId === undefined
              ? {}
              : { editReviewId: reviewInput.editReviewId }),
          }),
        );
    }
  });

  server.post<{
    Body: PostTradeReviewQuerystring;
  }>("/demo/post-trade-review/report", async (request, reply) => {
    const reviewInput = cleanPostTradeReviewInput(request.body);
    if (turnstile !== undefined) {
      const token = request.body.turnstileToken?.trim();
      const verified =
        token === undefined || token === ""
          ? false
          : await turnstile.verify({
              token,
              remoteIp: request.ip,
              action: "post-trade-review",
            });
      if (!verified) {
        return reply
          .code(403)
          .type("text/html; charset=utf-8")
          .send(
            renderPostTradeReviewForm({
              error:
                "The human check could not be verified. Refresh the page and try again; no review was produced and nothing was saved.",
              ...(reviewInput.editReviewId === undefined
                ? {}
                : { editReviewId: reviewInput.editReviewId }),
            }),
          );
      }
    }
    reply.header(
      "set-cookie",
      createTurnstileReviewCookie(
        createTurnstileReviewSession(turnstileReviewSessions, reviewInput),
      ),
    );
    return reply.redirect("/demo/post-trade-review/report", 303);
  });

  server.get("/v1/market-context/coinmarketcap", async (_request, reply) => {
    if (coinMarketCapMarketContextSource === undefined) {
      return reply.code(503).send({
        status: "COINMARKETCAP_CONTEXT_DISABLED",
        reason:
          "Outbound CoinMarketCap context is disabled until explicitly enabled on the server.",
        boundaries: {
          historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
          risk: "NOT_EVALUATED",
          execution: "UNAVAILABLE",
        },
      });
    }

    try {
      return await coinMarketCapMarketContextSource.fetchLatestMarketContext();
    } catch {
      return reply.code(502).send({
        status: "COINMARKETCAP_CONTEXT_UNAVAILABLE",
        reason:
          "A verified CoinMarketCap context packet could not be prepared at this time.",
        boundaries: {
          historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
          risk: "NOT_EVALUATED",
          execution: "UNAVAILABLE",
        },
      });
    }
  });

  server.get(
    "/v1/market-context/coinmarketcap/evidence-receipt",
    async (_request, reply) => {
      if (coinMarketCapMarketContextSource === undefined) {
        return reply.code(503).send({
          status: "COINMARKETCAP_CONTEXT_DISABLED",
          reason:
            "Outbound CoinMarketCap context is disabled until explicitly enabled on the server.",
          boundaries: {
            historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
            risk: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }

      try {
        return createCoinMarketCapApiEvidenceReceipt(
          await coinMarketCapMarketContextSource.fetchLatestMarketContext(),
        );
      } catch {
        return reply.code(502).send({
          status: "COINMARKETCAP_CONTEXT_UNAVAILABLE",
          reason:
            "A verified CoinMarketCap context packet could not be prepared at this time.",
          boundaries: {
            historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
            risk: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }
    },
  );

  server.get(
    "/v1/market-context/coinmarketcap/snapshot-comparison",
    async (_request, reply) => {
      if (coinMarketCapMarketContextSource === undefined) {
        return reply.code(503).send({
          status: "COINMARKETCAP_CONTEXT_DISABLED",
          reason:
            "Outbound CoinMarketCap context is disabled until explicitly enabled on the server.",
          boundaries: {
            historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
            risk: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }

      try {
        const latest =
          await coinMarketCapMarketContextSource.fetchLatestMarketContext();
        return snapshotComparisonFor(coinMarketCapMarketContextSource, latest);
      } catch {
        return reply.code(502).send({
          status: "COINMARKETCAP_CONTEXT_UNAVAILABLE",
          reason:
            "A verified CoinMarketCap context packet could not be prepared at this time.",
          boundaries: {
            historicalResearch: "SEPARATE_FROM_PROVIDER_STRATIFIED_CENSUSES",
            risk: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }
    },
  );

  server.get<{
    Querystring: CoinMarketCapResearchContextCardQuerystring;
  }>(
    "/v1/market-context/coinmarketcap/research-card",
    async (request, reply) => {
      if (coinMarketCapMarketContextSource === undefined) {
        return reply.code(503).send({
          status: "COINMARKETCAP_CONTEXT_DISABLED",
          reason:
            "Outbound CoinMarketCap context is disabled until explicitly enabled on the server.",
          boundaries: {
            providerTreatment: "SINGLE_PROVIDER_ONLY",
            performance: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }

      const cardInput = {
        caseId: request.query.caseId ?? "",
        provider: request.query.provider ?? "",
        marketType: request.query.marketType ?? "",
        canonicalInstrument: request.query.canonicalInstrument ?? "",
        interval: request.query.interval ?? "",
        observedAt: request.query.observedAt ?? "",
        timeZone: request.query.timeZone ?? "UTC",
        closedBarOnly: request.query.closedBarOnly === "true",
      };
      try {
        validateCoinMarketCapResearchContextCardScope(cardInput);
      } catch {
        return reply.code(400).send({
          status: "INVALID_RESEARCH_CONTEXT_CARD_REQUEST",
          reason:
            "A research context card requires a closed, provider-scoped observation and a valid UTC timestamp.",
          boundaries: {
            providerTreatment: "SINGLE_PROVIDER_ONLY",
            performance: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }

      let context: CoinMarketCapMarketContext;
      try {
        context =
          await coinMarketCapMarketContextSource.fetchLatestMarketContext();
      } catch {
        return reply.code(502).send({
          status: "COINMARKETCAP_CONTEXT_UNAVAILABLE",
          reason:
            "A verified CoinMarketCap context packet could not be prepared at this time.",
        });
      }

      try {
        return createCoinMarketCapResearchContextCard({
          ...cardInput,
          marketContext: context,
        });
      } catch {
        return reply.code(502).send({
          status: "COINMARKETCAP_CONTEXT_UNVERIFIABLE",
          reason:
            "The verified CoinMarketCap context packet could not be attached to the research observation.",
        });
      }
    },
  );

  server.get(
    "/v1/research/coinmarketcap/context-evidence/audit",
    async (_request, reply) => {
      try {
        return auditCoinMarketCapResearchContextEvidenceLedger({
          ledger: await coinMarketCapResearchContextEvidenceLedger.load(),
          auditId:
            "local-coinmarketcap-research-context-evidence-audit-current",
          auditedAt: new Date().toISOString(),
        });
      } catch {
        return reply.code(503).send({
          status: "COINMARKETCAP_EVIDENCE_LEDGER_UNVERIFIABLE",
          reason:
            "The local CoinMarketCap research evidence ledger could not be verified. No research conclusion was produced.",
          boundaries: {
            performance: "NOT_EVALUATED",
            execution: "UNAVAILABLE",
          },
        });
      }
    },
  );

  server.get("/demo/evidence-audit", async (_request, reply) => {
    try {
      const audit = auditCoinMarketCapResearchContextEvidenceLedger({
        ledger: await coinMarketCapResearchContextEvidenceLedger.load(),
        auditId: "local-coinmarketcap-research-context-evidence-audit-current",
        auditedAt: new Date().toISOString(),
      });
      return reply
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapResearchContextEvidenceAuditPage(audit));
    } catch {
      return reply.code(503).type("text/html; charset=utf-8")
        .send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Keldavo Evidence Workspace · Audit unavailable</title></head><body><h1>Audit temporarily unavailable</h1><p>The local record could not be verified. No conclusion was produced and no record was changed.</p><p><a href="/demo/evidence-canvas">Back to Evidence Workspace</a></p></body></html>`);
    }
  });

  server.get("/demo/evidence-canvas", async (_request, reply) => {
    if (coinMarketCapMarketContextSource === undefined) {
      return reply
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapMarketContextUnavailablePage());
    }

    try {
      const context =
        await coinMarketCapMarketContextSource.fetchLatestMarketContext();
      return reply
        .type("text/html; charset=utf-8")
        .send(
          renderCoinMarketCapMarketContextPage(
            context,
            snapshotComparisonFor(coinMarketCapMarketContextSource, context),
          ),
        );
    } catch {
      return reply
        .code(502)
        .type("text/html; charset=utf-8")
        .send(
          renderCoinMarketCapMarketContextUnavailablePage({
            sourceState: "UNAVAILABLE",
          }),
        );
    }
  });

  server.get<{
    Querystring: CoinMarketCapResearchContextCardQuerystring;
  }>("/demo/evidence-card", async (request, reply) => {
    const cardInput = {
      caseId: request.query.caseId ?? "",
      provider: request.query.provider ?? "",
      marketType: request.query.marketType ?? "",
      canonicalInstrument: request.query.canonicalInstrument ?? "",
      interval: request.query.interval ?? "",
      observedAt: request.query.observedAt ?? "",
      timeZone: request.query.timeZone ?? "UTC",
      closedBarOnly: request.query.closedBarOnly === "true",
    };

    try {
      validateCoinMarketCapResearchContextCardScope(cardInput);
    } catch {
      return reply
        .code(400)
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapResearchContextCardInputErrorPage());
    }

    if (coinMarketCapMarketContextSource === undefined) {
      return reply
        .code(503)
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapMarketContextUnavailablePage());
    }

    try {
      const card = createCoinMarketCapResearchContextCard({
        ...cardInput,
        marketContext:
          await coinMarketCapMarketContextSource.fetchLatestMarketContext(),
      });
      return reply
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapResearchContextCardPage(card));
    } catch {
      return reply
        .code(502)
        .type("text/html; charset=utf-8")
        .send(
          renderCoinMarketCapMarketContextUnavailablePage({
            sourceState: "UNAVAILABLE",
          }),
        );
    }
  });

  server.get<{
    Querystring: CoinMarketCapResearchContextCardQuerystring;
  }>("/demo/evidence-card/data", async (request, reply) => {
    const cardInput = {
      caseId: request.query.caseId ?? "",
      provider: request.query.provider ?? "",
      marketType: request.query.marketType ?? "",
      canonicalInstrument: request.query.canonicalInstrument ?? "",
      interval: request.query.interval ?? "",
      observedAt: request.query.observedAt ?? "",
      timeZone: request.query.timeZone ?? "UTC",
      closedBarOnly: request.query.closedBarOnly === "true",
    };

    try {
      validateCoinMarketCapResearchContextCardScope(cardInput);
    } catch {
      return reply
        .code(400)
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapResearchContextCardInputErrorPage());
    }

    if (coinMarketCapMarketContextSource === undefined) {
      return reply
        .code(503)
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapMarketContextUnavailablePage());
    }

    try {
      const card = createCoinMarketCapResearchContextCard({
        ...cardInput,
        marketContext:
          await coinMarketCapMarketContextSource.fetchLatestMarketContext(),
      });
      return reply
        .type("text/html; charset=utf-8")
        .send(renderCoinMarketCapResearchContextCardDataPage(card));
    } catch {
      return reply
        .code(502)
        .type("text/html; charset=utf-8")
        .send(
          renderCoinMarketCapMarketContextUnavailablePage({
            sourceState: "UNAVAILABLE",
          }),
        );
    }
  });

  server.get("/v1/simulations/sol-usdc/decision-trace", async () => {
    const observation = createMarketObservation({
      kind: "market.observation",
      schemaVersion: MARKET_DATA_CONTRACT_VERSION,
      eventId: "market-event-sol-0001",
      correlationId: "simulation-sol-0001",
      source: "atlas-simulator",
      mode: "SIMULATION",
      occurredAt: "2026-08-10T09:00:00.000Z",
      ingestedAt: "2026-08-10T09:00:00.001Z",
      instrument: {
        canonicalSymbol: "SOL-USD-PERP",
        baseAsset: "SOL",
        quoteAsset: "USD",
        venue: "SIMULATOR",
        venueSymbol: "SOL",
        marketType: "PERPETUAL",
      },
      candle: {
        open: "150.000",
        high: "151.200",
        low: "149.800",
        close: "150.900",
        volume: "1245.80",
        interval: "1m",
      },
    });
    const evidence = evaluateSimulationStrategy(observation);

    return createReadOnlyDecisionTrace({
      observation,
      evidence: [evidence],
      producedAt: "2026-08-10T09:00:00.002Z",
    });
  });

  server.get("/v1/research/atlas-core/tattoo-long/assessment", async () => {
    const record = createAtlasStrategyResearchRecord({
      kind: "atlas.strategy-research-record",
      schemaVersion: ATLAS_STRATEGY_RESEARCH_RECORD_CONTRACT_VERSION,
      recordId: "tattoo-long-research-example-0001",
      correlationId: "tattoo-long-research-example-0001",
      causationEventId: "atlas-core-context-example-0001",
      source: "atlas-research",
      mode: "RESEARCH",
      recordedAt: "2026-08-12T09:00:00.000Z",
      instrument: {
        canonicalSymbol: "SOL-USD-PERP",
        baseAsset: "SOL",
        quoteAsset: "USD",
        venue: "SIMULATOR",
        venueSymbol: "SOL",
        marketType: "PERPETUAL",
      },
      strategy: {
        strategyId: "atlas-core",
        setup: "TATTOO_LONG",
        specificationVersion: "0.1",
      },
      timeframes: { structure: "15m", execution: "1m" },
      observations: {
        stages: [
          "STRUCTURE_OBSERVED",
          "FIRST_ENTRY_CANDIDATE",
          "NECKLINE_CONFIRMED",
          "RETEST_HELD",
          "CONFIRMED_ADD_CANDIDATE",
        ],
        stochRsiTiming: "SUPPORTING",
      },
      evidence: {
        contextSnapshotIds: ["atlas-core-context-example-0001"],
        artifacts: [
          {
            kind: "CHART_SCREENSHOT",
            reference: "research/tattoo-long-example-0001",
          },
        ],
      },
      review: { status: "PENDING" },
    });

    return assessAtlasCoreResearchRecord({
      record,
      producedAt: "2026-08-12T09:00:00.001Z",
    });
  });

  server.get(
    "/v1/research/atlas-core/tattoo-long/rule-assessment",
    async () => {
      const ruleInput = createAtlasCoreTattooRuleInput({
        kind: "atlas-core.tattoo-rule-input",
        schemaVersion: ATLAS_CORE_TATTOO_RULE_CONTRACT_VERSION,
        evaluationId: "technical-tattoo-rule-fixture-0001",
        correlationId: "technical-tattoo-rule-fixture-0001",
        causationContextSnapshotId: "technical-context-fixture-0001",
        source: "atlas-core-strategy",
        mode: "RESEARCH",
        observedAt: "2026-08-12T12:00:00.000Z",
        direction: "LONG",
        configuration: {
          ruleVersion: "0.1",
          structureInterval: "15m",
          executionInterval: "1m",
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
          neckline: "CLOSED_IN_DIRECTION",
          retest: "HELD",
          executionResponse: "CLOSED_IN_DIRECTION",
        },
        target: {
          identifiedBeforeEntry: true,
          independentReferenceCount: 2,
          minimumRMultiple: "1.5",
        },
      });

      return evaluateAtlasCoreTattooRule({
        ruleInput,
        producedAt: "2026-08-12T12:00:01.000Z",
      });
    },
  );

  server.get("/v1/research/atlas-core/avwap-context", async () => {
    const contextInput = createAtlasCoreAvwapContextInput({
      kind: "atlas-core.avwap-context-input",
      schemaVersion: ATLAS_CORE_AVWAP_CONTEXT_CONTRACT_VERSION,
      observationId: "technical-daily-avwap-context-fixture-0001",
      correlationId: "technical-daily-avwap-context-fixture-0001",
      causationContextSnapshotId: "technical-context-fixture-0001",
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: "2026-08-13T11:00:00.000Z",
      configuration: {
        contextVersion: "0.1",
        anchor: "DAY",
        source: "HLC3",
        interval: "15m",
      },
      dataQuality: {
        status: "COMPLETE",
        ageSeconds: 5,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      bar: {
        closed: true,
        close: "76.250",
        primaryAvwap: "76.100",
        previousClosedRelation: "BELOW",
      },
    });

    return evaluateAtlasCoreAvwapContext({
      contextInput,
      producedAt: "2026-08-13T11:00:01.000Z",
    });
  });

  server.get("/v1/research/atlas-core/ema-cloud-context", async () => {
    const contextInput = createAtlasCoreEmaCloudContextInput({
      kind: "atlas-core.ema-cloud-context-input",
      schemaVersion: ATLAS_CORE_EMA_CLOUD_CONTEXT_CONTRACT_VERSION,
      observationId: "technical-ema-cloud-context-fixture-0001",
      correlationId: "technical-ema-cloud-context-fixture-0001",
      causationContextSnapshotId: "technical-context-fixture-0001",
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: "2026-08-13T13:00:00.000Z",
      configuration: {
        contextVersion: "0.1",
        interval: "15m",
        fastEmaPeriod: 5,
        signalEmaPeriod: 13,
        cloudCenterEmaPeriod: 50,
        baselineEmaPeriod: 200,
        cloudVolatilityPeriod: 100,
        cloudWidthDivisor: 4,
        cloudCalculation: "PINE_TA_STDEV_CLOSE_DIV_4",
      },
      dataQuality: {
        status: "COMPLETE",
        ageSeconds: 5,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      bar: {
        closed: true,
        close: "76.300",
        ema5: "76.250",
        ema13: "76.200",
        ema50: "76.000",
        ema200: "75.800",
        cloudUpper: "76.100",
        cloudLower: "75.900",
      },
    });

    return evaluateAtlasCoreEmaCloudContext({
      contextInput,
      producedAt: "2026-08-13T13:00:01.000Z",
    });
  });

  server.get("/v1/research/atlas-core/stoch-rsi-context", async () => {
    const contextInput = createAtlasCoreStochRsiContextInput({
      kind: "atlas-core.stoch-rsi-context-input",
      schemaVersion: ATLAS_CORE_STOCH_RSI_CONTEXT_CONTRACT_VERSION,
      observationId: "technical-stoch-rsi-context-fixture-0001",
      correlationId: "technical-stoch-rsi-context-fixture-0001",
      causationContextSnapshotId: "technical-context-fixture-0001",
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: "2026-08-13T13:05:00.000Z",
      configuration: {
        contextVersion: "0.1",
        interval: "1m",
        source: "CLOSE",
        rsiPeriod: 14,
        stochasticPeriod: 14,
        kSmoothingPeriod: 3,
        dSmoothingPeriod: 3,
        smoothing: "SMA",
        lowerZoneThreshold: 20,
        upperZoneThreshold: 80,
        calculation: "TRADINGVIEW_STOCH_RSI_RSI_STOCH_SMA",
      },
      dataQuality: {
        status: "COMPLETE",
        ageSeconds: 5,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      bar: {
        closed: true,
        k: "18.000",
        d: "15.000",
        previousK: "12.000",
        previousD: "14.000",
      },
    });

    return evaluateAtlasCoreStochRsiContext({
      contextInput,
      producedAt: "2026-08-13T13:05:01.000Z",
    });
  });

  server.get("/v1/research/atlas-core/context-assembly", async () =>
    createTechnicalAtlasCoreResearchContextAssembly(),
  );

  server.get("/v1/research/atlas-core/context-annotation", async () => {
    const assembly = createTechnicalAtlasCoreResearchContextAssembly();
    return annotateAtlasCoreResearchContextAssembly({
      assembly,
      annotationInput: createAtlasCoreResearchContextAnnotationInput({
        kind: "atlas-core.research-context-annotation-input",
        schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ANNOTATION_CONTRACT_VERSION,
        annotationId: "technical-research-context-annotation-fixture-0001",
        correlationId: "technical-research-context-assembly-fixture-0001",
        source: "atlas-research-review",
        mode: "RESEARCH",
        recordedAt: "2026-08-13T13:05:10.000Z",
        reviewer: {
          reviewerId: "technical-research-reviewer-fixture",
          role: "RESEARCH_REVIEWER",
        },
        frozenAssembly: {
          assemblyId: assembly.assemblyId,
          causationContextSnapshotId: assembly.causationContextSnapshotId,
          producedAt: assembly.producedAt,
          contentDigest: createAtlasCoreResearchContextAssemblyDigest(assembly),
          disposition: "COMPLETE_FOR_RESEARCH_REVIEW",
          subject: {
            researchRecordId: assembly.subject.researchRecordId,
            assessmentId: assembly.subject.assessmentId,
            structuralInterval: "15m",
          },
        },
        facts: assembly.contextReferences.map((reference) => ({
          factId: `reference-identity-confirmed-${reference.family.toLowerCase()}`,
          kind: "REFERENCE_IDENTITY_CONFIRMED" as const,
          context: {
            family: reference.family,
            inputId: reference.inputId,
            assessmentId: reference.assessmentId,
            observedAt: reference.observedAt,
            interval: reference.interval,
          },
        })),
      }),
    });
  });

  server.get("/v1/research/atlas-core/context-annotations/audit", async () => {
    const ledger = new LocalAtlasCoreResearchContextAnnotationLedger({
      filePath: ".atlas-local/research-context-annotation-ledger.json",
      createdAt: "2026-08-13T13:10:00.000Z",
    });

    return auditAtlasCoreResearchContextAnnotationLedger({
      ledger: await ledger.load(),
      auditId: "local-research-context-annotation-ledger-audit-current",
      auditedAt: "2026-08-13T13:15:00.000Z",
    });
  });

  server.get("/v1/research/atlas-core/range-rejection", async () => {
    const rangeInput = createAtlasCoreRangeRejectionInput({
      kind: "atlas-core.range-rejection-input",
      schemaVersion: ATLAS_CORE_RANGE_REJECTION_CONTRACT_VERSION,
      observationId: "technical-range-rejection-fixture-0001",
      correlationId: "technical-range-rejection-fixture-0001",
      causationContextSnapshotId: "technical-context-fixture-0001",
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: "2026-08-13T12:00:00.000Z",
      configuration: {
        ruleVersion: "0.1",
        structuralInterval: "15m",
        minimumIndependentReferenceCount: 2,
      },
      dataQuality: {
        status: "COMPLETE",
        ageSeconds: 5,
        maximumAgeSeconds: 60,
        missingInputs: [],
      },
      zone: {
        zoneId: "support-zone-s1-and-prior-low-0001",
        definedAt: "2026-08-13T11:45:00.000Z",
        side: "SUPPORT",
        lowerBound: "75.80",
        upperBound: "76.00",
        references: [
          { kind: "R1_OR_S1", level: "75.90" },
          { kind: "PREVIOUS_DAY_EXTREME", level: "76.00" },
        ],
      },
      bar: {
        closed: true,
        high: "76.18",
        low: "75.88",
        close: "76.08",
        previousClosedRelation: "ABOVE_ZONE",
      },
    });

    return evaluateAtlasCoreRangeRejection({
      rangeInput,
      producedAt: "2026-08-13T12:00:01.000Z",
    });
  });

  server.get("/v1/research/atlas-core/dataset-quality", async () =>
    assessStrategyResearchDataset({
      dataset: createTechnicalTattooResearchDataset(),
      generatedAt: "2026-08-12T22:05:00.000Z",
    }),
  );

  server.get("/v1/research/atlas-core/founder-intake", async () =>
    createFounderEvidenceIntakeManifest(),
  );

  server.get("/v1/research/atlas-core/founder-capture-profile", async () =>
    createFounderEvidenceCaptureProfile(),
  );

  server.get("/v1/research/atlas-core/founder-capture-draft", async () =>
    createFounderEvidenceCaptureDraftTemplate(),
  );

  server.get("/v1/research/atlas-core/source-backed-founder-intake", async () =>
    createSourceBackedFounderPilotIntakeManifest(),
  );

  server.get(
    "/v1/research/atlas-core/source-backed-founder-capture-profile",
    async () => createSourceBackedFounderCaptureProfile(),
  );

  server.get(
    "/v1/research/atlas-core/source-backed-founder-capture-draft",
    async () => createSourceBackedFounderCaptureDraftTemplate(),
  );

  server.get("/v1/research/atlas-core/hypothesis-catalogue", async () =>
    createAtlasCoreStrategyResearchHypothesisCatalogue(),
  );

  server.get("/v1/research/evidence-archive/status", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: ".atlas-local/research-evidence-archive.json",
      createdAt: "2026-08-12T22:40:00.000Z",
    });
    const persisted = await archive.load();

    return {
      archiveId: persisted.archiveId,
      mode: persisted.mode,
      state: persisted.entries.length === 0 ? "EMPTY" : "AVAILABLE",
      admittedDatasetCount: persisted.entries.length,
      risk: {
        status: "NOT_EVALUATED" as const,
        reason: "Archive status cannot approve risk.",
      },
      execution: {
        status: "UNAVAILABLE" as const,
        reason: "Archive status cannot create execution authority.",
      },
    };
  });

  server.get("/v1/research/evidence-archive/audit", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: ".atlas-local/research-evidence-archive.json",
      createdAt: "2026-08-12T22:40:00.000Z",
    });

    return auditStrategyResearchEvidenceArchive({
      archive: await archive.load(),
      auditId: "local-evidence-archive-audit-current",
      auditedAt: "2026-08-13T08:00:00.000Z",
    });
  });

  server.get("/v1/research/atlas-core/protocol-readiness", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: ".atlas-local/research-evidence-archive.json",
      createdAt: "2026-08-12T22:40:00.000Z",
    });
    const audit = auditStrategyResearchEvidenceArchive({
      archive: await archive.load(),
      auditId: "local-evidence-archive-audit-for-protocol-current",
      auditedAt: "2026-08-13T08:30:00.000Z",
    });

    return assessStrategyResearchProtocolReadiness({
      protocol: createAtlasCoreTattooResearchProtocol(),
      audit,
      reportId: "atlas-core-tattoo-protocol-readiness-current",
      evaluatedAt: "2026-08-13T08:30:00.000Z",
    });
  });

  server.get("/v1/research/evidence-reviews/audit", async () => {
    const ledger = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: ".atlas-local/research-evidence-review-ledger.json",
      createdAt: "2026-08-13T09:15:00.000Z",
    });

    return auditStrategyResearchEvidenceReviewLedger({
      ledger: await ledger.load(),
      auditId: "local-evidence-review-ledger-audit-current",
      auditedAt: "2026-08-13T09:30:00.000Z",
    });
  });

  server.get("/v1/research/atlas-core/review-session-eligibility", async () => {
    const archive = new LocalStrategyResearchEvidenceArchive({
      filePath: ".atlas-local/research-evidence-archive.json",
      createdAt: "2026-08-12T22:40:00.000Z",
    });
    const reviewLedger = new LocalStrategyResearchEvidenceReviewLedger({
      filePath: ".atlas-local/research-evidence-review-ledger.json",
      createdAt: "2026-08-13T09:15:00.000Z",
    });
    const persistedArchive = await archive.load();
    const persistedReviewLedger = await reviewLedger.load();
    const archiveAudit = auditStrategyResearchEvidenceArchive({
      archive: persistedArchive,
      auditId: "local-evidence-archive-audit-for-review-session-current",
      auditedAt: "2026-08-13T10:00:00.000Z",
    });
    const protocolReadiness = assessStrategyResearchProtocolReadiness({
      protocol: createAtlasCoreTattooResearchProtocol(),
      audit: archiveAudit,
      reportId:
        "atlas-core-tattoo-protocol-readiness-for-review-session-current",
      evaluatedAt: "2026-08-13T10:00:00.000Z",
    });
    const evidenceReviewAudit = auditStrategyResearchEvidenceReviewLedger({
      ledger: persistedReviewLedger,
      auditId: "local-evidence-review-ledger-audit-for-review-session-current",
      auditedAt: "2026-08-13T10:00:00.000Z",
    });

    return assessStrategyResearchReviewSessionEligibility({
      protocol: createAtlasCoreTattooResearchProtocol(),
      protocolReadiness,
      archive: persistedArchive,
      archiveAudit,
      evidenceReviewLedger: persistedReviewLedger,
      evidenceReviewAudit,
      reportId: "atlas-core-tattoo-review-session-eligibility-current",
      evaluatedAt: "2026-08-13T10:00:00.000Z",
    });
  });

  server.get("/v1/research/atlas-core/replay-report", async () =>
    replayAtlasStrategyResearch({
      replayId: "technical-research-replay-0001",
      correlationId: "technical-research-replay-0001",
      replayedAt: "2026-08-12T10:02:00.000Z",
      records: createTechnicalReplayFixtures(),
    }),
  );

  return server;
}

function addBrowserSecurityHeaders(reply: {
  header(name: string, value: string): unknown;
}): void {
  reply.header("x-content-type-options", "nosniff");
  reply.header("x-frame-options", "DENY");
  reply.header("referrer-policy", "no-referrer");
  reply.header(
    "strict-transport-security",
    "max-age=31536000; includeSubDomains",
  );
  reply.header(
    "permissions-policy",
    "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  );
  reply.header("cross-origin-opener-policy", "same-origin");
  reply.header("cross-origin-resource-policy", "same-origin");
  reply.header("origin-agent-cluster", "?1");
  reply.header("x-permitted-cross-domain-policies", "none");
  reply.header(
    "content-security-policy",
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; frame-src https://challenges.cloudflare.com; img-src 'self' data:; font-src 'self' data:; media-src 'none'; worker-src 'none'; manifest-src 'none'; connect-src 'self' https://challenges.cloudflare.com; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; upgrade-insecure-requests",
  );
}

function createReportRequestGuard(input: {
  readonly maxRequests: number;
  readonly windowMs: number;
}): {
  allow(clientKey: string): {
    readonly allowed: boolean;
    readonly retryAfterSeconds: number;
  };
} {
  if (!Number.isInteger(input.maxRequests) || input.maxRequests < 1) {
    throw new Error("Report request maxRequests must be a positive integer.");
  }
  if (!Number.isFinite(input.windowMs) || input.windowMs < 1000) {
    throw new Error("Report request windowMs must be at least one second.");
  }

  const requestsByClient = new Map<string, number[]>();
  return {
    allow(clientKey: string) {
      const now = Date.now();
      const threshold = now - input.windowMs;
      const previous = requestsByClient.get(clientKey) ?? [];
      const recent = previous.filter((occurredAt) => occurredAt > threshold);
      if (recent.length >= input.maxRequests) {
        const oldest = recent[0] ?? now;
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((oldest + input.windowMs - now) / 1000),
          ),
        };
      }
      recent.push(now);
      requestsByClient.set(clientKey, recent);
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}

function createTurnstileFromEnvironment():
  BuildServerOptions["turnstile"] | undefined {
  const siteKey = process.env["KELDAVO_TURNSTILE_SITE_KEY"]?.trim();
  const secret = process.env["KELDAVO_TURNSTILE_SECRET"]?.trim();
  if (
    (siteKey === undefined || siteKey === "") &&
    (secret === undefined || secret === "")
  ) {
    return undefined;
  }
  if (
    siteKey === undefined ||
    siteKey === "" ||
    secret === undefined ||
    secret === ""
  ) {
    throw new Error(
      "KELDAVO_TURNSTILE_SITE_KEY and KELDAVO_TURNSTILE_SECRET must be configured together.",
    );
  }

  return {
    siteKey,
    async verify(input) {
      try {
        const body = new URLSearchParams({
          secret,
          response: input.token,
          remoteip: input.remoteIp,
        });
        const response = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body,
            signal: AbortSignal.timeout(10_000),
          },
        );
        if (!response.ok) return false;
        const result = (await response.json()) as {
          readonly success?: unknown;
          readonly action?: unknown;
        };
        return result.success === true && result.action === input.action;
      } catch {
        return false;
      }
    },
  };
}

const TURNSTILE_REVIEW_COOKIE = "__Host-keldavo-human-review";
const TURNSTILE_REVIEW_MAX_AGE_SECONDS = 10 * 60;

function createTurnstileReviewCookie(sessionId: string): string {
  return `${TURNSTILE_REVIEW_COOKIE}=${sessionId}; Max-Age=${TURNSTILE_REVIEW_MAX_AGE_SECONDS}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function createTurnstileReviewSession(
  sessions: Map<string, TurnstileReviewSession>,
  input: PostTradeReviewQuerystring,
): string {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(id);
  }
  const id = randomBytes(32).toString("base64url");
  sessions.set(id, {
    expiresAt: now + TURNSTILE_REVIEW_MAX_AGE_SECONDS * 1000,
    input,
  });
  return id;
}

function readTurnstileReviewSession(
  cookieHeader: string | undefined,
  sessions: Map<string, TurnstileReviewSession>,
): PostTradeReviewQuerystring | undefined {
  const id = cookieValue(cookieHeader, TURNSTILE_REVIEW_COOKIE);
  if (id === undefined || id === "") return undefined;
  const session = sessions.get(id);
  if (session === undefined) return undefined;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(id);
    return undefined;
  }
  return session.input;
}

function cleanPostTradeReviewInput(
  input: PostTradeReviewQuerystring,
): PostTradeReviewQuerystring {
  return postTradeReviewDraft(input) as PostTradeReviewQuerystring;
}

function postTradeReviewDraft(
  input: PostTradeReviewQuerystring,
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    Object.entries(input).filter(
      ([key, value]) =>
        typeof value === "string" &&
        key !== "turnstileToken" &&
        key !== "cf-turnstile-response" &&
        key !== "turnstileReplay" &&
        key !== "turnstileReplayAt",
    ),
  ) as Readonly<Record<string, string>>;
}

function cookieValue(
  cookieHeader: string | undefined,
  name: string,
): string | undefined {
  return cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function snapshotComparisonFor(
  source: {
    getSessionSnapshotComparison?():
      CoinMarketCapMarketContextSnapshotComparison | undefined;
  },
  latest: CoinMarketCapMarketContext,
): CoinMarketCapMarketContextSnapshotComparison {
  return (
    source.getSessionSnapshotComparison?.() ??
    createCoinMarketCapMarketContextSnapshotComparison({
      latest,
      retainedSnapshotCount: 1,
    })
  );
}

function isPublicDemoRequest(url: string): boolean {
  const pathname = url.split("?", 1)[0] ?? "";
  return (
    pathname === "/" ||
    pathname === "/health" ||
    pathname.startsWith("/demo/") ||
    pathname.startsWith("/assets/")
  );
}

function createCoinMarketCapMarketContextSourceFromEnvironment():
  CoinMarketCapMarketContextSource | undefined {
  if (process.env["COINMARKETCAP_CONTEXT_ENABLED"] !== "true") {
    return undefined;
  }

  const proApiCredential = process.env["COINMARKETCAP_API_KEY"];
  const credentialConfigured =
    proApiCredential !== undefined && proApiCredential.trim().length > 0;
  const rotatedAt = process.env["COINMARKETCAP_KEY_ROTATED_AT"];
  const configuredMaximumAgeDays =
    process.env["COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS"];
  const maximumAgeDays =
    configuredMaximumAgeDays === undefined ||
    configuredMaximumAgeDays.trim() === ""
      ? undefined
      : Number(configuredMaximumAgeDays);
  const evidenceProfile = parseCoinMarketCapEvidenceProfile(
    process.env["COINMARKETCAP_EVIDENCE_PROFILE"],
  );
  assessCoinMarketCapCredentialRotationPolicy({
    credentialConfigured,
    ...(rotatedAt === undefined ? {} : { rotatedAt }),
    ...(maximumAgeDays === undefined ? {} : { maximumAgeDays }),
  });
  return new CoinMarketCapMarketContextSource({
    httpClient: createCoinMarketCapFetchHttpClient(),
    ...(proApiCredential === undefined ? {} : { proApiCredential }),
    ...(evidenceProfile === undefined ? {} : { evidenceProfile }),
  });
}

function createCoinMarketCapPostTradeBenchmarkSourceFromEnvironment():
  CoinMarketCapPostTradeBenchmarkSource | undefined {
  if (process.env["COINMARKETCAP_CONTEXT_ENABLED"] !== "true") {
    return undefined;
  }
  const proApiCredential = process.env["COINMARKETCAP_API_KEY"]?.trim();
  if (proApiCredential === undefined || proApiCredential === "") {
    return undefined;
  }
  const evidenceProfile = parseCoinMarketCapEvidenceProfile(
    process.env["COINMARKETCAP_EVIDENCE_PROFILE"],
  );
  if (
    evidenceProfile !== undefined &&
    evidenceProfile !== "AUTHENTICATED_CMC_EVIDENCE"
  ) {
    throw new Error(
      "Post-trade CMC100 benchmarking requires AUTHENTICATED_CMC_EVIDENCE when enabled.",
    );
  }
  return new CoinMarketCapPostTradeBenchmarkSource({
    httpClient: createCoinMarketCapFetchHttpClient(),
    proApiCredential,
    evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
  });
}

function createCoinMarketCapPostTradeEnrichmentSourceFromEnvironment():
  CoinMarketCapPostTradeEnrichmentSource | undefined {
  if (process.env["COINMARKETCAP_CONTEXT_ENABLED"] !== "true") {
    return undefined;
  }
  const proApiCredential = process.env["COINMARKETCAP_API_KEY"]?.trim();
  if (proApiCredential === undefined || proApiCredential === "") {
    return undefined;
  }
  const evidenceProfile = parseCoinMarketCapEvidenceProfile(
    process.env["COINMARKETCAP_EVIDENCE_PROFILE"],
  );
  if (
    evidenceProfile !== undefined &&
    evidenceProfile !== "AUTHENTICATED_CMC_EVIDENCE"
  ) {
    throw new Error(
      "Post-trade CMC enrichment requires AUTHENTICATED_CMC_EVIDENCE when enabled.",
    );
  }
  return new CoinMarketCapPostTradeEnrichmentSource({
    httpClient: createCoinMarketCapFetchHttpClient(),
    proApiCredential,
    evidenceProfile: "AUTHENTICATED_CMC_EVIDENCE",
  });
}

async function fetchPostTradeBenchmark(
  source: NonNullable<
    BuildServerOptions["coinMarketCapPostTradeBenchmarkSource"]
  >,
  review: KeldavoPostTradeReview,
): Promise<KeldavoPostTradeMarketBenchmark | undefined> {
  try {
    const benchmark = await source.fetchHistoricalBenchmark({
      entryAt: review.entry.occurredAt,
      exitAt: review.exit.occurredAt,
      reviewInterval: review.interval,
    });
    return {
      provider: "COINMARKETCAP",
      benchmark: "CMC100",
      endpoint: benchmark.source.endpoint,
      interval: benchmark.interval,
      entryObservedAt: benchmark.entry.observedAt,
      entryValue: benchmark.entry.value,
      exitObservedAt: benchmark.exit.observedAt,
      exitValue: benchmark.exit.value,
      percentChange: benchmark.percentChange,
      evidenceDigest: benchmark.evidence.contentDigest,
    };
  } catch {
    // The provider-candle review remains usable when the separate historical
    // benchmark cannot be obtained. The rendered report states this absence.
    return undefined;
  }
}

async function fetchPostTradeEnrichment(
  source: NonNullable<
    BuildServerOptions["coinMarketCapPostTradeEnrichmentSource"]
  >,
  review: KeldavoPostTradeReview,
): Promise<CoinMarketCapPostTradeEnrichment | undefined> {
  try {
    return await source.fetchHistoricalEnrichment({
      asset: review.instrument.baseAsset,
      entryAt: review.entry.occurredAt,
      exitAt: review.exit.occurredAt,
    });
  } catch {
    // Enrichment is deliberately optional. Provider candles still produce a
    // complete review when historical CMC context is unavailable.
    return undefined;
  }
}

function parseCoinMarketCapEvidenceProfile(
  value: string | undefined,
): CoinMarketCapMarketContextEvidenceProfile | undefined {
  if (value === undefined || value.trim() === "") {
    return undefined;
  }
  if (value === "LOCAL_PREVIEW" || value === "AUTHENTICATED_CMC_EVIDENCE") {
    return value;
  }
  throw new Error(
    "COINMARKETCAP_EVIDENCE_PROFILE must be LOCAL_PREVIEW or AUTHENTICATED_CMC_EVIDENCE.",
  );
}

interface PreparedPostTradeReviewRequest {
  readonly review: KeldavoPostTradeReview;
  readonly query: ReturnType<typeof createAtlasResearchHistoricalCandleQuery>;
}

function createPostTradeReviewHistoricalCandleSources(): {
  readonly bitstamp: HistoricalCandleSource;
  readonly hyperliquid: HistoricalCandleSource;
} {
  return {
    bitstamp: new BitstampHistoricalCandleSource({
      httpClient: createBitstampPublicFetchHttpClient(),
    }),
    hyperliquid: new HyperliquidHistoricalCandleSource({
      httpClient: createHyperliquidPublicFetchHttpClient(),
    }),
  };
}

function preparePostTradeReviewRequest(
  input: PostTradeReviewQuerystring,
  now: Date = new Date(),
): PreparedPostTradeReviewRequest {
  const provider = parseReviewProvider(input.provider);
  const asset = parseReviewAsset(input.asset);
  const direction = parseReviewDirection(input.direction);
  const setup = parseReviewSetup(input.setup);
  const declaredLeverage = optionalPositiveNumber(
    input.declaredLeverage,
    "declared leverage",
  );
  const requestedEntryAmountMode = parseEntryAmountMode(input.entryAmountMode);
  const isSpot = provider === "BITSTAMP";
  if (isSpot && direction === "SHORT") {
    throw new Error("Cash spot reviews can only record long trades.");
  }
  if (isSpot && declaredLeverage !== undefined) {
    throw new Error("Bitstamp spot reviews cannot use leverage.");
  }
  if (isSpot && requestedEntryAmountMode === "MARGIN") {
    throw new Error(
      "Bitstamp spot reviews use cash position value, not margin.",
    );
  }
  if (!isSpot && declaredLeverage === undefined) {
    throw new Error(
      "Perpetual reviews need the declared leverage so Keldavo can reconstruct margin and return on margin.",
    );
  }
  const entryAmountMode = isSpot
    ? "POSITION_VALUE"
    : (requestedEntryAmountMode ?? "MARGIN");
  const declaredEntries = declaredEntryPairs({
    input,
    entryAmountMode,
    declaredLeverage,
  });
  const declaredExits = declaredExitPairs(input);
  const [entry, ...additionalEntries] = declaredEntries;
  const finalExit = declaredExits.at(-1);
  if (entry === undefined || finalExit === undefined) {
    throw new Error("A completed trade needs at least one entry and one exit.");
  }
  const entryAt = entry.occurredAt;
  const exitAt = finalExit.occurredAt;
  const entryPrice = entry.price;
  const exitPrice = finalExit.price;
  const additionalExits = declaredExits.slice(0, -1);
  const stopLoss = optionalPositiveNumber(input.stopLoss, "stop loss");
  const additionalStopLosses = declaredLevelPairs(input, "stopLoss");
  const takeProfit = optionalPositiveNumber(input.takeProfit, "take profit");
  const additionalTakeProfits = declaredLevelPairs(input, "takeProfit");
  const durationMilliseconds = Date.parse(exitAt) - Date.parse(entryAt);
  if (durationMilliseconds <= 0) {
    throw new Error("Exit time must be after entry time.");
  }
  const interval = selectReviewInterval(durationMilliseconds);
  const maximumDuration = maximumReviewDurationMilliseconds(interval);
  if (durationMilliseconds > maximumDuration) {
    throw new Error(
      `This ${interval} review is limited to ${reviewDurationLabel(interval)} so the chart stays bounded and readable.`,
    );
  }

  const reviewId = `post-trade-${provider.toLowerCase()}-${asset.toLowerCase()}-${direction.toLowerCase()}-${Date.parse(entryAt)}-${Date.parse(exitAt)}`;
  const review = createKeldavoPostTradeReview(
    {
      kind: "keldavo.post-trade-review",
      schemaVersion: "v1",
      reviewId,
      mode: "POST_TRADE_REVIEW",
      instrument: postTradeReviewInstrument({ provider, asset }),
      interval,
      direction,
      setup,
      ...(entryAmountMode === undefined
        ? {}
        : { entryAmountBasis: entryAmountMode }),
      ...(declaredLeverage === undefined ? {} : { declaredLeverage }),
      entry,
      ...(additionalEntries.length === 0 ? {} : { additionalEntries }),
      exit: finalExit,
      ...(additionalExits.length === 0 ? {} : { additionalExits }),
      plan: {
        ...(stopLoss === undefined ? {} : { stopLoss }),
        ...(takeProfit === undefined ? {} : { takeProfit }),
        ...(additionalStopLosses.length === 0 ? {} : { additionalStopLosses }),
        ...(additionalTakeProfits.length === 0
          ? {}
          : { additionalTakeProfits }),
      },
      boundaries: {
        accountCapital: "NOT_COLLECTED",
        positionSize: "NOT_COLLECTED",
        financialAdvice: "NOT_PROVIDED",
        execution: "UNAVAILABLE",
      },
    },
    now,
  );
  const intervalMilliseconds = candleIntervalMilliseconds(interval);
  const startAt = new Date(
    Date.parse(entryAt) - intervalMilliseconds * 60,
  ).toISOString();
  const endAt = new Date(
    Math.min(now.getTime(), Date.parse(exitAt) + intervalMilliseconds * 15),
  ).toISOString();

  return {
    review,
    query: createAtlasResearchHistoricalCandleQuery({
      kind: "atlas.research-historical-candle-query",
      schemaVersion: "v1",
      queryId: `${reviewId}-closed-candle-window`,
      correlationId: reviewId,
      source: "keldavo-post-trade-review",
      mode: "RESEARCH",
      requestedAt: now.toISOString(),
      instrument: review.instrument,
      interval,
      startAt,
      endAt,
      closedBarsOnly: true,
    }),
  };
}

function declaredEntryPairs(input: {
  readonly input: PostTradeReviewQuerystring;
  readonly entryAmountMode: "POSITION_VALUE" | "MARGIN" | undefined;
  readonly declaredLeverage: number | undefined;
}): readonly {
  readonly occurredAt: string;
  readonly price: number;
  readonly declaredAmountUsd?: number;
  readonly notionalUsd?: number;
}[] {
  const entries = [1, 2, 3]
    .map((index) => {
      const timeKey =
        `entry${index === 1 ? "" : index}At` as keyof PostTradeReviewQuerystring;
      const priceKey =
        `entry${index === 1 ? "" : index}Price` as keyof PostTradeReviewQuerystring;
      const legacyNotionalKey =
        `entry${index === 1 ? "" : index}NotionalUsd` as keyof PostTradeReviewQuerystring;
      const amountKey =
        `entry${index === 1 ? "" : index}AmountUsd` as keyof PostTradeReviewQuerystring;
      const timestamp = input.input[timeKey];
      const price = input.input[priceKey];
      const amountUsd =
        input.input[amountKey] ?? input.input[legacyNotionalKey];
      if (
        index !== 1 &&
        (timestamp === undefined || timestamp === "") &&
        (price === undefined || price === "") &&
        (amountUsd === undefined || amountUsd === "")
      )
        return undefined;
      if (
        timestamp === undefined ||
        timestamp === "" ||
        price === undefined ||
        price === ""
      ) {
        throw new Error(`Entry ${index} needs a time and price.`);
      }
      const declaredAmount =
        amountUsd === undefined || amountUsd === ""
          ? undefined
          : positiveNumber(amountUsd, `entry ${index} USD amount`);
      if (
        input.entryAmountMode === "MARGIN" &&
        input.declaredLeverage === undefined
      ) {
        throw new Error("Margin-based entries require declared leverage.");
      }
      return {
        occurredAt: requiredUtcTimestamp(timestamp, `entry ${index} time`),
        price: positiveNumber(price, `entry ${index} price`),
        ...(declaredAmount === undefined
          ? {}
          : {
              declaredAmountUsd: declaredAmount,
              notionalUsd:
                input.entryAmountMode === "MARGIN"
                  ? declaredAmount * (input.declaredLeverage ?? 1)
                  : declaredAmount,
            }),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
  return entries.sort(
    (left, right) => Date.parse(left.occurredAt) - Date.parse(right.occurredAt),
  );
}

function parseEntryAmountMode(
  value: string | undefined,
): "POSITION_VALUE" | "MARGIN" | undefined {
  if (value === undefined || value === "") return undefined;
  if (value === "POSITION_VALUE" || value === "MARGIN") return value;
  throw new Error("Choose position value or margin as the entry amount basis.");
}

function declaredExitPairs(input: PostTradeReviewQuerystring): readonly {
  readonly occurredAt: string;
  readonly price: number;
  readonly closedSharePercent: number;
  readonly kind: "TAKE_PROFIT" | "STOP_LOSS" | "MANUAL";
}[] {
  const exits = [1, 2, 3]
    .map((index) => {
      const suffix = index === 1 ? "" : String(index);
      const timeKey = `exit${suffix}At` as keyof PostTradeReviewQuerystring;
      const priceKey = `exit${suffix}Price` as keyof PostTradeReviewQuerystring;
      const shareKey =
        `exit${suffix}SharePercent` as keyof PostTradeReviewQuerystring;
      const kindKey = `exit${suffix}Kind` as keyof PostTradeReviewQuerystring;
      const timestamp = input[timeKey];
      const price = input[priceKey];
      const share = input[shareKey];
      const kind = input[kindKey];
      if (
        index !== 1 &&
        (timestamp === undefined || timestamp === "") &&
        (price === undefined || price === "") &&
        (share === undefined || share === "") &&
        (kind === undefined || kind === "")
      )
        return undefined;
      if (
        timestamp === undefined ||
        timestamp === "" ||
        price === undefined ||
        price === ""
      ) {
        throw new Error(
          `Actual exit ${index} needs a time, price and position share.`,
        );
      }
      const exitShare =
        share === undefined || share === ""
          ? index === 1
            ? 100
            : undefined
          : positiveNumber(share, `actual exit ${index} share`);
      if (exitShare === undefined) {
        throw new Error(
          `Actual exit ${index} needs a time, price and position share.`,
        );
      }
      const rawKind = kind === undefined || kind === "" ? "MANUAL" : kind;
      if (
        rawKind !== "TAKE_PROFIT" &&
        rawKind !== "STOP_LOSS" &&
        rawKind !== "MANUAL"
      ) {
        throw new Error(
          "Choose take profit, stop loss or manual close for each actual exit.",
        );
      }
      const exitKind: "TAKE_PROFIT" | "STOP_LOSS" | "MANUAL" = rawKind;
      return {
        occurredAt: requiredUtcTimestamp(
          timestamp,
          `actual exit ${index} time`,
        ),
        price: positiveNumber(price, `actual exit ${index} price`),
        closedSharePercent: exitShare,
        kind: exitKind,
      };
    })
    .filter((exit): exit is NonNullable<typeof exit> => exit !== undefined);
  const total = exits.reduce((sum, exit) => sum + exit.closedSharePercent, 0);
  if (Math.abs(total - 100) > 0.0001) {
    throw new Error("Actual exit shares must add up to 100%.");
  }
  return exits.sort(
    (left, right) => Date.parse(left.occurredAt) - Date.parse(right.occurredAt),
  );
}

function declaredLevelPairs(
  input: PostTradeReviewQuerystring,
  prefix: "entry" | "stopLoss" | "takeProfit",
): readonly { readonly occurredAt: string; readonly price: number }[] {
  const values: { readonly occurredAt: string; readonly price: number }[] = [];
  for (const index of [2, 3]) {
    const timeKey = `${prefix}${index}At` as keyof PostTradeReviewQuerystring;
    const priceKey = (
      prefix === "entry" ? `entry${index}Price` : `${prefix}${index}`
    ) as keyof PostTradeReviewQuerystring;
    const timestamp = input[timeKey];
    const price = input[priceKey];
    if (
      (timestamp === undefined || timestamp === "") &&
      (price === undefined || price === "")
    )
      continue;
    if (
      timestamp === undefined ||
      timestamp === "" ||
      price === undefined ||
      price === ""
    ) {
      throw new Error(`${prefix} ${index} needs both a time and a price.`);
    }
    values.push({
      occurredAt: requiredUtcTimestamp(timestamp, `${prefix} ${index} time`),
      price: positiveNumber(price, `${prefix} ${index} price`),
    });
  }
  return values;
}

function parseReviewProvider(
  value: string | undefined,
): "BITSTAMP" | "HYPERLIQUID" {
  if (value === "BITSTAMP" || value === "HYPERLIQUID") return value;
  if (value === "BINANCE_USDSM") {
    throw new Error(
      "Binance USDⓈ-M is temporarily unavailable in this public demo. Choose Bitstamp spot or Hyperliquid perpetual.",
    );
  }
  throw new Error("Choose Bitstamp spot or Hyperliquid perpetual.");
}

function parseReviewAsset(value: string | undefined): string {
  const asset = value?.trim().toUpperCase();
  if (asset !== undefined && /^[A-Z0-9-]{2,15}$/.test(asset)) return asset;
  throw new Error(
    "Enter a token symbol using 2–15 letters, numbers or hyphens. Do not include the $ sign.",
  );
}

function parseReviewDirection(value: string | undefined): "LONG" | "SHORT" {
  if (value === "LONG" || value === "SHORT") return value;
  throw new Error("Choose long or short.");
}

function parseReviewSetup(
  value: string | undefined,
):
  | "CHART_STRUCTURE"
  | "CANDLE_STRUCTURE"
  | "SWING_TRADE"
  | "EMA_BOUNCE"
  | "BREAKOUT_RETEST"
  | "DISCRETIONARY" {
  if (
    value === "CHART_STRUCTURE" ||
    value === "CANDLE_STRUCTURE" ||
    value === "SWING_TRADE" ||
    value === "EMA_BOUNCE" ||
    value === "BREAKOUT_RETEST" ||
    value === "DISCRETIONARY"
  ) {
    return value;
  }
  throw new Error("Choose the setup you intended.");
}

function postTradeReviewInstrument(input: {
  readonly provider: "BITSTAMP" | "HYPERLIQUID";
  readonly asset: string;
}): CanonicalInstrument {
  if (input.provider === "BITSTAMP") {
    return {
      canonicalSymbol: `${input.asset}-USD-SPOT`,
      baseAsset: input.asset,
      quoteAsset: "USD",
      venue: "BITSTAMP",
      venueSymbol: `${input.asset.toLowerCase()}usd`,
      marketType: "SPOT",
    };
  }

  return {
    canonicalSymbol: `${input.asset}-USD-PERP`,
    baseAsset: input.asset,
    quoteAsset: "USD",
    venue: "HYPERLIQUID",
    venueSymbol: input.asset,
    marketType: "PERPETUAL",
  };
}

function postTradeProviderLabel(venue: CanonicalInstrument["venue"]): string {
  if (venue === "BITSTAMP") return "Bitstamp spot";
  return "Hyperliquid perpetual";
}

function requiredUtcTimestamp(
  value: string | undefined,
  label: string,
): string {
  if (value === undefined || value.trim() === "") {
    throw new Error(`Enter a complete ${label}.`);
  }
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || !value.endsWith("Z")) {
    throw new Error(`Enter a valid ${label}.`);
  }
  return new Date(parsed).toISOString();
}

function positiveNumber(value: string | undefined, label: string): number {
  if (value === undefined || value.trim() === "") {
    throw new Error(`Enter the ${label}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Enter a valid positive ${label}.`);
  }
  return parsed;
}

function optionalPositiveNumber(
  value: string | undefined,
  label: string,
): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  return positiveNumber(value, label);
}

function candleIntervalMilliseconds(interval: ResearchCandleInterval): number {
  return {
    "1m": 60_000,
    "5m": 300_000,
    "15m": 900_000,
    "1h": 3_600_000,
  }[interval];
}

/**
 * Keep the chart readable without asking a trader to know data resolutions.
 * The detail is selected only after both declared times are available and is
 * applied server-side, so a submitted interval cannot alter the evidence.
 */
function selectReviewInterval(
  durationMilliseconds: number,
): ResearchCandleInterval {
  if (durationMilliseconds <= 2 * 60 * 60_000) return "1m";
  if (durationMilliseconds <= 12 * 60 * 60_000) return "5m";
  if (durationMilliseconds <= 3 * 24 * 60 * 60_000) return "15m";
  return "1h";
}

function maximumReviewDurationMilliseconds(
  interval: ResearchCandleInterval,
): number {
  return {
    "1m": 12 * 60 * 60_000,
    "5m": 3 * 24 * 60 * 60_000,
    "15m": 7 * 24 * 60 * 60_000,
    "1h": 30 * 24 * 60 * 60_000,
  }[interval];
}

function reviewDurationLabel(interval: ResearchCandleInterval): string {
  return {
    "1m": "2 hours",
    "5m": "12 hours",
    "15m": "3 days",
    "1h": "30 days",
  }[interval];
}

function messageForPostTradeReviewInputError(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) return error.message;
  return "The completed trade details could not be read. Please check each required field.";
}

function createTechnicalAtlasCoreResearchContextAssembly() {
  return assembleAtlasCoreResearchContexts({
    assemblyInput: createAtlasCoreResearchContextAssemblyInput({
      kind: "atlas-core.research-context-assembly-input",
      schemaVersion: ATLAS_CORE_RESEARCH_CONTEXT_ASSEMBLY_CONTRACT_VERSION,
      assemblyId: "technical-research-context-assembly-fixture-0001",
      correlationId: "technical-research-context-assembly-fixture-0001",
      causationContextSnapshotId: "technical-context-fixture-0001",
      source: "atlas-core-strategy",
      mode: "RESEARCH",
      observedAt: "2026-08-13T13:05:05.000Z",
      configuration: {
        assemblyVersion: "0.1",
        structuralInterval: "15m",
        maximumContextAgeSeconds: 900,
        requiredContextFamilies: [
          "DAILY_AVWAP",
          "RANGE_REJECTION",
          "EMA_CLOUD",
          "STOCH_RSI",
        ],
      },
      subject: {
        researchRecordId: "technical-tattoo-research-record-fixture-0001",
        assessmentKind: "atlas-core.tattoo-rule-assessment",
        assessmentId: "tattoo-assessment-technical-tattoo-rule-fixture-0001",
        structuralInterval: "15m",
      },
      contextReferences: [
        {
          family: "DAILY_AVWAP",
          inputId: "technical-daily-avwap-context-fixture-0001",
          assessmentId:
            "avwap-context-assessment-technical-daily-avwap-context-fixture-0001",
          observedAt: "2026-08-13T13:00:00.000Z",
          interval: "15m",
          availability: "AVAILABLE",
        },
        {
          family: "RANGE_REJECTION",
          inputId: "technical-range-rejection-fixture-0001",
          assessmentId:
            "range-rejection-assessment-technical-range-rejection-fixture-0001",
          observedAt: "2026-08-13T13:00:00.000Z",
          interval: "15m",
          availability: "AVAILABLE",
        },
        {
          family: "EMA_CLOUD",
          inputId: "technical-ema-cloud-context-fixture-0001",
          assessmentId:
            "ema-cloud-context-assessment-technical-ema-cloud-context-fixture-0001",
          observedAt: "2026-08-13T13:00:00.000Z",
          interval: "15m",
          availability: "AVAILABLE",
        },
        {
          family: "STOCH_RSI",
          inputId: "technical-stoch-rsi-context-fixture-0001",
          assessmentId:
            "stoch-rsi-context-assessment-technical-stoch-rsi-context-fixture-0001",
          observedAt: "2026-08-13T13:05:00.000Z",
          interval: "1m",
          availability: "AVAILABLE",
        },
      ],
    }),
    producedAt: "2026-08-13T13:05:05.000Z",
  });
}
