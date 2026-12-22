// Unit test del contrasto WCAG (Ondata 4 della scissione).
// parseColor/lum/contrast/declMap/pairOf/hex sono funzioni pure: si testano
// senza browser né dipendenze. Le soglie WCAG AA (4,5:1 testo normale, 3:1
// testo grande) sono la regola d'oro dell'analisi di accessibilità.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseColor, lum, contrast, declMap, pairOf, hex } from "../../js/a11y/contrast.js";

test("parseColor: colori nominati", () => {
  assert.deepEqual(parseColor("black"), [0, 0, 0]);
  assert.deepEqual(parseColor("WHITE"), [255, 255, 255]); // case insensitive
  assert.deepEqual(parseColor("gray"), [128, 128, 128]);
  assert.deepEqual(parseColor("grey"), [128, 128, 128]);  // alias britannico
});

test("parseColor: hex corto e lungo", () => {
  assert.deepEqual(parseColor("#abc"), [170, 187, 204]);
  assert.deepEqual(parseColor("#000000"), [0, 0, 0]);
  assert.deepEqual(parseColor("#FFFFFF"), [255, 255, 255]);
});

test("parseColor: rgb() e spazi", () => {
  assert.deepEqual(parseColor("rgb( 12 , 34 , 56 )"), [12, 34, 56]);
});

test("parseColor: !important si toglie, il resto è null", () => {
  assert.deepEqual(parseColor("#fff !important"), [255, 255, 255]);
  assert.equal(parseColor("hsl(0, 0%, 0%)"), null);
  assert.equal(parseColor(""), null);
  assert.equal(parseColor(null), null);
  assert.equal(parseColor("rgb(1,2)"), null); // sintassi incompleta
});

test("lum: nero e bianco agli estremi", () => {
  assert.equal(lum([0, 0, 0]), 0);
  assert.ok(Math.abs(lum([255, 255, 255]) - 1) < 1e-12);
});

test("contrast: nero su bianco = 21:1 (il massimo WCAG)", () => {
  assert.ok(Math.abs(contrast([0, 0, 0], [255, 255, 255]) - 21) < 1e-9);
});

test("contrast: simmetrico e soglia AA", () => {
  const bw = contrast([0, 0, 0], [255, 255, 255]);
  assert.equal(contrast([255, 255, 255], [0, 0, 0]), bw); // simmetrico
  // grigio 128 su bianco: ~3,95:1, sotto il 4,5:1 del testo normale
  const gw = contrast([128, 128, 128], [255, 255, 255]);
  assert.ok(gw < 4.5 && gw >= 3, "il grigio medio deve stare tra 3:1 e 4,5:1, vale " + gw);
  // bianco su grigio scuro: same ratio (simmetria)
  assert.ok(Math.abs(contrast([255, 255, 255], [128, 128, 128]) - gw) < 1e-12);
});

test("declMap: dichiarazioni CSS in mappa minuscola", () => {
  assert.deepEqual(declMap("color: red; background-color : #fff "), { color: "red", "background-color": "#fff" });
});

test("pairOf: coppia testo/sfondo con rapporto", () => {
  const p = pairOf({ color: "#000", "background-color": "#fff" });
  assert.deepEqual(p.fg, [0, 0, 0]);
  assert.deepEqual(p.bg, [255, 255, 255]);
  assert.ok(Math.abs(p.r - 21) < 1e-9);
});

test("pairOf: senza sfondo o senza testo vale null", () => {
  assert.equal(pairOf({ color: "#000" }), null);
  assert.equal(pairOf({ "background-color": "#fff" }), null);
  assert.equal(pairOf({ color: "hsl(0,0%,0%)", background: "#fff" }), null); // colore non letto
});

test("pairOf: la forma compatta background funge da sfondo", () => {
  const p = pairOf({ color: "#000", background: "#fff url(x.png) no-repeat" });
  assert.deepEqual(p.bg, [255, 255, 255]);
});

test("hex: andata e ritorno con parseColor", () => {
  assert.equal(hex([0, 0, 0]), "#000000");
  assert.equal(hex([255, 255, 255]), "#ffffff");
  assert.equal(hex([12, 34, 56]), "#0c2238");
  assert.deepEqual(parseColor(hex([12, 34, 56])), [12, 34, 56]);
});
