import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function extract(from,to){
  const start=html.indexOf("      function "+from+"("),end=html.indexOf("      function "+to+"(",start+1);
  assert.ok(start>=0&&end>start,"Unable to extract "+from);
  return html.slice(start,end);
}

// The Pioneer should direct a docked player to claim rewards before jumping.
const game={ship:{fuel:100,maxFuel:100},frigate:{built:true},system:{isTutorial:false}};
let opened="";
const smart=new Function("game","nearestSurveyTarget","nearestRefuelTarget",
  "nearestEcho","nearestSectorEvent","nearestBlackHole","pioneerRescue",
  "orbitingFrigate","fleetReadyCount","openFrigateTab","jumpSystem",
  extract("smartAction","updateSmartButton")+"\nreturn smartAction;"
)(
  game,()=>({body:null}),()=>({body:null}),()=>null,()=>null,()=>null,
  null,()=>true,()=>1,tab=>{opened=tab},()=>{}
);
const action=smart();
assert.equal(action.label,"Review Fleet Rewards");
action.run();
assert.equal(opened,"fleet");

// A tutorial objective must remain the top recommendation even when fuel is low.
const tutorial={ship:{fuel:1,maxFuel:100},system:{isTutorial:true},missionStage:6};
const next=new Function("game","currentTarget","nearestBody","nearestEcho",
  "nearestSectorEvent","nearestBlackHole","unclaimedProduction",
  "tutorialObjectives","tutorialObjective","orbitingFrigate",
  extract("nextBestAction","guidedTutorialCard")+"\nreturn nextBestAction;"
)(
  tutorial,()=>null,()=>({body:null}),()=>null,()=>null,()=>null,
  {},Array.from({length:7},()=>({})),()=>({action:"Cross into the Between",menu:"system",title:"Pioneer crossing"}),()=>true
);
assert.equal(next().title,"Cross into the Between","Low fuel cannot bury a tutorial task");

// Return-only reaches must be rejected before route generation or spending boosts.
let ensured=0,consumed=0,denied="";
const jump=new Function("pioneerRescue","systems","currentSystemIndex","game",
  "orbitingFrigate","toast","ensureSystemIndex","consumeFleetJumpBoosts",
  extract("jumpSystem","chartedJumpCandidates")+"\nreturn jumpSystem;"
)(
  null,[{nonReturnable:false},{nonReturnable:true}],0,
  {frigate:{built:true},system:{isTutorial:false}},()=>true,
  value=>{denied=value},()=>{ensured++},()=>{consumed++}
);
jump(1);
assert.match(denied,/cannot be revisited/);
assert.equal(ensured,0);
assert.equal(consumed,0);

// The claim must reconcile offline return times before inspecting ship readiness.
const claim=extract("completeFleetMission","applyFleetBoosts");
assert.match(claim,/updateFleetMissions\(\)/);
assert.ok(claim.indexOf("updateFleetMissions();")<claim.indexOf("s.status !== \"ready\""));
assert.match(html,/function updateFleetMissions\(\)/);
assert.match(html,/function hydrateFleet\(f\)/);
assert.match(html,/function startPioneerRescue\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 97: contextual Pioneer rewards, tutorial priority, travel guard and offline fleet claim reconciliation passed.");
