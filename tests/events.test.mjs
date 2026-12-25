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
test("Kopfzeile: Anker «Essen» existiert upstream, Knopf wird davor eingefügt", () => {
  assert.ok(UPSTREAM_SRC.includes(UI.HEADER_ANCHOR), "Upstream-Kopfzeile geändert – HEADER_ANCHOR anpassen");
  const html = `<div class="wx">${UI.HEADER_ANCHOR} title="Essen"></button></div>`;
  const out = UI.injectHeaderButton(html, "Termin");
  assert.ok(out.indexOf('data-act="fpp-new"') < out.indexOf('data-act="essen"'));
  assert.equal(UI.injectHeaderButton("<div></div>", "Termin"), "<div></div>", "ohne Anker unverändert");
});

test("Termin-Dialog upstream: Fusszeile mit Abstand und «Schliessen», ohne Bild- und Google-Hinweis", () => {
  const m = /_openEvent\(e, key\) \{[\s\S]*?\n    \}\n/.exec(UPSTREAM_SRC);
  assert.ok(m, "_openEvent nicht gefunden");
  assert.match(m[0], /<div class="dlg-f"><span class="sp"><\/span><button class="btn" data-m="close">/);
  assert.doesNotMatch(m[0], /class="hint"|Google Kalender|data-m="bild"|Bild zuweisen/);
});

test("Regression: keine externen Schriften und Bilddienste im Bundle", () => {
  const bundle = readFileSync(BUNDLE, "utf8");
  for (const s of ["fonts.googleapis", "fonts.gstatic", "unsplash", "wikimedia", "Bricolage", "Figtree", "Caveat", "Bild zuweisen", "Google Kalender bearbeitet"]) {
    assert.ok(!bundle.toLowerCase().includes(s.toLowerCase()), `«${s}» steht noch im Bundle`);
  }
});

test("Upstream-Klick: Termine öffnen über data-act=\"ev\" und _openEvent", () => {
  assert.match(UPSTREAM_SRC, /case "ev": \{[^}]*this\._openEvent\(ev, el\.dataset\.key\)/);
});

test("Upstream normalisiert Termine mit uid, rid und cal", () => {
  assert.match(UPSTREAM_SRC, /cal, uid: e\.uid, rid: e\.recurrence_id, location: e\.location, description: e\.description/);
});

// ---------- kompakt ----------
test("Kompakt: Abfall-Hinweis wird hinter das Datum verschoben", () => {
  const K = ctx.__FP_PLUS__.kompakt;
  const al = '<div class="alerts"><span class="al">Morgen rausstellen</span></div>';
  const hd = '<header class="hd"><div class="when"><div class="clock">16:00</div>\n<div class="date">Dienstag</div>\n</div></header>';
  assert.equal(K.moveAlerts(hd + al, al), hd.replace('<div class="date">Dienstag</div>', '<div class="date">Dienstag</div>' + al));
  assert.equal(K.moveAlerts(hd, ""), hd, "ohne Hinweis unverändert");
  assert.equal(K.moveAlerts("<header></header>" + al, al), "<header></header>" + al, "ohne Datum unverändert");
});

test("Kompakt: upstream hängt den Abfall-Hinweis ans Ende der Kopfzeile, Datum als <div class=\"date\">", () => {
  const m = /    _header\(\) \{[\s\S]*?\n    \}\n/.exec(UPSTREAM_SRC);
  assert.ok(m);
  assert.match(m[0], /<\/header>\s*\$\{this\._alertBar\(\)\}`;\s*\n    \}/);
  assert.match(m[0], /<div class="date">/);
});

// ---------- Navigation ----------
test("Navigation: Pfeile um «Heute», Anker existiert upstream", () => {
  const N = ctx.__FP_PLUS__.nav;
  assert.match(UPSTREAM_SRC, N.PAGER_RE, "Upstream-Pager geändert – PAGER_RE anpassen");
  const html = '<div class="pager">\n  <button class="today" data-act="heute">Heute</button>\n</div>';
  const out = N.injectArrows(html, { prev: "Zurück", next: "Weiter" }, true);
  assert.ok(out.indexOf('data-act="prev"') < out.indexOf('data-act="heute"'));
  assert.ok(out.indexOf('data-act="heute"') < out.indexOf('data-act="next"'));
  assert.match(out, /data-act="prev"[^>]*disabled/);
  assert.doesNotMatch(N.injectArrows(html, { prev: "", next: "" }, false), /disabled/);
  assert.equal(N.injectArrows("<div></div>", { prev: "", next: "" }, false), "<div></div>");
});

test("Navigation: upstream wertet prev/next aus und setzt nach Wischen _swiped", () => {
  assert.match(UPSTREAM_SRC, /case "prev": case "next": this\._go\(/);
  assert.match(UPSTREAM_SRC, /this\._swiped = true; this\._go\(/);
  assert.match(UPSTREAM_SRC, /if \(this\._swiped\) \{ this\._swiped = false; return; \}/);
});

// ---------- Tagesansicht: Spuren je Überlappungsgruppe ----------
const T = ctx.__FP_PLUS__.tagspuren;
const tev = (top, hgt, lanes = "50% + 2px", w = "50% - 4px") => `<button class="tev " data-act="ev" style="top:${top}px;height:${hgt}px;left:calc(${lanes});width:calc(${w})">x</button>`;
const geo = (html) => [...html.matchAll(/left:calc\(([\d.]+)% \+ 2px\);width:calc\(([\d.]+)% - 4px\)/g)].map((m) => [+(+m[1]).toFixed(2), +(+m[2]).toFixed(2)]);

test("Tagesansicht: Upstream-Markup der Termine passt zum Muster", () => {
  assert.match(UPSTREAM_SRC, /<button class="tev[^"]*"[^`]*style="top:\$\{top\}px;height:\$\{hgt\}px;left:calc\(\$\{\(l \/ n\) \* 100\}% \+ 2px\);width:calc\(\$\{100 \/ n\}% - 4px\)/, "Upstream-Tagesansicht geändert – TEV_RE anpassen");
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

