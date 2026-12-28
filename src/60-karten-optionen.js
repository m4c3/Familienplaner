// Familienplaner Plus – alle Optionen der Karte im Einstellungsdialog (Reiter «Karte», «Kalender & Listen», «Ferien»).
// Gespeichert wird in der Liste «Planer Bilder» (Eintrag «Karten-Einstellungen», JSON), wie die übrigen
// Einstellungen für alle Geräte. Diese Werte überschreiben das YAML; gespeichert wird nur, was davon abweicht.
// Ausnahme «bilderliste»: Sie bestimmt, wo die Einstellungen liegen, und gilt deshalb pro Gerät (localStorage).
// Optionen einzelner Personen (Name, Kalender, Aufgaben, Sterne, Foto) stehen im Personendialog der Basis.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;
  const Card = P.Card;
  const ITEM = "Karten-Einstellungen";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Texte ----------
  const TXT = {
    de: {
      tabKarte: "Karte", tabDaten: "Kalender & Listen", tabFerien: "Ferien",
      all: "Gilt für alle Geräte und geht der YAML-Konfiguration vor. Andere Geräte übernehmen Änderungen nach spätestens fünf Minuten.",
      reset: "↺ Wie in der Konfiguration", on: "An", off: "Aus", auto: "Automatisch", none: "Keine",
      sprache: "Sprache", dunkel: "Dunkles Design (Standard)", dunkelHint: "Unter «Anzeige» lässt sich das für einzelne Geräte ändern.",
      ha: "Wie Home Assistant", sonne: "Nach Sonnenuntergang", hell: "Immer hell", dark: "Immer dunkel",
      kompakt: "Kompakte Ansicht", kinderansicht: "Sterne und Kinderansicht", kinderHint: "Erscheint, sobald eine Person einen Zähler für Sterne hat.", personen: "Knopf «+ Person»",
      zuhause: "Knopf zu einem anderen Dashboard", link: "Pfad, z. B. /dashboard-zuhause (leer = kein Knopf)", label: "Beschriftung", linkErr: "Der Pfad muss mit einem einzelnen / beginnen.",
      familie: "Familie (gemeinsamer Kalender)", name: "Name", farbe: "Farbe", nameErr: "Bitte einen Namen eingeben.",
      geburtstage: "Kalender mit Geburtstagen", essensplan: "Kalender für den Essensplan", countdowns: "Liste für Countdowns", listHint: "Leer = aus. Gibt es den Namen noch nicht, bietet der Planer oben «Jetzt anlegen» an.",
      bring: "Einkaufslisten", bringHint: "Nichts angekreuzt = alle Bring!-Listen.",
      wetter: "Wetter", aussen: "Aussentemperatur", aussenOff: "Aus der Wetter-Entität", abfall: "Abfallsensor", notiz: "Pinnwand",
      bilderliste: "Liste für Einstellungen und Bilder", bilderHint: "Gilt nur für dieses Gerät: In dieser Liste liegen alle Einstellungen, Personen und Bilder. Mit einer anderen Liste gelten deren Einstellungen; es wird nichts kopiert.",
      schulferien: "Schulferien", schulferienKal: "Kalender mit Schulferien", feiertage: "Feiertage", eigene: "Eigene Feiertage",
      empty: "Noch keine Einträge.", add: "＋ Hinzufügen", from: "Von", to: "Bis (inklusive)", date: "Datum", edit: "Eintrag bearbeiten", create: "Eintrag hinzufügen", del: "Entfernen", cancel: "Abbrechen", save: "Speichern",
      dateErr: "Bitte ein gültiges Datum wählen.", orderErr: "Das Ende liegt vor dem Beginn.", err: "Nicht gespeichert", noList: "Zuerst die Liste «Planer Bilder» anlegen.", ferien: "Ferien", feiertag: "Feiertag", noEnt: "Nichts Passendes in Home Assistant gefunden.",
    },
    en: {
      tabKarte: "Card", tabDaten: "Calendars & lists", tabFerien: "Holidays",
      all: "Applies to all devices and takes precedence over the YAML configuration. Other devices pick up changes within five minutes.",
      reset: "↺ Use the configuration", on: "On", off: "Off", auto: "Automatic", none: "None",
      sprache: "Language", dunkel: "Dark design (default)", dunkelHint: "Individual devices can override this under “Display”.",
      ha: "Like Home Assistant", sonne: "After sunset", hell: "Always light", dark: "Always dark",
      kompakt: "Compact view", kinderansicht: "Stars and kids' view", kinderHint: "Appears once a person has a counter for stars.", personen: "“+ Person” button",
      zuhause: "Button to another dashboard", link: "Path, e.g. /dashboard-home (empty = no button)", label: "Label", linkErr: "The path must start with a single /.",
      familie: "Family (shared calendar)", name: "Name", farbe: "Colour", nameErr: "Please enter a name.",
      geburtstage: "Calendars with birthdays", essensplan: "Calendar for the meal plan", countdowns: "List for countdowns", listHint: "Empty = off. If the name doesn't exist yet, the planner offers “Create now” at the top.",
      bring: "Shopping lists", bringHint: "Nothing ticked = all Bring! lists.",
      wetter: "Weather", aussen: "Outdoor temperature", aussenOff: "From the weather entity", abfall: "Waste sensor", notiz: "Message board",
      bilderliste: "List for settings and pictures", bilderHint: "Only applies to this device: this list holds all settings, people and pictures. Another list brings its own settings; nothing is copied.",
      schulferien: "School holidays", schulferienKal: "Calendars with school holidays", feiertage: "Public holidays", eigene: "Your own holidays",
      empty: "No entries yet.", add: "＋ Add", from: "From", to: "To (inclusive)", date: "Date", edit: "Edit entry", create: "Add entry", del: "Remove", cancel: "Cancel", save: "Save",
      dateErr: "Please choose a valid date.", orderErr: "The end is before the start.", err: "Not saved", noList: "Create the list “Planer Bilder” first.", ferien: "Holidays", feiertag: "Holiday", noEnt: "Nothing suitable found in Home Assistant.",
    },
  };
  const T = (card) => {
    const want = String(card._config?.sprache || "auto").toLowerCase();
    const ha = String(card._hass?.locale?.language || card._hass?.language || globalThis.navigator?.language || "de").toLowerCase();
    return TXT[want === "de" || want === "en" ? want : ha.startsWith("de") ? "de" : "en"];
  };

  // ---------- Optionen: Prüfung beim Lesen ----------
  const HEX = /^#[0-9a-f]{6}$/i;
  const isDate = (s) => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s ?? ""));
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  };
  const str = (v) => typeof v === "string";
  const bool = (v) => typeof v === "boolean";
  const strs = (v) => Array.isArray(v) && v.every(str);
  const oneOf = (...o) => (v) => o.includes(v);
  const isLink = (v) => v === "" || (str(v) && /^\/(?![/\\])/.test(v));
  const VALID = {
    sprache: oneOf("auto", "de", "en"), dunkel: oneOf("auto", "sonne", "hell", "dunkel"),
    kompakt: bool, kinderansicht: bool, personen_hinzufuegen: bool,
    zuhause_link: isLink, zuhause_name: str,
    familie: (v) => !!v && str(v.name) && HEX.test(v.farbe) && strs(v.kalender),
    geburtstage: strs, essensplan: str, countdowns: str, bring: strs,
    wetter: str, aussentemperatur: (v) => v === null || v === false || str(v), abfall: str, notiz: str,
    schulferien: (v) => Array.isArray(v) && v.every((f) => f && isDate(f.von) && isDate(f.bis)),
    schulferien_kalender: strs, feiertage: strs,
    eigene_feiertage: (v) => Array.isArray(v) && v.every((f) => f && isDate(f.datum)),
  };
  const clean = (raw) => Object.fromEntries(Object.entries(raw || {}).filter(([k, v]) => Object.hasOwn(VALID, k) && VALID[k](v)));

  // ---------- Lesen und Speichern ----------
  const item = (card) => (card._todos?.[card._bildListe()] || []).find((i) => i.summary === ITEM);
  const stored = (card) => {
    try { const d = JSON.parse(item(card)?.description || "{}"); return d && typeof d === "object" && !Array.isArray(d) ? d : {}; } catch { return {}; }
  };
  // patch: { option: Wert } bzw. undefined = zurück zum YAML
  const merge = (base, patch) => {
    const out = { ...base };
    for (const [k, v] of Object.entries(patch || {})) { if (v === undefined) delete out[k]; else out[k] = v; }
    return out;
  };
  P.patch("_cardOverrides", () => function () { return clean(merge(stored(this), this._fpoPatch)); });

  // Sofort anwenden, dann der Reihe nach speichern. Vor dem Schreiben die Liste frisch laden,
  // damit Änderungen anderer Geräte an anderen Optionen erhalten bleiben.
  const change = (card, patch) => {
    const liste = card._bildListe();
    if (!liste) { card._fpoErr = T(card).noList; card._renderKid(); return Promise.resolve(); }
    card._fpoErr = "";
    card._fpoPatch = { ...card._fpoPatch, ...patch };
    card._syncPersons();
    card._renderKid();
    const run = async () => {
      try {
        const h = card._hass;
        const r = await h.callWS({ type: "todo/item/list", entity_id: liste });
        const it = (r.items || []).find((i) => i.summary === ITEM);
        let cur = {};
        try { cur = JSON.parse(it?.description || "{}") || {}; } catch { cur = {}; }
        const description = JSON.stringify(merge(cur, patch));
        if (it) await h.callService("todo", "update_item", { item: it.uid, description }, { entity_id: liste });
        else await h.callService("todo", "add_item", { item: ITEM, description }, { entity_id: liste });
        await card._loadTodo(liste);
      } catch (err) {
        console.warn("Familienplaner Plus: Einstellungen", err);
        card._fpoErr = `${T(card).err}: ${err?.message || err?.code || err}`;
      }
      // Erledigt (oder fehlgeschlagen): ab jetzt zählt der gespeicherte Stand, ausser es kam schon eine neuere Änderung
      const rest = { ...card._fpoPatch };
      for (const k of Object.keys(patch)) if (rest[k] === patch[k]) delete rest[k];
      card._fpoPatch = rest;
      card._syncPersons();
      card._render();
    };
    return (card._fpoQueue = (card._fpoQueue || Promise.resolve()).then(run));
  };

  // ---------- Vergleich mit dem YAML ----------
  const ids = (card, domain, list) => [...new Set((Array.isArray(list) ? list : []).map((n) => card._findByName(domain, String(n)) || String(n)))].sort();
  const single = (domain) => (card, v) => (v === false ? false : v ? card._findByName(domain, String(v)) || String(v) : "");
  const NORM = {
    kompakt: (c, v) => !!v, kinderansicht: (c, v) => v !== false, personen_hinzufuegen: (c, v) => v !== false,
    sprache: (c, v) => String(v || "auto").toLowerCase(), dunkel: (c, v) => String(v || "auto").toLowerCase(),
    familie: (c, v) => [v?.name || "", String(v?.farbe || "").toLowerCase(), ids(c, "calendar", v?.kalender)],
    geburtstage: (c, v) => ids(c, "calendar", v), schulferien_kalender: (c, v) => ids(c, "calendar", v), bring: (c, v) => ids(c, "todo", v),
    feiertage: (c, v) => (Array.isArray(v) ? v.map((k) => String(k).toLowerCase()) : Card.feiertageStandard).sort(),
    wetter: single("weather"), aussentemperatur: single("sensor"), abfall: single("sensor"), notiz: single("input_text"),
  };
  const norm = (card, key, v) => JSON.stringify((NORM[key] || ((c, x) => x || ""))(card, v));
  // Gleich wie im YAML → nichts speichern, damit spätere Änderungen im YAML weiter wirken
  const set = (card, values) => change(card, Object.fromEntries(Object.entries(values).map(([k, v]) => [k, norm(card, k, v) === norm(card, k, card._cfgBase[k]) ? undefined : v])));

  P.options = { keys: Object.keys(VALID), clean, isDate, isLink, set, change };

  // ---------- Bausteine der Oberfläche ----------
  const box = (card, keys, title, content, hint = "") => {
    const ov = card._cardOverrides();
    const own = keys.some((k) => k in ov);
    return `<div class="setcard col" data-opt="${keys[0]}"><b>${esc(title)}</b>${content}${hint ? `<p class="sethint">${esc(hint)}</p>` : ""}${own ? `<button class="btn ghost" data-k="fpo-reset" data-opt="${keys.join(",")}">${esc(T(card).reset)}</button>` : ""}</div>`;
  };
  const seg = (key, cur, opts) => `<div class="seg big">${opts.map(([v, t]) => `<button class="${String(cur) === String(v) ? "on" : ""}" data-k="fpo-seg" data-opt="${key}" data-v="${v}">${esc(t)}</button>`).join("")}</div>`;
  const onOff = (card, key, title, hint) => { const t = T(card); return box(card, [key], title, seg(key, JSON.parse(norm(card, key, card._config[key])), [[true, t.on], [false, t.off]]), hint); };
  const field = (label, input) => `<label class="fpo-f"><span>${esc(label)}</span>${input}</label>`;
  const text = (key, v, extra = "") => `<input type="text" data-k="fpo-text" data-opt="${key}" autocomplete="off" value="${esc(v)}" ${extra}>`;
  const checks = (card, key, domain, list, filter) => `<div class="calpick">${card._entityChecks(domain, list, filter, `data-k="fpo-check" data-opt="${key}"`) || `<p class="sethint">${esc(T(card).noEnt)}</p>`}</div>`;
  const byName = (card, key, domain, title, hint, extraKey = key) => {
    const st = card._hass.states;
    const names = [...new Set(Object.keys(st).filter((id) => id.startsWith(domain + ".")).map((id) => st[id].attributes.friendly_name || id))].sort();
    return box(card, [extraKey], title, `${text(key, card._config[key] || "", `list="fpo-dl-${key}" aria-label="${esc(title)}"`)}<datalist id="fpo-dl-${key}">${names.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>`, hint);
  };
  const select = (card, key, domain, title, none, filter, first = "") => {
    const cur = JSON.parse(norm(card, key, card._config[key]));
    return box(card, [key], title, `<select data-k="fpo-select" data-opt="${key}" aria-label="${esc(title)}">${first}${card._entityOptions(domain, cur || "", none, filter)}</select>`);
  };
  const dmy = (s) => (isDate(s) ? `${+s.slice(8)}.${+s.slice(5, 7)}.${s.slice(0, 4)}` : String(s ?? ""));
  const rows = (card, key, title) => {
    const t = T(card), list = Array.isArray(card._config[key]) ? card._config[key] : [];
    const when = (f) => (key === "schulferien" ? `${dmy(f?.von)} – ${dmy(f?.bis)}` : dmy(f?.datum));
    return box(card, [key], title, `${list.length ? `<div class="setchips">${list.map((f, i) => `<span class="setchip"><button class="fpo-edit" data-k="fpo-row" data-opt="${key}" data-i="${i}">${esc(f?.name || (key === "schulferien" ? t.ferien : t.feiertag))} <small>${esc(when(f))}</small></button><button data-k="fpo-rowdel" data-opt="${key}" data-i="${i}" aria-label="${esc(t.del)}">✕</button></span>`).join("")}</div>` : `<span class="sethint">${esc(t.empty)}</span>`}
      <button class="btn ghost" data-k="fpo-row" data-opt="${key}" data-i="-1">${esc(t.add)}</button>`);
  };

  const STYLE = `<style>
  .setview .calpick { max-height:none; width:100%; grid-template-columns:repeat(auto-fill, minmax(min(240px, 100%), 1fr)); }
  .setview .calpick label { background:var(--soft); }
  .setview .calpick input { width:20px; height:20px; margin:0; flex:none; accent-color:var(--accent); }
  .setview .setcard[data-opt] input[type=text], .setview .setcard[data-opt] select { box-sizing:border-box; width:100%; max-width:460px; min-height:44px; font:inherit; font-size:16px; padding:9px 12px; border-radius:12px; border:1.5px solid var(--line); background:var(--bg); color:var(--ink); }
  .setview .setcard[data-opt] input[type=color] { width:64px; height:44px; padding:4px; border-radius:12px; border:1.5px solid var(--line); background:var(--bg); }
  .fpo-f { display:flex; flex-direction:column; gap:6px; width:100%; font-size:14px; font-weight:600; color:var(--ink2); }
  .setview .setchip .fpo-edit { display:inline-flex; gap:6px; width:auto; height:auto; min-height:28px; background:none; color:var(--ink); font-size:14px; }
  .fpo-err { margin:0; color:#b0413e; font-weight:600; font-size:15px; }
  .dark .fpo-err { color:#ff9c96; }
  </style>`;
  const page = (card, inner) => `${STYLE}<p class="sethint">${esc(T(card).all)}</p>${card._fpoErr ? `<p class="fpo-err" role="alert">${esc(card._fpoErr)}</p>` : ""}${inner}`;

  // ---------- Reiter ----------
  const tabKarte = (card) => {
    const t = T(card), c = card._config;
    return page(card, [
      box(card, ["sprache"], t.sprache, seg("sprache", String(c.sprache || "auto").toLowerCase(), [["auto", t.ha], ["de", "Deutsch"], ["en", "English"]])),
      box(card, ["dunkel"], t.dunkel, seg("dunkel", String(c.dunkel || "auto").toLowerCase(), [["auto", t.ha], ["sonne", t.sonne], ["hell", t.hell], ["dunkel", t.dark]]), t.dunkelHint),
      onOff(card, "kompakt", t.kompakt),
      onOff(card, "kinderansicht", t.kinderansicht, t.kinderHint),
      onOff(card, "personen_hinzufuegen", t.personen),
      box(card, ["zuhause_link", "zuhause_name"], t.zuhause, field(t.link, text("zuhause_link", c.zuhause_link || "")) + field(t.label, text("zuhause_name", c.zuhause_name || "", 'maxlength="30"'))),
    ].join(""));
  };
  const familie = (card) => { const f = card._config.familie || {}; return { name: f.name || "Familie", farbe: HEX.test(f.farbe || "") ? f.farbe : "#1971c2", kalender: Array.isArray(f.kalender) ? f.kalender.map(String) : [] }; };
  const tabDaten = (card) => {
    const t = T(card), c = card._config, f = familie(card), h = card._hass;
    const c0 = c.aussentemperatur;
    const aussen = `<option value="" ${!c0 && c0 !== false ? "selected" : ""}>${esc(t.auto)}</option><option value="false" ${c0 === false ? "selected" : ""}>${esc(t.aussenOff)}</option>`;
    const istBring = (s) => (h.entities?.[s.entity_id]?.platform === "bring");
    const alleTodos = Object.keys(h.states).filter((id) => id.startsWith("todo."));
    const intern = new Set([card._bildListe(), card._findByName("todo", c.countdowns), ...c.personen.map((p) => card._findByName("todo", p.aufgaben ?? p.aemtli))]);
    return page(card, [
      box(card, ["familie"], t.familie, field(t.name, text("familie.name", f.name, 'maxlength="30"')) + field(t.farbe, `<input type="color" data-k="fpo-text" data-opt="familie.farbe" value="${esc(f.farbe)}">`) + checks(card, "familie.kalender", "calendar", f.kalender)),
      box(card, ["geburtstage"], t.geburtstage, checks(card, "geburtstage", "calendar", c.geburtstage)),
      byName(card, "essensplan", "calendar", t.essensplan, t.listHint),
      byName(card, "countdowns", "todo", t.countdowns, t.listHint),
      box(card, ["bring"], t.bring, alleTodos.length ? checks(card, "bring", "todo", c.bring, (s) => istBring(s) || !intern.has(s.entity_id)) : `<p class="sethint">${esc(t.noEnt)}</p>`, t.bringHint),
      select(card, "wetter", "weather", t.wetter, t.none),
      select(card, "aussentemperatur", "sensor", t.aussen, null, (s) => s.attributes.device_class === "temperature", aussen),
      select(card, "abfall", "sensor", t.abfall, t.none, (s) => Array.isArray(s.attributes.termine)),
      select(card, "notiz", "input_text", t.notiz, t.none),
      byName(card, "bilderliste", "todo", t.bilderliste, t.bilderHint),
      localListe() ? `<button class="btn ghost setadd" data-k="fpo-listreset">${esc(t.bilderliste)}: ${esc(t.reset)}</button>` : "",
    ].join(""));
  };
  const tabFerien = (card) => {
    const t = T(card), c = card._config, on = new Set(JSON.parse(norm(card, "feiertage", c.feiertage)));
    return page(card, [
      rows(card, "schulferien", t.schulferien),
      box(card, ["schulferien_kalender"], t.schulferienKal, checks(card, "schulferien_kalender", "calendar", c.schulferien_kalender)),
      box(card, ["feiertage"], t.feiertage, `<div class="calpick">${Card.feiertage.map(([k, n]) => `<label><input type="checkbox" data-k="fpo-check" data-opt="feiertage" value="${k}" ${on.has(k) ? "checked" : ""}><span>${esc(n)}</span></label>`).join("")}</div>`),
      rows(card, "eigene_feiertage", t.eigene),
    ].join(""));
  };
  P.patch("_extraSettingsTabs", (orig) => function () {
    const t = T(this);
    return [...orig.call(this),
      { id: "fpo-karte", icon: "🧩", name: esc(t.tabKarte), body: () => tabKarte(this) },
      { id: "fpo-daten", icon: "📅", name: esc(t.tabDaten), body: () => tabDaten(this) },
      { id: "fpo-ferien", icon: "🏖️", name: esc(t.tabFerien), body: () => tabFerien(this) }];
  });

  // ---------- «bilderliste» pro Gerät ----------
  const LS = "fp-bilderliste";
  const localListe = () => { try { return localStorage.getItem(LS) || ""; } catch { return ""; } };
  const setListe = (card, v) => {
    try { if (v && v !== card._cfgBase.bilderliste) localStorage.setItem(LS, v); else localStorage.removeItem(LS); } catch { /* ohne Speicher nicht änderbar */ }
    card._fpoErr = "";
    card._applyConfig();
    card._syncPersons();
    card._loadTodos();
    card._renderKid();
    card._render();
  };

  // ---------- Dialog für Ferien und eigene Feiertage ----------
  const openRow = (card, key, i) => {
    const t = T(card), ferien = key === "schulferien";
    const list = (Array.isArray(card._config[key]) ? card._config[key] : []).slice();
    const cur = i >= 0 ? list[i] || {} : {};
    const $ = (id) => card.shadowRoot.querySelector(`#modal #${id}`);
    card._mh = {
      "fpo-save": () => {
        const a = $("fpo-a").value, b = ferien ? $("fpo-b").value : a, name = $("fpo-n").value.trim() || (ferien ? t.ferien : t.feiertag);
        const err = !isDate(a) || !isDate(b) ? t.dateErr : b < a ? t.orderErr : "";
        if (err) { card.shadowRoot.querySelector("#modal .flash").textContent = err; return; }
        const entry = ferien ? { von: a, bis: b, name } : { datum: a, name };
        if (i >= 0) list[i] = entry; else list.push(entry);
        const at = ferien ? "von" : "datum";
        list.sort((x, y) => String(x?.[at]).localeCompare(String(y?.[at])));
        card._modal("");
        set(card, { [key]: list });
      },
    };
    const date = (id, label, v) => `<label class="kw">${esc(label)}<input id="${id}" type="date" value="${esc(isDate(v) ? v : "")}"></label>`;
    card._modal(`<div class="dlg-h"><h2>${esc(i >= 0 ? t.edit : t.create)}</h2></div>
      <div class="dlg-b"><label class="kw">${esc(t.name)}<input id="fpo-n" type="text" maxlength="60" autofocus value="${esc(cur.name || "")}"></label>
        ${ferien ? date("fpo-a", t.from, cur.von) + date("fpo-b", t.to, cur.bis) : date("fpo-a", t.date, cur.datum)}<div class="flash"></div></div>
      <div class="dlg-f"><span class="sp"></span><button class="btn ghost" data-m="close">${esc(t.cancel)}</button><button class="btn" data-m="fpo-save">${esc(t.save)}</button></div>`);
  };

  // ---------- Ereignisse ----------
  P.patch("_settingsClick", (orig) => async function (el) {
    const k = el.dataset.k || "";
    if (!k.startsWith("fpo-")) { if (k === "s-tab") this._fpoErr = ""; return orig.call(this, el); }
    const key = el.dataset.opt;
    if (k === "fpo-seg") { const v = el.dataset.v; return set(this, { [key]: v === "true" ? true : v === "false" ? false : v }); }
    if (k === "fpo-reset") return change(this, Object.fromEntries(key.split(",").map((x) => [x, undefined])));
    if (k === "fpo-listreset") return setListe(this, "");
    if (k === "fpo-row") return openRow(this, key, +el.dataset.i);
    if (k === "fpo-rowdel") return set(this, { [key]: this._config[key].filter((_, i) => i !== +el.dataset.i) });
  });

  P.patch("_settingsChange", (orig) => function (e) {
    const el = e.target, k = el?.dataset?.k || "", key = el?.dataset?.opt;
    if (this._kidOpen !== "__settings__" || !k.startsWith("fpo-")) return orig.call(this, e);
    const t = T(this);
    const fail = (msg) => { this._fpoErr = msg; this._renderKid(); };
    if (k === "fpo-check") {
      const list = [...this.shadowRoot.querySelectorAll('#kid input[data-k="fpo-check"]')].filter((i) => i.dataset.opt === key && i.checked).map((i) => i.value);
      return key === "familie.kalender" ? set(this, { familie: { ...familie(this), kalender: list } }) : set(this, { [key]: list });
    }
    if (k === "fpo-select") return set(this, { [key]: key === "aussentemperatur" ? (el.value === "false" ? false : el.value || null) : el.value });
    if (k !== "fpo-text") return;
    const v = el.value.trim();
    if (key === "bilderliste") return setListe(this, v);
    if (key === "zuhause_link" && !isLink(v)) return fail(t.linkErr);
    if (key === "familie.name") return v ? set(this, { familie: { ...familie(this), name: v } }) : fail(t.nameErr);
    if (key === "familie.farbe") return set(this, { familie: { ...familie(this), farbe: v } });
    return set(this, { [key]: v });
  });
})();
