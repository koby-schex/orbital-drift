import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 119 — LONG-TAIL ENCOUNTER DECISION ECHOES")[1]
 ?.split("// END PASS 119 — LONG-TAIL ENCOUNTER DECISION ECHOES")[0];
assert.ok(src,"Decision echo implementation found");
const state={decisionEcho:null,decisionEchoHistory:[]};
const a=vm.runInNewContext(src+"\n({DECISION_ECHO_STYLES,hydrateDecisionEcho,hydrateDecisionEchoHistory,offerDecisionEcho,decisionEchoOpportunity,resolveDecisionEcho,decisionEchoHtml})",{
 Object,Array,Number,Math,String,
 worldEventState:()=>state,systemEventKey:s=>String(s.seed),esc:String
});
assert.equal(a.DECISION_ECHO_STYLES.length,3);
const origin={seed:123,isTutorial:false},later={seed:124,isTutorial:false};
assert.equal(a.offerDecisionEcho({id:"encounter-1"},0,origin).approach,0);
assert.equal(a.offerDecisionEcho({id:"encounter-2"},1,origin),null,"Active echo retained");
assert.equal(a.decisionEchoOpportunity(origin,0,state),null,"Same reach cannot redeem");
assert.equal(a.decisionEchoOpportunity({...later,isTutorial:true},0,state),null);
assert.equal(a.decisionEchoOpportunity(later,99,state).matched,false);
const matched=a.decisionEchoOpportunity(later,0,state);
assert.equal(matched.reward.DataCores,5);
assert.equal(matched.reward.Crystal,2);
assert.match(a.decisionEchoHtml(later),/comparison ready/);
assert.equal(a.resolveDecisionEcho(later,0).matched,true);
assert.equal(a.resolveDecisionEcho(later,0),null,"One-time resolution");
assert.equal(state.decisionEchoHistory.length,1);
assert.equal(a.offerDecisionEcho({id:"encounter-2"},2,origin).approach,2);
const alternative=a.resolveDecisionEcho(later,1);
assert.equal(alternative.matched,false);
assert.equal(alternative.reward.DataCores,2);
assert.equal(alternative.reward.Crystal,undefined);
for(let i=0;i<40;i++){
 assert.ok(a.offerDecisionEcho({id:"e"+i},i%3,{seed:i+300}));
 assert.ok(a.resolveDecisionEcho({seed:i+400},i%3));
}
assert.equal(state.decisionEchoHistory.length,24,"History bounded");
assert.equal(a.hydrateDecisionEcho({source:"x",id:"i",approach:12}),null);
assert.equal(a.hydrateDecisionEchoHistory([{}]).length,0);
assert.equal(a.hydrateDecisionEchoHistory(state.decisionEchoHistory).length,24);
assert.match(html,/const nextLead=offerCrossingLead\(decision\),/);
assert.match(html,/nextEcho=offerDecisionEcho\(decision,Number\(choiceIndex\),game\.system\)/);
assert.match(html,/const decisionEcho=resolveDecisionEcho\(game\.system,selected\)/);
assert.match(html,/decisionEchoOpportunity\(game\.system,index,worldEventState\(\)\)/);
assert.match(html,/decisionEchoHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 119: persistent decision echoes, cross-reach gate, preview parity and one-use payouts passed.");
