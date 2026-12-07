import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function section(a,b){
 const begin=html.indexOf("      function "+a+"("),end=html.indexOf("      function "+b+"(",begin+1);
 assert.ok(begin>=0&&end>begin,"Missing "+a);return html.slice(begin,end);
}
const game={system:{isTutorial:false,bodies:[]},frigate:{scannerLevel:0}};
const support=new Function("game","culturalCommitment",section("fleetCulturalSupport","missionReward")+"\nreturn fleetCulturalSupport;")
 (game,w=>w.agreement||null);
const mission=(type)=>({type,reward:{DataCores:100,Alloy:10}});
assert.equal(support(mission("exploration")),null,"No pact means no free bonus");
game.system.bodies=[{agreement:{complete:false,pact:{name:"Unratified",service:"research"}}}];
assert.equal(support(mission("exploration")),null,"An unfinished agreement must not award resources");
game.system.bodies[0].agreement={complete:true,pact:{name:"Mapped Passage",service:"navigation"}};
assert.deepEqual(support(mission("exploration")),{name:"Mapped Passage",service:"navigation",bonus:0.08});
assert.equal(support(mission("resource")),null,"Navigation agreement cannot reward extraction missions");
game.system.bodies.push({agreement:{complete:true,pact:{name:"Safe Harbor",service:"harbor"}}});
assert.equal(support(mission("resource")).name,"Safe Harbor");
assert.equal(support(mission("capture")),null,"No support for combat/capture tasks");
game.system.isTutorial=true;
assert.equal(support(mission("exploration")),null,"Tutorial economy unchanged");
game.system.isTutorial=false;
const reward=new Function("game","fleetShipTypes","fleetMatchBonus","crewDutyPower","scaleReward","fleetCulturalSupport","fleetFieldIntelligence",section("missionReward","startFleetMission")+"\nreturn missionReward;")
 (game,{scout:{mission:"exploration"}},()=>({reward:20}),()=>0,
  (items,m)=>Object.fromEntries(Object.entries(items).map(([k,v])=>[k,Math.max(1,Math.round(v*m))])),support,()=>null);
const s={type:"scout",level:1};
assert.deepEqual(reward(mission("exploration"),s),{DataCores:130,Alloy:13},"Matching ship and cultural support combine once");
assert.deepEqual(reward(mission("resource"),s),{DataCores:110,Alloy:11},"A non-matching vessel receives only its 8% cultural and 2% level bonuses");
game.system.bodies=[];
assert.deepEqual(reward(mission("exploration"),s),{DataCores:122,Alloy:12},"No accord gives original matched-ship baseline");
const start=section("startFleetMission","startFleetMissionPair");
assert.match(start,/culturalSupport: cultural\?\.name \|\| null/);
assert.match(start,/reward: missionReward\(m, s\)/);
const claim=section("completeFleetMission","applyFleetBoosts");
assert.match(claim,/Object\.entries\(m\.reward \|\| \{\}\)/,"Claim exactly the snapshotted reward");
assert.doesNotMatch(claim,/fleetCulturalSupport\(/,"Never recalculate cultural rewards on claim");
assert.match(section("fleetMissionsHtml","fleetSkinsHtml"),/Cultural fleet support/);
assert.match(section("smartAction","showOnboarding"),/openFrigateTab\("missions"\)/);
console.log("Pass 99: fleet/cultural support gates, reward snapshots, baseline balance and Pioneer navigation passed.");
