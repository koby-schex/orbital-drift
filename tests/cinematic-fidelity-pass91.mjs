import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=html.split("// BEGIN PASS 91 — SEEDED REACH ARCHITECTURE")[1]?.split("// END PASS 91 — SEEDED REACH ARCHITECTURE")[0];
const css=html.split("/* BEGIN PASS 91 — CINEMATIC INSTRUMENT FINISH */")[1]?.split("/* END PASS 91 — CINEMATIC INSTRUMENT FINISH */")[0];
assert.ok(js&&css,"Offline visual pass must be present");
assert.match(html,/paintCinematicReachArchitecture\(c,width,height,game\.system,game\.settings\)/);
assert.match(html,/paintCinematicFormationFacets\(ctx,b,p\.x,p\.y,r,game\.settings\)/);
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/:focus-visible/);
assert.match(html,/SAVE_VERSION = 20/);
assert.doesNotMatch(js,/requestAnimationFrame|fetch\(|setInterval|document\.|Math\.random/);
const helpers=vm.runInNewContext(js+"\n({cinematicReachFidelity,reachFidelityRandom,paintCinematicReachArchitecture,paintCinematicFormationFacets})",{
  abyssalProfile:()=>({light:"#aabbcc",dust:"#7799aa"}),
  rgba:(hex,opacity)=>"rgba(100,120,140,"+opacity+")",
  betweenContourPath:(c)=>{c.beginPath();c.moveTo(0,0);c.lineTo(1,1);}
});
const Q=helpers.cinematicReachFidelity;
assert.equal(Q({graphics:"Low"}).planes,2);
assert.equal(Q({graphics:"High"}).planes,7);
assert.equal(Q({graphics:"Medium"}).facets,3);
assert.equal(Q({graphics:"High",performanceMode:"Battery Saver"}).facets,0);
assert.equal(helpers.reachFidelityRandom(99,17),helpers.reachFidelityRandom(99,17));
assert.notEqual(helpers.reachFidelityRandom(99,17),helpers.reachFidelityRandom(100,17));
let ops=0,saves=0,restores=0;
const gradient={addColorStop(){ops++}};
const c={
 save(){saves++},restore(){restores++},translate(){ops++},rotate(){ops++},
 createLinearGradient(){return gradient},createRadialGradient(){return gradient},
 fillRect(){ops++},beginPath(){ops++},moveTo(){ops++},lineTo(){ops++},
 closePath(){ops++},fill(){ops++},stroke(){ops++},clip(){ops++},
 set fillStyle(v){assert.ok(v)},set strokeStyle(v){assert.ok(v)},set lineWidth(v){assert.ok(v>0)}
};
helpers.paintCinematicReachArchitecture(c,390,844,{seed:1327},{graphics:"High"});
helpers.paintCinematicFormationFacets(c,{type:"planet",featureSeed:142},150,200,45,{graphics:"Medium"});
assert.ok(ops>30,"Rendering pass must actually draw geometry");
assert.equal(saves,restores,"Rendering must restore all canvas state");
const drawn=ops;helpers.paintCinematicFormationFacets(c,{type:"star",featureSeed:142},150,200,45,{graphics:"High"});
assert.equal(ops,drawn,"Stars must not be re-sculpted as formations");
helpers.paintCinematicReachArchitecture(c,0,844,{seed:1},{graphics:"High"});
assert.equal(ops,drawn,"Zero-sized render targets must be ignored");
assert.equal(saves,restores);
console.log("Pass 91 cinematic rendering budget, deterministic geometry and interface tests passed");
