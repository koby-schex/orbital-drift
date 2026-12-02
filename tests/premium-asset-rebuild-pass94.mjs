import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=html.split("// BEGIN PASS 94 — CACHED HULL ATELIER AND DIMENSIONAL FORMATIONS")[1]?.split("// END PASS 94 — CACHED HULL ATELIER AND DIMENSIONAL FORMATIONS")[0];
const css=html.split("/* BEGIN PASS 94 — NATIVE COMMAND SURFACES */")[1]?.split("/* END PASS 94 — NATIVE COMMAND SURFACES */")[0];
assert.ok(js&&css);
const lib=vm.runInNewContext(js+"\n({premiumHullDetailBudget,paintPremiumHullAtelier,formationStoneworkBudget,paintPremiumFormationStonework})",{
 rgba:(color,a)=>"rgba(150,170,185,"+a+")",
 reachFidelityRandom:(seed,i)=>((Math.imul(seed^i,2654435761)>>>0)/4294967295),
 betweenContourPath:(c)=>{c.beginPath();c.moveTo(-20,-20);c.lineTo(20,-20);c.lineTo(20,20);c.closePath()}
});
assert.equal(lib.premiumHullDetailBudget("frigate",{graphics:"High"}).ribs,8);
assert.equal(lib.premiumHullDetailBudget("ship",{graphics:"Medium"}).ribs,5);
assert.equal(lib.premiumHullDetailBudget("ship",{graphics:"Low"}).engraving,false);
assert.equal(lib.formationStoneworkBudget({graphics:"Low"}),0);
assert.equal(lib.formationStoneworkBudget({graphics:"Medium"}),4);
assert.equal(lib.formationStoneworkBudget({graphics:"High"}),9);
assert.equal(lib.formationStoneworkBudget({graphics:"High",performanceMode:"Battery Saver"}),0);
let save=0,restore=0,ops=0;
const gradient={addColorStop(){ops++}};
const c={
 save(){save++},restore(){restore++},beginPath(){ops++},moveTo(){ops++},lineTo(){ops++},
 closePath(){ops++},clip(){ops++},stroke(){ops++},fill(){ops++},
 fillRect(){ops++},createLinearGradient(){return gradient},
 set lineWidth(v){assert.ok(v>0)},set strokeStyle(v){assert.ok(v)},set fillStyle(v){assert.ok(v)}
};
const model={kind:"ship",parts:[{material:"hull",z:1,depth:2,points:[[-25,-12],[25,-12],[19,12],[-19,12]]}]};
lib.paintPremiumHullAtelier(c,model,{accent:"#bda477",secondary:"#7f9397"});
assert.ok(ops>30,"Premium hull art must draw real geometry");
assert.equal(save,restore);
const before=ops;
lib.paintPremiumFormationStonework(c,{type:"planet",featureSeed:91},100,100,46,{graphics:"High"});
assert.ok(ops>before);
assert.equal(save,restore);
const after=ops;
lib.paintPremiumFormationStonework(c,{type:"planet",featureSeed:91},100,100,46,{graphics:"Low"});
lib.paintPremiumFormationStonework(c,{type:"star",featureSeed:91},100,100,46,{graphics:"High"});
assert.equal(ops,after,"Low quality and stars must skip extra formation detailing");
assert.equal(save,restore);
assert.match(html,/paintPremiumHullAtelier\(c,model,skin,premiumHullDetailBudget\(model\.kind,game\.settings\)\)/);
assert.match(html,/paintPremiumFormationStonework\(ctx,b,p\.x,p\.y,r,game\.settings\)/);
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/max-width:350px/);
assert.match(css,/overflow-wrap:anywhere/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 94: cached hull geometry, formation relief, quality gates, mobile materials and save invariants passed.");
