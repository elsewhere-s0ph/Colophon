import { test, expect } from "@playwright/test";
import { openApp, FIXTURE_TXT } from "./helpers.mjs";

test("converte un TXT in EPUB e lo apre nell'editor", async ({ page }) => {
  page.on("dialog", function (d) { d.accept().catch(function () {}); });

  await openApp(page);

  // sezione "Converti file": details chiuso, si apre dal summary
  await page.locator("#conv > summary").click();
  await expect(page.locator("#cv-file")).toBeVisible();

  await page.setInputFiles("#cv-file", FIXTURE_TXT);
  await page.selectOption("#cv-to", "epub");
  await expect(page.locator("#cv-go")).toBeEnabled();

  await page.click("#cv-go");

  // la conversione apre il risultato nell'editor
  await expect(page.locator("#book")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("#drop")).toBeHidden();
  await expect(page.locator("#cv-msg")).toContainText("Convertito:");
  // il libro convertito ha un titolo nei metadati
  const title = await page.locator("#f-title").inputValue();
  expect(title.trim()).not.toBe("");
});
