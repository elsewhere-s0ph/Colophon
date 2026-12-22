// Colophon — js/text/tidy.js
// Pulizia del codice: semplificazione della formattazione (span inutili, tratti
// spezzati), paragrafi vuoti, a capo doppi, attributi vuoti e commenti. Il
// testo non cambia: cambia solo il codice. Modulo ES nativo, estratto tale e
// quale dall'inline di index.html nell'Ondata 2 della scissione del monolite:
// firme invariate, zero riscritture. tidyDoc è pura sul documento; la colla
// (opzioni del pannello, zip) resta nella shell.
import { hasMedia } from "./scan.js";
import { CE_SEL } from "./shared.js";

  function tidyOn(t) { return t.span || t.empty || t.br || t.attr; }
  function attrsEq(a, b) {
    if (a.attributes.length !== b.attributes.length) return false;
    for (var i = 0; i < a.attributes.length; i++) { var x = a.attributes[i]; if (b.getAttribute(x.name) !== x.value) return false; }
    return true;
  }
  function tidyDoc(d, t, st) {
    var root = d.getElementsByTagName("body")[0]; if (!root) return;
    var changed = false;
    if (t.attr) {
      var w = d.createTreeWalker(root, NodeFilter.SHOW_COMMENT), cm = [];
      while (w.nextNode()) cm.push(w.currentNode);
      cm.forEach(function (c) { c.parentNode.removeChild(c); st.attr++; changed = true; });
      Array.prototype.forEach.call(root.querySelectorAll("[class],[style]"), function (e) {
        ["class", "style"].forEach(function (a) { if (e.hasAttribute(a) && !e.getAttribute(a).trim()) { e.removeAttribute(a); st.attr++; changed = true; } });
      });
    }
    if (t.span) {
      Array.prototype.slice.call(root.querySelectorAll("span,font")).forEach(function (e) {
        if (!e.parentNode || e.closest("pre") || e.attributes.length) return;
        while (e.firstChild) e.parentNode.insertBefore(e.firstChild, e);
        e.parentNode.removeChild(e); st.span++; changed = true;
      });
      root.normalize();
      Array.prototype.slice.call(root.querySelectorAll("em,i,b,strong,u,sub,sup,small,span")).forEach(function (e) {
        if (!e.parentNode || e.closest("pre")) return;
        for (;;) {
          var n = e.nextSibling, ws = null;
          if (n && n.nodeType === 3 && /^[ \t\r\n]*$/.test(n.nodeValue) && n.nextSibling) { ws = n; n = n.nextSibling; }
          if (n && n.nodeType === 1 && n.localName === e.localName && attrsEq(e, n)) {
            if (ws) e.appendChild(ws);
            while (n.firstChild) e.appendChild(n.firstChild);
            n.parentNode.removeChild(n); st.span++; changed = true;
          } else break;
        }
      });
      Array.prototype.slice.call(root.querySelectorAll("span,em,i,b,strong,u,font,small")).forEach(function (e) {
        if (!e.parentNode || e.closest("pre") || e.hasAttribute("id") || hasMedia(e) || (e.textContent || "").length || e.firstElementChild) return;
        e.parentNode.removeChild(e); st.span++; changed = true;
      });
    }
    if (t.br) {
      Array.prototype.slice.call(root.querySelectorAll("p")).forEach(function (p) {
        if (!p.parentNode || p.closest("pre") || p.querySelector(CE_SEL)) return;
        var kids = Array.prototype.slice.call(p.childNodes), pieces = [[]], i = 0;
        function isBr(x) { return x && x.nodeType === 1 && x.localName === "br"; }
        while (i < kids.length) {
          if (isBr(kids[i])) {
            var j = i, cnt = 0, last = i;
            while (j < kids.length && (isBr(kids[j]) || (kids[j].nodeType === 3 && !/\S/.test(kids[j].nodeValue)))) { if (isBr(kids[j])) { cnt++; last = j; } j++; }
            if (cnt >= 2) { pieces.push([]); i = last + 1; continue; }
          }
          pieces[pieces.length - 1].push(kids[i]); i++;
        }
        pieces = pieces.filter(function (pc) { return pc.some(function (x) { return (x.nodeType === 3 ? /\S/.test(x.nodeValue) : true); }); });
        if (pieces.length < 2) return;
        var prev = p;
        pieces.forEach(function (pc, k) {
          if (k === 0) { while (p.firstChild) p.removeChild(p.firstChild); pc.forEach(function (x) { p.appendChild(x); }); return; }
          var np = p.cloneNode(false); np.removeAttribute("id");
          pc.forEach(function (x) { np.appendChild(x); });
          prev.parentNode.insertBefore(np, prev.nextSibling); prev = np; st.br++;
        });
        changed = true;
      });
    }
    if (t.empty) {
      Array.prototype.slice.call(root.querySelectorAll("p,div")).forEach(function (e) {
        if (!e.parentNode || e.hasAttribute("id") || hasMedia(e) || e.querySelector(CE_SEL)) return;
        if (e.closest("pre,td,th")) return;
        if (/\S/.test(e.textContent || "")) return;
        var onlyBr = Array.prototype.every.call(e.children, function (c) { return c.localName === "br"; });
        if (!onlyBr) return;
        e.parentNode.removeChild(e); st.empty++; changed = true;
      });
    }
    if (changed) root.normalize();
    return changed;
  }

export { tidyOn, attrsEq, tidyDoc };
