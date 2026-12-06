/* Colophon – conversione file. Caricato solo quando serve (accordion «Converti file»).
   Tutto avviene nel browser: nessun file viene inviato a un server.
   Idea: ogni formato in ingresso diventa un EPUB, ogni formato in uscita parte da un EPUB. */
(function () {
  "use strict";
  var XH = "http://www.w3.org/1999/xhtml";

  /* ---------- utilità ---------- */
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function stem(n) { return String(n || "libro").replace(/\.[^.]+$/, ""); }
  function ext(n) { var m = /\.([^.\/]+)$/.exec(n || ""); return m ? m[1].toLowerCase() : ""; }
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var e = document.createElement("script"); e.src = src; e.onload = ok;
      e.onerror = function () { ko(new Error("script " + src)); };
      document.head.appendChild(e);
    });
  }
  function readText(file) {
    return file.arrayBuffer().then(function (b) {
      var u = new Uint8Array(b), enc = "utf-8";
      if (u[0] === 0xFF && u[1] === 0xFE) enc = "utf-16le"; else if (u[0] === 0xFE && u[1] === 0xFF) enc = "utf-16be";
      var s = new TextDecoder(enc).decode(u);
      if (enc === "utf-8" && s.indexOf("�") >= 0) { try { s = new TextDecoder("windows-1252").decode(u); } catch (e) {} }
      return s.replace(/^﻿/, "");
    });
  }
  function b64ToBytes(b64) {
    var bin = atob(b64.replace(/\s+/g, "")), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function uid() {
    var a = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    var h = Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    return "urn:uuid:" + h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-a" + h.slice(17, 20) + "-" + h.slice(20, 32);
  }
  var MIME_EXT = { "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/gif": "gif", "image/svg+xml": "svg", "image/webp": "webp" };

  /* ---------- pulizia HTML → XHTML ---------- */
  var OK_TAGS = "p h1 h2 h3 h4 h5 h6 ul ol li blockquote pre code em strong i b u s sub sup br hr a img table thead tbody tr td th caption div span figure figcaption dl dt dd small cite q abbr".split(" ");
  var VOID = { br: 1, hr: 1, img: 1 };
  var SKIP = { script: 1, style: 1, head: 1, noscript: 1, iframe: 1, object: 1, embed: 1, form: 1, input: 1, button: 1, select: 1, textarea: 1, svg: 1, math: 1, audio: 1, video: 1, canvas: 1, template: 1, link: 1, meta: 1, title: 1 };
  var MAP = { section: "div", article: "div", main: "div", header: "div", footer: "div", aside: "div", nav: "div", center: "div", font: "span", mark: "span", tt: "code", strike: "s", del: "s", ins: "u", big: "span", dfn: "em", var: "em", kbd: "code", samp: "code", label: "span", address: "p", legend: "p", fieldset: "div", details: "div", summary: "p", picture: "span" };

  /* Converte un albero DOM in XHTML. opts.img(src, alt) restituisce il nuovo src (o null per scartare l'immagine). */
  function clean(node, opts) {
    var out = [];
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { out.push(esc(c.nodeValue.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, ""))); continue; }
        if (c.nodeType !== 1) continue;
        var t = c.localName.toLowerCase();
        if (SKIP[t]) continue;
        if (MAP[t]) t = MAP[t];
        if (t === "img") {
          var src = c.getAttribute("src") || "", alt = c.getAttribute("alt") || "";
          var ns = opts.img ? opts.img(src, alt) : null;
          if (ns) out.push('<img src="' + esc(ns) + '" alt="' + esc(alt) + '"/>');
          else if (alt) out.push(esc(alt));
          continue;
        }
        if (OK_TAGS.indexOf(t) < 0) { walk(c); continue; }
        var at = "";
        if (t === "a") {
          var h = (c.getAttribute("href") || "").trim();
          if (/^(https?:|mailto:)/i.test(h)) at = ' href="' + esc(h) + '"';
        } else if ((t === "td" || t === "th")) {
          var cs = parseInt(c.getAttribute("colspan"), 10), rs = parseInt(c.getAttribute("rowspan"), 10);
          if (cs > 1 && cs < 100) at += ' colspan="' + cs + '"';
          if (rs > 1 && rs < 100) at += ' rowspan="' + rs + '"';
        } else if (t === "ol") {
          var st = parseInt(c.getAttribute("start"), 10);
          if (st > 1 && st < 100000) at = ' start="' + st + '"';
        }
        if (t === "a" && !at) { walk(c); continue; }
        if (VOID[t]) { out.push("<" + t + at + "/>"); continue; }
        if (t === "div" || t === "span") { walk(c); continue; } /* contenitori inutili: se ne tiene il contenuto */
        out.push("<" + t + at + ">"); walk(c); out.push("</" + t + ">");
      }
    })(node);
    return out.join("");
  }

  /* Divide l'HTML pulito in capitoli, in base ai titoli. */
  function splitChapters(bodyNode, cleanOpts, fallbackTitle) {
    /* Se i blocchi sono dentro contenitori (div/section), si scende finché non si trovano titoli */
    var root = bodyNode;
    for (var guard = 0; guard < 6; guard++) {
      var hs = root.querySelectorAll("h1,h2");
      var kids = Array.prototype.filter.call(root.children, function (k) { return !SKIP[k.localName]; });
      if (kids.length === 1 && /^(div|section|article|main)$/i.test(kids[0].localName) && !(/^h[1-6]$/i.test(kids[0].localName))) root = kids[0]; else break;
    }
    var kids2 = Array.prototype.slice.call(root.childNodes);
    var level = root.querySelectorAll(":scope > h1").length > 1 ? "h1" : (root.querySelectorAll(":scope > h2").length > 1 ? "h2" : (root.querySelectorAll(":scope > h1").length === 1 ? "h1" : ""));
    var chapters = [], cur = null;
    function start(title) { cur = { title: title, parts: [] }; chapters.push(cur); }
    kids2.forEach(function (k) {
      if (k.nodeType === 1 && level && k.localName.toLowerCase() === level) {
        /* un unico h1 iniziale resta nel primo capitolo, non crea una pagina a sé */
        start((k.textContent || "").replace(/\s+/g, " ").trim());
      }
      if (!cur) start("");
      var wrap = document.createElement("div"); wrap.appendChild(k.cloneNode(true));
      cur.parts.push(clean(wrap, cleanOpts));
    });
    chapters = chapters.map(function (c) { return { title: c.title, html: c.parts.join("") }; })
      .filter(function (c) { return c.html.replace(/<[^>]*>/g, "").trim() || /<img/.test(c.html); });
    chapters.forEach(function (c, i) { if (!c.title) c.title = i === 0 ? (fallbackTitle || "") : ("" + (i + 1)); });
    if (!chapters.length) chapters.push({ title: fallbackTitle || "", html: "<p></p>" });
    return chapters;
  }

  /* ---------- costruzione EPUB ---------- */
  var CSS = "body{line-height:1.5;margin:0 5%}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.4em 0 .6em;text-align:left}p{margin:0 0 .8em}img{max-width:100%;height:auto}blockquote{margin:1em 2em}pre{white-space:pre-wrap;font-size:.9em}table{border-collapse:collapse;margin:1em 0}td,th{border:1px solid #888;padding:.25em .5em}\n";

  /* book: {title, author, lang, desc, chapters:[{title,html}], images:[{name,mime,data}], cover:{mime,data}|null} */
  function buildEpub(book) {
    var z = new JSZip();
    z.file("mimetype", "application/epub+zip", { compression: "STORE" });
    z.file("META-INF/container.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
    var id = uid(), lang = book.lang || "it", title = book.title || "Senza titolo";
    var man = [], spine = [];
    man.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
    man.push('<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>');
    man.push('<item id="css" href="style.css" media-type="text/css"/>');
    z.file("OEBPS/style.css", CSS);
    function page(t, body) {
      return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="' + XH + '" xmlns:epub="http://www.idpf.org/2007/ops" lang="' + esc(lang) + '" xml:lang="' + esc(lang) + '"><head><meta charset="utf-8"/><title>' + esc(t) + '</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>' + body + '</body></html>';
    }
    var coverId = "";
    book.images.forEach(function (im, i) {
      z.file("OEBPS/images/" + im.name, im.data);
      man.push('<item id="img' + i + '" href="images/' + esc(im.name) + '" media-type="' + im.mime + '"/>');
    });
    if (book.cover) {
      var ce = MIME_EXT[book.cover.mime] || "jpg", cname = "cover." + ce;
      z.file("OEBPS/images/" + cname, book.cover.data);
      man.push('<item id="cover-image" href="images/' + cname + '" media-type="' + book.cover.mime + '" properties="cover-image"/>');
      coverId = "cover-image";
    }
    var nav = [], ncx = [];
    book.chapters.forEach(function (c, i) {
      var f = "ch" + String(i + 1).padStart(3, "0") + ".xhtml";
      var heading = c.title && !/^<h[1-6][ >]/.test(c.html) ? "" : "";
      z.file("OEBPS/" + f, page(c.title || title, c.html));
      man.push('<item id="c' + (i + 1) + '" href="' + f + '" media-type="application/xhtml+xml"/>');
      spine.push('<itemref idref="c' + (i + 1) + '"/>');
      var label = c.title || (i === 0 ? title : String(i + 1));
      nav.push('<li><a href="' + f + '">' + esc(label) + '</a></li>');
      ncx.push('<navPoint id="n' + (i + 1) + '" playOrder="' + (i + 1) + '"><navLabel><text>' + esc(label) + '</text></navLabel><content src="' + f + '"/></navPoint>');
    });
    z.file("OEBPS/nav.xhtml", page(title, '<nav epub:type="toc" id="toc"><h1>' + esc(book.tocTitle || "Indice") + '</h1><ol>' + nav.join("") + '</ol></nav>'));
    z.file("OEBPS/toc.ncx", '<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + id + '"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>' + esc(title) + '</text></docTitle><navMap>' + ncx.join("") + '</navMap></ncx>');
    var now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    var opf = '<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bid" xml:lang="' + esc(lang) + '"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">' +
      '<dc:identifier id="bid">' + id + '</dc:identifier><dc:title>' + esc(title) + '</dc:title>' +
      (book.author ? '<dc:creator>' + esc(book.author) + '</dc:creator>' : '') +
      '<dc:language>' + esc(lang) + '</dc:language>' +
      (book.desc ? '<dc:description>' + esc(book.desc) + '</dc:description>' : '') +
      '<meta property="dcterms:modified">' + now + '</meta>' +
      (coverId ? '<meta name="cover" content="cover-image"/>' : '') +
      '</metadata><manifest>' + man.join("") + '</manifest><spine toc="ncx">' + spine.join("") + '</spine></package>';
    z.file("OEBPS/content.opf", opf);
    return z.generateAsync({ type: "blob", mimeType: "application/epub+zip", compression: "DEFLATE", compressionOptions: { level: 6 } });
  }

  /* Raccoglie le immagini incorporate (data:) e restituisce il callback per clean() */
  function imgCollector() {
    var images = [], seen = {};
    return {
      images: images,
      img: function (src) {
        var m = /^data:(image\/(?:jpeg|jpg|png|gif|webp|svg\+xml));base64,([A-Za-z0-9+\/=\s]+)$/i.exec(src);
        if (!m) return null;
        var key = m[1] + m[2].length + m[2].slice(0, 64) + m[2].slice(-64);
        if (seen[key]) return "images/" + seen[key];
        var mime = m[1].toLowerCase(); if (mime === "image/jpg") mime = "image/jpeg";
        var name = "img" + String(images.length + 1).padStart(3, "0") + "." + MIME_EXT[mime];
        try { images.push({ name: name, mime: mime, data: b64ToBytes(m[2]) }); } catch (e) { return null; }
        seen[key] = name; return "images/" + name;
      }
    };
  }

  function metaFromDoc(d, key) { var e = d.querySelector('meta[name="' + key + '"]'); return e ? (e.getAttribute("content") || "").trim() : ""; }

  /* ---------- da HTML ---------- */
  function htmlToBook(html, name, extra) {
    var d = new DOMParser().parseFromString(html, "text/html");
    var col = imgCollector();
    var title = (d.title || "").trim() || (extra && extra.title) || stem(name);
    var h1 = d.body.querySelector("h1");
    if (!d.title && h1 && !(extra && extra.title)) title = (h1.textContent || "").trim() || title;
    var chapters = splitChapters(d.body, { img: col.img }, title);
    return {
      title: title, author: (extra && extra.author) || metaFromDoc(d, "author"),
      lang: (extra && extra.lang) || (d.documentElement.getAttribute("lang") || "").trim() || "",
      desc: metaFromDoc(d, "description"), chapters: chapters, images: col.images, cover: null
    };
  }

  /* ---------- da Markdown ---------- */
  function mdToBook(text, name) {
    var p = window.marked ? Promise.resolve() : loadScript("lib/marked.umd.js");
    return p.then(function () {
      var html = marked.parse(text, { gfm: true, breaks: false });
      var b = htmlToBook("<!DOCTYPE html><html><body>" + html + "</body></html>", name);
      return b;
    });
  }

  /* ---------- da testo semplice ---------- */
  function txtToBook(text, name) {
    text = text.replace(/\r\n?/g, "\n");
    var blocks = text.split(/\n[ \t]*\n+/), html = [], first = true;
    var titleRe = /^(capitolo|chapter|parte|part|libro|book|prologo|prologue|epilogo|epilogue|introduzione|introduction|prefazione|preface)\b.{0,60}$/i;
    blocks.forEach(function (b) {
      var t = b.replace(/^\n+|\n+$/g, "");
      if (!t.trim()) return;
      var one = t.replace(/\s*\n\s*/g, " ").trim();
      var oneLine = t.indexOf("\n") < 0, caps = /^[A-ZÀ-Ý0-9 '’:\-–—.]{3,50}$/.test(one) && /[A-ZÀ-Ý]/.test(one);
      if (/^(\*\s*){3,}$|^(-\s*){3,}$|^_{3,}$|^={3,}$/.test(one)) {
        html.push("<hr/>");
      } else if (oneLine && one.length <= 70 && !/[.!?;,]$/.test(one) && (titleRe.test(one) || caps)) {
        html.push("<h1>" + esc(one) + "</h1>");
      } else {
        html.push("<p>" + esc(one) + "</p>");
      }
      first = false;
    });
    var d = "<!DOCTYPE html><html><body>" + html.join("") + "</body></html>";
    var b = htmlToBook(d, name, { title: stem(name) });
    b.title = stem(name);
    return b;
  }

  /* ---------- da FB2 ---------- */
  function fb2ToBook(text, name) {
    var x = new DOMParser().parseFromString(text, "application/xml");
    if (x.getElementsByTagName("parsererror").length) throw new Error("fb2");
    function first(root, tag) { return root ? root.getElementsByTagName(tag)[0] : null; }
    function txt(e) { return e ? (e.textContent || "").replace(/\s+/g, " ").trim() : ""; }
    var ti = first(first(x, "description"), "title-info");
    var title = txt(first(ti, "book-title")) || stem(name);
    var au = first(ti, "author"), author = "";
    if (au) author = ["first-name", "middle-name", "last-name"].map(function (t) { return txt(first(au, t)); }).filter(Boolean).join(" ") || txt(first(au, "nickname"));
    var lang = txt(first(ti, "lang"));
    var annE = first(ti, "annotation"), desc = txt(annE);
    var bins = {};
    Array.prototype.forEach.call(x.getElementsByTagName("binary"), function (b) {
      var id = b.getAttribute("id"), ct = (b.getAttribute("content-type") || "").toLowerCase();
      if (id && /^image\//.test(ct)) bins[id] = "data:" + ct + ";base64," + (b.textContent || "").replace(/\s+/g, "");
    });
    function href(e) { return (e.getAttribute("l:href") || e.getAttribute("xlink:href") || e.getAttribute("href") || "").replace(/^#/, ""); }
    var col = imgCollector();
    function inline(e) {
      var s = "";
      for (var c = e.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { s += esc(c.nodeValue); continue; }
        if (c.nodeType !== 1) continue;
        var t = c.localName;
        if (t === "emphasis") s += "<em>" + inline(c) + "</em>";
        else if (t === "strong") s += "<strong>" + inline(c) + "</strong>";
        else if (t === "strikethrough") s += "<s>" + inline(c) + "</s>";
        else if (t === "sub") s += "<sub>" + inline(c) + "</sub>";
        else if (t === "sup") s += "<sup>" + inline(c) + "</sup>";
        else if (t === "code") s += "<code>" + inline(c) + "</code>";
        else if (t === "a") { var h = c.getAttribute("l:href") || c.getAttribute("xlink:href") || c.getAttribute("href") || ""; s += /^https?:/i.test(h) ? '<a href="' + esc(h) + '">' + inline(c) + "</a>" : inline(c); }
        else if (t === "image") { var im = bins[href(c)]; if (im) s += '<img src="' + im + '" alt=""/>'; }
        else s += inline(c);
      }
      return s;
    }
    function block(e, depth) {
      var s = "";
      for (var c = e.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 1) continue;
        var t = c.localName;
        if (t === "title") { var lv = Math.min(Math.max(depth, 1), 6); s += "<h" + lv + ">" + Array.prototype.map.call(c.children, function (p) { return inline(p); }).join(" ") + "</h" + lv + ">"; }
        else if (t === "epigraph" || t === "cite") s += "<blockquote>" + block(c, depth) + "</blockquote>";
        else if (t === "p" || t === "subtitle" || t === "text-author") s += (t === "subtitle" ? "<p><strong>" : "<p>") + inline(c) + (t === "subtitle" ? "</strong></p>" : "</p>");
        else if (t === "empty-line") s += "<p>&#160;</p>";
        else if (t === "poem") s += "<blockquote>" + block(c, depth) + "</blockquote>";
        else if (t === "stanza") s += block(c, depth);
        else if (t === "v") s += "<p>" + inline(c) + "</p>";
        else if (t === "image") { var im = bins[href(c)]; if (im) s += '<p><img src="' + im + '" alt=""/></p>'; }
        else if (t === "section") s += block(c, depth + 1);
        else if (t === "annotation") s += block(c, depth);
        else if (t === "table") s += "<table>" + Array.prototype.map.call(c.getElementsByTagName("tr"), function (r) { return "<tr>" + Array.prototype.map.call(r.children, function (cell) { return "<" + cell.localName + ">" + inline(cell) + "</" + cell.localName + ">"; }).join("") + "</tr>"; }).join("") + "</table>";
      }
      return s;
    }
    var chapters = [];
    Array.prototype.forEach.call(x.getElementsByTagName("body"), function (bd) {
      if (bd.getAttribute("name") === "notes") return;
      var secs = Array.prototype.filter.call(bd.children, function (k) { return k.localName === "section"; });
      var head = "";
      Array.prototype.forEach.call(bd.children, function (k) { if (k.localName === "title") head += "<h1>" + Array.prototype.map.call(k.children, inline).join(" ") + "</h1>"; if (k.localName === "epigraph") head += "<blockquote>" + block(k, 1) + "</blockquote>"; });
      if (!secs.length) { chapters.push({ title: "", html: head + block(bd, 1) }); return; }
      secs.forEach(function (sc, i) {
        var tt = first(sc, "title"), t = txt(tt);
        var h = block(sc, 1);
        chapters.push({ title: t, html: (i === 0 ? head : "") + h });
      });
    });
    /* le immagini FB2 sono data URI: passano da clean() per diventare file dell'EPUB */
    var out = chapters.map(function (c) {
      var wrap = new DOMParser().parseFromString("<!DOCTYPE html><html><body>" + c.html.replace(/&#160;/g, "&nbsp;") + "</body></html>", "text/html").body;
      return { title: c.title, html: clean(wrap, { img: col.img }) };
    }).filter(function (c) { return c.html.replace(/<[^>]*>/g, "").trim() || /<img/.test(c.html); });
    if (!out.length) throw new Error("fb2 vuoto");
    var cover = null, cp = first(ti, "coverpage"), ci = cp && first(cp, "image");
    if (ci && bins[href(ci)]) {
      var m = /^data:(image\/[a-z+]+);base64,(.*)$/.exec(bins[href(ci)]);
      if (m && MIME_EXT[m[1]]) cover = { mime: m[1], data: b64ToBytes(m[2]) };
    }
    return { title: title, author: author, lang: lang, desc: desc, chapters: out, images: col.images, cover: cover };
  }


  /* ---------- da MOBI / AZW / AZW3 (senza DRM) ---------- */
  function sniffImg(u) {
    if (u[0] === 0xFF && u[1] === 0xD8) return "image/jpeg";
    if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return "image/png";
    if (u[0] === 0x47 && u[1] === 0x49 && u[2] === 0x46) return "image/gif";
    return null;
  }
  function mobiToBook(file, name) {
    /* controllo DRM sull'intestazione, prima di leggere il testo */
    return file.slice(0, 90).arrayBuffer().then(function (hb) {
      var v = new DataView(hb);
      if (String.fromCharCode.apply(null, new Uint8Array(hb, 60, 8)) !== "BOOKMOBI") throw new Error("formato");
      var off = v.getUint32(78);
      return file.slice(off, off + 16).arrayBuffer().then(function (rb) {
        if (new DataView(rb).getUint16(12) !== 0) throw new Error("drm");
      });
    }).then(function () { return import("./mobi.js"); }).then(function (mod) {
      var unzlib = function (d) { return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
      return new mod.MOBI({ unzlib: unzlib }).open(file);
    }).then(function (bk) {
      var mobi = bk.mobi, secs = bk.sections.map(function (s, i) { return { i: i, s: s }; }).filter(function (x) { return x.s.createDocument; });
      if (!secs.length) throw new Error("vuoto");
      var kf8 = !!(mobi.headers.kf8);
      function resIndex(src, el) {
        var m;
        if (kf8) { m = /^kindle:embed:(\w+)/.exec(src || ""); return m ? parseInt(m[1], 32) - 1 : -1; }
        var r = el.getAttribute("recindex"); return r ? parseInt(r, 10) - 1 : -1;
      }
      /* titoli dall'indice del libro, se c'è */
      var titles = {};
      (function flat(list) {
        (list || []).forEach(function (t) {
          try { var ix = bk.splitTOCHref(t.href)[0]; if (ix >= 0 && !titles[ix] && t.label) titles[ix] = String(t.label).replace(/\s+/g, " ").trim(); } catch (e) {}
          flat(t.subitems);
        });
      })(bk.toc);
      var res = {}; /* indice risorsa → {name,mime,data} oppure null */
      var imgs = [];
      return secs.reduce(function (p, x) {
        return p.then(function () { return x.s.createDocument(); }).then(function (d) { x.doc = d; });
      }, Promise.resolve()).then(function () {
        var need = {};
        secs.forEach(function (x) {
          Array.prototype.forEach.call(x.doc.getElementsByTagName("img"), function (im) {
            var k = resIndex(im.getAttribute("src"), im);
            if (k >= 0) { need[k] = 1; im.setAttribute("src", "res:" + k); }
          });
        });
        return Object.keys(need).reduce(function (p, k) {
          return p.then(function () { return mobi.loadResource(+k); }).then(function (buf) {
            var u = new Uint8Array(buf), mime = sniffImg(u);
            if (mime) { var nm = "img" + String(imgs.length + 1).padStart(3, "0") + "." + MIME_EXT[mime]; imgs.push({ name: nm, mime: mime, data: u }); res[k] = "images/" + nm; }
          }).catch(function () {});
        }, Promise.resolve());
      }).then(function () {
        var chapters = [];
        var cl = { img: function (src) { var m = /^res:(\d+)$/.exec(src); return m ? res[m[1]] || null : null; } };
        secs.forEach(function (x) {
          var body = x.doc.body; if (!body) return;
          var html = clean(body, cl);
          if (!html.replace(/<[^>]*>/g, "").trim() && !/<img/.test(html)) return;
          var h = body.querySelector("h1,h2,h3"), t = titles[x.i] || (h ? (h.textContent || "").replace(/\s+/g, " ").trim() : "");
          chapters.push({ title: t, html: html, body: body });
        });
        /* un solo blocco senza interruzioni: si prova a dividerlo dai titoli */
        if (chapters.length === 1) {
          var fb = (bk.metadata && bk.metadata.title) || stem(name);
          chapters = splitChapters(chapters[0].body, cl, fb);
        }
        chapters = chapters.map(function (c, i) { return { title: c.title || (i === 0 ? "" : ""), html: c.html }; });
        var md = bk.metadata || {};
        var lang = Array.isArray(md.language) ? md.language[0] : md.language;
        return Promise.resolve(bk.getCover ? bk.getCover().catch(function () { return null; }) : null).then(function (cb) {
          return (cb ? cb.arrayBuffer() : Promise.resolve(null)).then(function (cbuf) {
            var cover = null;
            if (cbuf) { var u = new Uint8Array(cbuf), m = sniffImg(u); if (m) cover = { mime: m, data: u }; }
            return {
              title: (md.title || "").trim() || stem(name),
              author: Array.isArray(md.author) ? md.author.join(", ") : (md.author || ""),
              lang: (lang || "").toString().slice(0, 12), desc: md.description || "",
              chapters: chapters, images: imgs, cover: cover
            };
          });
        });
      });
    });
  }


  /* ---------- da PDF (solo testo; niente OCR) ---------- */
  var pdfLib = null;
  function loadPdf() {
    if (pdfLib) return pdfLib;
    pdfLib = import("./pdf/pdf.min.mjs").then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL("pdf/pdf.worker.min.mjs", document.baseURI.replace(/[^\/]*$/, "") + "lib/").href;
      return m;
    });
    pdfLib.catch(function () { pdfLib = null; });
    return pdfLib;
  }
  function pdfToBook(file, name, opts) {
    var progress = (opts && opts.progress) || function () {};
    return Promise.all([loadPdf(), file.arrayBuffer()]).then(function (r) {
      var task = r[0].getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false, useSystemFonts: false, disableFontFace: true });
      return task.promise.catch(function (e) { throw new Error(e && e.name === "PasswordException" ? "password" : "pdf"); });
    }).then(function (pdf) {
      var lines = [], pages = pdf.numPages, chars = 0;
      function page(n) {
        if (n > pages) return Promise.resolve();
        progress(n, pages);
        return pdf.getPage(n).then(function (pg) {
          var vp = pg.getViewport({ scale: 1 });
          return pg.getTextContent().then(function (tc) {
            var cur = null;
            function close() { if (cur && cur.text.trim()) { cur.text = cur.text.replace(/\s+/g, " ").trim(); lines.push(cur); } cur = null; }
            tc.items.forEach(function (it) {
              if (typeof it.str !== "string") return;
              var t = it.transform, size = Math.hypot(t[0], t[1]) || it.height || 10;
              if (Math.abs(t[1]) > 0.3 * Math.abs(t[0])) return; /* testo ruotato (filigrane, margini) */
              if (!it.str) { if (it.hasEOL) close(); return; }
              var x = t[4], y = t[5];
              if (cur && Math.abs(y - cur.y) <= 0.4 * Math.max(size, cur.size)) {
                var gap = x - cur.endX;
                if (gap > 0.15 * size && !/\s$/.test(cur.text) && !/^\s/.test(it.str)) cur.text += " ";
                cur.text += it.str; cur.endX = x + it.width;
                cur.chars[size] = (cur.chars[size] || 0) + it.str.length;
              } else {
                close();
                cur = { text: it.str, x: x, y: y, endX: x + it.width, size: size, page: n, ph: vp.height, pw: vp.width, chars: {} };
                cur.chars[size] = it.str.length;
              }
              chars += it.str.length;
              if (it.hasEOL) close();
            });
            close();
            pg.cleanup();
          });
        }).then(function () { return page(n + 1); });
      }
      return page(1).then(function () {
        if (chars < 20 * pages) { try { pdf.loadingTask.destroy(); } catch (e) {} throw new Error("scan"); }
        return pdf.getMetadata().catch(function () { return null; }).then(function (md) {
          try { pdf.loadingTask.destroy(); } catch (e) {}
          var chapters = layoutPdf(lines, pages, opts);
          var info = (md && md.info) || {};
          var title = String(info.Title || "").trim();
          if (!title || /^(microsoft word|untitled|document)/i.test(title) || /\.(docx?|indd|pdf)$/i.test(title)) title = stem(name);
          return { title: title, author: String(info.Author || "").trim(), lang: "", desc: "", chapters: chapters, images: [], cover: null };
        });
      });
    });
  }
  /* righe di testo → capitoli (intestazioni, paragrafi, titoli) */
  function layoutPdf(lines, pages, opts) {
        lines.forEach(function (l) {
          var best = 0, bs = l.size; Object.keys(l.chars).forEach(function (k) { if (l.chars[k] > best) { best = l.chars[k]; bs = +k; } });
          l.size = Math.round(bs * 2) / 2;
        });
        /* intestazioni e piè di pagina: righe ai margini che si ripetono, o numeri di pagina */
        var keyCount = {};
        function key(l) { return l.text.replace(/\d+/g, "#").toLowerCase(); }
        function inMargin(l) { return l.y > l.ph * 0.91 || l.y < l.ph * 0.08; }
        lines.forEach(function (l) { if (inMargin(l)) { var k = key(l), s = keyCount[k] || (keyCount[k] = {}); s[l.page] = 1; } });
        var minRep = Math.max(3, Math.round(pages * 0.3));
        lines = lines.filter(function (l) {
          if (!inMargin(l)) return true;
          if (/^[-–—\s]*(pag\.?|page|p\.)?\s*\d{1,4}(\s*(\/|di|of)\s*\d{1,4})?[-–—\s]*$/i.test(l.text)) return false;
          return Object.keys(keyCount[key(l)]).length < minRep;
        });
        if (!lines.length) throw new Error("scan");
        /* corpo del testo: dimensione e margine sinistro più frequenti */
        var bySize = {}, byX = {};
        lines.forEach(function (l) { bySize[l.size] = (bySize[l.size] || 0) + l.text.length; });
        var body = +Object.keys(bySize).sort(function (a, b) { return bySize[b] - bySize[a]; })[0];
        lines.forEach(function (l) { if (l.size === body) { var k = Math.round(l.x / 2) * 2; byX[k] = (byX[k] || 0) + l.text.length; } });
        var left = +Object.keys(byX).sort(function (a, b) { return byX[b] - byX[a]; })[0] || 0;
        var maxW = 0; lines.forEach(function (l) { if (l.size === body && l.endX - l.x > maxW) maxW = l.endX - l.x; });
        var hs = {}; lines.forEach(function (l) { if (l.size >= body * 1.2) hs[l.size] = 1; });
        var hsizes = Object.keys(hs).map(Number).sort(function (a, b) { return b - a; });
        var chapRe = /^(capitolo|chapter|parte|part|libro|book|prologo|prologue|epilogo|epilogue|introduzione|introduction|prefazione|preface)\b.{0,50}$/i;
        function level(l) {
          if (l.size >= body * 1.2 && l.text.length <= 140) return Math.min(hsizes.indexOf(l.size) + 1, 3);
          if (l.text.length <= 60 && chapRe.test(l.text) && !/[,;]$/.test(l.text)) return 2;
          return 0;
        }
        var blocks = [], para = null, prev = null;
        function flush() { if (para) { blocks.push({ t: "p", text: para }); para = null; } }
        lines.forEach(function (l) {
          var lv = level(l);
          if (lv) {
            flush();
            var last = blocks[blocks.length - 1];
            if (last && last.t === "h" + lv && prev && prev.size === l.size && prev.page === l.page && Math.abs(prev.y - l.y) < l.size * 2) last.text += " " + l.text;
            else blocks.push({ t: "h" + lv, text: l.text });
            prev = l; return;
          }
          var brk = false;
          if (!para) brk = true;
          else if (prev.page !== l.page) brk = !( !/[.!?:;…»"”’)\]]$/.test(prev.text) && /^[a-zà-ÿ]/.test(l.text));
          else {
            var gap = prev.y - l.y;
            if (gap > Math.max(body, l.size) * 1.9) brk = true;
            else if (l.x > left + body * 0.8 && /[.!?…»"”’]$/.test(prev.text)) brk = true;
            else if (prev.endX - prev.x < maxW * 0.7 && /[.!?…»"”’:]$/.test(prev.text) && l.x <= left + body * 0.8) brk = true;
          }
          if (brk) { flush(); para = l.text; }
          else if (/[a-zà-ÿ]-$/.test(para) && /^[a-zà-ÿ]/.test(l.text)) para = para.slice(0, -1) + l.text;
          else para += " " + l.text;
          prev = l;
        });
        flush();
        /* capitoli: si divide al livello di titolo più alto che compare almeno due volte */
        var splitT = null;
        ["h1", "h2", "h3"].some(function (h) { if (blocks.filter(function (b) { return b.t === h; }).length >= 2) { splitT = h; return true; } });
        if (!blocks.length) throw new Error("scan");
        var chapters = [], curc = null;
        function startc(title) { curc = { title: title, html: [] }; chapters.push(curc); }
        blocks.forEach(function (b) {
          if (splitT && b.t === splitT) startc(b.text);
          else if (!curc) startc("");
          var tag = b.t === "p" ? "p" : (splitT === b.t ? "h1" : (b.t === "h1" ? "h1" : "h2"));
          curc.html.push("<" + tag + ">" + esc(b.text) + "</" + tag + ">");
        });
        if (!splitT && chapters.length === 1) {
          /* nessun titolo: si divide a blocchi di circa 150 paragrafi */
          var all = chapters[0].html, per = 150; chapters = [];
          for (var i = 0; i < all.length; i += per) chapters.push({ title: all.length > per ? (((opts && opts.partLabel) || "Parte") + " " + (chapters.length + 1)) : "", html: all.slice(i, i + per) });
        }
        chapters = chapters.map(function (ch) { return { title: ch.title, html: ch.html.join("") }; });
        return chapters;
  }

  /* ---------- da DOCX ---------- */
  function docxToBook(file, name) {
    var p = window.mammoth ? Promise.resolve() : loadScript("lib/mammoth.browser.min.js");
    return p.then(function () { return file.arrayBuffer(); }).then(function (buf) {
      var opts = {
        convertImage: mammoth.images.imgElement(function (im) {
          return im.read("base64").then(function (d) { return { src: "data:" + im.contentType + ";base64," + d }; });
        })
      };
      return Promise.all([
        mammoth.convertToHtml({ arrayBuffer: buf }, opts),
        JSZip.loadAsync(buf).then(function (z) { var f = z.file("docProps/core.xml"); return f ? f.async("string") : ""; }).catch(function () { return ""; })
      ]);
    }).then(function (r) {
      var core = r[1] ? new DOMParser().parseFromString(r[1], "application/xml") : null;
      function cp(tag) { var e = core && core.getElementsByTagName(tag)[0]; return e ? (e.textContent || "").trim() : ""; }
      var t = cp("dc:title"), a = cp("dc:creator"), l = cp("dc:language");
      return htmlToBook("<!DOCTYPE html><html><body>" + r[0].value + "</body></html>", name, { title: t || stem(name), author: a, lang: l });
    });
  }

  /* ---------- lettura di un EPUB (per le esportazioni) ---------- */
  function readEpub(z) {
    function dirOf(p) { var i = p.lastIndexOf("/"); return i < 0 ? "" : p.slice(0, i + 1); }
    function resolve(base, href) {
      href = decodeURIComponent((href || "").split("#")[0]);
      var parts = (dirOf(base) + href).split("/"), out = [];
      parts.forEach(function (s) { if (s === "..") out.pop(); else if (s && s !== ".") out.push(s); });
      return out.join("/");
    }
    var c = z.file("META-INF/container.xml");
    if (!c) return Promise.reject(new Error("container"));
    return c.async("string").then(function (s) {
      var rf = new DOMParser().parseFromString(s, "application/xml").getElementsByTagName("rootfile")[0];
      var opfPath = rf && rf.getAttribute("full-path");
      if (!opfPath || !z.file(opfPath)) throw new Error("opf");
      return z.file(opfPath).async("string").then(function (o) {
        var d = new DOMParser().parseFromString(o, "application/xml");
        function dc(n) { var e = d.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/", n); return Array.prototype.map.call(e, function (x) { return (x.textContent || "").trim(); }).filter(Boolean); }
        var man = {};
        Array.prototype.forEach.call(d.getElementsByTagNameNS("*", "item"), function (it) { man[it.getAttribute("id")] = { href: resolve(opfPath, it.getAttribute("href")), type: it.getAttribute("media-type") || "", props: it.getAttribute("properties") || "" }; });
        var spine = Array.prototype.map.call(d.getElementsByTagNameNS("*", "itemref"), function (r) { return man[r.getAttribute("idref")]; }).filter(function (m) { return m && /x?html/.test(m.type); });
        var cov = null, nav = null, ncx = null;
        Object.keys(man).forEach(function (k) {
          if (/cover-image/.test(man[k].props)) cov = man[k];
          if (/(^|\s)nav(\s|$)/.test(man[k].props)) nav = man[k];
          if (man[k].type === "application/x-dtbncx+xml") ncx = man[k];
        });
        if (!cov) {
          var mc = Array.prototype.filter.call(d.getElementsByTagNameNS("*", "meta"), function (m) { return m.getAttribute("name") === "cover"; })[0];
          if (mc && man[mc.getAttribute("content")]) cov = man[mc.getAttribute("content")];
        }
        return { title: dc("title")[0] || "", authors: dc("creator"), lang: dc("language")[0] || "", desc: dc("description")[0] || "", publisher: dc("publisher")[0] || "", date: dc("date")[0] || "", subjects: dc("subject"), spine: spine, resolve: resolve, cover: cov, nav: nav, ncx: ncx };
      });
    });
  }

  /* Legge i capitoli di un EPUB come alberi DOM (body) */
  function epubDocs(z, info) {
    return Promise.all(info.spine.map(function (m) {
      var f = z.file(m.href);
      return f ? f.async("string").then(function (s) {
        var d = new DOMParser().parseFromString(s, "application/xhtml+xml");
        if (d.getElementsByTagName("parsererror").length) d = new DOMParser().parseFromString(s, "text/html");
        return { path: m.href, body: d.body || d.documentElement };
      }) : null;
    })).then(function (a) { return a.filter(Boolean); });
  }

  /* true se il primo titolo del libro ripete già il titolo (evita il doppione in testa al file) */
  function titleRepeated(docs, info) {
    var h = docs[0] && docs[0].body.querySelector("h1,h2,h3");
    return !!(h && info.title && (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase() === info.title.replace(/\s+/g, " ").trim().toLowerCase());
  }

  /* ---------- verso TXT ---------- */
  function toTxt(docs, info) {
    var BLOCK = /^(p|div|h[1-6]|ul|ol|li|blockquote|pre|table|tr|section|article|figure|figcaption|dl|dt|dd|caption)$/;
    var out = [];
    function inl(n) {
      var s = "";
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) s += c.nodeValue.replace(/\s+/g, " ");
        else if (c.nodeType === 1) {
          var t = c.localName.toLowerCase();
          if (t === "br") s += "\n"; else if (t === "img") { var al = c.getAttribute("alt"); if (al) s += "[" + al + "]"; }
          else if (t === "td" || t === "th") s += inl(c) + " | "; else if (t === "script" || t === "style") { } else s += inl(c);
        }
      }
      return s;
    }
    function walk(n, ctx) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 1) continue;
        var t = c.localName.toLowerCase();
        if (t === "script" || t === "style" || t === "nav") continue;
        if (t === "hr") { out.push("* * *"); continue; }
        if (t === "pre") { out.push(c.textContent.replace(/\n+$/, "")); continue; }
        if (/^h[1-6]$/.test(t)) { var h = inl(c).replace(/\s+/g, " ").trim(); if (h) out.push(/^h1$/.test(t) ? h.toUpperCase() : h); continue; }
        if (t === "ul" || t === "ol") {
          var i = 0, ls = []; Array.prototype.forEach.call(c.children, function (li) { i++; var s = inl(li).replace(/[ \t]+/g, " ").trim(); if (s) ls.push((t === "ol" ? i + ". " : "• ") + s); });
          if (ls.length) out.push(ls.join("\n"));
          continue;
        }
        if (t === "table") {
          var tr = Array.prototype.map.call(c.getElementsByTagName("tr"), function (r) { return inl(r).replace(/\s*\|\s*$/, "").replace(/[ \t]+/g, " ").trim(); }).filter(Boolean);
          if (tr.length) out.push(tr.join("\n"));
          continue;
        }
        if (t === "tr") { var r = inl(c).replace(/\s*\|\s*$/, "").replace(/[ \t]+/g, " ").trim(); if (r) out.push(r); continue; }
        if (t === "p" || t === "li" || t === "dt" || t === "dd" || t === "figcaption" || t === "caption") {
          var s2 = inl(c).replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim(); if (s2) out.push(t === "li" ? "• " + s2 : s2); continue;
        }
        if (t === "blockquote") { var b = []; var keep = out.length; walk(c, ctx); var q = out.splice(keep).map(function (x) { return x.replace(/^/gm, "    "); }); out.push.apply(out, q); continue; }
        var hasBlock = Array.prototype.some.call(c.children, function (k) { return BLOCK.test(k.localName.toLowerCase()); });
        if (hasBlock) walk(c, ctx);
        else { var s3 = inl(c).replace(/[ \t]+/g, " ").trim(); if (s3) out.push(s3); }
      }
    }
    docs.forEach(function (d, i) {
      if (i > 0) out.push("");
      walk(d.body, {});
    });
    var head = (info.title && !titleRepeated(docs, info) ? info.title.toUpperCase() + "\n" : "") + (info.authors.length ? info.authors.join(", ") + "\n" : "");
    return ((head ? head + "\n\n" : "") + out.join("\n\n").replace(/\n{4,}/g, "\n\n\n") + "\n").replace(/\u00AD/g, "");
  }

  /* ---------- verso Markdown ---------- */
  function toMd(docs, info) {
    function inl(n) {
      var s = "";
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { s += c.nodeValue.replace(/\s+/g, " ").replace(/([\\`*_\[\]<>])/g, "\\$1"); continue; }
        if (c.nodeType !== 1) continue;
        var t = c.localName.toLowerCase(), k = inl(c);
        if (t === "em" || t === "i" || t === "cite") s += k.trim() ? "*" + k.trim() + "*" : k;
        else if (t === "strong" || t === "b") s += k.trim() ? "**" + k.trim() + "**" : k;
        else if (t === "s" || t === "del" || t === "strike") s += k.trim() ? "~~" + k.trim() + "~~" : k;
        else if (t === "code") s += "`" + c.textContent + "`";
        else if (t === "br") s += "  \n";
        else if (t === "a") { var h = c.getAttribute("href") || ""; s += /^(https?:|mailto:)/i.test(h) ? "[" + k + "](" + h + ")" : k; }
        else if (t === "img") { var al = c.getAttribute("alt") || ""; if (al) s += "*[" + al + "]*"; }
        else if (t === "script" || t === "style") { }
        else s += k;
      }
      return s;
    }
    var out = [];
    function walk(n, pre) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 1) continue;
        var t = c.localName.toLowerCase();
        if (t === "script" || t === "style" || t === "nav") continue;
        if (t === "hr") { out.push(pre + "---"); continue; }
        if (t === "pre") { out.push(pre + "```\n" + c.textContent.replace(/\n+$/, "") + "\n" + pre + "```"); continue; }
        if (/^h[1-6]$/.test(t)) { var h = inl(c).replace(/\s+/g, " ").trim(); if (h) out.push(pre + "######".slice(0, +t[1]) + " " + h); continue; }
        if (t === "ul" || t === "ol") {
          var i = 0, ls = []; Array.prototype.forEach.call(c.children, function (li) { i++; var s = inl(li).replace(/[ \t]+/g, " ").trim(); if (s) ls.push(pre + (t === "ol" ? i + ". " : "- ") + s); });
          if (ls.length) out.push(ls.join("\n"));
          continue;
        }
        if (t === "table") {
          var rows = Array.prototype.map.call(c.getElementsByTagName("tr"), function (r) { return "| " + Array.prototype.map.call(r.children, function (x) { return inl(x).replace(/\|/g, "\\|").trim(); }).join(" | ") + " |"; });
          if (rows.length) { var cols = (rows[0].match(/\|/g) || []).length - 1; rows.splice(1, 0, "|" + " --- |".repeat(Math.max(cols, 1))); out.push(rows.join("\n")); }
          continue;
        }
        if (t === "blockquote") { var keep = out.length; walk(c, ""); var q = out.splice(keep).map(function (x) { return x.replace(/^/gm, "> "); }); out.push.apply(out, q); continue; }
        if (t === "p" || t === "li" || t === "dt" || t === "dd" || t === "figcaption") { var s2 = inl(c).replace(/[ \t]+/g, " ").trim(); if (s2) out.push(pre + s2); continue; }
        var hasBlock = Array.prototype.some.call(c.children, function (k) { return /^(p|div|h[1-6]|ul|ol|blockquote|pre|table|section|figure)$/.test(k.localName.toLowerCase()); });
        if (hasBlock) walk(c, pre); else { var s3 = inl(c).replace(/[ \t]+/g, " ").trim(); if (s3) out.push(pre + s3); }
      }
    }
    docs.forEach(function (d) { walk(d.body, ""); });
    var head = (info.title && !titleRepeated(docs, info) ? "# " + info.title + "\n\n" : "") + (info.authors.length ? "*" + info.authors.join(", ") + "*\n\n" : "");
    return (head + out.join("\n\n").replace(/\n{3,}/g, "\n\n") + "\n").replace(/\u00AD/g, "");
  }


  /* ---------- verso Kindle (MOBI / AZW3): prepara il libro per kindle.js ---------- */
  function readToc(z, info) {
    var src = info.nav || info.ncx; if (!src || !z.file(src.href)) return Promise.resolve([]);
    return z.file(src.href).async("string").then(function (s) {
      var out = [];
      if (info.nav) {
        var d = new DOMParser().parseFromString(s, "application/xhtml+xml");
        if (d.getElementsByTagName("parsererror").length) d = new DOMParser().parseFromString(s, "text/html");
        var navs = Array.prototype.filter.call(d.getElementsByTagName("nav"), function (n) { return /toc/.test(n.getAttribute("epub:type") || n.getAttribute("type") || ""); });
        var nv = navs[0] || d.getElementsByTagName("nav")[0];
        if (nv) Array.prototype.forEach.call(nv.getElementsByTagName("a"), function (a) { out.push({ label: (a.textContent || "").replace(/\s+/g, " ").trim(), href: a.getAttribute("href") || "" }); });
      } else {
        var x = new DOMParser().parseFromString(s, "application/xml");
        Array.prototype.forEach.call(x.getElementsByTagName("navPoint"), function (p) {
          var l = p.getElementsByTagName("text")[0], ct = p.getElementsByTagName("content")[0];
          if (l && ct) out.push({ label: (l.textContent || "").replace(/\s+/g, " ").trim(), href: ct.getAttribute("src") || "" });
        });
      }
      return out.map(function (t) { return { label: t.label, path: info.resolve(src.href, t.href) }; });
    }).catch(function () { return []; });
  }

  function sniffBytes(u) {
    if (u[0] === 0xFF && u[1] === 0xD8) return "image/jpeg";
    if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return "image/png";
    if (u[0] === 0x47 && u[1] === 0x49 && u[2] === 0x46) return "image/gif";
    return null;
  }

  function toKindleBook(z, docs, info, opts) {
    var imgPaths = {};
    docs.forEach(function (d) { Array.prototype.forEach.call(d.body.getElementsByTagName("img"), function (im) { var s = im.getAttribute("src"); if (s && !/^data:/.test(s)) imgPaths[info.resolve(d.path, s)] = 1; }); });
    if (info.cover) imgPaths[info.cover.href] = 1;
    var keys = Object.keys(imgPaths), images = [], idx = {};
    return Promise.all(keys.map(function (k) {
      var f = z.file(k); if (!f) return null;
      return f.async("uint8array").then(function (u) { var m = sniffBytes(u); if (m) return { k: k, mime: m, data: u }; return null; });
    })).then(function (list) {
      /* la copertina per prima, così ha indice stabile */
      var cov = -1;
      list.filter(Boolean).sort(function (a, b) { return (info.cover && b.k === info.cover.href) - (info.cover && a.k === info.cover.href); }).forEach(function (it) {
        idx[it.k] = images.length; if (info.cover && it.k === info.cover.href) cov = images.length; images.push({ mime: it.mime, data: it.data });
      });
      return readToc(z, info).then(function (toc) {
        var inert = document.implementation.createHTMLDocument("");
        var chapters = docs.map(function (d) {
          var cl = { img: function (src) { var i = idx[info.resolve(d.path, src)]; return i === undefined ? null : "res:" + i; } };
          var pieces = [];
          (function split(n) {
            Array.prototype.forEach.call(n.childNodes, function (k) {
              if (k.nodeType === 1 && /^(div|section|article|main|body)$/i.test(k.localName) && Array.prototype.some.call(k.children, function (x) { return /^(p|h[1-6]|div|section|ul|ol|blockquote|pre|table|figure)$/i.test(x.localName); })) { split(k); return; }
              var w = inert.createElement("div"); w.appendChild(inert.importNode(k, true));
              var h = clean(w, cl); if (h) pieces.push(h);
            });
          })(d.body);
          var h = d.body.querySelector("h1,h2,h3");
          return { path: d.path, title: h ? (h.textContent || "").replace(/\s+/g, " ").trim() : "", pieces: pieces.length ? pieces : ["<p></p>"] };
        });
        var chIdx = {}; chapters.forEach(function (ch, i) { chIdx[ch.path] = i; });
        var tocOut = [];
        toc.forEach(function (t) { var ci = chIdx[t.path]; if (ci !== undefined && t.label) tocOut.push({ label: t.label, chapter: ci }); });
        chapters.forEach(function (ch, i) { var tt = tocOut.filter(function (t) { return t.chapter === i; })[0]; if (tt && !ch.title) ch.title = tt.label; });
        return {
          title: info.title || "Libro", authors: info.authors, lang: info.lang, desc: info.desc, publisher: info.publisher, date: info.date, subjects: info.subjects,
          tocTitle: (opts && opts.tocTitle) || "Indice", chapters: chapters, images: images, cover: cov, toc: tocOut
        };
      });
    });
  }

  /* ---------- verso HTML (un solo file, immagini incorporate) ---------- */
  function toHtml(z, docs, info, asParts) {
    var jobs = [], cache = {};
    function dataUri(path) {
      if (cache[path]) return cache[path];
      var f = z.file(path); if (!f) return null;
      var ext2 = ext(path), mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp" }[ext2];
      if (!mime) return null;
      cache[path] = f.async("base64").then(function (b) { return "data:" + mime + ";base64," + b; });
      return cache[path];
    }
    /* due passaggi: prima si cercano le immagini, poi si compone la pagina */
    var needed = {};
    docs.forEach(function (d) { Array.prototype.forEach.call(d.body.getElementsByTagName("img"), function (im) { var s = im.getAttribute("src"); if (s) needed[info.resolve(d.path, s)] = 1; }); });
    var keys = Object.keys(needed);
    return Promise.all(keys.map(function (k) { return Promise.resolve(dataUri(k)).then(function (u) { needed[k] = u; }); })).then(function () {
      var parts = docs.map(function (d) {
        return '<section>' + clean(d.body, { img: function (src) { return needed[info.resolve(d.path, src)] || null; } }) + '</section>';
      });
      if (asParts) return parts;
      return '<!DOCTYPE html>\n<html lang="' + esc(info.lang || "it") + '"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>' + esc(info.title || "") + '</title>' +
        (info.authors.length ? '<meta name="author" content="' + esc(info.authors.join(", ")) + '"/>' : "") +
        '<style>body{max-width:42em;margin:2em auto;padding:0 1em;font:1.125rem/1.6 Georgia,serif;color:#222}h1,h2,h3{line-height:1.25}img{max-width:100%;height:auto}blockquote{margin:1em 2em}pre{white-space:pre-wrap}table{border-collapse:collapse}td,th{border:1px solid #888;padding:.25em .5em}section{margin-bottom:3em}</style></head><body>' +
        parts.join("\n") + '</body></html>\n';
    });
  }

  /* ---------- verso DOCX ---------- */
  function toDocx(z, docs, info) {
    var rels = [], relN = 0, media = [];
    function rel(type, target, ext2) { relN++; rels.push('<Relationship Id="rId' + (relN + 10) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + type + '" Target="' + esc(target) + '"' + (ext2 ? ' TargetMode="External"' : '') + '/>'); return "rId" + (relN + 10); }
    var imgCache = {}, imgJobs = [];
    function imgSize(blob) {
      return new Promise(function (ok) {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () { var r = { w: im.naturalWidth, h: im.naturalHeight }; URL.revokeObjectURL(u); ok(r); };
        im.onerror = function () { URL.revokeObjectURL(u); ok(null); };
        im.src = u;
      });
    }
    var needed = {};
    docs.forEach(function (d) { Array.prototype.forEach.call(d.body.getElementsByTagName("img"), function (im) { var s = im.getAttribute("src"); if (s) needed[info.resolve(d.path, s)] = null; }); });
    var keys = Object.keys(needed);
    var mimes = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif" };
    return Promise.all(keys.map(function (k) {
      var f = z.file(k), e = ext(k);
      if (!f || !mimes[e]) return null; /* SVG/WebP: Word non li incorpora in modo affidabile */
      return f.async("uint8array").then(function (data) {
        return imgSize(new Blob([data], { type: mimes[e] })).then(function (sz) {
          if (!sz || !sz.w || !sz.h) return;
          var n = media.length + 1, fname = "image" + n + "." + (e === "jpeg" ? "jpg" : e);
          media.push({ name: fname, data: data });
          var rid = rel("image", "media/" + fname);
          var maxW = 5486400, w = Math.round(sz.w * 9525), h = Math.round(sz.h * 9525);
          if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
          if (h > 7000000) { w = Math.round(w * 7000000 / h); h = 7000000; }
          needed[k] = { rid: rid, n: n, w: w, h: h };
        });
      });
    })).then(function () {
      var body = [];
      function run(text, f) {
        if (!text) return "";
        var pr = (f.b ? "<w:b/>" : "") + (f.i ? "<w:i/>" : "") + (f.u ? '<w:u w:val="single"/>' : "") + (f.s ? "<w:strike/>" : "") + (f.code ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : "") + (f.sup ? '<w:vertAlign w:val="superscript"/>' : "") + (f.sub ? '<w:vertAlign w:val="subscript"/>' : "") + (f.link ? '<w:color w:val="0563C1"/><w:u w:val="single"/>' : "");
        return "<w:r>" + (pr ? "<w:rPr>" + pr + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + esc(text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")) + "</w:t></w:r>";
      }
      function runs(n, f, path) {
        var s = "";
        for (var c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) { s += run(c.nodeValue.replace(/\s+/g, " "), f); continue; }
          if (c.nodeType !== 1) continue;
          var t = c.localName.toLowerCase(), g = Object.assign({}, f);
          if (t === "em" || t === "i" || t === "cite") g.i = 1; else if (t === "strong" || t === "b") g.b = 1; else if (t === "u" || t === "ins") g.u = 1;
          else if (t === "s" || t === "del" || t === "strike") g.s = 1; else if (t === "code") g.code = 1; else if (t === "sup") g.sup = 1; else if (t === "sub") g.sub = 1;
          if (t === "br") { s += "<w:r><w:br/></w:r>"; continue; }
          if (t === "script" || t === "style") continue;
          if (t === "img") {
            var im = needed[info.resolve(path, c.getAttribute("src") || "")];
            if (im) s += '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + im.w + '" cy="' + im.h + '"/><wp:docPr id="' + im.n + '" name="Immagine ' + im.n + '" descr="' + esc(c.getAttribute("alt") || "") + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + im.n + '" name="image' + im.n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + im.rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + im.w + '" cy="' + im.h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
            continue;
          }
          if (t === "a") {
            var h = c.getAttribute("href") || "";
            if (/^(https?:|mailto:)/i.test(h)) { var rid = rel("hyperlink", h, true); g.link = 1; s += '<w:hyperlink r:id="' + rid + '">' + runs(c, g, path) + "</w:hyperlink>"; continue; }
          }
          s += runs(c, g, path);
        }
        return s;
      }
      function para(style, inner, extra) { return "<w:p><w:pPr>" + (style ? '<w:pStyle w:val="' + style + '"/>' : "") + (extra || "") + "</w:pPr>" + inner + "</w:p>"; }
      function hasImg(n) { return n.getElementsByTagName("img").length > 0; }
      function walk(n, path, ind) {
        for (var c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) { if (c.nodeValue.trim()) body.push(para("", run(c.nodeValue.replace(/\s+/g, " ").trim(), {}))); continue; }
          if (c.nodeType !== 1) continue;
          var t = c.localName.toLowerCase();
          if (t === "script" || t === "style" || t === "nav") continue;
          if (/^h[1-6]$/.test(t)) { var hh = runs(c, {}, path); if (hh) body.push(para("Heading" + t[1], hh)); continue; }
          if (t === "hr") { body.push(para("", run("* * *", {}), '<w:jc w:val="center"/>')); continue; }
          if (t === "pre") { c.textContent.replace(/\n+$/, "").split("\n").forEach(function (ln) { body.push(para("", run(ln, { code: 1 }))); }); continue; }
          if (t === "ul" || t === "ol") {
            var i = 0; Array.prototype.forEach.call(c.children, function (li) {
              i++; var inner = runs(li, {}, path);
              if (inner) body.push(para("", run((t === "ol" ? i + ". " : "• "), {}) + inner, '<w:ind w:left="' + (720 + ind) + '" w:hanging="360"/>'));
            });
            continue;
          }
          if (t === "table") {
            var rows = Array.prototype.map.call(c.getElementsByTagName("tr"), function (r) {
              return "<w:tr>" + Array.prototype.map.call(r.children, function (cell) { return "<w:tc><w:tcPr><w:tcW w:w=\"0\" w:type=\"auto\"/></w:tcPr>" + para("", runs(cell, /^th$/i.test(cell.localName) ? { b: 1 } : {}, path)) + "</w:tc>"; }).join("") + "</w:tr>";
            });
            if (rows.length) body.push('<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="888888"/>'; }).join("") + "</w:tblBorders></w:tblPr>" + rows.join("") + "</w:tbl>" + para("", ""));
            continue;
          }
          if (t === "blockquote") { walk(c, path, ind + 720); continue; }
          if (t === "p" || t === "li" || t === "dt" || t === "dd" || t === "figcaption" || t === "caption") {
            var inner2 = runs(c, {}, path);
            if (inner2) body.push(para(ind ? "Quote" : "", inner2));
            continue;
          }
          var hasBlock = Array.prototype.some.call(c.children, function (k) { return /^(p|div|h[1-6]|ul|ol|blockquote|pre|table|section|figure|hr)$/.test(k.localName.toLowerCase()); });
          if (hasBlock) walk(c, path, ind);
          else { var inner3 = runs(c, {}, path); if (inner3) body.push(para("", inner3)); }
        }
      }
      if (info.title && !titleRepeated(docs, info)) body.push(para("Title", run(info.title, {})));
      if (info.authors.length) body.push(para("Subtitle", run(info.authors.join(", "), {})));
      docs.forEach(function (d, i) {
        if (i > 0) body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        walk(d.body, d.path, 0);
      });
      var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
      var D = new JSZip();
      D.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
      D.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
      D.file("docProps/core.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + esc(info.title || "") + '</dc:title><dc:creator>' + esc(info.authors.join(", ")) + '</dc:creator>' + (info.lang ? '<dc:language>' + esc(info.lang) + '</dc:language>' : '') + '</cp:coreProperties>');
      D.file("word/_rels/document.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + rels.join("") + '</Relationships>');
      var sty = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>';
      [[1, 40], [2, 34], [3, 30], [4, 28], [5, 26], [6, 24]].forEach(function (h) {
        sty += '<w:style w:type="paragraph" w:styleId="Heading' + h[0] + '"><w:name w:val="heading ' + h[0] + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="' + (h[0] - 1) + '"/></w:pPr><w:rPr><w:b/><w:sz w:val="' + h[1] + '"/><w:szCs w:val="' + h[1] + '"/></w:rPr></w:style>';
      });
      sty += '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="56"/><w:szCs w:val="56"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:sz w:val="28"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="720" w:right="720"/></w:pPr><w:rPr><w:i/></w:rPr></w:style></w:styles>';
      D.file("word/styles.xml", sty);
      media.forEach(function (m) { D.file("word/media/" + m.name, m.data); });
      D.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ' + NS + '><w:body>' + body.join("") + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>');
      return D.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
    });
  }

  /* ---------- interfaccia pubblica ---------- */
  var IN = { docx: docxToBook, txt: null, md: null, markdown: null, html: null, htm: null, xhtml: null, fb2: null };
  var MIMES = { txt: "text/plain;charset=utf-8", md: "text/markdown;charset=utf-8", html: "text/html;charset=utf-8", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", epub: "application/epub+zip" };

  /* file → EPUB (Blob) */
  function toEpub(file, opts) {
    var e = ext(file.name), nm = file.name, tocTitle = (opts && opts.tocTitle) || "Indice";
    var p;
    if (e === "docx") p = docxToBook(file, nm);
    else if (e === "md" || e === "markdown") p = readText(file).then(function (t) { return mdToBook(t, nm); });
    else if (e === "html" || e === "htm" || e === "xhtml") p = readText(file).then(function (t) { return htmlToBook(t, nm); });
    else if (e === "fb2") p = readText(file).then(function (t) { return fb2ToBook(t, nm); });
    else if (e === "mobi" || e === "azw" || e === "azw3" || e === "prc") p = mobiToBook(file, nm);
    else if (e === "pdf") p = pdfToBook(file, nm, opts);
    else if (e === "txt" || e === "text") p = readText(file).then(function (t) { return txtToBook(t, nm); });
    else return Promise.reject(new Error("formato"));
    return p.then(function (book) {
      if (!book.lang) book.lang = (opts && opts.lang) || "it";
      book.tocTitle = tocTitle;
      return buildEpub(book).then(function (blob) { return { blob: blob, name: stem(nm) + ".epub", title: book.title }; });
    });
  }

  /* EPUB (JSZip già aperto) → formato richiesto */
  function fromEpub(z, fmt, baseName, opts) {
    return readEpub(z).then(function (info) {
      return epubDocs(z, info).then(function (docs) {
        if (!docs.length) throw new Error("vuoto");
        var nm = stem(baseName) + "." + fmt;
        if (fmt === "txt") return { blob: new Blob([toTxt(docs, info)], { type: MIMES.txt }), name: nm };
        if (fmt === "md") return { blob: new Blob([toMd(docs, info)], { type: MIMES.md }), name: nm };
        if (fmt === "html") return toHtml(z, docs, info).then(function (h) { return { blob: new Blob([h], { type: MIMES.html }), name: nm }; });
        if (fmt === "docx") return toDocx(z, docs, info).then(function (b) { return { blob: b, name: nm }; });
        if (fmt === "pdf") return toHtml(z, docs, info, true).then(function (parts) { return { print: true, title: info.title || stem(baseName), html: parts.join("\n"), name: nm }; });
        if (fmt === "mobi" || fmt === "azw3") {
          return toKindleBook(z, docs, info, opts).then(function (book) {
            var p = window.ColoKindle ? Promise.resolve() : loadScript("lib/kindle.js");
            return p.then(function () { return { blob: ColoKindle.build(book, fmt), name: nm }; });
          });
        }
        throw new Error("formato");
      });
    });
  }

  window.ColoConvert = { toEpub: toEpub, fromEpub: fromEpub, ext: ext, stem: stem, _build: buildEpub };
})();
