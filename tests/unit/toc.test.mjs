// Unit test dell'albero dell'indice (Ondata 3 della scissione).
// tocTree riceve la lista piatta come parametro (l'unico accorgimento di
// firma dell'ondata, come fixDoc nell'Ondata 1) ed è pura: si testa senza
// browser. navOf e kids leggono solo getElementsByTagName/children: bastano
// oggetti finti. loadToc/genToc/writeToc (zip) restano coperte dagli E2E.
import { test } from "node:test";
import assert from "node:assert/strict";
import { navOf, kids, tocTree } from "../../js/epub/toc.js";

const voce = (label, depth) => ({ label, depth });

test("tocTree: nidificazione dalle profondità", () => {
  const list = [voce("a", 0), voce("b", 0), voce("b1", 1), voce("b2", 1), voce("c", 0)];
  const tree = tocTree(list);
  assert.equal(tree.length, 3);
  assert.equal(tree[0].e.label, "a");
  assert.deepEqual(tree[1].kids.map((n) => n.e.label), ["b1", "b2"]);
  assert.equal(tree[2].e.label, "c");
});

test("tocTree: un salto di profondità si clamp a +1", () => {
  const tree = tocTree([voce("a", 0), voce("z", 5)]);
  assert.equal(tree.length, 1);
  assert.equal(tree[0].kids.length, 1); // depth 5 diventa 1
  assert.equal(tree[0].kids[0].e.label, "z");
});

test("tocTree: si può tornare alla radice", () => {
  const tree = tocTree([voce("a", 0), voce("a1", 1), voce("a1a", 2), voce("b", 0)]);
  assert.equal(tree.length, 2);
  assert.equal(tree[0].kids[0].kids[0].e.label, "a1a");
  assert.equal(tree[1].e.label, "b");
});

test("tocTree: lista vuota, albero vuoto", () => {
  assert.deepEqual(tocTree([]), []);
});

test("navOf: preferisce il nav con epub:type che contiene «toc»", () => {
  const d = {
    getElementsByTagName: () => [
      { getAttribute: () => "landmarks" },
      { getAttribute: () => "toc" },
      { getAttribute: () => null }
    ]
  };
  assert.equal(navOf(d).getAttribute("epub:type"), "toc");
});

test("navOf: senza epub:type vale il primo nav", () => {
  const d = { getElementsByTagName: () => [{ getAttribute: () => null }, { getAttribute: () => null }] };
  assert.equal(navOf(d).getAttribute("epub:type"), null);
});

test("kids: figli per nome locale", () => {
  const el = { children: [{ localName: "li" }, { localName: "ol" }, { localName: "li" }] };
  assert.equal(kids(el, "li").length, 2);
  assert.equal(kids(el, "ol").length, 1);
  assert.equal(kids(el, "a").length, 0);
});
