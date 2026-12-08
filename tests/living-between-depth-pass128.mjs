import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const oldCode=html.split("// BEGIN PASS 127 — CINEMATIC CROSSING MATERIALS")[1]
 ?.split("// END PASS 127 — CINEMATIC CROSSING MATERIALS")[0];
const newCode=html.split("// BEGIN PASS 128 — LIVING BETWEEN: DISTINCT REACH STRUCTURES")[1]
 ?.split("// END PASS 128 — LIVING BETWEEN: DISTINCT REACH STRUCTURES")[0];
assert.ok(oldCode&&newCode,"Both visual passes are available");
const calls=[];
const ctx={
 save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},
 moveTo(){calls.push("move")},lineTo(){},closePath(){},fill(){calls.push("fill")},
 stroke(){calls.push("stroke")},ellipse(){calls.push("ellipse")},
 strokeRect(){calls.push("rect")},bezierCurveTo(){calls.push("bezier")},
 createLinearGradient(){return {addColorStop(){}};}
};
const game={system:{seed:104,specialType:"innerForge"},settings:{graphics:"High",motion:"On"}};
const api=vm.runInNewContext(oldCode+"\n"+newCode+
 "\n({LIVING_REACH_MOTIFS,livingReachProfile,livingReachGeometry,drawLivingReachStructures})",
 {Object,Math,Number,Array,game,W:390,H:844,t:18,cam:{x:12,y:23},ctx,
 rgba:(color,alpha)=>color+":"+alpha});
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(api.LIVING_REACH_MOTIFS).length,8);
assert.equal(new Set(families.map(f=>api.LIVING_REACH_MOTIFS[f])).size,8);
for(const family of families){
 game.system={seed:104,specialType:family};
 const p=api.livingReachProfile(game.system,game.settings);
 assert.equal(p.count,4);
 const first=api.livingReachGeometry(p.seed,1);
 const repeated=api.livingReachGeometry(p.seed,1);
 assert.deepEqual({...first},{...repeated},"Geometry is deterministic");
 assert.ok(first.x>0&&first.x<1&&first.y>0&&first.y<1);
 calls.length=0;
 assert.doesNotThrow(()=>api.drawLivingReachStructures(),family);
 assert.ok(calls.length>0,family+" draws its distinct motif");
}
assert.equal(api.livingReachProfile(game.system,{graphics:"Medium"}).count,2);
assert.equal(api.livingReachProfile(game.system,{graphics:"Low"}).count,0);
assert.equal(api.livingReachProfile(game.system,{performanceMode:"Battery Saver"}).count,0);
assert.equal(api.livingReachProfile(game.system,{motion:"Reduced"}).drift,false);
game.settings={graphics:"Low"};
calls.length=0;api.drawLivingReachStructures();assert.equal(calls.length,0);
game.system={isTutorial:true,seed:22,specialType:"voidRim"};
game.settings={graphics:"High"};calls.length=0;
api.drawLivingReachStructures();assert.equal(calls.length,0);
assert.match(html,/drawPremiumCrossingDepth\(\);\s*drawLivingReachStructures\(\);/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,src] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(src),"Game scripts parse");
console.log("Pass 128: eight distinct deterministic reach motifs, mobile budgets and script syntax passed");
