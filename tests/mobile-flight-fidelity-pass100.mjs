import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const art=html.split("// BEGIN PASS 100 — DISTANT DIMENSIONAL SHEAR")[1]?.split("// END PASS 100 — DISTANT DIMENSIONAL SHEAR")[0];
const css=html.split("/* BEGIN PASS 100 — MOBILE INSTRUMENT HIERARCHY */")[1]?.split("/* END PASS 100 — MOBILE INSTRUMENT HIERARCHY */")[0];
assert.ok(art&&css,"Pass 100 art and mobile declarations must exist");
const game={system:{seed:1303,archetype:{key:"crystalReach"},isTutorial:false},settings:{graphics:"High",motion:"On"}};
const trace={strokes:0,save:0,restore:0,bezier:0,paths:[],gradients:[],parallax:0};
const ctx={
 save(){trace.save++},restore(){trace.restore++},
 beginPath(){trace.paths.push([])},moveTo(x,y){trace.paths.at(-1).push([x,y])},
 bezierCurveTo(){trace.bezier++},quadraticCurveTo(){},stroke(){trace.strokes++},
 createLinearGradient(x,y,x1,y1){trace.gradients.push([x,y,x1,y1]);return {addColorStop(){}}},
 set strokeStyle(v){assert.ok(v)},set lineWidth(v){assert.ok(v>0)}
};
const base={game,ctx,W:390,H:844,t:1400,cam:{x:160,y:20},
 activeVisualTheme:{accent:"#c4ad8a",accent2:"#8baabf"},sectorVisualTheme:()=>({accent:"#c4ad8a",accent2:"#8baabf"}),
 reachFidelityRandom:(seed,n)=>(Math.imul((seed^n)>>>0,2654435761)>>>0)/4294967295,
 backdropParallax:()=>{trace.parallax++;return {x:5,y:-6}},
 rgba:(color,alpha)=>color+":"+alpha};
const {flightShearProfile,drawFlightShear}=vm.runInNewContext(art+"\n({flightShearProfile,drawFlightShear})",base);
const families=["innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
for(let i=0;i<families.length;i++){
 const system={seed:1777,archetype:{key:families[i]},specialType:i>=6?families[i]:undefined};
 assert.equal(flightShearProfile(system,{graphics:"High"}).form,i);
 assert.equal(flightShearProfile(system,{graphics:"High"}).count,7);
 assert.equal(flightShearProfile(system,{graphics:"Medium"}).count,4);
 assert.equal(flightShearProfile(system,{graphics:"Low"}).count,2);
 assert.equal(flightShearProfile(system,{graphics:"High",performanceMode:"Battery Saver"}).count,2);
 assert.equal(flightShearProfile(system,{graphics:"High",motion:"Reduced"}).motion,false);
 assert.equal(flightShearProfile(system,{graphics:"Low"}).motion,false);
}
drawFlightShear();
assert.equal(trace.strokes,11,"High quality must cap shear geometry at 11 strokes");
assert.equal(trace.save,trace.restore,"Rendering must balance canvas state");
assert.ok(trace.bezier>0,"The background must draw actual curved depth features");
const prior=JSON.stringify(trace.gradients);
trace.gradients.length=0;drawFlightShear();
assert.equal(JSON.stringify(trace.gradients),prior,"Seed and camera must render deterministic sky geometry");
trace.gradients.length=0;game.system={seed:1304,archetype:{key:"gasFrontier"}};
drawFlightShear();
assert.notEqual(JSON.stringify(trace.gradients),prior,"Distinct reaches must have a different visual profile");
game.settings={graphics:"Low",motion:"On"};const before=trace.strokes,parallaxBefore=trace.parallax;
drawFlightShear();
assert.equal(trace.strokes-before,3,"Low quality must cap overlay at three strokes");
assert.equal(trace.parallax,parallaxBefore,"Battery-safe rendering avoids moving parallax");
game.settings={graphics:"High",motion:"Reduced"};const noMotion=trace.parallax;
drawFlightShear();assert.equal(trace.parallax,noMotion,"Reduced motion suppresses parallax");
game.system.isTutorial=true;const skipped=trace.strokes;
drawFlightShear();assert.equal(trace.strokes,skipped,"Existing tutorial sky is untouched");
assert.match(html,/drawReachDepth\(\);\s*drawFlightShear\(\);\s*drawAbyssMotion\(\);/);
for(const token of ["max-width:900px","max-width:380px","min-height:44px!important","overflow-x:auto","scroll-snap-type:x proximity","white-space:nowrap!important","prefers-reduced-motion:reduce"])
 assert.ok(css.includes(token),"Missing narrow-screen layout guarantee: "+token);
assert.match(html,/SAVE_VERSION = 20/,"Save schema cannot change");
console.log("Pass 100: eight reach-specific shear profiles, bounded draw counts, parallax, reduced motion, tutorial isolation and mobile touch sizing passed.");
