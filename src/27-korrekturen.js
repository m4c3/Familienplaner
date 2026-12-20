// Familienplaner Plus – kleine Korrekturen an Fehlern des Originals, immer aktiv.
// Dunkles Design der Vollbild-Ansichten (Essen, Kinderansicht): upstream setzt dort alle Farben neu,
// vergisst aber --accent. Hauptknöpfe («✨ Woche füllen») waren dunkel auf dunklem Grund (Kontrast ~1:1).
// Familienband der Woche: die Datumszelle reicht über Band und Personenzeile, das Grid verteilt ihre
// Höhe auf beide Zeilen und das Band (flex-wrap, stretch) zieht die Familientermine auf diese Höhe.
// Band nur so hoch wie nötig, Rest an die Personenzeile, Termine nicht strecken.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;

  const STYLE = `
  .kidview.dark { --accent:#eef2f6; }
  .wrow:has(> .band) { grid-template-rows:auto 1fr; }
  .band { align-content:flex-start; align-items:flex-start; }
  `;

  P.patch("_draw", (orig) => function (...args) {
    const r = orig.apply(this, args);
    try {
      const root = this.shadowRoot;
      if (root && !root.getElementById("fpp-korr")) {
        const st = document.createElement("style");
        st.id = "fpp-korr";
        st.textContent = STYLE;
        root.appendChild(st);
      }
    } catch (err) { console.warn("Familienplaner Plus: Korrekturen", err); }
    return r;
  });
})();
