// Colophon — js/text/scan.js
// Pulizia da scansioni (OCR): i difetti tipici dei libri nati da PDF o scansioni
// (parole spezzate dal trattino, paragrafi interrotti, numeri di pagina, righe
// ripetute). Modulo ES nativo, estratto tale e quale dall'inline di index.html
// nell'Ondata 1 della scissione del monolite: firme invariate, zero riscritture.
// Funzioni pure su testo e documenti: nessuna dipendenza dal pannello opzioni.

// Fine frase: un testo che finisce così NON va unito al paragrafo successivo
  var TERM = /[.!?…:;»”"')\]]\s*$/;
  function scKey(t) { return t.replace(/\d+/g, "#").replace(/\s+/g, " ").trim().toLowerCase(); }
  function hasMedia(e) { return !!e.querySelector("img,svg,image,table,video,audio,object"); }
  function lastTextNode(e) {
    var w = e.ownerDocument.createTreeWalker(e, NodeFilter.SHOW_TEXT), n, l = null;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) l = n;
    return l;
  }

  function scanDoc(d, o, st) {
    var sc = o.scan, body = d.getElementsByTagName("body")[0];
    if (!sc || !body) return;
    function tx(e) { return (e.textContent || "").replace(/\s+/g, " ").trim(); }
    var fb = null, w0 = d.createTreeWalker(body, NodeFilter.SHOW_TEXT), n0;
    while ((n0 = w0.nextNode())) if (n0.nodeValue.trim()) { fb = n0.parentNode.closest("p,div,li,h1,h2,h3,h4,h5,h6,blockquote"); break; }
    if (sc.pages || sc.heads.size) {
      Array.prototype.slice.call(body.getElementsByTagName("p")).forEach(function (p) {
        if (hasMedia(p)) return;
        var t = tx(p);
        if (!t) return;
        if (sc.pages && p !== fb && !p.closest("td,th,li,blockquote") && /^[-–—~\s]*(?:(?:pagina|pag\.|page|p\.)\s*)?\d{1,3}[-–—~\s]*$/i.test(t)) { p.parentNode.removeChild(p); st.pages++; return; }
        if (sc.heads.size && sc.heads.has(scKey(t))) { p.parentNode.removeChild(p); st.heads++; }
      });
    }
    if (sc.hyph || sc.merge) {
      Array.prototype.slice.call(body.getElementsByTagName("br")).forEach(function (br) {
        var pv = br.previousSibling, nx = br.nextSibling;
        if (!pv || !nx || pv.nodeType !== 3 || nx.nodeType !== 3) return;
        var pt = pv.nodeValue.replace(/\s+$/, ""), nt = nx.nodeValue.replace(/^\s+/, "");
        if (!pt || !/^\p{Ll}/u.test(nt)) return;
        if (/\p{L}[-­]$/u.test(pt)) {
          if (!sc.hyph) return;
          pv.nodeValue = pt.replace(/[-­]$/, ""); nx.nodeValue = nt; st.hyph++;
        } else if (sc.merge && !TERM.test(pt)) {
          pv.nodeValue = pt + " "; nx.nodeValue = nt; st.merged++;
        } else return;
        br.parentNode.removeChild(br);
      });
      Array.prototype.slice.call(body.getElementsByTagName("p")).forEach(function (cur) {
        if (!cur.parentNode) return;
        for (;;) {
          var nx = cur.nextElementSibling;
          if (!nx || nx.localName !== "p" || hasMedia(cur) || hasMedia(nx)) return;
          var a = tx(cur), b = tx(nx);
          if (!a || !b || !/^\p{Ll}/u.test(b)) return;
          var hy = /\p{L}[-­]$/u.test(a);
          if (hy && sc.hyph) {
            var ln = lastTextNode(cur);
            if (!ln) return;
            ln.nodeValue = ln.nodeValue.replace(/[-­]\s*$/, ""); st.hyph++;
          } else if (!hy && sc.merge && !TERM.test(a)) {
            cur.appendChild(d.createTextNode(" ")); st.merged++;
          } else return;
          while (nx.firstChild) cur.appendChild(nx.firstChild);
          nx.parentNode.removeChild(nx);
        }
      });
    }
  }

export { TERM, scKey, hasMedia, lastTextNode, scanDoc };
