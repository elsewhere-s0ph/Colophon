import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.mjs";

test("l'app si carica senza errori", async ({ page }) => {
  const errors = [];
  page.on("pageerror", function (e) { errors.push("pageerror: " + e); });
  page.on("console", function (m) { if (m.type() === "error") errors.push("console: " + m.text()); });

  await openApp(page);

  await expect(page).toHaveTitle(/Colophon/);
  await expect(page.locator("#drop")).toBeVisible();
  await expect(page.locator("#book")).toBeHidden();
  await expect(page.locator("#save")).toBeAttached();
  await expect(page.locator("#lang-sw button[data-l='it']")).toHaveAttribute("aria-pressed", "true");

  expect(errors, "errori in console durante il caricamento:\n" + errors.join("\n")).toEqual([]);
});
