// Familienplaner Plus – Termine: reine Logik ohne DOM (in tests/events.test.mjs getestet).
// Kalender werden nur über die HA-WebSocket-API geschrieben; was eine Entität kann, meldet sie
// selbst in supported_features (CalendarEntityFeature).
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P) return;

  const FEAT = { CREATE: 1, DELETE: 2, UPDATE: 4 };
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const parseYmd = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const at = (dateStr, timeStr) => { const d = parseYmd(dateStr); const [h, m] = String(timeStr).split(":").map(Number); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); };
  // Lokale Zeit mit Offset, z. B. 2026-07-01T10:00:00+02:00 (wie _isoLocal der Basis)
  const isoLocal = (d) => {
    const o = -d.getTimezoneOffset();
    return `${ymd(d)}T${hm(d)}:00${o >= 0 ? "+" : "-"}${pad(Math.floor(Math.abs(o) / 60))}:${pad(Math.abs(o) % 60)}`;
  };
  const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s)) && !isNaN(parseYmd(s)) && ymd(parseYmd(s)) === s;
  const validTime = (s) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(s));

  // Match wall-clock input to every possible instant in the browser's display zone.
  function timeCandidates(date, time) {
    if (!validDate(date) || !validTime(time)) return [];
    const local = at(date, time);
    if (ymd(local) !== date || hm(local) !== time) return [];
    const offsets = new Set([-48, -24, 0, 24, 48].map(h => new Date(+local + h * 3600000).getTimezoneOffset()));
    return [...offsets].map(offset => new Date(+local + (offset - local.getTimezoneOffset()) * 60000))
      .filter(x => ymd(x) === date && hm(x) === time).sort((a,b) => a-b);
  }
  function resolveTime(date, time, choice) {
    const candidates = timeCandidates(date, time);
    if (!candidates.length) return { error: "errTime" };
    if (candidates.length === 1) return { value: candidates[0] };
    const value = candidates.find(x => isoLocal(x) === choice);
    return value ? { value } : { error: "errAmbiguous" };
  }

  const features = (hass, id) => Number(hass?.states?.[id]?.attributes?.supported_features) || 0;
  const can = (hass, id, f) => (features(hass, id) & f) === f;

  // Ziele für neue Termine: Familie und Personen mit mindestens einem Kalender, der Anlegen erlaubt.
  // card: Basis-Karte (nutzt _config, _hass, _cals). Schlüssel wie in der Basis: "familie", "p0", "p1", …
  function targets(card) {
    const c = card._config, hass = card._hass;
    const name = (id) => hass.states[id]?.attributes?.friendly_name || id;
    const list = [];
    const add = (key, who, fam) => {
      if (!who) return;
      const cals = card._cals(who.kalender).filter((id) => can(hass, id, FEAT.CREATE)).map((id) => ({ id, name: name(id) }));
      if (cals.length) list.push({ key, name: who.name, farbe: who.farbe, fam, cals });
    };
    add("familie", c.familie, true);
    c.personen.forEach((p, i) => add("p" + i, p, false));
    return list;
  }

  // Formularwerte für einen neuen Termin. at = angetippte Uhrzeit in Stunden (z. B. 14.5), sonst:
  // an einem anderen Tag 9–10 Uhr, heute ab der nächsten vollen Stunde.
  function defaults(now, day, at) {
    const base = day && at != null
      ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(at), Math.round((at % 1) * 60))
      : day && ymd(day) !== ymd(now)
        ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9)
        : new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1);
    const end = new Date(base.getTime() + 3600000);
    return { title: "", allDay: false, date: ymd(base), dateEnd: ymd(end), from: hm(base), to: hm(end), location: "", description: "" };
  }

  // Formularwerte aus einem von der Basis normalisierten Termin (start/end als Date, Ende exklusiv)
  function fromEvent(e) {
    if (e.allDay) {
      const last = addDays(e.end, -1);
      return { title: e.title || "", allDay: true, date: ymd(e.start), dateEnd: ymd(last < e.start ? e.start : last), from: "09:00", to: "10:00", location: e.location || "", description: e.description || "" };
    }
    return { title: e.title || "", allDay: false, date: ymd(e.start), dateEnd: ymd(e.end), from: hm(e.start), to: hm(e.end), location: e.location || "", description: e.description || "" };
  }

  // Formular → HA-Ereignis. Liefert { event } oder { error: Schlüssel für T() }.
  // forUpdate: leere Felder als "" mitschicken, damit gelöschter Ort/Notiz auch im Kalender verschwindet.
  function buildEvent(f, forUpdate = false) {
    const title = String(f.title || "").trim();
    if (!title) return { error: "errTitle" };
    if (!validDate(f.date) || (f.dateEnd != null && !validDate(f.dateEnd))) return { error: "errDate" };
    let dtstart, dtend;
    if (f.allDay) {
      const endDay = f.dateEnd && validDate(f.dateEnd) ? f.dateEnd : f.date;
      if (parseYmd(endDay) < parseYmd(f.date)) return { error: "errEnd" };
      dtstart = f.date;
      dtend = ymd(addDays(parseYmd(endDay), 1)); // Ende exklusiv
    } else {
      if (!validTime(f.from) || !validTime(f.to)) return { error: "errTime" };
      const endDay = f.dateEnd && validDate(f.dateEnd) ? f.dateEnd : f.date;
      const start = resolveTime(f.date, f.from, f.fromChoice), end = resolveTime(endDay, f.to, f.toChoice);
      if (start.error || end.error) return { error: start.error || end.error };
      const s = start.value, e = end.value;
      if (!(e > s)) return { error: "errEnd" };
      dtstart = isoLocal(s);
      dtend = isoLocal(e);
    }
    const event = { summary: title, dtstart, dtend };
    const loc = String(f.location || "").trim(), desc = String(f.description || "").trim();
    if (loc || forUpdate) event.location = loc;
    if (desc || forUpdate) event.description = desc;
    return { event };
  }

  // Welche WebSocket-Aufrufe sind nötig?  orig: bestehender Termin (uid, rid, cal) oder null.
  // Verschieben in einen anderen Kalender = neu anlegen + im alten löschen.
  // future: bei Serienterminen «dieser und alle folgenden» (HA: recurrence_range THISANDFUTURE).
  // Ob die Integration das umsetzt, meldet sie nicht; sie lehnt es höchstens mit einem Fehler ab.
  const ridOf = (orig, future) => orig.rid ? { recurrence_id: orig.rid, ...(future ? { recurrence_range: "THISANDFUTURE" } : {}) } : {};
  function planSave(orig, targetCal, event, future = false) {
    if (!orig) return [{ type: "calendar/event/create", entity_id: targetCal, event }];
    if (orig.cal === targetCal) return [{ type: "calendar/event/update", entity_id: targetCal, uid: orig.uid, ...ridOf(orig, future), event }];
    return [
      { type: "calendar/event/create", entity_id: targetCal, event },
      { type: "calendar/event/delete", entity_id: orig.cal, uid: orig.uid, ...ridOf(orig, false) },
    ];
  }
  function planDelete(orig, future = false) {
    return [{ type: "calendar/event/delete", entity_id: orig.cal, uid: orig.uid, ...ridOf(orig, future) }];
  }

  // Fehler von hass.callWS → Schlüssel für einen verständlichen Text und technisches Detail.
  // HA-Kalender melden: not_found (Entität fehlt), not_supported, invalid_format, failed
  // (HomeAssistantError der Integration, Text von ihr); dazu Verbindungsabbruch (Code 3) und timeout.
  function errorInfo(err) {
    const code = err && typeof err === "object" ? err.code : err;
    const detail = String((err && typeof err === "object" ? err.message : "") || (typeof err === "string" ? err : "") || "").trim();
    let key = "errUnknown";
    if (code === 3 || code === "connection_lost" || /connection lost/i.test(detail)) key = "errConnection";
    else if (code === "timeout") key = "errTimeout";
    else if (code === "not_supported") key = "errNotSupported";
    else if (code === "not_found") key = "errNoCalendar";
    else if (code === "invalid_format") key = "errInvalid";
    else if (code === "unauthorized") key = "errUnauthorized";
    else if (/not found|no such|does not exist|nicht gefunden|404/i.test(detail)) key = "errGone";
    else if (code === "failed" || code === "home_assistant_error" || detail) key = "errRejected";
    const technical = key === "errConnection" || key === "errTimeout" ? "" : detail;
    return { key, detail: technical, refresh: key === "errGone" };
  }

  // Was darf mit einem bestehenden Termin gemacht werden?
  function permissions(hass, e) {
    const ok = !!e?.uid;
    return {
      edit: ok && can(hass, e.cal, FEAT.UPDATE),
      del: ok && can(hass, e.cal, FEAT.DELETE),
      move: ok && !e.rid && can(hass, e.cal, FEAT.DELETE), // Serientermine nicht verschieben
    };
  }

  P.events = { FEAT, can, features, targets, defaults, fromEvent, buildEvent, planSave, planDelete, errorInfo, permissions, isoLocal, ymd, timeCandidates };
})();
