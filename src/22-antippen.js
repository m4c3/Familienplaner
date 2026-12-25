// Familienplaner Plus – Termin durch Antippen einer freien Stelle anlegen.
// Woche: freie Fläche in der Spalte einer Person (bzw. im Familienband) → «Neuer Termin» für diese
// Person und diesen Tag. Die Datumszelle links → Familientermin an diesem Tag (das Familienband gibt
// es in der Basis nur an Tagen mit Familienterminen oder Feiertag). Tag: zusätzlich die angetippte Uhrzeit (auf die halbe Stunde gerundet).
// Ohne beschreibbaren Kalender passiert nichts (wie in der Basis). Termine selbst bleiben antippbar:
// die Basis sucht das nächste [data-act], ein Termin liegt innerhalb der Zelle und gewinnt.
// Die Basis markiert die freien Flächen selbst (data-act="slot", data-slot-key/-day, Tag zusätzlich -h0).
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active || !P.events || !P.ui?.openForm) return;
  const E = P.events;

  P.patch("_click", (orig) => function (e) {
    const el = e?.target?.closest?.("[data-act]");
    if (!el || el.dataset.act !== "slot") return orig.call(this, e);
    if (this._lpFired || this._swiped) return orig.call(this, e);
    const targets = E.targets(this);
    let key = el.dataset.slotKey;
    // Datumszelle: Familie, falls beschreibbar, sonst wie «+ Termin» (zuletzt gewählt)
    if (key === "tag") key = targets.some((t) => t.key === "familie") ? "familie" : undefined;
    else if (!targets.some((t) => t.key === key)) return; // nicht beschreibbar
    if (!targets.length) return;
    const [y, mo, d] = el.dataset.slotDay.split("-").map(Number);
    let at;
    if (el.dataset.slotH0 != null && e.clientY != null) {
      const top = el.getBoundingClientRect().top;
      at = Math.min(23.5, Math.max(0, Math.floor(((e.clientY - top) / 60 + +el.dataset.slotH0) * 2) / 2));
    }
    return P.ui.openForm(this, null, null, new Date(y, mo - 1, d), { key, at });
  });

  const STYLE = `
  [data-act="slot"] { cursor:pointer; }
  @media (hover:hover) { .pcell[data-act="slot"]:hover, .dcell[data-act="slot"]:hover, .band[data-act="slot"]:hover, .tcol[data-act="slot"]:hover { background-color:color-mix(in srgb, var(--c) 6%, transparent); } }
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
})();
