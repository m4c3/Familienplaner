// Simuliertes Home Assistant für die Testseite (Browser, klassisches Script).
// Kalender und Termine liegen im Speicher; alle WebSocket-Aufrufe landen in window.__calls.
// Alle Namen und Termine sind erfunden.
(() => {
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const iso = (d) => { const o = -d.getTimezoneOffset(); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${o >= 0 ? "+" : "-"}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`; };
  const day = (n, h, m = 0) => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() + n, h, m); };

  // supported_features: 1 = anlegen, 2 = löschen, 4 = ändern
  const CALS = {
    "calendar.familie": { name: "Familie", feat: 7 },
    "calendar.mama": { name: "Mama", feat: 7 },
    "calendar.papa": { name: "Papa", feat: 7 },
    "calendar.papa_arbeit": { name: "Papa Arbeit", feat: 0 },
    "calendar.kind": { name: "Kind", feat: 7 },
    "calendar.leonie": { name: "Leonie", feat: 7 },
    "calendar.essensplan": { name: "Essensplan", feat: 7 },
  };
  let uidSeq = 1;
  const store = {
    "calendar.familie": [{ uid: "f1", summary: "Ausflug", start: { date: ymd(day(1, 0)) }, end: { date: ymd(day(2, 0)) } }],
    "calendar.mama": [{ uid: "m1", summary: "Yoga", start: { dateTime: iso(day(0, 18)) }, end: { dateTime: iso(day(0, 19)) }, location: "Studio" }],
    "calendar.papa": [],
    "calendar.papa_arbeit": [{ uid: "a1", summary: "Meeting", start: { dateTime: iso(day(1, 9)) }, end: { dateTime: iso(day(1, 10)) } }],
    "calendar.kind": [{ uid: "k1", summary: "Schwimmen", recurrence_id: "r1", start: { dateTime: iso(day(2, 15)) }, end: { dateTime: iso(day(2, 16)) } }],
    "calendar.essensplan": [],
    "calendar.leonie": [],
  };
  // ?voll=1: volle Woche für Platztests (überlappend, lange Titel, mehrtägig, über Mitternacht, viele an einem Tag)
  if (new URLSearchParams(location.search).get("voll")) {
    const t = (cal, summary, a, b, extra = {}) => store[cal].push({ uid: "v" + store[cal].length + cal, summary, start: { dateTime: iso(a) }, end: { dateTime: iso(b) }, ...extra });
    const g = (cal, summary, a, b) => store[cal].push({ uid: "g" + store[cal].length + cal, summary, start: { date: ymd(day(a, 0)) }, end: { date: ymd(day(b, 0)) } });
    t("calendar.mama", "Zahnarzt Dr. Sonnenschein-Mustermann, Kontrolle und professionelle Zahnreinigung", day(0, 8), day(0, 9, 30), { location: "Praxis am Marktplatz 12, 3. Stock links", description: "Versichertenkarte mitnehmen" });
    t("calendar.mama", "Elternabend", day(0, 19), day(0, 21));
    t("calendar.mama", "Telefonat", day(0, 19, 30), day(0, 20));
    for (let h = 7; h < 20; h += 2) t("calendar.papa", `Termin ${h} Uhr`, day(1, h), day(1, h + 1));
    t("calendar.papa", "Nachtschicht", day(2, 22), day(3, 6));
    t("calendar.kind", "Kindergeburtstag bei Maximilian-Alexander", day(3, 14), day(3, 17, 30));
    g("calendar.familie", "Sommerferien an der Ostsee mit Oma und Opa", 2, 9);
    g("calendar.kind", "Projektwoche", 0, 5);
    t("calendar.leonie", "Klavier", day(4, 16), day(4, 16, 45));
    t("calendar.familie", "Abendessen mit Nachbarn", day(4, 18), day(4, 22));
    t("calendar.mama", "Übernachtung", day(5, 0), day(5, 23, 59));
  }
  const toRest = (ev) => ({ ...ev });
  const fromWs = (e, uid) => ({
    uid, summary: e.summary, location: e.location, description: e.description,
    start: /T/.test(e.dtstart) ? { dateTime: e.dtstart } : { date: e.dtstart },
    end: /T/.test(e.dtend) ? { dateTime: e.dtend } : { date: e.dtend },
  });

  const states = {};
  for (const [id, c] of Object.entries(CALS)) states[id] = { entity_id: id, state: "off", attributes: { friendly_name: c.name, supported_features: c.feat } };

  states["counter.sterne_kind"] = { entity_id: "counter.sterne_kind", state: "3", attributes: { friendly_name: "Sterne Kind" } };
  states["counter.sterne_leonie"] = { entity_id: "counter.sterne_leonie", state: "0", attributes: { friendly_name: "Sterne Konstantin" } };
  states["sensor.abfall"] = { entity_id: "sensor.abfall", state: ymd(day(1, 0)), attributes: { termine: [{ d: ymd(day(1, 0)), t: "Grüngut" }] } };
  // ?heiss=1: längster Wettertext, zweistellige Temperatur und Vorhersage mit Regen (Platztest)
  const heiss = new URLSearchParams(location.search).get("heiss");
  states["weather.home"] = heiss
    ? { entity_id: "weather.home", state: "lightning-rainy", attributes: { friendly_name: "Wetter", temperature: 33 } }
    : { entity_id: "weather.home", state: "partlycloudy", attributes: { friendly_name: "Wetter", temperature: 3 } };
  const forecast = heiss ? [
    { datetime: day(0, 12).toISOString(), condition: "lightning-rainy", temperature: 35, templow: 22, precipitation: 12.5 },
    { datetime: day(1, 12).toISOString(), condition: "sunny", temperature: 34, templow: 21 },
  ] : [];

  // ?listen=1: To-do-Liste «Planer Bilder» (die Basis speichert dort Fotos, Farben, Belohnungen, Essen …)
  const todos = { "todo.planer_bilder": [] };
  if (new URLSearchParams(location.search).get("listen")) states["todo.planer_bilder"] = { entity_id: "todo.planer_bilder", state: "0", attributes: { friendly_name: "Planer Bilder" } };
  const entities = {};
  if (new URLSearchParams(location.search).get("shopping")) {
    todos["todo.market"] = [
      { uid: "p1", summary: "Birnen", description: "2 Stück", status: "needs_action" },
      { uid: "p2", summary: "Mehl", status: "needs_action" },
      { uid: "p3", summary: "Salz", status: "completed" },
      { uid: "p4", summary: " Birnen ", description: '3 Stück & "reif"', status: "completed" },
      { uid: "p5", summary: "BIRNEN", description: ' 3 Stück & "reif" ', status: "completed" },
      { uid: "p6", summary: "Birnen", description: "2 Stück", status: "completed" },
      { uid: "p7", summary: "Birnen", description: "<img src=x onerror=alert(1)>", status: "completed" },
      { uid: "p8", summary: "Sonderartikel", description: "Spezialgrösse", status: "completed" },
    ];
    todos["todo.hardware"] = [
      { uid: "p1", summary: "Schrauben", description: "M4", status: "needs_action" },
      { uid: "p2", summary: "Birnen", description: "Nur Werkstatt", status: "completed" },
    ];
    todos["todo.basic"] = [{ uid: "b1", summary: "Seife", status: "needs_action" }];
    for (const [id, label, feat] of [["todo.market", "Bring! Markt", 71], ["todo.hardware", "Bring! Werkstatt", 71], ["todo.basic", "Bring! Einfach", 7]]) {
      states[id] = { entity_id: id, state: String(todos[id].filter((i) => i.status !== "completed").length), attributes: { friendly_name: label, supported_features: feat } };
      entities[id] = { platform: "bring" };
    }
  }
  window.__todos = todos;

  window.__calls = [];
  window.__store = store;
  window.__writeGate = null;
  window.__failNext = null; // z. B. "calendar/event/delete" → nächster Aufruf dieses Typs schlägt fehl

  window.createMockHass = () => ({
    states,
    entities,
    user: { is_admin: true, name: "Test" },
    language: "de",
    locale: { language: "de" },
    connection: { subscribeMessage: async (cb, msg) => { if (msg?.type === "weather/subscribe_forecast" && forecast.length) setTimeout(() => cb({ forecast }), 0); return () => {}; } },
    async callApi(method, path) {
      const m = /^calendars\/([^?]+)\?start=([^&]+)&end=(.+)$/.exec(path);
      if (method === "GET" && m) {
        const s = new Date(decodeURIComponent(m[2])), e = new Date(decodeURIComponent(m[3]));
        const t = (x) => new Date(x.dateTime || x.date + "T00:00:00");
        return (store[m[1]] || []).filter((ev) => t(ev.end) > s && t(ev.start) < e).map(toRest);
      }
      return [];
    },
    async callService(domain, service, data = {}, target = {}) {
      window.__calls.push({ type: `${domain}.${service}`, data, target });
      if (window.__failNext === `${domain}.${service}`) {
        window.__failNext = null;
        throw { message: "Server sagt nein" };
      }
      if (domain === "todo" && window.__writeGate) await window.__writeGate;
      const list = domain === "todo" && todos[target.entity_id];
      if (!list) return {};
      const find = (k) => list.find((i) => i.uid === k || i.summary === k);
      if (service === "add_item") list.push({ uid: "t" + uidSeq++, summary: data.item, description: data.description, status: "needs_action" });
      if (service === "update_item") { const i = find(data.item); if (i) Object.assign(i, data.rename ? { summary: data.rename } : {}, "description" in data ? { description: data.description } : {}, data.status ? { status: data.status } : {}); }
      if (service === "remove_item") { for (const k of [].concat(data.item)) { const i = list.indexOf(find(k)); if (i >= 0) list.splice(i, 1); } }
      return {};
    },
    async callWS(msg) {
      window.__calls.push(JSON.parse(JSON.stringify(msg)));
      if (window.__failNext && window.__failNext === msg.type) { window.__failNext = null; throw { code: "unknown_error", message: "Server sagt nein" }; }
      if (window.__failWith && window.__failWith.type === msg.type) { const e = window.__failWith.err; window.__failWith = null; throw e; }
      if (msg.type.startsWith("calendar/event/") && window.__writeGate) await window.__writeGate;
      const list = store[msg.entity_id];
      switch (msg.type) {
        case "calendar/event/create": list.push(fromWs(msg.event, "n" + uidSeq++)); return null;
        case "calendar/event/update": { const i = list.findIndex((x) => x.uid === msg.uid); if (i < 0) throw { message: "not found" }; list[i] = { ...fromWs(msg.event, msg.uid), recurrence_id: list[i].recurrence_id }; return null; }
        case "calendar/event/delete": { const i = list.findIndex((x) => x.uid === msg.uid); if (i < 0) throw { message: "not found" }; list.splice(i, 1); return null; }
        case "todo/item/list": return { items: JSON.parse(JSON.stringify(todos[msg.entity_id] || [])) };
        default: return {};
      }
    },
  });
})();
