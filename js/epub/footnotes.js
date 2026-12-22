// Colophon — js/epub/footnotes.js
// Note a piè di pagina: etichetta di un richiamo (numeri, asterischi,
// esponenti), indici del capitolo, corpo della nota, namespace epub:type e
// rinumerazione. Estratto tale e quale dall'inline di index.html nell'Ondata 3
// della scissione del monolite: firme invariate, zero riscritture. La colla
// (zip, pannello opzioni, fnScan/fnRun/fnPass con hasBack) resta nella shell.
import { norm } from "../text/shared.js";

  var EPUBNS = "http://www.idpf.org/2007/ops", FN_NUM = /^[\[(]?(\d{1,3}|[*†‡§]{1,3})[\])]?\.?$/, SUPD = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  function decU(h) { try { return decodeURIComponent(h); } catch (e) { return h; } }
  function fnLabel(a) {
    var t = norm(a.textContent || "").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return SUPD[c]; }), m = FN_NUM.exec(t);
    return m ? m[1] : null;
  }
  function fnIds(e) {
    if (!e.ids) {
      e.ids = new Map();
      Array.prototype.forEach.call(e.doc.querySelectorAll("[id]"), function (x) { e.ids.set(x.getAttribute("id"), x); });
      Array.prototype.forEach.call(e.doc.querySelectorAll("a[name]"), function (x) { if (!e.ids.has(x.getAttribute("name"))) e.ids.set(x.getAttribute("name"), x); });
    }
    return e.ids;
  }
  function fnBody(el) {
    if (/^(p|li|aside|div|dd|section|blockquote)$/.test(el.localName)) return el;
    return el.closest("li,aside,dd,p,div") || el.parentNode;
  }
  function fnEpubNs(e) {
    var r = e.doc.documentElement;
    if (!r.hasAttributeNS("http://www.w3.org/2000/xmlns/", "epub")) r.setAttributeNS("http://www.w3.org/2000/xmlns/", "xmlns:epub", EPUBNS);
  }
  function fnSetType(e, el, v) { if (el.hasAttributeNS(EPUBNS, "type")) return; fnEpubNs(e); el.setAttributeNS(EPUBNS, "epub:type", v); e.dirty = true; }
  function fnSetNum(root, old, nw) {
    var w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (!/\S/.test(n.nodeValue)) continue;
      var rx = new RegExp("^(\\s*[\\[(]?)" + old + "(?![0-9])");
      if (rx.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(rx, "$1" + nw); return true; }
      return false;
    }
    return false;
  }

export { EPUBNS, FN_NUM, SUPD, decU, fnLabel, fnIds, fnBody, fnEpubNs, fnSetType, fnSetNum };
