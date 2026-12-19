import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCard } from "./helpers/load.mjs";
const { ctx } = loadCard(new URL("../dist/familienplaner-plus.js", import.meta.url).pathname);
const proto = ctx.__FP_PLUS__.Card.prototype;
const id = "calendar.test";
const s = new Date("2026-07-01T00:00:00Z"), e = new Date("2026-07-02T00:00:00Z");
const raw = summary => ({summary, uid:summary, start:{dateTime:"2026-07-01T10:00:00Z"},end:{dateTime:"2026-07-01T11:00:00Z"}});
const titles = list => Array.from(list, x=>x.title);
const deferred = () => { let resolve,reject; const promise = new Promise((a,b)=>{resolve=a;reject=b}); return {promise,resolve,reject}; };
function card(callApi) {
  return {_hass:{callApi},_calWindow:()=>[s,e],_norm:proto._norm,_getCal:proto._getCal,_calInvalidate:proto._calInvalidate};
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
