// Colophon — js/epub/paths.js
// Percorsi dentro il libro: directory di un file, risoluzione di un URL
// rispetto a un capitolo (assoluto, con hash) e percorso relativo da una
// directory; escape XML per scrivere nav e NCX. Estratti tale e quale
// dall'inline di index.html nell'Ondata 3 della scissione del monolite:
// firme invariate, zero riscritture (resolve resta nella shell perché dipende
// da opfPath del libro aperto). Nessuna dipendenza: usate dalla shell e da
// tutti i domini EPUB.

  function dirOf(p) { return p.indexOf("/") >= 0 ? p.slice(0, p.lastIndexOf("/") + 1) : ""; }

  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function absPath(src, from) {
    var u = new URL(src, "http://x/" + dirOf(from)), pth = u.pathname.slice(1);
    try { pth = decodeURIComponent(pth); } catch (e) {}
    return { path: pth, hash: u.hash };
  }
  function relPath(fromDir, to) {
    var a = fromDir.split("/").filter(Boolean), b = to.split("/"), i = 0;
    while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
    return new Array(a.length - i + 1).join("../") + b.slice(i).join("/");
  }

export { dirOf, esc, absPath, relPath };
