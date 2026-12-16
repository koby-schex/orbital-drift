import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 127 — CINEMATIC CROSSING MATERIALS")[1]
 ?.split("// END PASS 127 — CINEMATIC CROSSING MATERIALS")[0];
assert.ok(code,"Pass 127 rendering code is bundled");
const ctx=new Proxy({
 save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},
 moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},ellipse(){},
 createLinearGradient(){return {addColorStop(){}};}
},{get:(obj,key)=>obj[key]});
const game={system:{seed:103,specialType:"innerForge"},ship:{vx:2,vy:1},
 settings:{graphics:"High",motion:"On"}};
const api=vm.runInNewContext(code+
 "\n({PREMIUM_REACH_LIGHT,premiumVisualProfile,premiumVisualNoise,drawPremiumCrossingDepth,drawPremiumFormationRelief,drawPremiumShipMaterial})",
 {Object,Math,Number,Array,game,W:390,H:844,t:3,cam:{x:0,y:0},ctx,
 rgba:(color,n)=>color+":"+n});
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(api.PREMIUM_REACH_LIGHT).length,8);
assert.equal(new Set(families.map(x=>api.PREMIUM_REACH_LIGHT[x][0])).size,8);
for(const family of families){
 const sys={seed:32,specialType:family};
 const h=api.premiumVisualProfile(sys,{graphics:"High",motion:"On"});
 assert.equal(h.strata,6);assert.equal(h.glints,12);assert.equal(h.relief,4);
 assert.equal(h.seed,api.premiumVisualProfile(sys,{graphics:"High"}).seed);
 assert.equal(api.premiumVisualNoise(h.seed,9),api.premiumVisualNoise(h.seed,9));
 assert.equal(api.premiumVisualProfile(sys,{graphics:"Low"}).strata,0);
 assert.equal(api.premiumVisualProfile(sys,{performanceMode:"Battery Saver"}).relief,0);
 assert.equal(api.premiumVisualProfile(sys,{motion:"Reduced"}).moving,false);
}
assert.doesNotThrow(()=>api.drawPremiumCrossingDepth());
assert.doesNotThrow(()=>api.drawPremiumFormationRelief({type:"planet",featureSeed:2},{x:80,y:90},35));
assert.doesNotThrow(()=>api.drawPremiumShipMaterial(ctx,1,{accent:"#ccddee"}));
assert.match(html,/drawBackdrop\(\);\s*drawReachAtmosphereGrade\(\);\s*drawPremiumCrossingDepth\(\);/);
assert.match(html,/drawPremiumFormationRelief\(b,p,r\)/);
assert.match(html,/drawPremiumShipMaterial\(ctx,sc,skin\)/);
assert.match(html,/BEGIN PASS 127 — PREMIUM MOBILE MATERIAL SYSTEM/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,src] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(src),"Game scripts parse");
console.log("Pass 127: reach-specific depth, mobile budgets, hull and formation relief passed");
