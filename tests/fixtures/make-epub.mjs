#!/usr/bin/env node
// Genera i file di test a runtime: tests/fixtures/libro-di-prova.epub e racconto.txt.
// Perché generati e non committati: i push binari corrompono i file e un fixture
// costruito da script è riproducibile al byte. Usa lo JSZip già vendored in lib/.
// L'EPUB è un EPUB 3 minimale ma COMPLETO e valido (nav, dcterms:modified,
// unique-identifier), con difetti tipografici seminati per i test di pulizia:
//   - virgolette dritte:  "Andiamo via"          → «Andiamo via»   (t-quotes = it)
//   - spazi doppi:        "barca  avanzava"      → singolo spazio  (t-spaces)
//   - puntini:            "Aspetta..."            → "Aspetta…"       (t-dots)
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadJszip } from "./load-jszip.mjs";

const JSZip = loadJszip();

const OUT = "tests/fixtures";
mkdirSync(OUT, { recursive: true });

const CONTAINER = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

const OPF = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="it">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">urn:uuid:9c1f0f5e-1a2b-4c3d-8e7f-2b3c4d5e6f70</dc:identifier>
    <dc:title>Il libro di prova</dc:title>
    <dc:creator id="autore">Rossi, Maria</dc:creator>
    <dc:language>it</dc:language>
    <meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="cap1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="cap1"/>
  </spine>
</package>`;

const NAV = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="it" xml:lang="it">
<head><meta charset="utf-8"/><title>Indice</title></head>
<body>
<nav epub:type="toc" id="toc"><h1>Indice</h1>
<ol><li><a href="chapter1.xhtml">Capitolo primo</a></li></ol>
</nav>
</body>
</html>`;

const CHAPTER = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="it" xml:lang="it">
<head><meta charset="utf-8"/><title>Capitolo primo</title></head>
<body>
<h1>Capitolo primo</h1>
<p>Il vecchio pescatore disse: "Andiamo via" senza guardarsi indietro.</p>
<p>La barca  avanzava piano  nel canale.</p>
<p>Aspetta... poi tutto fu chiaro.</p>
<p>L'amico non rispose e continuo a remare.</p>
</body>
</html>`;

const TXT = `Capitolo primo

Il vecchio pescatore disse qualcosa al gabbiano.

Capitolo secondo

Poi tutto fini, come finiscono le storie.
`;

async function main() {
  const zip = new JSZip();
  // mimetype: PRIMO file inserito e non compresso (regola EPUB)
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file("META-INF/container.xml", CONTAINER);
  zip.file("content.opf", OPF);
  zip.file("nav.xhtml", NAV);
  zip.file("chapter1.xhtml", CHAPTER);

  const blob = await zip.generateAsync({
    type: "nodebuffer",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
  });
  writeFileSync(path.join(OUT, "libro-di-prova.epub"), blob);
  writeFileSync(path.join(OUT, "racconto.txt"), TXT, "utf8");
  console.log("fixture pronte: " + OUT + "/libro-di-prova.epub (" + blob.length + " B), " + OUT + "/racconto.txt");
}

main().catch(function (e) { console.error(e); process.exit(1); });
