import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 114 — REACH FLIGHT STUDIES")[1]
 ?.split("// END PASS 114 — REACH FLIGHT STUDIES")[0];
assert.ok(src,"Flight study implementation present");
const store={fieldFlights:{}},ship={x:1200,y:800,vx:3,vy:2,angle:0,orbitLocked:false};
let awards=0,saves=0;
const context={Math,Number,Object,Array,
 pioneerRescue:null,t:200,
 reachFlightCurrent:()=>({x:.002,y:0}),
 worldEventState:()=>store,
 systemEventKey:s=>String(s.seed),
 grantReward:()=>awards++,addActivity:()=>{},toast:()=>{},saveGame:()=>saves++,
 // Integration from pass 115: synthesis is separately covered by its own tests.
 awardFieldSynthesis:()=>null,
 fmt:x=>JSON.stringify(x),label:x=>x,esc:x=>String(x)};
const api=vm.runInNewContext(src+"\n({REACH_FLIGHT_STUDIES,hydrateReachFlightStudies,reachFlightStudyEligible,reachFlightStudyStep,reachFlightStudyHtml})",context);
const f=["innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(api.REACH_FLIGHT_STUDIES).length,8);
for(const family of f)assert.ok(api.REACH_FLIGHT_STUDIES[family].task);
const cases=[
 ["innerForge",{x:1200,y:0,vx:3,vy:0,angle:0}],
 ["gasFrontier",{x:1200,y:0,vx:0,vy:3,angle:Math.PI/2}],
 ["crystalReach",{x:1200,y:0,vx:3,vy:0,angle:1}],
 ["bioCluster",{x:1200,y:0,vx:1.8,vy:0,angle:0}],
 ["ancientArchive",{x:1200,y:0,vx:0,vy:2,angle:Math.PI/2}],
 ["voidRim",{x:1200,y:0,vx:-2,vy:0,angle:Math.PI}],
 ["parallel",{x:1200,y:0,vx:2,vy:0,angle:Math.PI}],
 ["cosmicSpirit",{x:1200,y:0,vx:1.8,vy:0,angle:0}]
];
for(let i=0;i<cases.length;i++){
 const [family,flight]=cases[i],sys={seed:100+i,specialType:family,isTutorial:false};
 const s={...flight,orbitLocked:false};
 assert.equal(api.reachFlightStudyEligible(family,s),true,"Activity attainable: "+family);
 let result;
 for(let n=0;n<190;n++)result=api.reachFlightStudyStep(sys,s,3);
 assert.equal(store.fieldFlights[sys.seed].claimed,true,"Claimed: "+family);
 assert.equal(store.fieldFlights[sys.seed].progress,100);
 assert.equal(api.reachFlightStudyStep(sys,s,3),null,"No duplicate reward");
 assert.match(api.reachFlightStudyHtml(sys),/Research filed/);
}
assert.equal(awards,8,"One award per reach");
assert.ok(saves>=8 && saves<100,"Progress autosaves are throttled");
assert.equal(api.reachFlightStudyStep({seed:999,isTutorial:true,specialType:"innerForge"},cases[0][1],3),null);
assert.equal(api.reachFlightStudyStep({seed:999,specialType:"innerForge"}, {...cases[0][1],orbitLocked:true},3),null);
assert.equal(api.reachFlightStudyEligible("cosmicSpirit",cases[7][1],true,false),false);
assert.equal(api.reachFlightStudyEligible("innerForge",{...cases[0][1],vx:0,vy:0}),false);
assert.equal(api.reachFlightStudyStep({seed:999,specialType:"innerForge"},cases[0][1],NaN),null);
assert.equal(api.hydrateReachFlightStudies({a:{progress:Infinity,claimed:false},b:{progress:900,claimed:true}}).b.progress,100);
assert.match(html,/reachFlightStudyStep\(game\.system,s,dt/);
assert.match(html,/reachFlightStudyHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 114: eight distinct attainable flight studies, one-time rewards, save hydration and safe flight isolation passed.");
