import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const art=html.split("// BEGIN PASS 96 — FLIGHT REALM ARCHITECTURE")[1]?.split("// END PASS 96 — FLIGHT REALM ARCHITECTURE")[0];
const css=html.split("/* BEGIN PASS 96 — TOUCH-FIRST FLIGHT AND COMMAND LAYOUT */")[1]?.split("/* END PASS 96 — TOUCH-FIRST FLIGHT AND COMMAND LAYOUT */")[0];
assert.ok(art&&css,"Pass96 art and mobile styles must load");
const {flightRealmArchitectureProfile,paintFlightRealmArchitecture}=
vm.runInNewContext(art+"\n({flightRealmArchitectureProfile,paintFlightRealmArchitecture})",{
 reachFidelityRandom:(seed,n)=>((Math.imul(seed^n,2654435761)>>>0)/4294967295)
});
const types=["innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
for(let i=0;i<types.length;i++){
 const system={seed:1301,archetype:{key:types[i]},specialType:i>=6?types[i]:undefined};
 const p=flightRealmArchitectureProfile(system,{graphics:"High"});
 assert.equal(p.form,i);
 assert.equal(p.count,10);assert.equal(p.sheets,3);
 assert.deepEqual(JSON.parse(JSON.stringify(p)),JSON.parse(JSON.stringify(flightRealmArchitectureProfile(system,{graphics:"High"}))));
 assert.equal(flightRealmArchitectureProfile(system,{graphics:"Low"}).sheets,1);
 assert.equal(flightRealmArchitectureProfile(system,{graphics:"Medium"}).count,6);
 assert.equal(flightRealmArchitectureProfile(system,{graphics:"High",performanceMode:"Battery Saver"}).sheets,1);
}
let saves=0,restores=0,shapes=0,strokes=0;
const gradient={addColorStop(){}};
const c={
 save(){saves++},restore(){restores++},translate(){},rotate(){},
 createLinearGradient(){return gradient},beginPath(){shapes++},moveTo(){},lineTo(){},closePath(){},fill(){},
 stroke(){strokes++},set fillStyle(v){assert.ok(v)},set strokeStyle(v){assert.ok(v)},set lineWidth(v){assert.ok(v>0)}
};
paintFlightRealmArchitecture(c,390,844,{seed:144,archetype:{key:"crystalReach"}},{graphics:"High"});
assert.ok(shapes>10&&strokes>10,"Draw actual layered structural geometry");
assert.equal(saves,restores,"Canvas state must balance");
const before=shapes;
paintFlightRealmArchitecture(c,390,844,{seed:144,archetype:{key:"crystalReach"}},{graphics:"Low"});
assert.ok(shapes>before);
assert.equal(saves,restores);
const beforeEmpty=shapes;
paintFlightRealmArchitecture(c,0,0,{seed:1},{graphics:"High"});
assert.equal(shapes,beforeEmpty);
assert.match(html,/if\(!tutorial\)paintFlightRealmArchitecture\(c,width,height,game\.system,game\.settings\)/);
for(const token of [
 "button.orbit-release,button.brake,button.touch",
 "white-space:nowrap!important",
 "overflow-wrap:normal!important",
 "word-break:keep-all!important",
 "hyphens:none!important",
 "display:flex!important",
 "min-width:78px!important",
 "max-width:900px",
 "max-width:380px",
 "100dvh",
 "overscroll-behavior:contain",
 "prefers-reduced-motion:reduce"
]) assert.ok(css.includes(token), "Missing layout guarantee: "+token);
assert.match(html,/id="orbitRelease"/);
assert.match(html,/id="touchBrake"/);
assert.match(html,/id="touchThrust"/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass96: eight seeded reach forms, cached geometric depth, quality caps, button wrapping and mobile command sheet passed.");
