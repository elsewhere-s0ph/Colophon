// Colophon — js/epub/toc.js
// Indice del libro: riconoscimento del nav EPUB 3 (o del primo nav) e figli
// per nome locale; albero di nidificazione dalle profondità della lista
// piatta. Estratto tale e quale dall'inline di index.html nell'Ondata 3 della
// scissione del monolite. Unico accorgimento di firma (come fixDoc
// nell'Ondata 1): tocTree riceve la lista come parametro invece di leggere la
// variabile globale della shell. La colla (zip, stato toc/tocSrc/tocDirty,
// loadToc/genToc/writeToc/renderToc) resta nella shell.

  function navOf(d) {
    var navs = Array.prototype.slice.call(d.getElementsByTagName("nav"));
    return navs.filter(function (x) { return /toc/.test(x.getAttribute("epub:type") || ""); })[0] || navs[0];
  }
  function kids(el, name) { return Array.prototype.filter.call(el.children, function (c) { return c.localName === name; }); }

  function tocTree(list) {
    var root = { kids: [] }, stack = [root], prev = -1;
    list.forEach(function (e) {
      var d = Math.min(e.depth, prev + 1), node = { e: e, kids: [] };
      prev = d; stack.length = d + 1; stack[d].kids.push(node); stack.push(node);
    });
    return root.kids;
  }

export { navOf, kids, tocTree };
