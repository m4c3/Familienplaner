// Familienplaner Plus – Termin durch Antippen einer freien Stelle anlegen.
// Woche: freie Fläche in der Spalte einer Person (bzw. im Familienband) → «Neuer Termin» für diese
// Person und diesen Tag. Die Datumszelle links → Familientermin an diesem Tag (das Familienband gibt
// es upstream nur an Tagen mit Familienterminen oder Feiertag). Tag: zusätzlich die angetippte Uhrzeit (auf die halbe Stunde gerundet).
// Ohne beschreibbaren Kalender passiert nichts (wie upstream). Termine selbst bleiben antippbar:
// upstream sucht das nächste [data-act], ein Termin liegt innerhalb der Zelle und gewinnt.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active || !P.events || !P.ui?.openForm) return;
  const E = P.events;

  const slot = (key, day, extra = "") => ` data-act="fpp-slot" data-fpp-key="${key}" data-fpp-day="${day}"${extra}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // Woche: Zeilen der Reihe nach = Tage ab Beginn des sichtbaren Bereichs; pcell der Reihe nach = Personen
  const markWeek = (html, start, famColor) => {
    // Familienfarbe ans Band (für den Hover-Ton), nur harmlose Zeichen
    const c = /^[#\w(),.% -]+$/.test(famColor || "") ? `;--c:${famColor}` : "";
    const parts = html.split('<div class="wrow ');
    return parts.map((row, k) => {
      if (!k) return row;
      const day = E.ymd(addDays(start, k - 1));
      let i = 0;
      row = row.replace('<div class="dcell"', (m) => `${m}${slot("tag", day)}`);
      row = row.replace(/<div class="pcell( hid)?"/g, (m, hid) => (hid ? (i++, m) : `${m}${slot("p" + i++, day)}`));
      return row.replace('<div class="band" style="grid-column:2 / -1"', (m) => `${m.slice(0, -1)}${c}"${slot("familie", day)}`);
    }).join('<div class="wrow ');
  };

  // Tag: Spalten = Familie (falls Kalender) + sichtbare Personen, wie upstream (colsDef)
  const markDay = (html, day, keys) => {
    const h0 = +(/<div class="hr"[^>]*><span>(\d+):00</.exec(html) || [])[1];
    if (!Number.isFinite(h0)) return html;
    const n = html.split('<div class="tcol"').length - 1;
    if (n !== keys.length) return html; // upstream anders aufgebaut → lieber nichts markieren
    let i = 0;
    return html.replace(/<div class="tcol"/g, (m) => `${m}${slot(keys[i++], day, ` data-fpp-h0="${h0}"`)}`);
  };

  P.patch("_weekView", (orig) => function (...args) {
    const html = orig.apply(this, args);
    try { return markWeek(html, this._visibleRange()[0], this._config.familie?.farbe); } catch (e) { return html; }
  });

  P.patch("_dayView", (orig) => function (...args) {
    const html = orig.apply(this, args);
    try {
      const c = this._config;
      const keys = [...(this._cals(c.familie.kalender).length ? ["familie"] : []), ...c.personen.map((p, i) => (this._hidden.has(p.name) ? null : "p" + i)).filter(Boolean)];
      return markDay(html, E.ymd(this._anchor), keys);
    } catch (e) { return html; }
  });

  P.patch("_click", (orig) => function (e) {
    const el = e?.target?.closest?.("[data-act]");
    if (!el || el.dataset.act !== "fpp-slot") return orig.call(this, e);
    if (this._lpFired || this._swiped) return orig.call(this, e);
    const targets = E.targets(this);
    let key = el.dataset.fppKey;
    // Datumszelle: Familie, falls beschreibbar, sonst wie «+ Termin» (zuletzt gewählt)
    if (key === "tag") key = targets.some((t) => t.key === "familie") ? "familie" : undefined;
    else if (!targets.some((t) => t.key === key)) return; // nicht beschreibbar
    if (!targets.length) return;
    const [y, mo, d] = el.dataset.fppDay.split("-").map(Number);
    let at;
    if (el.dataset.fppH0 != null && e.clientY != null) {
      const top = el.getBoundingClientRect().top;
      at = Math.min(23.5, Math.max(0, Math.floor(((e.clientY - top) / 60 + +el.dataset.fppH0) * 2) / 2));
    }
    return P.ui.openForm(this, null, null, new Date(y, mo - 1, d), { key, at });
  });

  const STYLE = `
  [data-act="fpp-slot"] { cursor:pointer; }
  @media (hover:hover) { .pcell[data-act="fpp-slot"]:hover, .dcell[data-act="fpp-slot"]:hover, .band[data-act="fpp-slot"]:hover, .tcol[data-act="fpp-slot"]:hover { background-color:color-mix(in srgb, var(--c) 6%, transparent); } }
  `;
  P.patch("_draw", (orig) => function (...args) {
    const r = orig.apply(this, args);
    try {
      const root = this.shadowRoot;
      if (root && !root.getElementById("fpp-antippen")) {
        const st = document.createElement("style");
        st.id = "fpp-antippen";
        st.textContent = STYLE;
        root.appendChild(st);
      }
    } catch (err) { /* nur Optik */ }
    return r;
  });

  P.antippen = { markWeek, markDay };
})();
