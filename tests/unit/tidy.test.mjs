// Unit test di Pulizia del codice (Ondata 2 della scissione).
// tidyDoc lavora sul documento (serve il DOM: coperta dagli E2E); qui si testa
// la parte pura: quali set di opzioni attivano la pulizia.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tidyOn } from "../../js/text/tidy.js";

test("tidyOn: basta una opzione accesa", () => {
  assert.ok(tidyOn({ span: true, empty: false, br: false, attr: false }));
  assert.ok(tidyOn({ span: false, empty: false, br: false, attr: true }));
});

test("tidyOn: tutto spento non attiva nulla", () => {
  assert.ok(!tidyOn({ span: false, empty: false, br: false, attr: false }));
  assert.ok(!tidyOn({}));
});
