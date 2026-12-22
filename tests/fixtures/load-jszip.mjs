// Carica lo JSZip vendored (lib/jszip.min.js) in Node. Il file è un UMD pensato
// per il browser e la repo è "type": "module": con require/import non esporta
// nulla. Lo si valuta con module/exports finti, lo stesso schema del parse-check:
// zero dipendenze e nessuna copia del bundle.
import { readFileSync } from "node:fs";
import path from "node:path";

export function loadJszip(cwd = process.cwd()) {
  const src = readFileSync(path.join(cwd, "lib", "jszip.min.js"), "utf8");
  const mod = { exports: {} };
  new Function("module", "exports", "define", "window", "self", src)(
    mod, mod.exports, undefined, undefined, undefined
  );
  const JSZip = mod.exports && mod.exports.JSZip ? mod.exports.JSZip : mod.exports;
  if (typeof JSZip !== "function") throw new Error("JSZip vendored non caricabile");
  return JSZip;
}
