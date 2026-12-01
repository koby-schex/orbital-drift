import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const start="// BEGIN NINEFOLD EXPEDITION THREADS",end="// END NINEFOLD EXPEDITION THREADS";
assert.ok(html.includes(start)&&html.includes(end),"Expedition threads must be bundled with the offline game");
const section=html.split(start)[1].split(end)[0];
const game={
  codex:{},discovery:{mysteries:{},claimedCollections:new Set(),fieldThreads:{}},
  encounters:{decisions:[]},worldEvents:{history:[]},vault:{entries:[]},
  resources:{DataCores:0,Crystal:0,Alloy:0,Helium3:0,BioGel:0,Titanium:0},captainLog:{livingEventsResolved:0}
};
let saves=0,activities=0;
const sandbox={
  game,
  discoveryState:()=>game.discovery,
  encounterState:()=>game.encounters,
  vaultState:()=>game.vault,
  grantReward:(r)=>{for(const [k,v] of Object.entries(r))game.resources[k]=(game.resources[k]||0)+v;},
  addActivity:()=>{activities++;},
  saveGame:()=>{saves++;},
  renderMenu:()=>{},
  // Pass 88 guidance is defined outside the isolated Expedition Threads section.
  unfinishedThreadLead:()=>null,
  toast:()=>{},
  fmt:r=>Object.entries(r).map(([k,v])=>k+" "+v).join(", "),
  esc:s=>String(s),btn:(label,action,arg)=>label+" "+action+" "+arg,
  card:(title,body)=>title+body,
  ui:{menuContent:{innerHTML:""}}
};
const api=vm.runInNewContext(section+
  "\n({FIELD_THREAD_DEFS,hydrateFieldThreads,fieldThreadChoice,fieldThreadEvidence,fieldThreadStatus,chooseFieldThread,renderFieldThreads})",sandbox);
assert.equal(api.FIELD_THREAD_DEFS.length,3);
assert.deepEqual(Object.keys(api.hydrateFieldThreads({seams:"chart",witness:"malicious",relics:"containment",injected:"anything"})).sort(),["relics","seams"]);
assert.deepEqual(Object.keys(api.hydrateFieldThreads(null)),[]);
assert.deepEqual(Object.keys(api.hydrateFieldThreads([])),[]);
assert.equal(api.fieldThreadStatus("missing"),null);
assert.equal(api.fieldThreadStatus("seams").ready,false);
api.chooseFieldThread("seams:chart");
assert.equal(saves,0,"Unmet evidence must not grant a method");

for(const key of ["innerForge","crystalReach","bioCluster"]){
  game.codex[key]={archetypeKey:key,surveyed:true};
}
game.discovery.mysteries.a={scanned:true,archetype:"innerForge"};
assert.equal(api.fieldThreadStatus("seams").ready,true);
api.chooseFieldThread("seams:chart");
assert.equal(game.discovery.fieldThreads.seams,"chart");
assert.equal(game.resources.DataCores,14);
assert.equal(game.resources.Crystal,4);
assert.equal(saves,1);
api.chooseFieldThread("seams:provision");
assert.equal(saves,1,"A completed thread cannot be farmed or switched");
assert.equal(game.resources.Alloy,0);

game.encounters.decisions=[{id:"one"},{id:"two"}];
game.worldEvents.history=[{status:"resolved"}];
assert.equal(api.fieldThreadStatus("witness").ready,true);
api.chooseFieldThread("witness:shelter");
assert.equal(game.discovery.fieldThreads.witness,"shelter");
assert.equal(game.resources.BioGel,18);

game.vault.entries=[{status:"secured",catalogKey:"one"},{status:"secured",catalogKey:"two"}];
game.discovery.mysteries.b={scanned:true,archetype:"voidRim"};
assert.equal(api.fieldThreadStatus("relics").ready,true);
api.chooseFieldThread("relics:instruments");
assert.equal(game.discovery.fieldThreads.relics,"instruments");
assert.equal(game.resources.DataCores,32);
assert.equal(saves,3);
assert.equal(activities,3);
api.renderFieldThreads();
assert.match(sandbox.ui.menuContent.innerHTML,/The Unfinished Map/);
assert.match(sandbox.ui.menuContent.innerHTML,/The Cost of Witness/);
assert.match(sandbox.ui.menuContent.innerHTML,/A Silence in the Record/);

for(const s of [
  /fieldThreads: hydrateFieldThreads\(raw\.fieldThreads\)/,
  /fieldThreads: \{ \.\.\.state\.fieldThreads \}/,
  /fieldThreads: \{\}/,
  /fieldthreads: renderFieldThreads/,
  /chooseFieldThread,\s*closeExplorationEncounter/,
  /"fieldthreads",\s*"ninefold",/,
  /fieldThreadChoice\("seams"\)/,
  /fieldThreadChoice\("relics"\)/,
  /fieldThreadChoice\("witness"\)/,
  /fieldThreadsSummaryHtml\(\)\+/
])assert.match(html,s,"Missing thread integration or save guard");
assert.match(html,/SAVE_VERSION = 20/);
console.log("Ninefold Expedition Threads passed: evidence gates, permanent choices, one-time rewards, legacy save support, and cross-system reward hooks.");
