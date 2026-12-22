// Helper condiviso dai test E2E: apre l'app e fissa la lingua su ITALIANO.
// Il primo avvio mostra il dialog onboarding "Scegli la lingua": cliccando il
// suo bottone [data-l="it"] si fissa la lingua E si chiude il dialog, così
// tutte le asserzioni su testi e riepilogo sono deterministiche.
import { expect } from "@playwright/test";
import path from "node:path";

export const FIXTURE_EPUB = path.resolve("tests/fixtures/libro-di-prova.epub");
export const FIXTURE_TXT = path.resolve("tests/fixtures/racconto.txt");

export async function openApp(page) {
  await page.goto("/");
  const onboard = page.locator("#onboard");
  if (await onboard.isVisible()) {
    await page.locator("#onboard button[data-l='it']").click();
  } else {
    await page.locator("#lang-sw button[data-l='it']").click();
  }
  // lingua italiana fissata: l'area di caricamento lo dichiara
  await expect(page.locator("#drop")).toContainText("Scegli un file EPUB");
  return page;
}

// Apre il <details> delle opzioni che contiene il controllo dato. Le sezioni
// sono dei <details> chiusi di default: i controlli dentro non sono visibili
// né azionabili finché la sezione non è aperta. Il conteggio atteso è 1:
// dal 6 nov 2026 (commit c6dc883) fino al fix della Fase 0 il pannello opzioni
// esisteva DUE volte nel DOM con ~68 id duplicati; se dovesse ricapitare,
// toHaveCount(1) fallisce qui invece di far interagire i test con la copia
// sbagliata.
export async function openSection(page, controlId) {
  const sec = page.locator("details.opt:has(#" + controlId + ")");
  await expect(sec).toHaveCount(1);
  if (!(await sec.evaluate(function (el) { return el.open; }))) {
    await sec.locator("> summary").click();
  }
  await expect(sec).toHaveAttribute("open");
  return sec;
}
