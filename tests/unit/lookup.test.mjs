// Unit test — js/epub/lookup.js (Ondata 5): fromGoogle() e fromOpenLibrary()
// con fetch stubato (duck-typed): niente rete, si verifica query e mappatura.
// plain() (desc di Google) usa DOMParser: nei test le descrizioni sono assenti.
import test from "node:test";
import assert from "node:assert/strict";
import { fromGoogle, fromOpenLibrary } from "../../js/epub/lookup.js";

let seenUrl = "";
function stubFetch(handler) {
  globalThis.fetch = async (u) => { seenUrl = u; return handler(); };
}

test("fromGoogle: costruisce intitle/inauthor e l'URL completo", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ items: [] }) }));
  await fromGoogle("il nome della rosa", "umberto eco");
  assert.equal(seenUrl,
    "https://www.googleapis.com/books/v1/volumes?maxResults=6&printType=books&q=" +
    encodeURIComponent("intitle:il nome della rosa inauthor:umberto eco"));
});

test("fromGoogle: senza autore niente inauthor", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ items: [] }) }));
  await fromGoogle("dune", "");
  assert.ok(seenUrl.endsWith(encodeURIComponent("intitle:dune")));
});

test("fromGoogle: mappa un volume completo (http→https, zoom 2 per la copertina)", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ items: [
    { volumeInfo: { title: "Il Nome della Rosa", authors: ["Umberto Eco"], publisher: "Bompiani",
      language: "it", publishedDate: "1980-11-04", categories: ["Giallo storico"],
      imageLinks: { thumbnail: "http://books.google.com/books/content?id=abc&zoom=1&edge=curl" } } }
  ]})}));
  const r = await fromGoogle("il nome della rosa", "umberto eco");
  assert.equal(r.length, 1);
  const v = r[0];
  assert.equal(v.title, "Il Nome della Rosa");
  assert.deepEqual(v.authors, ["Umberto Eco"]);
  assert.equal(v.publisher, "Bompiani");
  assert.equal(v.language, "it");
  assert.equal(v.date, "1980-11-04");
  assert.deepEqual(v.tags, ["Giallo storico"]);
  assert.equal(v.thumb, "https://books.google.com/books/content?id=abc&zoom=1&edge=curl");
  assert.equal(v.cover, "https://books.google.com/books/content?id=abc&zoom=2&edge=curl");
});

test("fromGoogle: volume monco → array vuoti e stringhe vuote", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ items: [{ volumeInfo: { title: "Solo titolo" } }] }) }));
  const r = await fromGoogle("solo titolo", "");
  assert.deepEqual(r[0].authors, []);
  assert.deepEqual(r[0].tags, []);
  assert.equal(r[0].publisher, undefined);
  assert.equal(r[0].thumb, "");
  assert.equal(r[0].cover, "");
});

test("fromGoogle: risposta senza items → lista vuota", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({}) }));
  assert.deepEqual(await fromGoogle("x", ""), []);
});

test("fromGoogle: errore HTTP → eccezione col nome del servizio", async () => {
  stubFetch(() => ({ ok: false, status: 503 }));
  await assert.rejects(() => fromGoogle("x", ""), /Google Books 503/);
});

test("fromOpenLibrary: costruisce l'URL con title e author", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ docs: [] }) }));
  await fromOpenLibrary("dune", "frank herbert");
  assert.equal(seenUrl,
    "https://openlibrary.org/search.json?limit=6&fields=title,author_name,publisher,first_publish_year,language,subject,cover_i&title=" +
    encodeURIComponent("dune") + "&author=" + encodeURIComponent("frank herbert"));
});

test("fromOpenLibrary: mappa un doc completo (lingua MARC→ISO, copertine S/L)", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ docs: [
    { title: "Dune", author_name: ["Frank Herbert"], publisher: ["Chilton Books", "Edizione B"],
      first_publish_year: 1965, language: ["eng"], subject: ["s1", "s2", "s3", "s4", "s5", "s6", "s7"],
      cover_i: 12345 }
  ]})}));
  const r = await fromOpenLibrary("dune", "herbert");
  assert.equal(r.length, 1);
  const d = r[0];
  assert.equal(d.title, "Dune");
  assert.deepEqual(d.authors, ["Frank Herbert"]);
  assert.equal(d.publisher, "Chilton Books");       // solo il primo
  assert.equal(d.language, "en");                    // eng → en
  assert.equal(d.date, "1965");                      // numero → stringa
  assert.deepEqual(d.tags, ["s1", "s2", "s3", "s4", "s5"]); // max 5
  assert.equal(d.thumb, "https://covers.openlibrary.org/b/id/12345-S.jpg");
  assert.equal(d.cover, "https://covers.openlibrary.org/b/id/12345-L.jpg");
});

test("fromOpenLibrary: lingua non mappata e senza copertina → stringhe vuote", async () => {
  stubFetch(() => ({ ok: true, json: async () => ({ docs: [{ title: "Senza nulla", language: ["xyzzy"] }] }) }));
  const r = await fromOpenLibrary("senza nulla", "");
  assert.equal(r[0].language, "");
  assert.equal(r[0].thumb, "");
  assert.equal(r[0].cover, "");
  assert.equal(r[0].date, "");
});

test("fromOpenLibrary: errore HTTP → eccezione col nome del servizio", async () => {
  stubFetch(() => ({ ok: false, status: 500 }));
  await assert.rejects(() => fromOpenLibrary("x", ""), /Open Library 500/);
});
