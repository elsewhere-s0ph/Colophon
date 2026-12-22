// Unit test — scripts/gen-core.mjs (Fase 3): la precache CORE del service
// worker deve generarsi dalla cartella js/ reale, non a mano. Ogni test costruisce
// un albero finto in una cartella temporanea e ci entra con process.chdir,
// perché gen-core calcola i percorsi relativi alla cwd come build.sh.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { regenerate, listJs } from "../../scripts/gen-core.mjs";

function fixture(swTxt) {
  const d = mkdtempSync(join(tmpdir(), "gen-core-"));
  mkdirSync(join(d, "js/text"), { recursive: true });
  mkdirSync(join(d, "js/epub"), { recursive: true });
  writeFileSync(join(d, "js/text/shared.js"), "export { x };\n");
  writeFileSync(join(d, "js/epub/book.js"), "export { y };\n");
  writeFileSync(join(d, "js/epub/notes.txt"), "non è un modulo\n");
  writeFileSync(join(d, "sw.js"), swTxt);
  return d;
}
function inDir(d, fn) {
  const cwd = process.cwd();
  process.chdir(d);
  try { return fn(); } finally { process.chdir(cwd); rmSync(d, { recursive: true, force: true }); }
}
const SW = 'var BUILD = "__BUILD__";\nvar CORE = ["./", "index.html",\n  "lib/jszip.min.js",\n  "js/text/shared.js"];\nvar after = 1;\n';

test("listJs: solo i .js dell'albero, ordinati, con percorsi relativi", () => {
  const d = fixture(SW);
  inDir(d, () => {
    assert.deepEqual(listJs("js"), ["js/epub/book.js", "js/text/shared.js"]);
    assert.deepEqual(listJs("cartella-inesistente"), []);
  });
});

test("gen-core: aggiunge i moduli nuovi, conserva le voci fisse e il resto del file", () => {
  const d = fixture(SW);
  inDir(d, () => {
    const r = regenerate("sw.js", "js");
    assert.equal(r.changed, true);
    assert.equal(r.modules, 2);
    const sw = readFileSync("sw.js", "utf8");
    assert.ok(sw.includes('"./", "index.html"'), "voci fisse conservate");
    assert.ok(sw.includes('"lib/jszip.min.js",'), "lib conservata");
    assert.ok(sw.includes('"js/epub/book.js"'), "modulo nuovo in precache");
    assert.ok(sw.includes('"js/text/shared.js"'), "modulo esistente conservato");
    assert.ok(!sw.includes("notes.txt"), "i file non .js restano fuori");
    assert.ok(sw.endsWith("];\nvar after = 1;\n"), "il resto del file è intatto");
    assert.doesNotThrow(() => new Function(sw), "sw.js generato è sintassi valida");
  });
});

test("gen-core: è idempotente, la seconda passata non riscrive niente", () => {
  const d = fixture(SW);
  inDir(d, () => {
    regenerate("sw.js", "js");
    const before = readFileSync("sw.js", "utf8");
    const r2 = regenerate("sw.js", "js");
    assert.equal(r2.changed, false);
    assert.equal(readFileSync("sw.js", "utf8"), before);
  });
});

test("gen-core: rimuove le voci js/ che non esistono più su disco", () => {
  const d = fixture('var CORE = ["./", "js/text/ghost.js", "js/text/shared.js"];\n');
  inDir(d, () => {
    const r = regenerate("sw.js", "js");
    assert.equal(r.changed, true);
    const sw = readFileSync("sw.js", "utf8");
    assert.ok(!sw.includes("ghost.js"), "il modulo fantasma sparisce");
    assert.ok(sw.includes('"./"'), "le voci fisse restano");
    assert.ok(sw.includes('"js/text/shared.js"'), "i moduli veri restano");
  });
});

test("gen-core: ordina i moduli e non lascia virgole appese", () => {
  const d = fixture('var CORE = ["./", "js/text/shared.js", "js/epub/book.js"];\n');
  inDir(d, () => {
    regenerate("sw.js", "js");
    const sw = readFileSync("sw.js", "utf8");
    const m = sw.match(/var CORE = \[([\s\S]*?)\];/);
    const voci = m[1].split(",").map(s => s.trim()).filter(Boolean);
    assert.ok(voci.indexOf('"js/epub/book.js"') < voci.indexOf('"js/text/shared.js"'), "ordine alfabetico");
    assert.ok(!voci.some(v => v === ""), "nessuna voce vuota");
    assert.ok(/"\];$/.test(m[0].trim()) || /"\]$/m.test(sw), "l'array si chiude pulito");
  });
});

test("gen-core: senza blocco CORE esce con errore chiaro", () => {
  const d = fixture("var C = 1;\n");
  inDir(d, () => {
    assert.throws(() => regenerate("sw.js", "js"), /CORE non trovata/);
  });
});
