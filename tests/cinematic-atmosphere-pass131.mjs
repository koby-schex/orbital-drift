import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const old=html.split("// BEGIN PASS 127 — CINEMATIC CROSSING MATERIALS")[1]
 ?.split("// END PASS 127 — CINEMATIC CROSSING MATERIALS")[0];
const code=html.split("// BEGIN PASS 131 — TONAL CINEMATIC ATMOSPHERE")[1]
 ?.split("// END PASS 131 — TONAL CINEMATIC ATMOSPHERE")[0];
assert.ok(old&&code,"Existing palette and new atmosphere renderer are bundled");
const calls=[];
const ctx={save(){calls.push("save")},restore(){calls.push("restore")},
 createRadialGradient(){calls.push("gradient");return {addColorStop(){}}},
 fillRect(){calls.push("fill")}};
const game={system:{seed:192,specialType:"crystalReach"},settings:{graphics:"High",motion:"On"}};
const api=vm.runInNewContext(old+"\n"+code+
 "\n({reachAtmosphereProfile,reachAtmosphereAnchor,drawReachAtmosphereGrade})",
 {Object,Math,Number,Array,ctx,game,W:390,H:844,t:5,cam:{x:10,y:20},
 rgba:(c,a)=>c+":"+a});
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(new Set(families.map(f=>api.reachAtmosphereProfile(
 {seed:192,specialType:f},{graphics:"High"}).color)).size,8);
for(const family of families){
 const sys={seed:192,specialType:family};
 const p=api.reachAtmosphereProfile(sys,{graphics:"High",motion:"On"});
 assert.equal(p.enabled,true);assert.equal(p.motion,true);
 assert.deepEqual({...api.reachAtmosphereAnchor(p.seed,390,844)},
  {...api.reachAtmosphereAnchor(p.seed,390,844)});
}
assert.equal(api.reachAtmosphereProfile(game.system,{graphics:"Medium"}).strength,.035);
assert.equal(api.reachAtmosphereProfile(game.system,{graphics:"Low"}).enabled,false);
assert.equal(api.reachAtmosphereProfile(game.system,{performanceMode:"Battery Saver"}).enabled,false);
assert.equal(api.reachAtmosphereProfile(game.system,{motion:"Reduced"}).motion,false);
api.drawReachAtmosphereGrade();
assert.equal(calls.filter(x=>x==="gradient").length,2);
assert.equal(calls.filter(x=>x==="fill").length,2);
game.settings={graphics:"Low"};calls.length=0;
api.drawReachAtmosphereGrade();assert.equal(calls.length,0);
game.settings={graphics:"High"};game.system={isTutorial:true,seed:5};
api.drawReachAtmosphereGrade();assert.equal(calls.length,0);
assert.match(html,/drawBackdrop\(\);\s*drawReachAtmosphereGrade\(\);\s*drawPremiumCrossingDepth\(\);/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,src] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(src),"Game scripts parse");
console.log("Pass 131: tonal lighting, eight palettes, seeded placement and low-power guard passed");
