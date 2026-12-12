// Familienplaner Plus – kompakte Darstellung («kompakt: true» in der Karten-Konfiguration).
// Ohne die Option bleibt alles wie upstream. Umgesetzt über ein Attribut am Karten-Element
// (:host([kompakt])), das upstream nie anfasst, plus eigene Styles; dazu wandert der Abfall-Hinweis
// als kleines Schild unter das Datum in der Kopfzeile.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;

  const STYLE = `
  /* Kopfzeile: kleinere Uhr, Wetter ohne Heute/Morgen-Details (stehen ohnehin an jedem Tag), flachere Knöpfe */
  :host([kompakt]) .hd { padding:10px 20px 6px; gap:12px; }
  :host([kompakt]) .clock { font-size:34px; }
  :host([kompakt]) .date { font-size:14px; margin-top:2px; }
  :host([kompakt]) .range { font-size:17px; min-width:0; }
  :host([kompakt]) .wxi { --mdc-icon-size:40px; }
  :host([kompakt]) .wxt .t { font-size:34px; }
  :host([kompakt]) .wxt .cond { font-size:12px; }
  :host([kompakt]) .wxd { display:none; }
  :host([kompakt]) .homebtn { width:auto; min-width:56px; height:52px; padding:0 10px; border-radius:16px; gap:3px; }
  :host([kompakt]) .homebtn ha-icon { --mdc-icon-size:24px; }
  :host([kompakt]) .homebtn span { font-size:11px; }

  /* Abfall-Hinweis als kleines Schild unter dem Datum */
  :host([kompakt]) .when .alerts { padding:6px 0 0; gap:6px; }
  :host([kompakt]) .when .al { font-size:13px; padding:3px 10px 3px 8px; gap:5px; border-radius:999px; box-shadow:none; white-space:nowrap; }
  :host([kompakt]) .when .al > ha-icon, :host([kompakt]) .when .al .abt ha-icon { --mdc-icon-size:16px; }
  :host([kompakt]) .when .al .abt { margin-left:0; gap:3px; }

  /* Termine einzeilig: «15:00 Kino» */
  :host([kompakt]) .ev, :host([kompakt]) .ev.bg { flex-direction:row; align-items:center; gap:6px; min-height:0; padding:6px 10px; font-size:14px; }
  :host([kompakt]) .ev .tm { font-size:12.5px; }
  :host([kompakt]) .ev .tt { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
  :host([kompakt]) .ev .txt { flex-direction:row; align-items:center; gap:6px; }
  :host([kompakt]) .ev.bg .tt { padding-right:0; }
  :host([kompakt]) .ev .pic { width:22px; height:22px; font-size:15px; border-radius:6px; }
  :host([kompakt]) .ev .bgimg { width:28% !important; }
  :host([kompakt]) .pcell { gap:4px; padding:5px 4px; }
  :host([kompakt]) .band { padding:5px 6px 0; }
  :host([kompakt]) .wrow { min-height:56px; }
  /* Handy: Spalten zu schmal für eine Zeile – Uhrzeit über dem Titel, aber eng */
  @media (max-width: 700px) {
    :host([kompakt]) .ev, :host([kompakt]) .ev.bg { flex-direction:column; align-items:flex-start; gap:0; padding:4px 6px; font-size:12px; }
    :host([kompakt]) .ev .txt { flex-direction:column; align-items:flex-start; gap:0; }
    :host([kompakt]) .ev .tm { font-size:11px; }
    :host([kompakt]) .ev .tt { white-space:normal; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  }
  `;

  const on = (card) => !!card._config?.kompakt;
  const apply = (card) => {
    card.toggleAttribute("kompakt", on(card));
    const root = card.shadowRoot;
    if (on(card) && root && !root.getElementById("fpp-kompakt")) {
      const st = document.createElement("style");
      st.id = "fpp-kompakt";
      st.textContent = STYLE;
      root.appendChild(st);
    }
  };

  // Abfall-Hinweis aus der Zeile unter der Kopfzeile unter das Datum verschieben
  const DATE_RE = /(<div class="date">[\s\S]*?<\/div>)/;
  const moveAlerts = (html, alerts) => {
    if (!alerts || !html.endsWith(alerts) || !DATE_RE.test(html)) return html;
    return html.slice(0, html.length - alerts.length).replace(DATE_RE, (m) => m + alerts);
  };

  // Nach upstream _draw: beim ersten Zeichnen ersetzt upstream den ganzen Shadow-Root-Inhalt
  P.patch("_draw", (orig) => function (...args) {
    const r = orig.apply(this, args);
    try { apply(this); } catch (err) { console.warn("Familienplaner Plus: kompakt", err); }
    return r;
  });

  P.patch("_header", (orig) => function (...args) {
    const html = orig.apply(this, args);
    if (!on(this)) return html;
    try { return moveAlerts(html.trimEnd(), this._alertBar().trim()); } catch (err) { console.warn("Familienplaner Plus: kompakt", err); return html; }
  });

  P.kompakt = { STYLE, moveAlerts };
})();
