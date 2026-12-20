// Focused cross-browser regression tests, independent of screenshot/layout suite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
const PAGE = new URL("../harness/index.html", import.meta.url).href;
const engine = process.env.FPP_BROWSER || "chromium";
const browserType = { chromium, firefox, webkit }[engine];
if (!browserType) throw new Error("Unknown browser: " + engine);
async function run(fn, zone = "Europe/Berlin") {
  const browser = await browserType.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "de-DE", timezoneId: zone });
    await page.clock.setFixedTime(new Date("2026-12-08T15:00:00Z"));
    await page.goto(PAGE);
    await page.locator('[data-act="fpp-new"]').waitFor();
    await fn(page);
  } finally { await browser.close(); }
}
const save = p => p.locator('[data-m="fpp-save"]');
const writes = p => p.evaluate(() => window.__calls.filter(x => x.type.startsWith("calendar/event/")));
const editYoga = async p => {
  await p.locator('[data-act="ev"]', { hasText: "Yoga" }).first().click();
  await p.locator('[data-m="fpp-edit"]').click();
  await p.locator('[data-m="fpp-who"]', { hasText: "Papa" }).click();
};
test("Move cancellation sends no writes", () => run(async p => {
  await editYoga(p);
  p.once("dialog", d => d.dismiss());
  await save(p).click();
  assert.equal((await writes(p)).length, 0);
  assert.ok(await save(p).isVisible());
}));
test("Partial move retries only deletion, without duplicate creation", () => run(async p => {
  await editYoga(p);
  await p.evaluate(() => { window.__failNext = "calendar/event/delete"; });
  p.once("dialog", d => d.accept());
  await save(p).click();
  await p.locator("#modal .flash", {hasText:"nicht gelöscht"}).waitFor();
  assert.equal(await save(p).innerText(), "Löschen erneut versuchen");
  await save(p).click();
  await p.locator("#modal .dlg").waitFor({state:"detached"});
  assert.deepEqual((await writes(p)).map(x=>x.type), ["calendar/event/create","calendar/event/delete","calendar/event/delete"]);
  const counts = await p.evaluate(() => ["calendar.mama","calendar.papa"].map(id=>window.__store[id].filter(e=>e.summary==="Yoga").length));
  assert.deepEqual(counts,[0,1]);
}));
test("Pending write blocks dismissal and duplicate submission", () => run(async p => {
  await p.locator('[data-act="fpp-new"]').click();
  await p.locator("#fpp-title").fill("Regression");
  await p.evaluate(() => { window.__writeGate = new Promise(resolve => { window.__releaseWrite = resolve; }); });
  await save(p).click();
  await p.waitForFunction(()=>window.__calls.some(x=>x.type==="calendar/event/create"));
  assert.equal(await save(p).isEnabled(),false);
  assert.equal(await p.locator('#modal .dlg-f [data-m="close"]').isEnabled(),false);
  await p.evaluate(()=>document.querySelector("familienplaner-card").shadowRoot.querySelector("#modal .scrim").click());
  assert.ok(await save(p).isVisible());
  await p.evaluate(()=>window.__releaseWrite());
  await p.locator("#modal .dlg").waitFor({state:"detached"});
  assert.equal((await writes(p)).length,1);
}));
test("Repeated DST time requires explicit offset", () => run(async p => {
  await p.locator('[data-act="fpp-new"]').click();
  await p.locator("#fpp-title").fill("Winterzeit");
  await p.evaluate(()=>{
    const r=document.querySelector("familienplaner-card").shadowRoot;
    for(const [id,value] of Object.entries({"fpp-d1":"2026-10-25","fpp-t1":"02:30","fpp-d2":"2026-10-25","fpp-t2":"04:00"})) r.getElementById(id).value=value;
    r.getElementById("fpp-t2").dispatchEvent(new Event("change"));
  });
  await save(p).click();
  await p.locator("#modal .flash",{hasText:"zweimal"}).waitFor();
  assert.equal((await writes(p)).length,0);
  await p.locator("#fpp-choice1").selectOption("2026-10-25T02:30:00+01:00");
  await save(p).click();
  await p.locator("#modal .dlg").waitFor({state:"detached"});
  assert.equal((await writes(p))[0].event.dtstart,"2026-10-25T02:30:00+01:00");
}));
test("Display zone follows browser and saves correct offset", () => run(async p => {
  await p.locator('[data-act="fpp-new"]').click();
  assert.match(await p.locator(".fpp-form").innerText(), /America\/New_York/);
  await p.locator("#fpp-title").fill("Time zone");
  await p.evaluate(()=>{
    const r=document.querySelector("familienplaner-card").shadowRoot;
    for(const [id,value] of Object.entries({"fpp-d1":"2026-12-08","fpp-t1":"10:00","fpp-d2":"2026-12-08","fpp-t2":"11:00"})) r.getElementById(id).value=value;
  });
  await save(p).click();
  await p.locator("#modal .dlg").waitFor({state:"detached"});
  assert.equal((await writes(p))[0].event.dtstart,"2026-12-08T10:00:00-05:00");
},"America/New_York"));

test("Global calendar image switch preserves event editing and prevents image actions", () => run(async p => {
  await p.goto(PAGE + "?bilder=1&ohnebilder=1");
  const yoga = p.locator('[data-act="ev"]', {hasText:"Yoga"}).first();
  await yoga.waitFor();
  assert.equal(await yoga.getAttribute("data-lp"),null);
  assert.equal(await yoga.locator(".bgimg,.bgemo,.bgblur").count(),0);
  await yoga.click();
  assert.equal(await p.locator('#modal [data-m="bild"]').count(),0);
  assert.ok(await p.locator('[data-m="fpp-edit"]').isVisible());
  await p.locator('#modal .dlg-f [data-m="close"]').click();
  await p.locator('[data-act="view"][data-v="tag"]').click();
  await yoga.waitFor();
  assert.equal(await yoga.getAttribute("data-lp"),null);
  assert.equal(await yoga.locator(".bgimg,.bgemo,.bgblur").count(),0);
  await p.goto(PAGE + "?bilder=1");
  await yoga.waitFor();
  assert.equal(await yoga.getAttribute("data-lp"),"bild");
  await yoga.click();
  assert.ok(await p.locator('#modal [data-m="bild"]').isVisible());
}));
