// Prepara dist/ per Capacitor: Colophon è un'app statica senza bundler,
// quindi la "build web" copia in dist/ solo ciò che serve in produzione
// (niente docs/, sorgenti di servizio o file di repo).
// build.sh gira prima e timbra sw.js con l'impronta dei file.
import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";

const FILES = [
  "index.html",
  "sw.js",
  "manifest.webmanifest",
  "_headers",
  "robots.txt",
  "sitemap.xml",
  "hunspell.bundle.js",
  "app.css",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-192.png",
  "icon-maskable-512.png",
  "icon.svg",
  "apple-touch-icon.png",
  "shortcut-open.png",
  "shortcut-privacy.png",
  "shortcut-lang.png",
  "og-image.png"
];

const DIRS = ["lib", "dict", "fonts", ".well-known", "js"];

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });

for (const f of FILES) {
  if (!existsSync(f)) {
    console.error("::error::copy-web: file mancante: " + f);
    process.exit(1);
  }
  cpSync(f, "dist/" + f);
}

for (const d of DIRS) {
  if (!existsSync(d)) continue;
  cpSync(d, "dist/" + d, { recursive: true });
}

console.log("dist/ pronta: " + FILES.length + " file + " + DIRS.join(", "));
