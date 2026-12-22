// Colophon — js/epub/ns.js
// I namespace XML dell'EPUB: Dublin Core per i metadati (titolo, autore,
// lingua…) e OPF per il pacchetto (item, spine, meta refine). Estratti tale e
// quale dall'inline di index.html nell'Ondata 4 della scissione del monolite:
// valore invariato, zero riscritture. Nessuna dipendenza: li usano la shell e
// il validatore.

  var DC = "http://purl.org/dc/elements/1.1/", OPF = "http://www.idpf.org/2007/opf";

export { DC, OPF };
