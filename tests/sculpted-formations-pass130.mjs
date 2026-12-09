import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 130 — SCULPTED FORMATION VOLUMES")[1]
 ?.split("// END PASS 130 — SCULPTED FORMATION VOLUMES")[0];
assert.ok(code,"Pass 130 renderer is included");
const calls=[];
const ctx={
 save(){calls.push("save")},restore(){calls.push("restore")},translate(){},
 beginPath(){},moveTo(){},lineTo(){},closePath(){},
 fill(){calls.push("fill")},stroke(){calls.push("stroke")},
 clip(){calls.push("clip")},
 createLinearGradient(){return {addColorStop(){}};}
};
const game={settings:{graphics:"High",motion:"On"}};
const api=vm.runInNewContext(code+
 "\n({sculptedFormationBudget,sculptedFormationProfile,drawSculptedFormationDepth,drawSculptedFormationSurface})",
 {Math,Number,game,ctx,
  betweenFormationProfile:b=>({kind:(b.featureSeed||0)%7}),
  premiumVisualNoise:(seed,index)=>((seed*13+index*7)%103)/103,
  betweenContourPath(){calls.push("contour")},
  rgba:(color,alpha)=>color+":"+alpha,
  light:(color,amount)=>color+":"+amount});
const budget=v=>({...v});
assert.deepEqual(budget(api.sculptedFormationBudget({graphics:"High"})),
 {depth:2,seams:2,specular:true});
assert.deepEqual(budget(api.sculptedFormationBudget({graphics:"Medium"})),
 {depth:1,seams:1,specular:true});
assert.deepEqual(budget(api.sculptedFormationBudget({graphics:"Low"})),
 {depth:0,seams:0,specular:false});
assert.equal(api.sculptedFormationBudget({performanceMode:"Battery Saver"}).depth,0);
const b={type:"planet",featureSeed:307,color:"#758a9c"};
assert.deepEqual({...api.sculptedFormationProfile(b)},{...api.sculptedFormationProfile(b)});
assert.notEqual(api.sculptedFormationProfile({...b,featureSeed:308}).seed,307);
assert.doesNotThrow(()=>api.drawSculptedFormationDepth(b,{x:90,y:100},38));
assert.doesNotThrow(()=>api.drawSculptedFormationSurface(b,{x:90,y:100},38));
assert.ok(calls.includes("fill")&&calls.includes("stroke")&&calls.includes("clip"));
calls.length=0;
api.drawSculptedFormationSurface({...b,type:"star"},{x:90,y:100},38);
api.drawSculptedFormationDepth({...b,type:"star"},{x:90,y:100},38);
assert.equal(calls.length,0);
game.settings={graphics:"Low"};calls.length=0;
api.drawSculptedFormationDepth(b,{x:90,y:100},38);
api.drawSculptedFormationSurface(b,{x:90,y:100},38);
assert.equal(calls.length,0);
assert.match(html,/function drawFrontierGlobe\(b,p,r\)\{\s*drawSculptedFormationDepth\(b,p,r\)/);
assert.match(html,/drawCuratedFormationFinish\(b,p,r\);\s*drawSculptedFormationSurface\(b,p,r\)/);
assert.match(html,/function drawUnchartedBody\(b, p, r\) \{\s*drawFrontierGlobe\(b,p,r\);\s*drawSculptedFormationSurface\(b,p,r\)/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,src] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(src),"Game scripts parse");
console.log("Pass 130: seeded formation depth, contour clipping and graphics budgets passed");
