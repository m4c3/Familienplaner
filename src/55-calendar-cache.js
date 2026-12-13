// Kalendercache: nur die aktuellste Anfrage darf den Cache schreiben.
// Fehler sind nicht gleichbedeutend mit einem erfolgreich geladenen leeren Kalender.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;
  const pick = (events, s, e) => events.filter(x => x.end > s && x.start < e);
  const covers = (c, s, e) => c && c.s <= s && c.e >= e;
  // _fetchCal wird auch für Zusatzkalender verwendet und behandelt Fehler als [].
  // Nur der eigentliche Kalendercache benötigt eine unterscheidbare Fehlermeldung.
  async function fetchEvents(card, id, start, end) {
    const q = "calendars/" + id + "?start=" + encodeURIComponent(start.toISOString()) + "&end=" + encodeURIComponent(end.toISOString());
    const res = await card._hass.callApi("GET", q);
    if (!Array.isArray(res)) throw new Error("Invalid calendar response");
    const result = [];
    for (const raw of res) {
      try {
        const event = card._norm(raw, id);
        if (Number.isFinite(+event.start) && Number.isFinite(+event.end)) result.push(event);
      } catch (err) { console.warn("Familienplaner Plus: invalid event", id, err); }
    }
    return result;
  }
  async function getCal(id, s, e, maxAge = 300000) {
    this._cc ||= Object.create(null);
    this._ccP ||= Object.create(null);
    const cached = this._cc[id];
    if (covers(cached, s, e) && Date.now() - cached.t < maxAge) return pick(cached.ev, s, e);
    const pending = this._ccP[id];
    if (covers(pending, s, e)) return pick(await pending.p, s, e);
    let [ws, we] = this._calWindow();
    if (cached && Date.now() - cached.t < 30 * 60000) {
      if (cached.s < ws) ws = cached.s;
      if (cached.e > we) we = cached.e;
    }
    if (s < ws) ws = s;
    if (e > we) we = e;
    const entry = { s: ws, e: we, p: null };
    // Capture the cache dictionaries: replacing them invalidates all older requests.
    const cache = this._cc, inflight = this._ccP;
    entry.p = Promise.resolve().then(() => fetchEvents(this, id, ws, we)).then(events => {
      if (this._cc === cache && this._ccP === inflight && inflight[id] === entry) {
        cache[id] = { s: ws, e: we, ev: events, t: Date.now() };
      }
      return events;
    }).catch(err => {
      console.warn("Familienplaner Plus: calendar refresh failed", id, err);
      // Keep stale events visible, but do not reset their age or cache an error.
      const last = this._cc?.[id] || this._fppLastCal?.[id] || cached;
      if (last) return last.ev;
      // Cold start can have a persisted snapshot but no in-memory cache.
      return [...new Set(Object.values(this._events || {}).flat().filter(x => x.cal === id))];
    }).finally(() => {
      if (this._ccP === inflight && inflight[id] === entry) delete inflight[id];
    });
    inflight[id] = entry;
    return pick(await entry.p, s, e);
  }
  P.patch("_getCal", () => getCal);
  P.patch("_calInvalidate", orig => function (id) {
    // Preserve last good data as failure fallback only. Never serve as a fresh cache.
    this._fppLastCal ||= Object.create(null);
    if (this._cc?.[id]) this._fppLastCal[id] = this._cc[id];
    return orig.call(this, id);
  });
  P.patch("_watchIds", orig => function (...args) {
    return [...new Set(orig.apply(this, args))];
  });
  P.calendarCache = { getCal, fetchEvents };
})();
