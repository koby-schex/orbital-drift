import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const first="// BEGIN PASS 88 GAMEPLAY COHESION",last="// END PASS 88 GAMEPLAY COHESION";
assert.ok(html.includes(first)&&html.includes(last));
const section=html.split(first)[1].split(last)[0];
const contractTemplates=[
  {type:"survey",reward:{DataCores:4}},
  {type:"capture",reward:{Alloy:22}},
  {type:"speed",reward:{Plasma:10}},
  {type:"raid",reward:{Alloy:18}},
  {type:"echo",reward:{Crystal:8}}
];
const game={system:{isTutorial:false,bodies:[]},codex:{},frigate:{built:true},sectorEvent:null};
const fakeDefinitions=[{key:"one",title:"Archive First",steps:["Survey three reaches"]},{key:"two",title:"Archive Next",steps:["Decode signals"]}];
const thread={
  one:{ready:false,choice:null,progress:[1],goals:[3]},
  two:{ready:true,choice:null,progress:[1],goals:[1]}
};
const api=vm.runInNewContext(section+
  "\n({FIELD_CONTRACT_BONUS_TYPES,availableFieldContractTypes,balancedContractOffers,surveyedReachFamilyBonus,unfinishedThreadLead})",
  {game,contractTemplates,rand:i=>((i*13)%97)/97,FIELD_THREAD_DEFS:fakeDefinitions,
   fieldThreadStatus:key=>thread[key],captureLimit:()=>2,captureCapacityUsed:()=>0});
assert.equal(api.FIELD_CONTRACT_BONUS_TYPES.length,2);
const tutorial={isTutorial:true,bodies:[{type:"star"},{type:"planet",discoveryRewardClaimed:false,capturable:false}]};
const eligibleTutorial=api.availableFieldContractTypes(tutorial,{signalActive:true,encounterActive:true});
assert.equal(eligibleTutorial.has("survey"),true);
assert.equal(eligibleTutorial.has("signal"),false);
assert.equal(eligibleTutorial.has("encounter"),false);
assert.equal(eligibleTutorial.has("raid"),false);
const protectedReach={isTutorial:false,bodies:[
  {type:"star"}, {type:"planet",civilization:{name:"Independent"},capturable:true,discoveryRewardClaimed:true}]};
const protectedTypes=api.availableFieldContractTypes(protectedReach,{captureCapacity:2});
assert.equal(protectedTypes.has("capture"),false);
assert.equal(protectedTypes.has("raid"),false);
assert.equal(protectedTypes.has("survey"),false);
assert.deepEqual([...protectedTypes].sort(),["echo","speed"]);
const frontier={isTutorial:false,bodies:[
  {type:"planet",capturable:true,discoveryRewardClaimed:false,civilization:null},
  {type:"planet",captured:true,discoveryRewardClaimed:true,civilization:null}
]};
const available=api.availableFieldContractTypes(frontier,{captureCapacity:1,signalActive:true,encounterActive:true});
for(const k of ["survey","capture","raid","signal","encounter","speed","echo"])assert.ok(available.has(k));
const exhausted=api.availableFieldContractTypes(frontier,{captureCapacity:0,signalActive:false,encounterActive:false});
assert.equal(exhausted.has("capture"),false);
assert.equal(exhausted.has("signal"),false);
assert.equal(exhausted.has("encounter"),false);
for(const seed of [1,27,500,1201]){
  const chosen=api.balancedContractOffers(seed,available,["capture","echo"]);
  assert.equal(chosen.length,3);
  assert.equal(new Set(chosen.map(e=>e.type)).size,3);
  assert.ok(chosen.every(e=>available.has(e.type)));
  assert.deepEqual(api.balancedContractOffers(seed,available,["capture","echo"]).map(e=>e.type),chosen.map(e=>e.type));
}
assert.equal(api.balancedContractOffers(11,protectedTypes).length,2);
const b={type:"planet"};
const surveyWorld={isTutorial:false,archetype:{key:"crystalReach"}};
assert.equal(api.surveyedReachFamilyBonus(b,surveyWorld,{}).DataCores,4);
assert.equal(api.surveyedReachFamilyBonus(b,surveyWorld,{"one":{surveyed:true,archetypeKey:"crystalReach"}}).DataCores,undefined);
assert.equal(api.surveyedReachFamilyBonus(b,{isTutorial:true,archetype:{key:"crystalReach"}},{}).DataCores,undefined);
assert.equal(api.surveyedReachFamilyBonus({type:"star"},surveyWorld,{}).DataCores,undefined);
game.system.isTutorial=true;
assert.equal(api.unfinishedThreadLead(),null);
game.system.isTutorial=false;
assert.equal(api.unfinishedThreadLead().desc,"Survey three reaches • 1/3");
thread.one.choice={key:"chosen"};
assert.equal(api.unfinishedThreadLead().title,"Interpret: Archive Next");
thread.two.choice={key:"chosen"};
assert.equal(api.unfinishedThreadLead(),null);
for(const pattern of [
  /game\.contracts=balancedContractOffers\(seed,activeContractTypes\(\),previous\)/,
  /some\(c=>c\.complete\)\)return toast\("This reach has completed contracts/,
  /completeContract\("signal"\)/,
  /completeContract\("encounter"\)/,
  /firstFamily=surveyedReachFamilyBonus\(b\)/,
  /history=state\.decisions\.slice\(0,12\)/,
  /Math\.min\(2\.1,routeBoost\*specialist\*choirBoost\*sectorBoost\*fieldBoost\)/,
  /Field investigation: /,
  /Suggested next observation/,
  /SAVE_VERSION = 20/
])assert.match(html,pattern);
console.log("Pass 88: viable contracts, new signal/encounter rewards, anti-farming rerolls, diverse encounters, bounded stacks and research guidance passed.");
