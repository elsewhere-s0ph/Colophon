// Colophon — js/a11y/contrast.js
// Il cuore matematico dell'accessibilità: colori nominati/hex/rgb() letti da
// CSS, luminanza relativa e rapporto di contrasto WCAG, coppie testo/sfondo
// da una dichiarazione di stile. Estratti tale e quale dall'inline di
// index.html nell'Ondata 4 della scissione del monolite: firme invariate,
// zero riscritture. Funzioni pure, riutilizzabili fuori dall'app. La colla
// (a11yAnalyze/a11yCheck/a11yPass, zip, pannello opzioni) resta nella shell.

  var NAMED = { black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], grey: [128, 128, 128], silver: [192, 192, 192], red: [255, 0, 0], blue: [0, 0, 255], green: [0, 128, 0], yellow: [255, 255, 0], navy: [0, 0, 128], maroon: [128, 0, 0], purple: [128, 0, 128], teal: [0, 128, 128], orange: [255, 165, 0] };
  function parseColor(v) {
    v = (v || "").trim().toLowerCase().replace(/\s*!important$/, "");
    var m;
    if (NAMED[v]) return NAMED[v];
    if ((m = v.match(/^#([0-9a-f]{3})$/))) return m[1].split("").map(function (c) { return parseInt(c + c, 16); });
    if ((m = v.match(/^#([0-9a-f]{6})$/))) return [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16); });
    if ((m = v.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/))) return [+m[1], +m[2], +m[3]];
    return null;
  }
  function lum(c) { var a = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function declMap(txt) {
    var o = {};
    txt.split(";").forEach(function (d) { var k = d.indexOf(":"); if (k > 0) o[d.slice(0, k).trim().toLowerCase()] = d.slice(k + 1).trim(); });
    return o;
  }
  function pairOf(o) {
    var fg = parseColor(o.color), bgv = o["background-color"] || (o.background || "").split(/\s+/)[0], bg = parseColor(bgv);
    return fg && bg ? { fg: fg, bg: bg, r: contrast(fg, bg) } : null;
  }
  function hex(c) { return "#" + c.map(function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }

export { NAMED, parseColor, lum, contrast, declMap, pairOf, hex };
