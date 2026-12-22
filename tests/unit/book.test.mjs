// Unit test — js/epub/book.js (Ondata 5): drm() su zip finto duck-typed.
// plain() usa DOMParser (solo browser): coperta dagli E2E.
import test from "node:test";
import assert from "node:assert/strict";
import { drm } from "../../js/epub/book.js";

// zip finto: risponde solo a file("META-INF/encryption.xml"); ogni altro
// nome richiesto è un errore di contrato e lo fa notare il test.
function zipOf(xml) {
  const asked = [];
  return {
    asked,
    file(name) {
      asked.push(name);
      if (name === "META-INF/encryption.xml") return { async: () => xml };
      return null;
    }
  };
}
const noEncryption = { file: () => null };

test("drm: senza encryption.xml non è DRM", async () => {
  assert.equal(await drm(noEncryption), false);
});

test("drm: chiede solo META-INF/encryption.xml", async () => {
  const z = zipOf("");
  await drm(z);
  assert.deepEqual(z.asked, ["META-INF/encryption.xml"]);
});

test("drm: encryption.xml senza alcun Algorithm non è DRM", async () => {
  assert.equal(await drm(zipOf("<encryption>quiete</encryption>")), false);
});

test("drm: il solo offuscamento font IDPF non è DRM", async () => {
  const xml = '<enc:EncryptionData Algorithm="http://www.idpf.org/2008/embedding?font=abcd"/>';
  assert.equal(await drm(zipOf(xml)), false);
});

test("drm: il solo Adobe RC dei font non è DRM", async () => {
  const xml = '<enc:EncryptionData Algorithm="ns.adobe.com/pdf/enc#RC"/>';
  assert.equal(await drm(zipOf(xml)), false);
});

test("drm: la cifratura AES del W3C è DRM", async () => {
  const xml = '<enc:EncryptionData Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>';
  assert.equal(await drm(zipOf(xml)), true);
});

test("drm: font offuscati + altra cifratura insieme è DRM", async () => {
  const xml = '<e Algorithm="http://www.idpf.org/2008/embedding"/><e Algorithm="http://www.w3.org/2001/04/xmlenc#aes256-cbc"/>';
  assert.equal(await drm(zipOf(xml)), true);
});
