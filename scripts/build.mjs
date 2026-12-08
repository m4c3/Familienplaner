#!/usr/bin/env node
// Baut dist/familienplaner-plus.js aus der unveränderten Upstream-Karte und den Erweiterungen in src/.
// Aufruf: node scripts/build.mjs          -> schreibt das Bundle
//         node scripts/build.mjs --check  -> prüft nur, ob das Bundle aktuell ist (für CI)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const UPSTREAM = join(root, "dist", "familienplaner-card.js");
const OUT = join(root, "dist", "familienplaner-plus.js");
const SRC = join(root, "src");

export function upstreamVersion(source) {
  const m = /const VERSION = "([^"]+)"/.exec(source);
  if (!m) throw new Error("Upstream-Version nicht gefunden (const VERSION = \"…\")");
  return m[1];
}

export function build() {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const upstream = readFileSync(UPSTREAM, "utf8");
  const base = upstreamVersion(upstream);
  // Erweiterungen in fester Reihenfolge (Dateiname), damit das Ergebnis reproduzierbar ist
  const modules = readdirSync(SRC).filter((f) => f.endsWith(".js")).sort();
  const parts = modules.map((f) => `// ---- src/${f} ----\n${readFileSync(join(SRC, f), "utf8").trimEnd()}\n`);
  const header = [
    "/*",
    ` * Familienplaner Plus ${pkg.version} – basiert auf Familienplaner ${base}`,
    " * Fork: https://github.com/m4c3/Familienplaner",
    " *",
    " * Required Notice: Copyright (c) 2026 Waechti (https://github.com/Waechti/familienplaner)",
    " * Erweiterungen: Copyright (c) 2026 m4c3 und Mitwirkende",
    " * Lizenz: PolyForm Noncommercial License 1.0.0 – https://polyformproject.org/licenses/noncommercial/1.0.0",
    " *",
    " * GENERIERTE DATEI – nicht von Hand bearbeiten. Quelle: dist/familienplaner-card.js (upstream) + src/*.js,",
    " * erzeugt mit `npm run build`.",
    " */",
  ].join("\n");
  const plusMeta = `globalThis.__FP_PLUS_META__ = ${JSON.stringify({ version: pkg.version, upstream: base })};`;
  return `${header}\n${plusMeta}\n// ---- dist/familienplaner-card.js (upstream ${base}, unverändert) ----\n${upstream.trimEnd()}\n${parts.join("")}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = build();
  if (process.argv.includes("--check")) {
    let cur = "";
    try { cur = readFileSync(OUT, "utf8"); } catch {}
    if (cur !== out) {
      console.error("dist/familienplaner-plus.js ist nicht aktuell. Bitte `npm run build` ausführen und committen.");
      process.exit(1);
    }
    console.log("dist/familienplaner-plus.js ist aktuell.");
  } else {
    writeFileSync(OUT, out);
    console.log(`dist/familienplaner-plus.js geschrieben (${out.length} Zeichen).`);
  }
}
