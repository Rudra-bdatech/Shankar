/**
 * Local preview of the built site (`npm run preview`), behaving like the Vercel deployment:
 * clean URLs, 404.html with status 404, and Markdown negotiation through the same middleware.js.
 */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import middleware from "../middleware.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const port = Number(process.env.PORT) || 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".pdf": "application/pdf",
};

async function readFirst(candidates) {
  for (const rel of candidates) {
    const file = path.join(dist, rel);
    if (!file.startsWith(dist)) continue;
    try {
      const stat = await fs.stat(file);
      if (stat.isFile()) return { file, body: await fs.readFile(file) };
    } catch {
      /* try the next one */
    }
  }
  return null;
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const pathname = decodeURIComponent(url.pathname);
    const hasExt = /\.[A-Za-z0-9]+$/.test(pathname);

    if (!hasExt) {
      const r = await middleware(new Request(url, { headers: req.headers }));
      if (!r.headers.get("x-middleware-next")) {
        res.writeHead(r.status, Object.fromEntries(r.headers));
        res.end(await r.text());
        return;
      }
    }

    const clean = pathname.replace(/\/+$/, "") || "/";
    const found = await readFirst(
      hasExt ? [pathname] : clean === "/" ? ["index.html"] : [`${clean}/index.html`, `${clean}.html`]
    );
    const headers = { Vary: "Accept" };
    if (found) {
      res.writeHead(200, { ...headers, "Content-Type": TYPES[path.extname(found.file)] || "application/octet-stream" });
      res.end(found.body);
    } else {
      res.writeHead(404, { ...headers, "Content-Type": TYPES[".html"] });
      res.end(await fs.readFile(path.join(dist, "404.html")));
    }
  })
  .listen(port, "127.0.0.1", () => console.log(`Preview: http://localhost:${port}`));
