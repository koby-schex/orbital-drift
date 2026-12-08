import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.split("// BEGIN PASS 124 — ACTIONABLE EXPEDITION WAYFINDING")[1]
  ?.split("// END PASS 124 — ACTIONABLE EXPEDITION WAYFINDING")[0];
assert.ok(code,"Mobile expedition actions are bundled");
const game={system:{seed:3,isTutorial:false},frigate:{built:true}};
let plan={next:{current:true,returnable:true,research:{claimed:false,
  label:"Resonance Inquiry",stepsDone:0,dossierDone:false}},
 remaining:["crystalReach"]};
const api=vm.runInNewContext(code+
  "\n({expeditionAtlasNextAction,expeditionAtlasNextActionHtml})",{
  game,esc:String,betweenSectorName:String,
  expeditionAtlasRoutePlan:()=>plan,
  btn:(label,action,arg,enabled)=>[label,action,arg,enabled].join("|")});
assert.equal(api.expeditionAtlasNextAction().key,"survey");
assert.equal(api.expeditionAtlasNextAction().action,"openSection");
assert.equal(api.expeditionAtlasNextAction().arg,"planets");
assert.match(api.expeditionAtlasNextActionHtml(),/Open formations/);
plan.next.research.dossierDone=true;
plan.next.research.stepsDone=1;
assert.equal(api.expeditionAtlasNextAction().key,"flight");
assert.equal(api.expeditionAtlasNextAction().arg,"system|travel");
plan.next.research.stepsDone=2;
assert.equal(api.expeditionAtlasNextAction().key,"file");
assert.equal(api.expeditionAtlasNextAction().action,"claimLivingExpeditionChain");
plan.next={current:false,index:8,returnable:true,system:{name:"Trace Archive"},
 research:{claimed:false,label:"Fragment Inquiry"}};
assert.equal(api.expeditionAtlasNextAction().key,"revisit");
assert.equal(api.expeditionAtlasNextAction().arg,8);
assert.equal(api.expeditionAtlasNextAction(plan,false).enabled,false);
assert.match(api.expeditionAtlasNextActionHtml(),/Travel to charted reach/);
plan.next=null;
assert.equal(api.expeditionAtlasNextAction().key,"uncharted");
assert.equal(api.expeditionAtlasNextAction().arg,null);
plan.remaining=[];
assert.equal(api.expeditionAtlasNextAction().key,"complete");
assert.doesNotMatch(api.expeditionAtlasNextActionHtml(),/data-action=/);
game.system.isTutorial=true;
assert.equal(api.expeditionAtlasNextAction(),null);
assert.equal(api.expeditionAtlasNextActionHtml(),"");
game.system.isTutorial=false;
plan.next={current:false,index:2,returnable:false,research:{claimed:false}};
assert.equal(api.expeditionAtlasNextAction(),null,"Closed passages cannot be suggested");
assert.match(html,/expeditionAtlasNextActionHtml\(\)\+expeditionAtlasRouteBrief\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
  assert.doesNotThrow(()=>new Function(script),"Main game script parses");
console.log("Pass 124: atlas action routing, optional Pioneer gating and closed passages passed");
