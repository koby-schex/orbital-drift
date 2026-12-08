import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 126 — LIVING DISCOVERY IMPRESSIONS")[1]
 ?.split("// END PASS 126 — LIVING DISCOVERY IMPRESSIONS")[0];
assert.ok(src,"Pass 126 field interpretation code bundled");
const families=["innerForge","gasFrontier","crystalReach","bioCluster",
  "ancientArchive","voidRim","parallel","cosmicSpirit"];
const world={discoveryImpressions:{},discoveryInsights:{},fieldFlights:{},
 fieldIntelligenceHistory:[],decisionEchoHistory:[]};
const game={system:{seed:100,specialType:"innerForge",isTutorial:false},
 frigate:{built:false},resources:{}};
let saves=0,rerenders=0,events=0;
const env={Object,Array,Math,Number,String,Set,game,worldEventState:()=>world,
 systemEventKey:s=>String(s.seed),
 livingReachDossier:()=>({claimed:world.fieldFlights[String(game.system.seed)]?.claimed===true}),
 fmt:reward=>Object.entries(reward).map(([key,n])=>key+":"+n).join(", "),
 esc:String,btn:(label,fn,arg)=>label+"|"+fn+"|"+arg,
 grantReward:reward=>{for(const [key,n] of Object.entries(reward))
   game.resources[key]=(game.resources[key]||0)+n;return reward;},
 addActivity:()=>events++,saveGame:()=>saves++,renderMenu:()=>rerenders++,toast:()=>{}};
const api=vm.runInNewContext(src+
 "\n({DISCOVERY_IMPRESSION_PATTERNS,DISCOVERY_IMPRESSION_METHODS,hydrateDiscoveryImpressions,hydrateDiscoveryInsights,discoveryImpressionSummary,discoveryImpressionOffer,discoveryImpressionReward,interpretDiscoveryImpression,discoveryImpressionsHtml})",env);
assert.deepEqual(Array.from(families,f=>api.DISCOVERY_IMPRESSION_PATTERNS[f].length),
 Array(8).fill(3),"24 unique family observations");
assert.equal(new Set(families.flatMap(f=>Array.from(api.DISCOVERY_IMPRESSION_PATTERNS[f],p=>p[0]))).size,24);
assert.equal(api.discoveryImpressionOffer().ready,false,"Needs existing research");
assert.equal(api.interpretDiscoveryImpression({method:0,key:"innerForge:0"}),false);
world.fieldFlights["100"]={claimed:true};
const first=api.discoveryImpressionOffer();
assert.equal(first.ready,true);
assert.equal(first.linked,false);
assert.equal(api.interpretDiscoveryImpression({method:0,key:first.key}),true);
assert.equal(api.interpretDiscoveryImpression({method:0,key:first.key}),false,
 "Stale double-taps cannot claim another impression");
assert.equal(api.interpretDiscoveryImpression({method:-1,key:first.key}),false);
assert.equal(api.interpretDiscoveryImpression({method:5,key:first.key}),false);
assert.equal(api.interpretDiscoveryImpression({method:"bad",key:first.key}),false);
assert.equal(api.discoveryImpressionSummary().count,1);
assert.equal(game.resources.DataCores,3);
assert.equal(saves,1);
const second=api.discoveryImpressionOffer();
assert.notEqual(second.key,first.key,"Next impression differs");
assert.equal(api.interpretDiscoveryImpression({method:1,key:second.key}),true);
assert.equal(game.resources.DataCores,5);
assert.equal(game.resources.Crystal,1);
game.system={seed:101,specialType:"gasFrontier",isTutorial:false};
world.fieldFlights["101"]={claimed:true};
const linked=api.discoveryImpressionOffer();
assert.equal(linked.linked,true);
assert.match(linked.context,/Earlier independent/);
assert.equal(api.discoveryImpressionReward(0,linked,world.discoveryImpressions,world.discoveryInsights).DataCores,8,
 "Preview includes one-time cross-family insight bonus");
assert.equal(api.interpretDiscoveryImpression({method:0,key:linked.key}),true);
assert.equal(world.discoveryInsights["0"],true);
assert.equal(game.resources.DataCores,13,"Study plus one-off cross-reach insight");
game.system={seed:102,specialType:"crystalReach",isTutorial:false};
world.fieldFlights["102"]={claimed:true};
world.decisionEchoHistory.push({id:"e",source:"100"});
assert.equal(api.discoveryImpressionOffer().verified,true);
assert.equal(api.interpretDiscoveryImpression({method:2,key:api.discoveryImpressionOffer().key}),true);
assert.equal(game.resources.Alloy,1);
assert.ok(api.discoveryImpressionsHtml().includes("Field impressions"));
assert.equal(api.discoveryImpressionSummary().families,3);
assert.equal(saves,4);assert.equal(rerenders,4);assert.equal(events,4);
assert.equal(api.hydrateDiscoveryImpressions({ "innerForge:0":{method:2,source:"a"},
 "gasFrontier:2":{method:7},junk:{method:1}})["innerForge:0"].method,2);
assert.equal(api.hydrateDiscoveryImpressions({junk:{method:1}}).junk,undefined);
assert.equal(api.hydrateDiscoveryInsights({"0":true,"1":1,"9":true})["1"],undefined);
assert.equal(api.hydrateDiscoveryInsights({"0":true,"1":1,"9":true})["9"],undefined);
game.system.isTutorial=true;
assert.equal(api.discoveryImpressionOffer(),null);
assert.equal(api.interpretDiscoveryImpression({method:0,key:"innerForge:0"}),false);
assert.equal(api.discoveryImpressionsHtml(),"");
assert.match(html,/discoveryImpressions: hydrateDiscoveryImpressions/);
assert.match(html,/discoveryInsights: hydrateDiscoveryInsights/);
assert.match(html,/discoveryImpressionsHtml\(\)/);
assert.match(html,/interpretDiscoveryImpression,/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
  assert.doesNotThrow(()=>new Function(script),"Main script parses");
console.log("Pass 126: 24 reach impressions, discovery consequences, repeat-safe rewards and legacy hydration passed");
