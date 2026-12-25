// Demo-Daten für die README-Bildschirmfotos (tests/harness/demo.html, scripts/screenshots.mjs).
// Erfundene Familie (Namen angelehnt an die Kinderserie «Bluey»: Chilli, Bandit, Bluey, Bingo, Nana);
// keine echten Termine, Personen oder Kalender. Alle Daten relativ zu «heute» (im Skript eingefroren).
// Klassisches Script: stellt window.createDemo(lang) bereit → { config, hass }.
(() => {
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const iso = (d) => { const o = -d.getTimezoneOffset(); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${o >= 0 ? "+" : "-"}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`; };
  const day = (n, h = 0, m = 0) => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() + n, h, m); };

  window.createDemo = (lang = "de") => {
    const en = lang === "en";
    const L = (de, e) => (en ? e : de);
    const store = {
      "calendar.familie": [], "calendar.chilli": [], "calendar.bandit": [], "calendar.bluey": [], "calendar.bingo": [],
      "calendar.essensplan": [], "calendar.geburtstage": [],
    };
    let seq = 1;
    // Termin mit Uhrzeit: Kalender, Titel, Tag relativ zu heute, Beginn, Dauer in Stunden
    const t = (cal, title, d, h, dur = 1, m = 0) => store["calendar." + cal].push({ uid: "d" + seq++, summary: title, start: { dateTime: iso(day(d, h, m)) }, end: { dateTime: iso(new Date(+day(d, h, m) + dur * 3600000)) } });
    // ganztägig, Ende exklusiv
    const g = (cal, title, d, n = 1) => store["calendar." + cal].push({ uid: "d" + seq++, summary: title, start: { date: ymd(day(d)) }, end: { date: ymd(day(d + n)) } });

    // Diese Woche (heute = Sonntag)
    t("chilli", L("Flughafen-Schicht", "Airport shift"), 0, 8, 6);
    t("bandit", L("Joggen", "Morning run"), 0, 10);
    t("bluey", "Keepy Uppy", 0, 16);
    t("bingo", L("Kinderturnen", "Kids gym"), 0, 11);
    t("chilli", L("Flughafen-Schicht", "Airport shift"), 1, 6, 8);
    t("bandit", L("Archäologie-Vortrag", "Archaeology lecture"), 1, 13, 2);
    t("bluey", L("Kindergarten", "Kindergarten"), 1, 8, 4);
    t("bingo", L("Spielgruppe", "Playgroup"), 1, 8, 3, 30);
    t("chilli", L("Team-Lunch", "Team lunch"), 2, 12);
    t("bandit", L("Museum", "Museum"), 2, 9, 3);
    t("bluey", L("Schwimmkurs", "Swimming lessons"), 2, 14);
    t("bingo", L("Spielgruppe", "Playgroup"), 2, 9, 3);
    t("chilli", "Yoga", 3, 9);
    t("bluey", L("Kindergarten", "Kindergarten"), 3, 8, 4);
    t("bingo", L("Kinderarzt", "Paediatrician"), 3, 15);
    g("familie", L("Nana zu Besuch", "Nana visiting"), 4, 2);
    t("bandit", L("Feldarbeit", "Field work"), 4, 8, 8);
    t("familie", "Zoo", 5, 10, 3);
    t("bluey", L("Geburtstagsparty Muffin", "Muffin's birthday party"), 5, 14, 3);
    t("familie", L("Ausflug zum Strand", "Trip to the beach"), 6, 10, 5);
    t("bandit", L("Fahrrad-Service", "Bike service"), 6, 9);
    t("bluey", L("Kindertheater", "Children's theatre"), 7, 15);

    // Folgewochen (für die Monatsansicht): wiederkehrende Termine (Montag = Tag 1 + 7·w)
    for (let w = 1; w < 5; w++) {
      const mo = 1 + 7 * w;
      t("chilli", L("Flughafen-Schicht", "Airport shift"), mo, 6, 8);
      t("bluey", L("Kindergarten", "Kindergarten"), mo, 8, 4);
      t("bluey", L("Schwimmkurs", "Swimming lessons"), mo + 1, 14);
      t("bingo", L("Spielgruppe", "Playgroup"), mo + 1, 9, 3);
      t("chilli", "Yoga", mo + 2, 9);
      if (w % 2) t("bandit", L("Archäologie-Vortrag", "Archaeology lecture"), mo + 3, 13, 2);
      t("bingo", L("Spielgruppe", "Playgroup"), mo + 4, 9, 3);
    }
    t("familie", L("Weihnachtsmarkt", "Christmas market"), 13, 16, 3);
    g("bandit", L("Ausgrabung Wallis", "Excavation trip"), 16, 3);
    t("familie", L("Plätzchen backen", "Christmas baking"), 20, 14, 3);
    t("bluey", L("Weihnachtsfeier", "Christmas party"), 25, 17, 2);
    t("chilli", L("Coiffeur", "Hairdresser"), 19, 10);

    // Essensplan (Abendessen)
    [[0, "Spaghetti Bolognese", "Spaghetti bolognese"], [1, "Gemüsecurry", "Vegetable curry"], [2, "Pizza", "Pizza"], [3, "Fischstäbchen", "Fish fingers"]]
      .forEach(([d, de, e]) => t("essensplan", L(de, e), d, 18));
    g("geburtstage", L("Geburtstag Nana", "Nana's birthday"), 10);

    const CALS = {
      "calendar.familie": [L("Familie", "Family"), 7], "calendar.chilli": ["Chilli", 7], "calendar.bandit": ["Bandit", 7],
      "calendar.bluey": ["Bluey", 7], "calendar.bingo": ["Bingo", 7], "calendar.essensplan": [L("Essensplan", "Meal plan"), 7],
      "calendar.geburtstage": [L("Geburtstage", "Birthdays"), 0],
    };
    const states = {};
    for (const [id, [name, feat]] of Object.entries(CALS)) states[id] = { entity_id: id, state: "off", attributes: { friendly_name: name, supported_features: feat } };

    const today = ymd(day(0));
    const todos = {
      "todo.aufgaben_bluey": [
        { uid: "c1", summary: L("Tisch decken", "Set the table"), status: "needs_action" },
        { uid: "c2", summary: L("Zimmer aufräumen", "Tidy room"), status: "completed" },
      ],
      "todo.aufgaben_bingo": [
        { uid: "c3", summary: L("Blumen giessen", "Water plants"), status: "needs_action" },
        { uid: "c4", summary: L("Spielzeug aufräumen", "Tidy up toys"), status: "completed" },
      ],
      "todo.countdowns": [
        { uid: "cd1", summary: L("Ferien am Meer", "Seaside holiday"), due: ymd(day(18)), status: "needs_action" },
      ],
      "todo.zuhause": [
        { uid: "s1", summary: L("Milch", "Milk"), description: L("2 Liter", "2 litres"), status: "needs_action" },
        { uid: "s2", summary: L("Brot", "Bread"), status: "needs_action" },
        { uid: "s3", summary: L("Bananen", "Bananas"), description: L("6 Stück, nicht zu reif", "6, not too ripe"), status: "needs_action" },
        { uid: "s4", summary: L("Tomaten", "Tomatoes"), description: "500 g", status: "needs_action" },
        { uid: "s5", summary: L("Kaffee", "Coffee"), status: "needs_action" },
        { uid: "s6", summary: L("Joghurt", "Yoghurt"), description: "Nature", status: "needs_action" },
        { uid: "s7", summary: L("Haferflocken", "Oats"), status: "needs_action" },
      ],
      "todo.baumarkt": [
        { uid: "b1", summary: L("Glühbirne", "Light bulb"), description: "E27", status: "needs_action" },
      ],
      "todo.planer_bilder": [
        { uid: "p1", summary: "Belohnung Bluey", description: JSON.stringify({ ziel: 10, text: L("Eis essen", "Ice cream"), bild: "🍦" }) },
        { uid: "p2", summary: "Belohnung Bingo", description: JSON.stringify({ ziel: 12, text: "Zoo", bild: "🦒" }) },
        { uid: "p3", summary: "Kind Bluey", description: JSON.stringify({
          aufgaben: [
            { id: "a1", text: L("Zähne putzen", "Brush teeth"), bild: "🪥", zeit: "morgen" },
            { id: "a2", text: L("Selber anziehen", "Get dressed"), bild: "👕", zeit: "morgen" },
            { id: "a3", text: L("Tisch decken", "Set the table"), bild: "🍽️", zeit: "tag" },
            { id: "a4", text: L("Zähne putzen", "Brush teeth"), bild: "🪥", zeit: "abend" },
          ],
          ziele: [{ id: "z1", text: L("Im eigenen Bett schlafen", "Sleep in own bed"), bild: "🛏️", n: 2, ziel: 5, oft: "tag", belohnung: { text: L("Kinobesuch", "Cinema"), bild: "🎬" } }],
          sticker: [], streak: { n: 3, last: ymd(day(-1)) }, heute: { datum: today, done: { a1: "ok", a2: "ok" } },
        }) },
        { uid: "p4", summary: "Kind Bingo", description: JSON.stringify({
          aufgaben: [
            { id: "a1", text: L("Zähne putzen", "Brush teeth"), bild: "🪥", zeit: "morgen" },
            { id: "a2", text: L("Pyjama anziehen", "Put on pyjamas"), bild: "🌙", zeit: "abend" },
          ],
          ziele: [{ id: "z1", text: L("Allein anziehen", "Dress by myself"), bild: "👟", n: 3, ziel: 10, oft: "tag", belohnung: { text: L("Feuerwehrauto", "Fire truck"), bild: "🚒" } }],
          sticker: [], streak: { n: 1, last: ymd(day(-1)) }, heute: { datum: today, done: { a1: "ok" } },
        }) },
      ],
    };
    const names = {
      "todo.aufgaben_bluey": "Aufgaben Bluey", "todo.aufgaben_bingo": "Aufgaben Bingo", "todo.countdowns": "Countdowns",
      "todo.zuhause": L("Bring! Zuhause", "Bring! Home"), "todo.baumarkt": L("Bring! Baumarkt", "Bring! DIY store"), "todo.planer_bilder": "Planer Bilder",
    };
    const entities = {};
    for (const [id, name] of Object.entries(names)) {
      const bring = id === "todo.zuhause" || id === "todo.baumarkt";
      // 71 = anlegen, löschen, ändern, Details setzen (Bring!): Zeilen mit Stift
      states[id] = { entity_id: id, state: String(todos[id].filter((i) => i.status !== "completed").length), attributes: { friendly_name: name, supported_features: bring ? 71 : 7 } };
      if (bring) entities[id] = { platform: "bring" };
    }
    states["counter.sterne_bluey"] = { entity_id: "counter.sterne_bluey", state: "4", attributes: { friendly_name: "Sterne Bluey" } };
    states["counter.sterne_bingo"] = { entity_id: "counter.sterne_bingo", state: "7", attributes: { friendly_name: "Sterne Bingo" } };
    states["input_text.fp_notiz"] = { entity_id: "input_text.fp_notiz", state: L("Bluey hat morgen Schwimmsachen dabei! Bandit kommt um 17 Uhr.", "Bluey needs her swimming kit tomorrow! Bandit is home at 5."), attributes: {} };
    states["sensor.abfall"] = { entity_id: "sensor.abfall", state: ymd(day(0)), attributes: { termine: [{ d: ymd(day(0)), t: "Bioabfall" }, { d: ymd(day(4)), t: "Restmüll" }] } };
    states["weather.home"] = { entity_id: "weather.home", state: "partlycloudy", attributes: { friendly_name: L("Wetter", "Weather"), temperature: 12 } };
    states["sun.sun"] = { entity_id: "sun.sun", state: "above_horizon", attributes: {} };
    const wx = [[14, 5, "partlycloudy"], [13, 5, "cloudy"], [12, 4, "rainy"], [14, 6, "partlycloudy"], [13, 6, "sunny"], [12, 3, "sunny"], [14, 4, "partlycloudy"], [13, 5, "cloudy"]];
    const forecast = wx.map(([hi, lo, c], i) => ({ datetime: day(i, 12).toISOString(), condition: c, temperature: hi, templow: lo }));

    const config = {
      personen: [
        { name: "Chilli", farbe: "#e08a3c", kalender: ["calendar.chilli"], bilder: false },
        { name: "Bandit", farbe: "#2f5d8a", kalender: ["calendar.bandit"], bilder: false },
        { name: "Bluey", farbe: "#4fa3d9", kalender: ["calendar.bluey"], aufgaben: "Aufgaben Bluey", sterne: "counter.sterne_bluey", bilder: false },
        { name: "Bingo", farbe: "#d9480f", kalender: ["calendar.bingo"], aufgaben: "Aufgaben Bingo", sterne: "counter.sterne_bingo", bilder: false },
      ],
      familie: { name: L("Familie", "Family"), farbe: "#2b8a3e", kalender: ["calendar.familie"] },
      essensplan: "calendar.essensplan",
      geburtstage: ["calendar.geburtstage"],
      countdowns: "Countdowns",
      bilderliste: "Planer Bilder",
      schulferien: [{ von: ymd(day(27)), bis: ymd(day(41)), name: L("Weihnachtsferien", "Christmas holidays") }],
      wetter: "weather.home",
      abfall: "sensor.abfall",
      notiz: "input_text.fp_notiz",
      personen_hinzufuegen: false,
      sprache: lang,
    };

    const hass = {
      states, entities,
      user: { is_admin: true, name: "Demo" },
      language: lang, locale: { language: lang },
      connection: { subscribeMessage: async (cb, msg) => { if (msg?.type === "weather/subscribe_forecast") setTimeout(() => cb({ forecast }), 0); return () => {}; } },
      async callApi(method, path) {
        const m = /^calendars\/([^?]+)\?start=([^&]+)&end=(.+)$/.exec(path);
        if (method !== "GET" || !m) return [];
        const s = new Date(decodeURIComponent(m[2])), e = new Date(decodeURIComponent(m[3]));
        const tt = (x) => new Date(x.dateTime || x.date + "T00:00:00");
        return (store[m[1]] || []).filter((ev) => tt(ev.end) > s && tt(ev.start) < e).map((ev) => ({ ...ev }));
      },
      async callService() { return {}; },
      async callWS(msg) {
        if (msg.type === "todo/item/list") return { items: JSON.parse(JSON.stringify(todos[msg.entity_id] || [])) };
        return null;
      },
    };
    return { config, hass };
  };
})();
