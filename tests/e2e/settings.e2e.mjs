// Einstellungsdialog: alle Optionen der Karte ändern, speichern, zurücksetzen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
const PAGE = new URL("../harness/index.html", import.meta.url).href;
const SHOTS = process.env.FPP_SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function run(fn, query = "?listen=1", viewport = { width: 1280, height: 900 }) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport, locale: "de-DE", timezoneId: "Europe/Berlin" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(PAGE + query);
    await page.locator('[data-act="einstellungen"]').click();
    await fn(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
const tab = (p, id) => p.locator(`[data-k="s-tab"][data-v="${id}"]`).click();
const box = (p, key) => p.locator(`.setcard[data-opt="${key}"]`);
const item = (p, name) => p.evaluate((n) => { const i = window.__todos["todo.planer_bilder"].find((x) => x.summary === n); return i ? JSON.parse(i.description) : null; }, name);
const saved = async (p) => { await p.evaluate(() => document.querySelector("familienplaner-card")._fpoQueue); return item(p, "Karten-Einstellungen"); };
const cfg = (p, key) => p.evaluate((k) => document.querySelector("familienplaner-card")._config[k], key);
const shot = (p, n) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${n}.png` }) : null);

test("Karte: umschalten wirkt sofort, wird gespeichert und lässt sich zurücksetzen", () => run(async (p) => {
  await tab(p, "fpo-karte");
  await shot(p, "karte");
  await box(p, "kompakt").getByText("An", { exact: true }).click();
  assert.deepEqual(await saved(p), { kompakt: true });
  // Gezeichnet wird erst im nächsten Frame: auf den Zustand warten
  await p.locator("familienplaner-card[kompakt]").waitFor();
  await box(p, "kompakt").locator('[data-k="fpo-reset"]').click();
  assert.deepEqual(await saved(p), {});
  await p.locator("familienplaner-card:not([kompakt])").waitFor();
  // Wert wie im YAML: nichts speichern
  await box(p, "kompakt").getByText("An", { exact: true }).click();
  await box(p, "kompakt").getByText("Aus", { exact: true }).click();
  assert.deepEqual(await saved(p), {});
  // Schnell nacheinander: beide Änderungen bleiben
  await box(p, "kinderansicht").getByText("Aus", { exact: true }).click();
  await box(p, "personen_hinzufuegen").getByText("An", { exact: true }).click();
  assert.deepEqual(await saved(p), { kinderansicht: false, personen_hinzufuegen: true });
}));

test("Karte: Dashboard-Knopf prüft den Pfad, Sprache wechselt sofort", () => run(async (p) => {
  await tab(p, "fpo-karte");
  const link = p.locator('[data-opt="zuhause_link"][data-k="fpo-text"]');
  await link.fill("//boese.example"); await link.press("Tab");
  await p.locator(".fpo-err").waitFor();
  assert.equal(await saved(p), null);
  await link.fill("/dashboard-test"); await link.press("Tab");
  assert.deepEqual(await saved(p), { zuhause_link: "/dashboard-test" });
  await p.locator('[data-act="zuhause"]').waitFor({ state: "attached" });
  await box(p, "sprache").getByText("English").click();
  await saved(p);
  await p.locator(".setnav", { hasText: "Calendars & lists" }).waitFor();
  assert.match(await p.locator("#kid .kname").innerText(), /Settings/);
}));

test("Kalender & Listen: Familie, Wetter, Listen; Eingabe übersteht ein Neuzeichnen", () => run(async (p) => {
  await tab(p, "fpo-daten");
  await shot(p, "daten");
  const name = p.locator('[data-opt="familie.name"]');
  await name.fill("Alle <b>");
  await p.evaluate(() => document.querySelector("familienplaner-card")._draw());
  assert.equal(await name.inputValue(), "Alle <b>");
  await name.press("Tab");
  await p.locator('[data-opt="familie.kalender"][value="calendar.leonie"]').click();
  assert.deepEqual(await saved(p), { familie: { name: "Alle <b>", farbe: "#1971c2", kalender: ["calendar.familie", "calendar.leonie"] } });
  await p.locator('select[data-opt="wetter"]').selectOption("");
  await p.locator('select[data-opt="aussentemperatur"]').selectOption("false");
  const cd = p.locator('input[data-opt="countdowns"]');
  await cd.fill("Countdowns"); await cd.press("Tab");
  const v = await saved(p);
  assert.deepEqual([v.wetter, v.aussentemperatur, v.countdowns], ["", false, "Countdowns"]);
}));

test("Ferien: Schulferien eintragen, Feiertag abwählen, Fehler beim Speichern", () => run(async (p) => {
  await tab(p, "fpo-ferien");
  await box(p, "schulferien").locator('[data-i="-1"]').click();
  await p.locator("#fpo-n").fill("Skiferien");
  await p.locator("#fpo-a").fill("2027-02-10"); await p.locator("#fpo-b").fill("2027-02-01");
  await p.locator('[data-m="fpo-save"]').click();
  assert.match(await p.locator("#modal .flash").innerText(), /vor dem Beginn/);
  await p.locator("#fpo-b").fill("2027-02-20");
  await p.locator('[data-m="fpo-save"]').click();
  assert.deepEqual((await saved(p)).schulferien, [{ von: "2027-02-10", bis: "2027-02-20", name: "Skiferien" }]);
  await box(p, "feiertage").locator('[value="auffahrt"]').click();
  assert.ok(!(await saved(p)).feiertage.includes("auffahrt"));
  await shot(p, "ferien");
  await p.evaluate(() => { window.__failNext = "todo.update_item"; });
  await box(p, "feiertage").locator('[value="neujahr"]').click();
  await p.locator(".fpo-err", { hasText: "Server sagt nein" }).waitFor();
  assert.ok((await cfg(p, "feiertage")).includes("neujahr"));
}));

test("Person aus dem YAML: umbenennen nimmt Foto mit, zurücksetzen, entfernen und zurückholen", () => run(async (p) => {
  await p.evaluate(async () => { window.__todos["todo.planer_bilder"].push({ uid: "f", summary: "Foto Kind", description: "/local/x.jpg", status: "needs_action" }); await document.querySelector("familienplaner-card")._loadTodo("todo.planer_bilder"); });
  await p.locator('[data-k="s-person"][data-name="Kind"]').click();
  if (SHOTS) { await p.waitForTimeout(400); await shot(p, "person"); }
  await p.locator("#fp-in").fill("Mila");
  await p.locator("#fp-aufg").fill("Aufgaben Mila");
  await p.locator("#fp-sterne").selectOption("counter.sterne_kind");
  await p.locator('[data-m="save"]').click();
  await p.locator("#modal .dlg").waitFor({ state: "detached" });
  assert.deepEqual(await item(p, "Person Kind"), { name: "Mila", aufgaben: "Aufgaben Mila", sterne: "counter.sterne_kind", basis: true });
  const names = () => p.evaluate(() => window.__todos["todo.planer_bilder"].map((i) => i.summary));
  assert.ok((await names()).includes("Foto Mila"));
  await p.locator('[data-k="s-person"][data-name="Mila"]').click();
  await p.locator('[data-m="reset"]').click();
  await p.locator('[data-m="ok"]').click();
  await p.locator('[data-k="s-person"][data-name="Kind"]').waitFor();
  assert.deepEqual(await names(), ["Foto Kind"]);
  await p.locator('[data-k="s-del"][data-name="Kind"]').click();
  await p.locator('[data-m="ok"]').click();
  await p.locator('[data-k="s-back"]').click();
  await p.locator('[data-k="s-person"][data-name="Kind"]').waitFor();
}));

test("Ohne Liste «Planer Bilder» wird nichts gespeichert, mit Hinweis; Liste pro Gerät wählbar", () => run(async (p) => {
  await tab(p, "fpo-karte");
  await box(p, "kompakt").getByText("An", { exact: true }).click();
  await p.locator(".fpo-err").waitFor();
  assert.equal(await cfg(p, "kompakt"), false);
  await tab(p, "fpo-daten");
  const l = p.locator('input[data-opt="bilderliste"]');
  await l.fill("Andere Liste"); await l.press("Tab");
  assert.equal(await cfg(p, "bilderliste"), "Andere Liste");
  await p.locator('[data-k="fpo-listreset"]').click();
  assert.equal(await cfg(p, "bilderliste"), "");
}, ""));

test("Handy: die neuen Reiter passen in die Breite", () => run(async (p) => {
  for (const id of ["fpo-karte", "fpo-daten", "fpo-ferien"]) {
    await tab(p, id);
    await shot(p, `handy-${id}`);
    const over = await p.locator(".setbody").evaluate((b) => b.scrollWidth - b.clientWidth);
    assert.ok(over <= 1, `${id}: ${over}px zu breit`);
    const on = await p.locator(".setnav .on").evaluate((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
    assert.ok(on, `${id}: aktiver Reiter nicht sichtbar`);
  }
}, "?listen=1", { width: 412, height: 915 }));

test("Lange Kalendernamen mit E-Mail-Adresse bleiben im Feld, gleiche Namen unterscheidbar", () => run(async (p) => {
  await p.evaluate(() => {
    const st = document.querySelector("familienplaner-card")._hass.states;
    st["calendar.mama"].attributes.friendly_name = "Persönlicher Kalender (Anna Beispiel <anna@example.org>)";
    st["calendar.papa"].attributes.friendly_name = "Kalender <a@example.org>";
    st["calendar.kind"].attributes.friendly_name = "Kalender <einesehrlangeadresse.ohneumbruch.nochlaenger@example.org>";
  });
  const pruefen = async (sel) => {
    const label = (id) => p.locator(`${sel} label`, { has: p.locator(`input[value="${id}"]`) }).first();
    assert.equal(await label("calendar.mama").innerText(), "Persönlicher Kalender (Anna Beispiel)");
    assert.match(await label("calendar.mama").getAttribute("title"), /anna@example\.org/);
    assert.equal(await label("calendar.papa").innerText(), "Kalender <a@example.org>");
    const over = await p.locator(`${sel} .calpick label`).evaluateAll((ls) => ls.filter((l) => { const r = document.createRange(); r.selectNodeContents(l.querySelector("span")); return r.getBoundingClientRect().right > l.getBoundingClientRect().right + 1; }).length);
    assert.equal(over, 0, `${sel}: Text ragt heraus`);
  };
  await tab(p, "fpo-daten");
  await pruefen(".setbody");
  await shot(p, "lange-namen");
  await tab(p, "familie");
  await p.locator('[data-k="s-person"][data-name="Mama"]').click();
  await pruefen("#modal");
}));
