import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=html.split("// BEGIN PASS 93 — DISTINCT REACH FIELD RESEARCH")[1]?.split("// END PASS 93 — DISTINCT REACH FIELD RESEARCH")[0];
assert.ok(section,"Reach research helpers must be bundled offline");
const {reachFieldProtocol,reachFieldResearchBonus,reachFieldProtocolHtml,REACH_FIELD_PROTOCOLS}=
  vm.runInNewContext(section+"\n({reachFieldProtocol,reachFieldResearchBonus,reachFieldProtocolHtml,REACH_FIELD_PROTOCOLS})",{
    card:(title,body)=>title+" "+body,esc:x=>String(x),label:x=>x,
    // Pass 113 added optional environmental guidance to the protocol card.
    // Supply its dependency in this isolated VM, as the browser does.
    REACH_FLIGHT_CONDITIONS:{innerForge:{name:"Thermal outflow",hint:"Test guidance"}},
    game:{system:{seed:100,archetype:{key:"innerForge"}}}
  });
const expected={innerForge:"Alloy",gasFrontier:"Helium3",crystalReach:"Crystal",
  bioCluster:"BioGel",ancientArchive:"DataCores",voidRim:"DataCores",
  parallel:"Crystal",cosmicSpirit:"DataCores"};
for(const [family,resource] of Object.entries(expected)){
  const system={seed:123,archetype:{key:family}};
  if(family==="parallel"||family==="cosmicSpirit")system.specialType=family;
  const p=reachFieldProtocol(system);
  assert.equal(p.resource,resource,family+" discipline reward resource");
  assert.equal(p.focus,reachFieldProtocol(system).focus,"Discipline focus deterministic");
  assert.equal(reachFieldResearchBonus({type:"planet",rarity:"Common"},system)[resource],2);
  const rare=reachFieldResearchBonus({type:"planet",rarity:"Rare"},system);
  assert.equal(rare[resource],3);
  if(resource!=="DataCores")assert.equal(rare.DataCores,1);
  assert.ok(reachFieldProtocolHtml(system).includes(p.name));
}
assert.equal(Object.keys(REACH_FIELD_PROTOCOLS).length,8);
assert.equal(reachFieldProtocol({isTutorial:true,seed:1,archetype:{key:"innerForge"}}),null);
assert.equal(reachFieldProtocol({seed:1,archetype:{key:"unknown"}}),null);
assert.equal(Object.keys(reachFieldResearchBonus({type:"star"},{seed:1,archetype:{key:"innerForge"}})).length,0);
assert.equal(Object.keys(reachFieldResearchBonus(null,{seed:1,archetype:{key:"innerForge"}})).length,0);
assert.equal(Object.keys(reachFieldResearchBonus({type:"planet"},{isTutorial:true,seed:1,archetype:{key:"innerForge"}})).length,0);
assert.match(html,/const fieldResearch=reachFieldResearchBonus\(b,game\.system\)/);
assert.match(html,/if \(b\.discoveryRewardClaimed\) \{/);
const rewardApply=html.slice(html.indexOf("function applyDiscoveryReward(b)"),html.indexOf("function recordCodex(",html.indexOf("function applyDiscoveryReward(b)")));
assert.ok(rewardApply.indexOf("if (b.discoveryRewardClaimed) {")>=0,"The existing first-survey guard must stay intact");
assert.ok(rewardApply.indexOf("if (b.discoveryRewardClaimed) {")<rewardApply.indexOf("game.resources[k] ="),"Resource credit must remain after the one-time guard");
assert.match(html,/fieldMethod: surveyed \? reachFieldProtocol\(game\.system\)/);
assert.match(html,/e\.surveyed&&e\.fieldMethod/);
assert.match(html,/reachFieldProtocolHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 93: eight seeded research disciplines, modest first-survey bonuses, Codex and no-save-change checks passed.");
