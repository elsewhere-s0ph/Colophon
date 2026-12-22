// Colophon — js/validate.js
// Il validatore EPUB: mimetype, container, OPF, manifest, ordine di lettura,
// pagine XHTML, collegamenti, CSS e indice NCX. Restituisce la lista grezza
// dei problemi (codice, file, dettaglio); la traduzione in messaggi (VMSG)
// e il render (renderVal) restano nella shell. Estratto tale e quale
// dall'inline di index.html nell'Ondata 4 della scissione del monolite:
// firma invariata (riceve lo zip già caricato), zero riscritture. dcAll è
// nidificata dentro validateEpub e viaggia con lei.
import { DC, OPF } from "./epub/ns.js";

  async function validateEpub(z) {
    var out = [], dp = new DOMParser(), XH = "http://www.w3.org/1999/xhtml", OPSNS = "http://www.idpf.org/2007/ops";
    function add(code, file, extra) { out.push({ code: code, file: file || "", extra: extra || "" }); }
    function xml(s) { var d = dp.parseFromString(s, "application/xml"); return d.getElementsByTagName("parsererror").length ? null : d; }
    function ext(p) { var m = /\.([a-z0-9]+)$/i.exec(p); return m ? m[1].toLowerCase() : ""; }
    function dir(p) { var i = p.lastIndexOf("/"); return i < 0 ? "" : p.slice(0, i + 1); }
    function rel(base, href) {
      href = (href || "").trim();
      if (/^[a-z][a-z0-9+.\-]*:/i.test(href) || href.indexOf("//") === 0) return { ext: true };
      try {
        var u = new URL(href, "http://x/" + base);
        return { path: decodeURIComponent(u.pathname.slice(1)), frag: decodeURIComponent(u.hash.slice(1)) };
      } catch (e) { return { path: "", frag: "", bad: true }; }
    }
    var names = Object.keys(z.files), files = names.filter(function (n) { return !z.files[n].dir; });
    // mimetype
    var mt = z.file("mimetype");
    if (!mt || files[0] !== "mimetype" || (await mt.async("string")) !== "application/epub+zip") add("mimetype", "mimetype");
    // container e pacchetto
    var cf = z.file("META-INF/container.xml"), opfPath = "", cd = cf ? xml(await cf.async("string")) : null;
    var rf = cd && cd.getElementsByTagName("rootfile")[0];
    if (rf) opfPath = rf.getAttribute("full-path") || "";
    if (!opfPath || !z.file(opfPath)) { add("container", "META-INF/container.xml"); return out; }
    var od = xml(await z.file(opfPath).async("string"));
    var man = od && od.getElementsByTagNameNS(OPF, "manifest")[0], spn = od && od.getElementsByTagNameNS(OPF, "spine")[0], mdt = od && od.getElementsByTagNameNS(OPF, "metadata")[0];
    if (!od || !man || !spn || !mdt) { add("opf-xml", opfPath); return out; }
    var pkg = od.documentElement, ver = pkg.getAttribute("version") || "", v3 = /^3/.test(ver), base = dir(opfPath);
    if (!/^[23]\./.test(ver)) add("opf-version", opfPath);
    function dcAll(n) { return Array.prototype.slice.call(mdt.getElementsByTagNameNS(DC, n)); }
    if (!dcAll("title").some(function (e) { return e.textContent.trim(); })) add("opf-title", opfPath);
    var idEls = dcAll("identifier");
    if (!idEls.length) add("opf-id", opfPath);
    if (!dcAll("language").some(function (e) { return e.textContent.trim(); })) add("opf-lang", opfPath);
    var uidAttr = pkg.getAttribute("unique-identifier"), uidEl = idEls.filter(function (e) { return e.getAttribute("id") === uidAttr; })[0];
    if (idEls.length && (!uidAttr || !uidEl)) add("opf-uid", opfPath);
    if (v3) {
      var mods = Array.prototype.filter.call(mdt.getElementsByTagNameNS(OPF, "meta"), function (m) { return m.getAttribute("property") === "dcterms:modified"; });
      if (!mods.length) add("modified", opfPath);
      else if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(mods[0].textContent.trim())) add("modified-fmt", opfPath);
    }
    // manifest
    var its = Array.prototype.slice.call(man.getElementsByTagNameNS(OPF, "item")), byId = {}, listed = {}, lower = {};
    var MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp", xhtml: "application/xhtml+xml", html: "application/xhtml+xml", css: "text/css", ncx: "application/x-dtbncx+xml" };
    its.forEach(function (it) {
      var id = it.getAttribute("id"), href = it.getAttribute("href"), ty = it.getAttribute("media-type");
      if (!id || !href || !ty) { add("man-incomplete", href || id || ""); return; }
      if (byId[id]) add("man-dup", href); byId[id] = it;
      if (/ /.test(href)) add("space-href", href);
      var r = rel(base, href); it._p = r.ext ? null : r.path;
      if (it._p === null) return;
      listed[it._p] = true;
      if (!z.file(it._p)) add("man-missing", it._p);
      var want = MIME[ext(it._p)];
      if (want && want !== ty && !(want === "application/xhtml+xml" && ty === "text/html")) add("mime-mismatch", it._p, ty);
    });
    files.forEach(function (n) {
      var k = n.toLowerCase(); if (lower[k] && lower[k] !== n) add("case-dup", n); lower[k] = n;
      if (n === "mimetype" || n === opfPath || n.indexOf("META-INF/") === 0 || listed[n]) return;
      add("unlisted", n);
    });
    // ordine di lettura
    var refs = Array.prototype.slice.call(spn.getElementsByTagNameNS(OPF, "itemref"));
    if (!refs.length) add("spine-empty", opfPath);
    refs.forEach(function (r) {
      var it = byId[r.getAttribute("idref")];
      if (!it) { add("spine-ref", r.getAttribute("idref") || ""); return; }
      var ty = it.getAttribute("media-type");
      if (ty !== "application/xhtml+xml" && ty !== "image/svg+xml" && !it.getAttribute("fallback")) add("spine-type", it._p || "");
    });
    var navs = its.filter(function (i) { return /(^|\s)nav(\s|$)/.test(i.getAttribute("properties") || ""); }), navPaths = {};
    navs.forEach(function (n) { if (n._p) navPaths[n._p] = true; });
    var ncxIt = spn.getAttribute("toc") && byId[spn.getAttribute("toc")];
    if (v3) { if (!navs.length) add("nav-missing", opfPath); else if (navs.length > 1) add("nav-multi", opfPath); }
    else if (!ncxIt || !ncxIt._p || !z.file(ncxIt._p)) add("ncx-missing", opfPath);
    // pagine XHTML
    var ta = document.createElement("textarea"), ids = {}, links = [], pages = its.filter(function (i) { return i._p && i.getAttribute("media-type") === "application/xhtml+xml" && z.file(i._p); });
    for (var p = 0; p < pages.length; p++) {
      var path = pages[p]._p, txt = await z.file(path).async("string");
      if (!txt.trim()) { add("zero", path); continue; }
      if (/<!DOCTYPE/i.test(txt)) txt = txt.replace(/&([A-Za-z][A-Za-z0-9]*);/g, function (m, n) {
        if (/^(amp|lt|gt|quot|apos)$/.test(n)) return m;
        ta.innerHTML = m; var ch0 = ta.value; return ch0 && ch0 !== m ? "&#" + ch0.codePointAt(0) + ";" : m;
      });
      var d = xml(txt);
      if (!d) { add("xhtml-xml", path); continue; }
      var root = d.documentElement;
      if (root.localName !== "html" || root.namespaceURI !== XH) { add("xhtml-root", path); continue; }
      var ti = d.getElementsByTagName("title")[0];
      if (!navPaths[path] && ti && !ti.textContent.trim()) add("empty-title", path);
      var set = {}, all = d.getElementsByTagName("*"), dupDone = false, hasToc = false;
      ids[path] = set;
      for (var e = 0; e < all.length; e++) {
        var el = all[e], nm = el.localName, idv = el.getAttribute("id");
        if (idv) { if (set[idv] && !dupDone) { add("dup-id", path, idv); dupDone = true; } set[idv] = true; }
        var ref = null, kind = "";
        if (nm === "a") { ref = el.getAttribute("href"); kind = "a"; }
        else if (nm === "img") { ref = el.getAttribute("src"); kind = "img"; }
        else if (nm === "link" && /stylesheet/i.test(el.getAttribute("rel") || "")) { ref = el.getAttribute("href"); kind = "css"; }
        else if (nm === "script") { add("script", path); ref = el.getAttribute("src"); kind = "script"; }
        else if (nm === "source" || nm === "audio" || nm === "video") { ref = el.getAttribute("src"); kind = "media"; }
        else if (nm === "image") { ref = el.getAttribute("href") || el.getAttributeNS("http://www.w3.org/1999/xlink", "href"); kind = "img"; }
        if (ref) {
          if (kind !== "a" && /^(https?:)?\/\//i.test(ref.trim())) add("remote", path, ref);
          else links.push({ from: path, href: ref, kind: kind, nav: !!navPaths[path] });
        }
      }
      if (navPaths[path]) {
        hasToc = Array.prototype.some.call(d.getElementsByTagName("nav"), function (n) { return /(^|\s)toc(\s|$)/.test(n.getAttributeNS(OPSNS, "type") || n.getAttribute("epub:type") || ""); });
        if (!hasToc) add("nav-missing", path, "toc");
      }
    }
    links.forEach(function (l) {
      var r = rel(dir(l.from), l.href);
      if (r.ext || r.bad) return;
      var tp = r.path || l.from;
      if (!z.file(tp)) { add(l.kind === "img" ? "img-file" : l.kind === "css" ? "css-link" : "link-file", l.from, l.href); return; }
      if (l.kind === "a" && r.frag && ids[tp] && r.frag.indexOf("epubcfi") !== 0 && !ids[tp][r.frag]) add("link-frag", l.from, l.href);
    });
    // CSS
    var csss = its.filter(function (i) { return i._p && i.getAttribute("media-type") === "text/css" && z.file(i._p); });
    for (var c = 0; c < csss.length; c++) {
      var cp = csss[c]._p, css = (await z.file(cp).async("string")).replace(/\/\*[\s\S]*?\*\//g, ""), mm, re = /url\(\s*(['"]?)([^)'"]+)\1\s*\)|@import\s+(['"])([^'"]+)\3/g, bad = false;
      while ((mm = re.exec(css))) {
        var u = (mm[2] || mm[4] || "").trim(), r2 = rel(dir(cp), u);
        if (!u || r2.ext || r2.bad || /^data:/i.test(u)) continue;
        if (!z.file(r2.path)) { add("css-url", cp, u); bad = true; break; }
      }
    }
    // indice NCX
    if (ncxIt && ncxIt._p && z.file(ncxIt._p)) {
      var nd = xml(await z.file(ncxIt._p).async("string"));
      if (nd) {
        var uidm = Array.prototype.filter.call(nd.getElementsByTagName("meta"), function (m) { return m.getAttribute("name") === "dtb:uid"; })[0];
        if (uidm && uidEl && uidm.getAttribute("content").trim() !== uidEl.textContent.trim()) add("ncx-uid", ncxIt._p);
        var seen = {}, dupO = false, badL = false;
        Array.prototype.forEach.call(nd.getElementsByTagName("navPoint"), function (np) {
          var po = np.getAttribute("playOrder"), ct = np.getElementsByTagName("content")[0], src = ct && ct.getAttribute("src");
          if (po) { if (seen[po] && !dupO) { add("ncx-order", ncxIt._p); dupO = true; } seen[po] = true; }
          var r3 = src ? rel(dir(ncxIt._p), src) : null;
          if (r3 && !r3.ext && !r3.bad && !z.file(r3.path) && !badL) { add("ncx-link", ncxIt._p, src); badL = true; }
        });
      }
    }
    return out;
  }

  function vSig(x) { return x.code + "|" + x.file + "|" + x.extra; }

export { validateEpub, vSig };
