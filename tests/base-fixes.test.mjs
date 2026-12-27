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

test("Essensbewertung: «✕» gilt für alle Geräte und das Kreuz ist mittig", async () => {
  const { ctx, registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  // feste Uhrzeit 20:00, damit das Abendessen bewertet werden darf
  ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(2026, 10, 22, 20, 0); } };
  const LISTE = "todo.planer_bilder", calls = [];
  const make = (description) => Object.assign(Object.create(proto), {
    _todos: { [LISTE]: description === undefined ? [] : [{ uid: "u1", summary: "Essen ★ Rouladen", description }] },
    _bildListe: () => LISTE, _slots: () => ["abend"], _meal: () => ({ title: "Rouladen" }), _visiblePersons: () => [{ name: "Anna" }],
    _render() {}, async _loadTodo() {},
    _hass: { callService: async (...a) => { calls.push(a); } },
  });
  const due = make(JSON.stringify({ v: {} }))._rateDue();
  assert.ok(due, "Bewertung sollte fällig sein");
  // auf einem anderen Gerät weggeklickt: nur beim Gericht gespeichert, nicht in diesem localStorage
  assert.equal(make(JSON.stringify({ v: {}, skip: [due.key] }))._rateDue(), null);
  // Wegklicken speichert beim Gericht
  await make(JSON.stringify({ v: { x: { Anna: 2 } } }))._rateSkip("Rouladen", due.key);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1], "update_item");
  const d = JSON.parse(calls[0][2].description);
  assert.deepEqual(d.skip, [due.key]);
  assert.deepEqual(d.v, { x: { Anna: 2 } }, "Bewertungen bleiben erhalten");
  // noch kein Eintrag beim Gericht: wird angelegt
  calls.length = 0;
  ctx.localStorage.removeItem("fp-rate-skip");
  await make(undefined)._rateSkip("Rouladen", due.key);
  assert.equal(calls[0][1], "add_item");
  assert.equal(calls[0][2].item, "Essen ★ Rouladen");
  const base = readFileSync(BASE, "utf8");
  assert.match(base, /\.rbx \{[^}]*place-items:center[^}]*padding:0/);
  assert.match(base, /data-act="voteskip" data-title=/);
  // nur weggeklickte Gerichte ohne Bewertung erscheinen nicht in der Rangliste
  assert.match(base, /\.filter\(\(x\) => Object\.keys\(x\.avg\)\.length\)/);
});

test("Blättern geht auch in die Vergangenheit (Tag, Woche, Monat)", () => {
  const { registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = sod(new Date());
  const make = (view) => Object.assign(Object.create(proto), { _view: view, _anchor: today, _weekDays: 7, _refreshCalendars() {}, _render() {}, _bump() { throw new Error("blockiert"); } });
  const tag = make("tag"); tag._go(-1); tag._go(-1);
  assert.equal(+tag._anchor, +new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2));
  const woche = make("woche"); woche._go(-1);
  const [s, e] = woche._visibleRange();
  assert.ok(e <= today, "letzte Woche liegt ganz vor heute");
  assert.equal(s.getDay(), 1, "vergangene Woche beginnt am Montag");
  assert.equal(Math.round((e - s) / 864e5), 7);
  woche._go(1);
  assert.equal(+woche._visibleRange()[0], +today, "zurück in der laufenden Woche: ab heute");
  const monat = make("monat"); monat._go(-1);
  assert.equal(monat._anchor.getMonth(), new Date(today.getFullYear(), today.getMonth() - 1, 1).getMonth());
  assert.equal(monat._anchor.getDate(), 1);
});

test("kinderansicht: false schaltet Sterne und Kinderansicht ab", () => {
  const { registry } = loadCard(BASE);
  const proto = registry.get("familienplaner-card").prototype;
  const make = (extra) => Object.assign(Object.create(proto), {
    _config: { personen: [{ name: "Anna", sterne: "counter.sterne_anna" }], ...extra },
    _hass: { states: { "counter.sterne_anna": { state: "3" } } },
  });
  assert.equal(make({})._kids().length, 1);
  assert.equal(make({})._hasStars(), true);
  assert.equal(make({ kinderansicht: false })._kids().length, 0);
  assert.equal(make({ kinderansicht: false })._hasStars(), false);
});

test("Familie hat in Woche und Monat dasselbe Haus-Symbol wie in der Tagesansicht", () => {
  const base = readFileSync(BASE, "utf8");
  // Woche: wie die Tagesansicht (Kreis mit Haus, Name darunter); Monat: kleiner Kreis in der Legende
  assert.match(base, /<div class="wcorner">\$\{this\._cals\(fam\.kalender\)\.length \? `<div class="famav" style="--c:\$\{fam\.farbe\}"><ha-icon icon="mdi:home-heart">/);
  assert.equal((base.match(/<ha-icon class="famic" icon="mdi:home-heart"><\/ha-icon>\$\{esc\(fam\.name\)\}/g) || []).length, 1);
  assert.doesNotMatch(base, /<span class="dot"><\/span>\$\{esc\(fam\.name\)\}/);
});
