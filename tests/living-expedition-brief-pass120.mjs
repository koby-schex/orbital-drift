import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 120 — LIVING EXPEDITION BRIEF")[1]
 ?.split("// END PASS 120 — LIVING EXPEDITION BRIEF")[0];
assert.ok(src,"Expedition brief code present");
const f=["innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
const world={fieldFlights:{},records:{},fieldIntelligence:null,decisionEcho:null};
const system={seed:11,specialType:"crystalReach",isTutorial:false,bodies:[
 {type:"planet",discoveryRewardClaimed:false},{type:"star",discoveryRewardClaimed:false}]};
const fake={game:{sectorEvent:null},Math,Number,Object,Array,String,
 worldEventState:()=>world,systemEventKey:s=>String(s.seed),
 livingReachDossier:()=>({claimed:false,value:0,goal:2,label:"Survey 2",family:"crystalReach"}),
 REACH_FLIGHT_STUDIES:{crystalReach:{name:"Prism carving",task:"Turn across your travel vector while cruising"}},
 esc:String,fieldReachProfile:()=>({name:"Prismatic Reach"}),
 routeRow:(label,description,action,arg)=>[label,description,action,arg].join("|"),
 crossReachDiscoveryHtml:()=>"",fieldSynthesisHtml:()=>"",fieldIntelligenceHtml:()=>"",
 decisionEchoHtml:()=>"",livingReachDossierHtml:()=>"",reachFlightStudyHtml:()=>"",
 discoveryImpressionsHtml:()=>"",
 expeditionBriefPrimaryActionHtml:()=>"",livingExpeditionChain:()=>null,
 // Later optional nested panels are separately covered by passes 121 and 122.
 livingExpeditionChainHtml:()=>"",crossReachExpeditionMilestonesHtml:()=>""};
const api=vm.runInNewContext(src+"\n({EXPEDITION_REACH_NOTES,chooseExpeditionPriority,expeditionPriorityContext,expeditionBriefHtml,expeditionResearchArchiveHtml})",fake);
assert.equal(Object.keys(api.EXPEDITION_REACH_NOTES).length,8);
for(const k of f)assert.ok(api.EXPEDITION_REACH_NOTES[k].length>40);
const base={tutorial:false,unsurveyed:2,flightDone:false,dossierDone:false,
 signalAvailable:false,signalScanned:false,signalComplete:false,intelligenceReady:false,
 echoReady:false,livingActive:false};
const choice=(extra={})=>api.chooseExpeditionPriority({...base,...extra}).key;
assert.equal(api.chooseExpeditionPriority({tutorial:true}),null);
assert.equal(choice({signalAvailable:true}),"signal");
assert.equal(choice({signalAvailable:true,signalScanned:true}),"encounter");
assert.equal(choice({intelligenceReady:true}),"intelligence");
assert.equal(choice({echoReady:true,livingActive:true}),"echo");
assert.equal(choice({livingActive:true}),"living");
assert.equal(choice(),"survey");
assert.equal(choice({unsurveyed:0}),"flight");
assert.equal(choice({flightDone:true,unsurveyed:0}),"crossing");
assert.equal(choice({flightDone:true,unsurveyed:2}),"survey");
assert.equal(api.expeditionPriorityContext(system).unsurveyed,1,"Star excluded");
assert.equal(api.expeditionPriorityContext(system).family,"crystalReach");
assert.match(api.expeditionBriefHtml(system),/Survey a new formation/);
assert.match(api.expeditionBriefHtml(system),/Prismatic Reach/);
assert.match(api.expeditionBriefHtml(system),/Current expedition priorities/);
world.fieldFlights["11"]={claimed:true,progress:100};
assert.equal(api.expeditionPriorityContext(system).flightDone,true);
assert.equal(api.expeditionBriefHtml({...system,isTutorial:true}),"");
assert.match(api.expeditionResearchArchiveHtml(),/All research records/);
assert.match(html,/expeditionBriefHtml\(\)/);
assert.match(html,/expeditionResearchArchiveHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length);
for(const [,source] of scripts)assert.doesNotThrow(()=>new Function(source),"Main game script parses");
console.log("Pass 120: contextual priorities, eight reach notes, compact archive and script syntax validated.");
