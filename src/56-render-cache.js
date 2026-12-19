// Reuse sorted custom image mappings for one synchronous render only.
// No persistent cache: in-place mutations and changes between renders stay visible.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;
  P.patch("_draw", orig => function (...args) {
    const previous = this._fppDrawImages;
    this._fppDrawImages = new Map();
    try { return orig.apply(this, args); }
    finally { this._fppDrawImages = previous; }
  });
  P.patch("_customBilder", orig => function (...args) {
    const cache = this._fppDrawImages;
    if (!cache) return orig.apply(this, args);
    const id = this._bildListe();
    const items = this._todos[id];
    if (!cache.has(items)) cache.set(items, orig.apply(this, args));
    return cache.get(items);
  });
})();
