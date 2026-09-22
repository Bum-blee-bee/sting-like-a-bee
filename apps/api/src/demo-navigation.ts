type KeldavoDemoNavigationSection = "GUIDE" | "EVIDENCE" | "REVIEW" | "JOURNAL";

/**
 * Keeps every human-facing demo surface inside one navigable Keldavo product
 * shell. It is deliberately applied only to /demo HTML responses: JSON and
 * machine-readable endpoints remain untouched.
 */
export function addKeldavoDemoNavigation(input: {
  readonly html: string;
  readonly requestUrl: string;
}): string {
  const section = sectionForRequest(input.requestUrl);
  const withStyles = input.html.replace(
    "</head>",
    `<link rel="icon" href="/assets/keldavo-favicon.ico" sizes="any" /><style>${demoNavigationStyles()}</style></head>`,
  );
  return withStyles.replace(
    /<body(?:\s[^>]*)?>/u,
    (bodyTag) => `${bodyTag}${demoNavigation(section)}`,
  );
}

function sectionForRequest(requestUrl: string): KeldavoDemoNavigationSection {
  const pathname = new URL(requestUrl, "https://keldavo.local").pathname;
  if (pathname === "/demo/coinmarketcap-hackathon") return "GUIDE";
  if (pathname === "/demo/post-trade-review/journal") return "JOURNAL";
  if (pathname.startsWith("/demo/post-trade-review")) return "REVIEW";
  return "EVIDENCE";
}

function demoNavigation(current: KeldavoDemoNavigationSection): string {
  return `<nav class="keldavo-demo-nav" aria-label="Keldavo demo navigation">
    <a class="keldavo-demo-brand" href="/demo/coinmarketcap-hackathon" aria-label="Keldavo Journal overview">
      <img src="/assets/keldavo-k-emerald.png" width="28" height="28" alt="" />
      <span class="keldavo-demo-brand-copy">
        <strong>Keldavo Journal</strong>
        <small>Post-trade review</small>
      </span>
    </a>
    <div class="keldavo-demo-links">
      ${demoNavigationLink({ href: "/demo/coinmarketcap-hackathon", label: "Overview", current, section: "GUIDE" })}
      ${demoNavigationLink({ href: "/demo/evidence-canvas", label: "Evidence Canvas", current, section: "EVIDENCE" })}
      ${demoNavigationLink({ href: "/demo/post-trade-review", label: "Trade review", current, section: "REVIEW" })}
      ${demoNavigationLink({ href: "/demo/post-trade-review/journal", label: "Private journal", current, section: "JOURNAL" })}
    </div>
  </nav>`;
}

function demoNavigationLink(input: {
  readonly href: string;
  readonly label: string;
  readonly current: KeldavoDemoNavigationSection;
  readonly section: KeldavoDemoNavigationSection;
}): string {
  return `<a href="${input.href}"${input.current === input.section ? ' aria-current="page"' : ""}>${input.label}</a>`;
}

function demoNavigationStyles(): string {
  return `
    .keldavo-demo-nav { position: sticky; z-index: 50; top: 12px; display: flex; width: min(1180px, calc(100% - 32px)); min-height: 58px; align-items: center; justify-content: space-between; gap: 18px; margin: 16px auto 0; padding: 9px 11px 9px 14px; border: 1px solid rgba(38, 163, 109, .68); border-radius: 16px; background: rgba(2, 4, 3, .9); box-shadow: 0 14px 38px rgba(0, 0, 0, .38); backdrop-filter: blur(18px); }
    .keldavo-demo-brand { display: inline-flex; align-items: center; gap: 10px; color: #e9fff3; text-decoration: none; }
    .keldavo-demo-brand img { display: block; width: 28px; height: 28px; border-radius: 7px; object-fit: cover; }
    .keldavo-demo-brand-copy { display: grid; gap: 1px; line-height: 1; }
    .keldavo-demo-brand-copy strong { color: #e9fff3; font-size: 14px; font-weight: 850; letter-spacing: -.025em; }
    .keldavo-demo-brand-copy small { color: #59d49a; font-size: 8px; font-weight: 800; letter-spacing: .12em; line-height: 1.2; text-transform: uppercase; }
    .keldavo-demo-links { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
    .keldavo-demo-links a { display: inline-flex; min-height: 38px; align-items: center; justify-content: center; border-radius: 9px; padding: 0 11px; color: #b7c9bf; font-size: 13px; font-weight: 760; text-decoration: none; white-space: nowrap; }
    .keldavo-demo-links a:hover { background: rgba(22, 78, 54, .5); color: #effff7; }
    .keldavo-demo-links a[aria-current="page"] { border: 1px solid rgba(42, 185, 121, .62); background: rgba(22, 103, 67, .38); color: #9ef2c5; }
    :focus-visible { outline: 2px solid #8cecbc; outline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; } }
    @media (max-width: 760px) { .keldavo-demo-nav { position: relative; top: auto; width: min(calc(100% - 24px), 1180px); align-items: flex-start; flex-direction: column; gap: 6px; padding: 12px; } .keldavo-demo-links { display:grid; width:100%; grid-template-columns:repeat(2,minmax(0,1fr)); justify-content:stretch; overflow:visible; } .keldavo-demo-links a { min-width:0; padding:7px 8px; text-align:center; white-space:normal; } }
  `;
}
