/**
 * Browser-local reader for a review snapshot explicitly saved to the private
 * journal. The server never receives the snapshot or serves it from storage.
 */
export function renderPostTradeSavedReviewPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Keldavo · Saved review</title>
    <style>
      :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      body { min-width: 320px; margin: 0; background: #030504; color: #edfff8; }
      main { width: min(720px, calc(100% - 32px)); margin: 0 auto; padding: 72px 0; }
      .notice { padding: 20px; border: 1px solid #236c50; border-radius: 15px; background: #07110c; }
      h1 { margin: 0 0 10px; font-size: 28px; letter-spacing: -.04em; }
      p { margin: 0; color: #b6d5c4; line-height: 1.55; }
      a { display: inline-flex; min-height: 42px; align-items: center; margin-top: 16px; border: 1px solid #2b7556; border-radius: 10px; padding: 0 13px; color: #dcf8e9; font-weight: 800; text-decoration: none; }
      a:hover { background: #0d3b26; }
    </style>
  </head>
  <body>
    <main><section class="notice"><h1>Opening saved review…</h1><p>This review remains private to this browser.</p></section></main>
    <script>
      (() => {
        const journalKey = "keldavo.post-trade-review.private-journal.v1";
        const journalUrl = "/demo/post-trade-review/journal";
        const reviewId = new URLSearchParams(window.location.search).get("reviewId");
        function unavailable(message) {
          document.body.innerHTML = '<main><section class="notice"><h1>Saved review unavailable</h1><p>' + message + '</p><a href="' + journalUrl + '">Back to private journal</a></section></main>';
        }
        if (reviewId === null || reviewId.length === 0 || reviewId.length > 240) {
          unavailable("Choose a review from the private journal.");
          return;
        }
        let entries;
        try {
          const parsed = JSON.parse(window.localStorage.getItem(journalKey) || "[]");
          entries = Array.isArray(parsed) ? parsed : [];
        } catch {
          unavailable("This browser could not read its private journal.");
          return;
        }
        const entry = entries.find((candidate) => candidate && candidate.reviewId === reviewId);
        const snapshot = typeof entry?.reviewSnapshot === "string" ? entry.reviewSnapshot : "";
        if (snapshot.length === 0 || snapshot.length > 1_000_000) {
          unavailable("This earlier entry has no saved review yet. Choose Modify to rebuild it, then update the private journal.");
          return;
        }
        const savedDocument = new DOMParser().parseFromString(snapshot, "text/html");
        for (const element of savedDocument.querySelectorAll("script, iframe, object, embed, base, form, input, button, textarea, select, option, audio, video, source, track, math, svg foreignObject, svg animate, svg animateMotion, svg animateTransform, svg set, meta[http-equiv], link, .review-actions, .reflection-actions")) element.remove();
        for (const element of savedDocument.querySelectorAll("*")) {
          for (const attribute of [...element.attributes]) {
            const name = attribute.name.toLowerCase();
            if (name.startsWith("on") || name === "src" || name === "srcdoc" || name === "formaction" || name === "action" || name === "poster" || name === "data" || name === "background" || name === "xlink:href") {
              element.removeAttribute(attribute.name);
              continue;
            }
            if (name === "style" && /(?:url|expression)\\s*\\(/i.test(attribute.value)) {
              element.removeAttribute(attribute.name);
              continue;
            }
            if (name === "href") {
              try {
                const url = new URL(attribute.value, window.location.origin);
                if (url.origin !== window.location.origin || !url.pathname.startsWith("/demo/")) element.removeAttribute(attribute.name);
              } catch {
                element.removeAttribute(attribute.name);
              }
            }
          }
        }
        const main = savedDocument.querySelector("main");
        if (main !== null) {
          const notice = savedDocument.createElement("p");
          notice.textContent = "Saved local copy · static review from this browser";
          notice.setAttribute("style", "margin:0 0 18px;padding:10px 12px;border:1px solid #2b7556;border-radius:10px;background:#08170f;color:#aeeac9;font:700 13px/1.4 Inter,ui-sans-serif,system-ui,sans-serif;");
          main.prepend(notice);
        }
        document.documentElement.lang = savedDocument.documentElement.lang || "en";
        document.head.replaceChildren(...[...savedDocument.head.childNodes].map((node) => document.importNode(node, true)));
        document.body.replaceChildren(...[...savedDocument.body.childNodes].map((node) => document.importNode(node, true)));
      })();
    </script>
  </body>
</html>`;
}
