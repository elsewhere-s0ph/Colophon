// Unit test delle note a piè di pagina (Ondata 3 della scissione).
// fnLabel legge solo a.textContent, decU è pura e fnIds lavora su un entry
// con doc.querySelector: bastano oggetti finti, senza browser. fnScan (zip,
// DOMParser) e la rinumerazione su alberi DOM veri restano coperti dagli E2E.
import { test } from "node:test";
import assert from "node:assert/strict";
import { decU, fnLabel, fnIds, EPUBNS } from "../../js/epub/footnotes.js";

const el = (t) => ({ textContent: t });

test("fnLabel: numeri con parentesi, punto o nudi", () => {
  assert.equal(fnLabel(el("[12].")), "12");
  assert.equal(fnLabel(el("(12)")), "12");
  assert.equal(fnLabel(el("12.")), "12");
  assert.equal(fnLabel(el("12")), "12");
});

test("fnLabel: gli esponenti unicode diventano cifre", () => {
  assert.equal(fnLabel(el("¹²")), "12");
  assert.equal(fnLabel(el("⁴²")), "42");
});

test("fnLabel: asterischi e obeli sono etichette valide", () => {
  assert.equal(fnLabel(el("*")), "*");
  assert.equal(fnLabel(el("†")), "†");
  assert.equal(fnLabel(el("**")), "**");       // {1,3} ripetizioni della classe
  assert.equal(fnLabel(el("*2")), null);       // il numero dopo l'asterisco no
});

test("fnLabel: il testo non-numerico non è un richiamo di nota", () => {
  assert.equal(fnLabel(el("note")), null);
  assert.equal(fnLabel(el("capitolo 12")), null);
  assert.equal(fnLabel(el("1234")), null); // più di tre cifre
  assert.equal(fnLabel(el("   ")), null);  // solo spazi
});

test("fnLabel: gli spazi attorno all'etichetta non contano", () => {
  assert.equal(fnLabel(el("  12.  ")), "12");
});

test("decU: decodifica le percentuali, ma non esplode su input rotti", () => {
  assert.equal(decU("caff%C3%A8"), "caffè");
  assert.equal(decU("%"), "%"); // malformed URI: ritorna l'input
});

test("fnIds: mappa gli id del capitolo e li mette in cache", () => {
  let query = 0;
  const e = {
    ids: null,
    doc: {
      querySelectorAll(sel) {
        query++;
        if (sel === "[id]") return [{ getAttribute: () => "a1" }];
        return [{ getAttribute: () => "n1" }]; // a[name]
      }
    }
  };
  const m1 = fnIds(e);
  assert.equal(m1.get("a1").getAttribute("id"), "a1");
  assert.equal(m1.get("n1").getAttribute("name"), "n1");
  const m2 = fnIds(e);
  assert.equal(m1, m2);         // stessa Map: la seconda chiamata non riscansiona
  assert.equal(query, 2);       // due querySelectorAll, una sola volta
});

test("EPUBNS: il namespace epub:type è quello dell'IDPF", () => {
  assert.equal(EPUBNS, "http://www.idpf.org/2007/ops");
});
