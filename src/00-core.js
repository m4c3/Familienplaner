// Familienplaner Plus – Kern der Erweiterungen.
// Die Upstream-Karte bleibt unverändert; Erweiterungen hängen sich an ihre Klasse.
// Jede Methode, die wir überschreiben, muss in UPSTREAM_CONTRACT stehen – der Vertragstest
// (tests/contract.test.mjs) schlägt fehl, wenn upstream sie umbenennt oder entfernt.
(() => {
  const meta = globalThis.__FP_PLUS_META__ || { version: "dev", upstream: "?" };
  const TAG = "familienplaner-card";

  // Methoden der Upstream-Klasse, auf die sich die Erweiterungen verlassen
  const UPSTREAM_CONTRACT = ["setConfig", "_header", "_alertBar", "_draw", "_click", "_bindSwipe", "_visibleRange", "_go", "_openEvent", "_modal", "_modalClick", "_render", "_refreshCalendars", "_calInvalidate", "_cals", "_norm", "_dayView", "_weekView", "_chip", "_bildFor", "_openBild", "_longPress", "_getCal", "_calWindow", "_customBilder", "_bildListe", "_watchIds", "_shopPanel", "_bringLists", "_loadTodo"];

  const Card = customElements.get(TAG);
  if (!Card) {
    console.error("Familienplaner Plus: Upstream-Karte nicht gefunden – Erweiterungen inaktiv.");
    return;
  }
  if (Card.prototype.__fpPlus) return; // bereits erweitert (Datei doppelt geladen)

  const missing = UPSTREAM_CONTRACT.filter((m) => typeof Card.prototype[m] !== "function");
  const ok = missing.length === 0;
  if (!ok) console.error("Familienplaner Plus: Upstream-Methoden fehlen, Erweiterungen inaktiv:", missing.join(", "));

  // patch(name, (original) => function (...args) { … }) – ersetzt eine Upstream-Methode
  const patch = (name, wrap) => {
    if (!ok) return false;
    if (!UPSTREAM_CONTRACT.includes(name)) throw new Error(`Familienplaner Plus: ${name} fehlt in UPSTREAM_CONTRACT`);
    const orig = Card.prototype[name];
    Card.prototype[name] = wrap(orig);
    return true;
  };

  Object.defineProperty(Card.prototype, "__fpPlus", { value: true });
  globalThis.__FP_PLUS__ = { ...meta, active: ok, contract: UPSTREAM_CONTRACT, Card, patch };

  console.info(`%c FAMILIENPLANER PLUS %c ${meta.version} (upstream ${meta.upstream}) `,
    "background:#18212d;color:#fff;border-radius:4px 0 0 4px;padding:2px 4px",
    "background:#7fb8a3;color:#18212d;border-radius:0 4px 4px 0;padding:2px 4px");
})();
