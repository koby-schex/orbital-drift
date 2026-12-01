import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const begin="// BEGIN LIVING BETWEEN",end="// END LIVING BETWEEN";
assert.ok(html.includes(begin)&&html.includes(end),"Living Between code is included in the offline bundle");
const section=html.split(begin)[1].split(end)[0];
const game={system:{name:"Strange Reach",seed:21},worldEvents:{records:{},history:[],reachPulses:{},pendingLead:null,fulfilledLeads:[]}};
const env={
  game,
  systemEventKey:system=>String((system||game.system)?.seed||"unknown"),
  worldEventState:()=>game.worldEvents,
  card:(name,content)=>name+content,
  esc:s=>String(s)
};
const api=vm.runInNewContext(section+"\n({LIVING_REACH_PULSES,hydrateReachPulses,livingReachPulseFor,currentLivingReachPulse,arriveLivingReach,livingReachPulseHtml,hydrateCrossingLead,offerCrossingLead,resolveCrossingLead})",env);
assert.equal(api.LIVING_REACH_PULSES.length,4);
assert.equal(api.livingReachPulseFor({isTutorial:true,seed:1}),null);
assert.equal(api.currentLivingReachPulse(null),null);
const first=api.arriveLivingReach(game.system),next=api.arriveLivingReach(game.system);
assert.notEqual(first.key,next.key,"Returning to a reach must visibly change its condition");
assert.equal(game.worldEvents.reachPulses["21"].visits,2);
assert.equal(api.currentLivingReachPulse().key,next.key);
assert.equal(api.livingReachPulseFor(game.system,2).key,next.key);
const serialized=JSON.parse(JSON.stringify(game.worldEvents));
assert.equal(api.hydrateReachPulses(serialized.reachPulses)["21"].visits,2);
assert.equal(api.hydrateReachPulses({"tooHigh":{visits:9999999}}).tooHigh.visits,999);
assert.equal(Object.keys(api.hydrateReachPulses(null)).length,0);
assert.equal(Object.keys(api.hydrateReachPulses([])).length,0);
assert.match(api.livingReachPulseHtml(),/Living reach/);
assert.match(api.livingReachPulseHtml(),/Visit 2/);

assert.equal(api.hydrateCrossingLead({id:"x",source:"A",kind:"unknown"}),null);
assert.equal(api.hydrateCrossingLead({id:"x",source:"",kind:"aid"}),null);
assert.equal(api.hydrateCrossingLead({id:"x",source:"A",kind:"aid"}).kind,"aid");
const decision={id:"decision-1",sector:"Origin",reputation:{coalition:2}};
const lead=api.offerCrossingLead(decision);
assert.equal(lead.kind,"aid");
assert.equal(api.offerCrossingLead({id:"decision-2",sector:"Origin",reputation:{}}),null,"Pending leads do not overwrite each other");
assert.equal(api.resolveCrossingLead({name:"Origin",seed:1}),null,"Cannot resolve in the originating reach");
assert.ok(game.worldEvents.pendingLead);
const claimed=api.resolveCrossingLead({name:"Another Reach",seed:2});
assert.equal(claimed.reward.BioGel,4);
assert.equal(game.worldEvents.pendingLead,null);
assert.equal(api.resolveCrossingLead({name:"Another Reach",seed:2}),null,"Lead rewards must not be farmable");
assert.equal(api.offerCrossingLead(decision),null,"Fulfilled lead cannot be reissued");
assert.equal(game.worldEvents.fulfilledLeads.length,1);
assert.equal(api.offerCrossingLead({id:"decision-3",sector:"Elsewhere",reputation:{echo:1}}).kind,"inquiry");
assert.equal(api.resolveCrossingLead({name:"Third Reach",seed:3}).reward.Crystal,3);

for(const pattern of [
  /reachPulses: hydrateReachPulses\(raw\.reachPulses\)/,
  /pendingLead: hydrateCrossingLead\(raw\.pendingLead\)/,
  /fulfilledLeads: Array\.isArray\(raw\.fulfilledLeads\)/,
  /arriveLivingReach\(game\.system\)/,
  /livingReachPulseHtml\(\) \+/,
  /const crossLead=resolveCrossingLead\(game\.system\)/,
  /const nextLead=offerCrossingLead\(decision\)/,
  /LIVING_REACH_PULSES\.indexOf\(pulse\)\+1/,
  /SAVE_VERSION = 20/
])assert.match(html,pattern);
console.log("Living Between: seeded rotating reach conditions, visual phases, cross-reach leads, anti-farming and optional legacy state passed.");
