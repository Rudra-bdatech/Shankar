/**
 * Turns the client build (dist/) into a fully prerendered site, so every page's content is in the raw HTML:
 *   dist/<page>/index.html  - static HTML for every route (original page markup; funnel islands hydrated by React)
 *   dist/404.html           - not-found page (served with status 404)
 *   dist/<page>.md          - Markdown copy of every page (also served for Accept: text/markdown)
 *   dist/sitemap.xml, dist/robots.txt, dist/llms.txt
 *   src/generated/agent-pages.js - the Markdown copies, bundled into middleware.js for content negotiation
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import TurndownService from "turndown";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssr = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.js")).href);
const { render, ROUTES, NOT_FOUND, SITE, SITE_URL, abs, markdownPath } = ssr;

// Script/style tags Vite emitted for the client entry: injected only on pages with React islands.
const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
const viteAssets = (template.match(/<(?:script|link)\b[^>]*\/assets\/[^>]*>(?:<\/script>)?/g) || []).join("\n");
const today = new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------------ Markdown

const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
turndown.remove(["script", "style", "iframe", "svg", "button", "noscript", "form", "dialog"]);
turndown.addRule("absoluteLinks", {
  filter: (node) => node.nodeName === "A" && node.getAttribute("href"),
  replacement: (content, node) => {
    const text = content.trim();
    if (!text) return "";
    const href = node.getAttribute("href");
    const url = href.startsWith("/") ? SITE_URL + href : href;
    return `[${text}](${url})`;
  },
});
turndown.addRule("absoluteImages", {
  filter: "img",
  replacement: (_content, node) => {
    const alt = (node.getAttribute("alt") || "").trim();
    if (!alt) return "";
    const src = node.getAttribute("src") || "";
    return `![${alt}](${src.startsWith("/") ? SITE_URL + src : src})`;
  },
});
turndown.addRule("tables", {
  filter: "table",
  replacement: (_content, node) => {
    const rows = Array.from(node.getElementsByTagName("tr")).map((tr) =>
      Array.from(tr.childNodes)
        .filter((c) => c.nodeType === 1)
        .map((c) => c.textContent.trim().replace(/\|/g, "\\|"))
    );
    if (!rows.length) return "";
    const cols = rows[0].length;
    const caption = node.getElementsByTagName("caption")[0]?.textContent.trim();
    const header = caption ? [caption, ...Array(cols - 1).fill("")] : rows.shift();
    const line = (r) => "| " + r.join(" | ") + " |";
    return "\n\n" + [line(header), line(Array(cols).fill("---")), ...rows.map(line)].join("\n") + "\n\n";
  },
});
turndown.addRule("details", {
  filter: "summary",
  replacement: (content) => "\n\n" + content.trim() + "\n\n",
});

/** Markdown for a page's main content, with a short front matter block. */
function toMarkdown(route, html) {
  const body = turndown
    .turndown(html)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const meta = [
    "---",
    `title: ${JSON.stringify(route.title)}`,
    `description: ${JSON.stringify(route.description)}`,
    route.notFound ? null : `url: ${abs(route.path)}`,
    `site: ${SITE.name}, ${SITE.role} (SEBI RIA ${SITE.sebiRia})`,
    "---",
  ].filter(Boolean);
  const footer = [
    "",
    "---",
    "",
    `Contact: ${SITE.phone} (call or WhatsApp), ${SITE.email}. Book a call: ${abs("/call")}.`,
    `All pages: ${abs("/llms.txt")}`,
  ];
  return [...meta, "", body, ...footer].join("\n") + "\n";
}

// ---------------------------------------------------------------------- HTML

async function writeFile(rel, content) {
  const file = path.join(dist, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

const pageHtml = (route) => {
  const { doc, main } = render(route);
  return { app: main, doc: doc.replace("<!--vite-assets-->", viteAssets) };
};

const markdown = {};
for (const route of ROUTES) {
  const { app, doc } = pageHtml(route);
  await writeFile(route.path === "/" ? "index.html" : `${route.path.slice(1)}/index.html`, doc);
  const md = toMarkdown(route, app);
  markdown[route.path] = md;
  await writeFile(markdownPath(route.path).slice(1), md);
}

{
  const { doc } = pageHtml(NOT_FOUND);
  await writeFile("404.html", doc);
  markdown.__404 = [
    "---",
    'title: "Page not found"',
    "---",
    "",
    "# Page not found (404)",
    "",
    `There is no page at this address on ${SITE_URL.replace(/^https?:\/\//, "")}. It may have moved or never existed.`,
    "",
    `- Every page, with a one-line summary: [llms.txt](${abs("/llms.txt")})`,
    `- XML sitemap: [sitemap.xml](${abs("/sitemap.xml")})`,
    `- Home page: [${SITE.name}, ${SITE.role}](${abs("/")})`,
    "",
  ].join("\n");
}

// ------------------------------------------------------------ agent files

const indexable = ROUTES.filter((r) => !r.noindex);

await writeFile(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    indexable
      .map(
        (r) =>
          `  <url>\n    <loc>${abs(r.path)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${r.priority || "0.5"}</priority>\n  </url>`
      )
      .join("\n") +
    "\n</urlset>\n"
);

await writeFile(
  "robots.txt",
  ["User-agent: *", "Allow: /", "Disallow: /thank-you-call", "", `Sitemap: ${abs("/sitemap.xml")}`, ""].join("\n")
);

const group = (paths) => indexable.filter((r) => paths.includes(r.path));
const llmsLine = (r) => `- [${r.label}](${abs(markdownPath(r.path))}): ${r.description}`;
await writeFile(
  "llms.txt",
  [
    `# ${SITE.name}, ${SITE.role}`,
    "",
    `> ${SITE.description}`,
    "",
    `Every page is available as Markdown: add .md to the page path (the home page is /index.md), or request the page with the header \`Accept: text/markdown\`.`,
    "",
    "Key facts:",
    `- SEBI Registered Investment Adviser, registration no. ${SITE.sebiRia}; BSE enrolment no. ${SITE.bseEnrolment}; registration type ${SITE.registrationType}`,
    `- Fees: ${"Rs. " + SITE.fee.firstYear.toLocaleString("en-IN")} for the first year of ongoing support, then ${"Rs. " + SITE.fee.renewal.toLocaleString("en-IN")} a year; not linked to income or assets`,
    `- Location: ${SITE.address.display}, India`,
    `- Contact: ${SITE.phone} (call or WhatsApp), ${SITE.email}`,
    `- Book a consultation: ${abs("/call")}`,
    "",
    "## Main pages",
    "",
    ...group(["/", "/about", "/services", "/contact", "/call"]).map(llmsLine),
    "",
    "## Regulatory disclosures",
    "",
    ...group(["/sebi-disclosures", "/status-report", "/grievance-escalation", "/privacy-policy"]).map(llmsLine),
    "",
    "## Optional",
    "",
    ...group(["/media", "/testimonials", "/free-training"]).map(llmsLine),
    "",
  ].join("\n")
);

// --------------------------------------------- Markdown for the middleware

const generated = path.join(root, "src", "generated", "agent-pages.js");
await fs.mkdir(path.dirname(generated), { recursive: true });
await fs.writeFile(
  generated,
  "// Generated by scripts/prerender.mjs: Markdown copies of every page, served by middleware.js.\n" +
    "// Do not edit by hand; run `npm run build`.\n" +
    `export default ${JSON.stringify(markdown, null, 2)};\n`
);

await fs.rm(path.join(root, "dist-ssr"), { recursive: true, force: true });
console.log(`Prerendered ${ROUTES.length} pages + 404, Markdown copies, sitemap.xml, robots.txt, llms.txt`);
