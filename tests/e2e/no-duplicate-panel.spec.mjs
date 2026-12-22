// Regressione del bug del 6 nov 2026 (commit c6dc883): un upload aveva lasciato
// nel DOM DUE copie del pannello opzioni, con ~68 id duplicati (t-quotes,
// td-sec, sc-run, ...). La copia inerte si vedeva nel sito pubblicato ma i suoi
// controlli non facevano nulla, perché il JS aggancia i listener solo alla prima
// copia (dentro .optwrap). Il fix della Fase 0 ha rimosso le 13 sezioni doppie
// conservando le 4 sezioni uniche (Verifica di validità, Statistiche del libro,
// Confronto prima e dopo, Editor dei capitoli). Questo test deve impedire per
// sempre il ritorno del pannello doppio, in qualunque forma ricompaia.
import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.mjs";

test("il DOM non contiene id duplicati", async ({ page }) => {
  await openApp(page);
  const dups = await page.evaluate(function () {
    var seen = new Set(), dups = [];
    document.querySelectorAll("[id]").forEach(function (el) {
      if (seen.has(el.id)) dups.push(el.id); else seen.add(el.id);
    });
    return dups;
  });
  expect(dups).toEqual([]);
});

test("ogni sezione opzioni esiste una sola volta", async ({ page }) => {
  await openApp(page);
  const titoli = [
    "Stile e impaginazione", "Carattere incorporato", "Pulizia del testo",
    "Pulizia da scansione (OCR)", "Controllo dei metadati", "Note a piè di pagina",
    "Titoli e struttura", "Pulizia del codice", "Cerca, sostituisci ed elimina",
    "Controllo ortografico", "Preset di stile", "Pulizia dello stile del libro",
    "Ottimizza le immagini", "EPUB 3 e accessibilità", "Indice del libro",
    "Controllo del libro", "Verifica di validità", "Statistiche del libro",
    "Confronto prima e dopo", "Editor dei capitoli"
  ];
  for (const t of titoli) {
    const n = await page.locator("details.opt > summary").filter({ hasText: t }).count();
    expect(n, t).toBe(1);
  }
});

test("le 4 sezioni uniche della vecchia seconda copia sono sopravvissute al fix", async ({ page }) => {
  await openApp(page);
  // i loro id esistono nel DOM (il JS li aggancia per nome)
  for (const id of ["va-run", "cmp-sec", "ce-sec"]) {
    await expect(page.locator("#" + id)).toHaveCount(1);
  }
  await expect(page.locator("#stats")).toHaveCount(1);
});
