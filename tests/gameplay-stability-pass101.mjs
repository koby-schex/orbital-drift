import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function extract(a,b){
 const start=html.indexOf("      function "+a+"("),end=html.indexOf("      function "+b+"(",start+1);
 assert.ok(start>=0&&end>start,"Missing "+a);return html.slice(start,end);
}
// Rescue: invalid frames cannot move the Pioneer, and missing anchor must
// leave a valid (non-locked) Starling on arrival.
let rescue={phase:"outbound",time:0,duration:7,startX:0,startY:0,x:0,y:0,lastX:0,lastY:0,targetX:70,targetY:0,heading:0},
 ship={x:188,y:0,vx:0,vy:0,fuel:0,maxFuel:100,boost:0,maxBoost:50};
const game={ship};
let saved=0;
const makeRescue=new Function("game","getRescue","setRescue","clamp","pioneerRecoverySeconds",
 "toast","frigateHomePosition","placeShipAtFrigate","saveGame","angleDiff",
 extract("updatePioneerRescue","solarCrash")
 .replace("const rescue = pioneerRescue,","const rescue = getRescue(),")
 .replace("pioneerRescue = null;","setRescue(null);")
 +"\nreturn updatePioneerRescue;");
const update=makeRescue(game,()=>rescue,v=>{rescue=v},(v,a,b)=>Math.max(a,Math.min(b,v)),
 p=>({outbound:7,service:3,returning:7})[p],()=>{},()=>null,()=>false,()=>saved++,()=>0);
update(NaN);update(-1);update(0);
assert.equal(rescue.time,0,"Invalid simulation deltas must not advance rescue");
update(7);
assert.equal(rescue.phase,"service");
update(3);
assert.equal(ship.fuel,100);
assert.equal(rescue.phase,"returning");
update(7);
assert.equal(rescue.phase,"returning","A temporarily unavailable Pioneer anchor must not complete return");
assert.equal(saved,0);
const goodUpdate=makeRescue(game,()=>rescue,v=>{rescue=v},(v,a,b)=>Math.max(a,Math.min(b,v)),
 p=>({outbound:7,service:3,returning:7})[p],()=>{},()=>({x:0,y:0}),()=>false,()=>saved++,()=>0);
ship.orbitLocked=true;ship.lockBody="__FRIGATE__";
goodUpdate(0.1);
assert.equal(rescue,null,"Arrival must clear active rescue");
assert.equal(ship.orbitLocked,false,"Dock failure must clear orphaned orbit lock");
assert.equal(ship.lockBody,null);
assert.equal(saved,1);
// Production: a non-finite frame or poisoned accumulated amount cannot
// spread NaN/Infinity through progression and never creates unearned output.
const productionGame={captured:new Set(["a"]),captainLog:{resourcesProduced:0}};
const productionPending={Alloy:NaN,DataCores:Infinity};
const production=new Function("game","Date","updateFleetMissions","paused","titleOpen","body",
 "productionRate","researchProductionRate","unclaimedProduction",
 extract("updateProduction","claimProduction")+"\nreturn updateProduction;"
)(productionGame,{now:()=>1000},()=>{},false,false,()=>({name:"a",developed:true,resource:"Alloy"}),
 ()=>2,()=>0.5,productionPending);
production(NaN);production(-5);
assert.equal(productionGame.captainLog.resourcesProduced,0);
production(1);
assert.equal(productionPending.Alloy,2);
assert.equal(productionPending.DataCores,0.5);
assert.equal(productionGame.captainLog.resourcesProduced,2.5);
// Existing valid fleet rewards are unchanged; corrupted and unknown keys
// cannot mint negative, infinite, or extraneous resources.
const mission={id:"r1",shipId:"s1",type:"exploration",title:"Survey",
 endAt:100,match:false,reward:{Alloy:7,DataCores:-10,Crystal:Infinity,BioGel:2.5,Unknown:99},boost:{}};
const fleetGame={resources:{Alloy:0,DataCores:10,Crystal:0,BioGel:0},
 fleet:{missions:[mission],ships:[{id:"s1",status:"ready"}],completed:[],available:[{}, {}, {}],stats:{completed:0}},
 retention:{firstFleetAt:1},captainLog:{fleetMissionsCompleted:0}};
let claimSave=0;
const claim=new Function("game","Date","updateFleetMissions","toast","applyFleetBoosts","grantCrewXp",
 "trackExpeditionProgress","markMeaningfulMoment","trackDaily","playSound","feedbackPulse",
 "showMissionPanel","fmt","fleetBoostSummary","addActivity","generateFleetMissions",
 "saveGame","renderMenu",
 extract("completeFleetMission","applyFleetBoosts")+"\nreturn completeFleetMission;"
)(fleetGame,{now:()=>200},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},
 ()=>{},()=>"",()=>"",()=>{},()=>{},()=>claimSave++,()=>{});
claim("r1");
assert.deepEqual(fleetGame.resources,{Alloy:7,DataCores:10,Crystal:0,BioGel:0});
assert.deepEqual(fleetGame.fleet.completed[0].reward,{Alloy:7});
claim("r1");
assert.equal(fleetGame.resources.Alloy,7,"Repeated claim cannot duplicate resource reward");
assert.equal(claimSave,1);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 101: rescue timing/reentry, production finite guards and legacy fleet reward integrity passed.");
