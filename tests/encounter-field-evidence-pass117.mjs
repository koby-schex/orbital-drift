import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 117 — EVIDENCE-INFORMED ENCOUNTERS")[1]
 ?.split("// END PASS 117 — EVIDENCE-INFORMED ENCOUNTERS")[0];
assert.ok(src,"Evidence implementation present");
const a=vm.runInNewContext(src+"\n({ENCOUNTER_FIELD_EVIDENCE,encounterFieldEvidence,applyEncounterFieldEvidence})",{Object,Array,Number,Math});
const families=["innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
assert.equal(Object.keys(a.ENCOUNTER_FIELD_EVIDENCE).length,8);
for(let i=0;i<families.length;i++){
 const family=families[i],source=families[(i+1)%families.length],
   sys={seed:100+i,specialType:family,isTutorial:false};
 assert.equal(a.encounterFieldEvidence(sys,[]),null);
 assert.equal(a.encounterFieldEvidence(sys,[{source:family,destination:family}]),null);
 assert.equal(a.encounterFieldEvidence(sys,[{source:"unknown",destination:family}]),null);
 const evidence=a.encounterFieldEvidence(sys,[{source,destination:family,sourceKey:"x"}]);
 assert.ok(evidence);
 assert.equal(Object.values(evidence.reward)[0],3);
 const base={Alloy:12,DataCores:5};
 const enhanced=a.applyEncounterFieldEvidence(base,evidence);
 const key=Object.keys(evidence.reward)[0];
 assert.equal(enhanced[key],(base[key]||0)+3);
 assert.equal(base[key],key==="Alloy"?12:key==="DataCores"?5:undefined);
 assert.equal(a.encounterFieldEvidence({...sys,isTutorial:true},[{source,destination:family}]),null);
}
assert.equal(JSON.stringify(a.applyEncounterFieldEvidence({Alloy:12},null)),JSON.stringify({Alloy:12}));
assert.match(html,/fieldEvidence=encounterFieldEvidence\(game\.system,worldEventState\(\)\.fieldIntelligenceHistory\)/);
// Pass 118 moved evidence payout into the shared preview-and-resolution helper.
assert.match(html,/reward=applyEvidence\(decoded\?scaleInsight\(base,1\.25\):base,evidence\)/);
assert.match(html,/encounterChoiceEffects\(choice,usedInsight,fieldEvidence,/);
assert.match(html,/fieldEvidence:fieldEvidence\?\.name\|\|null/);
assert.match(html,/Verified Field Evidence/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 117: eight verified-evidence bonuses, encounter previews and story-neutral rewards passed.");
