// Unit test dei percorsi EPUB (Ondata 3 della scissione).
// dirOf/absPath/relPath/esc sono funzioni pure stringa→stringa (con l'URL
// assoluta fittizia "http://x/" usata solo come base di risoluzione): si
// testano senza browser né dipendenze. resolve resta nella shell perché
// dipende da opfPath del libro aperto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dirOf, esc, absPath, relPath } from "../../js/epub/paths.js";

test("dirOf: directory di un percorso (con lo slash finale)", () => {
  assert.equal(dirOf("a/b/c.html"), "a/b/");
  assert.equal(dirOf("c.html"), "");
  assert.equal(dirOf("a/b/"), "a/b/");
});

test("esc: i quattro caratteri XML diventano entità", () => {
  assert.equal(esc("&<>\""), "&amp;&lt;&gt;&quot;");
  assert.equal(esc("nessuno"), "nessuno");
});

test("absPath: URL assoluta rispetto al file di partenza", () => {
  assert.deepEqual(absPath("cap1.xhtml", "OPF/content.opf"), { path: "OPF/cap1.xhtml", hash: "" });
  assert.deepEqual(absPath("../img/copertina.jpg", "OPF/cap1.xhtml"), { path: "img/copertina.jpg", hash: "" });
});

test("absPath: il solo hash resta nel file di partenza", () => {
  assert.deepEqual(absPath("#nota", "OPF/cap1.xhtml"), { path: "OPF/", hash: "#nota" });
});

test("absPath: percentuali codificate si decodificano", () => {
  assert.equal(absPath("caf%C3%A8.xhtml", "OPF/content.opf").path, "OPF/cafè.xhtml");
});

test("relPath: stesso file, stessa directory", () => {
  assert.equal(relPath("OPF/", "OPF/cap1.xhtml"), "cap1.xhtml");
});

test("relPath: risalita di directory", () => {
  assert.equal(relPath("a/b/", "a/c.xhtml"), "../c.xhtml");
  assert.equal(relPath("a/b/", "c.xhtml"), "../../c.xhtml");
});

test("relPath: dalla radice non si risale", () => {
  assert.equal(relPath("", "cap1.xhtml"), "cap1.xhtml");
});

test("round-trip: relPath(da dirOf) si riassolve con absPath", () => {
  const from = "OPF/cap1.xhtml";
  for (const to of ["OPF/cap2.xhtml", "OPF/dir/cap3.xhtml", "img/copertina.jpg"]) {
    assert.equal(absPath(relPath(dirOf(from), to), from).path, to);
  }
});
