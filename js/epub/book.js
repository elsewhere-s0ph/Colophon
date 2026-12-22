// Colophon — js/epub/book.js
// Il cuore del libro in due pezzi puri: plain() ricava il testo semplice da
// un frammento HTML (la descrizione nei metadati) e drm() riconosce un EPUB
// protetto da cifrature che non siano il solo offuscamento dei font. Estratti
// tale e quale dall'inline di index.html nell'Ondata 5 della scissione del
// monolite: firme invariate, zero riscritture (drm mantiene l'indentazione
// originale, era annidata nel pannello Converti; openFile, save, setDC e
// setMeta restano nella shell perché leggono zip, doc e meta del libro
// aperto). plain usa DOMParser, disponibile nel browser.

  function plain(s) { return s ? (new DOMParser().parseFromString(s, "text/html").body.textContent || "").trim() : ""; }
    async function drm(z) {
      var f = z.file("META-INF/encryption.xml"); if (!f) return false;
      var algs = (await f.async("string")).match(/Algorithm="([^"]+)"/g) || [];
      /* l'offuscamento dei font è normale; qualsiasi altra cifratura è DRM */
      return algs.some(function (a) { return !/idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC/.test(a); });
    }

export { plain, drm };
