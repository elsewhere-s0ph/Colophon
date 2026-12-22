// Unit test di Titoli e struttura (Ondata 2 della scissione).
// Le funzioni su documento (hdBlocks, hdKind, isBoldOnly) chiedono il DOM:
// qui si testa la parte pura stringa→risposta, le regex dei titoli finti.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HD_RX, HD_TOP } from "../../js/text/headings.js";

test("HD_RX riconosce i prefissi di capitolo", () => {
  assert.ok(HD_RX.test("Capitolo 3"));
  assert.ok(HD_RX.test("cap. XII"));
  assert.ok(HD_RX.test("PROLOGO"));
  assert.ok(HD_RX.test("Introduzione alla vita selvatica"));
  assert.ok(HD_RX.test("Ringraziamenti"));
});

test("HD_RX non ingloba parole più lunghe", () => {
  assert.ok(!HD_RX.test("Capitolato"));   // «capitolo» non è prefisso di «capitolato»
  assert.ok(!HD_RX.test("Libroshop"));    // il (?![\p{L}]) ferma la parola
  assert.ok(!HD_RX.test("Particelle"));
});

test("HD_TOP è per parti, libri e affini", () => {
  assert.ok(HD_TOP.test("Parte seconda"));
  assert.ok(HD_TOP.test("Part 2"));
  assert.ok(HD_TOP.test("LIBRO I"));
  assert.ok(!HD_TOP.test("Capitolo 1"));  // i capitoli non sono pezzi di primo livello
});

test("HD_TOP non scambia le parole che iniziano per «part…»", () => {
  // Regressione: senza il flag «u» la classe [\p{L}] del lookahead era letta
  // come elenco di lettere letterali e «Partire» passava per «Parte»,
  // facendo credere a hdRun che il libro avesse un suo titolo di primo livello.
  assert.ok(!HD_TOP.test("Partire bene"));
  assert.ok(!HD_TOP.test("Partito"));
  assert.ok(!HD_TOP.test("Particelle elementari"));
  assert.ok(!HD_TOP.test("Libreria"));
});
