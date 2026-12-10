/** Server entry used only at build time by scripts/prerender.mjs. */
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import { NOT_FOUND, ROUTES, jsonLd } from "./routes.jsx";
import { SITE, SITE_URL, abs } from "./site.js";

export { NOT_FOUND, ROUTES, SITE, SITE_URL, abs };

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Markdown copy of a page, as served for Accept: text/markdown. */
export const markdownPath = (path) => (path === "/" ? "/index.md" : path + ".md");

function head(route) {
  const url = abs(route.path);
  const image = abs("/images/shankar-hero.png");
  const tags = [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    route.keywords ? `<meta name="keywords" content="${esc(route.keywords)}" />` : "",
    `<meta name="robots" content="${route.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}" />`,
    route.notFound ? "" : `<link rel="canonical" href="${url}" />`,
    route.notFound ? "" : `<link rel="alternate" type="text/markdown" href="${markdownPath(route.path)}" title="Markdown version" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:site_name" content="${esc(SITE.name)}" />`,
    `<meta property="og:type" content="${route.path === "/" ? "website" : "article"}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    route.notFound ? "" : `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="600" />`,
    `<meta property="og:image:height" content="884" />`,
    `<meta property="og:image:alt" content="${esc(SITE.name)}, ${esc(SITE.role)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    route.funnel && route.path === "/free-training"
      ? `<link rel="preconnect" href="https://player.vimeo.com" /><link rel="preconnect" href="https://i.vimeocdn.com" />`
      : "",
    `<script type="application/ld+json">${JSON.stringify(jsonLd(route)).replace(/</g, "\\u003c")}</script>`,
  ];
  return tags.filter(Boolean).join("\n    ");
}

export function render(route) {
  return { html: renderToString(<App route={route} />), head: head(route) };
}
