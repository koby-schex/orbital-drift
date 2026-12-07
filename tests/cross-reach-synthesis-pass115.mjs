import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 115 — CROSS-REACH FIELD SYNTHESIS")[1]
 ?.split("// END PASS 115 — CROSS-REACH FIELD SYNTHESIS")[0];
assert.ok(src,"Combined report implementation present");
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
const studies=Object.fromEntries(families.map((family,i)=>[family,{resource:i%2?"DataCores":"Crystal"}]));
const vault={discoveryKeys:[]},fields={},reports={},resources={};
let payouts=0,saves=0;
const ctx={Math,Number,Object,Array,Set,
 REACH_FLIGHT_STUDIES:studies,
 systemEventKey:sys=>String(sys.seed),
 worldEventState:()=>({fieldFlights:fields}),
 livingReachDossier:sys=>reports[sys.seed],
 offerFieldIntelligence:()=>null,
 vaultState:()=>vault,
 grantReward:reward=>{payouts++;for(const [k,v] of Object.entries(reward))resources[k]=(resources[k]||0)+v;},
 addActivity:()=>{},toast:()=>{},saveGame:()=>saves++,
 fmt:r=>JSON.stringify(r),esc:String,label:String};
const a=vm.runInNewContext(src+
 "\n({FIELD_SYNTHESIS_MILESTONES,fieldSynthesisStatus,fieldSynthesisProgress,awardFieldSynthesis,fieldSynthesisHtml})",ctx);
assert.deepEqual(Array.from(a.FIELD_SYNTHESIS_MILESTONES,x=>x.families),[2,4,6]);
function scenario(family,seed){
 const sys={seed,specialType:family,isTutorial:false};
 reports[seed]={family,claimed:true};
 fields[seed]={progress:100,claimed:true};
 return sys;
}
const first=scenario(families[0],101);
assert.ok(a.awardFieldSynthesis(first));
assert.equal(a.awardFieldSynthesis(first),null,"Same reach never pays twice");
assert.equal(a.awardFieldSynthesis(scenario(families[0],102)),null,
 "Same family, different reach never farms reports");
assert.equal(payouts,1);
assert.equal(a.fieldSynthesisProgress(vault.discoveryKeys).families.length,1);
assert.match(a.fieldSynthesisHtml(first),/Family report archived/);
const next=scenario(families[1],103);
const second=a.awardFieldSynthesis(next);
assert.equal(second.milestones[0],2);
assert.equal(second.reward.DataCores,20);
assert.ok(a.awardFieldSynthesis(scenario(families[2],104)));
const fourth=a.awardFieldSynthesis(scenario(families[3],105));
assert.equal(fourth.milestones[0],4);
a.awardFieldSynthesis(scenario(families[4],106));
const sixth=a.awardFieldSynthesis(scenario(families[5],107));
assert.equal(sixth.milestones[0],6);
assert.equal(a.fieldSynthesisProgress(vault.discoveryKeys).families.length,6);
assert.equal(a.fieldSynthesisProgress(vault.discoveryKeys).next,null);
assert.equal(payouts,6);
assert.equal(saves,6);
assert.equal(a.awardFieldSynthesis({seed:108,specialType:"parallel",isTutorial:true}),null);
const pending={seed:109,specialType:"parallel",isTutorial:false};
reports[109]={family:"parallel",claimed:true};
assert.equal(a.awardFieldSynthesis(pending),null,"Both observations are required");
fields[109]={progress:100,claimed:false};
assert.equal(a.awardFieldSynthesis(pending),null,"Partial flight not enough");
fields[109].claimed=true;
assert.ok(a.awardFieldSynthesis(pending));
assert.match(html,/awardFieldSynthesis\(system\)/);
assert.match(html,/awardFieldSynthesis\(game\.system\)/);
assert.match(html,/fieldSynthesisHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 115: linked field reports, unique families, research milestones and repeat-safe awards passed.");
