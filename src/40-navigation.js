// Familienplaner Plus – Blättern zwischen Tagen/Wochen/Monaten.
// 1. Pfeile ‹ › neben «Heute» (upstream kennt data-act="prev"/"next" bereits, zeigt aber keine Knöpfe).
// 2. Wischen: upstream wertet Pointer-Ereignisse aus. Am Touchscreen bricht der Browser diese oft mit
//    pointercancel ab, sobald er die Geste selbst übernehmen will – der Wisch kam nie an (im Browsertest
//    mit echten Touch-Ereignissen nachgestellt). Zusätzlich erkennen wir Wischen über touchstart/touchend,
//    die nicht abgebrochen werden. Hat upstream schon geblättert, tun wir nichts (kein Doppelschritt).
// 3. upstream setzt nach einem Wisch this._swiped, damit der Wisch nicht als Tippen zählt. Am Touchscreen
//    folgt aber kein click – der Merker blieb stehen und verschluckte das nächste echte Tippen.
//    Wir setzen ihn kurz nach dem Wisch zurück.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;

  const TXT = { de: { prev: "Zurück", next: "Weiter" }, en: { prev: "Back", next: "Next" } };
  const lang = (card) => (P.ui?.lang ? P.ui.lang(card) : "de");

  const STYLE = `
  .pager .fpp-arr { width:40px; height:36px; padding:0; border-radius:10px; border:1px solid var(--line); font-size:24px; font-weight:600; line-height:1; color:var(--ink); display:inline-grid; place-items:center; }
  .pager .fpp-arr:disabled { opacity:.3; }
  .pager .fpp-arr:active:not(:disabled) { transform:scale(.94); }
  .pager { gap:6px; }
  `;

  // Pfeile um den Upstream-Knopf «Heute» legen. Fehlt der Anker, bleibt die Kopfzeile unverändert (Test prüft ihn).
  const PAGER_RE = /(<div class="pager">\s*)(<button class="today" data-act="heute">[\s\S]*?<\/button>)(\s*<\/div>)/;
  const injectArrows = (html, t, prevDisabled) => {
    if (!PAGER_RE.test(html)) return html;
    const prev = `<button class="fpp-arr" data-act="prev" title="${t.prev}" aria-label="${t.prev}" ${prevDisabled ? "disabled" : ""}>‹</button>`;
    const next = `<button class="fpp-arr" data-act="next" title="${t.next}" aria-label="${t.next}">›</button>`;
    return html.replace(PAGER_RE, (m, a, today, b) => `${a}${prev}${today}${next}${b}`);
  };

  P.patch("_header", (orig) => function (...args) {
    const html = orig.apply(this, args);
    try {
      const root = this.shadowRoot;
      if (root && !root.getElementById("fpp-nav")) {
        const st = document.createElement("style");
        st.id = "fpp-nav";
        st.textContent = STYLE;
        root.appendChild(st);
      }
      // Vergangenes zeigt die Karte nicht: steht die Ansicht schon bei heute, geht es nicht weiter zurück
      const t0 = new Date(); t0.setHours(0, 0, 0, 0);
      const [s] = this._visibleRange();
      return injectArrows(html, TXT[lang(this)], s <= t0);
    } catch (err) { console.warn("Familienplaner Plus: Navigation", err); return html; }
  });

  // Zähler statt Zeitstempel: hat die Karte seit Beginn des Wischs schon geblättert (upstream oder Pfeil)?
  P.patch("_go", (orig) => function (...args) {
    if (this._fppBusy) return;
    this._fppGoCount = (this._fppGoCount || 0) + 1;
    return orig.apply(this, args);
  });

  const resetSwiped = (card) => {
    clearTimeout(card._fppSwipeT);
    card._fppSwipeT = setTimeout(() => { card._swiped = false; }, 400);
  };

  // Gleiche Schwellen wie upstream: mindestens 70 px, deutlich mehr waagrecht als senkrecht, unter 0,9 s
  const isSwipe = (dx, dy, dt) => Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) && dt < 900;

  P.patch("_bindSwipe", (orig) => function (root, ...rest) {
    const r = orig.call(this, root, ...rest);
    // nach dem Upstream-Handler registriert: läuft danach, sieht also den frisch gesetzten Merker
    root.addEventListener("pointerup", () => { if (this._swiped) resetSwiped(this); });
    let st = null;
    root.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      st = e.touches.length === 1 && e.target.closest?.(".main") && !e.target.closest("input,textarea,select") ? { x: t.clientX, y: t.clientY, t: Date.now(), go: this._fppGoCount || 0 } : null;
    }, { passive: true });
    root.addEventListener("touchcancel", () => { st = null; }, { passive: true });
    root.addEventListener("touchend", (e) => {
      if (!st) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - st.x, dy = t.clientY - st.y, dt = Date.now() - st.t;
      const go0 = st.go;
      st = null;
      if (!isSwipe(dx, dy, dt)) return;
      if ((this._fppGoCount || 0) !== go0) return; // upstream hat diesen Wisch schon erkannt
      this._swiped = true; // ein evtl. folgender click soll nicht als Tippen zählen
      this._go(dx < 0 ? 1 : -1);
      resetSwiped(this);
    }, { passive: true });
    return r;
  });

  P.nav = { injectArrows, PAGER_RE, isSwipe };
})();
