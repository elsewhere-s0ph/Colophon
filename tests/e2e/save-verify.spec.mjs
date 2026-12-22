import { test, expect } from "@playwright/test";
import { openApp, openSection, FIXTURE_EPUB } from "./helpers.mjs";
import { verifySaved } from "./verify-epub.mjs";
import { tmpdir } from "node:os";
import path from "node:path";

test("salva un EPUB valido con le modifiche applicate", async ({ page }) => {
  // belt & braces: se l'app chiede conferma (nuovi problemi di validità) si prosegue
  page.on("dialog", function (d) { d.accept().catch(function () {}); });

  await openApp(page);
  await page.setInputFiles("#file", FIXTURE_EPUB);
  await expect(page.locator("#book")).toBeVisible();

  // la sezione "Pulizia del testo" è un <details> chiuso: si apre prima di toccare i controlli
  await openSection(page, "t-quotes");
  await page.selectOption("#t-quotes", "it");
  await page.check("#t-dots");
  await page.check("#t-spaces");

  await page.click("#save");
  await expect(page.locator("#rv-ok")).toBeEnabled();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#rv-ok"),
  ]);

  // il nome esce dal modello di rinomina ({autore} - {titolo}), rename è attivo di default
  expect(download.suggestedFilename()).toBe("Rossi, Maria - Il libro di prova.epub");

  const target = path.join(tmpdir(), download.suggestedFilename());
  await download.saveAs(target);

  // verità finale: il file scaricato è un EPUB ben fatto e contiene le pulizie
  const info = await verifySaved(target, { quotes: true, dots: true, spaces: true });
  expect(info.files).toBeGreaterThanOrEqual(5);

  // l'app conferma il salvataggio nel messaggio di stato
  await expect(page.locator("#msg")).toContainText("File salvato:");
});
