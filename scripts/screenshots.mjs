// README-Bildschirmfotos neu erzeugen: npm run screenshots
// Öffnet tests/harness/demo.html (erfundene Demo-Daten) mit eingefrorener Uhr in Chromium und schreibt
// alle Bilder nach bilder/. Nicht Teil von npm test / CI. Vorher npm run build, damit das Bundle aktuell ist.
// Braucht Playwright-Chromium, ImageMagick (für demo.gif) und für ein HA-ähnliches Schriftbild die Schrift
// Roboto (lokal installiert, z. B. ~/.local/share/fonts + fc-cache -f; wird nicht mitgeliefert).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

process.env.TZ = "Europe/Berlin";
const PAGE = new URL("../tests/harness/demo.html", import.meta.url).href;
const OUT = new URL("../bilder/", import.meta.url).pathname;
// Sonntag, 22. November 2026, 14:23 (alle Demo-Termine liegen relativ zu diesem Tag)
const NOW = new Date(2026, 10, 22, 14, 23);
// Tablet-Grösse in CSS-Pixeln wie ein Wandtablet (Hochformat 1080×1864, Querformat 1920×1024)
const PORTRAIT = { width: 1080, height: 1864 };
const LANDSCAPE = { width: 1920, height: 1024 };
// Handy (typisches Android, z. B. Pixel 9): 412×915 CSS-Pixel, doppelte Pixeldichte → 824×1830
const PHONE = { viewport: { width: 412, height: 915 }, scale: 2, mobile: true };
// Optional nur Bilder, deren Name den Text enthält: npm run screenshots -- mobil
const ONLY = process.argv[2] || "";

try {
  const fonts = execFileSync("fc-list", [":family=Roboto"], { encoding: "utf8" });
  if (!fonts.trim()) console.warn("Warnung: Schrift Roboto nicht installiert – die Bilder nutzen eine Ersatzschrift.");
} catch { console.warn("Warnung: fc-list nicht gefunden, Schrift Roboto nicht geprüft."); }

// Sprache des Browsers für Datums- und Zeitfelder im Dialog (GIF zeigt die deutsche Oberfläche)
const browser = await chromium.launch({ args: ["--lang=de-CH"], env: { ...process.env, LANG: "de_CH.UTF-8", LANGUAGE: "de_CH" } });
const errors = [];

async function open({ viewport, scale = 1, sprache = "de", dunkel = "hell", mobile = false }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, isMobile: mobile, hasTouch: mobile, locale: sprache === "en" ? "en-GB" : "de-CH", timezoneId: "Europe/Berlin", colorScheme: dunkel === "dunkel" ? "dark" : "light" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.clock.setFixedTime(NOW);
  await page.goto(`${PAGE}?sprache=${sprache}&dunkel=${dunkel}`);
  await page.locator('[data-act="fpp-new"]').waitFor();
  await page.locator(".panel.shop .items li").first().waitFor();
  await settle(page);
  return { ctx, page };
}
const settle = (page, ms = 700) => page.waitForTimeout(ms);
const view = async (page, v) => { await page.locator(`[data-act="view"][data-v="${v}"]`).click(); await settle(page); };
const kid = async (page, name) => { await page.locator(`[data-act="kidview"][data-name="${name}"]`).first().click(); await settle(page, 1500); };

async function shot(file, opts, action) {
  if (ONLY && !file.includes(ONLY)) return;
  const { ctx, page } = await open(opts);
  if (action) await action(page);
  await page.screenshot({ path: OUT + file, type: "jpeg", quality: 82 });
  await ctx.close();
  console.log(`${file}  ${Math.round(statSync(OUT + file).size / 1024)} KB`);
}

await shot("hochformat-hell.jpg", { viewport: PORTRAIT });
await shot("hochformat-dunkel.jpg", { viewport: PORTRAIT, dunkel: "dunkel" });
await shot("querformat-hell.jpg", { viewport: LANDSCAPE });
await shot("querformat-dunkel.jpg", { viewport: LANDSCAPE, dunkel: "dunkel" });
await shot("tag-hell.jpg", { viewport: PORTRAIT }, (p) => view(p, "tag"));
await shot("monat-dunkel.jpg", { viewport: PORTRAIT, dunkel: "dunkel" }, (p) => view(p, "monat"));
await shot("sternenweg-hell.jpg", { viewport: PORTRAIT }, (p) => kid(p, "Bluey"));
await shot("sternenweg-dunkel.jpg", { viewport: PORTRAIT, dunkel: "dunkel" }, (p) => kid(p, "Bluey"));
await shot("en-portrait-light.jpg", { viewport: PORTRAIT, sprache: "en" });
await shot("en-landscape-dark.jpg", { viewport: LANDSCAPE, sprache: "en", dunkel: "dunkel" });

// Handy-Ansicht
const tapSlot = async (page, key, day) => {
  const slot = page.locator(`[data-act="slot"][data-slot-key="${key}"][data-slot-day="${day}"]`);
  await slot.scrollIntoViewIfNeeded();
  const box = await slot.boundingBox();
  await slot.click({ position: { x: box.width / 2, y: box.height - 12 } });
  await settle(page, 600);
};
await shot("mobil-woche-hell.jpg", PHONE);
await shot("mobil-woche-dunkel.jpg", { ...PHONE, dunkel: "dunkel" });
await shot("mobil-tag.jpg", PHONE, (p) => view(p, "tag"));
await shot("mobil-termin.jpg", PHONE, async (p) => {
  await tapSlot(p, "p2", "2026-11-26");
  await p.locator("#fpp-title").fill("Spielplatz");
  await settle(p, 300);
});
// Kacheln untereinander: oben Notiz, Bald, Einkauf; ganz unten Einkauf, Aufgaben, Sterne & Ziele
await shot("mobil-kacheln.jpg", PHONE, async (p) => {
  await p.locator(".notewrap").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8));
  await settle(p);
});
await shot("mobil-aufgaben.jpg", PHONE, async (p) => {
  await p.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
  await settle(p);
});

// demo.gif: Woche → freie Stelle bei Bluey antippen → «Neuer Termin» → schliessen → Tag → Monat → Woche
if (!ONLY || "demo.gif".includes(ONLY)) {
  const dir = mkdtempSync(join(tmpdir(), "fpp-gif-"));
  const { ctx, page } = await open({ viewport: { width: 1080, height: 1920 }, scale: 0.5 });
  const frames = [];
  const frame = async (delay) => { const f = join(dir, `f${String(frames.length).padStart(2, "0")}.png`); await page.screenshot({ path: f }); frames.push(["-delay", String(delay), f]); };
  await frame(150);
  // freie Stelle bei Bluey (3. Person) am Samstag
  const slot = page.locator('[data-act="slot"][data-slot-key="p2"][data-slot-day="2026-11-28"]');
  await slot.scrollIntoViewIfNeeded();
  const box = await slot.boundingBox();
  await slot.click({ position: { x: box.width / 2, y: box.height - 12 } });
  await settle(page, 600);
  await frame(220);
  await page.locator("#fpp-title").pressSequentially("Spielplatz mit Chloe", { delay: 0 });
  await frame(180);
  await page.locator('#modal .dlg-f [data-m="close"]').click();
  await settle(page, 500);
  await frame(60);
  await view(page, "tag"); await frame(150);
  await view(page, "monat"); await frame(150);
  await view(page, "woche"); await frame(60);
  await ctx.close();
  const gif = OUT + "demo.gif";
  execFileSync("convert", ["-loop", "0", ...frames.flat(), "+dither", "-colors", "128", "-fuzz", "1%", "-layers", "Optimize", gif]);
  rmSync(dir, { recursive: true, force: true });
  console.log(`demo.gif  ${Math.round(statSync(gif).size / 1024)} KB`);
}

await browser.close();
const relevant = errors.filter((e) => !/ERR_|net::/.test(e));
if (relevant.length) { console.error("Fehler auf der Seite:\n" + relevant.join("\n")); process.exitCode = 1; }
