// Familienplaner Plus – Darstellung auf Handys (bis 700 px) und runde Avatar-Kreise, immer aktiv.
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
    /* Langes Datum («Donnerstag, 24. September») und zweistellige Temperatur: upstream gibt dem Datum
       im Hochformat seine volle Textbreite, das Wetter rutscht dann darüber. Wetter zuerst, Datum bricht um. */
    .hoch .hd { grid-template-columns:minmax(0,1fr) auto; }
    :host([kompakt]) .when .al { white-space:normal; }
    /* Navigation: mit den Pfeilen passen Zeitraum, Tag/Woche/Monat und Blättern nicht in eine Zeile,
       «‹ Heute ›» rutschte allein in eine zweite. Zeile 1: Zeitraum + Blättern, Zeile 2: Ansicht in voller Breite. */
    .hoch .nav { display:grid; grid-template-columns:minmax(0,1fr) auto; grid-template-areas:"range pager" "seg seg"; gap:10px 10px; align-items:center; }
    .hoch .nav .range { grid-area:range; }
    .hoch .nav .pager { grid-area:pager; }
    .hoch .nav .seg { grid-area:seg; display:flex; }
    .hoch .nav .seg button { flex:1; text-align:center; justify-content:center; }
    /* Termine in schmalen Personenspalten: lange Wörter («Projektwoche») liefen über den Kasten hinaus
       und in den Nachbartermin. Jetzt Silbentrennung bzw. Umbruch im Wort, nichts ragt hinaus. */
    .ev { overflow:hidden; }
    .ev .tt, .ev .txt, .tev .tt { max-width:100%; overflow-wrap:anywhere; hyphens:auto; }
    /* Kacheln unter dem Kalender untereinander. Upstream will das auch, aber die spätere Regel
       «.hoch .side.tileonly» (Sterne ohne Ämtli) erzwingt wieder drei schmale Spalten. */
    .hoch .side, .hoch .side.tileonly, .hoch .side.nochores, .hoch .side.both { grid-template-columns:1fr; grid-template-rows:none; }
    /* Datumsspalte: leeres «Essen planen» nur als Symbol (Text brach als «Es-sen…» um) */
    .dcell .meal.empty span { display:none; }
    /* gilt auch mit «kompakt» (dessen Regeln sind spezifischer) */
    :host([kompakt]) .wx .homebtn { width:46px; min-width:46px; height:46px; padding:0; }
    /* Senkrecht scrollen im Tagesbereich: upstream hält Scrollgesten mit «overscroll-behavior:contain»
       in Woche (.wbody) und Monat (.vgrid) fest – richtig am Wandtablet, wo die Karte bildschirmhoch ist.
       Auf Handys wird die Karte aber so hoch wie ihr Inhalt, diese Bereiche haben nichts zu scrollen,
       und die Geste kam nie bei der Seite an: im Bereich der Tage liess sich nicht scrollen. */
    .wbody, .dbody, .vgrid, .mgrid { overscroll-behavior:auto; }
  }
  /* Avatar-Kreise: upstream zeichnet den farbigen Ring als Hintergrund des äusseren Elements und die
     Scheibe als inneres Element. Auf Handys mit krummer Pixeldichte (Pixel 9: 2,625) runden beide
     unterschiedlich, der Ring wirkt einseitig dick und oval (ausgeblendete Personen nicht: deren Filter
     erzwingt eine eigene Ebene). Hier kommen Ring und Scheibe aus einem Element: Scheibe + Schatten-Ring.
     Die Scheibe liegt absolut im Ring, damit grosse Android-Schrift (Companion-App) sie nicht streckt. */
  .av .ring { position:relative; padding:0; background:transparent !important; }
  .av .ring > img, .av .ring > .ini { position:absolute; inset:3px; width:auto; height:auto; line-height:1; overflow:hidden; box-shadow:0 0 0 3px var(--c); }
  .av.off .ring > img, .av.off .ring > .ini { box-shadow:0 0 0 3px var(--line); }
  .av.mini .ring > img, .av.mini .ring > .ini, .av.xs .ring > img, .av.xs .ring > .ini { inset:2px; box-shadow:0 0 0 2px var(--c); }
  .av.mini.off .ring > img, .av.mini.off .ring > .ini { box-shadow:0 0 0 2px var(--line); }
  /* Kinderansicht, Sternenweg: «Belohnung wählen» steht zentriert unter dem Geschenk am rechten Rand und
     wurde auf Handys abgeschnitten. Bei schmalem Brett rechtsbündig am Geschenk, lange Texte brechen um. */
  @container (max-width: 640px) {
    .wpt { left:auto; right:0; transform:none; text-align:right; white-space:normal; width:max-content; max-width:46cqw; }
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
