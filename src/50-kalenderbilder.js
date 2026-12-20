// Globaler Schalter nur für Kalenderbilder. Die gemeinsam genutzte Bilderliste,
// Personenfotos, Sternenweg und Essensbilder bleiben unverändert.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;
  const enabled = card => card._config?.kalenderbilder !== false;
  const stripLongPress = html => html.replace(/ data-lp="bild"/g, "");
  // _bildFor wird auch für Belohnungen verwendet. Nur innerhalb der synchronen
  // Kalenderdarstellung bzw. des Termindialogs unterdrücken, nicht global.
  function withoutEventImages(card, fn) {
    const before = card._fppNoEventImages;
    card._fppNoEventImages = true;
    try { return fn(); }
    finally { card._fppNoEventImages = before; }
  }
  P.patch("_bildFor", orig => function (...args) {
    return this._fppNoEventImages ? null : orig.apply(this, args);
  });
  P.patch("_chip", orig => function (event, color, opts) {
    if (enabled(this)) return orig.call(this, event, color, opts);
    return stripLongPress(orig.call(this, event, color, { ...opts, pic: false }));
  });
  P.patch("_dayView", orig => function (...args) {
    if (enabled(this)) return orig.apply(this, args);
    return stripLongPress(withoutEventImages(this, () => orig.apply(this, args)));
  });
  P.patch("_openEvent", orig => function (...args) {
    if (this._fppBusy) return;
    if (enabled(this)) return orig.apply(this, args);
    const result = withoutEventImages(this, () => orig.apply(this, args));
    this.shadowRoot?.querySelector('#modal [data-m="bild"]')?.remove();
    if (this._mh) delete this._mh.bild;
    return result;
  });
  P.patch("_openBild", orig => function (...args) {
    if (enabled(this) && !this._fppBusy) return orig.apply(this, args);
  });
  P.patch("_longPress", orig => function (el) {
    if (el?.dataset?.lp === "bild" && (!enabled(this) || this._fppBusy)) {
      this._lpFired = false;
      return;
    }
    return orig.call(this, el);
  });
  P.kalenderbilder = { enabled, stripLongPress };
})();
