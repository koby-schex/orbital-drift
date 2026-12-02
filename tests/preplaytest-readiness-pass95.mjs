import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function between(start,end){
  const a=html.indexOf(start);
  assert.ok(a>=0,"Missing "+start);
  const b=html.indexOf(end,a+start.length);
  assert.ok(b>a,"Missing "+end);
  return html.slice(a,b);
}
const validateSrc=between("      function validSavePayload(data) {","      // BEGIN PASS 95 — LEGACY RECOVERY SAFETY");
const valid=new Function("SAVE_VERSION",validateSrc+"\nreturn validSavePayload;")(20);
const base={version:20,resources:{Alloy:4},ship:{x:0,y:0,vx:0,vy:0,fuel:30},
  bodyStates:[{bodies:[{name:"Threshold"}]}]};
assert.equal(valid(base),true,"Existing and legacy valid saves must remain valid");
for(const shipPatch of [
  {fuel:-2},{maxFuel:0},{maxFuel:Infinity},{maxBoost:-1},{boost:NaN},
  {boost:-1},{hull:-2},{hull:Infinity},{vx:Infinity}
])assert.equal(valid({...base,ship:{...base.ship,...shipPatch}}),false,
  "Invalid physics or resources must be refused: "+Object.keys(shipPatch)[0]);
assert.equal(valid({...base,ship:{...base.ship,maxFuel:120,maxBoost:80,boost:70,hull:40}}),true);
assert.equal(valid({...base,bodyStates:Array.from({length:4097},()=>({bodies:[{name:"x"}]}))}),false);

const pass92=between("// BEGIN PASS 92 — FLIGHT RESPONSE AND FAST RECOVERY",
                     "// END PASS 92 — FLIGHT RESPONSE AND FAST RECOVERY");
const pass95=between("// BEGIN PASS 95 — LEGACY RECOVERY SAFETY",
                     "// END PASS 95 — LEGACY RECOVERY SAFETY");
const {flightTurnBlend,normalizePioneerRecovery}=
  vm.runInNewContext(pass92+"\n"+pass95+
  "\n({flightTurnBlend,normalizePioneerRecovery})",{
    clamp:(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
  });
assert.ok(flightTurnBlend(1,.75)<flightTurnBlend(1,1));
assert.ok(flightTurnBlend(1,1)<flightTurnBlend(1,1.25));
assert.ok(flightTurnBlend(60,1.25)<=.42);
assert.match(html,/flightTurnBlend\(dt, Math\.hypot\(touch\.x, touch\.y\)\)/);
const raw={phase:"outbound",time:24,duration:48,x:2,y:3,vx:0,vy:0,
  startX:2,startY:3,lastX:2,lastY:3,targetX:10,targetY:20};
const recovered=normalizePioneerRecovery(raw);
assert.equal(recovered.duration,7);
assert.equal(recovered.time,3.5);
assert.equal(recovered.targetX,10);
assert.equal(raw.duration,48,"Do not mutate original saved payload");
for(const [phase,oldDuration,newDuration] of [["outbound",48,7],["service",18,3],["returning",50,7]]){
  const result=normalizePioneerRecovery({...raw,phase,duration:oldDuration,time:oldDuration*.75});
  assert.equal(result.duration,newDuration);
  assert.equal(result.time,newDuration*.75);
  const current=normalizePioneerRecovery({...result});
  assert.equal(current.time,result.time,"New rescue saves must roundtrip");
}
assert.equal(normalizePioneerRecovery({...raw,targetX:Infinity}),null);
assert.equal(normalizePioneerRecovery({...raw,phase:"invalid"}),null);
assert.equal(normalizePioneerRecovery({...raw,duration:0}),null);
assert.match(html,/pioneerRescue = game\.frigate\.built \? hydratePioneerRescue\(d\.pioneerRescue\) : null/);
assert.match(html,/fuel: clamp\(d\.ship\.fuel,0,cls\.maxFuel\)/);
assert.match(html,/boost: clamp\(d\.ship\.boost \?\? 100,0,d\.ship\.maxBoost \|\| 100\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 95: touch sensitivity, legacy rescues, corrupted-save rejection and flight hydration passed.");
