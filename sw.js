// Colophon – service worker.
// La versione della cache viene scritta da build.sh a ogni pubblicazione su Cloudflare
// (impronta dei file dell'app). Se build.sh non gira, vale la versione manuale qui sotto.
var BUILD = "__BUILD__";
var C = "colophon-" + (BUILD.charAt(0) === "_" ? "v21" : BUILD);
var DATA = "colophon-data-1"; // correttore e dizionari: cambiano di rado, restano tra una versione e l'altra

// Precache dell'app. Le voci js/** che seguono le rigenera a ogni build
// scripts/gen-core.mjs (chiamato da build.sh) dalla cartella reale, e
// check.mjs verifica che coprano tutti i moduli: non aggiornarle a mano.
var CORE = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "icon-maskable-192.png", "icon-maskable-512.png", "apple-touch-icon.png",
  "shortcut-open.png", "shortcut-privacy.png", "shortcut-lang.png",
  "lib/jszip.min.js", "fonts/roboto-flex.woff2", "app.css",
  "js/text/typography.js", "js/text/scan.js",
  "js/text/shared.js", "js/text/headings.js", "js/text/tidy.js", "js/meta/metadata.js",
  "js/epub/paths.js", "js/epub/footnotes.js", "js/epub/toc.js",
  "js/epub/ns.js", "js/epub/book.js", "js/epub/lookup.js", "js/epub/images.js",
  "js/a11y/contrast.js", "js/validate.js"];
// Indispensabili: senza questi l'installazione fallisce e riparte al prossimo avvio
var ESSENTIAL = ["./", "index.html"];
var LATER = ["hunspell.bundle.js", "dict/it.aff", "dict/it.dic", "dict/en.aff", "dict/en.dic"];
// Moduli di conversione: cambiano a ogni versione, quindi stanno nella cache della versione (non in DATA)
var LAZY = ["lib/convert.js", "lib/kindle.js", "lib/mobi.js", "lib/mammoth.browser.min.js", "lib/marked.umd.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    // Un file per volta: se uno solo non si scarica, gli altri restano in cache
    function one(u, left) {
      return fetch(new Request(u, { cache: "reload" })).then(function (r) {
        if (!r.ok) throw new Error(u);
        return c.put(u, r);
      }).catch(function (err) {
        if (left > 0) return one(u, left - 1);
        return { failed: u };
      });
    }
    return Promise.all(CORE.map(function (u) { return one(u, 1); })).then(function (res) {
      var bad = res.filter(function (x) { return x && x.failed; }).map(function (x) { return x.failed; });
      if (bad.some(function (u) { return ESSENTIAL.indexOf(u) >= 0; })) throw new Error("precache");
    });
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) {
      return (k.indexOf("colophon-") === 0 || k.indexOf("epub-") === 0) && k !== C && k !== DATA;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () {
    // Pulizia: le vecchie versioni dei moduli di conversione non devono restare in DATA
    return caches.open(DATA).then(function (c) {
      return c.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return /\/lib\//.test(k.url); }).map(function (k) { return c.delete(k); }));
      });
    });
  }).then(function () { return self.clients.claim(); }));
});

// Scarica in secondo piano (a richiesta della pagina) ciò che serve solo offline per il correttore
function warm() {
  var a = caches.open(DATA).then(function (c) {
    return Promise.all(LATER.map(function (u) {
      return c.match(u).then(function (hit) { return hit || c.add(u).catch(function () {}); });
    }));
  });
  var b = caches.open(C).then(function (c) {
    return Promise.all(LAZY.map(function (u) {
      return c.match(u).then(function (hit) { return hit || fetch(new Request(u, { cache: "reload" })).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {}); });
    }));
  });
  return Promise.all([a, b]);
}
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "warm") e.waitUntil(warm());
});

function store(req, r) {
  if (r && r.status === 200 && r.type === "basic") {
    var cp = r.clone(), isData = LATER.some(function (u) { return req.url.slice(-u.length) === u; });
    caches.open(isData ? DATA : C).then(function (c) { c.put(req, cp); });
  }
  return r;
}

self.addEventListener("fetch", function (e) {
  var req = e.request, u = new URL(req.url);
  // Solo file dell'app: le ricerche online (Google Books, Open Library) passano sempre dalla rete
  if (req.method !== "GET" || u.origin !== self.location.origin) return;
  // Pagina principale: prima la rete (una modifica si vede subito), la cache solo offline
  if (req.mode === "navigate" || u.pathname === "/" || /\/index\.html$/.test(u.pathname)) {
    e.respondWith(fetch(req).then(function (r) { return store(req, r); }).catch(function () {
      return caches.match(req).then(function (h) { return h || caches.match("index.html"); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (r) { return store(req, r); });
  }));
});
