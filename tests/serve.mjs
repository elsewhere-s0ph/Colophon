// Server statico zero-dipendenze per i test E2E: serve dist/ su 127.0.0.1:4173.
// Niente dipendenze e niente download in CI (a differenza di npx serve):
// il testo gira sullo stesso dist/ prodotto da build.sh + copy-web.mjs.
import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = join(process.cwd(), "dist");
const PORT = 4173;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".dic": "text/plain; charset=utf-8",
  ".aff": "text/plain; charset=utf-8",
  ".epub": "application/epub+zip",
};

const server = http.createServer(function (req, res) {
  let p = decodeURIComponent(new URL(req.url, "http://x/").pathname);
  if (p === "/" || p === "") p = "/index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || !statSync(f).isFile()) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found: " + p);
    return;
  }
  res.writeHead(200, {
    "content-type": MIME[extname(f).toLowerCase()] || "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(f).pipe(res);
});

server.listen(PORT, "127.0.0.1", function () {
  console.log("serving dist/ on http://127.0.0.1:" + PORT);
});
