import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 113 — REACH FLIGHT CURRENTS")[1]
 ?.split("// END PASS 113 — REACH FLIGHT CURRENTS")[0];
assert.ok(code,"Flight current implementation is present");
const {REACH_FLIGHT_CONDITIONS,reachFlightCurrent,applyReachFlightCurrent}=vm.runInNewContext(
 code+"\n({REACH_FLIGHT_CONDITIONS,reachFlightCurrent,applyReachFlightCurrent})",
 {Math,Number,Object});
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(REACH_FLIGHT_CONDITIONS).length,8);
const ship={x:1200,y:800,vx:3,vy:2,orbitLocked:false};
const vectors=[];
for(const family of families){
 const system={seed:128,archetype:{key:family},bodies:[]};
 const p=reachFlightCurrent(system,ship,250);
 assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));
 assert.ok(Math.hypot(p.x,p.y)<=.003001,"A current is subtle and bounded");
 assert.deepEqual(JSON.stringify(p),JSON.stringify(reachFlightCurrent(system,ship,250)),
  "Current depends on position and simulation time, not randomness");
 vectors.push([p.x.toFixed(6),p.y.toFixed(6)].join(","));
 const copy={...ship};applyReachFlightCurrent(system,copy,250,1);
 assert.ok(Math.hypot(copy.vx-ship.vx,copy.vy-ship.vy)<=.003001);
 const slow={...ship,vx:.5,vy:.4};
 assert.equal(reachFlightCurrent(system,slow,250).x,0,"Slow maneuvering remains steady");
 const dock={...ship,orbitLocked:true};
 assert.equal(reachFlightCurrent(system,dock,250).x,0,"Orbit lock is untouched");
 const approach={...ship};
 system.bodies=[{x:1250,y:810,radius:60}];
 assert.equal(reachFlightCurrent(system,approach,250).x,0,"Body approach is protected");
 system.bodies=[];
 const noTime={...ship};applyReachFlightCurrent(system,noTime,250,NaN);
 assert.equal(noTime.vx,ship.vx,"Invalid dt cannot mutate ship");
}
assert.ok(new Set(vectors).size>=6,"Reach currents must have distinct behaviors");
assert.equal(reachFlightCurrent({isTutorial:true,specialType:"parallel"},ship,250).x,0);
assert.equal(reachFlightCurrent({specialType:"unknown"},ship,250).x,0);
assert.equal(reachFlightCurrent({specialType:"parallel",bodies:[]},{...ship,x:NaN},250).x,0);
assert.match(html,/applyReachFlightCurrent\(game\.system,s,t,dt\)/);
assert.match(html,/Flight condition:/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 113: eight deterministic flight environments, safe approaches, orbit/tutorial isolation and bounded forces passed.");
