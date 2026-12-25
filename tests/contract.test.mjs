// Vertrags- und Ladetests: schlagen fehl, wenn eine Änderung der Basis Methoden entfernt,
// auf die sich die Erweiterungen verlassen, oder wenn das Bundle nicht neu gebaut wurde.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build, baseVersion } from "../scripts/build.mjs";
import { loadCard } from "./helpers/load.mjs";

const BASE = new URL("../dist/familienplaner-card.js", import.meta.url).pathname;
const BUNDLE = new URL("../dist/familienplaner-plus.js", import.meta.url).pathname;

test("Version der Basis ist auslesbar", () => {
  assert.match(baseVersion(readFileSync(BASE, "utf8")), /^\d+\.\d+\.\d+/);
});

test("Bundle ist aktuell (npm run build)", () => {
  assert.equal(readFileSync(BUNDLE, "utf8"), build());
});

test("Basis-Karte lädt allein", () => {
  const { registry } = loadCard(BASE);
  assert.equal(typeof registry.get("familienplaner-card"), "function");
});

test("Bundle lädt, Erweiterungen sind aktiv und der Vertrag mit der Basis ist erfüllt", () => {
  const { ctx, registry, logs } = loadCard(BUNDLE);
  const Card = registry.get("familienplaner-card");
  assert.equal(typeof Card, "function");
  const plus = ctx.__FP_PLUS__;
  assert.ok(plus, "__FP_PLUS__ fehlt");
  assert.deepEqual(logs.error, []);
  assert.equal(plus.active, true);
  for (const m of plus.contract) assert.equal(typeof Card.prototype[m], "function", `Basis-Methode ${m} fehlt`);
  assert.equal(plus.base, baseVersion(readFileSync(BASE, "utf8")));
});

test("patch() verweigert Methoden ausserhalb des Vertrags", () => {
  const { ctx } = loadCard(BUNDLE);
  assert.throws(() => ctx.__FP_PLUS__.patch("_gibtEsNicht", (o) => o), /BASE_CONTRACT/);
});

test("Playwright-Version passt zum Container-Image der CI", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const img = /mcr\.microsoft\.com\/playwright:v([\d.]+)-/.exec(ci);
  assert.ok(img, "Playwright-Image in ci.yml nicht gefunden");
  assert.equal(pkg.devDependencies.playwright, img[1]);
});
