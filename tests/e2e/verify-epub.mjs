// Verifica di un EPUB salvato dai test E2E, senza dipendenze:
// - regola EPUB: mimetype PRIMO file dell'archivio e NON compresso (method 0)
// - le pulizie tipografiche richieste sono davvero dentro il capitolo
// Usato da save-verify.spec.mjs dopo il download generato dall'app.
import { readFileSync } from "node:fs";
import { loadJszip } from "../fixtures/load-jszip.mjs";

export async function verifySaved(file, opts = {}) {
  const buf = readFileSync(file);

  // --- header del primo file locale dell'archivio ---
  if (buf.readUInt32LE(0) !== 0x04034b50) throw new Error("non è uno ZIP (firma PK\\x03\\x04 mancante)");
  const method = buf.readUInt16LE(8);
  const nameLen = buf.readUInt16LE(26);
  const firstName = buf.slice(30, 30 + nameLen).toString("utf8");
  if (firstName !== "mimetype") throw new Error("il primo file dell'archivio è \"" + firstName + "\", non mimetype");
  if (method !== 0) throw new Error("mimetype compresso (method " + method + "), deve essere STORE (0)");
  const extraLen = buf.readUInt16LE(28);
  const mimetype = buf.slice(30 + nameLen + extraLen, 30 + nameLen + extraLen + 20).toString("utf8");
  if (mimetype !== "application/epub+zip") throw new Error("contenuto mimetype errato: \"" + mimetype + "\"");

  // --- contenuto ---
  const JSZip = loadJszip();
  const zip = await JSZip.loadAsync(buf);
  const names = Object.keys(zip.files).filter(function (n) { return !zip.files[n].dir; });
  for (const need of ["META-INF/container.xml", "content.opf", "nav.xhtml", "chapter1.xhtml"]) {
    if (names.indexOf(need) < 0) throw new Error("file mancante nell'EPUB: " + need);
  }
  const chapter = await zip.file("chapter1.xhtml").async("string");

  if (opts.quotes !== false) {
    if (chapter.indexOf("«Andiamo via»") < 0) throw new Error("virgolette caporali mancanti nel capitolo salvato");
    if (chapter.indexOf('"Andiamo') >= 0) throw new Error("virgolette dritte ancora presenti nel capitolo salvato");
  }
  if (opts.dots) {
    if (chapter.indexOf("Aspetta…") < 0) throw new Error("ellissi mancante nel capitolo salvato");
    if (chapter.indexOf("Aspetta...") >= 0) throw new Error("puntini ancora presenti nel capitolo salvato");
  }
  if (opts.spaces) {
    if (chapter.indexOf("La barca avanzava piano nel canale.") < 0) throw new Error("spazi doppi non rimossi nel capitolo salvato");
  }
  return { files: names.length, bytes: buf.length };
}
