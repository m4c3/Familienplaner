// Regressionstests für Fehlerbehebungen direkt in der Basis (dist/familienplaner-card.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadCard } from "./helpers/load.mjs";

const BASE = new URL("../dist/familienplaner-card.js", import.meta.url).pathname;
const BUNDLE = new URL("../dist/familienplaner-plus.js", import.meta.url).pathname;

test("disconnectedCallback stoppt alle Zeitgeber der Karte", () => {
  const { ctx, registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const cleared = new Set();
  ctx.clearInterval = (t) => cleared.add(t);
  ctx.clearTimeout = (t) => cleared.add(t);
  ctx.cancelAnimationFrame = (t) => cleared.add(t);
  ctx.removeEventListener = () => {};
  let hidden = false;
  const card = {
    _tick: "tick", _poll: "poll", _swipedT: "swiped", _cookT: "cook", _kidT: "kid", _partyT: "party", _msgT: "msg", _raf: "raf",
    _nightT: "night", _nightOn: true, _mSessT: "mealie", _mImgTried: true,
    _nightHide() { hidden = true; this._nightOn = false; ctx.clearInterval(this._nightT); this._nightT = null; },
  };
  proto.disconnectedCallback.call(card);
  for (const t of ["tick", "poll", "swiped", "cook", "kid", "party", "msg", "raf", "night", "mealie"]) assert.ok(cleared.has(t), `${t} nicht gestoppt`);
  assert.equal(hidden, true);
  assert.equal(card._mImgTried, false, "Mealie-Sitzung soll beim nächsten Bedarf neu geholt werden");
});

test("connectedCallback nimmt einen laufenden Koch-Timer wieder auf", () => {
  const { ctx, registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const started = [];
  ctx.setInterval = (fn, ms) => { started.push(ms); return started.length; };
  ctx.matchMedia = () => ({ addEventListener() {} });
  ctx.addEventListener = () => {};
  let touched = 0;
  const card = { _kidOpen: "__kochen__", _cook: { timers: [{ end: Date.now() + 60000 }] }, _kidTouch() { touched++; } };
  proto.connectedCallback.call(card);
  assert.ok(started.includes(1000), "Koch-Timer (1 s) nicht neu gestartet");
  assert.equal(touched, 1);
});

test("Einstellungen zeigen die Plus-Version, die Basis nur ein Konsolen-Banner", () => {
  const base = readFileSync(BASE, "utf8");
  assert.match(base, /Familienplaner \$\{SHOWN_VERSION\}/);
  assert.doesNotMatch(base, /%c FAMILIENPLANER %c/);
  const { logs } = loadCard(BUNDLE);
  assert.equal(logs.info.filter((l) => /FAMILIENPLANER/.test(l)).length, 1);
  assert.match(logs.info.join("\n"), /FAMILIENPLANER PLUS/);
});

test("Fehlgeschlagenes Abhaken (Einkauf, Aufgaben) zeigt eine Meldung und lädt neu", async () => {
  const { registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const run = async (act, data) => {
    const flashes = [], loads = [];
    const li = { classList: { add() {} } };
    const el = { dataset: { act, ...data }, closest: (sel) => (sel === "li" ? li : el) };
    const card = {
      _hass: { callService: () => Promise.reject(new Error("offline")) },
      _shopList: "todo.einkauf", _config: { personen: [] },
      _flashMain: (t) => flashes.push(t), _loadTodo: (id) => loads.push(id), _celebrate() {},
      shadowRoot: { querySelector: () => null },
    };
    proto._click.call(card, { target: el, composedPath: () => [el] });
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    return { flashes, loads };
  };
  const shop = await run("shopdone", { uid: "a1" });
  assert.deepEqual(shop.loads, ["todo.einkauf"]);
  assert.equal(shop.flashes.length, 1);
  const chore = await run("chore", { uid: "c1", id: "todo.aemtli", done: "0" });
  assert.deepEqual(chore.loads, ["todo.aemtli"]);
  assert.ok(chore.flashes.length >= 1);
});

test("Kalender-Hinweise empfehlen beschreibbare Kalender statt «Remote Calendar»", () => {
  const base = readFileSync(BASE, "utf8");
  assert.doesNotMatch(base, /Remote Calendar/);
  assert.doesNotMatch(base, /icon="mdi:google"><\/ha-icon><div><b>Noch keine Kalender/);
});

test("Aufgaben: neuer Schlüssel «aufgaben», alter «aemtli» wird weiter gelesen", () => {
  const { registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const card = { _findByName: (domain, name) => (name ? `${domain}:${name}` : null), _aufgabenName: proto._aufgabenName };
  assert.equal(proto._aufgabenId.call(card, { aufgaben: "Aufgaben Mama" }), "todo:Aufgaben Mama");
  assert.equal(proto._aufgabenId.call(card, { aemtli: "Ämtli Papa" }), "todo:Ämtli Papa");
  assert.equal(proto._aufgabenId.call(card, { aufgaben: "Neu", aemtli: "Alt" }), "todo:Neu");
  assert.equal(proto._aufgabenId.call(card, {}), null);
});

test("Aufgaben: kein «Ämtli» mehr in der Oberfläche der Basis", () => {
  // Erlaubt: Kommentar und Übersetzungsregel für alte Listennamen («Ämtli …» → «Chores …»)
  const lines = readFileSync(BASE, "utf8").split("\n").filter((l) => l.includes("Ämtli"));
  for (const l of lines) assert.match(l, /^\s*\/\/|\(\?:Ämtli\|Aufgaben\)/, `«Ämtli» in: ${l.trim().slice(0, 80)}`);
  assert.match(readFileSync(BASE, "utf8"), /<h3>Aufgaben<\/h3>/);
});
