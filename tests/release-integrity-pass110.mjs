import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const marker="// BEGIN PASS 110 — RELEASE ECONOMY AND OFFLINE MISSION GUARDS",
 end="// END PASS 110 — RELEASE ECONOMY AND OFFLINE MISSION GUARDS";
const block=html.split(marker)[1]?.split(end)[0];
assert.ok(block,"Guard implementation is present");
const {verifiedDailyReward,safeDailyProgress,fleetMissionClock}=vm.runInNewContext(
 block+"\n({verifiedDailyReward,safeDailyProgress,fleetMissionClock})",{Date,Math,Number,Object});
const stringify=v=>JSON.stringify(v);
assert.equal(stringify(verifiedDailyReward({Alloy:12,DataCores:3},{Alloy:0,DataCores:10})),stringify({Alloy:12,DataCores:3}));
assert.equal(stringify(verifiedDailyReward({Alloy:0,DataCores:-10,Crystal:NaN,Helium3:Infinity,Unknown:7},{Alloy:0,DataCores:0,Crystal:0,Helium3:0})),stringify({}));
assert.equal(stringify(verifiedDailyReward({Alloy:2.3,Crystal:1000001,DataCores:4},{Alloy:0,Crystal:0,DataCores:0})),stringify({DataCores:4}));
assert.equal(safeDailyProgress(NaN,5),0);assert.equal(safeDailyProgress(-2,5),0);
assert.equal(safeDailyProgress(9,5),5);assert.equal(safeDailyProgress(2,5),2);
const now=1730000000000;
const good={id:"m1",startAt:now-60000,endAt:now+90000,duration:150};
assert.equal(stringify(fleetMissionClock(good,now)),stringify(good),"Healthy mission timestamps unchanged");
const overdue={id:"m2",startAt:now-3600000,endAt:now-10000,duration:210};
assert.equal(fleetMissionClock(overdue,now).endAt,overdue.endAt,"Completed offline mission stays completed");
const broken={id:"m3",startAt:NaN,endAt:now+100000000,duration:Infinity};
const fixed=fleetMissionClock(broken,now);
assert.ok(fixed.endAt<=now+180000,"Future clock bounded");
assert.ok(Number.isFinite(fixed.startAt)&&fixed.startAt<=fixed.endAt);
const daily=html.slice(html.indexOf("      function trackDaily("),html.indexOf("      function pilotScore("));
assert.match(daily,/verifiedDailyReward\(op.reward,game.resources\)/);
assert.match(daily,/if\(changed\)saveGame\(false\)/);
assert.match(daily,/if\(!Number.isFinite\(value\)\|\|value<=0\)return/);
assert.match(html,/out.missions = Array.isArray\(out.missions\)/);
assert.match(html,/fleetMissionClock\(m\)/);
assert.match(html,/SAVE_VERSION = 20/);
// End-to-end isolated daily advance → save → single claim, including invalid increments.
const op={id:"daily-1",type:"sector",goal:2,progress:0,complete:false,claimed:false,
  title:"Chart routes",reward:{Alloy:12,DataCores:3,Unknown:999}};
const state={dailyOps:{ops:[op]},resources:{Alloy:0,DataCores:0},captainLog:{dailyCompleted:0}};
let saves=0,rewardsNotified=0;
const dailyCode=html.slice(html.indexOf("      function trackDaily("),html.indexOf("      function pilotScore("));
const dailyActions=new Function("game","ensureDailyOps","safeDailyProgress","verifiedDailyReward",
 "saveGame","playSound","toast","addActivity","checkMilestones","fmt","renderMenu",
 dailyCode+"\nreturn {trackDaily,claimDaily};")(
 state,()=>state.dailyOps,safeDailyProgress,verifiedDailyReward,()=>{saves++;},
 ()=>{},()=>{rewardsNotified++;},()=>{},()=>{},x=>JSON.stringify(x),()=>{});
dailyActions.trackDaily("sector",NaN);
dailyActions.trackDaily("sector",-8);
assert.equal(op.progress,0,"Invalid task progress must have no effect");
dailyActions.trackDaily("sector",1);
assert.equal(op.progress,1);assert.equal(saves,1,"Partial objective is saved");
dailyActions.trackDaily("sector",1);
assert.equal(op.complete,true);
dailyActions.trackDaily("sector",10);
assert.equal(op.progress,2,"Completed objective cannot overcount");
dailyActions.claimDaily("daily-1");
assert.equal(state.resources.Alloy,12);
assert.equal(state.resources.DataCores,3);
assert.equal(state.resources.Unknown,undefined);
assert.equal(state.captainLog.dailyCompleted,1);
dailyActions.claimDaily("daily-1");
assert.equal(state.resources.Alloy,12,"A repeated claim never pays again");
assert.equal(state.captainLog.dailyCompleted,1);

console.log("Pass 110: daily reward allowlist, finite progress, offline fleet clocks, persistence and backward compatibility passed.");
