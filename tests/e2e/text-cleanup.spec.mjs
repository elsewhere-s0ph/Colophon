import { test, expect } from "@playwright/test";
import { openApp, openSection, FIXTURE_EPUB } from "./helpers.mjs";

test("il riepilogo pre-salvataggio elenca la pulizia richiesta", async ({ page }) => {
  await openApp(page);
  await page.setInputFiles("#file", FIXTURE_EPUB);
  await expect(page.locator("#book")).toBeVisible();

  // la sezione "Pulizia del testo" è un <details> chiuso: si apre prima di toccare i controlli
  await openSection(page, "t-quotes");
  await page.selectOption("#t-quotes", "it");
  await page.check("#t-dots");
  await page.check("#t-spaces");

  await page.click("#save");

  // dialog di riepilogo: si prepara in asincrono, #rv-ok si abilita quando è pronto
  await expect(page.locator("#review")).toBeVisible();
  await expect(page.locator("#rv-ok")).toBeEnabled();

  // la riga "fmt" (pulizia del testo) esiste e dichiara le tre opzioni
  const fmt = page.locator("#rv-body input[data-k='fmt']");
  await expect(fmt).toHaveCount(1);
  await expect(fmt).toBeChecked();
  await expect(page.locator("#rv-body")).toContainText("virgolette");
  await expect(page.locator("#rv-body")).toContainText("puntini");
  await expect(page.locator("#rv-body")).toContainText("spazi doppi");

  // il conteggio dei capitoli toccati è quello atteso (1 capitolo nel fixture)
  await expect(page.locator("#rv-body")).toContainText("Capitoli modificati: 1");
});
