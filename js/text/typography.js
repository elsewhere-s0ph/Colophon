// Colophon — js/text/typography.js
// Pulizia tipografica del testo: virgolette, apostrofi, ellissi, spazi, segni,
// dialoghi con trattino lungo, sillabe spezzate, regole di cerca e sostituisci.
// Modulo ES nativo, estratto tale e quale dall'inline di index.html nell'Ondata
// 1 della scissione del monolite: firme invariate, zero riscritture.
// fixText è pura stringa→stringa; fixDoc riceve il documento come argomento,
// come ha sempre fatto. La lettura delle opzioni del pannello (readOpts)
// resta nella shell, accoppiata al DOM dell'interfaccia.
import { scanDoc } from "./scan.js";
  function fixText(t, o, prev, first) {
    o.rules.forEach(function (r) { t = t.replace(r.re, r.to); });
    if (o.scan && o.scan.hyph) t = t.replace(/(\p{L})[-\u00AD][ \t]*\r?\n\s*(\p{Ll})/gu, "$1$2").replace(/\u00AD/g, "");
    if (o.dash && first) t = t.replace(/^(\s*)[-–]\s+/, "$1— ");
    if (o.dots) t = t.replace(/\.{3,}/g, "…");
    if (o.spaces) t = t.replace(/[ \t]{2,}/g, " ");
    if (o.punct) t = t.replace(/(\S)[ \t]+([,;.!?…])/g, "$1$2");
    if (o.apos) t = t.replace(/(\p{L})'(\p{L})/gu, "$1’$2");
    if (o.quotes) {
      var op = o.quotes === "it" ? "«" : "“", cl = o.quotes === "it" ? "»" : "”", out = "", p = prev;
      for (var k = 0; k < t.length; k++) {
        var c = t.charAt(k);
        if (c === "“" || c === "«") c = op;
        else if (c === "”" || c === "»") c = cl;
        else if (c === '"') c = (!p || /[\s(\[—–-]/.test(p)) ? op : cl;
        out += c; p = c;
      }
      t = out;
    }
    return t;
  }

  function fixDoc(d, o, noScan) {
    var root = d.getElementsByTagName("body")[0];
    if (!root) return;
    if (!noScan && o.scanOn) scanDoc(d, o, o.st || (o.st = { hyph: 0, merged: 0, pages: 0, heads: 0 }));
    var w = d.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, lastBlock = null, prev = "";
    while ((n = w.nextNode())) {
      var par = n.parentNode;
      if (par.closest && par.closest("script,style,pre,code")) continue;
      var b = (par.closest && par.closest("p,div,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dd,dt")) || root;
      var first = b !== lastBlock;
      if (first) prev = "";
      lastBlock = b;
      var t = fixText(n.nodeValue, o, prev, first);
      n.nodeValue = t;
      if (t.length) prev = t.charAt(t.length - 1);
    }
  }

export { fixText, fixDoc };
