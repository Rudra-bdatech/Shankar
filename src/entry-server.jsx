/**
 * Build-time renderer (used by scripts/prerender.mjs).
 *
 * Every page starts from the original shankark.com document in src/legacy/, so it keeps the exact markup, theme CSS
 * and scripts, and looks identical. React renders the page body: the original header, content and footer, plus
 * React components where the site has new content (the training funnel, About, 404). Only the funnel is interactive
 * React in the browser ("islands", see entry-client.jsx).
 */
import { renderToString } from "react-dom/server";
import { NOT_FOUND, ROUTES, jsonLd } from "./routes.jsx";
import { SITE, SITE_URL, abs } from "./site.js";
import { legacyHtml, splitDocument, topLevelElements } from "./legacy/document.js";
import LegacyPage from "./legacy/LegacyPage.jsx";
import About, { NotFound } from "./pages/About.jsx";
import FreeTraining from "./funnel/FreeTraining.jsx";
import ThankYou from "./funnel/ThankYou.jsx";

export { NOT_FOUND, ROUTES, SITE, SITE_URL, abs };

const ISLANDS = { "free-training": FreeTraining, "thank-you": ThankYou };
const BODIES = { about: About, "not-found": NotFound };

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Markdown copy of a page, as served for Accept: text/markdown. */
export const markdownPath = (path) => (path === "/" ? "/index.md" : path + ".md");

/**
 * Text for pages whose visible content is only an embed (booking calendar, Google Sheet/Doc). It uses the theme's
 * screen-reader-text class: read by screen readers and agents, invisible on screen, so the page looks unchanged.
 */
const READER_TEXT = {
  "/call": `<h1>Book a Consultation Call with ${SITE.name}</h1><p>Pick a date and time in the booking calendar on this page for a consultation call with ${SITE.name}, ${SITE.role} (SEBI RIA no. ${SITE.sebiRia}). On the call Shankar will understand your financial situation, goals and comfort with risk, and explain how his financial planning service and flat fee work. If no slot suits you, call or WhatsApp ${SITE.phone} or email ${SITE.email}.</p>`,
  "/status-report": `<p>SEBI requires every Registered Investment Adviser to publish the status of complaints on its website. The report on this page, for ${SITE.name} (SEBI RIA no. ${SITE.sebiRia}), is updated every month. It shows the complaints brought forward from the previous month, received, resolved and pending, by source (investors, SEBI SCORES and others), and a month-by-month trend for the last twelve months. To raise a complaint, contact ${SITE.email}; if it is not resolved, use SEBI SCORES (scores.sebi.gov.in) or SMART ODR (smartodr.in).</p>`,
  "/grievance-escalation": `<p>If you have a grievance about the investment advisory service of ${SITE.name} (SEBI RIA no. ${SITE.sebiRia}), first raise it directly by email at ${SITE.email} or by phone on ${SITE.phone}. The escalation matrix on this page gives the adviser's registration details and address, the SEBI regional office to contact, and the grievance redressal mechanism, including the dedicated channels for accessibility-related complaints. If your grievance is not resolved, lodge a complaint on SEBI SCORES (scores.sebi.gov.in) and then use SMART ODR (smartodr.in).</p>`,
};

// ---------------------------------------------------------------------------------- head

function seoTags(route) {
  const url = abs(route.path);
  const image = abs("/wp-content/uploads/2023/10/Shankar-K-2.png");
  return [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    route.keywords ? `<meta name="keywords" content="${esc(route.keywords)}" />` : "",
    `<meta name="robots" content="${route.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"}" />`,
    route.notFound ? "" : `<link rel="canonical" href="${url}" />`,
    route.notFound ? "" : `<link rel="alternate" type="text/markdown" href="${markdownPath(route.path)}" title="Markdown version" />`,
    `<link rel="sitemap" type="application/xml" href="/sitemap.xml" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:site_name" content="${esc(SITE.name)}" />`,
    `<meta property="og:type" content="${route.path === "/" ? "website" : "article"}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    route.notFound ? "" : `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="600" />`,
    `<meta property="og:image:height" content="884" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd(route)).replace(/</g, "\\u003c")}</script>`,
  ]
    .filter(Boolean)
    .map((t) => "\t" + t)
    .join("\n");
}

/** Replace WordPress/Yoast SEO tags with this page's own, and swap the old funnel assets for the Vite bundle. */
function rewriteHead(head, route) {
  let h = head
    .replace(/[ \t]*<!-- This site is optimized with the Yoast[\s\S]*?<!-- \/ Yoast SEO plugin\. -->\n?/, "")
    .replace(/[ \t]*<meta name=['"]robots['"][^>]*>\n?/g, "")
    .replace(/[ \t]*<meta name=['"]description['"][^>]*>\n?/g, "")
    .replace(/[ \t]*<title>[\s\S]*?<\/title>\n?/g, "")
    .replace(/[ \t]*<link rel=["']canonical["'][^>]*>\n?/g, "")
    .replace(/[ \t]*<meta (?:property|name)=["'](?:og|article|twitter):[^>]*>\n?/g, "")
    .replace(/[ \t]*<script type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\n?/g, "")
    .replace(/[ \t]*<link[^>]*id="sk-funnel-css"[^>]*>\n?/g, "");
  h = h.replace(/(<meta name="viewport"[^>]*>)/, `$1\n${seoTags(route)}`);
  if (route.island) h = h.replace("</head>", "<!--vite-assets-->\n</head>");
  return h;
}

const stripOldFunnelScripts = (html) =>
  html
    .replace(/[ \t]*<script src="https:\/\/player\.vimeo\.com\/api\/player\.js"><\/script>\n?/g, "")
    .replace(/[ \t]*<script src="(?:\.\.\/)*assets\/funnel\/[^"]+"><\/script>\n?/g, "");

// ---------------------------------------------------------------------------------- body

function contentReplacements(route, sections) {
  const replace = {};
  let prefix;
  let islandHtml;
  const byId = (id) => sections.find((s) => /\bid="([^"]+)"/.exec(s.attrs)?.[1] === id);

  if (route.island) {
    const Island = ISLANDS[route.island];
    const island = `<div data-island="${route.island}">${renderToString(<Island />)}</div>`;
    replace.content = byId("content").inner.replace(/(<main id="main"[^>]*>)[\s\S]*?(<\/main>)/, `$1${island}$2`);
    islandHtml = island;
  }

  if (route.body) {
    const Body = BODIES[route.body];
    const content = byId("content").inner;
    replace.content = content
      .replace(/(<h1 class="entry-title"[^>]*>)[\s\S]*?(<\/h1>)/, `$1${esc(route.heading)}$2`)
      .replace(
        /(<div class="entry-content clear"\s+itemprop="text">)[\s\S]*?(<\/div><!-- \.entry-content \.clear -->)/,
        `$1\n${renderToString(<Body />)}\n$2`
      );
  }

  if (READER_TEXT[route.path]) {
    const content = replace.content ?? byId("content")?.inner;
    if (content === undefined) prefix = READER_TEXT[route.path];
    else replace.content = `<div class="screen-reader-text">${READER_TEXT[route.path]}</div>${content}`;
  }
  return { replace, prefix, islandHtml };
}

/** Full HTML document for a route, plus the HTML of its main content (for the Markdown copy). */
export function render(route) {
  const { before, inner, after } = splitDocument(legacyHtml(route.legacy));
  const sections = topLevelElements(inner);
  const { replace, prefix, islandHtml } = contentReplacements(route, sections);

  const headEnd = before.indexOf("</head>") + "</head>".length;
  const head = rewriteHead(before.slice(0, headEnd), route);
  const body = renderToString(<LegacyPage sections={sections} replace={replace} prefix={prefix} />);
  const tail = route.island ? stripOldFunnelScripts(after) : after;

  const section = sections.find((s) => s.attrs.includes(`id="content"`));
  const main = islandHtml ?? replace.content ?? section?.inner ?? (prefix ?? "") + sections.map((s) => s.inner).join("\n");

  return { doc: head + before.slice(headEnd) + body + tail, main };
}
