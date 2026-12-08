import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 123 — EXPEDITION ATLAS FIELD ROUTES")[1]
  ?.split("// END PASS 123 — EXPEDITION ATLAS FIELD ROUTES")[0];
assert.ok(code,"Pass 123 atlas route logic bundled");
const families={innerForge:"Thermal Boundary",gasFrontier:"Pressure Passage",
 crystalReach:"Resonance Inquiry",bioCluster:"Living Passage",
 ancientArchive:"Fragment Inquiry",voidRim:"Silent Margin",
 parallel:"Paired Impressions",cosmicSpirit:"Luminous Trace"};
const systems=[
 {seed:1,name:"Threshold",isTutorial:true,specialType:"innerForge"},
 {seed:2,name:"Forge",specialType:"innerForge"},
 {seed:3,name:"Crystal",specialType:"crystalReach"},
 {seed:4,name:"Fold",specialType:"parallel",nonReturnable:true},
 {seed:5,name:"Archive",specialType:"ancientArchive"}];
const visits=[{index:0,visits:1},{index:1,visits:1},{index:2,visits:2},
 {index:3,visits:1},{index:4,visits:1}];
const world={fieldFlights:{"2":{claimed:true},"3":{claimed:false},
 "4":{claimed:true},"5":{claimed:true}},expeditionChains:{innerForge:true}};
const game={system:systems[2],visitedSectors:visits};
const fake={Object,Array,Math,Number,String,game,systems,currentSystemIndex:2,
 EXPEDITION_CHAIN_FAMILIES:families,worldEventState:()=>world,
 systemEventKey:s=>String(s.seed),
 livingReachDossier:s=>({claimed:s.seed===3||s.seed===4}),
 esc:String,betweenSectorName:s=>s};
const api=vm.runInNewContext(code+"\n({expeditionAtlasReachStatus,expeditionAtlasRoutePlan,expeditionAtlasRouteBrief})",fake);
assert.equal(api.expeditionAtlasReachStatus(systems[0]),null,"Tutorial excluded");
assert.equal(api.expeditionAtlasReachStatus(null),null);
assert.equal(api.expeditionAtlasReachStatus(systems[1]).claimed,true);
assert.equal(api.expeditionAtlasReachStatus(systems[2]).summary,"Flight study needed");
assert.equal(api.expeditionAtlasReachStatus(systems[3]).summary,"Local studies complete · file the expedition");
let plan=api.expeditionAtlasRoutePlan();
assert.equal(plan.charted.length,4);
assert.equal(plan.remaining.length,7);
assert.equal(plan.next.index,2,"Prefer current viable activity");
assert.match(api.expeditionAtlasRouteBrief(),/Expedition routes/);
assert.match(api.expeditionAtlasRouteBrief(),/Flight study needed/);
world.expeditionChains.crystalReach=true;
plan=api.expeditionAtlasRoutePlan();
assert.equal(plan.next.index,4,"Suggest an accessible charted location");
world.expeditionChains.ancientArchive=true;
plan=api.expeditionAtlasRoutePlan();
assert.equal(plan.next,null,"Never suggest returning through a closed passage");
assert.match(api.expeditionAtlasRouteBrief(),/not guaranteed/);
const unknown={seed:99,name:"Unknown",specialType:"unknown"};
assert.equal(api.expeditionAtlasReachStatus(unknown),null);
assert.equal(api.expeditionAtlasRoutePlan([{index:-1},{index:100},{index:"bad"}]).charted.length,0);
assert.match(html,/expeditionAtlasRouteBrief\(\)\+'<div class="list">/);
assert.match(html,/research=expeditionAtlasReachStatus\(sys\)/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(script),"Main game scripts parse");
console.log("Pass 123: charted routes, family research, unreachable passage guards and mobile Atlas integration passed");
