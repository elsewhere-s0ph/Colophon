// Unit test del validatore EPUB (Ondata 4 della scissione).
// vSig è pura e si testa qui. validateEpub riceve uno zip e usa DOMParser:
// in Node non c'è DOMParser, quindi il validatore vero e proprio resta coperto
// dalle guardie E2E (apertura + salvataggio verificato, che passano dalla
// validazione interna prima di salvare) e dal gate verify-apk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { vSig } from "../../js/validate.js";

test("vSig: firma univoca di un problema (codice, file, dettaglio)", () => {
  assert.equal(vSig({ code: "mimetype", file: "mimetype", extra: "" }), "mimetype|mimetype|");
  assert.equal(vSig({ code: "link-frag", file: "cap1.xhtml", extra: "#p3" }), "link-frag|cap1.xhtml|#p3");
});

test("vSig: campi vuoti restano vuoti (add() dentro validateEpub li normalizza sempre)", () => {
  assert.equal(vSig({ code: "opf-xml", file: "", extra: "" }), "opf-xml||");
  assert.equal(vSig({ code: "img-file", file: "cap1.xhtml", extra: "" }), "img-file|cap1.xhtml|");
});

test("vSig: due problemi identici hanno la stessa firma (dedup nel salvataggio)", () => {
  const a = { code: "x", file: "f", extra: "e" }, b = { code: "x", file: "f", extra: "e" };
  assert.equal(vSig(a), vSig(b));
  assert.notEqual(vSig({ ...b, extra: "altro" }), vSig(b));
});
