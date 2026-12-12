// Familienplaner Plus – schmale Bildschirme (Handys bis 700 px), immer aktiv.
// Mit dem zusätzlichen Knopf «Termin» wurde die Kopfzeile auf Handys (z. B. Pixel 9, ~412 px)
// breiter als der Bildschirm: die ganze Karte rutschte seitlich. Hier: Knöpfe nur mit Symbol,
// Wetter ohne Beschreibung, und nichts darf breiter als die Karte werden.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;

  const STYLE = `
  @media (max-width: 700px) {
    .fp { max-width:100%; overflow-x:hidden; }
    .hd { min-width:0; }
    .hd > * { min-width:0; }
    .wx { gap:6px; flex-wrap:nowrap; justify-content:flex-end; }
    .wxbox { gap:6px; margin-right:0; }
    .wxt .cond { display:none; }
    .homebtn, .homebtn.wide { width:46px; min-width:46px; height:46px; padding:0; border-radius:14px; flex:none; }
    .homebtn span { display:none; }
    .homebtn ha-icon { --mdc-icon-size:26px; }
    .wx .homebtn + .homebtn { margin-left:0; }
    /* gilt auch mit «kompakt» (dessen Regeln sind spezifischer) */
    :host([kompakt]) .wx .homebtn { width:46px; min-width:46px; height:46px; padding:0; }
  }
  @media (max-width: 380px) {
    .wxbox { display:none; }
  }
  `;

  P.patch("_draw", (orig) => function (...args) {
    const r = orig.apply(this, args);
    try {
      const root = this.shadowRoot;
      if (root && !root.getElementById("fpp-mobil")) {
        const st = document.createElement("style");
        st.id = "fpp-mobil";
        st.textContent = STYLE;
        root.appendChild(st);
      }
    } catch (err) { console.warn("Familienplaner Plus: mobil", err); }
    return r;
  });

  P.mobil = { STYLE };
})();
