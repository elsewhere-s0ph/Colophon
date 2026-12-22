// Colophon — js/epub/images.js
// Formato dei pesi dei file (KB/MB), usato dal riepilogo delle immagini, dai
// font incorporati e dalla nota di salvataggio. Estratto tale e quale
// dall'inline di index.html nell'Ondata 5 della scissione del monolite:
// firma invariata, zero riscritture (imgOpts, optimizeImages, imgReport e
// imgRun restano nella shell perché leggono il pannello, lo zip del libro e
// la traduzione TF). Nessuna dipendenza.

  function fmtSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }

export { fmtSize };
