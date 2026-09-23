export function renderPostTradeJournalPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo · Private journal</title>
    <style>
      :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      * { box-sizing: border-box; }
      body { min-width: 320px; margin: 0; background: linear-gradient(180deg, #080b0a 0, #030504 46%, #000 100%); color: #edfff8; }
      main { width: min(1120px, calc(100% - 32px)); margin: 0 auto; padding: 42px 0 64px; }
      .eyebrow { margin: 0; color: #5ee2ad; font-size: 12px; font-weight: 850; letter-spacing: .12em; text-transform: uppercase; }
      h1 { max-width: 760px; margin: 10px 0 12px; font-size: clamp(34px, 5vw, 58px); letter-spacing: -.055em; line-height: .98; }
      .lead { max-width: 780px; margin: 0; color: #b8d8ca; font-size: 17px; line-height: 1.58; }
      .notice { margin: 24px 0; padding: 14px 16px; border: 1px solid #215b45; border-radius: 14px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .13), transparent 42%), #08110d; color: #c4ebd9; font-size: 14px; line-height: 1.5; }
      .notice strong { color: #83e6b7; }
      .metrics { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin: 24px 0; }
      .metric { min-height: 130px; padding: 16px; border: 1px solid #1e5d46; border-radius: 14px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .15), transparent 48%), #070b09; }
      .metric-label { display: block; color: #9bcbb5; font-size: 12px; font-weight: 780; letter-spacing: .05em; text-transform: uppercase; }
      .metric-value { display: block; margin-top: 11px; color: #f1fff8; font-size: 25px; font-weight: 830; letter-spacing: -.045em; }
      .metric-detail { display: block; margin-top: 7px; color: #a4c7b7; font-size: 12px; line-height: 1.42; }
      .patterns { margin: 28px 0 30px; padding: 20px; border: 1px solid #1e5d46; border-radius: 15px; background: radial-gradient(circle at 100% 0, rgba(27, 151, 99, .1), transparent 34%), #070b09; }
      .patterns-head { display: flex; align-items: end; justify-content: space-between; gap: 20px; margin-bottom: 14px; }
      .patterns h2 { margin: 5px 0 0; font-size: 21px; letter-spacing: -.03em; }
      .patterns-head > p { max-width: 480px; margin: 0; color: #a4c7b7; font-size: 13px; line-height: 1.45; }
      .pattern-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .pattern { min-height: 128px; padding: 15px; border: 1px solid #205a44; border-radius: 12px; background: rgba(2, 18, 12, .55); }
      .pattern-label { display: block; color: #9bcbb5; font-size: 11px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; }
      .pattern-value { display: block; margin-top: 10px; color: #effff7; font-size: 18px; font-weight: 810; letter-spacing: -.03em; line-height: 1.12; }
      .pattern-detail { display: block; margin-top: 8px; color: #a4c7b7; font-size: 12px; line-height: 1.45; }
      .pattern-method { margin-top: 13px; color: #9bcbb5; font-size: 12px; line-height: 1.5; }
      .pattern-method summary { color: #c9ead9; font-weight: 780; cursor: pointer; }
      .pattern-method p { max-width: 820px; margin: 8px 0 0; }
      .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 18px; margin: 30px 0 14px; }
      .toolbar h2 { margin: 5px 0 0; font-size: 22px; letter-spacing: -.035em; }
      .history-status { margin: 7px 0 0; color: #96c7ae; font-size: 12px; line-height: 1.4; }
      .filters { display: flex; flex-wrap: wrap; gap: 7px; }
      .filter, .action { display: inline-flex; min-height: 40px; align-items: center; justify-content: center; border: 1px solid #2b7556; border-radius: 9px; padding: 0 12px; background: #08291b; color: #dff9ea; font: 760 13px/1 inherit; text-decoration: none; cursor: pointer; }
      .filter:hover, .action:hover { background: #0d3b26; }
      .action:disabled { border-color: #355847; background: #08110d; color: #759987; cursor: not-allowed; }
      .filter[aria-pressed="true"] { border-color: #52c98f; background: linear-gradient(180deg, #3d9f70, #237653); color: #03170e; }
      .entries { display: grid; gap: 10px; }
      .entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 16px; border: 1px solid #1d5c44; border-radius: 14px; background: #070b09; }
      .entry[data-outcome="positive"] { border-color: #2b9c68; background: radial-gradient(circle at 100% 0, rgba(42, 190, 125, .16), transparent 42%), linear-gradient(90deg, rgba(23, 104, 68, .52), #070b09 62%); box-shadow: inset 3px 0 0 #55d898; }
      .entry[data-outcome="negative"] { border-color: #a95261; background: radial-gradient(circle at 100% 0, rgba(237, 127, 142, .13), transparent 42%), linear-gradient(90deg, rgba(113, 37, 49, .5), #070b09 62%); box-shadow: inset 3px 0 0 #ed7f8e; }
      .entry h3 { margin: 0; color: #eafff3; font-size: 16px; letter-spacing: -.025em; }
      .entry p { margin: 4px 0 0; color: #9cc4b0; font-size: 13px; line-height: 1.45; }
      .entry .amounts { color: #c0e6d4; font-weight: 720; }
      .entry .revision { color: #93cbb0; font-size: 12px; }
      .outcome-label { display: inline-flex; align-items: center; width: fit-content; margin-top: 10px; border: 1px solid #477f65; border-radius: 999px; padding: 4px 8px; color: #cbeedd; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
      .entry[data-outcome="positive"] .outcome-label { border-color: #37976b; background: rgba(34, 133, 83, .24); color: #91edc2; }
      .entry[data-outcome="negative"] .outcome-label { border-color: #a75261; background: rgba(119, 38, 51, .26); color: #ffbec7; }
      .entry .plan-evidence { color: #c5dfd1; font-size: 12px; }
      .entry .reflection-details { margin: 8px 0 0; }
      .entry .reflection-details summary { color: #9ee0bd; font-size: 12px; font-weight: 780; cursor: pointer; }
      .entry .reflection-copy { margin-top: 8px; padding: 10px 11px; border-left: 2px solid #4ebf89; border-radius: 0 8px 8px 0; background: rgba(8, 47, 32, .58); color: #c9ead9; font-size: 13px; line-height: 1.5; white-space: pre-wrap; }
      .entry .evidence-details { margin: 8px 0 0; }
      .entry .evidence-details summary { color: #9ee0bd; font-size: 12px; font-weight: 780; cursor: pointer; }
      .entry .evidence-list { display: grid; gap: 7px; margin-top: 8px; }
      .entry .evidence-item { padding: 10px 11px; border: 1px solid #285e47; border-radius: 9px; background: rgba(4, 32, 21, .6); }
      .entry .evidence-item strong { display: block; color: #dff7eb; font-size: 12px; }
      .entry .evidence-item span { display: block; margin-top: 4px; color: #9ec7b3; font-size: 11px; line-height: 1.4; }
      .entry-side { display: grid; justify-items: end; gap: 8px; }
      .result { color: #d5f4e4; font-size: 22px; font-weight: 860; letter-spacing: -.045em; white-space: nowrap; }
      .entry[data-outcome="positive"] .result { color: #7ce8b6; }
      .entry[data-outcome="negative"] .result { color: #ffadb7; }
      .gross { color: #b1d6c1; font-size: 12px; font-weight: 750; white-space: nowrap; }
      .entry-actions { display: flex; flex-wrap: wrap; justify-content: end; gap: 7px; }
      .delete { border-color: #7d3e4a; color: #ffc6cf; }
      .delete:hover { background: #4a1f29; }
      .empty { padding: 26px; border: 1px dashed #276d51; border-radius: 14px; color: #a9ccbc; line-height: 1.5; }
      .empty a { color: #80e4b6; font-weight: 800; }
      .clear { margin-top: 18px; border: 0; padding: 0; background: transparent; color: #9ac6b1; font-size: 13px; font-weight: 750; cursor: pointer; }
      .clear:hover { color: #e0f7e9; text-decoration: underline; }
      @media (max-width: 760px) { main { width: min(100% - 24px, 1120px); padding-top: 28px; } .metrics, .pattern-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .patterns-head, .toolbar, .entry { display: block; } .patterns-head > p, .filters, .entry-side { margin-top: 14px; } .entry-side { justify-items: start; } .entry-actions { justify-content: start; } }
      @media (max-width: 440px) { .metrics, .pattern-grid { grid-template-columns: 1fr; } }
    </style>
  </head>
  <body>
    <main>
      <p class="eyebrow">Private local journal</p>
      <h1>Your completed trades, in one place.</h1>
      <p class="lead">Revisit completed trades in closing order, compare recorded outcomes and see when a repeated setup has enough comparable examples to summarize.</p>
      <p class="notice"><strong>Local by design.</strong> Nothing on this page is sent to Keldavo. A corrected card can be deliberately updated up to five times; after that, delete it before recording a replacement.</p>
      <section class="metrics" aria-label="Journal summary">
        <article class="metric"><span class="metric-label">Recorded trades</span><strong class="metric-value" id="metric-count">—</strong><span class="metric-detail">Completed trade references stored in this browser.</span></article>
        <article class="metric"><span class="metric-label">Declared volume</span><strong class="metric-value" id="metric-volume">—</strong><span class="metric-detail">Sum of declared cash or calculated position value where available.</span></article>
        <article class="metric"><span class="metric-label">Gross P&amp;L</span><strong class="metric-value" id="metric-pnl">—</strong><span class="metric-detail">Declared reconstruction only; excludes fees, funding, slippage and liquidation.</span></article>
        <article class="metric"><span class="metric-label">Positive outcomes</span><strong class="metric-value" id="metric-positive">—</strong><span class="metric-detail">Share of saved records with a positive recorded result.</span></article>
        <article class="metric"><span class="metric-label">Labelled evidence</span><strong class="metric-value" id="metric-evidence">—</strong><span class="metric-detail">Market-context packets deliberately attached and labelled by you.</span></article>
      </section>
      <section class="patterns" aria-label="Journal patterns">
        <div class="patterns-head"><div><p class="eyebrow">Journal patterns</p><h2>Patterns in your saved records</h2></div><p>Summaries appear only when the saved sample meets the stated comparison threshold.</p></div>
        <div class="pattern-grid" id="journal-patterns" aria-live="polite"></div>
        <details class="pattern-method"><summary>How these summaries are calculated</summary><p>Plan coverage counts records with both a declared stop and target. A comparable group uses the same asset, market type and declared setup. Keldavo shows a group result only at three or more records, as the median recorded return: cash-position return for spot and declared-margin return for perpetuals. This is descriptive only, not a statistically validated conclusion.</p></details>
      </section>
      <section aria-label="Journal entries">
        <div class="toolbar"><div><p class="eyebrow">Trade cards</p><h2>Completed trade history</h2><p class="history-status" id="history-status">Loading private records…</p></div><div class="filters" aria-label="Journal filters"><button class="filter" data-filter="ALL" aria-pressed="true">All</button><button class="filter" data-filter="POSITIVE" aria-pressed="false">Positive</button><button class="filter" data-filter="NEGATIVE" aria-pressed="false">Negative</button><button class="filter" data-filter="SPOT" aria-pressed="false">Spot</button><button class="filter" data-filter="PERPETUAL" aria-pressed="false">Perpetual</button></div></div>
        <div class="entries" id="journal-entries" aria-live="polite"></div>
        <button class="clear" id="clear-journal" type="button" hidden>Clear private journal</button>
      </section>
    </main>
    <script>
      (() => {
        const journalKey = "keldavo.post-trade-review.private-journal.v1";
        const reflectionKey = "keldavo.post-trade-review.private-reflections.v1";
        const entriesElement = document.getElementById("journal-entries");
        const clearButton = document.getElementById("clear-journal");
        const patternsElement = document.getElementById("journal-patterns");
        const historyStatus = document.getElementById("history-status");
        let filter = "ALL";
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
        function number(value) { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : undefined; }
        function currency(value) {
          const amount = number(value);
          if (amount === undefined) return "—";
          return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(amount));
        }
        function signedCurrency(value) {
          const amount = number(value);
          if (amount === undefined) return undefined;
          return (amount > 0 ? "+" : amount < 0 ? "−" : "") + currency(amount);
        }
        function signedPercent(value) {
          const amount = number(value);
          if (amount === undefined) return "—";
          const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Math.abs(amount));
          return (amount > 0 ? "+" : amount < 0 ? "−" : "") + formatted + "%";
        }
        function chronology(entry) {
          const value = Date.parse(String(entry.exitAt || entry.entryAt || entry.savedAt || ""));
          return Number.isFinite(value) ? value : 0;
        }
        function safeReportUrl(value) {
          try {
            const url = new URL(String(value || ""), window.location.origin);
            if (url.origin !== window.location.origin || url.pathname !== "/demo/post-trade-review/report") return undefined;
            if (url.searchParams.get("provider") === "BITSTAMP") {
              url.searchParams.delete("declaredLeverage");
              url.searchParams.set("entryAmountMode", "POSITION_VALUE");
            }
            return url;
          } catch { return undefined; }
        }
        const editDraftKey = "keldavo.post-trade-review.edit-draft.v1";
        function savedDraft(entry) {
          return entry?.draft && typeof entry.draft === "object" && !Array.isArray(entry.draft) ? entry.draft : undefined;
        }
        function reopenDraft(entry) {
          const saved = savedDraft(entry);
          if (saved === undefined) return false;
          const reviewId = String(entry.reviewId || "");
          const draft = { ...saved, editReviewId: reviewId };
          try {
            window.localStorage.setItem(editDraftKey, JSON.stringify({ reviewId, draft }));
            window.location.assign("/demo/post-trade-review?edit=1&editReviewId=" + encodeURIComponent(reviewId));
            return true;
          } catch { return false; }
        }
        function isSpot(entry, reportUrl) {
          return String(entry.marketType || "").toUpperCase() === "SPOT" || String(entry.instrument || "").toUpperCase().includes("-SPOT") || String(entry.provider || "").toLowerCase().includes("bitstamp spot") || reportUrl?.searchParams.get("provider") === "BITSTAMP";
        }
        function result(entry, isSpot) {
          const marginReturn = number(entry.returnOnDeclaredMarginPercent);
          if (!isSpot && marginReturn !== undefined) return marginReturn;
          const saved = number(entry.recordedDirectionalPercentChange);
          return saved;
        }
        function outcomeTone(value) { return value === undefined ? "neutral" : value > 0 ? "positive" : value < 0 ? "negative" : "neutral"; }
        function positionValue(entry, reportUrl, spot) {
          return number(entry.totalEntryNotionalUsd ?? (spot ? reportUrl?.searchParams.get("entryAmountUsd") : undefined));
        }
        function revision(entry) { return Math.max(0, Math.min(5, Math.floor(number(entry.revisionCount) || 0))); }
        function outcomeLabel(value, spot) {
          if (value === undefined) return "Result unavailable";
          if (value > 0) return spot ? "Positive cash return" : "Positive margin return";
          if (value < 0) return spot ? "Negative cash return" : "Negative margin return";
          return spot ? "Flat cash return" : "Flat margin return";
        }
        function sourceLevel(value) {
          if (value === "NOT_DECLARED") return "not declared";
          if (value === "TOUCHED_IN_FULL_BARS") return "touched in source";
          if (value === "NOT_REACHED_IN_FULL_BARS") return "not touched in source";
          return "unavailable";
        }
        function planEvidence(entry) {
          const evidence = entry.planEvidence;
          if (!evidence || typeof evidence !== "object") return undefined;
          const parts = ["Stop " + sourceLevel(evidence.stopLoss), "target " + sourceLevel(evidence.takeProfit)];
          if (evidence.declaredExitRelativeToTarget === "AT_OR_BEYOND") parts.push("declared exit at or beyond target");
          if (evidence.declaredExitRelativeToTarget === "BEFORE") parts.push("declared exit before target");
          return parts.join(" · ");
        }
        function formatTradeTime(entry) {
          const timestamp = chronology(entry);
          return timestamp === 0 ? "Closing time unavailable" : new Date(timestamp).toLocaleString();
        }
        function matches(entry) {
          const reportUrl = safeReportUrl(entry.reportUrl);
          const spot = isSpot(entry, reportUrl);
          const value = result(entry, spot);
          if (filter === "POSITIVE") return value !== undefined && value > 0;
          if (filter === "NEGATIVE") return value !== undefined && value < 0;
          if (filter === "SPOT") return spot;
          if (filter === "PERPETUAL") return !spot;
          return true;
        }
        function setMetrics(entries) {
          document.getElementById("metric-count").textContent = String(entries.length);
          const volumeValues = entries.map((entry) => positionValue(entry, safeReportUrl(entry.reportUrl), isSpot(entry, safeReportUrl(entry.reportUrl)))).filter((value) => value !== undefined);
          const pnlValues = entries.map((entry) => number(entry.declaredGrossPnlUsd)).filter((value) => value !== undefined);
          const outcomes = entries.map((entry) => result(entry, isSpot(entry, safeReportUrl(entry.reportUrl)))).filter((value) => value !== undefined);
          const volume = volumeValues.reduce((sum, value) => sum + value, 0);
          const pnl = pnlValues.reduce((sum, value) => sum + value, 0);
          const positive = outcomes.filter((value) => value > 0).length;
          document.getElementById("metric-volume").textContent = volumeValues.length === 0 ? "—" : currency(volume);
          document.getElementById("metric-pnl").textContent = pnlValues.length === 0 ? "—" : signedCurrency(pnl);
          document.getElementById("metric-positive").textContent = outcomes.length === 0 ? "—" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format((positive / outcomes.length) * 100) + "%";
          const evidenceCount = entries.reduce((sum, entry) => sum + (Array.isArray(entry.evidenceAttachments) ? entry.evidenceAttachments.length : 0), 0);
          document.getElementById("metric-evidence").textContent = String(evidenceCount);
        }
        function declaredPlan(entry) {
          const reportUrl = safeReportUrl(entry.reportUrl);
          return number(reportUrl?.searchParams.get("stopLoss")) !== undefined && number(reportUrl?.searchParams.get("takeProfit")) !== undefined;
        }
        function groupKey(entry) {
          const reportUrl = safeReportUrl(entry.reportUrl);
          const asset = String(reportUrl?.searchParams.get("asset") || entry.instrument || "Unknown").split(/[/-]/)[0] || "Unknown";
          const marketType = isSpot(entry, reportUrl) ? "Spot" : "Perpetual";
          return [asset, marketType, String(entry.setup || "Declared setup")].join(" · ");
        }
        function median(values) {
          const sorted = [...values].sort((left, right) => left - right);
          const middle = Math.floor(sorted.length / 2);
          return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
        }
        function patternCard(label, value, detail) {
          const card = document.createElement("article");
          card.className = "pattern";
          const labelElement = document.createElement("span");
          labelElement.className = "pattern-label";
          labelElement.textContent = label;
          const valueElement = document.createElement("strong");
          valueElement.className = "pattern-value";
          valueElement.textContent = value;
          const detailElement = document.createElement("span");
          detailElement.className = "pattern-detail";
          detailElement.textContent = detail;
          card.append(labelElement, valueElement, detailElement);
          return card;
        }
        function renderPatterns(entries) {
          patternsElement.replaceChildren();
          const remaining = Math.max(0, 5 - entries.length);
          patternsElement.append(patternCard(
            "Whole-journal sample",
            entries.length === 0 ? "No records yet" : remaining === 0 ? "5+ saved records" : remaining + " more record" + (remaining === 1 ? "" : "s"),
            remaining === 0 ? "A broader descriptive sample, still not predictive or a decision-quality score." : "Five records give the whole-journal summary more context. This is not a gate: each trade can be reviewed on its own, and three matching records can already form a comparable group.",
          ));
          const plans = entries.filter(declaredPlan).length;
          patternsElement.append(patternCard(
            "Plan coverage",
            entries.length === 0 ? "—" : plans + " of " + entries.length,
            entries.length === 0 ? "Save a completed record to see whether it included both a stop and target." : "Records with both a declared stop loss and take profit. This describes documentation, not risk quality.",
          ));
          const groups = new Map();
          for (const entry of entries) {
            const reportUrl = safeReportUrl(entry.reportUrl);
            const value = result(entry, isSpot(entry, reportUrl));
            if (value === undefined) continue;
            const key = groupKey(entry);
            const group = groups.get(key) || [];
            group.push(value);
            groups.set(key, group);
          }
          const comparable = [...groups.entries()].filter(([, values]) => values.length >= 3);
          patternsElement.append(patternCard(
            "Comparable groups",
            comparable.length === 0 ? "None yet" : comparable.length + " available",
            comparable.length === 0 ? "A group becomes comparable after three records with the same asset, market type and declared setup." : "Each available group has at least three recorded outcomes under the same declared context.",
          ));
          const selected = comparable.sort((left, right) => right[1].length - left[1].length)[0];
          patternsElement.append(patternCard(
            "Observed group",
            selected === undefined ? "Awaiting a sample" : selected[0],
            selected === undefined ? "No median is shown until one comparable group reaches three records." : selected[1].length + " records · median recorded return " + signedPercent(median(selected[1])) + ". This is a past-record summary, not a next-trade signal.",
          ));
        }
        function removeEntry(entry) {
          if (!window.confirm("Delete this private journal entry from this browser? This cannot be undone.")) return;
          if (writeJournal(readJournal().filter((existing) => existing.reviewId !== entry.reviewId))) render();
        }
        function renderCard(entry) {
          const reportUrl = safeReportUrl(entry.reportUrl);
          const draft = savedDraft(entry);
          const hasReviewSnapshot = typeof entry.reviewSnapshot === "string" && entry.reviewSnapshot.length > 0;
          const spot = isSpot(entry, reportUrl);
          const value = result(entry, spot);
          const leverage = !spot && number(entry.declaredLeverage) !== undefined ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(number(entry.declaredLeverage)) + "×" : undefined;
          const margin = !spot ? number(entry.totalDeclaredMarginUsd) : undefined;
          const position = positionValue(entry, reportUrl, spot);
          const row = document.createElement("article");
          row.className = "entry";
          row.dataset.outcome = outcomeTone(value);
          const description = document.createElement("div");
          const title = document.createElement("h3");
          title.textContent = String(entry.instrument || "Trade review") + " · " + String(entry.direction || "") + (leverage === undefined ? "" : " · " + leverage);
          const meta = document.createElement("p");
          meta.textContent = String(entry.provider || "Market-data source") + " · " + String(entry.setup || "Declared setup") + " · closed " + formatTradeTime(entry);
          const amounts = document.createElement("p");
          amounts.className = "amounts";
          amounts.textContent = margin === undefined ? (position === undefined ? "Declared amounts unavailable from this earlier record." : "Declared " + currency(position) + (spot ? " cash position." : " position value.")) : "Declared " + currency(margin) + " margin → Calculated " + (position === undefined ? "position value unavailable" : currency(position) + " position value") + ".";
          const revisionText = document.createElement("p");
          revisionText.className = "revision";
          revisionText.textContent = revision(entry) >= 5 ? "Update limit reached (5 of 5). Delete this card before recording a replacement." : revision(entry) === 0 ? "Original record." : "Updated " + revision(entry) + " of 5 allowed times.";
          const outcomeText = document.createElement("span");
          outcomeText.className = "outcome-label";
          outcomeText.textContent = outcomeLabel(value, spot);
          description.append(title, meta, amounts, revisionText, outcomeText);
          const plan = planEvidence(entry);
          if (plan !== undefined) {
            const planElement = document.createElement("p");
            planElement.className = "plan-evidence";
            planElement.textContent = "Plan evidence: " + plan + ".";
            description.append(planElement);
          }
          if (typeof entry.reflection === "string" && entry.reflection.trim()) {
            const reflection = document.createElement("details");
            reflection.className = "reflection-details";
            const summary = document.createElement("summary");
            summary.textContent = "View private reflection";
            const copy = document.createElement("p");
            copy.className = "reflection-copy";
            copy.textContent = entry.reflection.trim();
            reflection.append(summary, copy);
            description.append(reflection);
          }
          if (Array.isArray(entry.evidenceAttachments) && entry.evidenceAttachments.length > 0) {
            const evidence = document.createElement("details");
            evidence.className = "evidence-details";
            const evidenceSummary = document.createElement("summary");
            evidenceSummary.textContent = "View " + entry.evidenceAttachments.length + " human-labelled evidence packet" + (entry.evidenceAttachments.length === 1 ? "" : "s");
            const evidenceList = document.createElement("div");
            evidenceList.className = "evidence-list";
            const labelNames = { KEY_CONTEXT: "Key context", SUPPORTING_CONTEXT: "Supporting context", NOISE: "Noise", UNEXPECTED: "Unexpected" };
            for (const attachment of entry.evidenceAttachments) {
              if (!attachment || typeof attachment !== "object") continue;
              const item = document.createElement("div");
              item.className = "evidence-item";
              const heading = document.createElement("strong");
              heading.textContent = String(attachment.title || "Market evidence") + " · " + (labelNames[attachment.humanLabel] || "Human-labelled");
              const detail = document.createElement("span");
              const sourceTime = Date.parse(String(attachment.source?.responseStatusTimestamp || ""));
              const observations = Array.isArray(attachment.facts) ? [...new Set(attachment.facts.map((fact) => Date.parse(String(fact?.observedAt || ""))).filter(Number.isFinite))].sort((left, right) => left - right) : [];
              const observationText = observations.length === 0 ? "" : "Evidence observed " + new Date(observations[0]).toLocaleString() + (observations.length === 1 ? ". " : " to " + new Date(observations[observations.length - 1]).toLocaleString() + ". ");
              detail.textContent = observationText + (Number.isFinite(sourceTime) ? "CMC response " + new Date(sourceTime).toLocaleString() + ". " : "") + (attachment.challengeNote ? "Trader note: " + String(attachment.challengeNote) : "No challenge note added.");
              item.append(heading, detail);
              evidenceList.append(item);
            }
            evidence.append(evidenceSummary, evidenceList);
            description.append(evidence);
          }
          const side = document.createElement("div");
          side.className = "entry-side";
          const outcome = document.createElement("strong");
          outcome.className = "result";
          outcome.textContent = signedPercent(value);
          outcome.setAttribute("aria-label", spot ? "Recorded return on declared cash position" : "Recorded return on declared margin");
          side.append(outcome);
          const gross = signedCurrency(entry.declaredGrossPnlUsd);
          if (gross !== undefined) { const grossElement = document.createElement("span"); grossElement.className = "gross"; grossElement.textContent = gross + " gross"; side.append(grossElement); }
          const actions = document.createElement("div");
          actions.className = "entry-actions";
          if (hasReviewSnapshot || draft !== undefined) {
            const open = document.createElement("button");
            open.type = "button"; open.className = "action";
            if (hasReviewSnapshot) {
              open.textContent = "Open review";
              open.addEventListener("click", () => window.location.assign("/demo/post-trade-review/saved?reviewId=" + encodeURIComponent(String(entry.reviewId || ""))));
            } else {
              open.textContent = "Review unavailable";
              open.disabled = true;
              open.title = "This earlier entry was saved before local review copies were available. Modify it and update the journal once to add one.";
            }
            const modify = document.createElement("button");
            modify.type = "button"; modify.className = "action";
            if (revision(entry) >= 5) {
              modify.textContent = "Update limit reached";
              modify.disabled = true;
              modify.title = "Delete this card before recording a replacement.";
            } else if (draft !== undefined) {
              modify.textContent = "Modify trade";
              modify.addEventListener("click", () => reopenDraft(entry));
            } else {
              modify.textContent = "Modify unavailable";
              modify.disabled = true;
              modify.title = "This older browser record has no editable trade details.";
            }
            actions.append(open, modify);
          }
          const remove = document.createElement("button");
          remove.type = "button"; remove.className = "action delete"; remove.textContent = "Delete";
          remove.addEventListener("click", () => removeEntry(entry));
          actions.append(remove);
          side.append(actions);
          row.append(description, side);
          return row;
        }
        function render() {
          const allEntries = readJournal().sort((left, right) => chronology(right) - chronology(left));
          setMetrics(allEntries);
          renderPatterns(allEntries);
          const shownEntries = allEntries.filter(matches);
          historyStatus.textContent = allEntries.length === 0
            ? "0 saved records"
            : "Showing " + shownEntries.length + " of " + allEntries.length + " saved record" + (allEntries.length === 1 ? "" : "s") + ", newest completed trade first.";
          entriesElement.replaceChildren();
          clearButton.hidden = allEntries.length === 0;
          if (shownEntries.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty";
            empty.textContent = allEntries.length === 0 ? "No completed-trade reviews are saved in this browser yet. Create your first " : "No saved trade matches this filter.";
            if (allEntries.length === 0) { const link = document.createElement("a"); link.href = "/demo/post-trade-review"; link.textContent = "trade review"; empty.append(link, "."); }
            entriesElement.append(empty);
            return;
          }
          for (const entry of shownEntries) entriesElement.append(renderCard(entry));
        }
        for (const button of document.querySelectorAll(".filter")) button.addEventListener("click", () => { filter = button.dataset.filter || "ALL"; for (const current of document.querySelectorAll(".filter")) current.setAttribute("aria-pressed", String(current === button)); render(); });
        clearButton.addEventListener("click", () => { if (window.confirm("Clear every private journal entry and its reflections from this browser? This cannot be undone.") && writeJournal([])) { try { window.localStorage.removeItem(reflectionKey); } catch {} render(); } });
        render();
      })();
    </script>
  </body>
</html>`;
}
