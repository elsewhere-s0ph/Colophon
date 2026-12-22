// Scrive l'esito dei test Playwright nel riepilogo della run di GitHub Actions
// ($GITHUB_STEP_SUMMARY). I log delle run grandi vengono troncati nella pagina
// e i log raw non sono sempre accessibili: così i fallimenti si leggono
// direttamente dalla pagina della run, con il messaggio d'errore di ogni test.
import { readFileSync, appendFileSync } from "node:fs";

const dest = process.env.GITHUB_STEP_SUMMARY || "/dev/null";
try {
  const r = JSON.parse(readFileSync("pw-report.json", "utf8"));
  const tests = [];
  (function walk(s) {
    for (const spec of s.specs || []) {
      for (const t of spec.tests || []) {
        const last = t.results[t.results.length - 1] || {};
        tests.push({ titolo: spec.title, stato: last.status || "sconosciuto", err: (last.error && last.error.message) || "" });
      }
    }
    (s.suites || []).forEach(walk);
  })(r);
  const righe = tests.map(function (t) { return "| " + String(t.titolo).replace(/\|/g, "/") + " | " + t.stato + " |"; }).join("\n");
  const errori = tests.filter(function (t) { return t.stato !== "passed" && t.stato !== "skipped" && t.stato !== "sconosciuto"; })
    .map(function (t) { return "### " + t.titolo + "\n\n```\n" + String(t.err).slice(0, 1500) + "\n```"; }).join("\n");
  appendFileSync(dest, "\n## Esito Playwright\n\n| Test | Stato |\n|---|---|\n" + righe + "\n\n" + errori + "\n");
} catch (e) {
  appendFileSync(dest, "\n## Esito Playwright\n\nReport non leggibile: " + e.message + "\n");
}
