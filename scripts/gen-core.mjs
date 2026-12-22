#!/usr/bin/env node
// Colophon — scripts/gen-core.mjs (Fase 3 della scissione del monolite).
// Rigenera le voci js/** della precache CORE di sw.js dalla cartella reale:
// build.sh lo chiama prima di calcolare l'impronta, così un modulo ES nuovo
// entra nella precache da solo, senza liste da aggiornare a mano. Le voci
// fisse (pagina, manifesto, icone, lib, font) restano intatte e il resto del
// file non si tocca; l'impronta non cambia perché build.sh esclude già sw.js
// dal calcolo. check.mjs verifica dopo la build che la CORE copra tutti i
// moduli. Uso: node scripts/gen-core.mjs [sw.js] [js]  (default: sw.js, js).
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Tutti i .js sotto una cartella, percorsi POSIX relativi alla cwd, ordinati.
export function listJs(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  (function walk(d) {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".js")) out.push(relative(".", p).replace(/\\/g, "/"));
    }
  })(dir);
  return out.sort();
}

// Le voci js/ della CORE, una riga alla volta (max ~96 caratteri), indentate.
function wrapMods(mods) {
  const rows = [];
  let row = "";
  mods.forEach(function (mo, i) {
    const q = '"' + mo + '"' + (i < mods.length - 1 ? "," : "");
    if (row && (row + " " + q).length > 96) { rows.push(row); row = ""; }
    row += (row ? " " : "  ") + q;
  });
  if (row) rows.push(row);
  return rows.join("\n");
}

// Riscrive le voci js/** della CORE in sw.js e ritorna un riassunto.
// Idempotente: se la lista è già allineata alla cartella, non riscrive nulla.
export function regenerate(swPath, jsDir) {
  swPath = swPath || "sw.js";
  jsDir = jsDir || "js";
  const sw = readFileSync(swPath, "utf8");
  const m = sw.match(/var CORE = \[([\s\S]*?)\];/);
  if (!m) throw new Error("CORE non trovata in " + swPath);
  const pieces = m[1].split(",");
  const entries = pieces.map(function (p) { return p.trim(); }).filter(Boolean);
  for (const e of entries) {
    if (!/^".*"$/.test(e)) throw new Error("voce CORE inattesa (niente virgolette): " + e);
  }
  const current = entries.map(JSON.parse);
  const fixed = current.filter(function (e) { return e.indexOf("js/") !== 0; });
  const mods = listJs(jsDir);
  const target = fixed.concat(mods);
  const same = current.length === target.length && current.every(function (e, i) { return e === target[i]; });
  if (same) return { changed: false, modules: mods.length, path: swPath };
  // Il blocco fisso è il testo originale fino alla prima voce js/ (virgolette e
  // a capo compresi); dopo, solo le voci js/ rigenerate.
  const firstJs = pieces.findIndex(function (p) { return p.trim().indexOf('"js/') === 0; });
  const fixedRaw = (firstJs >= 0 ? pieces.slice(0, firstJs) : pieces).join(",").replace(/\s+$/, "");
  const block = "var CORE = [" + fixedRaw + (mods.length ? ",\n" + wrapMods(mods) : "") + "];";
  writeFileSync(swPath, sw.slice(0, m.index) + block + sw.slice(m.index + m[0].length));
  return { changed: true, modules: mods.length, path: swPath };
}

// Solo se eseguito direttamente (node scripts/gen-core.mjs …), non se importato dai test.
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const r = regenerate(process.argv[2], process.argv[3]);
  console.log(r.changed
    ? "gen-core: precache CORE aggiornata, " + r.modules + " moduli ES"
    : "gen-core: precache CORE già allineata, " + r.modules + " moduli ES");
}
