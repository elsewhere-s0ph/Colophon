// Unit test delle funzioni pure della pulizia da scansione (Ondata 1).
// scKey è pura stringa→stringa: normalizza una riga per riconoscere le
// intestazioni ripetute di un libro scansionato (numeri→#, spazi→uno,
// minuscolo). TERM decide se una riga chiude una frase (non va unito il
// paragrafo successivo).
import { test } from "node:test";
import assert from "node:assert/strict";
import { scKey, TERM } from "../../js/text/scan.js";

test("scKey: i numeri diventano #, lo spazio collassa, ignora il caso", () => {
  assert.equal(scKey("Pagina 12"), "pagina #");
  assert.equal(scKey("Capitolo  3"), "capitolo #");
  assert.equal(scKey("  VERGOGNA \t di  STATO 44 "), "vergogna di stato #");
});
test("scKey: righe diverse con gli stessi numeri coincidono (è il suo scopo)", () => {
  assert.equal(scKey("Pagina 1"), scKey("pagina 999"));
});

test("TERM: le frasi concluse finiscono con punteggiatura forte", () => {
  assert.equal(TERM.test("Fatto."), true);
  assert.equal(TERM.test("Andò via!"), true);
  assert.equal(TERM.test("Sul serio?"), true);
  assert.equal(TERM.test("la fine…"), true);
  assert.equal(TERM.test("chiuso»"), true);
});
test("TERM: le frasi sospese non chiudono (vanno unite)", () => {
  assert.equal(TERM.test("nel mezzo"), false);
  assert.equal(TERM.test("di un"), false);
});
test("TERM: anche i due punti chiudono, la virgola no", () => {
  assert.equal(TERM.test("eccolo:"), true);
  assert.equal(TERM.test("prima,"), false);
});
