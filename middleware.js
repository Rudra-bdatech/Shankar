/**
 * Vercel Routing Middleware: Markdown content negotiation for AI agents.
 *
 * A request whose Accept header asks for text/markdown gets the page's Markdown copy
 * (Content-Type: text/markdown, Vary: Accept), and a Markdown 404 body when the page doesn't exist.
 * Every other request continues to the static HTML, also marked Vary: Accept so caches keep both apart.
 */
import { next } from "@vercel/functions/middleware";
import pages from "./src/generated/agent-pages.js";

export const config = {
  // Page paths only: skip built assets and any path with a file extension.
  matcher: ["/((?!assets/|images/|docs/|_vercel/)(?!.*\\.[A-Za-z0-9]+$).*)"],
};

/** True when the client prefers Markdown over HTML. */
export function wantsMarkdown(accept) {
  if (!accept) return false;
  const q = (type) => {
    for (const part of accept.split(",")) {
      const [name, ...params] = part.trim().split(";");
      if (name.trim().toLowerCase() !== type) continue;
      const qp = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return qp ? Number(qp.slice(2)) || 0 : 1;
    }
    return -1;
  };
  const md = q("text/markdown");
  return md > 0 && md >= q("text/html");
}

export function pathKey(pathname) {
  let p = pathname.replace(/\/index\.html?$/, "/").replace(/\.html?$/, "");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

const MARKDOWN_HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
  "Cache-Control": "public, max-age=0, must-revalidate",
};

export default function middleware(request) {
  if (!wantsMarkdown(request.headers.get("accept"))) {
    return next({ headers: { Vary: "Accept" } });
  }
  const key = pathKey(new URL(request.url).pathname);
  const body = Object.prototype.hasOwnProperty.call(pages, key) && key !== "__404" ? pages[key] : null;
  if (body !== null) {
    // Point search engines at the HTML page as the canonical copy.
    const canonical = new URL(key, request.url).href;
    return new Response(body, { status: 200, headers: { ...MARKDOWN_HEADERS, Link: `<${canonical}>; rel="canonical"` } });
  }
  return new Response(pages.__404, { status: 404, headers: MARKDOWN_HEADERS });
}
