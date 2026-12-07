import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const block=html.split("// BEGIN PASS 107 — PIONEER LOCAL RESEARCH INTELLIGENCE")[1]?.split("// END PASS 107 — PIONEER LOCAL RESEARCH INTELLIGENCE")[0];
assert.ok(block,"Local fleet research intelligence implementation present");
const game={system:{seed:44,name:"Glass Field",archetype:{key:"crystalReach"},isTutorial:false}};
let claimed=true;
const env={game,livingReachDossier:()=>({claimed,title:"Read resonant strata",family:"crystalReach"}),
 fleetShipTypes:{scout:{mission:"exploration"},miner:{mission:"resource"}},
 fleetCulturalSupport:()=>null,missionDuration:()=>90,missionReward:()=>({Crystal:10})};
const {fleetFieldIntelligence,fleetDeploymentAdvice}=vm.runInNewContext(block+"\n({fleetFieldIntelligence,fleetDeploymentAdvice})",env);
const explore={type:"exploration"},anomaly={type:"anomaly"},resource={type:"resource"};
assert.equal(fleetFieldIntelligence(explore).bonus,.05);
assert.equal(fleetFieldIntelligence(anomaly).bonus,.05);
assert.equal(fleetFieldIntelligence(resource),null);
assert.equal(fleetFieldIntelligence({type:"capture"}),null);
assert.equal(fleetDeploymentAdvice(explore,{type:"scout",name:"Scout"}).match,true);
assert.equal(fleetDeploymentAdvice(explore,{type:"miner",name:"Miner"}).match,false);
assert.equal(fleetDeploymentAdvice(explore,{type:"scout",name:"Scout"}).field,"Read resonant strata");
game.system.isTutorial=true;
assert.equal(fleetFieldIntelligence(explore),null);
game.system.isTutorial=false;
env.livingReachDossier=()=>null;
// A recorded unclaimed dossier never grants fleet intelligence.
assert.match(block,/if \(!dossier\?\.claimed\) return null/);
const reward=html.slice(html.indexOf("      function missionReward("),html.indexOf("      function startFleetMission(",html.indexOf("      function missionReward(")));
assert.match(reward,/fleetFieldIntelligence\(m\)/);
assert.match(reward,/field\?\.bonus/);
const launch=html.slice(html.indexOf("      function startFleetMission("),html.indexOf("      function startFleetMissionPair("));
assert.match(launch,/fieldIntelligence: field\?\.name/);
assert.match(launch,/reward: missionReward\(m, s\)/);
const claim=html.slice(html.indexOf("      function completeFleetMission("),html.indexOf("      function applyFleetBoosts("));
assert.doesNotMatch(claim,/fleetFieldIntelligence\(/,"Claims never reapply bonuses");
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 107: role advice, local research gates, launch snapshots, claim integrity and legacy save safety passed.");
