// Lädt eine Karten-Datei in einer minimalen Browser-Attrappe (ohne externe Abhängigkeiten).
// Genügt für Lade- und Vertragstests; Rendering wird hier nicht geprüft.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export function loadCard(file) {
  const registry = new Map();
  const store = new Map();
  const logs = { info: [], warn: [], error: [] };
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} });
  class HTMLElement {
    attachShadow() { this.shadowRoot = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [], appendChild() {} }; return this.shadowRoot; }
  }
  const ctx = {
    HTMLElement,
    customElements: {
      define: (name, cls) => { if (registry.has(name)) throw new Error(`${name} bereits definiert`); registry.set(name, cls); },
      get: (name) => registry.get(name),
      whenDefined: async (name) => registry.get(name),
    },
    document: {
      getElementById: () => null,
      createElement: el,
      head: el(),
      body: el(),
      createTreeWalker: () => ({ nextNode: () => null }),
    },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    MutationObserver: class { observe() {} disconnect() {} },
    navigator: { language: "de-DE" },
    console: {
      info: (...a) => logs.info.push(a.join(" ")),
      warn: (...a) => logs.warn.push(a.join(" ")),
      error: (...a) => logs.error.push(a.join(" ")),
      log: () => {},
    },
    setTimeout, clearTimeout, setInterval, clearInterval, Intl, Date, Math, JSON, Promise,
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(readFileSync(file, "utf8"), ctx, { filename: file });
  return { ctx, registry, logs };
}
