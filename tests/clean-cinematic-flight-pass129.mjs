import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 129 — QUIET CINEMATIC FLIGHT")[1]
 ?.split("// END PASS 129 — QUIET CINEMATIC FLIGHT")[0];
assert.ok(code,"Clean flight renderer is bundled");
const paint=[];
const ctx={
 save(){},restore(){},clip(){},stroke(){paint.push("edge")},
 fillRect(){paint.push("light")},createLinearGradient(){return {addColorStop(){}}},
 createRadialGradient(){return {addColorStop(){}}}
};
const game={settings:{graphics:"High",motion:"On"}};
const api=vm.runInNewContext(code+
 "\n({curatedFlightBudget,drawCuratedFormationFinish})",
 {game,ctx,Math,betweenContourPath(){paint.push("contour")}});
const compact=v=>({...v});
assert.deepEqual(compact(api.curatedFlightBudget({graphics:"High",motion:"On"})),
 {strata:2,motifs:1,glints:2,formation:2,motion:true});
assert.deepEqual(compact(api.curatedFlightBudget({graphics:"Medium",motion:"Reduced"})),
 {strata:1,motifs:1,glints:2,formation:1,motion:false});
assert.deepEqual(compact(api.curatedFlightBudget({graphics:"Low"})),
 {strata:0,motifs:0,glints:0,formation:0,motion:false});
assert.equal(api.curatedFlightBudget({performanceMode:"Battery Saver"}).formation,0);
assert.doesNotThrow(()=>api.drawCuratedFormationFinish({type:"planet"},{x:80,y:80},40));
assert.ok(paint.includes("light")&&paint.includes("contour")&&paint.includes("edge"));
paint.length=0;
api.drawCuratedFormationFinish({type:"star"},{x:80,y:80},40);
assert.equal(paint.length,0,"Stars are not restyled as formations");
assert.match(html,/for\(let i=0;i<Math\.min\(p\.strata,2\);i\+\+\)/);
assert.match(html,/for\(let i=0;i<Math\.min\(p\.glints,3\);i\+\+\)/);
assert.match(html,/for\(let i=0;i<Math\.min\(p\.count,1\);i\+\+\)/);
assert.match(html,/drawCuratedFormationFinish\(b,p,r\)/);
assert.match(html,/drawPremiumCrossingDepth\(\);\s*drawLivingReachStructures\(\);/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,src] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(src),"Game scripts parse");
console.log("Pass 129: sparse scene motifs and unified formation shading passed");
