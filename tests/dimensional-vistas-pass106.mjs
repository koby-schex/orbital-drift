import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=html.split("// BEGIN PASS 106 — DISTINCT DIMENSIONAL VISTAS")[1]?.split("// END PASS 106 — DISTINCT DIMENSIONAL VISTAS")[0];
assert.ok(section,"Dimensional vista implementation exists");
const {dimensionalVistaProfile,paintDimensionalVista,DIMENSIONAL_VISTA_FAMILIES}=vm.runInNewContext(section+"\n({dimensionalVistaProfile,paintDimensionalVista,DIMENSIONAL_VISTA_FAMILIES})",{Math});
assert.equal(Object.keys(DIMENSIONAL_VISTA_FAMILIES).length,8);
const families=Object.keys(DIMENSIONAL_VISTA_FAMILIES);
assert.equal(new Set(families.map(f=>DIMENSIONAL_VISTA_FAMILIES[f].form)).size,8);
let strokes=0,restores=0,saves=0,draws=0;
const grad={addColorStop(){}},c={
 save(){saves++},restore(){restores++},translate(){},rotate(){},beginPath(){},moveTo(){},
 lineTo(){},bezierCurveTo(){},ellipse(){},closePath(){},stroke(){strokes++},
 fill(){},fillRect(){draws++},createRadialGradient(){return grad},
 set lineWidth(v){assert.ok(Number.isFinite(v)&&v>0)},set strokeStyle(v){assert.ok(v)},
 set fillStyle(v){assert.ok(v)}
};
for(const [i,f] of families.entries()){
 const system={seed:114+i,archetype:{key:f}};
 const hi=dimensionalVistaProfile(system,{graphics:"High"});
 const lo=dimensionalVistaProfile(system,{graphics:"Low"});
 assert.equal(hi.form,DIMENSIONAL_VISTA_FAMILIES[f].form);
 assert.equal(hi.count,5);assert.equal(lo.count,2);
 assert.deepEqual(JSON.stringify(hi),JSON.stringify(dimensionalVistaProfile(system,{graphics:"High"})));
 const before=strokes;
 paintDimensionalVista(c,390,844,system,{graphics:"High"});
 assert.equal(strokes-before,5,"Each scene has a fixed geometry budget");
 paintDimensionalVista(c,390,844,system,{graphics:"Low"});
 assert.equal(strokes-before,7,"Low power has fewer contours");
}
assert.equal(saves,restores,"Balanced canvas state");
assert.equal(draws,16,"One baked haze per scene");
assert.equal(dimensionalVistaProfile({isTutorial:true,seed:1,archetype:{key:"voidRim"}}),null);
assert.equal(dimensionalVistaProfile({seed:1,archetype:{key:"unknown"}}),null);
assert.match(html,/paintDimensionalVista\(c,width,height,game\.system,game\.settings\)/);
assert.match(html,/speed=Math\.min\(1,Math\.hypot/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 106: eight unique scene geometries, deterministic budget, battery/reduced motion and tutorial protection passed.");
