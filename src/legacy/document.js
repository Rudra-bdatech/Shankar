/**
 * The original shankark.com pages (WordPress: Astra + Elementor), kept byte-for-byte so the site looks identical.
 * These helpers split a page into the parts React renders and fix paths for a static host.
 * Used at build time only (prerender).
 */
const files = import.meta.glob("./*.html", { query: "?raw", import: "default", eager: true });

export function legacyHtml(name) {
  const html = files[`./${name}.html`];
  if (!html) throw new Error(`No legacy page "${name}"`);
  return absolutize(html);
}

/** Relative WordPress paths ("../wp-content/...", "services/index.html") -> root-absolute clean paths. */
export function absolutize(html) {
  return (
    html
      // Assets, in attributes, srcset lists, url() and inline JSON (escaped slashes).
      .replace(/(^|["'(\s,=])(?:\.\.\/)*(wp-content|wp-includes)\//g, "$1/$2/")
      .replace(/(["'])(?:\.\.\\\/)*(wp-content|wp-includes)\\\//g, "$1\\/$2\\/")
      // Page links.
      .replace(/href="(?:\.\.\/)*index\.html(#[^"]*)?"/g, 'href="/$1"')
      .replace(/href="(?:\.\.\/)*([a-z0-9-]+)\/index\.html(#[^"]*)?"/g, 'href="/$1$2"')
      .replace(/(content|href)="(?:\.\.\/)*index\.html"/g, '$1="/"')
      // A broken link on the live site's footer ("https:/privacy-policy/").
      .replace(/href="https:\/privacy-policy\/"/g, 'href="/privacy-policy"')
  );
}

const PAGE_OPEN = /<div\s+class="hfeed site" id="page">/;
const PAGE_CLOSE = "</div><!-- #page -->";

const CANVAS_OPEN = /<div data-elementor-type="wp-page"/;
const CANVAS_CLOSE = /\s*<script type="speculationrules">/;

/**
 * Split a document into: everything before the page's visible markup, that markup, and the rest.
 * Theme pages wrap it in <div id="page">; Elementor "canvas" pages (/call) have no wrapper, so the markup is the
 * Elementor container up to WordPress's footer scripts.
 */
export function splitDocument(html) {
  const m = html.match(PAGE_OPEN);
  if (m) {
    const end = html.lastIndexOf(PAGE_CLOSE);
    const start = m.index + m[0].length;
    return { before: html.slice(0, start), inner: html.slice(start, end), after: html.slice(end) };
  }
  const c = html.match(CANVAS_OPEN);
  const close = c && html.slice(c.index).match(CANVAS_CLOSE);
  if (!close) throw new Error("Page markup not found");
  const end = c.index + close.index;
  return { before: html.slice(0, c.index), inner: html.slice(c.index, end), after: html.slice(end) };
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** Top-level elements of an HTML fragment: [{ tag, attrs, inner }]. Whitespace and comments between them are dropped. */
export function topLevelElements(fragment) {
  const out = [];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let depth = 0;
  let current = null;
  let m;
  while ((m = re.exec(fragment))) {
    if (m[0].startsWith("<!--")) continue;
    const [all, closing, rawTag, rest] = m;
    const tag = rawTag.toLowerCase();
    if (!closing && (tag === "script" || tag === "style")) {
      const close = fragment.toLowerCase().indexOf(`</${tag}>`, re.lastIndex);
      if (depth === 0) throw new Error(`Unexpected top-level <${tag}>`);
      re.lastIndex = close + tag.length + 3;
      continue;
    }
    if (closing) {
      depth--;
      if (depth === 0 && current) {
        current.inner = fragment.slice(current.innerStart, m.index);
        delete current.innerStart;
        out.push(current);
        current = null;
      }
      continue;
    }
    const selfClosing = VOID.has(tag) || /\/\s*$/.test(rest);
    if (depth === 0) {
      current = { tag, attrs: rest.replace(/\/\s*$/, ""), innerStart: m.index + all.length };
      if (selfClosing) {
        current.inner = "";
        delete current.innerStart;
        out.push(current);
        current = null;
        continue;
      }
    }
    if (!selfClosing) depth++;
  }
  if (depth !== 0) throw new Error("Unbalanced markup in page");
  return out;
}

const ENTITIES = { "&amp;": "&", "&quot;": '"', "&#039;": "'", "&#39;": "'", "&lt;": "<", "&gt;": ">" };
const decode = (s) => s.replace(/&(amp|quot|#0?39|lt|gt);/g, (e) => ENTITIES[e] ?? e);
const RENAME = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  itemprop: "itemProp",
  itemtype: "itemType",
  itemid: "itemID",
  itemscope: "itemScope",
};
const BOOLEAN = new Set(["itemScope", "hidden"]);

function styleObject(css) {
  const out = {};
  for (const decl of css.split(";")) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    const value = decl.slice(i + 1).trim();
    if (!prop) continue;
    out[prop.startsWith("--") ? prop : prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
  }
  return out;
}

/** Attribute string -> React props. */
export function attrsToProps(attrs) {
  const props = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(attrs))) {
    const name = m[1];
    const value = m[2] ?? m[3] ?? m[4];
    const key = RENAME[name.toLowerCase()] || name;
    if (key === "style") props.style = styleObject(decode(value || ""));
    else if (BOOLEAN.has(key)) props[key] = true;
    else props[key] = value === undefined ? "" : decode(value);
  }
  return props;
}
