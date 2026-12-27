// Optionen der Karte im Einstellungsdialog (src/60-karten-optionen.js): Vollständigkeit und Prüfung der Werte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadCard } from "./helpers/load.mjs";

const BUNDLE = new URL("../dist/familienplaner-plus.js", import.meta.url).pathname;
const load = () => { const x = loadCard(BUNDLE); return { ...x, O: x.ctx.__FP_PLUS__.options, Card: x.registry.get("familienplaner-card") }; };
const plain = (x) => JSON.parse(JSON.stringify(x));

test("Jede in der README dokumentierte Option ist im Dialog einstellbar", () => {
  const { O } = load();
  // anderswo im Dialog: Personen (Reiter Familie), Mahlzeiten (Reiter Essen), bilderliste (pro Gerät)
  const known = new Set([...O.keys, "personen", "mahlzeiten", "bilderliste"]);
  for (const file of ["README.md", "README.de.md"]) {
    const md = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const table = /\n\| Option \|[^\n]*\n\|[-| ]+\|\n((?:\|[^\n]*\n)+)/.exec(md)[1];
    const keys = table.trim().split("\n").flatMap((l) => [...l.split("|")[1].matchAll(/`([a-z_]+)`/g)].map((m) => m[1]));
    assert.ok(keys.length > 15);
    assert.deepEqual(keys.filter((k) => !known.has(k)), [], file);
  }
});

test("Ungültige gespeicherte Werte und unbekannte Schlüssel werden ignoriert", () => {
  const { O } = load();
  assert.deepEqual(plain(O.clean({
    kompakt: "ja", sprache: "fr", zuhause_link: "//boese.example", familie: { name: "F", farbe: "red;x:y", kalender: [] },
    schulferien: [{ von: "2026-02-31", bis: "2026-03-01" }], personen: [], bring: "todo.x", wetter: "weather.home",
  })), { wetter: "weather.home" });
  assert.deepEqual(plain(O.clean({ aussentemperatur: false, feiertage: [], kompakt: true })), { aussentemperatur: false, feiertage: [], kompakt: true });
});

function card(config, stored) {
  const { Card, O, ctx } = load();
  const c = new Card();
  ctx.requestAnimationFrame = () => 1;
  c.setConfig({ bilderliste: "todo.pb", personen: [{ name: "Mia", farbe: "#d6336c", kalender: [], aufgaben: "Alt" }], ...config });
  c._hass = { states: { "todo.pb": { state: "0", attributes: {} } }, callWS: async () => ({ items: [] }), callApi: async () => [] };
  c._refreshCalendars = c._loadExtras = async () => {};
  c._loadNewTodos = () => {};
  const put = (items) => { c._todos["todo.pb"] = items; c._syncPersons(); };
  if (stored) put(stored);
  return { c, put, O };
}

test("Dialog geht dem YAML vor; ohne Eintrag gilt wieder das YAML, auch bei Feiertagen", () => {
  const { c, put } = card({ kompakt: false, wetter: "weather.a" }, [{ uid: "1", summary: "Karten-Einstellungen", description: JSON.stringify({ kompakt: true, feiertage: [] }) }]);
  assert.equal(c._config.kompakt, true);
  assert.equal(c._config.wetter, "weather.a");
  put([]);
  assert.equal(c._config.kompakt, false);
  assert.equal(c._config.feiertage, null);
});

test("Personen: Name, Aufgaben und Sterne aus dem Dialog, entfernen und zurückholen", () => {
  const it = (d) => [{ uid: "p", summary: "Person Mia", description: JSON.stringify({ basis: true, ...d }) }];
  const { c, put } = card({}, it({ name: "Mila", aufgaben: "", sterne: "counter.x" }));
  assert.equal(c._config.personen.length, 1);
  const p = c._config.personen[0];
  assert.deepEqual([p.name, p.aufgaben, p.sterne], ["Mila", "", "counter.x"]);
  put(it({ entfernt: true }));
  assert.equal(c._config.personen.length, 0);
  assert.equal(c._entfernt.length, 1);
  put([]);
  assert.deepEqual([c._config.personen[0].name, c._config.personen[0].aufgaben], ["Mia", "Alt"]);
});

test("setConfig im laufenden Betrieb behält Dialog-Werte und hinzugefügte Personen", () => {
  const { c } = card({}, [{ uid: "1", summary: "Karten-Einstellungen", description: '{"kompakt":true}' }, { uid: "2", summary: "Person Leo", description: '{"farbe":"#112233","kalender":[]}' }]);
  c.setConfig({ bilderliste: "todo.pb", personen: [] });
  assert.equal(c._config.kompakt, true);
  assert.deepEqual(plain(c._config.personen.map((p) => p.name)), ["Leo"]);
});
