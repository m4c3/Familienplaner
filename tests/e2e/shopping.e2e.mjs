import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const PAGE = new URL("../harness/index.html", import.meta.url).href + "?shopping=1&dunkel=dunkel";
let browser, page;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });
beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "de-DE", timezoneId: "Europe/Berlin" });
  await page.goto(PAGE);
  await page.locator('.shop [data-act="fpp-shop-edit"]', { hasText: "Birnen" }).waitFor();
});
afterEach(async () => { await page?.close(); });

const item = (name) => page.locator(".shop li", { hasText: name });
const open = (name) => item(name).locator('[data-act="fpp-shop-edit"]').click();
const details = () => page.locator("#fpp-shop-details");
const title = () => page.locator("#fpp-shop-name");
const save = () => page.locator('[data-m="fpp-shop-save"]');
const writes = () => page.evaluate(() => window.__calls.filter((c) => /^todo\.(add|update)_item$/.test(c.type)));

test("Bestehende Bring!-Details bearbeiten und leeren, ohne Artikel abzuhaken", async () => {
  await open("Birnen");
  assert.equal(await details().inputValue(), "2 Stück");
  await details().fill('  3 Stück & "reif"  ');
  await save().click();
  await page.locator('.shop .sub', { hasText: '3 Stück & "reif"' }).waitFor();
  assert.equal(await page.locator("#modal .dlg").count(), 0);
  assert.deepEqual(await writes(), [{ type: "todo.update_item", data: { item: "p1", description: '3 Stück & "reif"' }, target: { entity_id: "todo.market" } }]);
  await open("Birnen");
  await details().fill("");
  await save().click();
  await page.locator("#modal .dlg").waitFor({ state: "detached" });
  await item("Birnen").locator(".sub").waitFor({ state: "detached" });
  assert.equal((await writes()).at(-1).data.description, "");
  assert.equal(await page.evaluate(() => window.__todos["todo.market"][0].status), "needs_action");
  await item("Birnen").locator('[data-act="shopdone"]').click();
  await item("Birnen").waitFor({ state: "detached" });
  assert.equal((await writes()).at(-1).data.status, "completed");
});

test("Artikel mit und ohne Details anlegen, Felder nach Erfolg zurücksetzen", async () => {
  await page.locator('.shop [data-act="addshop"]').click();
  await save().click();
  assert.equal(await page.locator("#modal .flash").textContent(), "Bitte einen Artikelnamen eingeben.");
  assert.equal((await writes()).length, 0);
  await title().fill("  Haferdrink  ");
  await details().fill("  1 Liter  ");
  await save().click();
  await item("Haferdrink").locator(".sub", { hasText: "1 Liter" }).waitFor();
  assert.equal(await title().inputValue(), "");
  assert.equal(await details().inputValue(), "");
  await title().fill("Reis");
  await title().press("Enter");
  await item("Reis").waitFor();
  assert.deepEqual(await writes(), [
    { type: "todo.add_item", data: { item: "Haferdrink", description: "1 Liter" }, target: { entity_id: "todo.market" } },
    { type: "todo.add_item", data: { item: "Reis" }, target: { entity_id: "todo.market" } },
  ]);
  assert.equal(await details().inputValue(), "");
  await page.locator('[data-m="close"].btn').click();
  await open("Mehl");
  assert.equal(await details().inputValue(), "");
  await details().fill("Type 550");
  await save().click();
  await item("Mehl").locator(".sub", { hasText: "Type 550" }).waitFor();
});

test("Listen-Ziel und UID stimmen, Abbrechen schreibt nichts; Fehler behält Eingabe", async () => {
  await page.locator('[data-act="shoplist"][data-id="todo.hardware"]').click();
  await open("Schrauben");
  await details().fill("M5");
  await page.locator('[data-m="close"].btn').click();
  assert.equal((await writes()).length, 0);
  await open("Schrauben");
  assert.equal(await details().inputValue(), "M4");
  await details().fill("M6");
  await page.evaluate(() => { window.__failNext = "todo.update_item"; });
  await save().click();
  await page.locator("#modal .flash", { hasText: "Nicht gespeichert" }).waitFor();
  assert.equal(await details().inputValue(), "M6");
  await save().click();
  await item("Schrauben").locator(".sub", { hasText: "M6" }).waitFor();
  assert.equal((await writes()).at(-1).target.entity_id, "todo.hardware");
  assert.equal(await page.evaluate(() => window.__todos["todo.market"][0].description), "2 Stück");
});

test("Schnelles Doppel-Speichern erzeugt keinen doppelten Artikel", async () => {
  await page.locator('.shop [data-act="addshop"]').click();
  await title().fill("Brot");
  await details().fill("Vollkorn");
  await page.evaluate(() => { window.__writeGate = new Promise((resolve) => { window.__releaseWrite = resolve; }); });
  await save().click();
  assert.equal(await save().isDisabled(), true);
  await save().dispatchEvent("click");
  await title().dispatchEvent("keydown", { key: "Enter" });
  assert.equal((await writes()).length, 1);
  await page.evaluate(() => { window.__releaseWrite(); window.__writeGate = null; });
  await item("Brot").waitFor();
  assert.equal((await writes()).length, 1);
});

test("Liste ohne Beschreibung unterstützt weiterhin das bisherige Hinzufügen", async () => {
  await page.locator('[data-act="shoplist"][data-id="todo.basic"]').click();
  await item("Seife").waitFor();
  assert.equal(await page.locator('[data-act="fpp-shop-edit"]').count(), 0);
  await page.locator('.shop [data-act="addshop"]').click();
  assert.equal(await details().count(), 0);
  await page.locator("#fp-in").fill("Shampoo");
  await page.locator('[data-m="save"]').click();
  await item("Shampoo").waitFor();
  assert.deepEqual(await writes(), [{ type: "todo.add_item", data: { item: "Shampoo" }, target: { entity_id: "todo.basic" } }]);
});

const chips = (type) => page.locator(`.fpp-shop-group[data-type="${type}"] button`);
const choose = (type, value) => chips(type).filter({ hasText: value }).first().click();

test("Detailvorschläge passen zum Artikel, bleiben frei editierbar und werden erst beim Speichern übertragen", async () => {
  await page.locator('.shop [data-act="addshop"]').click();
  assert.equal(await chips("suggested").count(), 0);
  await title().fill(" MILCH ");
  await choose("suggested", "1 l, 1,5 % Fett");
  assert.equal(await details().inputValue(), "1 l, 1,5 % Fett");
  assert.equal(await page.locator('.fpp-shop-chip[aria-pressed="true"]').textContent(), "1 l, 1,5 % Fett");
  assert.equal((await writes()).length, 0);
  await details().fill("2 l, laktosefrei");
  assert.equal(await page.locator('.fpp-shop-chip[aria-pressed="true"]').count(), 0);
  await title().fill("Mehl");
  assert.ok((await chips("suggested").allTextContents()).includes("1 kg, Type 550"));
  assert.equal(await details().inputValue(), "2 l, laktosefrei"); // keine automatische Änderung
  await choose("suggested", "1 kg, Type 550");
  await save().click();
  await page.locator("#modal .flash", { hasText: "Artikel hinzugefügt." }).waitFor();
  assert.equal(await chips("suggested").count(), 0);
  assert.deepEqual((await writes()).at(-1).data, { item: "Mehl", description: "1 kg, Type 550" });
  await title().fill("Unbekannt");
  assert.equal(await chips("suggested").count(), 0);
  await details().fill("frei");
  await save().click();
  await item("Unbekannt").waitFor();
  assert.equal((await writes()).at(-1).data.description, "frei");
});

test("Historie aus Bring!/HA ist artikelspezifisch, dedupliziert, listengebunden und sicher dargestellt", async () => {
  await open("Birnen");
  assert.deepEqual(await chips("history").allTextContents(), ['3 Stück & "reif"', "<img src=x onerror=alert(1)>"]);
  assert.ok(!(await chips("suggested").allTextContents()).includes("2 Stück"));
  assert.equal(await page.locator(".fpp-shop-suggestions img").count(), 0);
  await choose("history", '3 Stück & "reif"');
  assert.equal(await details().inputValue(), '3 Stück & "reif"');
  assert.equal((await writes()).length, 0);
  await save().click();
  await page.locator("#modal .dlg").waitFor({ state: "detached" });
  assert.equal((await writes()).at(-1).data.description, '3 Stück & "reif"');
  await page.locator('.shop [data-act="addshop"]').click();
  await title().fill("Sonderartikel");
  assert.deepEqual(await chips("history").allTextContents(), ["Spezialgrösse"]);
  assert.equal(await chips("suggested").count(), 0);
  await page.locator('[data-m="close"].btn').click();
  await page.locator('[data-act="shoplist"][data-id="todo.hardware"]').click();
  await page.locator('.shop [data-act="addshop"]').click();
  await title().fill("Birnen");
  assert.deepEqual(await chips("history").allTextContents(), ["Nur Werkstatt"]);
});

test("Detailvorschläge und Beschriftung in Englisch", async () => {
  await page.goto(PAGE + "&sprache=en");
  await page.locator('.shop [data-act="addshop"]').click();
  await title().fill("milk");
  assert.equal(await page.locator('.fpp-shop-group[data-type="suggested"] .fpp-shop-group-title').textContent(), "Suggested details");
  assert.deepEqual(await chips("quantities").allTextContents(), ["1 pc", "2 pcs", "3 pcs"]);
  await choose("suggested", "1 l, semi-skimmed");
  assert.equal(await details().inputValue(), "1 l, semi-skimmed");
});

test("1, 2 und 3 Stück sind bei bekannten und eigenen Artikeln auswählbar", async () => {
  await open("Birnen");
  assert.deepEqual(await chips("quantities").allTextContents(), ["1 Stück", "2 Stück", "3 Stück"]);
  assert.equal(await page.locator('.fpp-shop-chip[aria-pressed="true"]').textContent(), "2 Stück");
  await choose("quantities", "3 Stück");
  assert.equal(await details().inputValue(), "3 Stück");
  assert.equal((await writes()).length, 0);
  await save().click();
  await page.locator("#modal .dlg").waitFor({ state: "detached" });
  assert.equal((await writes()).at(-1).data.description, "3 Stück");
  await page.locator('.shop [data-act="addshop"]').click();
  assert.equal(await chips("quantities").count(), 0);
  await title().fill("Unbekannt");
  assert.deepEqual(await chips("quantities").allTextContents(), ["1 Stück", "2 Stück", "3 Stück"]);
  await choose("quantities", "1 Stück");
  assert.equal(await details().inputValue(), "1 Stück");
  await save().click();
  await page.locator("#modal .flash", { hasText: "Artikel hinzugefügt." }).waitFor();
  assert.equal(await chips("quantities").count(), 0);
  assert.deepEqual((await writes()).at(-1).data, { item: "Unbekannt", description: "1 Stück" });
});
