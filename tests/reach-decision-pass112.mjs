import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const segment=html.split("// BEGIN PASS 112 — REACH-SPECIFIC LIVING EVENT CONSEQUENCES")[1]
 ?.split("// END PASS 112 — REACH-SPECIFIC LIVING EVENT CONSEQUENCES")[0];
assert.ok(segment,"Field response rules must exist");
const {REACH_FIELD_RESPONSES,livingEventFieldResponse,livingEventChoiceReward}=vm.runInNewContext(
 segment+"\n({REACH_FIELD_RESPONSES,livingEventFieldResponse,livingEventChoiceReward})",
 {Number,Object,Math,scaleReward:(reward,m)=>Object.fromEntries(Object.entries(reward).map(([k,v])=>[k,Math.round(v*m)]))}
);
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(REACH_FIELD_RESPONSES).length,8);
for(const family of families){
 const study=livingEventFieldResponse(family,0);
 const salvage=livingEventFieldResponse(family,1);
 assert.equal(study.reward.DataCores,3);
 assert.ok(Object.values(salvage.reward)[0]>0);
 assert.notEqual(study.mode,salvage.mode);
 const a=livingEventChoiceReward({reward:{Alloy:10}},family,0);
 const b=livingEventChoiceReward({reward:{Alloy:10}},family,1);
 assert.ok(a.reward.Alloy>=10&&b.reward.Alloy>=10);
 assert.equal(a.reward.DataCores,3);
 assert.ok(Object.keys(b.reward).length>=1);
}
assert.equal(livingEventFieldResponse("unknown",0),null);
assert.equal(livingEventFieldResponse("innerForge",-1),null);
assert.equal(livingEventFieldResponse("innerForge",NaN),null);
assert.equal(livingEventChoiceReward({reward:{Alloy:10}},"innerForge",0,4,true).reward.BioGel,2);
const poolCode=html.split("      function reachEventPool(")[1].split("\n      }")[0];
const reachEventPool=new Function("templates","family","recent","return (function reachEventPool(templates,family,recent){"+poolCode+"\n})(templates,family,recent)");
const templates=[
 {key:"forge",families:["innerForge"]},{key:"veil",families:["voidRim"]},
 {key:"shared"}];
const p=reachEventPool(templates,"innerForge",new Set(["forge"]));
assert.equal(p.length,1);assert.equal(p[0].key,"shared");
const local=reachEventPool([templates[0]],"innerForge",new Set(["forge"]));
assert.equal(local[0].key,"forge","Exhausted local pool repeats locally instead of crossing families");
assert.equal(reachEventPool([templates[0]],"voidRim",new Set()).length,0);
assert.match(html,/reachFamily: vaultFamily\(system\)/);
assert.match(html,/livingEventChoiceReward\(choice,family,selected/);
assert.match(html,/event\.status = "resolved"/);
assert.match(html,/Number\.isInteger\(selected\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 112: eight bounded reach responses, previews, family-first selection and one-time resolution wiring passed.");
