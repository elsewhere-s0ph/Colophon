import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.mjs";

test("la lingua si cambia e resta dopo un ricaricamento", async ({ page }) => {
  await openApp(page); // italiano fissato

  // switch a inglese dal pulsante in nav
  await page.click("#lang-sw button[data-l='en']");
  await expect(page.locator("#drop")).toContainText("Choose an EPUB file");
  await expect(page.locator("#lang-sw button[data-l='en']")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#lang-sw button[data-l='it']")).toHaveAttribute("aria-pressed", "false");

  // persistenza: la preferenza sopravvive a un reload (chiave epubLang)
  await page.reload();
  await expect(page.locator("#drop")).toContainText("Choose an EPUB file");
  await expect(page.locator("#onboard")).toBeHidden();

  // ritorno all'italiano
  await page.click("#lang-sw button[data-l='it']");
  await expect(page.locator("#drop")).toContainText("Scegli un file EPUB");
});
