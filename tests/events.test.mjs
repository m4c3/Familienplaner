// Termine anlegen/bearbeiten/löschen: Logik und Upstream-Ankerstellen.
// Läuft mit TZ=Europe/Berlin (siehe package.json), damit Sommer-/Winterzeit-Offsets prüfbar sind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadCard } from "./helpers/load.mjs";

const BUNDLE = new URL("../dist/familienplaner-plus.js", import.meta.url).pathname;
const UPSTREAM_SRC = readFileSync(new URL("../dist/familienplaner-card.js", import.meta.url), "utf8");
const { ctx } = loadCard(BUNDLE);
const E = ctx.__FP_PLUS__.events;
const UI = ctx.__FP_PLUS__.ui;
const plain = (o) => JSON.parse(JSON.stringify(o)); // Objekte aus dem vm-Kontext vergleichbar machen

test("Zeitzone der Tests ist Europe/Berlin", () => {
  assert.equal(new Date(2026, 6, 1).getTimezoneOffset(), -120);
});

// ---------- buildEvent ----------
const base = { title: "Zahnarzt", allDay: false, date: "2026-07-01", dateEnd: "2026-07-01", from: "10:00", to: "11:00", location: "", description: "" };

test("Termin mit Uhrzeit im Sommer: Offset +02:00", () => {
  assert.deepEqual(plain(E.buildEvent(base)), { event: { summary: "Zahnarzt", dtstart: "2026-07-01T10:00:00+02:00", dtend: "2026-07-01T11:00:00+02:00" } });
});

test("Termin mit Uhrzeit im Winter: Offset +01:00", () => {
  const r = E.buildEvent({ ...base, date: "2026-12-10", dateEnd: "2026-12-10" });
  assert.equal(r.event.dtstart, "2026-12-10T10:00:00+01:00");
});

test("Termin über die Zeitumstellung hinweg", () => {
  const r = E.buildEvent({ ...base, date: "2026-10-24", dateEnd: "2026-10-25", from: "22:00", to: "09:00" });
  assert.equal(r.event.dtstart, "2026-10-24T22:00:00+02:00");
  assert.equal(r.event.dtend, "2026-10-25T09:00:00+01:00");
});

test("Ganztägig: Ende exklusiv (ein Tag)", () => {
  const r = E.buildEvent({ ...base, allDay: true });
  assert.deepEqual(plain(r.event), { summary: "Zahnarzt", dtstart: "2026-07-01", dtend: "2026-07-02" });
});

test("Ganztägig über mehrere Tage und über Monatsende", () => {
  const r = E.buildEvent({ ...base, allDay: true, date: "2026-07-30", dateEnd: "2026-08-02" });
  assert.equal(r.event.dtstart, "2026-07-30");
  assert.equal(r.event.dtend, "2026-08-03");
});

test("Titel wird getrimmt, Ort und Notiz nur wenn gefüllt", () => {
  const r = E.buildEvent({ ...base, title: "  Zahnarzt  ", location: " Praxis ", description: "" });
  assert.equal(r.event.summary, "Zahnarzt");
  assert.equal(r.event.location, "Praxis");
  assert.equal("description" in r.event, false);
});

test("Beim Ändern werden geleerte Felder als leerer Text geschickt", () => {
  const r = E.buildEvent(base, true);
  assert.equal(r.event.location, "");
  assert.equal(r.event.description, "");
});

test("Fehler: fehlender Titel, Ende vor Beginn, ungültige Werte", () => {
  assert.equal(E.buildEvent({ ...base, title: "  " }).error, "errTitle");
  assert.equal(E.buildEvent({ ...base, to: "10:00" }).error, "errEnd");
  assert.equal(E.buildEvent({ ...base, to: "09:00" }).error, "errEnd");
  assert.equal(E.buildEvent({ ...base, allDay: true, dateEnd: "2026-06-30" }).error, "errEnd");
  assert.equal(E.buildEvent({ ...base, date: "" }).error, "errDate");
  assert.equal(E.buildEvent({ ...base, from: "" }).error, "errTime");
});

for (const key of ["errTitle", "errDate", "errTime", "errEnd"]) {
  test(`Fehlertext ${key} existiert auf Deutsch und Englisch`, () => {
    assert.ok(UI.TXT.de[key] && UI.TXT.en[key]);
  });
}

test("Deutsch und Englisch haben dieselben Textschlüssel", () => {
  assert.deepEqual(Object.keys(UI.TXT.en).sort(), Object.keys(UI.TXT.de).sort());
});

// ---------- fromEvent / defaults ----------
test("fromEvent: ganztägig mit exklusivem Ende → inklusives Enddatum im Formular", () => {
  const f = E.fromEvent({ title: "Ferien", allDay: true, start: new Date(2026, 6, 6), end: new Date(2026, 6, 11) });
  assert.equal(f.date, "2026-07-06");
  assert.equal(f.dateEnd, "2026-07-10");
  assert.deepEqual(plain(E.buildEvent(f).event), { summary: "Ferien", dtstart: "2026-07-06", dtend: "2026-07-11" });
});

test("fromEvent: Termin mit Uhrzeit bleibt beim Speichern unverändert", () => {
  const e = { title: "Elternabend", allDay: false, start: new Date(2026, 8, 3, 19, 30), end: new Date(2026, 8, 3, 21, 0), location: "Schule", description: "Raum 4" };
  const r = E.buildEvent(E.fromEvent(e), true);
  assert.deepEqual(plain(r.event), { summary: "Elternabend", dtstart: "2026-09-03T19:30:00+02:00", dtend: "2026-09-03T21:00:00+02:00", location: "Schule", description: "Raum 4" });
});

test("defaults: heute ab nächster voller Stunde, künftiger Tag 9–10 Uhr", () => {
  const now = new Date(2026, 6, 1, 14, 20);
  assert.deepEqual(plain(E.defaults(now)), { title: "", allDay: false, date: "2026-07-01", dateEnd: "2026-07-01", from: "15:00", to: "16:00", location: "", description: "" });
  const d = E.defaults(now, new Date(2026, 6, 5));
  assert.equal(d.date, "2026-07-05"); assert.equal(d.from, "09:00"); assert.equal(d.to, "10:00");
});

test("defaults: spät abends endet der Termin am Folgetag", () => {
  const d = E.defaults(new Date(2026, 6, 1, 22, 30));
  assert.equal(d.from, "23:00"); assert.equal(d.to, "00:00"); assert.equal(d.dateEnd, "2026-07-02"); assert.equal(d.date, "2026-07-01");
});

// ---------- planSave / planDelete ----------
const ev = { summary: "X", dtstart: "2026-07-01", dtend: "2026-07-02" };

test("planSave: neuer Termin wird angelegt", () => {
  assert.deepEqual(plain(E.planSave(null, "calendar.mama", ev)), [{ type: "calendar/event/create", entity_id: "calendar.mama", event: ev }]);
});

test("planSave: gleicher Kalender → update, Serientermin mit recurrence_id", () => {
  assert.deepEqual(plain(E.planSave({ cal: "calendar.mama", uid: "u1" }, "calendar.mama", ev)),
    [{ type: "calendar/event/update", entity_id: "calendar.mama", uid: "u1", event: ev }]);
  assert.deepEqual(plain(E.planSave({ cal: "calendar.mama", uid: "u1", rid: "20260701" }, "calendar.mama", ev)),
    [{ type: "calendar/event/update", entity_id: "calendar.mama", uid: "u1", recurrence_id: "20260701", event: ev }]);
});

test("planSave: anderer Kalender → erst anlegen, dann im alten löschen", () => {
  assert.deepEqual(plain(E.planSave({ cal: "calendar.mama", uid: "u1" }, "calendar.familie", ev)), [
    { type: "calendar/event/create", entity_id: "calendar.familie", event: ev },
    { type: "calendar/event/delete", entity_id: "calendar.mama", uid: "u1" },
  ]);
});

test("planDelete: einzelner Termin und Serientermin", () => {
  assert.deepEqual(plain(E.planDelete({ cal: "calendar.mama", uid: "u1" })), [{ type: "calendar/event/delete", entity_id: "calendar.mama", uid: "u1" }]);
  assert.deepEqual(plain(E.planDelete({ cal: "calendar.mama", uid: "u1", rid: "r" })), [{ type: "calendar/event/delete", entity_id: "calendar.mama", uid: "u1", recurrence_id: "r" }]);
});

// ---------- Rechte (supported_features) ----------
const hass = {
  states: {
    "calendar.mama": { attributes: { friendly_name: "Mama", supported_features: 7 } },
    "calendar.arbeit": { attributes: { friendly_name: "Arbeit", supported_features: 0 } },
    "calendar.familie": { attributes: { friendly_name: "Familie", supported_features: 7 } },
    "calendar.nur_neu": { attributes: { friendly_name: "Nur neu", supported_features: 1 } },
    "calendar.abholung": { attributes: { friendly_name: "Abholung" } },
  },
};

test("Serie «dieser und alle folgenden»: recurrence_range nur mit recurrence_id", () => {
  const o = { cal: "calendar.mama", uid: "u1", rid: "20260701" };
  assert.deepEqual(plain(E.planSave(o, "calendar.mama", ev, true)),
    [{ type: "calendar/event/update", entity_id: "calendar.mama", uid: "u1", recurrence_id: "20260701", recurrence_range: "THISANDFUTURE", event: ev }]);
  assert.deepEqual(plain(E.planDelete(o, true)),
    [{ type: "calendar/event/delete", entity_id: "calendar.mama", uid: "u1", recurrence_id: "20260701", recurrence_range: "THISANDFUTURE" }]);
  assert.equal("recurrence_range" in plain(E.planDelete({ cal: "calendar.mama", uid: "u1" }, true)[0]), false, "Einzeltermin: kein range");
  assert.equal("recurrence_range" in plain(E.planSave(o, "calendar.mama", ev, false)[0]), false, "nur dieser: kein range");
  const mv = plain(E.planSave(o, "calendar.familie", ev, true));
  assert.equal("recurrence_range" in mv[1], false, "Verschieben löscht nie die ganze Folge");
});

test("errorInfo: HA-Fehlercodes werden zu verständlichen Texten", () => {
  const k = (err) => plain(E.errorInfo(err));
  assert.deepEqual(k({ code: "not_supported", message: "Calendar does not support event update" }), { key: "errNotSupported", detail: "Calendar does not support event update", refresh: false });
  assert.equal(k({ code: "not_found", message: "Entity not found" }).key, "errNoCalendar");
  assert.equal(k({ code: "invalid_format", message: "x" }).key, "errInvalid");
  assert.equal(k({ code: "unauthorized", message: "x" }).key, "errUnauthorized");
  assert.deepEqual(k({ code: 3, message: "Connection lost" }), { key: "errConnection", detail: "", refresh: false });
  assert.equal(k({ code: "timeout" }).key, "errTimeout");
  assert.deepEqual(k({ code: "failed", message: "Event not found: abc" }), { key: "errGone", detail: "Event not found: abc", refresh: true });
  assert.deepEqual(k({ code: "failed", message: "Unable to update event" }), { key: "errRejected", detail: "Unable to update event", refresh: false });
  assert.equal(k("kaputt").key, "errRejected");
  assert.deepEqual(k(undefined), { key: "errUnknown", detail: "", refresh: false });
  assert.deepEqual(k({}), { key: "errUnknown", detail: "", refresh: false });
});

test("Fehlertexte: jeder Schlüssel aus errorInfo hat Deutsch und Englisch", () => {
  const keys = ["errConnection", "errTimeout", "errNotSupported", "errNoCalendar", "errInvalid", "errUnauthorized", "errGone", "errRejected", "errUnknown", "errFutureHint", "errDetail", "delOne", "delFuture", "scope", "scopeOne", "scopeFuture"];
  for (const l of ["de", "en"]) for (const key of keys) assert.ok(UI.TXT[l][key], `${l}.${key}`);
});

test("permissions: richtet sich nach supported_features", () => {
  assert.deepEqual(plain(E.permissions(hass, { cal: "calendar.mama", uid: "u" })), { edit: true, del: true, move: true });
  assert.deepEqual(plain(E.permissions(hass, { cal: "calendar.arbeit", uid: "u" })), { edit: false, del: false, move: false });
  assert.deepEqual(plain(E.permissions(hass, { cal: "calendar.abholung", uid: "u" })), { edit: false, del: false, move: false });
  assert.deepEqual(plain(E.permissions(hass, { cal: "calendar.mama" })), { edit: false, del: false, move: false }, "ohne uid nicht bearbeitbar");
  assert.equal(E.permissions(hass, { cal: "calendar.mama", uid: "u", rid: "r" }).move, false, "Serientermine nicht verschieben");
});

test("targets: nur Personen/Familie mit Kalender, der Anlegen erlaubt", () => {
  const card = {
    _hass: hass,
    _config: {
      familie: { name: "Familie", farbe: "#1", kalender: ["calendar.familie"] },
      personen: [
        { name: "Mama", farbe: "#2", kalender: ["calendar.mama", "calendar.arbeit"] },
        { name: "Papa", farbe: "#3", kalender: ["calendar.arbeit"] },
        { name: "Kind", farbe: "#4", kalender: ["calendar.nur_neu", "calendar.abholung"] },
      ],
    },
    _cals: (list) => list || [],
  };
  assert.deepEqual(plain(E.targets(card)), [
    { key: "familie", name: "Familie", farbe: "#1", fam: true, cals: [{ id: "calendar.familie", name: "Familie" }] },
    { key: "p0", name: "Mama", farbe: "#2", fam: false, cals: [{ id: "calendar.mama", name: "Mama" }] },
    { key: "p2", name: "Kind", farbe: "#4", fam: false, cals: [{ id: "calendar.nur_neu", name: "Nur neu" }] },
  ]);
});

// ---------- Upstream-Ankerstellen der Oberfläche ----------
test("Termin-Dialog upstream: Fusszeile mit .hint, die ersetzt wird", () => {
  const m = /_openEvent\(e, key\) \{[\s\S]*?\n    \}\n/.exec(UPSTREAM_SRC);
  assert.ok(m, "_openEvent nicht gefunden");
  assert.match(m[0], /<div class="dlg-f">[\s\S]*<span class="hint">/);
});

test("Upstream-Klick: Termine öffnen über data-act=\"ev\" und _openEvent", () => {
  assert.match(UPSTREAM_SRC, /case "ev": \{[^}]*this\._openEvent\(ev, el\.dataset\.key\)/);
});

test("Upstream normalisiert Termine mit uid, rid und cal", () => {
  assert.match(UPSTREAM_SRC, /cal, uid: e\.uid, rid: e\.recurrence_id, location: e\.location, description: e\.description/);
});

// ---------- Kopfzeile (Basis _header) ----------
// Karte ohne DOM: _header der Basis mit erfundenen Daten aufrufen
const Card = ctx.__FP_PLUS__.Card;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const headerOf = ({ start = today0(), kompakt = false, alerts = "", targets = [] } = {}) => {
  const card = Object.create(Card.prototype);
  Object.assign(card, {
    _hass: { states: {} },
    _config: { kompakt, familie: { name: "Familie", farbe: "#1", kalender: [] }, personen: [] },
    _view: "woche", _anchor: start, _orient: "auto",
    _visibleRange: () => [start, new Date(+start + 7 * 864e5)],
    _wx: () => null, _alertBar: () => alerts, _cals: () => targets,
  });
  return card._header();
};
const AL = '<div class="alerts"><span class="al">Morgen rausstellen</span></div>';

test("Kopfzeile: Pfeile um «Heute», «zurück» ist bei heute ausgegraut", () => {
  const html = headerOf();
  assert.ok(html.indexOf('data-act="prev"') < html.indexOf('data-act="heute"'));
  assert.ok(html.indexOf('data-act="heute"') < html.indexOf('data-act="next"'));
  assert.match(html, /<button class="arr" data-act="prev" title="Zurück" aria-label="Zurück" disabled>‹<\/button>/);
  assert.match(html, /<button class="arr" data-act="next" title="Weiter" aria-label="Weiter">›<\/button>/);
  const later = new Date(+today0() + 7 * 864e5);
  assert.doesNotMatch(headerOf({ start: later }), /data-act="prev"[^>]*disabled/);
});

test("Kopfzeile: Pfeil-Beschriftungen haben eine englische Übersetzung im Wörterbuch der Basis", () => {
  assert.match(UPSTREAM_SRC, /"Zurück": "Back"/);
  assert.match(UPSTREAM_SRC, /"Weiter": "Next"/);
});

test("Kopfzeile: Abfall-Hinweis ohne kompakt als eigene Zeile nach der Kopfzeile", () => {
  const html = headerOf({ alerts: AL }).trim();
  assert.ok(html.endsWith(AL));
  assert.equal(html.split(AL).length, 2, "Hinweis genau einmal");
});

test("Kopfzeile: mit kompakt steht der Abfall-Hinweis direkt unter dem Datum", () => {
  const html = headerOf({ kompakt: true, alerts: AL });
  assert.match(html, /<div class="date">[^<]*<\/div>\s*<div class="alerts">/);
  assert.ok(html.trim().endsWith("</header>"));
  assert.equal(html.split(AL).length, 2, "Hinweis genau einmal");
});

test("Kopfzeile: Knopf «Termin» über _headerExtraButtons vor «Essen», nur mit beschreibbarem Kalender", () => {
  const without = headerOf();
  assert.doesNotMatch(without, /data-act="fpp-new"/);
  // beschreibbarer Familienkalender (supported_features 1 = anlegen)
  const card = Object.create(Card.prototype);
  Object.assign(card, {
    _hass: { states: { "calendar.familie": { attributes: { supported_features: 7 } } } },
    _config: { familie: { name: "Familie", farbe: "#1", kalender: ["calendar.familie"] }, personen: [] },
    _cals: (l) => l || [],
  });
  const btn = card._headerExtraButtons();
  assert.match(btn, /<button class="homebtn" data-act="fpp-new" title="Termin">/);
  const start = today0();
  Object.assign(card, { _view: "woche", _anchor: start, _orient: "auto", _visibleRange: () => [start, new Date(+start + 7 * 864e5)], _wx: () => null, _alertBar: () => "" });
  const html = card._header();
  assert.ok(html.indexOf('data-act="fpp-new"') > 0 && html.indexOf('data-act="fpp-new"') < html.indexOf('data-act="essen"'));
});

test("_go blättert nicht, solange ein Termin gespeichert wird", () => {
  let n = 0;
  const card = Object.create(Card.prototype);
  Object.assign(card, { _fppBusy: true, _view: "tag", _anchor: today0(), _refreshCalendars: () => n++, _render: () => n++ });
  card._go(1);
  assert.equal(n, 0);
  card._fppBusy = false;
  card._go(1);
  assert.equal(n, 2);
});

test("Wischen: Pointer- und Touch-Weg zusammen blättern genau einen Schritt", () => {
  const on = {};
  const root = { addEventListener: (t, f) => { (on[t] ||= []).push(f); } };
  const fire = (t, e) => (on[t] || []).forEach((f) => f(e));
  const steps = [];
  const card = Object.create(Card.prototype);
  card._go = (d) => steps.push(d);
  card._bindSwipe(root);
  const target = { closest: (sel) => (sel === ".main" ? {} : null) };
  const pt = (x) => ({ clientX: x, clientY: 100, target });
  const tch = (x) => ({ touches: [{ clientX: x, clientY: 100 }], changedTouches: [{ clientX: x, clientY: 100 }], target });
  // Browser liefert Pointer und Touch: pointerup kommt an
  fire("pointerdown", pt(300)); fire("touchstart", tch(300)); fire("pointerup", pt(100)); fire("touchend", tch(100));
  assert.deepEqual(steps, [1]);
  assert.equal(card._swiped, true, "folgender click zählt nicht als Tippen");
  // Browser bricht Pointer mit pointercancel ab: touchend blättert
  fire("pointerdown", pt(100)); fire("touchstart", tch(100)); fire("pointercancel", {}); fire("touchend", tch(300));
  assert.deepEqual(steps, [1, -1]);
  // zu kurz, zu senkrecht oder ausserhalb des Kalenders: kein Wisch
  fire("touchstart", tch(300)); fire("touchend", tch(260));
  fire("touchstart", tch(300)); fire("touchend", { changedTouches: [{ clientX: 100, clientY: 400 }] });
  fire("touchstart", { ...tch(300), target: { closest: () => null } }); fire("touchend", tch(100));
  assert.deepEqual(steps, [1, -1]);
  clearTimeout(card._swipedT);
});

test("Wischen: _swiped wird kurz nach dem Wisch zurückgesetzt (am Touchscreen folgt oft kein click)", async () => {
  const on = {};
  const card = Object.create(Card.prototype);
  card._go = () => {};
  card._bindSwipe({ addEventListener: (t, f) => { (on[t] ||= []).push(f); } });
  const target = { closest: (sel) => (sel === ".main" ? {} : null) };
  on.touchstart[0]({ touches: [{ clientX: 300, clientY: 100 }], target });
  on.touchend[0]({ changedTouches: [{ clientX: 100, clientY: 100 }] });
  assert.equal(card._swiped, true);
  await new Promise((r) => setTimeout(r, 450));
  assert.equal(card._swiped, false);
});

test("Basis wertet prev/next aus und setzt nach Wischen _swiped", () => {
  assert.match(UPSTREAM_SRC, /case "prev": case "next": this\._go\(/);
  assert.match(UPSTREAM_SRC, /if \(this\._swiped\) \{ this\._swiped = false; return; \}/);
});

// ---------- Tagesansicht: Spuren je Überlappungsgruppe ----------
const T = ctx.__FP_PLUS__.tagspuren;
const tev = (top, hgt, lanes = "50% + 2px", w = "50% - 4px") => `<button class="tev " data-act="ev" style="top:${top}px;height:${hgt}px;left:calc(${lanes});width:calc(${w})">x</button>`;
const geo = (html) => [...html.matchAll(/left:calc\(([\d.]+)% \+ 2px\);width:calc\(([\d.]+)% - 4px\)/g)].map((m) => [+(+m[1]).toFixed(2), +(+m[2]).toFixed(2)]);

test("Tagesansicht: Upstream-Markup der Termine passt zum Muster", () => {
  assert.match(UPSTREAM_SRC, /<button class="tev \$\{[^`]*style="top:\$\{top\}px;height:\$\{hgt\}px;left:calc\(\$\{\(l \/ n\) \* 100\}% \+ 2px\);width:calc\(\$\{100 \/ n\}% - 4px\)/, "Upstream-Tagesansicht geändert – TEV_RE anpassen");
  assert.match(UPSTREAM_SRC, /<div class="tcol"/);
});

test("Tagesansicht: Termin allein am Morgen volle Breite, nur der überlappende Abend halbiert", () => {
  const html = `<div class="tcol" style="--c:red">${tev(60, 87, "0% + 2px")}${tev(660, 57, "0% + 2px")}${tev(720, 117, "0% + 2px")}${tev(750, 27)}</div>`;
  assert.deepEqual(geo(T.relane(html)), [[0, 100], [0, 100], [0, 50], [50, 50]]);
});

test("Tagesansicht: Spalten unabhängig, drei Überlappende in drei Spuren, Kette zählt als eine Gruppe", () => {
  const a = `<div class="tcol">${tev(0, 100)}${tev(10, 100)}${tev(20, 100)}</div>`;
  const b = `<div class="tcol">${tev(0, 60)}${tev(50, 60)}${tev(100, 60)}</div>`;
  assert.deepEqual(geo(T.relane(a + b)), [[0, 33.33], [33.33, 33.33], [66.67, 33.33], [0, 50], [50, 50], [0, 50]]);
});

test("Tagesansicht: anderes HTML bleibt unverändert", () => {
  const html = `<div class="day"><div class="adcell"><button class="ev">ganztags</button></div></div>`;
  assert.equal(T.relane(html), html);
});

test("Tagesansicht: kurze Termine (≤ 40 px) bekommen fpp-kurz, längere nicht", () => {
  const out = T.relane(`<div class="tcol">${tev(0, 27)}${tev(100, 57)}</div>`);
  assert.equal((out.match(/class="tev fpp-kurz/g) || []).length, 1);
  assert.match(out, /class="tev fpp-kurz [^"]*" data-act="ev" style="top:0px;height:27px/);
});

// ---------- Antippen einer freien Stelle ----------
const A = ctx.__FP_PLUS__.antippen;

test("defaults: angetippte Uhrzeit, halbe Stunde, spät abends bis zum Folgetag", () => {
  const now = new Date(2026, 6, 1, 14, 20);
  const d = plain(E.defaults(now, new Date(2026, 6, 3), 14.5));
  assert.deepEqual([d.date, d.from, d.to], ["2026-07-03", "14:30", "15:30"]);
  const late = plain(E.defaults(now, new Date(2026, 6, 3), 23.5));
  assert.deepEqual([late.from, late.to, late.dateEnd], ["23:30", "00:30", "2026-07-04"]);
});

test("defaults: vergangener Tag bekommt 9–10 Uhr an diesem Tag (nicht heute)", () => {
  const d = plain(E.defaults(new Date(2026, 6, 10, 14, 20), new Date(2026, 6, 3)));
  assert.deepEqual([d.date, d.from, d.to], ["2026-07-03", "09:00", "10:00"]);
});

test("Woche: freie Zellen bekommen Person und Tag, ausgeblendete und andere Elemente nicht", () => {
  const row = (band) => `<div class="wrow now" style="x"><div class="dcell">d</div>${band ? '<div class="band" style="grid-column:2 / -1">b</div>' : ""}<div class="pcell" style="--c:red"></div><div class="pcell hid"></div><div class="pcell" style="--c:blue"></div></div>`;
  const out = A.markWeek(`<div class="week"><div class="wbody">${row(true)}<div class="kwsep"></div>${row(false)}</div></div>`, new Date(2026, 6, 5));
  const slots = [...out.matchAll(/data-fpp-key="([^"]+)" data-fpp-day="([^"]+)"/g)].map((m) => `${m[1]}@${m[2]}`);
  assert.deepEqual(slots, ["tag@2026-07-05", "familie@2026-07-05", "p0@2026-07-05", "p2@2026-07-05", "tag@2026-07-06", "p0@2026-07-06", "p2@2026-07-06"]);
  assert.match(out, /<div class="pcell hid"><\/div>/);
  assert.match(A.markWeek(`<div class="wrow x"><div class="band" style="grid-column:2 / -1">b</div></div>`, new Date(2026, 6, 5), "#e91e63"), /<div class="band" style="grid-column:2 \/ -1;--c:#e91e63" data-act="fpp-slot"/);
  assert.match(A.markWeek(`<div class="wrow x"><div class="band" style="grid-column:2 / -1">b</div></div>`, new Date(2026, 6, 5), 'red"><x'), /style="grid-column:2 \/ -1" data-act/);
});

test("Tag: Spalten bekommen Schlüssel und erste Stunde; passt die Anzahl nicht, bleibt alles unverändert", () => {
  const html = `<div class="hours"><div class="hr" style="height:60px"><span>07:00</span></div></div><div class="tcol" style="a"></div><div class="tcol" style="b"></div>`;
  const out = A.markDay(html, "2026-07-05", ["familie", "p1"]);
  assert.match(out, /<div class="tcol" data-act="fpp-slot" data-fpp-key="familie" data-fpp-day="2026-07-05" data-fpp-h0="7"/);
  assert.match(out, /data-fpp-key="p1"/);
  assert.equal(A.markDay(html, "2026-07-05", ["familie"]), html);
});

test("Antippen: Upstream-Ankerstellen in Woche und Tag vorhanden", () => {
  assert.match(UPSTREAM_SRC, /rows \+= `<div class="wrow /);
  assert.match(UPSTREAM_SRC, /return `<div class="pcell hid"><\/div>`/);
  assert.match(UPSTREAM_SRC, /return `<div class="pcell" style="--c:\$\{p\.farbe\}">/);
  assert.match(UPSTREAM_SRC, /<div class="band" style="grid-column:2 \/ -1">/);
  assert.match(UPSTREAM_SRC, /<div class="dcell" style="grid-row:/);
  assert.match(UPSTREAM_SRC, /<div class="hr" style="height:\$\{PX\}px"><span>\$\{pad\(h\)\}:00<\/span>/);
  assert.match(UPSTREAM_SRC, /const colsDef = \[\.\.\.\(this\._cals\(fam\.kalender\)\.length \? \[\{ key: "familie"[^\n]*all\.filter\(\(p\) => !this\._hidden\.has\(p\.name\)\)/, "Upstream-Spalten der Tagesansicht geändert – keys in 22-antippen anpassen");
});

test("Regression: ungültige Kalenderdaten und Uhrzeiten werden abgelehnt", () => {
  for (const date of ["2026-02-31", "2026-13-01", "2026-04-31"]) assert.equal(E.buildEvent({...base, date}).error, "errDate");
  assert.equal(E.buildEvent({...base, dateEnd: "2026-02-31"}).error, "errDate");
  for (const from of ["25:00", "12:99", "24:00"]) assert.equal(E.buildEvent({...base, from}).error, "errTime");
  assert.equal(E.buildEvent({...base, date:"2026-03-29", dateEnd:"2026-03-29", from:"02:30", to:"04:00"}).error, "errTime");
});

test("Winterzeit: doppelte lokale Uhrzeit braucht expliziten Offset", () => {
  const x = {...base, date:"2026-10-25", dateEnd:"2026-10-25", from:"02:30", to:"04:00"};
  const choices = E.timeCandidates(x.date, x.from).map(E.isoLocal);
  assert.deepEqual(plain(choices), ["2026-10-25T02:30:00+02:00", "2026-10-25T02:30:00+01:00"]);
  assert.equal(E.buildEvent(x).error, "errAmbiguous");
  for (const fromChoice of choices) assert.equal(E.buildEvent({...x,fromChoice}).event.dtstart,fromChoice);
});

test("Kalenderbilder sind standardmäßig aktiv und nur explizites false schaltet ab", () => {
  const K = ctx.__FP_PLUS__.kalenderbilder;
  assert.equal(K.enabled({_config:{}}), true);
  assert.equal(K.enabled({_config:{kalenderbilder:true}}), true);
  assert.equal(K.enabled({_config:{kalenderbilder:false}}), false);
  assert.equal(K.stripLongPress('<button data-lp="bild">X</button><button data-lp="foto">Y</button>'), '<button>X</button><button data-lp="foto">Y</button>');
});
