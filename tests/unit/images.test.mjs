// Unit test — js/epub/images.js (Ondata 5): fmtSize().
// Aspettative verificate col comportamento reale (MB con un decimale,
// KB arrotondati ma mai sotto 1).
import test from "node:test";
import assert from "node:assert/strict";
import { fmtSize } from "../../js/epub/images.js";

test("fmtSize: 0 byte diventa 1 KB (mai peso zero)", () => {
  assert.equal(fmtSize(0), "1 KB");
});

test("fmtSize: sotto il KB arrotonda comunque a 1", () => {
  assert.equal(fmtSize(512), "1 KB");
});

test("fmtSize: 1,5 KB arrotonda a 2 KB", () => {
  assert.equal(fmtSize(1536), "2 KB");
});

test("fmtSize: 1 KB esatto resta 1 KB (il MB inizia a 1048576)", () => {
  assert.equal(fmtSize(1024), "1 KB");
  assert.equal(fmtSize(1048575), "1024 KB");
});

test("fmtSize: il MB esatto passa ai MB con un decimale", () => {
  assert.equal(fmtSize(1048576), "1.0 MB");
});

test("fmtSize: MB e mezzi MB con un decimale", () => {
  assert.equal(fmtSize(1572864), "1.5 MB");
  assert.equal(fmtSize(10485760), "10.0 MB");
});
