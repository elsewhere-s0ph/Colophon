// Unit test del Controllo dei metadati (Ondata 2 della scissione).
// mqCap/mqTitle/mqName/mqIsCaps/mqIsLower/mqDetect sono pure stringa→stringa
// (o stringa→lingua): si testano senza browser né dipendenze.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mqCap, mqTitle, mqName, mqIsCaps, mqIsLower, mqDetect, MQ_BADT, MQ_BADA, MQ_FRONT } from "../../js/meta/metadata.js";

test("mqCap: prima lettera e lettere dopo apostrofo o trattino", () => {
  assert.equal(mqCap("roma"), "Roma");
  assert.equal(mqCap("l'arte"), "L'Arte");
  assert.equal(mqCap("fedele-noi"), "Fedele-Noi");
});

test("mqTitle: maiuscole ai posti giusti, piccole parole in minuscolo", () => {
  assert.equal(mqTitle("la fine delle cose"), "La Fine delle Cose");
  assert.equal(mqTitle("guerra e pace"), "Guerra e Pace");           // «e» resta in minuscolo
  assert.equal(mqTitle("il nome della rosa"), "Il Nome della Rosa"); // «della» resta in minuscolo
  assert.equal(mqTitle("l'albero delle bevande"), "L'Albero delle Bevande");
});

test("mqName: particelle olandesi e tedesche in minuscolo", () => {
  assert.equal(mqName("marco de vito"), "Marco de Vito");
  assert.equal(mqName("ludwig van beethoven"), "Ludwig van Beethoven");
  assert.equal(mqName("annA ROSSI"), "Anna Rossi");
});

test("mqIsCaps e mqIsLower riconoscono i maiuscoli/minuscoli interi", () => {
  assert.ok(mqIsCaps("GUERRA"));
  assert.ok(!mqIsCaps("Guerra"));
  assert.ok(mqIsLower("guerra"));
  assert.ok(!mqIsLower("Guerra"));
  assert.ok(!mqIsCaps("123"));  // servono lettere
});

const parole = (s, n) => Array(n).fill(s.split(" ")).flat().join(" ");

test("mqDetect: riconosce l'italiano e l'inglese dal testo", () => {
  const it = parole("il lo la che e di per con non sono come più ma anche se si nel della", 10);
  assert.equal(mqDetect(it), "it");
  const en = parole("the and of to a in is that it was for on with as he she his her they you not", 10);
  assert.equal(mqDetect(en), "en");
});

test("mqDetect: testi troppo corti o neutri non dicono nulla", () => {
  assert.equal(mqDetect("ciao"), null);
  assert.equal(mqDetect(parole("xyzzy xyzzy xyzzy", 100)), null);
});

test("pattern dei titoli e autori «brutti»", () => {
  assert.ok(MQ_BADT.test("unknown"));
  assert.ok(MQ_BADT.test("Senza Titolo"));
  assert.ok(!MQ_BADT.test("Il nome della rosa"));
  assert.ok(MQ_BADA.test("Autore"));
  assert.ok(!MQ_BADA.test("Umberto Eco"));
});

test("pattern delle pagine di servizio (frontespizio, copyright…)", () => {
  assert.ok(MQ_FRONT.test("Copyright"));
  assert.ok(MQ_FRONT.test("Indice"));
  assert.ok(MQ_FRONT.test("Table of contents"));
  assert.ok(!MQ_FRONT.test("Una pagina qualunque"));
});
