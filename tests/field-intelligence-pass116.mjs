import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 116 — FIELD INTELLIGENCE THREADS")[1]
 ?.split("// END PASS 116 — FIELD INTELLIGENCE THREADS")[0];
assert.ok(src,"Intelligence feature present");
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
 "ancientArchive","voidRim","parallel","cosmicSpirit"];
const state={fieldIntelligence:null,fieldIntelligenceHistory:[]};
const resource=Object.fromEntries(families.map((f,i)=>[f,{resource:i%3?"Crystal":"DataCores"}]));
const fns=vm.runInNewContext(src+"\n({FIELD_INTELLIGENCE_GUIDANCE,hydrateFieldIntelligence,hydrateFieldIntelligenceHistory,offerFieldIntelligence,resolveFieldIntelligence,fieldIntelligenceHtml})",{
 Object,Array,String,REACH_FLIGHT_STUDIES:resource,
 worldEventState:()=>state,systemEventKey:sys=>String(sys.seed),
 esc:String
});
assert.equal(Object.keys(fns.FIELD_INTELLIGENCE_GUIDANCE).length,8);
const first=fns.offerFieldIntelligence("innerForge","reach101");
assert.equal(first.source,"innerForge");
assert.equal(fns.offerFieldIntelligence("gasFrontier","reach102"),null,"Do not overwrite active lead");
assert.equal(fns.resolveFieldIntelligence({seed:101,specialType:"innerForge"}),null,"Same family does not qualify");
assert.equal(fns.resolveFieldIntelligence({seed:102,specialType:"gasFrontier",isTutorial:true}),null);
const finished=fns.resolveFieldIntelligence({seed:102,specialType:"gasFrontier"});
assert.equal(finished.destination,"gasFrontier");
assert.equal(finished.reward.DataCores,6);
assert.equal(finished.reward.Crystal,3);
assert.equal(fns.resolveFieldIntelligence({seed:102,specialType:"gasFrontier"}),null,"Cannot double collect");
assert.equal(state.fieldIntelligenceHistory.length,1);
assert.match(fns.fieldIntelligenceHtml({seed:102,specialType:"gasFrontier"}),/1 verified/);
for(let i=0;i<50;i++){
 const source=families[i%families.length],target=families[(i+1)%families.length];
 assert.ok(fns.offerFieldIntelligence(source,"reach"+i));
 assert.ok(fns.resolveFieldIntelligence({seed:1000+i,specialType:target}));
}
assert.equal(state.fieldIntelligenceHistory.length,24,"Archive bounded");
assert.equal(fns.hydrateFieldIntelligence({source:"invalid",sourceKey:"x"}),null);
assert.equal(fns.hydrateFieldIntelligenceHistory([{source:"invalid",destination:"voidRim",sourceKey:"a"}]).length,0);
assert.equal(fns.hydrateFieldIntelligenceHistory(state.fieldIntelligenceHistory).length,24);
assert.match(html,/offerFieldIntelligence\(status\.family,systemEventKey\(system\)\)/);
assert.match(html,/const intelligence=resolveFieldIntelligence\(game\.system\)/);
assert.match(html,/fieldIntelligenceHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 116: persistent follow-up intelligence, distinct reach scan verification, bounded histories and repeat-safe rewards passed.");
