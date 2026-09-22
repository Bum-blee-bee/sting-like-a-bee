import type {
  AtlasResearchHistoricalCandle,
  AtlasResearchHistoricalCandleSnapshot,
  AtlasResearchSourceBackedReviewPacket,
} from "@atlas/contracts";

import {
  deriveSourceBackedReviewEmaCloudContext,
  type SourceBackedReviewEmaCloudContext,
  type SourceBackedReviewEmaCloudPoint,
} from "./source-backed-review-ema-context.js";
import { assertSourceBackedReviewPacketIntegrity } from "./source-backed-review.js";

export const SOURCE_BACKED_REVIEW_RENDER_VERSION = "v2" as const;

const VIEW_WIDTH = 1200;
const HEADER_HEIGHT = 152;
const PANEL_HEIGHT = 300;
const PANEL_GAP = 28;
const FOOTER_HEIGHT = 42;
const HORIZONTAL_PADDING = 70;
const PANEL_LEFT = HORIZONTAL_PADDING;
const PANEL_WIDTH = VIEW_WIDTH - HORIZONTAL_PADDING * 2;
const PANEL_TOP_PADDING = 34;
const PANEL_BOTTOM_PADDING = 42;

interface RenderPanel {
  readonly title: string;
  readonly snapshot: AtlasResearchHistoricalCandleSnapshot;
  readonly focusStartAt?: string;
  readonly emaCloudContext?: SourceBackedReviewEmaCloudContext;
}

interface NumericCandle {
  readonly openedAt: string;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
}

export interface SourceBackedReviewRenderOptions {
  /**
   * Restricts the visible 15m bars while retaining earlier sealed 15m history
   * for the display-only fixed EMA/cloud calculation.
   */
  readonly structureFocusStartAt?: string;
}

/**
 * Renders a deterministic, local HTML review aid from a sealed source-backed
 * packet. The renderer verifies all snapshot digests before drawing and
 * preserves those digests in the output. It may draw documented fixed EMA
 * context from sufficient sealed history, but does not infer a setup,
 * evaluate risk, or create an execution instruction.
 */
export function renderSourceBackedReviewPacketHtml(
  input: AtlasResearchSourceBackedReviewPacket,
  options: SourceBackedReviewRenderOptions = {},
): string {
  assertSourceBackedReviewPacketIntegrity(input);

  const emaCloudContext =
    options.structureFocusStartAt === undefined
      ? undefined
      : deriveSourceBackedReviewEmaCloudContext({
          structureSnapshot: input.snapshots.structure,
          focusStartAt: options.structureFocusStartAt,
        });

  const panels: RenderPanel[] = [
    {
      title: "Structure · 15m closed bars",
      snapshot: input.snapshots.structure,
      ...(options.structureFocusStartAt === undefined
        ? {}
        : { focusStartAt: options.structureFocusStartAt }),
      ...(emaCloudContext === undefined ? {} : { emaCloudContext }),
    },
    ...(input.snapshots.execution === undefined
      ? []
      : [
          {
            title: `Execution context · ${input.snapshots.execution.query.interval} closed bars`,
            snapshot: input.snapshots.execution,
          },
        ]),
  ];
  const viewHeight =
    HEADER_HEIGHT +
    panels.length * PANEL_HEIGHT +
    (panels.length - 1) * PANEL_GAP +
    FOOTER_HEIGHT;
  const snapshotDigests = panels
    .map(
      (panel) =>
        `${panel.snapshot.query.interval}: ${panel.snapshot.integrity.contentDigest}`,
    )
    .join(" | ");
  const contextSummary =
    emaCloudContext === undefined
      ? "EMA/cloud context not requested for this rendering"
      : emaCloudContext.status === "AVAILABLE"
        ? `EMA/cloud context displayed from ${emaCloudContext.sourceBarCount} sealed 15m bars; support/resistance context is not supplied`
        : `EMA/cloud context unavailable: ${emaCloudContext.reason}`;
  const plotMarkup = panels
    .map((panel, index) =>
      renderPanel(panel, HEADER_HEIGHT + index * (PANEL_HEIGHT + PANEL_GAP)),
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Atlas source-backed review · ${escapeHtml(input.packetId)}</title>
    <style>
      :root { color-scheme: light dark; }
      body { margin: 0; background: #10151f; color: #e7edf5; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      main { max-width: ${VIEW_WIDTH}px; margin: 0 auto; padding: 24px; }
      svg { display: block; width: 100%; height: auto; background: #151c28; border: 1px solid #43516a; }
      .notice { margin: 12px 0 0; color: #c8d4e5; font: 14px/1.45 system-ui, sans-serif; }
      @media (prefers-color-scheme: light) { body { background: #edf1f7; color: #172033; } svg { background: #ffffff; border-color: #8995aa; } .notice { color: #344156; } }
    </style>
  </head>
  <body>
    <main>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_WIDTH} ${viewHeight}" role="img" aria-labelledby="view-title view-description" data-render-version="${SOURCE_BACKED_REVIEW_RENDER_VERSION}" data-packet-id="${escapeAttribute(input.packetId)}" data-structure-digest="${input.snapshots.structure.integrity.contentDigest}"${input.snapshots.execution === undefined ? "" : ` data-execution-digest="${input.snapshots.execution.integrity.contentDigest}"`}>
        <title id="view-title">Derived source-backed review view</title>
        <desc id="view-description">A deterministic display of sealed, closed-bar public market data. It is not a provider chart, strategy verdict, risk evaluation, or execution instruction.</desc>
        <rect width="${VIEW_WIDTH}" height="${viewHeight}" fill="#151c28" />
        <text x="${HORIZONTAL_PADDING}" y="34" fill="#f3c969" font-size="18" font-weight="700">DERIVED SOURCE-BACKED REVIEW VIEW · RESEARCH ONLY</text>
        <text x="${HORIZONTAL_PADDING}" y="60" fill="#e7edf5" font-size="14">Not a provider chart · not a strategy verdict · not a risk evaluation · no execution authority</text>
        <text x="${HORIZONTAL_PADDING}" y="88" fill="#b6c3d6" font-size="13">${escapeHtml(formatInstrument(input))} · observed at ${escapeHtml(input.observedAt)} · ${escapeHtml(input.source)}</text>
        <text x="${HORIZONTAL_PADDING}" y="112" fill="#b6c3d6" font-size="12">Packet ${escapeHtml(input.packetId)} · correlation ${escapeHtml(input.correlationId)}</text>
        <text x="${HORIZONTAL_PADDING}" y="134" fill="#b6c3d6" font-size="11">Review status ${escapeHtml(input.review.status)} · verified SHA-256 snapshot digests: ${escapeHtml(snapshotDigests)}</text>
        ${plotMarkup}
        <text x="${HORIZONTAL_PADDING}" y="${viewHeight - 16}" fill="#b6c3d6" font-size="11">Unassessed: ${escapeHtml(input.review.unassessedFacts.join(", "))} · coverage remains ${escapeHtml(input.snapshots.structure.coverage.status)}</text>
      </svg>
      <p class="notice">${escapeHtml(contextSummary)}. This local rendering is derived only from the embedded, digest-verified closed bars. It does not replace Founder Evidence Capture v0.2.</p>
    </main>
  </body>
</html>`;
}

function renderPanel(panel: RenderPanel, y: number): string {
  const candles = numericCandles(panel.snapshot).filter(
    (candle) =>
      panel.focusStartAt === undefined ||
      Date.parse(candle.openedAt) >= Date.parse(panel.focusStartAt),
  );
  const plotTop = y + PANEL_TOP_PADDING;
  const plotHeight = PANEL_HEIGHT - PANEL_TOP_PADDING - PANEL_BOTTOM_PADDING;
  const plotBottom = plotTop + plotHeight;
  const title = `${panel.title} · ${panel.snapshot.provider.sourceId}`;

  if (candles.length === 0) {
    return `<g data-panel-interval="${panel.snapshot.query.interval}">
      <rect x="${PANEL_LEFT}" y="${y}" width="${PANEL_WIDTH}" height="${PANEL_HEIGHT}" fill="#1b2535" stroke="#43516a" />
      <text x="${PANEL_LEFT + 16}" y="${y + 24}" fill="#e7edf5" font-size="14" font-weight="700">${escapeHtml(title)}</text>
      <text x="${PANEL_LEFT + 16}" y="${y + 76}" fill="#b6c3d6" font-size="13">No closed bars were returned in this bounded source snapshot. Coverage remains UNKNOWN; no absence of structure is inferred.</text>
    </g>`;
  }

  const emaPoints =
    panel.emaCloudContext?.status === "AVAILABLE"
      ? panel.emaCloudContext.points
      : [];
  const values = [
    ...candles.flatMap((candle) => [candle.high, candle.low]),
    ...emaPoints.flatMap((point) => [
      point.ema5,
      point.ema13,
      point.ema50,
      point.ema200,
      point.cloudUpper,
      point.cloudLower,
    ]),
  ];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = Math.max(
    (rawMax - rawMin) * 0.08,
    Math.abs(rawMax) * 0.001,
    0.000_000_01,
  );
  const domainMin = rawMin - padding;
  const domainMax = rawMax + padding;
  const priceY = (price: number) =>
    plotBottom - ((price - domainMin) / (domainMax - domainMin)) * plotHeight;
  const priceDecimals = displayDecimals(panel.snapshot);
  const gridMarkup = [0, 0.5, 1]
    .map((fraction) => {
      const price = domainMax - (domainMax - domainMin) * fraction;
      const gridY = priceY(price);
      return `<line x1="${PANEL_LEFT}" y1="${gridY}" x2="${PANEL_LEFT + PANEL_WIDTH}" y2="${gridY}" stroke="#43516a" stroke-width="1" />
        <text x="${PANEL_LEFT - 8}" y="${gridY + 4}" text-anchor="end" fill="#b6c3d6" font-size="11">${formatPrice(price, priceDecimals)}</text>`;
    })
    .join("\n");
  const step = PANEL_WIDTH / candles.length;
  const bodyWidth = Math.max(2, Math.min(18, step * 0.62));
  const candleMarkup = candles
    .map((candle, index) => {
      const x = PANEL_LEFT + step * (index + 0.5);
      const openY = priceY(candle.open);
      const closeY = priceY(candle.close);
      const highY = priceY(candle.high);
      const lowY = priceY(candle.low);
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(1, Math.abs(openY - closeY));
      const fill = candle.close >= candle.open ? "#45b97c" : "#eb6a72";
      return `<g data-opened-at="${candle.openedAt}">
        <line x1="${x}" y1="${highY}" x2="${x}" y2="${lowY}" stroke="#d7e0ec" stroke-width="1" />
        <rect x="${x - bodyWidth / 2}" y="${bodyTop}" width="${bodyWidth}" height="${bodyHeight}" fill="${fill}" />
      </g>`;
    })
    .join("\n");
  const emaMarkup = renderEmaCloudMarkup({
    points: emaPoints,
    candles,
    xForIndex: (index) => PANEL_LEFT + step * (index + 0.5),
    priceY,
  });
  const firstOpenedAt = candles[0]!.openedAt;
  const lastOpenedAt = candles[candles.length - 1]!.openedAt;

  return `<g data-panel-interval="${panel.snapshot.query.interval}">
    <rect x="${PANEL_LEFT}" y="${y}" width="${PANEL_WIDTH}" height="${PANEL_HEIGHT}" fill="#1b2535" stroke="#43516a" />
    <text x="${PANEL_LEFT + 16}" y="${y + 24}" fill="#e7edf5" font-size="14" font-weight="700">${escapeHtml(title)}</text>
    ${emaPoints.length === 0 ? "" : `<text x="${PANEL_LEFT + PANEL_WIDTH}" y="${y + 24}" text-anchor="end" fill="#b6c3d6" font-size="11">fixed close EMA 5/13/50/200 · EMA50 ± population stdev100/4</text>`}
    ${gridMarkup}
    ${emaMarkup}
    ${candleMarkup}
    <text x="${PANEL_LEFT}" y="${y + PANEL_HEIGHT - 14}" fill="#b6c3d6" font-size="11">${escapeHtml(formatUtcLabel(firstOpenedAt))}</text>
    <text x="${PANEL_LEFT + PANEL_WIDTH}" y="${y + PANEL_HEIGHT - 14}" text-anchor="end" fill="#b6c3d6" font-size="11">${escapeHtml(formatUtcLabel(lastOpenedAt))}</text>
  </g>`;
}

function renderEmaCloudMarkup(input: {
  readonly points: readonly SourceBackedReviewEmaCloudPoint[];
  readonly candles: readonly NumericCandle[];
  readonly xForIndex: (index: number) => number;
  readonly priceY: (price: number) => number;
}): string {
  if (input.points.length === 0) {
    return "";
  }
  const candleIndexes = new Map(
    input.candles.map((candle, index) => [candle.openedAt, index]),
  );
  const visiblePoints = input.points.flatMap((point) => {
    const index = candleIndexes.get(point.openedAt);
    return index === undefined ? [] : [{ point, index }];
  });
  if (visiblePoints.length === 0) {
    return "";
  }
  const coordinates = (
    selector: (point: SourceBackedReviewEmaCloudPoint) => number,
  ) =>
    visiblePoints
      .map(
        ({ point, index }) =>
          `${input.xForIndex(index)},${input.priceY(selector(point))}`,
      )
      .join(" ");
  const cloudCoordinates = [
    ...visiblePoints.map(
      ({ point, index }) =>
        `${input.xForIndex(index)},${input.priceY(point.cloudUpper)}`,
    ),
    ...[...visiblePoints]
      .reverse()
      .map(
        ({ point, index }) =>
          `${input.xForIndex(index)},${input.priceY(point.cloudLower)}`,
      ),
  ].join(" ");

  return `<polygon data-ema-cloud="fixed-ema50-plus-minus-stdev100-quarter" points="${cloudCoordinates}" fill="#7f8a9a" opacity="0.24" />
    <polyline data-ema-period="200" points="${coordinates((point) => point.ema200)}" fill="none" stroke="#f3c969" stroke-width="1.5" />
    <polyline data-ema-period="50" points="${coordinates((point) => point.ema50)}" fill="none" stroke="#67c7d8" stroke-width="1.5" />
    <polyline data-ema-period="13" points="${coordinates((point) => point.ema13)}" fill="none" stroke="#f09a9f" stroke-width="1.5" />
    <polyline data-ema-period="5" points="${coordinates((point) => point.ema5)}" fill="none" stroke="#f3dc6c" stroke-width="1.5" />`;
}

function numericCandles(
  snapshot: AtlasResearchHistoricalCandleSnapshot,
): readonly NumericCandle[] {
  return snapshot.candles.map((historicalCandle, index) =>
    numericCandle(historicalCandle, index),
  );
}

function numericCandle(
  historicalCandle: AtlasResearchHistoricalCandle,
  index: number,
): NumericCandle {
  const open = parseFiniteDecimal(historicalCandle.candle.open, index, "open");
  const high = parseFiniteDecimal(historicalCandle.candle.high, index, "high");
  const low = parseFiniteDecimal(historicalCandle.candle.low, index, "low");
  const close = parseFiniteDecimal(
    historicalCandle.candle.close,
    index,
    "close",
  );
  if (
    low > Math.min(open, close) ||
    high < Math.max(open, close) ||
    high < low
  ) {
    throw new Error(
      `Cannot render source candle ${index}: OHLC values are internally inconsistent.`,
    );
  }
  return { openedAt: historicalCandle.openedAt, open, high, low, close };
}

function parseFiniteDecimal(
  value: string,
  candleIndex: number,
  field: string,
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(
      `Cannot render source candle ${candleIndex}: ${field} is outside the renderer's finite numeric range.`,
    );
  }
  return parsed;
}

function displayDecimals(
  snapshot: AtlasResearchHistoricalCandleSnapshot,
): number {
  const lengths = snapshot.candles.flatMap((historicalCandle) => [
    decimalLength(historicalCandle.candle.open),
    decimalLength(historicalCandle.candle.high),
    decimalLength(historicalCandle.candle.low),
    decimalLength(historicalCandle.candle.close),
  ]);
  return Math.min(Math.max(...lengths, 2), 8);
}

function decimalLength(value: string): number {
  return value.split(".")[1]?.length ?? 0;
}

function formatPrice(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

function formatUtcLabel(value: string): string {
  return value.replace(".000Z", "Z");
}

function formatInstrument(
  input: AtlasResearchSourceBackedReviewPacket,
): string {
  const instrument = input.snapshots.structure.query.instrument;
  return `${instrument.canonicalSymbol} · ${instrument.venue} ${instrument.marketType}`;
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
