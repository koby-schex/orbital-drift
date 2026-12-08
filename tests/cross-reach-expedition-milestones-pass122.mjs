import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 122 — CROSS-REACH EXPEDITION MILESTONES")[1]
  ?.split("// END PASS 122 — CROSS-REACH EXPEDITION MILESTONES")[0];
assert.ok(code,"Pass 122 code remains bundled offline");
const families={innerForge:"A",gasFrontier:"B",crystalReach:"C",bioCluster:"D",
  ancientArchive:"E",voidRim:"F",parallel:"G",cosmicSpirit:"H"};
const world={expeditionChains:{},expeditionMilestones:{}};
const game={system:{isTutorial:false},resources:{DataCores:0}};
let saves=0,events=0,renders=0;
const env={game,Object,Array,Number,String,Math,worldEventState:()=>world,
  EXPEDITION_CHAIN_FAMILIES:families,esc:x=>String(x),
  btn:(name,action,arg)=>name+"|"+action+"|"+arg,
  addActivity:()=>events++,saveGame:()=>saves++,renderMenu:()=>renders++,toast:()=>{}};
const api=vm.runInNewContext(code+"\n({CROSS_REACH_EXPEDITION_TIERS,hydrateExpeditionMilestones,crossReachExpeditionProgress,claimCrossReachExpeditionMilestone,crossReachExpeditionMilestonesHtml})",env);
assert.equal(api.CROSS_REACH_EXPEDITION_TIERS.length,4);
assert.deepEqual(Array.from(api.CROSS_REACH_EXPEDITION_TIERS,t=>t.count),[2,4,6,8]);
assert.equal(api.crossReachExpeditionProgress().completed.length,0);
assert.equal(api.claimCrossReachExpeditionMilestone(2),false);
world.expeditionChains.innerForge=true;
assert.equal(api.claimCrossReachExpeditionMilestone(2),false);
world.expeditionChains.gasFrontier=true;
assert.equal(api.crossReachExpeditionProgress().tiers[0].ready,true);
assert.match(api.crossReachExpeditionMilestonesHtml(),/File 2-family synthesis/);
assert.equal(api.claimCrossReachExpeditionMilestone(2),true);
assert.equal(api.claimCrossReachExpeditionMilestone(2),false);
assert.equal(game.resources.DataCores,5);
assert.equal(saves,1);
world.expeditionChains.crystalReach=true;world.expeditionChains.bioCluster=true;
assert.equal(api.claimCrossReachExpeditionMilestone(4),true);
assert.equal(game.resources.DataCores,13);
for(const f of ["ancientArchive","voidRim","parallel","cosmicSpirit"])world.expeditionChains[f]=true;
assert.equal(api.claimCrossReachExpeditionMilestone(8),true);
assert.equal(api.claimCrossReachExpeditionMilestone(6),true);
assert.equal(game.resources.DataCores,41);
assert.equal(events,4);
assert.equal(renders,4);
assert.equal(api.claimCrossReachExpeditionMilestone(5),false);
assert.equal(api.claimCrossReachExpeditionMilestone("bad"),false);
assert.equal(api.hydrateExpeditionMilestones({"2":true,"6":1,"9":true})["2"],true);
assert.equal(api.hydrateExpeditionMilestones({"2":true,"6":1,"9":true})["6"],undefined);
assert.equal(api.hydrateExpeditionMilestones({"2":true,"6":1,"9":true})["9"],undefined);
assert.equal(api.crossReachExpeditionProgress().next,null);
game.system.isTutorial=true;
assert.equal(api.crossReachExpeditionMilestonesHtml(),"");
assert.equal(api.claimCrossReachExpeditionMilestone(8),false);
assert.match(html,/expeditionMilestones: hydrateExpeditionMilestones/);
assert.match(html,/crossReachExpeditionMilestonesHtml\(system\)/);
assert.match(html,/claimCrossReachExpeditionMilestone,/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
  assert.doesNotThrow(()=>new Function(script),"Inline game scripts parse");
console.log("Pass 122: distinct-family synthesis, tier gates, anti-repeat claims, legacy hydration and script syntax passed");
