import { test, expect } from "@playwright/test";
import { openApp, FIXTURE_EPUB } from "./helpers.mjs";

test("apre un EPUB e mostra i suoi metadati", async ({ page }) => {
  await openApp(page);

  await page.setInputFiles("#file", FIXTURE_EPUB);

  // il pannello libro sostituisce l'area di caricamento
  await expect(page.locator("#drop")).toBeHidden();
  await expect(page.locator("#book")).toBeVisible();

  // metadati letti dall'OPF del fixture
  await expect(page.locator("#f-title")).toHaveValue("Il libro di prova");
  await expect(page.locator("#f-authors")).toHaveValue("Rossi, Maria");
  await expect(page.locator("#f-lang")).toHaveValue("it");
  await expect(page.locator("#fname")).toHaveText("libro-di-prova.epub");

  // anteprima del primo capitolo generata
  await expect(page.locator("#pv")).toContainText("Il vecchio pescatore");
});
