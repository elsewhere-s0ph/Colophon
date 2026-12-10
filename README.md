<p align="center">
  <img src="docs/icon.png" width="112" alt="Colophon">
</p>

<h1 align="center">Colophon</h1>

<p align="center">
  <b>Edit and convert your EPUB books right in the browser.</b><br>
  Free, private, and it works offline.
</p>

<p align="center">
  <a href="https://colophon-editor.pages.dev"><b>▶ Open the app</b></a> &nbsp;·&nbsp;
  <a href="https://colophon-home.pages.dev">Website</a> &nbsp;·&nbsp;
  <a href="#italiano">Italiano</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <a href="https://github.com/elsewhere-s0ph/Colophon/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/elsewhere-s0ph/Colophon?display_name=tag"></a>
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-brightgreen">
  <img alt="No account, no ads" src="https://img.shields.io/badge/no%20account-no%20ads-lightgrey">
</p>

<p align="center">
  <img src="docs/screenshots/wide-01-metadati.png" width="760" alt="Colophon editing the metadata and cover of an EPUB">
</p>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/02-metadati.png" width="200" alt=""><br><sub>Metadata</sub></td>
    <td align="center"><img src="docs/screenshots/03-stile-anteprima.png" width="200" alt=""><br><sub>Style and live preview</sub></td>
    <td align="center"><img src="docs/screenshots/05-ortografia.png" width="200" alt=""><br><sub>Spell check</sub></td>
    <td align="center"><img src="docs/screenshots/08-scansione.png" width="200" alt=""><br><sub>Scan cleanup</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/09-immagini.png" width="200" alt=""><br><sub>Images</sub></td>
    <td align="center"><img src="docs/screenshots/10-riepilogo.png" width="200" alt=""><br><sub>Summary before saving</sub></td>
    <td align="center"><img src="docs/screenshots/06-indice.png" width="200" alt=""><br><sub>Table of contents</sub></td>
    <td align="center"><img src="docs/screenshots/14-titoli.png" width="200" alt=""><br><sub>Headings</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/11-carattere.png" width="200" alt=""><br><sub>Embedded font</sub></td>
    <td align="center"><img src="docs/screenshots/13-accessibilita.png" width="200" alt=""><br><sub>Accessibility check</sub></td>
    <td align="center"><img src="docs/screenshots/15-confronto.png" width="200" alt=""><br><sub>Before and after</sub></td>
    <td align="center"><img src="docs/screenshots/16-capitoli.png" width="200" alt=""><br><sub>Chapter editor</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="4"><img src="docs/screenshots/17-converti.png" width="240" alt=""><br><sub>Convert files</sub></td>
  </tr>
</table>

---

## English

**Colophon** is a free EPUB editor that runs entirely in your browser. Fix a title, swap a cover, tidy the typography, clean up a bad scan, check accessibility, and convert books between formats (DOCX, PDF, Kindle and more): no desktop software, no account, no upload. It works on Chromebook, Android, Windows, macOS and Linux, can be installed like a regular app, and keeps working without a connection after the first visit.

### Why Colophon

- **Your books stay yours.** Every file is read, edited and saved on your device. Nothing is ever uploaded to a server.
- **Nothing is touched until you say so.** The original is never modified: saving creates a new file, and a summary lists every change first, so you can untick the ones you don't want.
- **Private conversion.** Turn a Word, PDF, Kindle or text file into an EPUB, or an EPUB into another format, without sending anything to an online converter.
- **Works offline.** Spell checker, dictionaries, fonts and icons are all built in.
- **Safe to experiment.** Compare before and after chapter by chapter, undo everything with one tap, and get a warning before saving if a change could stop the book from opening on some readers.
- **Free and open source.** No ads, no account, no locked features. MIT license.

### Get started

1. **Use it right away:** open [colophon-editor.pages.dev](https://colophon-editor.pages.dev), choose a language and pick an EPUB.
2. **Install it (optional):** in Chrome or Edge use the install button in the address bar; on Android choose "Add to Home screen". It then opens like any other app and works offline.
3. **On Android:** install the APK from the [Releases](https://github.com/elsewhere-s0ph/Colophon/releases) page. Saving uses the system dialog: your books go to Download/Colophon, or to any folder you choose.

### How it works

1. Open an EPUB file (Google Drive files work too, through your device's file picker).
2. Change the fields and options you need: sections left empty change nothing.
3. Before saving, a **summary** lists every change (with occurrence counts and image savings): untick the ones you don't want to apply.
4. Save: you get a new EPUB with your changes.

An EPUB is a ZIP archive of XHTML pages, images and a description file (OPF). Colophon reads it in the browser, applies your changes to the files involved and repackages it following the format's rules.

### What you can do

**Metadata and cover**
- Title, authors, series and number, publisher, language, date, tags and description
- Cover replacement (JPG or PNG)
- **Online lookup** of title, author and cover (Google Books, with Open Library as a fallback)
- File renaming with a template, for example `{series} {number} - {title}`

**Style and layout**, with a live preview of the first chapter
- Margins, line height, paragraph spacing, first-line indent, text size
- Alignment, hyphenation, typeface (Serif or Sans serif)
- Drop caps after headings, centered or left-aligned headings
- **Style presets** you can save and reapply to other books
- Removal of publisher-imposed styles (colors, fonts, sizes) or of all styles
- **Embedded font:** load a font (TTF, OTF, WOFF, WOFF2; regular, bold, italic) and embed it in the book so it looks the same on every reader; the preview shows it immediately

**Text cleanup**
- Guillemets «…» or curly quotes “…”, typographic apostrophes
- Three dots to an ellipsis …, double spaces, space before punctuation, dialogue with em dashes
- **Find, replace and delete** across the whole book, with optional regular expressions and occurrence counts

**Scan cleanup (OCR)**, for books converted from PDF or scans
- Joins words split by a hyphen at the end of a line ("impera-" / "tore") and paragraphs interrupted mid-sentence
- Removes stray page numbers and repeated headers or footers (you choose which)
- **Analyze** shows what would be fixed without changing anything

**Spell checker**
- Finds words missing from the dictionary, in **Italian or English** (for example scanning errors such as "vImperatore")
- Shows the sentence where each word appears and suggests a fix; you choose which ones to apply to the whole book
- Works offline (Hunspell compiled to WebAssembly) and can ignore proper names

**EPUB 3 and accessibility**
- **Upgrade to EPUB 3** for EPUB 2 books: new navigation document (the old one is kept for legacy readers), updated page markup, author roles and sort names converted. Upgraded books pass the official [EPUBCheck](https://www.w3.org/publishing/epubcheck/) validation with no errors or warnings
- **Language** set on every page
- **Image descriptions:** lists images without alternative text, with a thumbnail, and lets you write it or mark them as decorative
- **Accessibility metadata** (schema.org) based on what the app detects: text, images, table of contents, reading order

**Convert files**

Everything happens on your device, also offline: no file is uploaded. Any format can be converted to any other, going through EPUB.

| Format | Into EPUB | From EPUB |
|---|:-:|:-:|
| Word (DOCX) | ✓ | ✓ |
| Plain text (TXT) | ✓ | ✓ |
| Markdown | ✓ | ✓ |
| HTML | ✓ | ✓ |
| FB2 | ✓ | – |
| Kindle (MOBI, AZW, AZW3), DRM-free | ✓ | MOBI and AZW3, experimental |
| PDF, text-based | ✓ | via the print dialog ("Save as PDF") |

- Converted books open straight in the editor, so you can fix metadata, style and structure before saving
- Headings become chapters and the table of contents is built for you; images are kept
- DRM-protected files, scanned PDFs (no OCR) and password-protected PDFs are not converted

**Images**
- **Optimization:** recompresses JPG and PNG (cover included) with a maximum width and quality of your choice, showing the space saved beforehand

**Book structure**
- **Table of contents:** rename, move, change level or delete entries; regenerate it from the chapters
- **Book check:** reports missing or undeclared files, broken links and images, invalid markup, missing data
- **Statistics:** chapters, words and estimated reading time
- **Before and after comparison:** chapter by chapter, with differences highlighted (red = removed, green = added) and a "before" or "after" only view
- **Chapter editor:** delete unwanted chapters, reorder, merge or split chapters, fix text by hand; links and table of contents are updated automatically
- **Headings and structure:** finds headings written as plain text (bold, uppercase, “Chapter 3”) and turns them into real headings, also adding them to the table of contents
- **Code cleanup:** removes useless spans, split formatting runs, empty paragraphs, double line breaks, comments and empty attributes
- **Metadata check:** reads the book and suggests fixes for title, authors, language and series (file names used as titles, all caps, “Surname, Name”, several authors in one field, language detected from the text); you choose what to apply
- **Footnotes:** checks references, adds links back, renumbers notes, removes broken links and creates pop-up notes for EPUB 3 readers
- **Accessibility check:** a report with problems, warnings and suggestions on image descriptions, language, headings, tables, links, color contrast, table of contents and accessibility metadata, with hints on how to fix them
- **File validity check:** checks that the file is built correctly (package, manifest, reading order, XML pages, links, images, table of contents) and, before saving, warns you if your changes introduce new problems that could stop it opening on some readers. It is a simplified check and does not replace EPUBCheck
- **Easy updates:** when a new version is out, the app shows an "Update" notice: one tap and you are up to date
- **Open files from your file manager:** once Colophon is installed on a Chromebook or computer, double-clicking an `.epub` opens it straight in the app (not available on Android)

**Interface**
- **Italian and English:** on first launch it proposes your device's language; switch at any time with the IT / EN buttons
- **Summary before saving:** every change is listed and can be excluded individually
- **Undo all:** one tap takes the book and the options back to how they were when opened
- **Material 3 Expressive** interface: soft animated shapes, tonal colors generated from a single seed color, switches, pill buttons and built-in Google Material Symbols icons (work offline)
- Light and dark theme, automatic or chosen by hand, designed for phones, tablets and desktops
- **FAQ and app info** inside the app, with language and theme choice, version, and a **settings backup** (style presets, ignored words, language and theme) you can export and import
- Installable and usable offline (except online lookup)

### Known limitations

- Find and replace works inside a single block of text: a sentence interrupted by bold or italic markup is not matched.
- Some reading apps (for example Kindle or Apple Books) ignore margins and typeface when the reader has set their own.
- Online lookup needs a connection and relies on external services that may temporarily refuse requests.
- The book check reports problems but does not fix them.
- The spell checker uses a dictionary, not AI: it does not know proper names or invented terms (ignore them), skips capitalized words by default and does not check grammar.
- PDF conversion rebuilds text, chapters and paragraphs from the page layout: images, bold and italic are lost, and multi-column pages or complex tables may come out imperfect. Scanned PDFs need OCR first.
- MOBI and AZW3 export is experimental and has not been tested on every Kindle: internal links and the original styles are not carried over. Complex Word layouts may be simplified too.
- Tested on Chrome; other browsers may behave differently.

### Built with

A single static page: plain HTML, CSS and JavaScript, no build step and no backend. [JSZip](https://stuk.github.io/jszip/) reads and writes the EPUB archives, [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2-Clause) reads DOCX and [marked](https://github.com/markedjs/marked) (MIT) reads Markdown, the MOBI/AZW3 reader comes from [foliate-js](https://github.com/johnfactotum/foliate-js) (MIT) and PDFs are read with [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0), [hunspell-asm](https://github.com/kwonoj/hunspell-asm) (MIT) powers the offline spell checker with the Italian dictionary from [wooorm/dictionaries](https://github.com/wooorm/dictionaries) (GPL-3.0) and an English dictionary (MIT and BSD). The typeface is [Roboto Flex](https://github.com/googlefonts/roboto-flex) (SIL OFL 1.1) and the icons are [Material Symbols](https://fonts.google.com/icons) by Google (Apache 2.0). License texts are in `dict/` and `fonts/`.

### Privacy

Colophon works on your device and your books are never uploaded. The only network requests are the optional online lookup (Google Books, Open Library) and the app's own files. Details in [PRIVACY.md](PRIVACY.md).

### Feedback and support

Found a bug or have an idea? [Open an issue](https://github.com/elsewhere-s0ph/Colophon/issues). Colophon is free to use; if it saves you time, you can [buy me a coffee on Ko-fi](https://ko-fi.com/littlelsewhere). A project by [Little Elsewhere](https://littlelsewhere.pages.dev/).

### License

[MIT](LICENSE) © 2026 s0ph. Third-party dictionaries, fonts and libraries keep their own licenses.

---

## Italiano

**Colophon** è un editor EPUB gratuito che funziona interamente nel browser. Correggi un titolo, cambi la copertina, sistemi la tipografia, ripulisci una scansione fatta male, controlli l'accessibilità e converti i libri da un formato all'altro (DOCX, PDF, Kindle e altri): niente software da installare sul computer, niente account, niente caricamenti. Funziona su Chromebook, Android, Windows, macOS e Linux, si installa come una normale app e dopo la prima visita continua a funzionare anche senza connessione.

### Perché Colophon

- **I tuoi libri restano tuoi.** Ogni file viene letto, modificato e salvato sul tuo dispositivo. Non viene mai caricato su nessun server.
- **Niente cambia finché non lo decidi tu.** L'originale non viene mai modificato: il salvataggio crea un nuovo file e prima un riepilogo elenca ogni modifica, così puoi togliere la spunta a quelle che non vuoi.
- **Conversione privata.** Trasformi un file Word, PDF, Kindle o di testo in EPUB, o un EPUB in un altro formato, senza mandare nulla a un convertitore online.
- **Funziona offline.** Correttore ortografico, dizionari, caratteri e icone sono tutti inclusi.
- **Puoi provare senza paura.** Confronta prima e dopo capitolo per capitolo, annulla tutto con un tocco e ricevi un avviso prima di salvare se una modifica potrebbe impedire l'apertura del libro su alcuni lettori.
- **Gratuita e open source.** Niente pubblicità, niente account, nessuna funzione bloccata. Licenza MIT.

### Come iniziare

1. **Usala subito:** apri [colophon-editor.pages.dev](https://colophon-editor.pages.dev), scegli la lingua e seleziona un EPUB.
2. **Installala (facoltativo):** in Chrome o Edge usa il pulsante di installazione nella barra dell'indirizzo; su Android scegli «Aggiungi a schermata Home». Si apre poi come qualsiasi altra app e funziona offline.
3. **Su Android:** installa l'APK dalla pagina delle [release](https://github.com/elsewhere-s0ph/Colophon/releases). Il salvataggio usa la finestra di sistema: i libri finiscono in Download/Colophon, o nella cartella che scegli tu.

### Come funziona

1. Apri un file EPUB (anche da Google Drive, tramite il selettore file del dispositivo).
2. Modifica i campi e le opzioni che ti servono: le sezioni lasciate vuote non cambiano nulla.
3. Prima di salvare, un **riepilogo** elenca ogni modifica (con numero di occorrenze e risparmio sulle immagini): puoi togliere la spunta a quelle che non vuoi applicare.
4. Salva: ottieni un nuovo EPUB con le modifiche.

Un EPUB è un archivio ZIP di pagine XHTML, immagini e un file di descrizione (OPF). Colophon lo legge nel browser, applica le modifiche ai file interessati e lo ricompone rispettando le regole del formato.

### Cosa puoi fare

**Metadati e copertina**
- Titolo, autori, serie e numero, editore, lingua, data, tag e descrizione
- Sostituzione della copertina (JPG o PNG)
- **Ricerca online** di titolo, autore e copertina (Google Books, con Open Library come alternativa)
- Rinomina del file con un modello, per esempio `{serie} {numero} - {titolo}`

**Stile e impaginazione**, con anteprima del primo capitolo che si aggiorna in tempo reale
- Margini, interlinea, spazio tra paragrafi, rientro della prima riga, dimensione del testo
- Allineamento, sillabazione, carattere (Serif o Sans serif)
- Capolettera dopo i titoli, titoli centrati o a sinistra
- **Preset di stile** da salvare e riapplicare ad altri libri
- Pulizia dello stile imposto dall'editore (colori, caratteri, dimensioni) o di tutti gli stili
- **Carattere incorporato:** carica un font (TTF, OTF, WOFF, WOFF2; normale, grassetto, corsivo) e lo inserisce nel libro, così appare uguale su tutti i lettori; l'anteprima lo mostra subito

**Pulizia del testo**
- Virgolette caporali «…» o inglesi “…”, apostrofi tipografici
- Tre puntini in …, spazi doppi, spazio prima della punteggiatura, dialoghi con il trattino lungo
- **Cerca, sostituisci ed elimina** in tutto il libro, anche con espressioni regolari, con conteggio delle occorrenze

**Pulizia da scansione (OCR)**, per libri convertiti da PDF o da scansioni
- Unisce le parole spezzate dal trattino a fine riga ("impera-" / "tore") e i paragrafi interrotti a metà frase
- Toglie i numeri di pagina isolati e le intestazioni o i piè di pagina che si ripetono (scegli tu quali)
- **Analizza** mostra cosa verrebbe corretto, senza cambiare nulla

**Controllo ortografico**
- Trova le parole non presenti nel dizionario, in **italiano o inglese** (per esempio errori di scansione come "vImperatore")
- Mostra la frase in cui compaiono e propone una correzione; scegli tu quali applicare a tutto il libro
- Funziona offline (motore Hunspell compilato in WebAssembly) e può ignorare i nomi propri

**EPUB 3 e accessibilità**
- **Aggiornamento a EPUB 3** dei libri in EPUB 2: nuovo indice di navigazione (quello vecchio resta per i lettori datati), codice delle pagine aggiornato, ruoli e ordinamento degli autori convertiti. I libri aggiornati superano la verifica ufficiale di [EPUBCheck](https://www.w3.org/publishing/epubcheck/) senza errori né avvisi
- **Lingua** impostata in ogni pagina
- **Descrizioni delle immagini:** elenca le immagini senza testo alternativo, con anteprima, e permette di scriverlo o di segnarle come decorative
- **Metadati di accessibilità** (schema.org) in base a ciò che l'app riconosce: testo, immagini, indice, ordine di lettura

**Converti file**

Tutto avviene sul tuo dispositivo, anche offline: nessun file viene caricato. Ogni formato si può convertire in ogni altro, passando dall'EPUB.

| Formato | In EPUB | Da EPUB |
|---|:-:|:-:|
| Word (DOCX) | ✓ | ✓ |
| Testo semplice (TXT) | ✓ | ✓ |
| Markdown | ✓ | ✓ |
| HTML | ✓ | ✓ |
| FB2 | ✓ | – |
| Kindle (MOBI, AZW, AZW3), senza DRM | ✓ | MOBI e AZW3, sperimentale |
| PDF, con testo | ✓ | tramite la finestra di stampa («Salva come PDF») |

- I libri convertiti si aprono subito nell'editor, così puoi correggere metadati, stile e struttura prima di salvare
- I titoli diventano capitoli e l'indice viene creato da solo; le immagini vengono mantenute
- I file protetti da DRM, i PDF scansionati (niente OCR) e quelli con password non vengono convertiti

**Immagini**
- **Ottimizzazione:** ricomprime JPG e PNG (copertina compresa) con larghezza massima e qualità a scelta, mostrando in anticipo il risparmio di spazio

**Struttura del libro**
- **Indice:** rinomina, sposta, cambia livello o elimina le voci; rigenera l'indice dai capitoli
- **Controllo del libro:** segnala file mancanti o non dichiarati, collegamenti e immagini rotti, codice non valido, dati mancanti
- **Statistiche:** capitoli, parole e tempo di lettura stimato
- **Confronto prima e dopo:** capitolo per capitolo, con le differenze evidenziate (rosso = tolto, verde = aggiunto) e la possibilità di vedere solo "prima" o solo "dopo"
- **Editor dei capitoli:** elimina capitoli inutili, cambia l'ordine, unisci o dividi capitoli, correggi il testo a mano; collegamenti e indice vengono aggiornati da soli
- **Titoli e struttura:** trova i titoli scritti come testo semplice (grassetto, maiuscolo, «Capitolo 3») e li trasforma in veri titoli, aggiungendoli anche all'indice
- **Pulizia del codice:** toglie span inutili, tratti di formattazione spezzati, paragrafi vuoti, a capo doppi, commenti e attributi vuoti
- **Controllo dei metadati:** legge il libro e propone correzioni a titolo, autori, lingua e serie (nomi di file usati come titolo, maiuscolo, «Cognome, Nome», più autori nello stesso campo, lingua rilevata dal testo); scegli tu cosa applicare
- **Note a piè di pagina:** controlla i riferimenti, aggiunge i link di ritorno, rinumera le note, toglie i collegamenti rotti e crea note a comparsa per i lettori EPUB 3
- **Controllo di accessibilità:** un rapporto con problemi, avvisi e suggerimenti su descrizioni delle immagini, lingua, titoli, tabelle, collegamenti, contrasto dei colori, indice e metadati di accessibilità, con l'indicazione di come correggere
- **Verifica di validità:** controlla che il file sia costruito correttamente (pacchetto, manifest, ordine di lettura, pagine XML, collegamenti, immagini, indice) e, prima di salvare, avvisa se le modifiche introducono nuovi problemi che potrebbero impedire l'apertura su alcuni lettori. È una verifica semplificata, non sostituisce EPUBCheck
- **Aggiornamenti semplici:** quando esce una nuova versione, l'app mostra un avviso «Aggiorna»: un tocco e sei aggiornato
- **Apri i file dal file manager:** installando Colophon su Chromebook o computer, un doppio clic su un `.epub` lo apre direttamente nell'app (non disponibile su Android)

**Interfaccia**
- **Italiano e inglese:** al primo avvio propone la lingua del dispositivo; si cambia in ogni momento con i pulsanti IT / EN
- **Riepilogo prima del salvataggio:** ogni modifica è elencata e si può escludere singolarmente
- **Annulla tutto:** un tocco riporta il libro e le opzioni a come erano all'apertura
- Interfaccia in stile **Material 3 Expressive**: forme morbide e animate, colori tonali generati da un unico colore di base, interruttori, pulsanti a pillola e icone Google Material Symbols incorporate (funzionano offline)
- Tema chiaro e scuro, automatico o scelto a mano, adatta a telefono, tablet e computer
- **Domande frequenti e info sull'app** dentro l'app, con scelta di lingua e tema, versione e **backup delle impostazioni** (preset di stile, parole ignorate, lingua e tema) da esportare e importare
- Installabile e utilizzabile offline (tranne la ricerca online)

### Limiti noti

- Cerca e sostituisci agisce dentro un singolo blocco di testo: una frase interrotta da un grassetto o da un corsivo non viene trovata.
- Alcune app di lettura (per esempio Kindle o Apple Books) ignorano margini e carattere se l'utente ha impostato i propri.
- La ricerca online richiede connessione e dipende da servizi esterni che possono rifiutare temporaneamente le richieste.
- Il controllo del libro segnala i problemi ma non li corregge.
- Il correttore usa un dizionario, non un'intelligenza artificiale: non conosce nomi propri e termini inventati (vanno ignorati), per impostazione predefinita salta le parole con iniziale maiuscola e non verifica la grammatica.
- La conversione dei PDF ricostruisce testo, capitoli e paragrafi dall'impaginazione: immagini, grassetto e corsivo si perdono e le pagine a più colonne o le tabelle complesse possono venire imperfette. I PDF scansionati richiedono prima un OCR.
- L'esportazione in MOBI e AZW3 è sperimentale e non è stata provata su tutti i Kindle: collegamenti interni e stili originali non vengono mantenuti. Anche le impaginazioni Word complesse possono essere semplificate.
- Testata su Chrome; su altri browser alcune funzioni potrebbero comportarsi diversamente.

### Realizzata con

Una singola pagina statica: HTML, CSS e JavaScript semplici, senza compilazione e senza server. [JSZip](https://stuk.github.io/jszip/) legge e scrive gli archivi EPUB, [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2-Clause) legge i DOCX e [marked](https://github.com/markedjs/marked) (MIT) il Markdown, il lettore MOBI/AZW3 viene da [foliate-js](https://github.com/johnfactotum/foliate-js) (MIT) e i PDF si leggono con [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0), [hunspell-asm](https://github.com/kwonoj/hunspell-asm) (MIT) alimenta il correttore ortografico offline con il dizionario italiano di [wooorm/dictionaries](https://github.com/wooorm/dictionaries) (GPL-3.0) e un dizionario inglese (MIT e BSD). Il carattere è [Roboto Flex](https://github.com/googlefonts/roboto-flex) (SIL OFL 1.1) e le icone sono [Material Symbols](https://fonts.google.com/icons) di Google (Apache 2.0). I testi delle licenze sono in `dict/` e `fonts/`.

### Privacy

Colophon lavora sul tuo dispositivo e i tuoi libri non vengono mai caricati. Le uniche richieste di rete sono la ricerca online facoltativa (Google Books, Open Library) e i file dell'app stessa. Dettagli in [PRIVACY.md](PRIVACY.md).

### Segnalazioni e sostegno

Hai trovato un errore o hai un'idea? [Apri una segnalazione](https://github.com/elsewhere-s0ph/Colophon/issues). Colophon è gratuita; se ti fa risparmiare tempo, puoi [offrirmi un caffè su Ko-fi](https://ko-fi.com/littlelsewhere). Un progetto di [Little Elsewhere](https://littlelsewhere.pages.dev/).

### Licenza

[MIT](LICENSE) © 2026 s0ph. Dizionari, font e librerie di terze parti mantengono le proprie licenze.
