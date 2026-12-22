// Unit test della pulizia tipografica (Ondata 1 della scissione).
// fixText è pura stringa→stringa: si testa senza browser né dipendenze.
// I difetti seminati qui sono gli stessi del fixture E2E (make-epub.mjs),
// così unit e E2E raccontano la stessa storia a due livelli.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fixText } from "../../js/text/typography.js";

const O = (extra) => Object.assign({ rules: [] }, extra);

test("apostrofi tipografici: l'amico diventa l’amico", () => {
  assert.equal(fixText("un l'amico caro", O({ apos: true })), "un l’amico caro");
});
test("apostrofi: senza opzione il testo resta com'era", () => {
  assert.equal(fixText("un l'amico caro", O()), "un l'amico caro");
});
test("apostrofo dopo cifra o punteggiatura non viene toccato (solo tra lettere)", () => {
  assert.equal(fixText("l'89", O({ apos: true })), "l'89");
});

test("puntini di sospensione: tre punti diventano …", () => {
  assert.equal(fixText("Aspetta...", O({ dots: true })), "Aspetta…");
});
test("puntini: due punti restano due punti, cinque diventano …", () => {
  assert.equal(fixText("poco..", O({ dots: true })), "poco..");
  assert.equal(fixText("cosa.....", O({ dots: true })), "cosa…");
});

test("spazi doppi diventano uno", () => {
  assert.equal(fixText("Nel  mezzo del  mare", O({ spaces: true })), "Nel mezzo del mare");
});
test("spazi: tabulazioni raddoppiate comprese", () => {
  assert.equal(fixText("a \t\tb", O({ spaces: true })), "a b");
});

test("spazio prima della punteggiatura eliminato", () => {
  assert.equal(fixText("Ecco , pronto ; bene .", O({ punct: true })), "Ecco, pronto; bene.");
});
test("spazio prima della punteggiatura: senza opzione resta", () => {
  assert.equal(fixText("Ecco ,", O()), "Ecco ,");
});

test("dialoghi: trattino iniziale diventa em dash solo a inizio blocco", () => {
  assert.equal(fixText("- Vado via", O({ dash: true }), "", true), "— Vado via");
  assert.equal(fixText("– Vado via", O({ dash: true }), "", true), "— Vado via");
});
test("dialoghi: a metà blocco il trattino resta (es. elenchi puntati con testo)", () => {
  assert.equal(fixText("un - po", O({ dash: true }), "x", false), "un - po");
});

test("sillaba spezzata a fine riga ricomposta (trattino)", () => {
  assert.equal(fixText("una paro-\nla lunga", O({ scan: { hyph: true } })), "una parola lunga");
  assert.equal(fixText("reso-\nconto", O({ scan: { hyph: true } })), "resoconto");
});
test("sillaba spezzata con soft hyphen ricomposta e soft hyphen rimossi", () => {
  assert.equal(fixText("paro­\nle", O({ scan: { hyph: true } })), "parole");
  assert.equal(fixText("reso­\nconto", O({ scan: { hyph: true } })), "resoconto");
});
test("sillaba: senza opzione scan niente ricomposizione", () => {
  assert.equal(fixText("paro-\nle", O()), "paro-\nle");
});

test("caporali italiani: coppie di virgolette dritte diventano «…»", () => {
  assert.equal(fixText('Disse "ciao" e poi "bao"', O({ quotes: "it" }), "", true), "Disse «ciao» e poi «bao»");
});
test("virgolette inglesi: le dritte diventano “…”", () => {
  assert.equal(fixText('Disse "ciao" e poi "bao"', O({ quotes: "en" }), "", true), "Disse “ciao” e poi “bao”");
});
test("caporali: le esistenti vengono normalizzate alla lingua scelta", () => {
  assert.equal(fixText("Disse “ciao” e «bao»", O({ quotes: "it" }), "", true), "Disse «ciao» e «bao»");
});

test("regole di cerca e sostituisci applicate prima delle pulizie", () => {
  const o = O({ dots: true });
  o.rules = [{ re: /Vado via/g, to: "Resto qui" }];
  assert.equal(fixText("Vado via...", o), "Resto qui…");
});
test("le opzioni non attive non toccano niente", () => {
  assert.equal(fixText("Tutto  normale...", O()), "Tutto  normale...");
});
