import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCard } from "./helpers/load.mjs";

const { ctx } = loadCard(new URL("../dist/familienplaner-plus.js", import.meta.url).pathname);
const { suggestions } = ctx.__FP_PLUS__.shoppingDetails;
const plain = (o) => JSON.parse(JSON.stringify(o));
const build = (lang = "de", todos = {}) => ({ _config: { sprache: lang }, _todos: todos });
const past = (summary, description) => ({ summary, description, status: "completed" });

test("Lokale Vorschläge sind produktspezifisch, sprachabhängig und erkennen Synonyme", () => {
  const de = build();
  const en = build("en");
  assert.ok(suggestions(de, "todo.market", " MILCH ").suggested.includes("1 l, 1,5 % Fett"));
  assert.ok(suggestions(en, "todo.market", "milk").suggested.includes("1 l, semi-skimmed"));
  assert.ok(suggestions(de, "todo.market", "Topfen").suggested.includes("250 g"));
  assert.ok(suggestions(de, "todo.market", "Schrauben").suggested.includes("M4"));
  assert.ok(!suggestions(de, "todo.market", "Vollmilch").suggested.includes("1 l, 1,5 % Fett"));
  assert.deepEqual(plain(suggestions(de, "todo.market", "Mil")), { history: [], suggested: [] });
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

test("Unbekannte Artikel bleiben ohne Vorgaben, Historie funktioniert auch bei eigenen Produkten", () => {
  const card = build("de", { "todo.market": [past("Sonderartikel", "3er Pack")] });
  assert.deepEqual(plain(suggestions(card, "todo.market", "Sonderartikel")), { history: ["3er Pack"], suggested: [] });
  assert.deepEqual(plain(suggestions(card, "todo.market", "Unbekannt")), { history: [], suggested: [] });
  assert.deepEqual(plain(suggestions(card, "todo.market", " ")), { history: [], suggested: [] });
});

test("Detailchips bleiben auf je fünf Vorschläge begrenzt", () => {
  const card = build("de", { "todo.market": Array.from({ length: 10 }, (_, n) => past("Mehl", `Marke ${n}`)) });
  assert.equal(suggestions(card, "todo.market", "Mehl").history.length, 5);
  assert.ok(suggestions(card, "todo.market", "Mehl").suggested.length <= 5);
});
