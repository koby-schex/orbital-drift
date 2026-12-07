import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const source=html.split("// BEGIN PASS 118 — ENCOUNTER DECISION CLARITY")[1]
 ?.split("// END PASS 118 — ENCOUNTER DECISION CLARITY")[0];
assert.ok(source,"Choice effects code present");
const api=vm.runInNewContext(source+
 "\n({encounterChoiceEffects,encounterChoiceSummary})",
 {Object,Number,Math,fmt:r=>Object.entries(r).map(([k,v])=>k+":"+v).join(","),
 encounterFactions:{coalition:{short:"Coalition"}},label:x=>x});
const scaleBase=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v*2]));
const scaleInsight=(r,m)=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Math.round(v*m)]));
const addEvidence=(r,e)=>({...r,...(e?{Alloy:(r.Alloy||0)+3}:{})});
const choice={cost:{BioGel:4},outcome:{reward:{Alloy:10,Crystal:4},reputation:{coalition:2},hullDelta:-7,fuelPct:.12}};
const evidence={reward:{Alloy:3}};
const effects=api.encounterChoiceEffects(choice,true,evidence,scaleBase,scaleInsight,addEvidence,true);
assert.equal(effects.reward.Alloy,28);
assert.equal(effects.reward.Crystal,10);
assert.equal(effects.hull,-3);
assert.equal(effects.cost.BioGel,4);
assert.equal(effects.reputation.coalition,2);
assert.match(api.encounterChoiceSummary(effects),/Cost: BioGel:4/);
assert.match(api.encounterChoiceSummary(effects),/Reward: Alloy:28,Crystal:10/);
assert.match(api.encounterChoiceSummary(effects),/Hull -3/);
assert.match(api.encounterChoiceSummary(effects),/Fuel recovery: 12%/);
assert.match(api.encounterChoiceSummary(effects),/Decoded insight/);
const plain=api.encounterChoiceEffects(choice,false,null,scaleBase,scaleInsight,addEvidence,false);
assert.equal(plain.reward.Alloy,20);
assert.equal(plain.hull,-7);
assert.equal(api.encounterChoiceEffects({},false,null,scaleBase,scaleInsight,addEvidence).hull,0);
assert.match(html,/encounterRewardPreview\(choice,insight,fieldEvidence\)/);
assert.match(html,/effects=encounterChoiceEffects\(choice,usedInsight,fieldEvidence/);
assert.match(html,/reward=effects\.reward/);
assert.match(html,/hullChange=effects\.hull/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 118: exact encounter previews, insight, field evidence, costs, hull and standing passed.");
