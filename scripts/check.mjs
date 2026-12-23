#!/usr/bin/env node
// Controlli strutturali della PWA Colophon, da eseguire DOPO npm run build
// (verifica anche dist/). Zero dipendenze. Exit 1 se c'è almeno un FAIL.
// Struttura in gruppi: file sorgente, package.json, manifest, index.html,
// service worker, moduli ES, SEO, dist/, residui obsoleti.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";

const SITE = "https://colophon-editor.pages.dev";
let okCount = 0, failCount = 0;
function ok(m) { okCount++; console.log("OK   " + m); }
function fail(m) { failCount++; console.log("FAIL " + m); }
function check(cond, m) { cond ? ok(m) : fail(m); }
const read = p => (existsSync(p) ? readFileSync(p, "utf8") : "");

// 1. File sorgente
console.log("— File sorgente —");
const SRC = [
  "index.html", "sw.js", "manifest.webmanifest", "_headers", "robots.txt", "sitemap.xml",
  "build.sh", "hunspell.bundle.js", "app.css",
  "apple-touch-icon.png", "icon.svg", "icon-192.png", "icon-512.png",
  "icon-maskable-192.png", "icon-maskable-512.png",
  "shortcut-open.png", "shortcut-privacy.png", "shortcut-lang.png",
  "og-image.png",
  "lib/jszip.min.js", "fonts/roboto-flex.woff2",
  "dict/it.aff", "dict/it.dic", "dict/en.aff", "dict/en.dic"
];
for (const f of SRC) check(existsSync(f), "file sorgente " + f);

// 2. package.json
console.log("— package.json —");
let pkg = {};
try { pkg = JSON.parse(read("package.json")); } catch { /* mancante o corrotto */ }
check(/^\d+\.\d+\.\d+$/.test(pkg.version || ""), "versione semver (bump.yml la bumpa)");
check(pkg.type === "module", "type: module");
check(!!pkg.scripts?.build, "scripts.build presente");

// 3. manifest.webmanifest
console.log("— manifest —");
let man = {};
try { man = JSON.parse(read("manifest.webmanifest")); } catch { /* corrotto */ }
check(man.id === SITE + "/", "manifest id permanente (" + SITE + "/)");
check(!!man.name && !!man.short_name, "manifest name e short_name");
check(!!man.start_url && !!man.scope, "manifest start_url e scope");
check(man.display === "standalone", "manifest display standalone");
for (const ic of man.icons || []) check(existsSync(ic.src), "icona manifest " + ic.src);
for (const fh of man.file_handlers || []) {
  const action = (fh.action || "").replace(/^\.\//, "");
  check(existsSync(action), "file_handler action " + fh.action);
  check(Object.keys(fh.accept || {}).includes("application/epub+zip"), "file_handler MIME application/epub+zip");
}
for (const sc of man.shortcuts || []) {
  const url = (sc.url || "").split("?")[0].replace(/^\.\//, "");
  check(existsSync(url), "shortcut \"" + sc.name + "\" → " + url);
  for (const i of sc.icons || []) check(existsSync(i.src), "icona shortcut " + i.src);
}

// 4. index.html
console.log("— index.html —");
const html = read("index.html");
check(/<html[^>]*lang="it"/.test(html), "lang=\"it\"");
check(/<title>[^<]+<\/title>/.test(html), "title presente");
check(/<meta\s+name="description"/.test(html), "meta description");
check(/<meta\s+name="viewport"/.test(html), "meta viewport");
check(html.includes('rel="canonical" href="' + SITE + '/"'), "canonical = " + SITE + "/");
check(html.includes('rel="manifest" href="manifest.webmanifest"'), "link manifest");
check(html.includes('<link rel="stylesheet" href="app.css">'), "CSS esterno linkato (app.css, Ondata 7)");
check((html.match(/<meta\s+name="theme-color"/g) || []).length === 2, "due theme-color (chiaro + scuro)");
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
let ldOk = false;
try { JSON.parse(ld[1]); ldOk = true; } catch { /* assente o corrotto */ }
check(ldOk, "JSON-LD parseabile");
check(html.includes("og:image"), "social card (og:image)");

// 5. Service worker
console.log("— service worker —");
// Nota: build.sh fa sed -i sul sorgente, quindi dopo la build il sorgente
// contiene già l'impronta al posto del segnaposto: accettiamo entrambi.
const sw = read("sw.js");
check(sw.includes("__BUILD__") || /var BUILD = "[0-9a-f]{8}"/.test(sw),
  "timbro di build nel sorgente (segnaposto __BUILD__ o impronta scritta da build.sh)");
check(sw.includes('"activate"') && sw.includes("caches.delete"), "pulizia cache vecchie in activate");
const core = sw.match(/var CORE = \[([\s\S]*?)\];/);
if (core) {
  for (const raw of core[1].split(",")) {
    const u = raw.trim().replace(/^["']|["']$/g, "");
    if (!u || u === "./") continue;
    check(existsSync(u), "CORE asset " + u);
  }
} else {
  fail("CORE non trovato in sw.js");
}
const coreEntries = core
  ? core[1].split(",").map(s => s.trim().replace(/^"|"$/g, "")).filter(Boolean)
  : [];

// 5b. Moduli ES: la scissione del monolite non deve rompersi in silenzio.
// Ogni import (della shell e dei moduli tra loro) deve puntare a un file
// esistente, ogni nome importato deve essere esportato, e la precache CORE
// deve coprire tutta la cartella js/: senza un modulo l'app offline parte monca.
console.log("— Moduli ES —");
function importsOf(src, fromDir) {
  const re = /import\s*\{([^}]+)\}\s*from\s*"\.\/([^"]+)";/g;
  const out = [];
  let mm;
  while ((mm = re.exec(src))) {
    out.push({ names: mm[1].split(",").map(s => s.trim()).filter(Boolean), path: (fromDir ? fromDir + "/" : "") + mm[2] });
  }
  return out;
}
function exportsOf(p) {
  const e = read(p).match(/export\s*\{([^}]+)\};/);
  return e ? e[1].split(",").map(s => s.trim()).filter(Boolean) : null;
}
const jsFiles = [];
(function walk(d) {
  for (const n of readdirSync(d).sort()) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith(".js")) jsFiles.push(p);
  }
})("js");
check(jsFiles.length > 0, "cartella js/ con i moduli della scissione (" + jsFiles.length + " file)");
const shellImports = importsOf(html, "");
check(shellImports.length > 0, "index.html importa i moduli ES (" + shellImports.length + " import)");
for (const im of shellImports) {
  check(existsSync(im.path), "modulo importato esistente: " + im.path);
  const exps = existsSync(im.path) ? exportsOf(im.path) : null;
  if (exps) {
    for (const n of im.names) check(exps.includes(n), "export presente: " + n + " in " + im.path);
  } else if (existsSync(im.path)) {
    fail("modulo senza export {…}: " + im.path);
  }
}
for (const f of jsFiles) {
  for (const im of importsOf(read(f), dirname(f))) {
    check(existsSync(im.path), "import interno esistente: " + im.path + " (da " + f + ")");
    const exps = existsSync(im.path) ? exportsOf(im.path) : null;
    if (exps) {
      for (const n of im.names) check(exps.includes(n), "export presente: " + n + " in " + im.path + " (da " + f + ")");
    }
  }
  check(coreEntries.includes(f), "precache CORE copre il modulo: " + f);
}

// 6. SEO
console.log("— SEO —");
check(read("robots.txt").includes("Sitemap: " + SITE + "/sitemap.xml"), "robots.txt con riga Sitemap");
const sm = read("sitemap.xml");
check(sm.includes(SITE), "sitemap con URL di " + SITE);
check(!/<loc>https?:\/\/(?!colophon-editor\.pages\.dev)/.test(sm), "solo URL dello stesso dominio in sitemap");

// 7. dist/
console.log("— dist/ (build) —");
for (const f of [
  "index.html", "sw.js", "manifest.webmanifest", "_headers", "robots.txt", "sitemap.xml",
  "hunspell.bundle.js", "app.css", "lib/jszip.min.js", "fonts/roboto-flex.woff2",
  "dict/it.dic", "icon-512.png", "icon-maskable-512.png"
]) check(existsSync(join("dist", f)), "dist/ contiene " + f);
const distSw = read(join("dist", "sw.js"));
check(distSw.length > 0 && !distSw.includes("__BUILD__"), "timbro __BUILD__ sostituito in dist/sw.js");
// Il nome cache è costruito a runtime ("colophon-" + BUILD): nel testo del file
// l'impronta sta in var BUILD = "<hash>", non accanto a "colophon-".
check(distSw.length > 0 && /var BUILD = "[0-9a-f]{8}"/.test(distSw),
  "dist/sw.js con l'impronta di build (var BUILD = hash a 8 caratteri)");

// 8. Residui obsoleti
console.log("— residui —");
const everywhere = html + sw + read("manifest.webmanifest");
check(!/pwabuilder/i.test(everywhere), "nessun residuo PWABuilder");

// Esito
console.log("");
console.log("check: " + okCount + " OK, " + failCount + " FAIL");
if (failCount > 0) process.exit(1);
