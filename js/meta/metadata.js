// Colophon — js/meta/metadata.js
// Controllo dei metadati: maiuscole di titoli e nomi (con le minuscole delle
// parole brevi e dei participles olandesi/tedeschi), rilevamento della lingua
// dal testo, pattern dei titoli e autori "brutti" e delle pagine di servizio.
// Modulo ES nativo, estratto tale e quale dall'inline di index.html
// nell'Ondata 2 della scissione del monolite: firme invariate, zero
// riscritture. Funzioni pure su stringhe: la colla (campi del pannello, zip,
// suggerimenti in UI) resta nella shell.

  var MQ_SMALL = new Set("di a da in con su per tra fra il lo la i gli le un uno una e ed o del dello della dei degli delle al allo alla ai agli alle dal dalla nel nella sul sulla che the of and a an in on at to for by with or as from".split(" "));
  var MQ_PART = new Set("de van von der den dos das da".split(" "));
  function mqCap(w) {
    return w.replace(/(^|['’\-])(\p{L})/gu, function (m, p, c) { return p + c.toUpperCase(); });
  }
  function mqTitle(s) {
    return s.toLowerCase().split(/\s+/).map(function (w, i) {
      var bare = w.replace(/[^\p{L}]/gu, "");
      if (i > 0 && MQ_SMALL.has(bare)) return w;
      var el = /^(dell|nell|sull|all|dall|l|un|quest|quell)(['’])(.+)$/iu.exec(w);
      if (el && i > 0) return el[1] + el[2] + mqCap(el[3]);
      return mqCap(w);
    }).join(" ");
  }
  function mqName(s) {
    return s.toLowerCase().split(/\s+/).map(function (w, i) { return i > 0 && MQ_PART.has(w) ? w : mqCap(w); }).join(" ");
  }
  function mqIsCaps(s) { return /\p{L}{3}/u.test(s) && s === s.toUpperCase() && s !== s.toLowerCase(); }
  function mqIsLower(s) { return /\p{L}{3}/u.test(s) && s === s.toLowerCase() && s !== s.toUpperCase(); }
  var MQ_LANG = {
    it: "il lo la le gli di che e un una per non con del della dei delle sono è ha ho come più ma anche se si mi ti ci nel nella al alla",
    en: "the and of to a in is that it was for on with as he she his her they you not but be at by have had this from",
    es: "el la los las de que y en un una por con no es se su para como más pero lo del al",
    fr: "le la les de des et en un une que qui est pas pour dans sur il elle ne se ce au du plus",
    de: "der die das und ist nicht ein eine zu mit den von sie er es auf für dem im auch",
    pt: "o a os as de que e em um uma para com não é se mais mas do da dos das"
  };
  var MQ_LNAME = { it: "italiano", en: "inglese", es: "spagnolo", fr: "francese", de: "tedesco", pt: "portoghese" };
  function mqDetect(text) {
    var words = text.toLowerCase().match(/\p{L}+/gu) || [];
    if (words.length < 150) return null;
    var sc = {};
    Object.keys(MQ_LANG).forEach(function (l) {
      var set = new Set(MQ_LANG[l].split(" ")), n = 0;
      words.forEach(function (w) { if (set.has(w)) n++; });
      sc[l] = n / words.length;
    });
    var ks = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
    if (sc[ks[0]] < 0.12 || sc[ks[0]] < sc[ks[1]] * 1.35) return null;
    return ks[0];
  }
  var MQ_BADT = /^(unknown|untitled|senza titolo|sconosciuto|book|libro|document|documento|titolo)$/i, MQ_BADA = /^(unknown|sconosciuto|autore sconosciuto|sconosciuta|n\/a|author|autore)$/i;
  var MQ_FRONT = /^(copyright|indice|sommario|contents?|table of contents|dedica|ringraziamenti|prefazione|prologo|capitolo|chapter|note|cover|copertina|frontespizio|title page|colophon|introduzione)/i;

export { MQ_SMALL, MQ_PART, mqCap, mqTitle, mqName, mqIsCaps, mqIsLower, MQ_LANG, MQ_LNAME, mqDetect, MQ_BADT, MQ_BADA, MQ_FRONT };
