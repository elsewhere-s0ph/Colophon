// Colophon — js/text/headings.js
// Titoli e struttura: riconoscimento dei titoli "finti", scritti come semplice
// testo (in grassetto, in maiuscolo o come «Capitolo 3»). Modulo ES nativo,
// estratto tale e quale dall'inline di index.html nell'Ondata 2 della
// scissione del monolite: firme invariate, zero riscritture. Funzioni pure su
// documenti: la colla (pannello opzioni, zip, indice, UI) resta nella shell.
import { hasMedia } from "./scan.js";
import { norm, CE_SEL } from "./shared.js";

  var HD_RX = /^(capitolo|cap\.|chapter|parte|part|libro|book|prologo|prologue|epilogo|epilogue|prefazione|preface|introduzione|introduction|appendice|appendix|ringraziamenti|acknowledg(?:e)?ments|dedica|dedication)(?![\p{L}])/iu;
  var HD_TOP = /^(parte|part|libro|book)(?![\p{L}])/iu;
  function hdBlocks(d) {
    var root = d.getElementsByTagName("body")[0], out = [];
    if (!root) return out;
    Array.prototype.forEach.call(root.querySelectorAll("p,div"), function (e) {
      if (e.querySelector(CE_SEL) || hasMedia(e)) return;
      if (e.closest("h1,h2,h3,h4,h5,h6,li,td,th,pre,figure,figcaption,nav,blockquote")) return;
      out.push(e);
    });
    return out;
  }
  function isBoldOnly(e) {
    var w = e.ownerDocument.createTreeWalker(e, NodeFilter.SHOW_TEXT), n, any = false;
    while ((n = w.nextNode())) {
      if (!/\S/.test(n.nodeValue)) continue;
      any = true;
      var ok = false;
      for (var x = n.parentNode; x; x = x.parentNode) {
        var ln = x.localName, st = x.getAttribute ? (x.getAttribute("style") || "") : "";
        if (ln === "b" || ln === "strong" || /font-weight\s*:\s*(bold|[6-9]00)/i.test(st)) { ok = true; break; }
        if (x === e) break;
      }
      if (!ok) return false;
    }
    return any;
  }
  function hdKind(e) {
    var t = norm(e.textContent || "");
    if (!t || t.length > 80 || /^\d+$/.test(t)) return null;
    if (HD_RX.test(t) && t.length <= 60) return "B";
    if (/[.,;:]$/.test(t) || t.split(/\s+/).length > 12) return null;
    if (isBoldOnly(e)) return "A";
    if (/\p{L}{3}/u.test(t) && t === t.toUpperCase() && t !== t.toLowerCase() && t.split(/\s+/).length <= 8) return "C";
    return null;
  }

export { HD_RX, HD_TOP, hdBlocks, isBoldOnly, hdKind };
