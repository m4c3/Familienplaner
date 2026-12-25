import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCard } from "./helpers/load.mjs";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const BASE = new URL("../dist/familienplaner-card.js", import.meta.url).pathname;
const { ctx } = loadCard(new URL("../dist/familienplaner-plus.js", import.meta.url).pathname);
const proto = ctx.customElements.get("familienplaner-card").prototype;
const id = "calendar.test";
const s = new Date("2026-07-01T00:00:00Z"), e = new Date("2026-07-02T00:00:00Z");
const raw = summary => ({summary, uid:summary, start:{dateTime:"2026-07-01T10:00:00Z"},end:{dateTime:"2026-07-01T11:00:00Z"}});
const titles = list => Array.from(list, x=>x.title);
const deferred = () => { let resolve,reject; const promise = new Promise((a,b)=>{resolve=a;reject=b}); return {promise,resolve,reject}; };
function card(callApi) {
  return {_hass:{callApi},_calWindow:()=>[s,e],_norm:proto._norm,_fetchCal:proto._fetchCal,_getCal:proto._getCal,_calInvalidate:proto._calInvalidate};
}
test("Calendar cache: concurrent identical requests share one fetch", async()=>{
  const d=deferred(); let count=0;
  const c=card(()=>{count++;return d.promise});
  const a=c._getCal(id,s,e), b=c._getCal(id,s,e);
  d.resolve([raw("A")]);
  assert.deepEqual(titles(await a),["A"]); assert.deepEqual(titles(await b),["A"]);
  assert.equal(count,1);
});
test("Calendar cache: old request cannot overwrite newer result after invalidation", async()=>{
  const a=deferred(), b=deferred(); let i=0;
  const c=card(()=>[a,b][i++].promise);
  const first=c._getCal(id,s,e);
  await Promise.resolve();
  c._calInvalidate(id);
  const second=c._getCal(id,s,e);
  b.resolve([raw("new")]); assert.deepEqual(titles(await second),["new"]);
  a.resolve([raw("old")]); await first;
  assert.deepEqual(titles(await c._getCal(id,s,e)),["new"]);
});
test("Calendar cache: failed refresh preserves last good result and retries",async()=>{
  let i=0; const c=card(async()=>{if(++i===2)throw Error("offline");return i===1?[raw("saved")]:[]});
  assert.deepEqual(titles(await c._getCal(id,s,e)),["saved"]);
  c._calInvalidate(id);
  assert.deepEqual(titles(await c._getCal(id,s,e)),["saved"]);
  assert.equal(c._cc[id],undefined);
  assert.deepEqual(titles(await c._getCal(id,s,e)),[]);
  assert.equal(i,3);
});
test("Calendar cache: invalid event does not remove valid ones",async()=>{
  const c=card(async()=>[{},raw("valid"),{...raw("broken"),start:{dateTime:"invalid"}}]);
  assert.deepEqual(titles(await c._getCal(id,s,e)),["valid"]);
});
test("Calendar cache: snapshot fallback on initial failure",async()=>{
  const c=card(async()=>{throw Error("offline")});
  c._events={p0:[c._norm(raw("snapshot"),id)]};
  assert.deepEqual(titles(await c._getCal(id,s,e)),["snapshot"]);
});
test("Calendar fetch: errors are thrown, not turned into an empty calendar",async()=>{
  const c=card(async()=>{throw Error("offline")});
  await assert.rejects(c._fetchCal(id,s,e),/offline/);
  await assert.rejects(card(async()=>({error:"x"}))._fetchCal(id,s,e),/Ungültige Antwort/);
});
test("School holidays: a failed load keeps the previous holidays",async()=>{
  // Basis mit Zugriff auf die interne Ferienliste laden (nur für diesen Test)
  const src=readFileSync(BASE,"utf8").replace(/\n\}\)\(\);\s*$/,"\n  globalThis.__ferien = () => alleFerien();\n})();\n");
  const file=join(mkdtempSync(join(tmpdir(),"fp-")),"card.js"); writeFileSync(file,src);
  const {ctx:c2}=loadCard(file);
  const p2=c2.customElements.get("familienplaner-card").prototype;
  let fail=false;
  const c={_hass:{callApi:async()=>{if(fail)throw Error("offline");return [{summary:"Sommerferien",uid:"f",start:{date:"2026-07-01"},end:{date:"2026-07-10"}}]}},
    _config:{schulferien_kalender:id},_cals:()=>[id],_norm:p2._norm,_fetchCal:p2._fetchCal};
  await p2._loadFerienKalender.call(c);
  const before=JSON.stringify(c2.__ferien());
  assert.match(before,/Sommerferien/);
  fail=true;
  await p2._loadFerienKalender.call(c);
  assert.equal(JSON.stringify(c2.__ferien()),before);
});
