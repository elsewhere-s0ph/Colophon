// Colophon — js/text/shared.js
// Utility condivise tra i domini del testo: normalizzazione degli spazi e
// selettore dei blocchi in cui cercare quando si edita un capitolo. Estratte
// tale e quale dall'inline di index.html nell'Ondata 2 della scissione del
// monolite: firme invariate, zero riscritture. Nessuna dipendenza: usate dalla
// shell e dai moduli di testo (headings, tidy).

  function norm(x) { return x.replace(/\s+/g, " ").trim(); }
  var CE_SEL = "p,h1,h2,h3,h4,h5,h6,li,blockquote,td,th,dd,dt,div,pre,figcaption";

export { norm, CE_SEL };
