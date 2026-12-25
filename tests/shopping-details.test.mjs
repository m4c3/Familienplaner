import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCard } from "./helpers/load.mjs";

const { ctx } = loadCard(new URL("../dist/familienplaner-plus.js", import.meta.url).pathname);
const { suggestions } = ctx.__FP_PLUS__.shoppingDetails;
const plain = (o) => JSON.parse(JSON.stringify(o));
const build = (lang = "de", todos = {}) => ({ _config: { sprache: lang }, _todos: todos });
const quantities = ["1 Stück", "2 Stück", "3 Stück"];
const past = (summary, description) => ({ summary, description, status: "completed" });

test("Lokale Vorschläge sind produktspezifisch, sprachabhängig und erkennen Synonyme", () => {
  const de = build();
  const en = build("en");
  assert.ok(suggestions(de, "todo.market", " MILCH ").suggested.includes("1,5 % Fett"));
  assert.ok(suggestions(en, "todo.market", "milk").suggested.includes("semi-skimmed"));
  assert.ok(suggestions(de, "todo.market", "Topfen").suggested.includes("250 g"));
  assert.ok(suggestions(de, "todo.market", "Schrauben").suggested.includes("M4"));
  assert.ok(!suggestions(de, "todo.market", "Vollmilch").suggested.includes("1,5 % Fett"));
  assert.deepEqual(plain(suggestions(de, "todo.market", "Mil")), { quantities, history: [], suggested: [] });
});

test("Historie verwendet nur abgeschlossene Artikel derselben Liste und dedupliziert Beschreibungen", () => {
  const card = build("de", {
    "todo.market": [
      past("  MILCH ", "  1 l "),
      past("Milch", "1 L"),
      past("Milch", "Hausmarke"),
      past("Milch", "  "),
      past("Milch", null),
      past("Hafermilch", "Nicht dieser Artikel"),
      { summary: "Milch", description: "Noch offen", status: "needs_action" },
    ],
    "todo.hardware": [past("Milch", "Andere Liste")],
  });
  const result = plain(suggestions(card, "todo.market", "Milch"));
  assert.deepEqual(result.history, ["1 l", "Hausmarke"]);
  assert.ok(!result.suggested.includes("1 l"));
  assert.deepEqual(plain(suggestions(card, "todo.hardware", "Milch")).history, ["Andere Liste"]);
});

test("Unbekannte Artikel erhalten Stückzahlen und auch die eigene Historie", () => {
  const card = build("de", { "todo.market": [past("Sonderartikel", "3er Pack")] });
  assert.deepEqual(plain(suggestions(card, "todo.market", "Sonderartikel")), { quantities, history: ["3er Pack"], suggested: [] });
  assert.deepEqual(plain(suggestions(card, "todo.market", "Unbekannt")), { quantities, history: [], suggested: [] });
  assert.deepEqual(plain(suggestions(card, "todo.market", " ")), { quantities: [], history: [], suggested: [] });
});

test("Detailchips bleiben auf je fünf Vorschläge begrenzt", () => {
  const card = build("de", { "todo.market": Array.from({ length: 10 }, (_, n) => past("Mehl", `Marke ${n}`)) });
  assert.equal(suggestions(card, "todo.market", "Mehl").history.length, 5);
  assert.ok(suggestions(card, "todo.market", "Mehl").suggested.length <= 5);
});

test("Jeder nichtleere Artikel hat dieselben drei Stückzahlvorschläge; keine Duplikate", () => {
  const de = build("de", { "todo.market": [past("Birnen", "1 Stück"), past("Birnen", " 2 stück "), past("Birnen", "3 Stück, reif")] });
  for (const name of ["Birnen", "Mehl", "Milch", "Sonderartikel"]) {
    assert.deepEqual(plain(suggestions(de, "todo.market", name)).quantities, quantities);
  }
  const pear = plain(suggestions(de, "todo.market", "Birnen"));
  assert.deepEqual(pear.history, ["3 Stück, reif"]);
  assert.ok(!pear.suggested.includes("2 Stück"));
  assert.deepEqual(plain(suggestions(build("en"), "todo.market", "Unknown")).quantities, ["1 pc", "2 pcs", "3 pcs"]);
});

test("Fest hinterlegte Details enthalten keine Liter- oder Milliliterangaben; Sorten bleiben erhalten", () => {
  const de = build("de");
  const en = build("en");
  for (const [card, names] of [
    [de, ["Milch", "Vollmilch", "Hafermilch", "Sahne", "Wasser", "Saft", "Olivenöl", "Öl", "Müllbeutel"]],
    [en, ["milk", "whole milk", "oat milk", "cream", "water", "juice", "olive oil", "oil", "bin bags"]],
  ]) {
    for (const name of names) {
      assert.ok(suggestions(card, "todo.market", name).suggested.every(v => !/\d\s*(?:ml|l|liter|litre)s?\b/i.test(v)), name);
    }
  }
  assert.deepEqual(plain(suggestions(de, "todo.market", "Milch")).suggested, ["1,5 % Fett", "3,5 % Fett", "laktosefrei"]);
  assert.deepEqual(plain(suggestions(de, "todo.market", "Wasser")).suggested, ["still", "sprudelnd"]);
  assert.equal(suggestions(de, "todo.market", "Müllbeutel").suggested.length, 0);
});

test("Basis allein: Stift für Bring!-Listen mit änderbaren Details, Listen-ID im Reiter escaped", () => {
  const { registry } = loadCard(new URL("../dist/familienplaner-card.js", import.meta.url).pathname);
  const proto = registry.get("familienplaner-card").prototype;
  const odd = 'todo.x"><img src=x onerror=alert(1)>';
  const card = {
    _hass: { states: {
      "todo.market": { attributes: { friendly_name: "Bring! Markt", supported_features: 1 | 2 | 4 | 64 } },
      "todo.basic": { attributes: { friendly_name: "Bring! Basis", supported_features: 1 | 2 } },
      [odd]: { attributes: { friendly_name: "Andere" } },
    } },
    _todos: {
      "todo.market": [{ uid: "p1", summary: "Birnen <b>", description: "2 Stück", status: "needs_action" }],
      "todo.basic": [{ uid: "s1", summary: "Seife", status: "needs_action" }],
    },
    _bringLists: () => ["todo.market", "todo.basic", odd],
    _shopList: "todo.market",
  };
  const html = proto._shopPanel.call(card);
  assert.match(html, /<button data-act="fpp-shop-edit" data-uid="p1" aria-label="Details bearbeiten: Birnen &lt;b&gt;" title="Details bearbeiten">/);
  assert.match(html, /<button data-act="shopdone" data-uid="p1" aria-label="Abhaken: Birnen &lt;b&gt;"><span class="box"><\/span><\/button>/);
  assert.match(html, /class="shop-pencil" icon="mdi:pencil-outline"/);
  assert.ok(html.includes('data-id="todo.x&quot;&gt;&lt;img src=x onerror=alert(1)&gt;"'));
  assert.ok(!html.includes("<img"));
  card._shopList = "todo.basic";
  const basic = proto._shopPanel.call(card);
  assert.ok(!basic.includes("fpp-shop-edit"));
  assert.match(basic, /<li><button data-act="shopdone" data-uid="s1"><span class="box"><\/span><span class="tt">Seife<\/span><\/button><\/li>/);
});
