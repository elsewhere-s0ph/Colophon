/* Colophon – scrittura di file Kindle (MOBI e AZW3/KF8). SPERIMENTALE.
   Caricato solo quando serve. Tutto avviene nel browser.
   book = { title, authors:[], lang, desc, publisher, date, subjects:[],
            chapters:[{ title, pieces:[xhtml] }], images:[{ mime, data }], cover:indice|-1,
            toc:[{ label, chapter }] }
   Nei pezzi di testo le immagini sono scritte come <img src="res:N" alt=""/>. */
(function () {
  "use strict";
  var enc = new TextEncoder();
  function b(s) { return enc.encode(s); }
  function cat(list) {
    var n = 0; list.forEach(function (x) { n += x.length; });
    var o = new Uint8Array(n), p = 0; list.forEach(function (x) { o.set(x, p); p += x.length; });
    return o;
  }
  function u32(n) { return Uint8Array.of((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255); }
  function u16(n) { return Uint8Array.of((n >>> 8) & 255, n & 255); }
  /* numero a lunghezza variabile: gruppi da 7 bit, l'ultimo byte ha il bit alto acceso */
  function varint(n) {
    var o = [(n & 0x7f) | 0x80]; n >>>= 7;
    while (n) { o.unshift(n & 0x7f); n >>>= 7; }
    return Uint8Array.from(o);
  }
  function lowBit(m) { var s = 0; while (!(m & 1)) { m >>= 1; s++; } return s; }
  function b32(n, w) { var s = n.toString(32).toUpperCase(); while (s.length < w) s = "0" + s; return s; }
  function escx(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------- compressione PalmDOC (record da 4096 byte) ---------- */
  function palmCompress(src) {
    var out = [], n = src.length, i = 0, head = new Map();
    function key(p) { return (src[p] << 16) | (src[p + 1] << 8) | src[p + 2]; }
    function add(p) { if (p + 2 < n) { var k = key(p), a = head.get(k); if (!a) head.set(k, a = []); a.push(p); if (a.length > 24) a.shift(); } }
    while (i < n) {
      var best = 0, bd = 0;
      if (i + 2 < n) {
        var c = head.get(key(i));
        if (c) for (var j = c.length - 1; j >= 0; j--) {
          var d = i - c[j]; if (d > 2047) break; if (d < 1) continue;
          var l = 0; while (l < 10 && i + l < n && src[i + l - d] === src[i + l]) l++;
          if (l > best) { best = l; bd = d; if (l === 10) break; }
        }
      }
      if (best >= 3) {
        var code = 0x8000 | (bd << 3) | (best - 3);
        out.push(code >> 8, code & 255);
        for (var k = 0; k < best; k++) add(i + k);
        i += best; continue;
      }
      var ch = src[i];
      if (ch === 0x20 && i + 1 < n && src[i + 1] >= 0x40 && src[i + 1] <= 0x7f) {
        out.push(src[i + 1] ^ 0x80); add(i); add(i + 1); i += 2; continue;
      }
      if (ch === 0 || (ch >= 9 && ch <= 0x7f)) { out.push(ch); add(i); i++; continue; }
      var run = [];
      while (i < n && run.length < 8 && (src[i] >= 0x80 || (src[i] >= 1 && src[i] <= 8))) { run.push(src[i]); add(i); i++; }
      out.push(run.length); Array.prototype.push.apply(out, run);
    }
    return Uint8Array.from(out);
  }

  /* testo → record da 4096 byte, tagliati su confini di carattere UTF-8 */
  function textRecords(text) {
    var recs = [], pos = 0;
    while (pos < text.length) {
      var cut = Math.min(pos + 4096, text.length);
      while (cut < text.length && (text[cut] & 0xC0) === 0x80) cut--;
      var comp = palmCompress(text.subarray(pos, cut));
      recs.push(cat([comp, Uint8Array.of(0)])); /* 1 byte finale: nessun carattere "a cavallo" tra record */
      pos = cut;
    }
    return recs;
  }

  /* ---------- EXTH ---------- */
  function exth(list) {
    var parts = [], n = 0;
    list.forEach(function (r) {
      var data = typeof r[1] === "number" ? u32(r[1]) : (typeof r[1] === "string" ? b(r[1]) : r[1]);
      parts.push(u32(r[0]), u32(data.length + 8), data); n++;
    });
    var body = cat(parts), len = body.length + 12, pad = (4 - (len % 4)) % 4;
    return cat([b("EXTH"), u32(len), u32(n), body, new Uint8Array(pad)]);
  }
  var LANG = { en: 9, it: 16, fr: 12, de: 7, es: 10, pt: 22, nl: 19, ru: 25, sv: 29, da: 6, fi: 11, pl: 21, ca: 3, cs: 5, el: 8, hu: 14, ja: 17, ko: 18, tr: 31, uk: 34, ro: 24, no: 20, nb: 20 };

  function exthRecords(book, nRes, kf8) {
    var l = [];
    (book.authors || []).forEach(function (a) { l.push([100, a]); });
    if (book.publisher) l.push([101, book.publisher]);
    if (book.desc) l.push([103, book.desc.slice(0, 2000)]);
    (book.subjects || []).forEach(function (s) { l.push([105, s]); });
    if (book.date) l.push([106, String(book.date).slice(0, 10)]);
    l.push([501, "EBOK"]);
    l.push([503, book.title]);
    l.push([524, (book.lang || "en").slice(0, 12)]);
    if (kf8) l.push([121, 0xffffffff]);
    l.push([125, nRes]);
    if (book.cover >= 0) { l.push([201, book.cover]); l.push([202, book.cover]); }
    return l;
  }

  /* ---------- record 0 (intestazioni PalmDOC + MOBI + EXTH + titolo) ---------- */
  function record0(o) {
    var hl = o.kf8 ? 264 : 232, h = new Uint8Array(16 + hl), dv = new DataView(h.buffer);
    dv.setUint16(0, 2); dv.setUint32(4, o.textLen); dv.setUint16(8, o.nText); dv.setUint16(10, 4096); dv.setUint16(12, 0);
    h.set(b("MOBI"), 16); dv.setUint32(20, hl); dv.setUint32(24, 2); dv.setUint32(28, 65001); dv.setUint32(32, o.uid); dv.setUint32(36, o.kf8 ? 8 : 6);
    for (var p = 40; p <= 76; p += 4) dv.setUint32(p, 0xffffffff);
    dv.setUint32(80, o.firstNonBook);
    var lang = LANG[(o.lang || "en").slice(0, 2).toLowerCase()] || 9; h[95] = lang;
    dv.setUint32(104, o.kf8 ? 8 : 6);
    dv.setUint32(108, o.firstRes);
    dv.setUint32(128, 0x50);
    dv.setUint32(164, 0xffffffff); dv.setUint32(168, 0xffffffff);
    if (o.kf8) {
      dv.setUint32(192, o.fdst); dv.setUint32(196, o.nFlows);
    } else {
      dv.setUint16(192, 1); dv.setUint16(194, o.nText); dv.setUint32(196, 1);
    }
    dv.setUint32(200, o.fcis); dv.setUint32(204, 1); dv.setUint32(208, o.flis); dv.setUint32(212, 1);
    dv.setUint32(224, 0xffffffff); dv.setUint32(228, 0); dv.setUint32(232, 0xffffffff); dv.setUint32(236, 0xffffffff);
    dv.setUint32(240, 1); /* il byte finale di ogni record di testo */
    dv.setUint32(244, o.ncx === undefined ? 0xffffffff : o.ncx);
    if (o.kf8) { dv.setUint32(248, o.frag); dv.setUint32(252, o.skel); dv.setUint32(256, 0xffffffff); dv.setUint32(260, 0xffffffff); }
    var ex = exth(exthRecords(o.book, o.nRes, o.kf8)), title = b(o.book.title || "Libro");
    dv.setUint32(84, 16 + hl + ex.length); dv.setUint32(88, title.length);
    var pad = new Uint8Array(8 + ((4 - (title.length % 4)) % 4));
    return cat([h, ex, title, pad]);
  }

  /* ---------- FDST / FLIS / FCIS / EOF ---------- */
  function fdst(flows) {
    var parts = [b("FDST"), u32(12), u32(flows.length)], pos = 0;
    flows.forEach(function (len) { parts.push(u32(pos), u32(pos + len)); pos += len; });
    return cat(parts);
  }
  var FLIS = cat([b("FLIS"), Uint8Array.of(0, 0, 0, 8, 0, 0x41, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0xff, 0xff, 0, 1, 0, 3, 0, 0, 0, 3, 0, 0, 0, 1, 0xff, 0xff, 0xff, 0xff)]);
  function fcis(textLen) {
    return cat([b("FCIS"), Uint8Array.of(0, 0, 0, 0x14, 0, 0, 0, 0x10, 0, 0, 0, 1, 0, 0, 0, 0), u32(textLen), Uint8Array.of(0, 0, 0, 0, 0, 0, 0, 0x20, 0, 0, 0, 8, 0, 1, 0, 1, 0, 0, 0, 0)]);
  }
  var EOFREC = Uint8Array.of(0xe9, 0x8e, 0x0d, 0x0a);

  /* ---------- indici INDX (+ CNCX) ---------- */
  /* tagx: [[tag, nValori, maschera]]; entries: [{ name, tags:{tag:[valori]} }] */
  function indx(tagx, entries, cncxStrings) {
    /* CNCX: stringhe con lunghezza davanti */
    var cncxRecs = [], cur = [], curLen = 0, cncxOff = {};
    (cncxStrings || []).forEach(function (s, i) {
      var bytes = b(s), item = cat([varint(bytes.length), bytes]);
      if (curLen + item.length > 0xfff0) { cncxRecs.push(cat(cur)); cur = []; curLen = 0; }
      cncxOff[i] = cncxRecs.length * 0x10000 + curLen; cur.push(item); curLen += item.length;
    });
    if (cur.length) cncxRecs.push(cat(cur));
    cncxRecs = cncxRecs.map(function (r) { var pad = (4 - (r.length % 4)) % 4; return cat([r, new Uint8Array(pad)]); });
    /* voci */
    var ebytes = entries.map(function (e) {
      var ctrl = 0, vals = [];
      tagx.forEach(function (t) {
        var v = e.tags[t[0]]; if (!v) return;
        ctrl |= 1 << lowBit(t[2]);
        v.forEach(function (x) { vals.push(varint(x)); });
      });
      var nm = b(e.name);
      return cat([Uint8Array.of(nm.length), nm, Uint8Array.of(ctrl), cat(vals)]);
    });
    /* record dati */
    var recs = [], i = 0;
    while (i < ebytes.length || !recs.length) {
      var group = [], size = 0, start = i;
      while (i < ebytes.length && size + ebytes[i].length < 0xe000) { group.push(ebytes[i]); size += ebytes[i].length; i++; }
      if (!group.length && i < ebytes.length) { group.push(ebytes[i]); i++; }
      var offs = [], pos = 192; group.forEach(function (g) { offs.push(pos); pos += g.length; });
      var padA = (4 - (pos % 4)) % 4, idxtOff = pos + padA;
      var idxt = cat([b("IDXT"), cat(offs.map(u16))]); idxt = cat([idxt, new Uint8Array((4 - (idxt.length % 4)) % 4)]);
      var hdr = new Uint8Array(192), dv = new DataView(hdr.buffer);
      hdr.set(b("INDX"), 0); dv.setUint32(4, 192); dv.setUint32(12, 1); dv.setUint32(16, 0xffffffff);
      dv.setUint32(20, idxtOff); dv.setUint32(24, group.length); dv.setUint32(28, 0xffffffff); dv.setUint32(32, 0xffffffff);
      recs.push({ rec: cat([hdr, cat(group), new Uint8Array(padA), idxt]), first: start, count: group.length });
      if (i >= ebytes.length) break;
    }
    /* TAGX */
    var tparts = [b("TAGX"), u32(12 + 4 * (tagx.length + 1)), u32(1)];
    tagx.forEach(function (t) { tparts.push(Uint8Array.of(t[0], t[1], t[2], 0)); });
    tparts.push(Uint8Array.of(0, 0, 0, 1));
    var tagxB = cat(tparts);
    /* record principale: intestazione + TAGX + ultima chiave di ogni record + IDXT */
    var geo = recs.map(function (r) {
      var nm = b(entries.length ? entries[r.first + r.count - 1].name : "");
      return cat([Uint8Array.of(nm.length), nm, u16(r.count)]);
    });
    var gpos = 192 + tagxB.length, goffs = [];
    geo.forEach(function (g) { goffs.push(gpos); gpos += g.length; });
    var gpad = (4 - (gpos % 4)) % 4, pidxt = gpos + gpad;
    var pidxtB = cat([b("IDXT"), cat(goffs.map(u16))]); pidxtB = cat([pidxtB, new Uint8Array((4 - (pidxtB.length % 4)) % 4)]);
    var ph = new Uint8Array(192), pv = new DataView(ph.buffer);
    ph.set(b("INDX"), 0); pv.setUint32(4, 192); pv.setUint32(12, 0); pv.setUint32(16, 0xffffffff);
    pv.setUint32(20, pidxt); pv.setUint32(24, recs.length); pv.setUint32(28, 65001); pv.setUint32(32, 0xffffffff);
    pv.setUint32(36, entries.length); pv.setUint32(52, cncxRecs.length);
    var primary = cat([ph, tagxB, cat(geo), new Uint8Array(gpad), pidxtB]);
    return { records: [primary].concat(recs.map(function (r) { return r.rec; }), cncxRecs), cncxOff: cncxOff };
  }

  /* ---------- file PDB ---------- */
  function pdb(name, recs) {
    var n = recs.length, head = new Uint8Array(78), dv = new DataView(head.buffer);
    var nm = b(name.replace(/[^\x20-\x7e]/g, "_").replace(/\s+/g, "_").slice(0, 31));
    head.set(nm, 0);
    var now = Math.floor(Date.now() / 1000) + 2082844800;
    dv.setUint32(36, now); dv.setUint32(40, now);
    head.set(b("BOOKMOBI"), 60); dv.setUint32(68, 2 * n - 1); dv.setUint16(76, n);
    var off = 78 + n * 8 + 2, list = [];
    recs.forEach(function (r, i) { list.push(u32(off), Uint8Array.of(0, (2 * i >> 16) & 255, (2 * i >> 8) & 255, (2 * i) & 255)); off += r.length; });
    return new Blob([head, cat(list), new Uint8Array(2)].concat(recs), { type: "application/x-mobipocket-ebook" });
  }

  var CSS = "body{line-height:1.4}h1,h2,h3,h4,h5,h6{text-align:left;margin:1em 0 .5em}p{margin:0 0 .6em}blockquote{margin:1em 2em}pre{white-space:pre-wrap}img{max-width:100%}";

  /* ================= MOBI classico (versione 6) ================= */
  function buildMobi(book) {
    var imgIdx = function (h) { return h.replace(/<img src="res:(\d+)"([^>]*)\/>/g, function (m, n, rest) { return '<img recindex="' + String(+n + 1).padStart(5, "0") + '"' + rest + "/>"; }); };
    var head = '<html><head><guide></guide></head><body>';
    /* il testo si compone con segnaposto per i filepos (10 cifre), da sistemare a fine lavoro */
    var PH = "filepos=0000000000";
    var pieces = [head], marks = []; /* marks: {chapter, offsetSolved} */
    var tocPieces = [];
    var tocLinks = book.toc.length ? book.toc : book.chapters.map(function (c, i) { return { label: c.title || String(i + 1), chapter: i }; });
    /* pagina dell'indice */
    var tocStart = "<h2>" + escx(book.tocTitle || "Indice") + "</h2>";
    tocLinks.forEach(function (t) { tocStart += "<p><a " + PH + ">" + escx(t.label) + "</a></p>"; });
    pieces.push(tocStart, "<mbp:pagebreak/>");
    book.chapters.forEach(function (c, i) {
      marks[i] = pieces.length; /* posizione del pezzo che apre il capitolo */
      pieces.push(c.pieces.map(imgIdx).join(""));
      if (i < book.chapters.length - 1) pieces.push("<mbp:pagebreak/>");
    });
    pieces.push("</body></html>");
    /* byte offset dell'inizio di ogni capitolo */
    var lens = pieces.map(function (p) { return b(p).length; }), offs = [], pos = 0;
    lens.forEach(function (l) { offs.push(pos); pos += l; });
    var chOff = marks.map(function (m) { return offs[m]; });
    var guideRef = '<guide><reference type="toc" title="' + escx(book.tocTitle || "Indice") + '" filepos=' + String(offs[1] + b(head).length * 0).padStart(10, "0") + " /><reference type=\"text\" title=\"Inizio\" filepos=" + String(chOff[0] || 0).padStart(10, "0") + " /></guide>";
    /* il guide ha lunghezza diversa dal segnaposto vuoto: si ricalcola tutto una volta */
    pieces[0] = '<html><head>' + guideRef + '</head><body>';
    lens = pieces.map(function (p) { return b(p).length; }); offs = []; pos = 0;
    lens.forEach(function (l) { offs.push(pos); pos += l; });
    chOff = marks.map(function (m) { return offs[m]; });
    pieces[0] = '<html><head><guide><reference type="toc" title="' + escx(book.tocTitle || "Indice") + '" filepos=' + String(offs[1]).padStart(10, "0") + ' /><reference type="text" title="Inizio" filepos=' + String(chOff[0] || 0).padStart(10, "0") + ' /></guide></head><body>';
    /* i link dell'indice puntano ai capitoli */
    var li = 0;
    pieces[1] = pieces[1].replace(/filepos=0000000000/g, function () { var t = tocLinks[li++]; return "filepos=" + String(chOff[t.chapter] || 0).padStart(10, "0"); });
    var text = b(pieces.join(""));
    var recs = textRecords(text), nText = recs.length;
    var images = book.images, nRes = images.length;
    var all = [null].concat(recs);
    var firstRes = all.length;
    images.forEach(function (im) { all.push(im.data); });
    var flis = all.length; all.push(FLIS);
    var fc = all.length; all.push(fcis(text.length));
    all.push(EOFREC);
    all[0] = record0({ kf8: false, book: book, textLen: text.length, nText: nText, firstNonBook: firstRes, firstRes: nRes ? firstRes : 0xffffffff, uid: 0x434f4c, lang: book.lang, flis: flis, fcis: fc, nRes: nRes });
    return pdb(book.title || "Libro", all);
  }

  /* ================= AZW3 (KF8) ================= */
  function buildKf8(book) {
    var emb = function (h) {
      return h.replace(/<img src="res:(\d+)"([^>]*)\/>/g, function (m, n, rest) {
        var im = book.images[+n]; return '<img src="kindle:embed:' + b32(+n + 1, 4) + "?mime=" + im.mime + '"' + rest + "/>";
      });
    };
    var cssBytes = b(CSS);
    var flow0 = [], parts = [], pos = 0, fid = 0, frags = [];
    book.chapters.forEach(function (c, ci) {
      var skelHead = '<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>' + escx(c.title || book.title) + '</title><link rel="stylesheet" type="text/css" href="kindle:flow:0001?mime=text/css"/></head><body aid="' + b32(ci, 4) + '">';
      var skel = b(skelHead + "</body></html>"), ins = b(skelHead).length;
      /* il corpo si spezza in blocchi da circa 8 KB, mai in mezzo a un elemento */
      var chunks = [], curc = "";
      c.pieces.forEach(function (p) { p = emb(p); if (curc && b(curc + p).length > 8192) { chunks.push(curc); curc = ""; } curc += p; });
      if (curc || !chunks.length) chunks.push(curc || "<p></p>");
      var cb = chunks.map(b);
      var part = { skelOff: pos, skelLen: skel.length, firstFid: fid, nFrag: cb.length, frags: [], total: skel.length + cb.reduce(function (a, x) { return a + x.length; }, 0) };
      var insert = pos + ins, inner = 0;
      cb.forEach(function (x) {
        part.frags.push({ insert: insert, fid: fid, seq: part.frags.length, off: inner, len: x.length });
        insert += x.length; inner += x.length; fid++;
      });
      flow0.push(skel); cb.forEach(function (x) { flow0.push(x); });
      parts.push(part); pos += part.total;
    });
    var f0 = cat(flow0), text = cat([f0, cssBytes]);
    var flows = [f0.length, cssBytes.length];
    var recs = textRecords(text), nText = recs.length;
    /* indici */
    var skelEntries = parts.map(function (p, i) { return { name: "SKEL" + String(i).padStart(6, "0"), tags: { 1: [p.nFrag], 6: [p.skelOff, p.skelLen] } }; });
    var skelIdx = indx([[1, 1, 3], [6, 2, 12]], skelEntries, []);
    var selectors = [], fragEntries = [];
    parts.forEach(function (p, pi) {
      p.frags.forEach(function (f) {
        selectors.push("P-//*[@aid='" + b32(pi, 4) + "']");
        fragEntries.push({ name: String(f.insert).padStart(10, "0"), tags: { 2: [selectors.length - 1], 3: [pi], 4: [f.fid], 6: [f.off, f.len] }, sel: selectors.length - 1 });
      });
    });
    var fragIdx = indx([[2, 1, 1], [3, 1, 2], [4, 1, 4], [6, 2, 8]], fragEntries.map(function (e, i) { e.tags[2] = [0]; return e; }), selectors);
    fragEntries.forEach(function (e, i) { e.tags[2] = [fragIdx.cncxOff[i]]; });
    fragIdx = indx([[2, 1, 1], [3, 1, 2], [4, 1, 4], [6, 2, 8]], fragEntries, selectors);
    var tocLinks = book.toc.length ? book.toc : book.chapters.map(function (c, i) { return { label: c.title || String(i + 1), chapter: i }; });
    var labels = tocLinks.map(function (t) { return t.label; });
    var ncxEntries = tocLinks.map(function (t, i) {
      var p = parts[t.chapter];
      return { name: String(i).padStart(3, "0"), tags: { 1: [p.skelOff], 2: [p.total], 3: [0], 4: [0], 6: [p.firstFid, 0] } };
    });
    var ncxIdx = indx([[1, 1, 1], [2, 1, 2], [3, 1, 4], [4, 1, 8], [6, 2, 16]], ncxEntries.map(function (e) { return e; }), labels);
    ncxEntries.forEach(function (e, i) { e.tags[3] = [ncxIdx.cncxOff[i]]; });
    ncxIdx = indx([[1, 1, 1], [2, 1, 2], [3, 1, 4], [4, 1, 8], [6, 2, 16]], ncxEntries, labels);
    /* sequenza dei record */
    var all = [null].concat(recs);
    var ncx = all.length; ncxIdx.records.forEach(function (r) { all.push(r); });
    var skel = all.length; skelIdx.records.forEach(function (r) { all.push(r); });
    var frag = all.length; fragIdx.records.forEach(function (r) { all.push(r); });
    var fd = all.length; all.push(fdst(flows));
    var firstRes = all.length;
    book.images.forEach(function (im) { all.push(im.data); });
    var flis = all.length; all.push(FLIS);
    var fc = all.length; all.push(fcis(text.length));
    all.push(EOFREC);
    all[0] = record0({ kf8: true, book: book, textLen: text.length, nText: nText, firstNonBook: nText + 1, firstRes: book.images.length ? firstRes : 0xffffffff, uid: 0x434f4c, lang: book.lang, flis: flis, fcis: fc, nRes: book.images.length, fdst: fd, nFlows: flows.length, ncx: ncx, frag: frag, skel: skel });
    return pdb(book.title || "Libro", all);
  }

  window.ColoKindle = { build: function (book, kind) { return kind === "azw3" ? buildKf8(book) : buildMobi(book); } };
})();
