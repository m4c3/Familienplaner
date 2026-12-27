// Familienplaner Plus – Kern der Erweiterungen.
// Erweiterungen hängen sich an die Klasse der Basis-Karte (dist/familienplaner-card.js).
// Jede Methode der Basis, die wir überschreiben oder aufrufen, muss in BASE_CONTRACT stehen – der Vertragstest
// (tests/contract.test.mjs) schlägt fehl, wenn die Basis sie umbenennt oder entfernt.
(() => {
  const meta = globalThis.__FP_PLUS_META__ || { version: "dev", base: "?" };
  const TAG = "familienplaner-card";

  // Methoden der Basis, auf die sich die Erweiterungen verlassen
  const BASE_CONTRACT = ["_headerExtraButtons", "_draw", "_click", "_openEvent", "_modal", "_modalClick", "_refreshCalendars", "_calInvalidate", "_cals", "_loadTodo",
    "_cardOverrides", "_extraSettingsTabs", "_settingsClick", "_settingsChange", "_applyConfig", "_syncPersons", "_loadTodos", "_bildListe", "_bringLists", "_findByName", "_entityOptions", "_entityChecks", "_renderKid"];

  const Card = customElements.get(TAG);
  if (!Card) {
    console.error("Familienplaner Plus: Basis-Karte nicht gefunden – Erweiterungen inaktiv.");
    return;
  }
  if (Card.prototype.__fpPlus) return; // bereits erweitert (Datei doppelt geladen)

  const missing = BASE_CONTRACT.filter((m) => typeof Card.prototype[m] !== "function");
  const ok = missing.length === 0;
  if (!ok) console.error("Familienplaner Plus: Basis-Methoden fehlen, Erweiterungen inaktiv:", missing.join(", "));

  // patch(name, (original) => function (...args) { … }) – ersetzt eine Methode der Basis
  const patch = (name, wrap) => {
    if (!ok) return false;
    if (!BASE_CONTRACT.includes(name)) throw new Error(`Familienplaner Plus: ${name} fehlt in BASE_CONTRACT`);
    const orig = Card.prototype[name];
    Card.prototype[name] = wrap(orig);
    return true;
  };

  Object.defineProperty(Card.prototype, "__fpPlus", { value: true });
  globalThis.__FP_PLUS__ = { ...meta, active: ok, contract: BASE_CONTRACT, Card, patch };

  console.info(`%c FAMILIENPLANER PLUS %c ${meta.version} (Basis ${meta.base}) `,
    "background:#18212d;color:#fff;border-radius:4px 0 0 4px;padding:2px 4px",
    "background:#7fb8a3;color:#18212d;border-radius:0 4px 4px 0;padding:2px 4px");
})();
