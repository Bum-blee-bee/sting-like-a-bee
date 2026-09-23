import type {
  AtlasResearchHistoricalCandle,
  AtlasResearchHistoricalCandleSnapshot,
} from "@atlas/contracts";

import {
  assessKeldavoPostTradeReview,
  type PostTradeReviewCandleBodyParticipation,
  type PostTradeReviewCandleDirection,
  type PostTradeReviewCandleDirectionRelation,
  type PostTradeReviewChartStructure,
  type PostTradeReviewChartStructureDirectionRelation,
  type KeldavoPostTradeReview,
  type KeldavoPostTradeReviewAssessment,
  type KeldavoPostTradeMarketBenchmark,
  type PostTradeReviewLevelTouch,
} from "./post-trade-review.js";

export const KELDAVO_POST_TRADE_REVIEW_RENDER_VERSION = "v1" as const;

const VIEW_WIDTH = 1200;
const VIEW_HEIGHT = 550;
const PLOT_LEFT = 72;
const PLOT_RIGHT = 1128;
const PLOT_TOP = 108;
const PLOT_BOTTOM = 430;

export interface KeldavoPostTradeEvidenceFact {
  readonly key: string;
  readonly label: string;
  readonly value: number | string;
  readonly unit: "USD" | "PERCENT" | "INDEX" | "TEXT";
  readonly observedAt: string;
}

export interface KeldavoPostTradeEvidenceCandidate {
  readonly candidateId: string;
  readonly kind:
    | "ASSET_WINDOW"
    | "MARKET_REGIME"
    | "DAILY_SENTIMENT"
    | "MARKET_BENCHMARK"
    | "POST_EXIT_HINDSIGHT";
  readonly title: string;
  readonly description: string;
  readonly scope:
    "AVAILABLE_DURING_TRADE" | "DAILY_READING" | "POST_EXIT_HINDSIGHT";
  readonly facts: readonly KeldavoPostTradeEvidenceFact[];
  readonly source: {
    readonly provider: "COINMARKETCAP";
    readonly endpoint: string;
    readonly responseStatusTimestamp: string;
  };
  readonly evidenceDigest: string;
}

export interface KeldavoPostTradeEvidenceEnrichment {
  readonly candidates: readonly KeldavoPostTradeEvidenceCandidate[];
  readonly unavailableKinds?: readonly string[];
  readonly generatedAt: string;
  readonly cache?: { readonly state: "FRESH_FETCH" | "CACHED" };
}

export interface KeldavoPostTradeReviewRenderInput {
  readonly review: KeldavoPostTradeReview;
  readonly snapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly benchmark?: KeldavoPostTradeMarketBenchmark;
  readonly evidenceEnrichment?: KeldavoPostTradeEvidenceEnrichment;
  /** Browser-local declaration used to reopen or save this private review. */
  readonly draft?: Readonly<Record<string, string>>;
}

interface NumericCandle {
  readonly openedAt: string;
  readonly closedAt: string;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
}

/**
 * Renders a read-only post-trade review from a sealed provider candle snapshot.
 * The chart only illustrates the declared trade and retrieved closed candles: it
 * does not model fill quality, account capital, or a future trade idea. It may
 * display a declared-fill reconstruction when the trader supplies values.
 */
export function renderKeldavoPostTradeReviewHtml(
  input: KeldavoPostTradeReviewRenderInput,
): string {
  const assessment = assessKeldavoPostTradeReview({
    review: input.review,
    snapshot: input.snapshot,
    ...(input.benchmark === undefined ? {} : { benchmark: input.benchmark }),
  });
  const candles = numericCandles(input.snapshot);
  const chartMarkup = renderChart({ review: assessment.review, candles });
  const factualSummary = renderFactualSummary(assessment);
  const reviewObservations = renderReviewObservations(assessment);
  const performanceAnalytics = renderPerformanceAnalytics(assessment);
  const evidenceCandidates = postTradeEvidenceCandidates(input);
  const source = input.snapshot;
  const localJournalRecord = serializeForScript({
    schemaVersion: "v1",
    reviewId: assessment.review.reviewId,
    instrument: formatInstrument(assessment.review),
    provider: providerLabel(assessment.review),
    direction: directionLabel(assessment.review.direction),
    setup: setupLabel(assessment.review.setup),
    entryAt: assessment.review.entry.occurredAt,
    exitAt: assessment.review.exit.occurredAt,
    marketType: assessment.review.instrument.marketType,
    declaredLeverage: assessment.review.declaredLeverage,
    recordedDirectionalPercentChange:
      assessment.facts.declaredPosition?.returnOnDeclaredMarginPercent ??
      assessment.facts.declaredPosition?.declaredGrossPnlPercent ??
      assessment.facts.realizedDirectionalPercentChange,
    totalEntryNotionalUsd:
      assessment.facts.declaredPosition?.totalEntryNotionalUsd,
    totalDeclaredMarginUsd:
      assessment.facts.declaredPosition?.totalDeclaredMarginUsd,
    returnOnDeclaredMarginPercent:
      assessment.facts.declaredPosition?.returnOnDeclaredMarginPercent,
    declaredGrossPnlUsd: assessment.facts.declaredPosition?.declaredGrossPnlUsd,
    ...(input.draft === undefined ? {} : { draft: input.draft }),
    planEvidence: {
      stopLoss: assessment.facts.stopLoss,
      takeProfit: assessment.facts.takeProfit,
      ...(assessment.review.plan.takeProfit === undefined
        ? {}
        : {
            declaredExitRelativeToTarget: (
              assessment.review.direction === "LONG"
                ? assessment.review.exit.price >=
                  assessment.review.plan.takeProfit
                : assessment.review.exit.price <=
                  assessment.review.plan.takeProfit
            )
              ? "AT_OR_BEYOND"
              : "BEFORE",
          }),
    },
    sourceDigest: assessment.source.snapshotDigest,
    evidenceCandidates,
  });

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo post-trade review · ${escapeHtml(assessment.review.reviewId)}</title>
    <style>
      :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      * { box-sizing: border-box; }
      .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
      body { margin: 0; min-width: 320px; background: linear-gradient(180deg, #080b0a 0, #030504 42%, #000 100%); color: #edfff8; }
      main { width: min(1200px, calc(100% - 32px)); margin: 0 auto; padding: 36px 0 52px; }
      .eyebrow { margin: 0; color: #5ee2ad; font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
      h1 { margin: 8px 0 8px; font-size: clamp(30px, 5vw, 48px); letter-spacing: -.05em; line-height: 1; }
      .lead { max-width: 760px; margin: 0; color: #b8d8ca; font-size: 17px; line-height: 1.55; }
      .notice { margin: 24px 0; padding: 14px 16px; border: 1px solid #215b45; border-radius: 14px; background: #08110d; color: #c4ebd9; line-height: 1.45; }
      .notice strong { color: #82e9bd; }
      .review-actions { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 0 18px; padding: 13px 15px; border: 1px solid #276d51; border-radius: 13px; background: #070c09; }
      .review-actions p { margin: 0; color: #b2d7c4; font-size: 13px; line-height: 1.45; }
      .modify-trade { display: inline-flex; min-height: 42px; flex: 0 0 auto; align-items: center; justify-content: center; border: 1px solid #45bd83; border-radius: 10px; padding: 0 14px; background: #0b3624; color: #e7fff2; font-size: 14px; font-weight: 800; text-decoration: none; }
      .modify-trade:hover { background: #10442c; }
      .chart-shell { overflow: hidden; border: 1px solid #1d654a; border-radius: 18px; background: #04110d; box-shadow: 0 24px 90px rgba(0, 0, 0, .35); }
      svg { display: block; width: 100%; height: auto; }
      .summary-section { margin: 20px 0; }
      .facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
      .fact { min-height: 128px; padding: 16px; border: 1px solid #1e5d46; border-radius: 14px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .14), transparent 46%), #070b09; }
      .metric-heading { display: flex; align-items: center; gap: 7px; }
      .fact-label { color: #9bcbb5; font-size: 12px; font-weight: 750; letter-spacing: .05em; text-transform: uppercase; }
      .fact-value { display: block; margin-top: 8px; color: #f1fff8; font-size: 21px; font-weight: 780; letter-spacing: -.035em; }
      .fact-detail { display: block; margin-top: 6px; color: #a4c7b7; font-size: 13px; line-height: 1.35; }
      .metric-help { position: relative; display: inline-grid; width: 17px; height: 17px; place-items: center; border: 1px solid #427762; border-radius: 999px; color: #9fd8b8; font-size: 11px; font-weight: 850; line-height: 1; cursor: help; outline: none; }
      .metric-help::after { position: absolute; z-index: 5; top: calc(100% + 8px); left: 50%; width: min(260px, 68vw); padding: 9px 10px; border: 1px solid #347457; border-radius: 9px; background: #082319; box-shadow: 0 12px 34px rgba(0, 0, 0, .42); color: #d7f4e5; content: attr(data-help); font-size: 12px; font-weight: 600; letter-spacing: 0; line-height: 1.4; opacity: 0; pointer-events: none; text-transform: none; transform: translateX(-50%) translateY(-3px); transition: opacity .14s ease, transform .14s ease; }
      .metric-help:hover::after, .metric-help:focus::after { opacity: 1; transform: translateX(-50%) translateY(0); }
      .debrief { margin-top: 24px; padding: 22px; border: 1px solid #2a7656; border-radius: 16px; background: radial-gradient(circle at 100% 0, rgba(29, 147, 96, .16), transparent 42%), #07100c; }
      .debrief-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .debrief-card { min-height: 150px; padding: 16px; border: 1px solid rgba(65, 139, 101, .55); border-radius: 13px; background: rgba(2, 18, 12, .52); }
      .debrief-card:last-child { grid-column: 1 / -1; min-height: 0; }
      .debrief-label { display: block; color: #8fe0b6; font-size: 11px; font-weight: 820; letter-spacing: .1em; text-transform: uppercase; }
      .debrief-title { display: block; margin-top: 8px; color: #f0fff7; font-size: 18px; font-weight: 800; letter-spacing: -.025em; }
      .debrief-detail { display: block; margin-top: 8px; color: #c0e1d0; font-size: 14px; line-height: 1.5; }
      .evidence-enrichment { margin-top: 14px; padding: 18px; border: 1px solid #2f7457; border-radius: 14px; background: radial-gradient(circle at 100% 0, rgba(41, 190, 129, .14), transparent 38%), #040a07; }
      .evidence-enrichment h3 { margin: 6px 0 0; color: #f0fff7; font-size: 20px; letter-spacing: -.03em; }
      .evidence-intro { max-width: 760px; margin: 8px 0 0; color: #b8d9c8; font-size: 14px; line-height: 1.5; }
      .evidence-boundary { margin: 12px 0 0; padding: 10px 12px; border-left: 3px solid #50d59b; background: rgba(5, 31, 21, .72); color: #ccebdc; font-size: 13px; line-height: 1.45; }
      .evidence-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
      .evidence-candidate { position: relative; padding: 15px; border: 1px solid #235f47; border-radius: 13px; background: rgba(2, 17, 11, .78); transition: border-color .15s ease, background .15s ease; }
      .evidence-candidate:has(.evidence-check:checked) { border-color: #55d79d; background: rgba(7, 42, 28, .82); }
      .evidence-candidate.hindsight { border-color: #765f2d; background: rgba(31, 24, 6, .48); }
      .evidence-candidate.hindsight:has(.evidence-check:checked) { border-color: #d4a948; }
      .evidence-selector { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; }
      .evidence-check { width: 18px; height: 18px; flex: 0 0 auto; margin: 2px 0 0; accent-color: #42c98f; }
      .evidence-kind { display: block; color: #65dba7; font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
      .hindsight .evidence-kind { color: #e0bd6c; }
      .evidence-title { display: block; margin-top: 5px; color: #effff7; font-size: 16px; font-weight: 810; line-height: 1.25; }
      .evidence-description { margin: 9px 0 0; color: #abcdbd; font-size: 12px; line-height: 1.45; }
      .evidence-facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; margin: 13px 0 0; }
      .evidence-fact { padding: 9px; border: 1px solid rgba(54, 116, 87, .48); border-radius: 9px; background: rgba(0, 8, 5, .52); }
      .evidence-fact dt { color: #8fbba6; font-size: 10px; line-height: 1.3; }
      .evidence-fact dd { margin: 4px 0 0; color: #e0f7eb; font-size: 13px; font-weight: 760; line-height: 1.3; }
      .evidence-controls { display: grid; grid-template-columns: minmax(150px, .42fr) minmax(0, 1fr); gap: 9px; margin-top: 13px; }
      .evidence-controls label { color: #9cc8b2; font-size: 11px; font-weight: 720; }
      .evidence-controls select, .evidence-controls input { display: block; width: 100%; min-height: 40px; margin-top: 5px; border: 1px solid #2a6a50; border-radius: 9px; padding: 8px 10px; background: #02130c; color: #e8fff4; font: 12px/1.3 inherit; }
      .evidence-controls select:focus, .evidence-controls input:focus { border-color: #67dca5; outline: 2px solid rgba(94, 226, 173, .16); }
      .evidence-source { margin: 11px 0 0; color: #7fa995; font-size: 10px; line-height: 1.45; overflow-wrap: anywhere; }
      .evidence-source summary { width: fit-content; color: #9cc8b2; font-size: 11px; font-weight: 760; cursor: pointer; }
      .evidence-source p { margin: 7px 0 0; color: #7fa995; }
      .evidence-empty { margin: 14px 0 0; padding: 14px; border: 1px solid #4b6659; border-radius: 11px; color: #bed7ca; font-size: 13px; line-height: 1.5; }
      .saved-evidence-label { margin: 12px 0 0; color: #8ee1b8; font-size: 12px; font-weight: 800; }
      .saved-evidence-note { margin: 7px 0 0; color: #c1dfd0; font-size: 12px; line-height: 1.45; white-space: pre-wrap; }
      .reflection { margin-top: 12px; padding: 16px; border: 1px solid rgba(65, 139, 101, .55); border-radius: 13px; background: rgba(2, 18, 12, .52); }
      .reflection-topline { display: flex; align-items: start; justify-content: space-between; gap: 16px; }
      .reflection h3 { margin: 6px 0 0; color: #f0fff7; font-size: 18px; letter-spacing: -.025em; }
      .reflection p { max-width: 650px; margin: 8px 0 0; color: #c0e1d0; font-size: 14px; line-height: 1.5; }
      .reflection textarea { display: block; width: 100%; min-height: 92px; margin-top: 14px; resize: vertical; border: 1px solid #2d7355; border-radius: 10px; padding: 11px 12px; background: #03170f; color: #edfff8; font: 14px/1.5 inherit; }
      .reflection textarea:focus { border-color: #67dca5; outline: 2px solid rgba(94, 226, 173, .18); outline-offset: 2px; }
      .reflection-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 11px; }
      .reflection-status { margin: 0; color: #9dc9b3; font-size: 12px; line-height: 1.4; }
      .reflection-button { min-height: 38px; flex: 0 0 auto; border: 1px solid #41ae79; border-radius: 9px; padding: 0 12px; background: #0b3624; color: #e7fff2; font: 800 13px/1 inherit; cursor: pointer; }
      .reflection-button:hover { background: #10442c; }
      .details-panel { margin-top: 24px; border: 1px solid #1e5d46; border-radius: 14px; background: #070b09; overflow: hidden; }
      .details-panel > summary { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 17px 19px; color: #e1f8ea; font-size: 16px; font-weight: 800; cursor: pointer; list-style: none; }
      .details-panel > summary::-webkit-details-marker { display: none; }
      .details-panel > summary::after { color: #75dba9; content: "+"; font-size: 22px; font-weight: 500; line-height: 1; }
      .details-panel[open] > summary { border-bottom: 1px solid #1e5d46; }
      .details-panel[open] > summary::after { content: "−"; }
      .details-content { padding: 20px; }
      .observations { margin-top: 24px; padding: 20px; border: 1px solid #1e5d46; border-radius: 14px; background: #070b09; }
      .analytics { margin-top: 24px; padding: 20px; border: 1px solid #1e5d46; border-radius: 14px; background: #070b09; }
      .analytics-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
      .analytic { min-height: 138px; padding: 16px; border: 1px solid #205a44; border-radius: 12px; background: rgba(2, 18, 12, .58); }
      .benchmark-receipt { display: grid; grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr); gap: 18px; margin-top: 14px; padding: 18px; border: 1px solid #337c59; border-radius: 13px; background: linear-gradient(120deg, rgba(10, 57, 39, .72), rgba(3, 22, 14, .72)); } .benchmark-receipt h3 { margin: 6px 0; color: #edfff6; font-size: 17px; letter-spacing: -.025em; } .benchmark-receipt p { margin: 0; color: #afd2bf; font-size: 13px; line-height: 1.45; } .benchmark-receipt dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; } .benchmark-receipt dl > div { padding: 10px; border: 1px solid rgba(65, 139, 101, .5); border-radius: 9px; background: rgba(2, 17, 11, .42); } .benchmark-receipt dl > div:last-child { grid-column: 1 / -1; } .benchmark-receipt dt { color: #8dbba4; font-size: 11px; font-weight: 760; letter-spacing: .05em; text-transform: uppercase; } .benchmark-receipt dd { margin: 5px 0 0; color: #dcf4e7; font-size: 12px; line-height: 1.35; overflow-wrap: anywhere; } .benchmark-receipt .benchmark-limit { grid-column: 1 / -1; padding-top: 12px; border-top: 1px solid rgba(87, 156, 117, .35); color: #d1e8db; }
      .analytic-label { display: block; color: #b9dccb; font-size: 12px; font-weight: 780; letter-spacing: .045em; text-transform: uppercase; }
      .analytic-value { display: block; margin-top: 11px; color: #f1fff8; font-size: 20px; font-weight: 780; letter-spacing: -.025em; }
      .analytic-detail { display: block; margin-top: 7px; color: #a4c7b7; font-size: 13px; line-height: 1.4; }
      .section-heading { display: flex; align-items: end; justify-content: space-between; gap: 18px; margin-bottom: 16px; }
      .section-heading h2 { margin: 5px 0 0; font-size: 21px; letter-spacing: -.03em; }
      .section-heading > p { max-width: 390px; margin: 0; color: #a4c7b7; font-size: 13px; line-height: 1.45; }
      .observation-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .observation { min-height: 138px; padding: 16px; border: 1px solid #205a44; border-radius: 12px; background: rgba(2, 18, 12, .58); }
      .observation-topline { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .observation-label { color: #b9dccb; font-size: 12px; font-weight: 780; letter-spacing: .045em; text-transform: uppercase; }
      .observation-status { color: #84e8bd; font-size: 10px; font-weight: 850; letter-spacing: .08em; }
      .observation-status.declared { color: #a9cdbd; }
      .observation-status.limited { color: #f3c969; }
      .observation-value { display: block; margin-top: 11px; color: #f1fff8; font-size: 19px; font-weight: 780; letter-spacing: -.025em; }
      .observation-detail { display: block; margin-top: 7px; color: #a4c7b7; font-size: 13px; line-height: 1.4; }
      .checks { margin-top: 22px; }
      .checks h2 { margin: 0 0 12px; font-size: 18px; letter-spacing: -.025em; }
      .checks ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 20px; margin: 0; padding: 0; list-style: none; }
      .checks li { color: #b8d8ca; font-size: 14px; line-height: 1.45; }
      .check-status { display: inline-block; min-width: 74px; margin-right: 8px; color: #84e8bd; font-size: 11px; font-weight: 850; letter-spacing: .07em; }
      .check-status.limited, .check-status.missing { color: #f3c969; }
      .journal { display: flex; align-items: center; justify-content: space-between; gap: 22px; margin-top: 22px; padding: 20px; border: 1px solid #1e5d46; border-radius: 14px; background: rgba(4, 27, 19, .86); }
      .journal h2 { margin: 6px 0 7px; font-size: 19px; letter-spacing: -.025em; }
      .journal p { max-width: 650px; margin: 0; color: #a4c7b7; font-size: 14px; line-height: 1.45; }
      .journal-actions { display: flex; flex: 0 0 auto; flex-wrap: wrap; gap: 10px; }
      .journal-button, .journal-link { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; border-radius: 10px; padding: 0 14px; font: 800 14px/1 inherit; text-decoration: none; cursor: pointer; }
      .journal-button { border: 0; background: linear-gradient(180deg, #5cdba4, #2fa978); color: #02150d; }
      .journal-button:hover { filter: brightness(1.06); }
      .journal-link { border: 1px solid #2b7556; background: #08291b; color: #dff9ea; }
      .journal-link:hover { background: #0d3b26; }
      .journal-status { margin-top: 10px !important; color: #89cfae !important; font-size: 13px !important; }
      .provenance { margin: 18px 0 0; color: #8fb5a3; font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
      @media (max-width: 760px) { main { width: min(100% - 24px, 1200px); padding-top: 24px; } .facts, .observation-grid, .analytics-grid, .evidence-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .benchmark-receipt { grid-template-columns: 1fr; } .section-heading, .review-actions { display: block; } .section-heading > p { margin-top: 10px; } .review-actions p { margin-bottom: 12px; } .checks ul { grid-template-columns: 1fr; } .journal { display: block; } .journal-actions { margin-top: 16px; } }
      @media (max-width: 520px) { .facts, .observation-grid, .analytics-grid, .debrief-grid, .evidence-grid, .evidence-facts, .evidence-controls { grid-template-columns: 1fr; } .debrief-card:last-child { grid-column: auto; } }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">Keldavo · post-trade review</p>
      <h1>Review the trade. Keep the judgment yours.</h1>
      <p class="lead">This read-only view places your declared fills, exits and plan beside a bounded set of closed source candles, then measures the completed path against the plan and market window.</p>
      <p class="notice"><strong>Scope:</strong> ${escapeHtml(formatInstrument(assessment.review))} · ${escapeHtml(providerLabel(assessment.review))} market-data source · ${escapeHtml(assessment.review.interval)} closed bars · ${escapeHtml(directionLabel(assessment.review.direction))}. Declared USD fill values can reconstruct a gross historical outcome, but Keldavo does not collect account capital, assess fill quality or provide financial advice.</p>
      <div class="review-actions"><p>Spotted an error? Reopen this completed-trade declaration, adjust only the recorded facts, then apply the changes to build a fresh read-only review.</p><a class="modify-trade" id="modify-trade" href="/demo/post-trade-review">Modify trade</a></div>
      <section class="chart-shell" aria-label="Declared trade and selected market-data-source candles">
        ${chartMarkup}
      </section>
      <section class="summary-section" aria-label="Trade summary">
        <div class="section-heading"><div><p class="eyebrow">At a glance</p><h2>The completed trade, briefly</h2></div><p>Short factual references. Select the <strong>?</strong> beside a label for a plain-language explanation.</p></div>
        <div class="facts">${factualSummary}</div>
      </section>
      <section class="debrief" aria-label="Trade debrief">
        <div class="section-heading"><div><p class="eyebrow">Trade debrief</p><h2>A measured reading of the trade</h2></div><p>These comparisons explain where the recorded outcome came from and which parts of the declared plan the available candles can support.</p></div>
        <div class="debrief-grid">${renderTradeDebrief(assessment, evidenceCandidates.length)}</div>
        ${renderEvidenceEnrichment(evidenceCandidates, input.evidenceEnrichment)}
        <section class="reflection" aria-label="Private trader reflection">
          <div class="reflection-topline"><div><p class="eyebrow">Your reflection</p><h3>Add the decision context the data cannot see</h3><p>Record the reason for entry, the reason for exit, or what you noticed while managing the trade. This private note complements the measured review and stays only in this browser.</p></div></div>
          <label class="sr-only" for="trader-reflection">Private reflection for this trade</label>
          <textarea id="trader-reflection" maxlength="600" placeholder="Optional private note…"></textarea>
          <div class="reflection-actions"><p class="reflection-status" id="reflection-status" role="status">Not saved yet.</p><button class="reflection-button" id="save-reflection" type="button">Save reflection</button></div>
        </section>
      </section>
      <details class="details-panel" aria-label="Measured details">
        <summary>Show measured details and data notes</summary>
        <div class="details-content">
          <section class="observations" aria-label="Evidence-backed review observations">
            <div class="section-heading"><div><p class="eyebrow">What the data observed</p><h2>Source-backed notes</h2></div><p>Direct observations kept separate from interpretation.</p></div>
            <div class="observation-grid">${reviewObservations}</div>
          </section>
          <section class="analytics" aria-label="Measured past trade analytics">
            <div class="section-heading"><div><p class="eyebrow">Measured context</p><h2>Price and market references</h2></div><p>Measurements from declared prices, closed source candles and the attached historical market benchmark.</p></div>
            <div class="analytics-grid">${performanceAnalytics}</div>
            ${renderHistoricalBenchmarkReceipt(assessment)}
          </section>
        </div>
      </details>
      <details class="details-panel" aria-label="About this review">
        <summary>About this review</summary>
        <div class="details-content">
          <p class="lead">This review uses ${assessment.source.candleCount} closed candles from ${escapeHtml(source.provider.sourceId)}. It keeps a snapshot reference so the recorded facts can be checked again. Candle data cannot prove an execution venue, fill sequence, slippage or account-level risk.</p>
          <section class="checks" aria-label="Data checks and limits">
            <ul>${assessment.reviewChecks
              .map(
                (check) =>
                  `<li><span class="check-status ${check.status.toLowerCase()}">${escapeHtml(check.status)}</span><strong>${escapeHtml(check.label)}.</strong> ${escapeHtml(check.detail)}</li>`,
              )
              .join("")}</ul>
          </section>
          <p class="provenance">Market-data source: ${escapeHtml(source.provider.sourceId)} · snapshot digest: ${escapeHtml(assessment.source.snapshotDigest)} · coverage: ${escapeHtml(assessment.source.coverage)}. The candle window is a bounded source response, not proof of an execution venue or an assertion that all market activity has been captured.</p>
        </div>
      </details>
      <section class="journal" aria-label="Private local journal">
        <div><p class="eyebrow">Private local journal</p><h2>Keep this review in this browser</h2><p>Optional and private: Keldavo stores a small reference only in this browser after you choose to save it. No email, account, persistent server record, wallet connection or API credential is involved.</p><p class="journal-status" id="journal-status" role="status">This review has not been saved.</p></div>
        <div class="journal-actions"><button class="journal-button" id="save-to-private-journal" type="button">Save to private journal</button><a class="journal-link" href="/demo/post-trade-review/journal">View journal dashboard</a></div>
      </section>
    </main>
      <script>
        (() => {
        const journalKey = "keldavo.post-trade-review.private-journal.v1";
        const reflectionKey = "keldavo.post-trade-review.private-reflections.v1";
        const editDraftKey = "keldavo.post-trade-review.edit-draft.v1";
        const record = ${localJournalRecord};
        const save = document.getElementById("save-to-private-journal");
        const status = document.getElementById("journal-status");
        const modify = document.getElementById("modify-trade");
        const reflection = document.getElementById("trader-reflection");
        const saveReflection = document.getElementById("save-reflection");
        const reflectionStatus = document.getElementById("reflection-status");
        const draftEditReviewId = typeof record.draft?.editReviewId === "string" && record.draft.editReviewId.length > 0 ? record.draft.editReviewId : null;
        const editedReviewId = draftEditReviewId || new URLSearchParams(window.location.search).get("editReviewId") || null;
        const reflectionId = editedReviewId || record.reviewId;
        const maximumJournalUpdates = 5;
        modify.addEventListener("click", (event) => {
          event.preventDefault();
          if (!record.draft || typeof record.draft !== "object") return;
          try {
            const draft = { ...record.draft, editReviewId: record.reviewId };
            window.localStorage.setItem(editDraftKey, JSON.stringify({ reviewId: record.reviewId, draft }));
            window.location.assign("/demo/post-trade-review?edit=1&editReviewId=" + encodeURIComponent(record.reviewId));
          } catch {
            status.textContent = "Browser storage is unavailable, so this review cannot be reopened for editing.";
          }
        });
        function readJournal() {
          try {
            const parsed = JSON.parse(window.localStorage.getItem(journalKey) || "[]");
            return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry === "object") : [];
          } catch { return []; }
        }
        function writeJournal(entries) {
          try { window.localStorage.setItem(journalKey, JSON.stringify(entries)); return true; }
          catch { return false; }
        }
        function readReflections() {
          try {
            const parsed = JSON.parse(window.localStorage.getItem(reflectionKey) || "{}");
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
          } catch { return {}; }
        }
        function writeReflection(value) {
          try {
            const reflections = readReflections();
            if (value) reflections[reflectionId] = value;
            else delete reflections[reflectionId];
            window.localStorage.setItem(reflectionKey, JSON.stringify(reflections));
            return true;
          } catch { return false; }
        }
        function updateSavedReflection(value) {
          const entries = readJournal();
          const updated = entries.map((entry) =>
            entry.reviewId === record.reviewId || entry.reviewId === editedReviewId
              ? { ...entry, reflection: value }
              : entry,
          );
          if (!updated.some((entry, index) => entry !== entries[index])) return true;
          return writeJournal(updated);
        }
        reflection.value = String(readReflections()[reflectionId] || "");
        if (reflection.value) reflectionStatus.textContent = "Saved only in this browser.";
        saveReflection.addEventListener("click", () => {
          const value = reflection.value.trim();
          if (!writeReflection(value) || !updateSavedReflection(value)) {
            reflectionStatus.textContent = "Local browser storage is unavailable. Nothing was saved.";
            return;
          }
          reflection.value = value;
          reflectionStatus.textContent = value ? "Saved only in this browser." : "Private reflection cleared from this browser.";
        });
        function updateCount(entry) {
          const value = Number(entry?.revisionCount);
          return Number.isFinite(value) ? Math.max(0, Math.min(maximumJournalUpdates, Math.floor(value))) : 0;
        }
        const existingJournalEntry = readJournal().find((entry) => entry.reviewId === record.reviewId || (editedReviewId !== null && entry.reviewId === editedReviewId));
        const existingUpdateCount = updateCount(existingJournalEntry);
        const evidenceLabels = { KEY_CONTEXT: "Key context", SUPPORTING_CONTEXT: "Supporting context", NOISE: "Noise", UNEXPECTED: "Unexpected" };
        function setEvidenceControls(card, enabled) {
          const tag = card.querySelector(".evidence-tag");
          const note = card.querySelector(".evidence-note");
          if (tag) tag.disabled = !enabled;
          if (note) note.disabled = !enabled;
        }
        for (const card of document.querySelectorAll("[data-evidence-candidate]")) {
          const checkbox = card.querySelector(".evidence-check");
          if (checkbox) checkbox.addEventListener("change", () => setEvidenceControls(card, checkbox.checked));
        }
        function collectEvidenceAttachments() {
          const candidates = Array.isArray(record.evidenceCandidates) ? record.evidenceCandidates : [];
          const byId = new Map(candidates.map((candidate) => [String(candidate.candidateId || ""), candidate]));
          const attachments = [];
          for (const card of document.querySelectorAll("[data-evidence-candidate]")) {
            const checkbox = card.querySelector(".evidence-check");
            if (!checkbox?.checked) continue;
            const candidateId = String(card.dataset.candidateId || "");
            const candidate = byId.get(candidateId);
            if (!candidate) continue;
            const selectedTag = String(card.querySelector(".evidence-tag")?.value || "KEY_CONTEXT");
            const humanLabel = Object.prototype.hasOwnProperty.call(evidenceLabels, selectedTag) ? selectedTag : "KEY_CONTEXT";
            const challengeNote = String(card.querySelector(".evidence-note")?.value || "").trim().slice(0, 400);
            attachments.push({ ...candidate, humanLabel, ...(challengeNote ? { challengeNote } : {}), labeledAt: new Date().toISOString() });
          }
          return attachments;
        }
        function restoreEvidenceAttachments(entry) {
          if (!Array.isArray(entry?.evidenceAttachments)) return;
          for (const attachment of entry.evidenceAttachments) {
            const candidateId = String(attachment?.candidateId || "");
            const card = [...document.querySelectorAll("[data-evidence-candidate]")].find((element) => element.dataset.candidateId === candidateId);
            if (!card) continue;
            const checkbox = card.querySelector(".evidence-check");
            const tag = card.querySelector(".evidence-tag");
            const note = card.querySelector(".evidence-note");
            if (checkbox) checkbox.checked = true;
            setEvidenceControls(card, true);
            if (tag && Object.prototype.hasOwnProperty.call(evidenceLabels, String(attachment.humanLabel || ""))) tag.value = attachment.humanLabel;
            if (note) note.value = String(attachment.challengeNote || "").slice(0, 400);
          }
        }
        restoreEvidenceAttachments(existingJournalEntry);
        if (existingJournalEntry !== undefined && editedReviewId === null) {
          save.textContent = "Saved to private journal ✓";
          save.disabled = true;
          status.textContent = "This browser already has a private reference to this review.";
        } else if (existingJournalEntry !== undefined && existingUpdateCount >= maximumJournalUpdates) {
          save.textContent = "Update limit reached (5 of 5)";
          save.disabled = true;
          status.textContent = "This private entry has already been updated five times. Delete it from the journal before recording a replacement.";
        } else if (existingJournalEntry !== undefined) {
          save.textContent = "Update private journal (" + (existingUpdateCount + 1) + " of 5)";
          status.textContent = "This corrected review is ready to replace the earlier private journal entry when you choose to update it.";
        }
        function createReviewSnapshot(evidenceAttachments) {
          const copy = document.documentElement.cloneNode(true);
          for (const element of copy.querySelectorAll("script, .journal, .review-actions, .reflection-actions")) element.remove();
          const originalReflection = document.getElementById("trader-reflection");
          const copiedReflection = copy.querySelector("#trader-reflection");
          if (copiedReflection !== null) {
            const note = document.createElement("p");
            const value = String(originalReflection?.value || "").trim();
            note.className = "saved-reflection-note";
            note.textContent = value || "No private reflection was saved with this review.";
            note.setAttribute("style", "margin:14px 0 0;padding:14px;border:1px solid #225d46;border-radius:10px;background:#06170f;color:#c9e8d8;line-height:1.55;white-space:pre-wrap;");
            copiedReflection.replaceWith(note);
          }
          const attachmentsById = new Map(evidenceAttachments.map((attachment) => [String(attachment.candidateId || ""), attachment]));
          const evidenceSection = copy.querySelector("#evidence-enrichment");
          for (const card of copy.querySelectorAll("[data-evidence-candidate]")) {
            const attachment = attachmentsById.get(String(card.dataset.candidateId || ""));
            if (!attachment) {
              card.remove();
              continue;
            }
            card.querySelector(".evidence-selector")?.remove();
            card.querySelector(".evidence-controls")?.remove();
            const label = document.createElement("p");
            label.className = "saved-evidence-label";
            label.textContent = "Human label: " + (evidenceLabels[attachment.humanLabel] || "Key context");
            card.append(label);
            if (attachment.challengeNote) {
              const note = document.createElement("p");
              note.className = "saved-evidence-note";
              note.textContent = "Trader note: " + attachment.challengeNote;
              card.append(note);
            }
          }
          if (evidenceSection !== null && evidenceAttachments.length === 0) {
            const grid = evidenceSection.querySelector(".evidence-grid");
            if (grid !== null) {
              const empty = document.createElement("p");
              empty.className = "evidence-empty";
              empty.textContent = "No market-evidence candidate was attached by the trader to this saved review.";
              grid.replaceWith(empty);
            }
          }
          return "<!doctype html>\\n" + copy.outerHTML;
        }
        save.addEventListener("click", () => {
          if (existingJournalEntry !== undefined && editedReviewId !== null && existingUpdateCount >= maximumJournalUpdates) return;
          const privateReflection = String(readReflections()[reflectionId] || "").trim();
          const evidenceAttachments = collectEvidenceAttachments();
          const entry = { ...record, evidenceAttachments, ...(privateReflection ? { reflection: privateReflection } : {}), revisionCount: existingJournalEntry !== undefined && editedReviewId !== null ? existingUpdateCount + 1 : 0, savedAt: new Date().toISOString(), reportUrl: window.location.href, reviewSnapshot: createReviewSnapshot(evidenceAttachments) };
          const entries = [entry, ...readJournal().filter((existing) => existing.reviewId !== entry.reviewId && existing.reviewId !== editedReviewId)].slice(0, 50);
          if (!writeJournal(entries)) {
            status.textContent = "Local browser storage is unavailable. Nothing was saved.";
            return;
          }
          save.textContent = editedReviewId === null ? "Saved to private journal ✓" : "Updated private journal ✓";
          save.disabled = true;
          const evidenceStatus = evidenceAttachments.length === 0 ? " No market-evidence packets were attached." : " " + evidenceAttachments.length + " human-labelled evidence packet" + (evidenceAttachments.length === 1 ? " was" : "s were") + " attached.";
          status.textContent = (editedReviewId === null ? "Saved only in this browser. You can reopen it from the private journal." : "Updated only in this browser. You can reopen it from the private journal.") + evidenceStatus;
        });
      })();
    </script>
  </body>
</html>`;
}

function renderChart(input: {
  readonly review: KeldavoPostTradeReview;
  readonly candles: readonly NumericCandle[];
}): string {
  if (input.candles.length === 0) {
    return `<div style="padding:28px;color:#b8d8ca">No closed market-data-source candles were returned for this bounded review window. No inference is made.</div>`;
  }

  const first = input.candles[0]!;
  const last = input.candles[input.candles.length - 1]!;
  const domainStart = Date.parse(first.openedAt);
  const domainEnd = Date.parse(last.closedAt);
  const markers = [
    input.review.entry.price,
    input.review.exit.price,
    ...(input.review.plan.stopLoss === undefined
      ? []
      : [input.review.plan.stopLoss]),
    ...(input.review.plan.takeProfit === undefined
      ? []
      : [input.review.plan.takeProfit]),
    ...(input.review.additionalEntries ?? []).map((entry) => entry.price),
    ...(input.review.additionalExits ?? []).map((exit) => exit.price),
    ...(input.review.plan.additionalStopLosses ?? []).map(
      (level) => level.price,
    ),
    ...(input.review.plan.additionalTakeProfits ?? []).map(
      (level) => level.price,
    ),
  ];
  const values = [
    ...input.candles.flatMap((candle) => [candle.high, candle.low]),
    ...markers,
  ];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = Math.max(
    (rawMax - rawMin) * 0.1,
    Math.abs(rawMax) * 0.001,
    0.000_001,
  );
  const domainMin = rawMin - padding;
  const domainMax = rawMax + padding;
  const xForTime = (time: number) =>
    PLOT_LEFT +
    ((time - domainStart) / Math.max(1, domainEnd - domainStart)) *
      (PLOT_RIGHT - PLOT_LEFT);
  const yForPrice = (price: number) =>
    PLOT_BOTTOM -
    ((price - domainMin) / (domainMax - domainMin)) * (PLOT_BOTTOM - PLOT_TOP);
  const step = (PLOT_RIGHT - PLOT_LEFT) / input.candles.length;
  const bodyWidth = Math.max(2, Math.min(14, step * 0.62));
  const decimals = priceDecimals([...input.candles]);
  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((fraction) => {
      const price = domainMax - (domainMax - domainMin) * fraction;
      const y = yForPrice(price);
      return `<line x1="${PLOT_LEFT}" y1="${y}" x2="${PLOT_RIGHT}" y2="${y}" stroke="#174535" stroke-width="1" />
        <text x="${PLOT_RIGHT + 12}" y="${y + 4}" fill="#91bba8" font-size="11">${formatPrice(price, decimals)}</text>`;
    })
    .join("");
  const declaredTradeWindow = renderDeclaredTradeWindow({
    entryAt: input.review.entry.occurredAt,
    exitAt: input.review.exit.occurredAt,
    xForTime,
    domainStart,
    domainEnd,
  });
  const candles = input.candles
    .map((candle) => {
      const x = xForTime(
        Date.parse(candle.openedAt) +
          (Date.parse(candle.closedAt) - Date.parse(candle.openedAt)) / 2,
      );
      const openY = yForPrice(candle.open);
      const closeY = yForPrice(candle.close);
      const highY = yForPrice(candle.high);
      const lowY = yForPrice(candle.low);
      const isUp = candle.close >= candle.open;
      return `<g data-opened-at="${escapeAttribute(candle.openedAt)}">
        <line x1="${x}" y1="${highY}" x2="${x}" y2="${lowY}" stroke="#bddbce" stroke-width="1" />
        <rect x="${x - bodyWidth / 2}" y="${Math.min(openY, closeY)}" width="${bodyWidth}" height="${Math.max(1.5, Math.abs(openY - closeY))}" fill="${isUp ? "#4fc28d" : "#dd6b78"}" />
      </g>`;
    })
    .join("");
  const priceMarkers = [
    markerLine({
      markerId: "ENTRY",
      price: input.review.entry.price,
      color: "#6ce8b4",
      yForPrice,
      decimals,
    }),
    markerLine({
      markerId: "EXIT",
      price: input.review.exit.price,
      color: "#8eb9ff",
      yForPrice,
      decimals,
    }),
    ...(input.review.plan.stopLoss === undefined
      ? []
      : [
          markerLine({
            markerId: "STOP_LOSS",
            label: "Stop loss",
            price: input.review.plan.stopLoss,
            color: "#f28996",
            yForPrice,
            decimals,
            dashed: true,
          }),
        ]),
    ...(input.review.plan.takeProfit === undefined
      ? []
      : [
          markerLine({
            markerId: "TAKE_PROFIT",
            label: "Take profit",
            price: input.review.plan.takeProfit,
            color: "#f3c969",
            yForPrice,
            decimals,
            dashed: true,
          }),
        ]),
  ].join("");
  const eventMarkers = [
    eventMarker({
      label: "Entry",
      occurredAt: input.review.entry.occurredAt,
      price: input.review.entry.price,
      color: "#6ce8b4",
      xForTime,
      yForPrice,
      domainStart,
      domainEnd,
    }),
    eventMarker({
      label: "Exit",
      occurredAt: input.review.exit.occurredAt,
      price: input.review.exit.price,
      color: "#8eb9ff",
      xForTime,
      yForPrice,
      domainStart,
      domainEnd,
    }),
    ...(input.review.additionalEntries ?? []).map((entry, index) =>
      eventDot({
        label: `Entry ${index + 2}`,
        occurredAt: entry.occurredAt,
        price: entry.price,
        color: "#6ce8b4",
        xForTime,
        yForPrice,
        domainStart,
        domainEnd,
      }),
    ),
    ...(input.review.additionalExits ?? []).map((exit, index) =>
      eventDot({
        label: `Partial exit ${index + 1}`,
        occurredAt: exit.occurredAt,
        price: exit.price,
        color: "#8eb9ff",
        xForTime,
        yForPrice,
        domainStart,
        domainEnd,
      }),
    ),
    ...(input.review.plan.additionalStopLosses ?? []).map((level, index) =>
      eventDot({
        label: `Revised stop ${index + 2}`,
        occurredAt: level.occurredAt,
        price: level.price,
        color: "#f28996",
        xForTime,
        yForPrice,
        domainStart,
        domainEnd,
      }),
    ),
    ...(input.review.plan.additionalTakeProfits ?? []).map((level, index) =>
      eventDot({
        label: `Revised target ${index + 2}`,
        occurredAt: level.occurredAt,
        price: level.price,
        color: "#f3c969",
        xForTime,
        yForPrice,
        domainStart,
        domainEnd,
      }),
    ),
  ].join("");
  const eventLegend = renderEventLegend(input.review);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" role="img" aria-labelledby="chart-title chart-description" data-render-version="${KELDAVO_POST_TRADE_REVIEW_RENDER_VERSION}">
    <title id="chart-title">Declared trade over selected market-data-source candles</title>
    <desc id="chart-description">A deterministic display of the trader's declared trade alongside a bounded market-data-source candle snapshot. The translucent band marks the declared trade window. It is not a recommendation, grade, or future forecast.</desc>
    <rect width="${VIEW_WIDTH}" height="${VIEW_HEIGHT}" fill="#04110d" />
    <text x="${PLOT_LEFT}" y="38" fill="#effff7" font-size="20" font-weight="750">Declared trade over selected market-data-source candles</text>
    <text x="${PLOT_LEFT}" y="62" fill="#9bcbb5" font-size="12">${escapeHtml(formatUtcLabel(first.openedAt))} — ${escapeHtml(formatUtcLabel(last.closedAt))} · all times UTC</text>
    <text x="${PLOT_RIGHT}" y="38" text-anchor="end" fill="#6ce8b4" font-size="12" font-weight="750">READ-ONLY REVIEW</text>
    ${grid}
    ${declaredTradeWindow}
    ${priceMarkers}
    ${candles}
    ${eventMarkers}
    ${eventLegend}
    <line x1="${PLOT_LEFT}" y1="${PLOT_BOTTOM}" x2="${PLOT_RIGHT}" y2="${PLOT_BOTTOM}" stroke="#34755d" stroke-width="1" />
    <text x="${PLOT_LEFT}" y="${PLOT_BOTTOM + 30}" fill="#91bba8" font-size="11">${escapeHtml(formatUtcLabel(first.openedAt))}</text>
    <text x="${PLOT_RIGHT}" y="${PLOT_BOTTOM + 30}" text-anchor="end" fill="#91bba8" font-size="11">${escapeHtml(formatUtcLabel(last.closedAt))}</text>
    <text x="${PLOT_LEFT}" y="${VIEW_HEIGHT - 24}" fill="#78a892" font-size="11">This display shows the declared trade and closed bars only. It does not represent fill sequence within a candle.</text>
  </svg>`;
}

function renderDeclaredTradeWindow(input: {
  readonly entryAt: string;
  readonly exitAt: string;
  readonly xForTime: (time: number) => number;
  readonly domainStart: number;
  readonly domainEnd: number;
}): string {
  const entryTime = Math.max(input.domainStart, Date.parse(input.entryAt));
  const exitTime = Math.min(input.domainEnd, Date.parse(input.exitAt));
  if (entryTime >= exitTime) return "";
  const startX = input.xForTime(entryTime);
  const endX = input.xForTime(exitTime);
  const width = Math.max(1, endX - startX);
  const label =
    width >= 150
      ? `<text x="${startX + 8}" y="${PLOT_TOP + 18}" fill="#7ee0ae" font-size="10" font-weight="750">DECLARED TRADE WINDOW</text>`
      : "";
  return `<g data-trade-window="declared"><rect x="${startX}" y="${PLOT_TOP}" width="${width}" height="${PLOT_BOTTOM - PLOT_TOP}" fill="#4fc28d" opacity=".09" />${label}</g>`;
}

function markerLine(input: {
  readonly markerId: "ENTRY" | "EXIT" | "STOP_LOSS" | "TAKE_PROFIT";
  readonly label?: string;
  readonly price: number;
  readonly color: string;
  readonly yForPrice: (price: number) => number;
  readonly decimals: number;
  readonly dashed?: boolean;
}): string {
  const y = input.yForPrice(input.price);
  const line = `<line data-price-marker="${input.markerId}" x1="${PLOT_LEFT}" y1="${y}" x2="${PLOT_RIGHT}" y2="${y}" stroke="${input.color}" stroke-width="1.25" opacity=".82"${input.dashed ? ' stroke-dasharray="5 5"' : ""} />`;
  if (input.label === undefined) return line;
  return `${line}\n    <text x="${PLOT_LEFT + 8}" y="${y - 6}" fill="${input.color}" font-size="11" font-weight="700">${input.label} ${formatPrice(input.price, input.decimals)}</text>`;
}

function eventMarker(input: {
  readonly label: string;
  readonly occurredAt: string;
  readonly price: number;
  readonly color: string;
  readonly xForTime: (time: number) => number;
  readonly yForPrice: (price: number) => number;
  readonly domainStart: number;
  readonly domainEnd: number;
}): string {
  const time = Date.parse(input.occurredAt);
  if (time < input.domainStart || time > input.domainEnd) return "";
  const x = input.xForTime(time);
  const y = input.yForPrice(input.price);
  return `<line x1="${x}" y1="${PLOT_TOP}" x2="${x}" y2="${PLOT_BOTTOM}" stroke="${input.color}" opacity=".48" stroke-width="1" stroke-dasharray="3 5" />
    <circle cx="${x}" cy="${y}" r="5" fill="#04110d" stroke="${input.color}" stroke-width="2.5" />
    <text x="${x}" y="${PLOT_TOP - 12}" text-anchor="middle" fill="${input.color}" font-size="11" font-weight="750">${input.label}</text>`;
}

function eventDot(input: {
  readonly label: string;
  readonly occurredAt: string;
  readonly price: number;
  readonly color: string;
  readonly xForTime: (time: number) => number;
  readonly yForPrice: (price: number) => number;
  readonly domainStart: number;
  readonly domainEnd: number;
}): string {
  const time = Date.parse(input.occurredAt);
  if (time < input.domainStart || time > input.domainEnd) return "";
  return `<g aria-label="${escapeAttribute(input.label)}"><title>${escapeHtml(input.label)}</title><circle cx="${input.xForTime(time)}" cy="${input.yForPrice(input.price)}" r="5" fill="${input.color}" stroke="#04110d" stroke-width="2" /></g>`;
}

function renderEventLegend(review: KeldavoPostTradeReview): string {
  const items = [
    ...(review.additionalEntries === undefined ||
    review.additionalEntries.length === 0
      ? []
      : [{ color: "#6ce8b4", label: "Added entry" }]),
    ...(review.additionalExits === undefined ||
    review.additionalExits.length === 0
      ? []
      : [{ color: "#8eb9ff", label: "Partial exit" }]),
    ...(review.plan.additionalStopLosses === undefined ||
    review.plan.additionalStopLosses.length === 0
      ? []
      : [{ color: "#f28996", label: "Revised stop" }]),
    ...(review.plan.additionalTakeProfits === undefined ||
    review.plan.additionalTakeProfits.length === 0
      ? []
      : [{ color: "#f3c969", label: "Revised target" }]),
  ];
  if (items.length === 0) return "";
  return items
    .map((item, index) => {
      const x = PLOT_LEFT + index * 150;
      return `<circle cx="${x}" cy="${VIEW_HEIGHT - 42}" r="4" fill="${item.color}" /><text x="${x + 10}" y="${VIEW_HEIGHT - 38}" fill="#a7cdbc" font-size="11">${item.label}</text>`;
    })
    .join("");
}

function renderFactualSummary(
  assessment: KeldavoPostTradeReviewAssessment,
): string {
  const facts = assessment.facts;
  const duration = formatTradeDuration(
    assessment.review.entry.occurredAt,
    assessment.review.exit.occurredAt,
  );
  return [
    factCard(
      "Trade window",
      `${directionLabel(assessment.review.direction)} · ${duration}`,
      "Declared entry-to-exit period; the chart marks the same two times.",
      "This sets the evidence window. Keldavo uses closed bars around this period, so the chart follows the duration you recorded rather than a generic market view.",
    ),
    factCard(
      "Recorded price move",
      signedPercent(facts.realizedDirectionalPercentChange),
      `${signed(facts.realizedDirectionalPriceChange)} from the declared entry to exit price.`,
      "This is the raw move in the direction you declared. It separates market movement from leverage, position value, fees and any account balance.",
    ),
    ...(facts.declaredPosition === undefined
      ? []
      : [
          factCard(
            assessment.review.instrument.marketType === "SPOT"
              ? "Declared gross P&L"
              : "Declared gross P&L / margin",
            `${signedUsd(facts.declaredPosition.declaredGrossPnlUsd)} · ${signedPercent(
              facts.declaredPosition.returnOnDeclaredMarginPercent ??
                facts.declaredPosition.declaredGrossPnlPercent,
            )}`,
            assessment.review.instrument.marketType === "SPOT"
              ? `Reconstructed from the declared cash position and actual exits; costs excluded.`
              : `Reconstructed from declared position, margin and actual exits; costs excluded.`,
            "This is an arithmetic reconstruction from the fills you recorded, not a statement about account performance. It deliberately excludes fees, funding, slippage, liquidation and wallet balances.",
          ),
          factCard(
            "Weighted entry / exit",
            `${formatPrice(facts.declaredPosition.averageEntryPrice)} / ${formatPrice(facts.declaredPosition.averageExitPrice)}`,
            "Reconstructed from declared entry values and exit shares.",
            "A weighted average prevents multiple entries or partial exits from being treated as a single fill. It gives one comparable entry and exit level for the completed trade.",
          ),
        ]),
    factCard(
      "Favourable / adverse range",
      `${optionalPrice(facts.maximumFavourablePriceMove)} / ${optionalPrice(facts.maximumAdversePriceMove)}`,
      `${assessment.source.fullBarsBetweenEntryAndExit} fully closed bar${assessment.source.fullBarsBetweenEntryAndExit === 1 ? "" : "s"} while the trade was open.`,
      "This compares the strongest move with and against the declared direction while the trade was open. It describes the path behind a final result; it is not an exit-quality score.",
    ),
    factCard(
      "Declared plan",
      levelTouchSummary(facts.stopLoss, facts.takeProfit),
      `Source-bar touches only. ${declaredExitTargetContext(assessment.review)}`,
      "A candle range can show that price visited a declared level. It cannot prove an order filled, the order of events inside a candle, or slippage.",
    ),
    ...(assessment.review.instrument.marketType !== "PERPETUAL" ||
    facts.declaredLeverage === undefined
      ? []
      : [
          factCard(
            "Declared leverage",
            `${formatPrice(facts.declaredLeverage, 2)}×`,
            "Used to translate the single declared margin or position value.",
            "Leverage changes the relationship between position value and declared margin. It is not used to estimate account-level risk or liquidation.",
          ),
          ...(facts.declaredPosition?.returnOnDeclaredMarginPercent ===
          undefined
            ? []
            : [
                factCard(
                  "Return on declared margin",
                  signedPercent(
                    facts.declaredPosition.returnOnDeclaredMarginPercent,
                  ),
                  `${signedUsd(facts.declaredPosition.declaredGrossPnlUsd)} relative to declared margin; costs excluded.`,
                  "This expresses the reconstructed gross outcome relative to the margin you declared. It is not return on the whole account and does not include trading costs.",
                ),
              ]),
        ]),
  ].join("");
}

function renderTradeDebrief(
  assessment: KeldavoPostTradeReviewAssessment,
  evidenceCandidateCount: number,
): string {
  const { facts, review, analytics, source } = assessment;
  const duration = formatTradeDuration(
    review.entry.occurredAt,
    review.exit.occurredAt,
  );
  const outcome =
    facts.declaredPosition === undefined
      ? `From entry to exit, the declared ${directionLabel(review.direction).toLowerCase()} moved ${signedPercent(facts.realizedDirectionalPercentChange)} over ${duration}. There are no fill values here to reconstruct a gross outcome.`
      : `From entry to exit, the declared ${directionLabel(review.direction).toLowerCase()} moved ${signedPercent(facts.realizedDirectionalPercentChange)} over ${duration}. The declared fills reconstruct ${signedUsd(facts.declaredPosition.declaredGrossPnlUsd)} gross${facts.declaredPosition.returnOnDeclaredMarginPercent === undefined ? ` (${signedPercent(facts.declaredPosition.declaredGrossPnlPercent)} of the recorded position value)` : ` (${signedPercent(facts.declaredPosition.returnOnDeclaredMarginPercent)} of declared margin)`}.`;
  const range =
    facts.maximumFavourablePriceMove === undefined ||
    facts.maximumAdversePriceMove === undefined
      ? "There was no fully closed source bar between entry and exit, so the path inside the trade window cannot be measured from this snapshot."
      : `While the trade was open, the widest measured move in the declared direction was ${formatPrice(facts.maximumFavourablePriceMove)} and the widest move against it was ${formatPrice(facts.maximumAdversePriceMove)} across ${source.fullBarsBetweenEntryAndExit} fully closed source bar${source.fullBarsBetweenEntryAndExit === 1 ? "" : "s"}. This distinguishes the final outcome from the route price took in between.`;
  const plan = renderPlanDebrief(assessment);
  const context =
    evidenceCandidateCount === 0
      ? "No timestamped CoinMarketCap context was available for this review. The completed trade remains valid and no current data is substituted for missing history."
      : `${evidenceCandidateCount} timestamped market-context candidate${evidenceCandidateCount === 1 ? " is" : "s are"} ready below. Nothing becomes part of your journal record until you select it and label how relevant it was.`;

  return [
    debriefCard(
      "1 · Price path",
      "Final result versus the route taken",
      `${outcome} ${range}`,
    ),
    debriefCard(
      "2 · Recorded plan",
      plan.title,
      `${plan.detail} This comparison reads the path against the levels recorded before or during the trade. Candle ranges can show a level touch, but cannot prove a fill, its sequence or slippage.`,
    ),
    debriefCard(
      "3 · Market context",
      "What moved with the wider market",
      context,
    ),
  ].join("");
}

function postTradeEvidenceCandidates(
  input: KeldavoPostTradeReviewRenderInput,
): readonly KeldavoPostTradeEvidenceCandidate[] {
  const candidates = [...(input.evidenceEnrichment?.candidates ?? [])];
  const benchmark = input.benchmark;
  if (benchmark !== undefined) {
    candidates.push({
      candidateId: "cmc100-trade-window",
      kind: "MARKET_BENCHMARK",
      title: "Broad market during the trade",
      description:
        "The historical CMC100 benchmark measured across the same declared entry-to-exit window.",
      scope: "AVAILABLE_DURING_TRADE",
      facts: [
        {
          key: "cmc100_entry",
          label: "CMC100 near entry",
          value: benchmark.entryValue,
          unit: "INDEX",
          observedAt: benchmark.entryObservedAt,
        },
        {
          key: "cmc100_exit",
          label: "CMC100 near exit",
          value: benchmark.exitValue,
          unit: "INDEX",
          observedAt: benchmark.exitObservedAt,
        },
        {
          key: "cmc100_change",
          label: "Broad-market change",
          value: benchmark.percentChange,
          unit: "PERCENT",
          observedAt: benchmark.exitObservedAt,
        },
      ],
      source: {
        provider: "COINMARKETCAP",
        endpoint: benchmark.endpoint,
        responseStatusTimestamp: benchmark.exitObservedAt,
      },
      evidenceDigest: benchmark.evidenceDigest,
    });
  }
  return candidates;
}

function renderEvidenceEnrichment(
  candidates: readonly KeldavoPostTradeEvidenceCandidate[],
  enrichment: KeldavoPostTradeEvidenceEnrichment | undefined,
): string {
  const freshness =
    enrichment?.cache?.state === "CACHED"
      ? "A cached historical packet was reused to avoid an unnecessary API call."
      : "Available historical packets were fetched for this review.";
  const body =
    candidates.length === 0
      ? `<p class="evidence-empty">Historical CoinMarketCap enrichment is unavailable for this trade window. You can still reflect on and save the completed review; Keldavo does not replace missing history with current market data.</p>`
      : `<div class="evidence-grid">${candidates.map(renderEvidenceCandidate).join("")}</div>`;
  return `<section class="evidence-enrichment" id="evidence-enrichment" aria-label="Human-labelled market evidence"><p class="eyebrow">Evidence enrichment</p><h3>Choose what belongs in the record</h3><p class="evidence-intro">Compare each timestamped candidate with what you knew during the trade.</p><p class="evidence-boundary"><strong>Human in the loop.</strong> Every candidate starts unattached. Your selection and label are stored only with this browser-local journal entry. ${escapeHtml(freshness)}</p>${body}</section>`;
}

function renderEvidenceCandidate(
  candidate: KeldavoPostTradeEvidenceCandidate,
): string {
  const hindsight = candidate.scope === "POST_EXIT_HINDSIGHT";
  const kind =
    candidate.kind === "ASSET_WINDOW"
      ? "Asset window"
      : candidate.kind === "MARKET_REGIME"
        ? "Market regime"
        : candidate.kind === "DAILY_SENTIMENT"
          ? "Daily sentiment"
          : candidate.kind === "MARKET_BENCHMARK"
            ? "Broad-market benchmark"
            : "Post-exit hindsight";
  const facts = candidate.facts
    .map(
      (fact) =>
        `<div class="evidence-fact"><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(formatEvidenceValue(fact))}</dd></div>`,
    )
    .join("");
  return `<article class="evidence-candidate${hindsight ? " hindsight" : ""}" data-evidence-candidate data-candidate-id="${escapeAttribute(candidate.candidateId)}"><label class="evidence-selector"><input class="evidence-check" type="checkbox" aria-label="Attach ${escapeAttribute(candidate.title)}" /><span><span class="evidence-kind">${escapeHtml(kind)}${hindsight ? " · known only after exit" : ""}</span><strong class="evidence-title">${escapeHtml(candidate.title)}</strong></span></label><p class="evidence-description">${escapeHtml(candidate.description)}</p><dl class="evidence-facts">${facts}</dl><div class="evidence-controls"><label>How did this matter?<select class="evidence-tag" aria-label="Evidence role for ${escapeAttribute(candidate.title)}" disabled><option value="KEY_CONTEXT">Key context</option><option value="SUPPORTING_CONTEXT">Supporting context</option><option value="NOISE">Noise</option><option value="UNEXPECTED">Unexpected</option></select></label><label>Your challenge note<input class="evidence-note" type="text" maxlength="400" placeholder="Optional: what did you notice or discount?" disabled /></label></div><details class="evidence-source"><summary>Source &amp; freshness</summary><p>Evidence observations: ${escapeHtml(evidenceObservationRange(candidate))} · CoinMarketCap API response: ${escapeHtml(formatUtcLabel(candidate.source.responseStatusTimestamp))} · ${escapeHtml(candidate.source.endpoint)} · digest ${escapeHtml(candidate.evidenceDigest.slice(0, 12))}…</p></details></article>`;
}

function evidenceObservationRange(
  candidate: KeldavoPostTradeEvidenceCandidate,
): string {
  const timestamps = [
    ...new Set(
      candidate.facts
        .map((fact) => fact.observedAt)
        .filter((value) => Number.isFinite(Date.parse(value))),
    ),
  ].sort((left, right) => Date.parse(left) - Date.parse(right));
  if (timestamps.length === 0) return "not available";
  const first = formatUtcLabel(timestamps[0]!);
  const last = formatUtcLabel(timestamps[timestamps.length - 1]!);
  return first === last ? first : `${first} → ${last}`;
}

function formatEvidenceValue(fact: KeldavoPostTradeEvidenceFact): string {
  if (typeof fact.value === "string") return fact.value;
  if (fact.unit === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: Math.abs(fact.value) >= 1_000_000 ? "compact" : "standard",
      maximumFractionDigits: Math.abs(fact.value) < 10 ? 4 : 2,
    }).format(fact.value);
  }
  if (fact.unit === "PERCENT") {
    const normalized = Math.abs(fact.value) < 0.05 ? 0 : fact.value;
    const isChange =
      fact.key.includes("change") || fact.key.startsWith("return_");
    return isChange
      ? signedPercent(normalized)
      : `${formatPrice(normalized, 2)}%`;
  }
  return formatPrice(fact.value, 2);
}

function renderPlanDebrief(assessment: KeldavoPostTradeReviewAssessment): {
  readonly title: string;
  readonly detail: string;
} {
  const { facts, review } = assessment;
  if (
    review.plan.stopLoss === undefined &&
    review.plan.takeProfit === undefined
  ) {
    return {
      title: "No price boundaries recorded",
      detail:
        "No stop loss or take profit was declared, so this review cannot compare the completed path with a recorded price plan.",
    };
  }
  const levels = [
    ...(review.plan.stopLoss === undefined
      ? []
      : [
          `stop loss at ${formatPrice(review.plan.stopLoss)} (${levelTouchBrief(facts.stopLoss)})`,
        ]),
    ...(review.plan.takeProfit === undefined
      ? []
      : [
          `take profit at ${formatPrice(review.plan.takeProfit)} (${levelTouchBrief(facts.takeProfit)})`,
        ]),
  ];
  return {
    title: "Price boundaries recorded",
    detail: `The declaration included ${levels.join(" and ")}.`,
  };
}

function levelTouchBrief(value: PostTradeReviewLevelTouch): string {
  return value === "TOUCHED_IN_FULL_BARS"
    ? "touched in closed source candles"
    : "not touched in closed source candles";
}

function debriefCard(label: string, title: string, detail: string): string {
  return `<article class="debrief-card"><span class="debrief-label">${escapeHtml(label)}</span><strong class="debrief-title">${escapeHtml(title)}</strong><span class="debrief-detail">${escapeHtml(detail)}</span></article>`;
}

function renderPerformanceAnalytics(
  assessment: KeldavoPostTradeReviewAssessment,
): string {
  const analytics = assessment.analytics;
  const cards: string[] = [];
  if (analytics.realizedRMultiple !== undefined) {
    cards.push(
      analyticCard(
        "Realized R",
        `${signed(analytics.realizedRMultiple)}R`,
        "Directional exit distance divided by the declared entry-to-stop price distance. This is a price ratio, not monetary P&L.",
      ),
    );
  }
  if (
    analytics.entryVsEma20Percent !== undefined &&
    analytics.ema20 !== undefined
  ) {
    cards.push(
      analyticCard(
        "Entry vs EMA20",
        signedPercent(analytics.entryVsEma20Percent),
        `EMA20 was ${formatPrice(analytics.ema20)} from ${analytics.preEntryClosedBarCount} closed source candles before entry.`,
      ),
    );
  }
  if (
    analytics.realizedMoveInAtr14 !== undefined &&
    analytics.atr14 !== undefined
  ) {
    cards.push(
      analyticCard(
        "Realized move / ATR14",
        `${signed(analytics.realizedMoveInAtr14)} ATR`,
        `Directional entry-to-exit movement normalized by an ATR14 of ${formatSmallMeasurement(analytics.atr14)} from closed pre-entry source candles.`,
      ),
    );
  }
  if (analytics.postExitReference !== undefined) {
    const extension = analytics.postExitReference.favorableExtensionInAtr14;
    cards.push(
      analyticCard(
        "Post-exit reference",
        extension === undefined
          ? `${analytics.postExitReference.minutesAfterExit} min after exit`
          : `${signed(extension)} ATR after exit`,
        `Most favourable candle extreme in the returned post-exit window opened ${analytics.postExitReference.minutesAfterExit} minute${analytics.postExitReference.minutesAfterExit === 1 ? "" : "s"} after the declared exit (${formatUtcLabel(analytics.postExitReference.observedAt)}). It does not establish an executable exit.`,
      ),
    );
  }
  if (analytics.benchmark !== undefined) {
    cards.push(
      analyticCard(
        "Broad market during trade",
        signedPercent(analytics.benchmark.percentChange),
        `Historical broad-market reference captured from ${formatUtcLabel(analytics.benchmark.entryObservedAt)} to ${formatUtcLabel(analytics.benchmark.exitObservedAt)}.`,
      ),
    );
    cards.push(
      analyticCard(
        "This market vs broad market",
        signedPercent(analytics.benchmark.venueMinusBenchmarkPercent),
        `Raw ${formatInstrument(assessment.review)} change ${signedPercent(analytics.benchmark.venuePercentChange)} less the broad-market reference ${signedPercent(analytics.benchmark.percentChange)} over the same declared interval.`,
      ),
    );
  } else {
    cards.push(
      analyticCard(
        "Broad market comparison",
        "Not attached",
        "No historical CMC100 benchmark was available for this trade window. Other market-context candidates, when available, are shown separately above; current data was not substituted.",
      ),
    );
  }
  if (analytics.limitations.length > 0) {
    cards.push(
      analyticCard(
        "Measurement limits",
        `${analytics.limitations.length} noted`,
        analytics.limitations.join(" "),
      ),
    );
  }
  return cards.join("");
}

function renderHistoricalBenchmarkReceipt(
  assessment: KeldavoPostTradeReviewAssessment,
): string {
  const benchmark = assessment.analytics.benchmark;
  if (benchmark === undefined) {
    return "";
  }
  return `<aside class="benchmark-receipt" aria-label="Historical market benchmark receipt"><div><p class="eyebrow">Historical market reference attached</p><h3>Broad-market context for this trade window</h3><p>CoinMarketCap API · CMC100 historical benchmark · ${escapeHtml(benchmark.interval)} interval</p></div><dl><div><dt>Entry reference</dt><dd>${escapeHtml(formatUtcLabel(benchmark.entryObservedAt))}</dd></div><div><dt>Exit reference</dt><dd>${escapeHtml(formatUtcLabel(benchmark.exitObservedAt))}</dd></div><div><dt>Evidence digest</dt><dd>${escapeHtml(benchmark.evidenceDigest)}</dd></div></dl><p class="benchmark-limit">This benchmark describes the broader market across the same recorded window. It does not prove a trade fill or recommend a future action.</p></aside>`;
}

function analyticCard(label: string, value: string, detail: string): string {
  const help = metricInterpretation(label, detail);
  return `<article class="analytic"><div class="metric-heading"><span class="analytic-label">${escapeHtml(label)}</span><span class="metric-help" tabindex="0" role="img" aria-label="${escapeAttribute(help)}" data-help="${escapeAttribute(help)}">?</span></div><strong class="analytic-value">${escapeHtml(value)}</strong><span class="analytic-detail">${escapeHtml(detail)}</span></article>`;
}

function factCard(
  label: string,
  value: string,
  detail: string,
  help: string = metricInterpretation(label, detail),
): string {
  return `<article class="fact"><div class="metric-heading"><span class="fact-label">${escapeHtml(label)}</span><span class="metric-help" tabindex="0" role="img" aria-label="${escapeAttribute(help)}" data-help="${escapeAttribute(help)}">?</span></div><strong class="fact-value">${escapeHtml(value)}</strong><span class="fact-detail">${escapeHtml(detail)}</span></article>`;
}

/** Tooltips explain how to interpret a measurement; the card itself states it. */
function metricInterpretation(label: string, fallback: string): string {
  const interpretation: Readonly<Record<string, string>> = {
    "Realized R":
      "R compares the declared entry-to-exit distance with the price distance from entry to the declared stop. It is a price-based ratio, not monetary P&L or a quality grade.",
    "Entry vs EMA20":
      "EMA20 is an average of the preceding 20 closed bars. This value describes where the entry sat relative to that past average; it does not label the entry right or wrong.",
    "Realized move / ATR14":
      "ATR14 describes the typical range of the 14 closed bars before entry. Expressing the move in ATR makes movement comparable across assets and price levels.",
    "Post-exit reference":
      "This is a measured price point after the recorded exit, included to show what the returned candle window contained. It cannot prove an executable exit or imply that the exit should have changed.",
    "Broad market during trade":
      "This is the historical movement of a broad-market reference over the same recorded window. It is context, not a cause of the trade outcome.",
    "This market vs broad market":
      "This subtracts the broad-market move from this market's move. It helps separate a shared market move from relative strength or weakness without explaining its cause.",
    "Broad market comparison":
      "A historical reference is shown only when a matching past packet is available. Current market data is never substituted for the completed trade window.",
    "Measurement limits":
      "Limits show which comparisons the available records cannot support. Leaving a metric empty is more reliable than filling it with an assumption.",
    "Declared outcome":
      "This is the directional change between the prices entered for the completed trade. It is not cash P&L, account return, or a grade.",
    "Stop-loss context":
      "This compares the recorded adverse movement with a stated stop level only when both can be measured. A candle range cannot prove an order fill.",
    "Take-profit context":
      "This compares the recorded favourable movement with a stated target only when both can be measured. A candle range cannot prove an order fill.",
    "Declared plan geometry":
      "This compares two recorded price distances: entry-to-stop and entry-to-target. It says nothing about position size, capital or future risk.",
    "Setup scope":
      "The setup name preserves your own context. It is not a score because Keldavo only evaluates rules that are explicit and testable.",
    "Chart structure before entry":
      "This gives a simple description of the three fully closed bars before entry. It is a narrow historical observation, not a pattern verdict.",
    "Candle before entry":
      "This describes the final fully closed candle before entry. A single candle can add context but cannot validate a setup or predict what follows.",
  };
  return interpretation[label] ?? `How to read it: ${fallback}`;
}

function renderReviewObservations(
  assessment: KeldavoPostTradeReviewAssessment,
): string {
  return assessment.observations
    .map((observation) => {
      switch (observation.kind) {
        case "DECLARED_OUTCOME":
          return observationCard({
            label: "Declared outcome",
            status: observation.status,
            value: `${signed(observation.directionalPriceChange)} (${signed(observation.directionalPercentChange)}%)`,
            detail:
              "Calculated from the entry and exit you reported. This is not monetary P&L or a grade.",
          });
        case "STOP_CONTEXT":
          return observation.status === "OBSERVED"
            ? observationCard({
                label: "Stop-loss context",
                status: observation.status,
                value: `${formatPrice(observation.maximumAdversePriceMove ?? 0)} adverse range · ${formatPercentOfDistance(observation.maximumAdversePriceMove, observation.declaredDistance)} of stop distance`,
                detail: `The source candle range ${levelTouchSentence(observation.levelTouch)} It cannot establish an order fill, its sequence or slippage.`,
              })
            : observationCard({
                label: "Stop-loss context",
                status: observation.status,
                value: limitedStopValue(observation.levelTouch),
                detail: limitedStopDetail(
                  observation.levelTouch,
                  assessment.source.fullBarsBetweenEntryAndExit,
                ),
              });
        case "TARGET_CONTEXT":
          return observation.status === "OBSERVED"
            ? observationCard({
                label: "Take-profit context",
                status: observation.status,
                value:
                  observation.reportedExitRelativeToTarget === "AT_OR_BEYOND"
                    ? "Reported exit at or beyond target"
                    : "Reported exit before target",
                detail: `The source candle range ${levelTouchSentence(observation.levelTouch)} This compares declared prices only; it does not prove an order fill or explain the exit.`,
              })
            : observationCard({
                label: "Take-profit context",
                status: observation.status,
                value: limitedTargetValue(observation.levelTouch),
                detail: limitedTargetDetail(
                  observation.levelTouch,
                  assessment.source.fullBarsBetweenEntryAndExit,
                ),
              });
        case "PLAN_GEOMETRY":
          return observation.status === "DECLARED"
            ? observationCard({
                label: "Declared plan geometry",
                status: observation.status,
                value: `Target distance is ${formatRatio(observation.targetToStopDistance)}× stop distance`,
                detail: `Stop: ${formatPrice(observation.stopDistance ?? 0)} · target: ${formatPrice(observation.targetDistance ?? 0)}. Price distances only; no capital, position size or account risk is used.`,
              })
            : observationCard({
                label: "Declared plan geometry",
                status: observation.status,
                value: "Need both stop and target",
                detail:
                  "Both declared levels are needed to compare price distances. Keldavo does not infer a missing boundary.",
              });
        case "SETUP_SCOPE":
          return observationCard({
            label: "Setup scope",
            status: observation.status,
            value: `${setupLabel(observation.setup)} declared`,
            detail:
              "Your setup is retained as context. Keldavo does not assign a pattern score until transparent, tested rules are available.",
          });
        case "CHART_STRUCTURE":
          return observation.status === "OBSERVED"
            ? observationCard({
                label: "Chart structure before entry",
                status: observation.status,
                value: chartStructureLabel(observation.structure),
                detail: `${chartStructureDirectionRelationLabel(observation.directionRelation)} Chart structure v1 uses only the three latest source candles fully closed before your declared entry. It is a factual description, not a score or a judgment of the trade.`,
              })
            : observationCard({
                label: "Chart structure before entry",
                status: observation.status,
                value: "Need three closed pre-entry bars",
                detail: `Chart structure v1 can use only candles fully closed before entry. This source window contained ${observation.preEntryClosedBarCount} ${observation.preEntryClosedBarCount === 1 ? "bar" : "bars"} before your declared entry, so no structure description was produced.`,
              });
        case "CANDLE_STRUCTURE":
          return observation.status === "OBSERVED"
            ? observationCard({
                label: "Candle before entry",
                status: observation.status,
                value: `${candleDirectionLabel(observation.direction)} candle · ${formatPercent(observation.bodyRangeRatioPercent)} body of range`,
                detail: `${candleDirectionRelationLabel(observation.directionRelation)} Its body occupied ${candleBodyParticipationLabel(observation.bodyParticipation)} share of that candle's range. Candle structure v1 uses only the final source candle fully closed before your declared entry; it does not prove a candlestick pattern, score the setup or judge the trade.`,
              })
            : observationCard({
                label: "Candle before entry",
                status: observation.status,
                value: "Need one closed pre-entry bar",
                detail:
                  "Candle structure v1 can use only a candle fully closed before entry. No such source candle was available, so no candle description was produced.",
              });
      }
    })
    .join("");
}

function observationCard(input: {
  readonly label: string;
  readonly status: "DECLARED" | "OBSERVED" | "LIMITED";
  readonly value: string;
  readonly detail: string;
}): string {
  const help = metricInterpretation(input.label, input.detail);
  return `<article class="observation"><div class="observation-topline"><div class="metric-heading"><span class="observation-label">${escapeHtml(input.label)}</span><span class="metric-help" tabindex="0" role="img" aria-label="${escapeAttribute(help)}" data-help="${escapeAttribute(help)}">?</span></div><span class="observation-status ${input.status.toLowerCase()}">${escapeHtml(input.status)}</span></div><strong class="observation-value">${escapeHtml(input.value)}</strong><span class="observation-detail">${escapeHtml(input.detail)}</span></article>`;
}

function levelTouchSentence(value: PostTradeReviewLevelTouch): string {
  if (value === "TOUCHED_IN_FULL_BARS") {
    return "touched the declared level.";
  }
  return "did not touch the declared level.";
}

function formatPercentOfDistance(
  move: number | undefined,
  distance: number | undefined,
): string {
  if (move === undefined || distance === undefined || distance === 0) {
    return "not available";
  }
  return `${formatPrice((move / distance) * 100, 1)}%`;
}

function formatRatio(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "not available";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function chartStructureLabel(
  value: PostTradeReviewChartStructure | undefined,
): string {
  if (value === "HIGHER_HIGHS_AND_LOWS") return "Higher highs and higher lows";
  if (value === "LOWER_HIGHS_AND_LOWS") return "Lower highs and lower lows";
  return "Mixed three-bar structure";
}

function chartStructureDirectionRelationLabel(
  value: PostTradeReviewChartStructureDirectionRelation | undefined,
): string {
  if (value === "CONSISTENT_WITH_DECLARED_DIRECTION") {
    return "That three-bar structure points in the same direction as your declaration.";
  }
  if (value === "OPPOSED_TO_DECLARED_DIRECTION") {
    return "That three-bar structure points opposite to your declaration.";
  }
  return "The three bars do not form a strictly rising or falling high-and-low sequence.";
}

function candleDirectionLabel(
  value: PostTradeReviewCandleDirection | undefined,
): string {
  if (value === "BULLISH") return "Bullish";
  if (value === "BEARISH") return "Bearish";
  return "Neutral";
}

function candleBodyParticipationLabel(
  value: PostTradeReviewCandleBodyParticipation | undefined,
): string {
  if (value === "LARGE") return "a large";
  if (value === "BALANCED") return "a balanced";
  return "a small";
}

function candleDirectionRelationLabel(
  value: PostTradeReviewCandleDirectionRelation | undefined,
): string {
  if (value === "CONSISTENT_WITH_DECLARED_DIRECTION") {
    return "That candle points in the same direction as your declaration.";
  }
  if (value === "OPPOSED_TO_DECLARED_DIRECTION") {
    return "That candle points against your declared direction.";
  }
  return "That candle has no directional body to compare with your declaration.";
}

function limitedStopValue(value: PostTradeReviewLevelTouch): string {
  if (value === "NOT_DECLARED") return "No stop loss declared";
  return "No complete bars to compare";
}

function limitedStopDetail(
  value: PostTradeReviewLevelTouch,
  fullBars: number,
): string {
  if (value === "NOT_DECLARED") {
    return "Without a declared stop loss, the adverse range cannot be compared with a planned boundary.";
  }
  if (fullBars === 0) {
    return "No complete source candle falls fully between the declared entry and exit times.";
  }
  return "The source window could not support this comparison.";
}

function limitedTargetValue(value: PostTradeReviewLevelTouch): string {
  if (value === "NOT_DECLARED") return "No take profit declared";
  return "No complete bars to compare";
}

function limitedTargetDetail(
  value: PostTradeReviewLevelTouch,
  fullBars: number,
): string {
  if (value === "NOT_DECLARED") {
    return "Without a declared take profit, the reported exit cannot be compared with a planned target.";
  }
  if (fullBars === 0) {
    return "No complete source candle falls fully between the declared entry and exit times.";
  }
  return "The source window could not support this comparison.";
}

function levelTouchSummary(
  stopLoss: PostTradeReviewLevelTouch,
  takeProfit: PostTradeReviewLevelTouch,
): string {
  return `SL ${shortLevelTouch(stopLoss)} · TP ${shortLevelTouch(takeProfit)}`;
}

function shortLevelTouch(value: PostTradeReviewLevelTouch): string {
  if (value === "NOT_DECLARED") return "not declared";
  return value === "TOUCHED_IN_FULL_BARS"
    ? "touched in source"
    : "not touched in source";
}

function declaredExitTargetContext(review: KeldavoPostTradeReview): string {
  const target = review.plan.takeProfit;
  if (target === undefined) return "No take profit was declared.";
  const isAtOrBeyond =
    review.direction === "LONG"
      ? review.exit.price >= target
      : review.exit.price <= target;
  return isAtOrBeyond
    ? "Your declared exit price is at or beyond the declared take profit."
    : "Your declared exit price is before the declared take profit.";
}

function optionalPrice(value: number | undefined): string {
  return value === undefined ? "Not available" : formatPrice(value);
}

function signed(value: number): string {
  const rounded = formatPrice(value);
  return value > 0 ? `+${rounded}` : rounded;
}

function signedPercent(value: number): string {
  const rounded = formatPercent(value);
  return value > 0 ? `+${rounded}` : rounded;
}

function signedNumber(value: number): string {
  const rounded = formatPrice(value, 1);
  return value > 0 ? `+${rounded}` : rounded;
}

function formatUsd(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function signedUsd(value: number): string {
  const formatted = formatUsd(Math.abs(value));
  return value > 0 ? `+${formatted}` : value < 0 ? `−${formatted}` : formatted;
}

function formatTradeDuration(entryAt: string, exitAt: string): string {
  const minutes = Math.max(
    0,
    Math.round((Date.parse(exitAt) - Date.parse(entryAt)) / 60_000),
  );
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (remainder === 0) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  return `${hours} ${hours === 1 ? "hour" : "hours"} ${remainder} min`;
}

function numericCandles(
  snapshot: AtlasResearchHistoricalCandleSnapshot,
): readonly NumericCandle[] {
  return snapshot.candles.map((candle, index) => numericCandle(candle, index));
}

function numericCandle(
  candle: AtlasResearchHistoricalCandle,
  index: number,
): NumericCandle {
  const open = numberFromCandle(candle.candle.open, index, "open");
  const high = numberFromCandle(candle.candle.high, index, "high");
  const low = numberFromCandle(candle.candle.low, index, "low");
  const close = numberFromCandle(candle.candle.close, index, "close");
  if (
    low > Math.min(open, close) ||
    high < Math.max(open, close) ||
    high < low
  ) {
    throw new Error(
      `Cannot render source candle ${index}: OHLC values are internally inconsistent.`,
    );
  }
  return {
    openedAt: candle.openedAt,
    closedAt: candle.closedAt,
    open,
    high,
    low,
    close,
  };
}

function numberFromCandle(value: string, index: number, field: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(
      `Cannot render source candle ${index}: ${field} is outside the renderer's finite numeric range.`,
    );
  }
  return parsed;
}

function priceDecimals(candles: readonly NumericCandle[]): number {
  const max = Math.max(
    ...candles
      .flatMap((candle) => [candle.open, candle.high, candle.low, candle.close])
      .map(decimalPlaces),
  );
  return Math.min(Math.max(max, 2), 6);
}

function decimalPlaces(value: number): number {
  const serialised = String(value);
  return serialised.split(".")[1]?.length ?? 0;
}

function formatPrice(value: number, decimals = 2): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function formatSmallMeasurement(value: number): string {
  if (value === 0 || Math.abs(value) >= 0.01) return formatPrice(value);
  return value.toLocaleString("en-US", { maximumSignificantDigits: 3 });
}

function formatPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "not available";
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })}%`;
}

function formatInstrument(review: KeldavoPostTradeReview): string {
  return `${review.instrument.baseAsset}/${review.instrument.quoteAsset}`;
}

function providerLabel(review: KeldavoPostTradeReview): string {
  if (review.instrument.venue === "BITSTAMP") return "Bitstamp spot";
  if (review.instrument.venue === "HYPERLIQUID") return "Hyperliquid perpetual";
  return "Binance USDⓈ-M perpetual";
}

function directionLabel(value: KeldavoPostTradeReview["direction"]): string {
  return value === "LONG" ? "Long" : "Short";
}

function setupLabel(value: KeldavoPostTradeReview["setup"]): string {
  return {
    CHART_STRUCTURE: "Chart structure",
    CANDLE_STRUCTURE: "Candle structure",
    SWING_TRADE: "Swing trade",
    EMA_BOUNCE: "EMA bounce",
    BREAKOUT_RETEST: "Breakout and retest",
    DISCRETIONARY: "Discretionary context",
  }[value];
}

function formatUtcLabel(value: string): string {
  return value.replace("T", " ").replace(".000Z", " UTC").replace("Z", " UTC");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value: string): string {
  return escapeHtml(value);
}

function serializeForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
}
