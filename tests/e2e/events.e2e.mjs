// Browsertest: Termine anlegen, bearbeiten, verschieben, löschen auf der Testseite (tests/harness).
// Start: npm run e2e  (braucht Chromium: npx playwright install --with-deps chromium)
// Bildschirmfotos landen in test-results/ (nicht im Repo).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const PAGE = new URL("../harness/index.html", import.meta.url).href;
const SHOTS = new URL("../../test-results/", import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch({ args: ["--lang=de-DE"] });
  page = await browser.newPage({ viewport: { width: 1280, height: 860 }, locale: "de-DE", timezoneId: "Europe/Berlin" });
  await page.clock.setFixedTime(new Date(2026, 11, 8, 16, 0));
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(PAGE);
  await page.locator('[data-act="fpp-new"]').waitFor();
});
after(async () => { await browser?.close(); });

const calls = () => page.evaluate(() => window.__calls.filter((c) => c.type.startsWith("calendar/event/")));
const clearCalls = () => page.evaluate(() => { window.__calls.length = 0; });
const chip = (title) => page.locator('[data-act="ev"]', { hasText: title }).first();
const dialog = () => page.locator("#modal .dlg");
// Einblend-Animationen abwarten, damit die Fotos den Endzustand zeigen
const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + name + ".png" }); };

test("Karte lädt ohne Fehler, Knopf «Termin» in der Kopfzeile", async () => {
  await chip("Yoga").waitFor();
  assert.equal(await page.locator('[data-act="fpp-new"]').innerText(), "Termin");
  await shot("01-woche");
  assert.deepEqual(errors.filter((e) => !/fonts\.googleapis|ERR_|net::/.test(e)), []);
});

test("Neuer Termin für Kind wird im Kalender des Kindes angelegt und erscheint", async () => {
  await clearCalls();
  await page.locator('[data-act="fpp-new"]').click();
  await dialog().waitFor();
  await shot("02-neu-leer");
  await page.locator("#fpp-title").fill("Zahnarzt");
  await page.locator('[data-m="fpp-who"]', { hasText: "Kind" }).click();
  // Papa hat zwei Kalender, davon einer schreibgeschützt → bei Kind keine Kalenderauswahl
  assert.equal(await page.locator(".fpp-calrow").isVisible(), false);
  await page.locator("#fpp-t1").fill("10:00");
  await page.locator("#fpp-t1").dispatchEvent("change");
  await page.locator("#fpp-t2").fill("10:45");
  await shot("03-neu-ausgefuellt");
  await page.locator('[data-m="fpp-save"]').click();
  await chip("Zahnarzt").waitFor();
  const c = await calls();
  assert.equal(c.length, 1);
  assert.equal(c[0].type, "calendar/event/create");
  assert.equal(c[0].entity_id, "calendar.kind");
  assert.equal(c[0].event.summary, "Zahnarzt");
  assert.match(c[0].event.dtstart, /T10:00:00\+0[12]:00$/);
  assert.match(c[0].event.dtend, /T10:45:00\+0[12]:00$/);
  assert.equal(await page.locator("#modal .dlg").count(), 0, "Dialog geschlossen");
});

test("Pflichtfeld: ohne Titel wird nicht gespeichert", async () => {
  await clearCalls();
  await page.locator('[data-act="fpp-new"]').click();
  await page.locator('[data-m="fpp-save"]').click();
  assert.equal(await page.locator("#modal .flash").innerText(), "Bitte einen Titel eingeben.");
  assert.equal((await calls()).length, 0);
  await page.locator('#modal [data-m="close"].btn').click();
});

test("Termin-Dialog zeigt Bearbeiten und Löschen, Titel ändern = update", async () => {
  await clearCalls();
  await chip("Zahnarzt").click();
  await page.locator('[data-m="fpp-edit"]').waitFor();
  assert.equal(await page.locator('[data-m="fpp-del"]').count(), 1);
  await shot("04-termin-dialog");
  await page.locator('[data-m="fpp-edit"]').click();
  assert.equal(await page.locator("#fpp-title").inputValue(), "Zahnarzt");
  await page.locator("#fpp-title").fill("Zahnarzt Kontrolle");
  assert.equal(await page.locator("#fpp-loc").isVisible(), false, "Ort eingeklappt, solange leer");
  await page.locator('[data-m="fpp-more"]').click();
  await page.locator("#fpp-loc").fill("Praxis Dr. Beispiel");
  await page.locator('[data-m="fpp-save"]').click();
  await chip("Zahnarzt Kontrolle").waitFor();
  const c = await calls();
  assert.deepEqual(c.map((x) => x.type), ["calendar/event/update"]);
  assert.equal(c[0].entity_id, "calendar.kind");
  assert.equal(c[0].event.location, "Praxis Dr. Beispiel");
});

test("Verschieben zu Mama: Hinweis, dann anlegen bei Mama und löschen beim Kind", async () => {
  await clearCalls();
  await chip("Zahnarzt Kontrolle").click();
  await page.locator('[data-m="fpp-edit"]').click();
  assert.equal(await page.locator("#fpp-loc").isVisible(), true, "Ort ausgeklappt, weil gefüllt");
  await page.locator('[data-m="fpp-who"]', { hasText: "Mama" }).click();
  assert.match(await page.locator(".fpp-notes").innerText(), /verschoben/);
  await shot("05-verschieben");
  page.once("dialog", dialog => dialog.accept());
  await page.locator('[data-m="fpp-save"]').click();
  await page.waitForFunction(() => !document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg"));
  const c = await calls();
  assert.deepEqual(c.map((x) => `${x.type} ${x.entity_id}`), ["calendar/event/create calendar.mama", "calendar/event/delete calendar.kind"]);
  const store = await page.evaluate(() => ({ mama: window.__store["calendar.mama"].map((e) => e.summary), kind: window.__store["calendar.kind"].map((e) => e.summary) }));
  assert.ok(store.mama.includes("Zahnarzt Kontrolle"));
  assert.ok(!store.kind.includes("Zahnarzt Kontrolle"));
});

test("Schreibgeschützter Kalender: kein Bearbeiten, Hinweis statt Google-Text", async () => {
  await chip("Meeting").click();
  await dialog().waitFor();
  assert.equal(await page.locator('[data-m="fpp-edit"]').count(), 0);
  assert.equal(await page.locator('[data-m="fpp-del"]').count(), 0);
  assert.match(await page.locator("#modal .fpp-ro").innerText(), /nicht bearbeitet/);
  await shot("06-schreibgeschuetzt");
  await page.locator('#modal .dlg-f [data-m="close"]').click();
});

test("Serientermin: Person nicht wechselbar, «nur diesen» ist vorgewählt", async () => {
  await clearCalls();
  await chip("Schwimmen").click();
  await page.locator('[data-m="fpp-edit"]').click();
  assert.match(await page.locator(".fpp-notes").innerText(), /Serientermine lassen sich nicht zu einer anderen Person oder in einen anderen Kalender verschieben/);
  assert.equal(await page.locator('[data-m="fpp-who"]').count(), 1);
  assert.equal(await page.locator("#fpp-scope1").isChecked(), true);
  await shot("07-serie");
  await page.locator("#fpp-title").fill("Schwimmen neu");
  await page.locator('[data-m="fpp-save"]').click();
  await page.waitForFunction(() => !document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg"));
  const c = await calls();
  assert.equal(c.length, 1);
  assert.equal(c[0].recurrence_id, "r1");
  assert.equal("recurrence_range" in c[0], false);
});

test("Serientermin: «diesen und alle folgenden» ändern schickt THISANDFUTURE", async () => {
  await clearCalls();
  await chip("Schwimmen").click();
  await page.locator('[data-m="fpp-edit"]').click();
  await page.locator("#fpp-scope2").check();
  await page.locator("#fpp-title").fill("Schwimmen ab jetzt");
  await page.locator('[data-m="fpp-save"]').click();
  await page.waitForFunction(() => !document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg"));
  const c = await calls();
  assert.deepEqual(c.map((x) => [x.type, x.recurrence_id, x.recurrence_range]), [["calendar/event/update", "r1", "THISANDFUTURE"]]);
});

test("Serientermin: Kalender lehnt «alle folgenden» ab → verständliche Meldung mit Hinweis", async () => {
  await page.evaluate(() => { window.__failWith = { type: "calendar/event/update", err: { code: "failed", message: "Unsupported recurrence range" } }; });
  await chip("Schwimmen").click();
  await page.locator('[data-m="fpp-edit"]').click();
  await page.locator("#fpp-scope2").check();
  await page.locator('[data-m="fpp-save"]').click();
  const flash = page.locator("#modal .flash", { hasText: "abgelehnt" });
  await flash.waitFor();
  const txt = await flash.innerText();
  assert.match(txt, /Nicht gespeichert: Der Kalender hat die Änderung abgelehnt\./);
  assert.match(txt, /«Nur diesen» geht meist/);
  assert.match(txt, /Meldung: Unsupported recurrence range/);
  await shot("07b-serie-fehler");
  await page.locator('#modal .dlg-f [data-m="close"]').click();
});

test("Serientermin löschen: Wahl zwischen «nur diesen» und «alle folgenden»", async () => {
  await clearCalls();
  await chip("Schwimmen").click();
  await page.locator('[data-m="fpp-del"]').click();
  assert.match(await page.locator("#modal .q").innerText(), /Serientermin/);
  assert.equal(await page.locator('#modal [data-m="ok"]').innerText(), "Nur diesen");
  await shot("09b-serie-loeschen");
  await page.locator('#modal [data-m="fpp-delfuture"]').click();
  await page.waitForFunction(() => !document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg"));
  assert.deepEqual((await calls()).map((x) => [x.type, x.recurrence_id, x.recurrence_range]), [["calendar/event/delete", "r1", "THISANDFUTURE"]]);
});

test("Verbindungsabbruch: Meldung ohne technischen Text, Dialog bleibt offen", async () => {
  await page.evaluate(() => { window.__failWith = { type: "calendar/event/create", err: { code: 3, message: "Connection lost" } }; });
  await page.locator('[data-act="fpp-new"]').click();
  await page.locator("#fpp-title").fill("Ohne Netz");
  await page.locator('[data-m="fpp-save"]').click();
  const flash = page.locator("#modal .flash", { hasText: "Keine Verbindung" });
  await flash.waitFor();
  assert.doesNotMatch(await flash.innerText(), /Connection lost/);
  assert.equal(await page.locator('[data-m="fpp-save"]').isEnabled(), true);
  await page.locator('#modal .dlg-f [data-m="close"]').click();
});

test("Fehler der Integration wird angezeigt, Dialog bleibt offen", async () => {
  await clearCalls();
  await page.evaluate(() => { window.__failNext = "calendar/event/create"; });
  await page.locator('[data-act="fpp-new"]').click();
  await page.locator("#fpp-title").fill("Wird nicht gespeichert");
  await page.locator('[data-m="fpp-save"]').click();
  await page.locator("#modal .flash", { hasText: "Server sagt nein" }).waitFor();
  assert.equal(await page.locator('[data-m="fpp-save"]').isEnabled(), true);
  await shot("08-fehler");
  await page.locator('#modal .dlg-f [data-m="close"]').click();
});

test("Löschen mit Rückfrage", async () => {
  await clearCalls();
  await chip("Zahnarzt Kontrolle").click();
  await page.locator('[data-m="fpp-del"]').click();
  assert.match(await page.locator("#modal .q").innerText(), /wirklich löschen/);
  await shot("09-loeschen");
  await page.locator('#modal [data-m="ok"]').click();
  await page.waitForFunction(() => !document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg"));
  await page.waitForFunction(() => ![...document.querySelector("familienplaner-card").shadowRoot.querySelectorAll('[data-act="ev"]')].some((e) => e.textContent.includes("Zahnarzt")));
  assert.deepEqual((await calls()).map((x) => `${x.type} ${x.entity_id}`), ["calendar/event/delete calendar.mama"]);
});

test("Englisch und dunkles Design", async () => {
  await page.goto(PAGE + "?sprache=en&dunkel=dunkel");
  await page.locator('[data-act="fpp-new"]').waitFor();
  assert.equal(await page.locator('[data-act="fpp-new"]').innerText(), "Event");
  assert.equal(await page.locator('[data-act="prev"]').getAttribute("aria-label"), "Back");
  assert.equal(await page.locator('[data-act="next"]').getAttribute("title"), "Next");
  await page.locator('[data-act="fpp-new"]').click();
  assert.equal(await page.locator("#modal h2").innerText(), "New event");
  await shot("10-englisch-dunkel");
});

test("Handy-Format", async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGE);
  await page.locator('[data-act="fpp-new"]').waitFor();
  await shot("11-handy-woche");
  await page.locator('[data-act="fpp-new"]').click();
  await dialog().waitFor();
  await shot("12-handy-dialog");
  // «Speichern» ist ohne Scrollen sichtbar
  assert.ok(await page.locator('[data-m="fpp-save"]').isVisible());
  const inView = await page.locator('[data-m="fpp-save"]').evaluate((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
  assert.ok(inView, "Speichern-Knopf ausserhalb des Bildschirms");
  // Nichts ragt rechts aus dem Dialog
  const over = await page.evaluate(() => {
    const m = document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg");
    const r = m.getBoundingClientRect();
    return [...m.querySelectorAll("input, select, textarea, button")].filter((el) => el.getBoundingClientRect().right > r.right + 1).map((el) => el.id || el.textContent);
  });
  assert.deepEqual(over, []);
});

test("Tablet hochkant mit vier Personen und Familie: Dialog ohne Scrollen, Personen in einer Zeile", async () => {
  await page.setViewportSize({ width: 600, height: 960 });
  await page.goto(PAGE + "?viele=1");
  await page.locator('[data-act="fpp-new"]').click();
  await dialog().waitFor();
  await shot("13-tablet-hochkant");
  const d = await page.evaluate(() => {
    const dl = document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg");
    const tops = new Set([...dl.querySelectorAll(".fpp-who button")].map((b) => Math.round(b.getBoundingClientRect().top)));
    return { scroll: dl.scrollHeight > dl.clientHeight, rows: tops.size };
  });
  assert.deepEqual(d, { scroll: false, rows: 1 });
});

test("Kompakt: einzeilige Termine, Abfall-Schild unter dem Datum, flachere Kopfzeile", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(PAGE);
  await chip("Yoga").waitFor();
  const normal = await page.evaluate(() => {
    const r = document.querySelector("familienplaner-card").shadowRoot;
    return { header: r.querySelector(".main").getBoundingClientRect().top, chip: r.querySelector('[data-act="ev"]').getBoundingClientRect().height, alertsOutside: !!r.querySelector("#app > .alerts") };
  });
  await page.goto(PAGE + "?kompakt=1");
  await chip("Yoga").waitFor();
  await shot("14-kompakt");
  const kompakt = await page.evaluate(() => {
    const r = document.querySelector("familienplaner-card").shadowRoot;
    return {
      header: r.querySelector(".main").getBoundingClientRect().top,
      chip: r.querySelector('[data-act="ev"]').getBoundingClientRect().height,
      alertInWhen: !!r.querySelector(".when .alerts .al"),
      alertsOutside: !!r.querySelector("#app > .alerts"),
    };
  });
  assert.ok(normal.alertsOutside, "ohne kompakt: Abfall-Hinweis als eigene Zeile (Basis)");
  assert.equal(kompakt.alertInWhen, true);
  assert.equal(kompakt.alertsOutside, false);
  assert.ok(kompakt.chip < normal.chip * 0.75, `Termin nicht flacher: ${kompakt.chip} vs ${normal.chip}`);
  assert.ok(kompakt.header < normal.header, `Kalender beginnt nicht weiter oben: ${kompakt.header} vs ${normal.header}`);
  // Termin-Dialog funktioniert auch im kompakten Modus
  await page.locator('[data-act="fpp-new"]').click();
  await dialog().waitFor();
  await page.locator('#modal .dlg-f [data-m="close"]').click();
});

test("Kompakt hochkant (Tablet)", async () => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.goto(PAGE + "?kompakt=1&viele=1");
  await chip("Yoga").waitFor();
  await shot("15-kompakt-hochkant");
  await page.goto(PAGE + "?viele=1");
  await chip("Yoga").waitFor();
  await shot("16-normal-hochkant");
});

// Pixel 9 / Pixel 10a: ~412 px breit. Nichts darf breiter als der Bildschirm werden.
for (const kompakt of [false, true]) {
  test(`Handy 412 px${kompakt ? " kompakt" : ""}: keine Ansicht breiter als der Bildschirm`, async () => {
    await page.setViewportSize({ width: 412, height: 915 });
    for (const view of ["woche", "tag", "monat"]) {
      await page.goto(PAGE + "?viele=1" + (kompakt ? "&kompakt=1" : ""));
      await page.evaluate((v) => localStorage.setItem("fp-view", v), view);
      await page.reload();
      await page.locator('[data-act="fpp-new"]').waitFor();
      await shot(`17-handy-${view}${kompakt ? "-kompakt" : ""}`);
      const w = await page.evaluate(() => {
        const r = document.querySelector("familienplaner-card").shadowRoot;
        const wide = [...r.querySelectorAll(".hd *")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.className || el.tagName);
        return { doc: document.documentElement.scrollWidth, vw: innerWidth, header: wide.slice(0, 5) };
      });
      assert.ok(w.doc <= w.vw, `${view}: Seite ${w.doc} px breit bei ${w.vw} px Bildschirm`);
      assert.deepEqual(w.header, [], `${view}: Kopfzeile ragt rechts hinaus`);
    }
    await page.evaluate(() => localStorage.removeItem("fp-view"));
  });
}

// ---------- Blättern: Pfeile und Wischen ----------
const range = () => page.locator(".range").innerText();

test("Pfeile: weiter und zurück, auch in die Vergangenheit", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.evaluate(() => localStorage.setItem("fp-view", "woche"));
  await page.goto(PAGE);
  await chip("Yoga").waitFor();
  const r0 = await range();
  const changed = (r) => page.waitForFunction((x) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText !== x, r);
  const back = (r) => page.waitForFunction((x) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText === x, r);
  await page.locator('[data-act="next"]').click();
  await changed(r0);
  await shot("18-pfeile");
  await page.locator('[data-act="prev"]').click();
  await back(r0);
  // von heute aus zurück in die letzte Woche und wieder vor
  assert.equal(await page.locator('[data-act="prev"]').isDisabled(), false);
  await page.locator('[data-act="prev"]').click();
  await changed(r0);
  const past = await range();
  assert.notEqual(past, r0);
  await page.locator('[data-act="next"]').click();
  await back(r0);
});

test("Wischen am Touchscreen blättert, und das nächste Tippen funktioniert", async () => {
  const ctx2 = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
  const p = await ctx2.newPage();
  await p.clock.setFixedTime(new Date(2026, 11, 8, 16, 0));
  await p.goto(PAGE);
  await p.evaluate(() => localStorage.setItem("fp-view", "woche"));
  await p.reload();
  await p.locator('[data-act="ev"]', { hasText: "Yoga" }).first().waitFor();
  const r0 = await p.locator(".range").innerText();
  // Referenz: einmal «weiter» per Pfeil, dann zurück zu heute
  await p.locator('[data-act="next"]').tap();
  await p.waitForFunction((r) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText !== r, r0);
  const r1 = await p.locator(".range").innerText();
  await p.locator('[data-act="heute"]').tap();
  await p.waitForFunction((r) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText === r, r0);
  // echter Touch-Wisch über die Wochenansicht (von rechts nach links = weiter)
  const box = await p.locator(".main").boundingBox();
  const y = box.y + box.height / 2;
  const cdp = await ctx2.newCDPSession(p);
  const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", box.x + box.width * 0.8);
  for (let i = 1; i <= 6; i++) await touch("touchMove", box.x + box.width * (0.8 - i * 0.1));
  await touch("touchEnd");
  await p.waitForFunction((r) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText !== r, r0);
  await p.waitForTimeout(300);
  assert.equal(await p.locator(".range").innerText(), r1, "Wisch hat nicht genau einen Schritt geblättert");
  // danach ein normales Tippen auf «Heute» – darf nicht verschluckt werden
  await p.waitForTimeout(600);
  await p.locator('[data-act="heute"]').tap();
  await p.waitForFunction((r) => document.querySelector("familienplaner-card").shadowRoot.querySelector(".range").innerText === r, r0, { timeout: 3000 });
  await ctx2.close();
});

test("Handy: senkrechtes Wischen im Bereich der Tage scrollt die Seite (Woche, Tag, Monat)", async () => {
  for (const view of ["woche", "tag", "monat"]) {
    const ctx2 = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
    const p = await ctx2.newPage();
    await p.clock.setFixedTime(new Date(2026, 11, 8, 10, 0));
    await p.goto(PAGE);
    await p.evaluate((v) => localStorage.setItem("fp-view", v), view);
    await p.reload();
    await p.locator('[data-act="fpp-new"]').waitFor();
    await p.waitForTimeout(300);
    const box = await p.locator(".main").boundingBox();
    const x = box.x + box.width * 0.6, y = Math.min(box.y + box.height * 0.5, 700);
    const inDays = await p.evaluate(([x, y]) => !!document.querySelector("familienplaner-card").shadowRoot.elementFromPoint(x, y)?.closest(".wbody,.dbody,.vgrid,.mgrid"), [x, y]);
    assert.ok(inDays, `${view}: Wisch beginnt im Bereich der Tage`);
    const cdp = await ctx2.newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 25 * i }] }); await p.waitForTimeout(16); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.waitForTimeout(400);
    const s = await p.evaluate(() => ({ y: scrollY, dialog: !!document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .dlg") }));
    assert.ok(s.y > 100, `${view}: Seite hat nicht gescrollt (scrollY ${s.y})`);
    assert.equal(s.dialog, false, `${view}: Scrollen hat einen Dialog geöffnet`);
    await ctx2.close();
  }
});

test("Handy 412 px mit Sternen: Kacheln unter dem Kalender in voller Breite", async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.evaluate(() => localStorage.setItem("fp-view", "woche"));
  await page.goto(PAGE + "?viele=1&sterne=1");
  await chip("Yoga").waitFor();
  const r = await page.evaluate(() => {
    const root = document.querySelector("familienplaner-card").shadowRoot;
    const side = root.querySelector(".side");
    const tiles = [...side.children].filter((el) => el.getBoundingClientRect().width > 0);
    return {
      cls: side.className,
      narrow: tiles.filter((el) => el.getBoundingClientRect().width < innerWidth * 0.8).map((el) => `${el.className} ${Math.round(el.getBoundingClientRect().width)}px`),
      mealText: [...root.querySelectorAll(".dcell .meal.empty span")].some((s) => s.getBoundingClientRect().width > 0),
      doc: document.documentElement.scrollWidth,
    };
  });
  assert.match(r.cls, /tileonly/, "Testseite soll den Fall «Sterne ohne Aufgaben» zeigen");
  assert.deepEqual(r.narrow, [], "schmale Kacheln");
  assert.equal(r.mealText, false, "«Essen planen» in der Datumsspalte nur als Symbol");
  assert.ok(r.doc <= 412);
  await page.locator(".side").scrollIntoViewIfNeeded();
  await shot("19-handy-kacheln");
});

// Avatar-Kreise über den Spalten müssen rund bleiben (Rückmeldung: oval)
test("Avatar-Kreise sind rund (Desktop, Tablet, Handy; Woche und Tag; normal und kompakt)", async () => {
  const bad = [];
  for (const [w, h] of [[1280, 860], [800, 1280], [412, 915]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const view of ["woche", "tag"]) {
      for (const kompakt of [false, true]) {
        await page.evaluate((v) => localStorage.setItem("fp-view", v), view);
        await page.goto(PAGE + "?viele=1" + (kompakt ? "&kompakt=1" : ""));
        await page.locator('[data-act="fpp-new"]').waitFor();
        await page.waitForTimeout(300);
        const rings = await page.evaluate(() => [...document.querySelector("familienplaner-card").shadowRoot.querySelectorAll(".av .ring")].map((r) => {
          const a = r.getBoundingClientRect(), i = r.querySelector(".ini, img")?.getBoundingClientRect();
          return { name: r.parentElement.querySelector(".nm")?.textContent, w: +a.width.toFixed(1), h: +a.height.toFixed(1), iw: i ? +i.width.toFixed(1) : null, ih: i ? +i.height.toFixed(1) : null };
        }));
        for (const r of rings) if (Math.abs(r.w - r.h) > 1 || (r.iw != null && Math.abs(r.iw - r.ih) > 1)) bad.push(`${w}px ${view}${kompakt ? " kompakt" : ""} ${r.name}: Ring ${r.w}×${r.h}, innen ${r.iw}×${r.ih}`);
        if (w === 412) await shot(`20-avatare-${view}${kompakt ? "-kompakt" : ""}`);
      }
    }
  }
  await page.evaluate(() => localStorage.removeItem("fp-view"));
  assert.deepEqual(bad, []);
});

test("Avatar-Kreise: dunkles Design, Pixel-9-Pixeldichte, innerer Kreis mittig", async () => {
  const ctx3 = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
  const p = await ctx3.newPage();
  await p.clock.setFixedTime(new Date(2026, 11, 8, 16, 0));
  const bad = [];
  for (const view of ["woche", "tag"]) {
    for (const kompakt of [false, true]) {
      await p.goto(PAGE);
      await p.evaluate((v) => localStorage.setItem("fp-view", v), view);
      await p.goto(PAGE + "?viele=1&dunkel=dunkel" + (kompakt ? "&kompakt=1" : ""));
      await p.locator('[data-act="fpp-new"]').waitFor();
      await p.waitForTimeout(300);
      const rings = await p.evaluate(() => [...document.querySelector("familienplaner-card").shadowRoot.querySelectorAll(".av .ring")].map((r) => {
        const a = r.getBoundingClientRect(), i = r.querySelector(".ini, img")?.getBoundingClientRect();
        return { name: r.parentElement.querySelector(".nm")?.textContent, w: a.width, h: a.height, dx: i ? (i.left + i.width / 2) - (a.left + a.width / 2) : 0, dy: i ? (i.top + i.height / 2) - (a.top + a.height / 2) : 0 };
      }));
      for (const r of rings) if (Math.abs(r.w - r.h) > 1 || Math.abs(r.dx) > 1 || Math.abs(r.dy) > 1) bad.push(`${view}${kompakt ? " kompakt" : ""} ${r.name}: ${r.w.toFixed(1)}×${r.h.toFixed(1)}, Versatz ${r.dx.toFixed(1)}/${r.dy.toFixed(1)}`);
      await p.screenshot({ path: SHOTS + `21-avatare-dunkel-${view}${kompakt ? "-kompakt" : ""}.png`, clip: { x: 0, y: 150, width: 412, height: 260 } });
    }
  }
  await ctx3.close();
  assert.deepEqual(bad, []);
});

test("Avatar-Kreise bei grosser Android-Schrift: Scheibe bleibt im Ring", async () => {
  // Die Companion-App übernimmt die Android-Schriftgrösse (Text-Zoom). Nachgestellt mit grösserer Initiale.
  await page.setViewportSize({ width: 412, height: 915 });
  const bad = [];
  for (const view of ["woche", "tag"]) {
    await page.evaluate((v) => localStorage.setItem("fp-view", v), view);
    await page.goto(PAGE + "?viele=1&dunkel=dunkel");
    await page.locator('[data-act="fpp-new"]').waitFor();
    const rings = await page.evaluate(() => {
      const root = document.querySelector("familienplaner-card").shadowRoot;
      const st = document.createElement("style");
      st.textContent = ".av .ini { font-size:40px !important; line-height:1.4 !important; }";
      root.appendChild(st);
      return [...root.querySelectorAll(".av .ring")].map((r) => {
        const a = r.getBoundingClientRect(), i = r.querySelector(".ini, img").getBoundingClientRect();
        return { name: r.parentElement.querySelector(".nm")?.textContent, ring: [a.width, a.height].map(Math.round), disc: [i.width, i.height].map(Math.round), out: Math.max(a.left - i.left, a.top - i.top, i.right - a.right, i.bottom - a.bottom) };
      });
    });
    for (const r of rings) if (r.out > 0.5 || Math.abs(r.disc[0] - r.disc[1]) > 1) bad.push(`${view} ${r.name}: Ring ${r.ring.join("×")}, Scheibe ${r.disc.join("×")}, ragt ${r.out.toFixed(1)} px heraus`);
    await page.screenshot({ path: SHOTS + `22-avatare-grosse-schrift-${view}.png`, clip: { x: 0, y: 150, width: 412, height: 260 } });
  }
  await page.evaluate(() => localStorage.removeItem("fp-view"));
  assert.deepEqual(bad, []);
});

// Längster Fall in der Kopfzeile: «Donnerstag, 24. September», 33°, «Gewitter mit Regen», Vorhersage mit Regen.
test("Kopfzeile mit langem Datum und 33°: alles hat Platz", async () => {
  const bad = [];
  for (const [w, h] of [[1280, 860], [1024, 768], [800, 1280], [412, 915], [360, 780]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: "de-DE", timezoneId: "Europe/Berlin" });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date(2026, 8, 24, 16, 0));
    for (const kompakt of [false, true]) for (const view of ["woche", "tag", "monat"]) {
      await p.goto(PAGE + "?viele=1&heiss=1" + (kompakt ? "&kompakt=1" : ""));
      await p.evaluate((v) => localStorage.setItem("fp-view", v), view);
      await p.reload();
      await p.locator('[data-act="fpp-new"]').waitFor();
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const root = document.querySelector("familienplaner-card").shadowRoot;
        const hd = root.querySelector(".hd"), out = [];
        const box = (el) => el.getBoundingClientRect();
        // Nichts ragt aus dem Bildschirm, kein Text wird abgeschnitten
        for (const el of hd.querySelectorAll("*")) {
          const b = box(el);
          if (b.width && b.right > innerWidth + 1) out.push(`${el.className || el.tagName} ragt rechts hinaus`);
          if (b.width && el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") out.push(`${el.className || el.tagName} abgeschnitten («${el.textContent.trim()}»)`);
        }
        // Die drei Blöcke überlappen sich nicht
        const parts = [".when", ".nav", ".wx"].map((s) => hd.querySelector(s)).filter(Boolean).map(box).filter((b) => b.width);
        for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
          const a = parts[i], c = parts[j];
          if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(`Blöcke ${i} und ${j} überlappen`);
        }
        // Inhalt von Datum/Uhr reicht nicht ins Wetter hinein
        const wx = hd.querySelector(".wx"), wb = wx && box(wx);
        for (const el of hd.querySelectorAll(".when *")) {
          const b = box(el);
          if (wb && b.width && b.left < wb.right - 1 && wb.left < b.right - 1 && b.top < wb.bottom - 1 && wb.top < b.bottom - 1) out.push(`${el.className || el.tagName} reicht ins Wetter`);
        }
        const date = hd.querySelector(".date");
        const t = hd.querySelector(".wxt .t");
        return { out, doc: document.documentElement.scrollWidth, date: date?.textContent, temp: t && getComputedStyle(t).display !== "none" ? t.textContent : "(ausgeblendet)" };
      });
      if (r.doc > w) r.out.push(`Seite ${r.doc} px breit`);
      for (const o of r.out) bad.push(`${w}px ${view}${kompakt ? " kompakt" : ""}: ${o}`);
      if (view === "woche" || (view === "tag" && w <= 412)) await p.screenshot({ path: SHOTS + `23-kopf-heiss-${w}-${view}${kompakt ? "-kompakt" : ""}.png`, clip: { x: 0, y: 0, width: w, height: Math.min(h, 260) } });
      if (view === "woche" && !kompakt) console.log(`${w}px: Datum «${r.date}», Temperatur ${r.temp}`);
    }
    await ctx.close();
  }
  assert.deepEqual(bad, []);
});

test("Handy: Zeitraum und Blättern in einer Zeile, Ansicht darunter, kein einzelner Umbruch", async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  const bad = [];
  for (const kompakt of [false, true]) for (const view of ["woche", "tag", "monat"]) {
    await page.goto(PAGE + "?viele=1" + (kompakt ? "&kompakt=1" : ""));
    await page.evaluate((v) => localStorage.setItem("fp-view", v), view);
    await page.reload();
    await page.locator('[data-act="fpp-new"]').waitFor();
    const r = await page.evaluate(() => {
      const nav = document.querySelector("familienplaner-card").shadowRoot.querySelector(".hd .nav");
      const b = (s) => nav.querySelector(s).getBoundingClientRect();
      const range = b(".range"), pager = b(".pager"), seg = b(".seg"), n = nav.getBoundingClientRect();
      return { range: [range.top, range.bottom], pager: [pager.top, pager.bottom, pager.right], seg: [seg.top, seg.left, seg.right], nav: [n.left, n.right] };
    });
    const tag = `${view}${kompakt ? " kompakt" : ""}`;
    // Blättern auf Höhe des Zeitraums, rechtsbündig
    if (r.pager[1] < r.range[0] || r.pager[0] > r.range[1]) bad.push(`${tag}: Blättern nicht neben dem Zeitraum`);
    if (Math.abs(r.pager[2] - r.nav[1]) > 1) bad.push(`${tag}: Blättern nicht rechtsbündig`);
    // Ansicht darunter, volle Breite
    if (r.seg[0] < Math.max(r.pager[1], r.range[1]) - 1) bad.push(`${tag}: Tag/Woche/Monat nicht darunter`);
    if (Math.abs(r.seg[1] - r.nav[0]) > 1 || Math.abs(r.seg[2] - r.nav[1]) > 1) bad.push(`${tag}: Tag/Woche/Monat nicht in voller Breite`);
    if (view !== "monat") await page.locator("familienplaner-card .hd").screenshot({ path: SHOTS + `24-handy-navigation-${view}${kompakt ? "-kompakt" : ""}.png` });
  }
  await page.evaluate(() => localStorage.removeItem("fp-view"));
  assert.deepEqual(bad, []);
});

test("Volle Woche auf dem Handy: Text bleibt in den Terminen, Tagesansicht nur Überlappende schmal", async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  const bad = [];
  for (const kompakt of [false, true]) for (const view of ["woche", "tag"]) {
    await page.goto(PAGE + "?voll=1&viele=1" + (kompakt ? "&kompakt=1" : ""));
    await page.evaluate((v) => localStorage.setItem("fp-view", v), view);
    await page.reload();
    await page.locator('[data-act="fpp-new"]').waitFor();
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => {
      const root = document.querySelector("familienplaner-card").shadowRoot, out = [], w = {};
      for (const ev of root.querySelectorAll(".ev, .tev")) {
        const b = ev.getBoundingClientRect();
        for (const t of ev.querySelectorAll(".tt, .tm")) {
          const s = t.getBoundingClientRect();
          if (s.width && s.right > b.right + 1) out.push(`«${t.textContent.trim()}» ragt ${Math.round(s.right - b.right)} px aus dem Termin`);
        }
      }
      for (const ev of root.querySelectorAll(".tev")) {
        const col = ev.parentElement.getBoundingClientRect();
        w[ev.querySelector(".tt").textContent.trim()] = Math.round((ev.getBoundingClientRect().width / col.width) * 100);
      }
      return { out, w };
    });
    const tag = `${view}${kompakt ? " kompakt" : ""}`;
    for (const o of r.out) bad.push(`${tag}: ${o}`);
    if (view === "tag") {
      const z = Object.entries(r.w).find(([k]) => k.startsWith("Zahnarzt"))?.[1];
      if (!(z > 85)) bad.push(`${tag}: Zahnarzt nur ${z} % der Spalte breit`);
      if (!(r.w.Yoga > 85)) bad.push(`${tag}: Yoga nur ${r.w.Yoga} % breit`);
      if (!(r.w.Elternabend < 55 && r.w.Telefonat < 55)) bad.push(`${tag}: Elternabend/Telefonat überlappen, sollten halb breit sein (${r.w.Elternabend} %, ${r.w.Telefonat} %)`);
    }
    await shot(`25-handy-voll-${view}${kompakt ? "-kompakt" : ""}`);
  }
  await page.evaluate(() => localStorage.removeItem("fp-view"));
  assert.deepEqual(bad, []);
});

test("Handy: Kinderansicht mit ✕ oben neben dem Namen, Figur am Start nicht abgeschnitten", async () => {
  const DEMO = new URL("../harness/demo.html", import.meta.url).href;
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(2026, 10, 22, 14, 23));
  await p.goto(DEMO + "?sprache=de&dunkel=hell");
  await p.locator('[data-act="fpp-new"]').waitFor();
  await p.locator('[data-act="kidview"][data-name="Bingo"]').first().click();
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const k = document.querySelector("familienplaner-card").shadowRoot.querySelector("#kid");
    const box = (sel) => k.querySelector(sel).getBoundingClientRect();
    const name = box(".khead .kname"), close = box(".khead .kbtn.close"), count = box(".khead .wcount");
    // Figur auf 0 Sterne setzen wie ein Kind ohne Sterne: links am Weg
    const me = k.querySelector(".wboard .wme"); me.style.left = me.style.left.replace(/max\([^,]+,/, "max(0%,");
    const board = box(".wboard"), m = me.getBoundingClientRect();
    return { nameMid: name.top + name.height / 2, closeMid: close.top + close.height / 2, countTop: count.top, nameBottom: name.bottom, meLeft: m.left - board.left, closeRight: close.right };
  });
  assert.ok(Math.abs(r.nameMid - r.closeMid) < 12, `✕ nicht neben dem Namen: ${JSON.stringify(r)}`);
  assert.ok(r.countTop >= r.nameBottom - 2, "Sternezahl gehört in die zweite Zeile");
  assert.ok(r.closeRight <= 412, "✕ ragt über den Rand");
  assert.ok(r.meLeft >= 0, `Figur am Start abgeschnitten: ${r.meLeft}`);
  await ctx.close();
});

test("Essensbewertung: Kreuz zum Schliessen sitzt mittig im Kreis", async () => {
  const DEMO = new URL("../harness/demo.html", import.meta.url).href;
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 600 }, locale: "de-DE", timezoneId: "Europe/Berlin" });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(2026, 10, 22, 14, 23));
  await p.goto(DEMO + "?sprache=de&dunkel=hell");
  await p.locator('[data-act="fpp-new"]').waitFor();
  const r = await p.evaluate(() => {
    const c = document.querySelector("familienplaner-card");
    c._rateDue = () => ({ m: { title: "Gemüsecurry" }, key: "2026-11-21|abend", slot: "abend", votes: {}, who: c._visiblePersons() });
    c._draw();
    const x = c.shadowRoot.querySelector(".rbx"), b = x.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(x); const t = rg.getBoundingClientRect();
    return { dx: Math.abs((b.left + b.width / 2) - (t.left + t.width / 2)), dy: Math.abs((b.top + b.height / 2) - (t.top + t.height / 2)) };
  });
  assert.ok(r.dx <= 1.5 && r.dy <= 1.5, `Kreuz nicht mittig: ${JSON.stringify(r)}`);
  await ctx.close();
});

test("Handy: Gerichte in der Datumsspalte und Uhrzeiten in der Tagesansicht brechen nicht mitten im Wort um", async () => {
  // Demoseite mit festen Gerichten («Pizza», «Spaghetti Bolognese») und Terminen
  const DEMO = new URL("../harness/demo.html", import.meta.url).href;
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(2026, 10, 22, 14, 23));
  await p.goto(DEMO + "?sprache=de&dunkel=hell");
  await p.locator('[data-act="fpp-new"]').waitFor();
  await p.waitForTimeout(300);
  const week = await p.evaluate(() => {
    const root = document.querySelector("familienplaner-card").shadowRoot;
    const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
    const meals = [...root.querySelectorAll(".dcell .meal:not(.empty) span")];
    const pizza = meals.find((m) => m.textContent.trim() === "Pizza");
    return { n: meals.length, pizzaLines: pizza ? lines(pizza) : -1, wrap: meals[0] && getComputedStyle(meals[0]).overflowWrap, dir: meals[0] && getComputedStyle(meals[0].parentElement).flexDirection };
  });
  assert.ok(week.n > 0, "keine Gerichte auf der Demoseite");
  assert.equal(week.pizzaLines, 1, "«Pizza» bricht um");
  assert.equal(week.wrap, "normal");
  assert.equal(week.dir, "column");
  // lange Gerichte: höchstens zwei Zeilen mit «…», die Tageszeile wächst nicht
  const clamp = await p.evaluate(() => {
    const root = document.querySelector("familienplaner-card").shadowRoot;
    const span = root.querySelector(".dcell .meal:not(.empty) span");
    span.textContent = "Pizza";
    const lh = span.getBoundingClientRect().height;
    span.textContent = "Brunch, Knödel, Ente";
    return { clamp: getComputedStyle(span).webkitLineClamp, h: span.getBoundingClientRect().height, lh };
  });
  assert.equal(clamp.clamp, "2");
  assert.ok(clamp.h <= clamp.lh * 2 + 1, `Gericht höher als zwei Zeilen: ${JSON.stringify(clamp)}`);
  await p.locator('[data-act="view"][data-v="tag"]').click();
  await p.waitForTimeout(300);
  const day = await p.evaluate(() => {
    const root = document.querySelector("familienplaner-card").shadowRoot;
    return [...root.querySelectorAll(".tev")].map((ev) => {
      const tm = ev.querySelector(".tm"), b = ev.getBoundingClientRect(), t = tm.getBoundingClientRect();
      return { title: ev.querySelector(".tt").textContent.trim(), h: Math.round(t.height), inside: t.bottom <= b.bottom + 1, bis: getComputedStyle(tm.querySelector(".bis")).display };
    });
  });
  assert.ok(day.length >= 3, "zu wenige Termine in der Tagesansicht");
  for (const d of day) {
    assert.ok(d.h <= 18, `${d.title}: Uhrzeit bricht um (${d.h} px hoch)`);
    assert.ok(d.inside, `${d.title}: Uhrzeit abgeschnitten`);
    assert.equal(d.bis, "none", `${d.title}: in der schmalen Spalte nur die Anfangszeit`);
  }
  await ctx.close();
});

test("Termin-Dialog: Kalender gleich benannt wie Person → nur der Name; kurze Termine zeigen die Uhrzeit ganz", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(PAGE + "?voll=1");
  await page.evaluate(() => localStorage.setItem("fp-view", "woche"));
  await page.reload();
  await page.locator('[data-act="fpp-new"]').waitFor();
  const row = () => page.locator('#modal .dlg-b .row', { has: page.locator('ha-icon[icon="mdi:calendar-account"]') }).innerText();
  await chip("Yoga").click();
  assert.equal((await row()).trim(), "Mama");
  await page.locator('#modal .dlg-f [data-m="close"]').click();
  await page.locator('.ev', { hasText: "Meeting" }).first().click();
  assert.equal((await row()).trim(), "Papa · Papa Arbeit");
  await page.locator('#modal .dlg-f [data-m="close"]').click();

  for (const [w, h] of [[1920, 1080], [412, 915]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => localStorage.setItem("fp-view", "tag"));
    await page.reload();
    await page.locator('[data-act="fpp-new"]').waitFor();
    const r = await page.evaluate(() => {
      const root = document.querySelector("familienplaner-card").shadowRoot;
      const ev = [...root.querySelectorAll(".tev")].find((x) => x.textContent.includes("Telefonat"));
      const b = ev.getBoundingClientRect(), tm = ev.querySelector(".tm").getBoundingClientRect(), tt = ev.querySelector(".tt").getBoundingClientRect();
      const tmHidden = getComputedStyle(ev.querySelector(".tm")).display === "none";
      return { kurz: ev.classList.contains("kurz"), tmHidden, tmIn: tmHidden || tm.bottom <= b.bottom + 0.5 && tm.top >= b.top - 0.5, ttIn: tt.bottom <= b.bottom + 0.5, h: b.height };
    });
    assert.ok(r.kurz, `${w}px: Telefonat (30 min) nicht als kurz markiert`);
    if (w === 1920) assert.ok(!r.tmHidden, "breit genug: Uhrzeit sollte sichtbar sein");
    assert.ok(r.tmIn && r.ttIn, `${w}px: Text im kurzen Termin angeschnitten (${JSON.stringify(r)})`);
    await page.evaluate(() => document.querySelector("familienplaner-card").shadowRoot.querySelector(".tev.kurz").scrollIntoView({ block: "center" }));
    await shot(`26-kurzer-termin-${w}`);
  }
  await page.evaluate(() => localStorage.removeItem("fp-view"));
});

test("Kinderansicht auf dem Handy: «Belohnung wählen» bleibt im Sternenweg", async () => {
  const bad = [];
  for (const [w, h] of [[360, 640], [412, 915], [800, 1280], [1280, 860]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(PAGE + "?sterne=1&listen=1");
    await page.locator('[data-act="kidview"]').first().waitFor();
    await page.locator('[data-act="kidview"]').first().click();
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const root = document.querySelector("familienplaner-card").shadowRoot;
      const t = root.querySelector(".wboard .wpt"), b = root.querySelector(".wboard");
      if (!t) return null;
      const a = t.getBoundingClientRect(), c = b.getBoundingClientRect();
      return { text: t.textContent, out: Math.round(Math.max(a.right - c.right, c.left - a.left)) };
    });
    assert.ok(r, `${w}px: Sternenweg nicht gefunden`);
    if (r.out > 0) bad.push(`${w}px: «${r.text}» ragt ${r.out} px aus dem Sternenweg`);
    if (w <= 412) await shot(`27-kinderansicht-${w}`);
  }
  assert.deepEqual(bad, []);
});

test("Essen im dunklen Design: Hauptknöpfe gut lesbar", async () => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto(PAGE + "?dunkel=dunkel&listen=1");
  await page.locator('[data-act="essen"]').click();
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    return [...document.querySelector("familienplaner-card").shadowRoot.querySelectorAll("#kid .btn:not(.ghost)")].map((el) => {
      const cs = getComputedStyle(el), a = lum(cs.color), b = lum(cs.backgroundColor);
      return { text: el.textContent.trim(), k: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(1) };
    });
  });
  assert.ok(r.length, "kein Hauptknopf gefunden");
  for (const x of r) assert.ok(x.k >= 4.5, `«${x.text}»: Kontrast ${x.k}:1`);
  await shot("28-essen-dunkel");
});

// ---------- Antippen einer freien Stelle ----------
test("Antippen einer freien Stelle: Woche → Person und Tag, Tag → zusätzlich Uhrzeit, Termin bleibt Termin", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(PAGE);
  await page.evaluate(() => { localStorage.setItem("fp-view", "woche"); localStorage.removeItem("fpp-last"); });
  await page.reload();
  await page.locator('[data-act="fpp-new"]').waitFor();
  const form = () => page.evaluate(() => {
    const r = document.querySelector("familienplaner-card").shadowRoot;
    return { who: r.querySelector('#modal [data-m="fpp-who"].on')?.textContent.trim(), d1: r.querySelector("#fpp-d1")?.value, t1: r.querySelector("#fpp-t1")?.value, t2: r.querySelector("#fpp-t2")?.value };
  });
  const closeDlg = () => page.evaluate(() => { const m = document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal"); m.innerHTML = ""; });

  // Woche: Kind, übermorgen (2026-12-10), freie Zelle
  const cell = page.locator('.pcell[data-slot-key="p2"][data-slot-day="2026-12-10"]');
  const box = await cell.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 6);
  assert.deepEqual(await form(), { who: "Kind", d1: "2026-12-10", t1: "09:00", t2: "10:00" });
  await shot("29-antippen-woche");
  await closeDlg();

  // Familienband morgen (Ausflug) → Familie
  const band = page.locator('.band[data-slot-day="2026-12-09"]');
  const bb = await band.boundingBox();
  await page.mouse.click(bb.x + bb.width - 10, bb.y + bb.height / 2);
  assert.equal((await form()).who, "Familie");
  await closeDlg();

  // Datumszelle eines Tages ohne Familienband (2026-12-11) → Familie an diesem Tag
  const dc = page.locator('.dcell[data-slot-day="2026-12-11"]');
  const db = await dc.boundingBox();
  await page.mouse.click(db.x + db.width / 2, db.y + 12);
  assert.deepEqual(await form(), { who: "Familie", d1: "2026-12-11", t1: "09:00", t2: "10:00" });
  await closeDlg();
  // Essen-Knopf in der Datumszelle bleibt Essen
  await dc.locator('[data-act="meal"]').first().click();
  assert.equal(await page.locator("#fpp-title").count(), 0);
  await closeDlg();

  // Termin in der Zelle öffnet weiterhin den Termin
  await chip("Yoga").click();
  assert.match(await dialog().innerText(), /Yoga/);
  assert.equal(await page.locator("#fpp-title").count(), 0);
  await closeDlg();

  // Tag: Papa, 14:00–14:30 antippen → 14:00
  await page.evaluate(() => localStorage.setItem("fp-view", "tag"));
  await page.reload();
  await page.locator('[data-act="fpp-new"]').waitFor();
  const col = page.locator('.tcol[data-slot-key="p1"]');
  const h0 = +(await col.getAttribute("data-slot-h0"));
  await col.scrollIntoViewIfNeeded();
  const cb = await col.boundingBox();
  await page.evaluate(() => document.querySelector("familienplaner-card").shadowRoot.querySelector('.tcol[data-slot-key="p1"]').scrollIntoView({ block: "start" }));
  const cb2 = await col.boundingBox();
  await page.mouse.click(cb2.x + cb2.width / 2, cb2.y + (14 - h0) * 60 + 10);
  assert.deepEqual(await form(), { who: "Papa", d1: "2026-12-08", t1: "14:00", t2: "15:00" });
  await shot("29-antippen-tag");
  await closeDlg();
  await page.evaluate(() => localStorage.removeItem("fp-view"));
});

// ---------- Familienband: Termine so hoch wie in den Personenspalten ----------
test("Familienband: Familientermine nicht auf die Höhe der Datumszelle gestreckt, Personenzellen reichen bis unten", async () => {
  await page.setViewportSize({ width: 2200, height: 1000 });
  await page.goto(PAGE + "?kompakt=1&voll=1");
  await page.evaluate(() => localStorage.setItem("fp-view", "woche"));
  await page.reload();
  await page.locator('[data-act="fpp-new"]').waitFor();
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const root = document.querySelector("familienplaner-card").shadowRoot;
    const h = (e) => Math.round(e.getBoundingClientRect().height);
    const rows = [...root.querySelectorAll(".wrow")].filter((w) => w.querySelector(".band .ev"));
    return {
      n: rows.length,
      band: rows.flatMap((w) => [...w.querySelectorAll(".band .ev:not(.bg)")].map(h)),
      pers: [...root.querySelectorAll(".pcell .ev:not(.bg)")].map(h),
      gap: rows.map((w) => Math.max(...[...w.querySelectorAll(".pcell:not(.hid)")].map((c) => Math.round(w.getBoundingClientRect().bottom - c.getBoundingClientRect().bottom)))),
    };
  });
  // Hover-Ton wie in den Personenspalten
  const fb = page.locator('.band[data-act="slot"]').first();
  const bb = await fb.boundingBox();
  await page.mouse.move(bb.x + bb.width - 8, bb.y + bb.height / 2);
  assert.notEqual(await fb.evaluate((e) => getComputedStyle(e).backgroundColor), "rgba(0, 0, 0, 0)", "Familienband ohne Hover-Ton");
  await page.mouse.move(0, 0);
  await shot("30-familienband");
  assert.ok(r.n >= 3, "Testwoche mit mehreren Familientagen");
  const ref = Math.max(...r.pers);
  for (const x of r.band) assert.ok(x <= ref + 1, `Familientermin ${x}px höher als Personentermin ${ref}px`);
  for (const g of r.gap) assert.ok(g <= 1, `Personenzelle endet ${g}px über dem Zeilenende (Antippfläche)`);
  await page.evaluate(() => localStorage.removeItem("fp-view"));
  await page.setViewportSize({ width: 1280, height: 860 });
});
