// Test anti-regressione del bug segnalato nel test manuale dell'Ondata 1
// (22 dic 2026, telefono): aprendo il PRIMO accordion del pannello opzioni
// la pagina saltava in cima UNA volta sola; l'accordion restava aperto
// (nessun reload). L'audit del codice non ha trovato nessuno scroll legato
// al toggle: il sospetto è la classe di bug Chromium Android "la pagina
// torna in cima al primo render di un elemento" (telerik/kendo-angular#3686:
// si riproduce su Android e sui simulatori mobile di Chrome DevTools, non su
// iOS). Questo test emula un Pixel in touch e verifica due cose:
//   1. lo scroll non si muove quando si aprono gli accordion;
//   2. NESSUN codice dell'app chiama scrollTo/scrollIntoView/focus mentre
//      accade (il log traccia ogni chiamata con lo stack): se lo scroll si
//      muove con il log vuoto, il colpevole è il comportamento del browser.
import { test, expect, devices } from "@playwright/test";
import { openApp, FIXTURE_EPUB } from "./helpers.mjs";

test.use({ ...devices["Pixel 7"] });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__scrollLog = [];
    const push = function (what, info) {
      try {
        window.__scrollLog.push({ what: what, info: info, stack: String(new Error().stack).slice(0, 600) });
      } catch (e) {}
    };
    const origScrollTo = window.scrollTo.bind(window);
    window.scrollTo = function () { push("scrollTo", Array.prototype.join.call(arguments, ",")); return origScrollTo.apply(null, arguments); };
    const si = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function () { push("scrollIntoView", this.id || this.className || this.tagName); return si.apply(this, arguments); };
    const fo = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function () { push("focus", this.id || this.className || this.tagName); return fo.apply(this, arguments); };
  });
});

async function scrollY(page) {
  return page.evaluate(function () { return window.scrollY; });
}

test("aprire gli accordion del pannello opzioni non sposta lo scroll (Pixel touch)", async ({ page }) => {
  await openApp(page);
  await page.setInputFiles("#file", FIXTURE_EPUB);
  await expect(page.locator("#book")).toBeVisible();
  await expect(page.locator("#pv")).toContainText("Il vecchio pescatore");
  // Il log va azzerato SOLO ORA: all'avvio l'app fa focus programmatici legittimi
  // (il dialogo onboarding della lingua); quello che conta è la finestra del test.
  await page.evaluate(function () { window.__scrollLog = []; });

  // Primo accordion: "Stile e impaginazione" (contiene #s-margin)
  const sec1 = page.locator("details.opt:has(#s-margin)");
  await expect(sec1).toHaveCount(1);
  await sec1.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400); // assesta lo scroll (html ha scroll-behavior:smooth)
  const y1 = await scrollY(page);
  await sec1.locator("> summary").tap();
  await expect(sec1).toHaveAttribute("open"); // se ci fosse un reload, qui il details risulterebbe chiuso
  await page.waitForTimeout(1200); // dropin .35s + qualsiasi async in volo
  const y1dopo = await scrollY(page);
  expect(Math.abs(y1dopo - y1), "apertura 1° accordion: lo scroll è saltato da " + y1 + " a " + y1dopo).toBeLessThanOrEqual(6);

  // Secondo accordion più in basso: "Pulizia del testo" (contiene #t-quotes)
  const sec2 = page.locator("details.opt:has(#t-quotes)");
  await expect(sec2).toHaveCount(1);
  await sec2.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const y2 = await scrollY(page);
  await sec2.locator("> summary").tap();
  await expect(sec2).toHaveAttribute("open");
  await page.waitForTimeout(1200);
  const y2dopo = await scrollY(page);
  expect(Math.abs(y2dopo - y2), "apertura 2° accordion: lo scroll è saltato da " + y2 + " a " + y2dopo).toBeLessThanOrEqual(6);

  // Nessun codice dell'app deve aver scrollato o dato focus durante il test
  const log = await page.evaluate(function () { return window.__scrollLog; });
  expect(log, "scroll/focus programmatici inattesi: " + JSON.stringify(log, null, 2)).toEqual([]);
});

// Dal test manuale su telefono (22 dic 2026): l'anteprima del primo capitolo
// è position:sticky di design (resta in cima mentre si scorrono le sezioni di
// testo dentro .optwrap), ma su telefono il box a tutta larghezza copriva gli
// header delle sezioni. Fix: (pointer:coarse) la rende statica sui touch,
// unita alla regola esistente max-height:700px. Questo test impedisce la
// regressione: su Pixel touch il box NON deve essere sticky.
test("su telefono l'anteprima del primo capitolo non è sticky (non copre le sezioni)", async ({ page }) => {
  await openApp(page);
  await page.setInputFiles("#file", FIXTURE_EPUB);
  await expect(page.locator("#book")).toBeVisible();
  const pos = await page.evaluate(function () {
    return getComputedStyle(document.getElementById("pvbox")).position;
  });
  expect(pos, "il box dell'anteprima deve essere static sui touch: era " + pos).toBe("static");
});
