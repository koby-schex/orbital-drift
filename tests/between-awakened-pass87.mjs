import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const start="// BEGIN PASS 87 REACH CINEMA",end="// END PASS 87 REACH CINEMA";
assert.ok(html.includes(start)&&html.includes(end));
const section=html.split(start)[1].split(end)[0];
const api=vm.runInNewContext(section+
  "\n({NINEFOLD_REACH_CINEMA,ninefoldCinemaProfile,paintNinefoldCinematicTraces,drawNinefoldCinematicDrift,drawNinefoldFormationHalo})");
const keys=["threshold","innerForge","gasFrontier","crystalReach","bioCluster","ancientArchive","voidRim","parallel","cosmicSpirit"];
for(const key of keys){
  const system=key==="threshold"?{isTutorial:true,archetype:{key:"gasFrontier"},seed:12}:
    ["parallel","cosmicSpirit"].includes(key)?{specialType:key,seed:42}:{archetype:{key},seed:42};
  const high=api.ninefoldCinemaProfile(system,{graphics:"High",motion:"On"});
  const low=api.ninefoldCinemaProfile(system,{graphics:"Low",motion:"On"});
  const medium=api.ninefoldCinemaProfile(system,{graphics:"Medium",motion:"On"});
  assert.equal(high.family,key);
  assert.ok(high.density>=3&&high.density<=7,"Geometry budgets must be bounded");
  assert.ok(medium.density<=4);
  assert.equal(low.density,2);
  assert.equal(low.animate,false);
  assert.equal(api.ninefoldCinemaProfile(system,{graphics:"High",motion:"Reduced"}).animate,false);
  assert.equal(api.ninefoldCinemaProfile(system,{graphics:"High",performanceMode:"Battery Saver"}).animate,false);
  assert.equal(api.ninefoldCinemaProfile(system,{graphics:"High",motion:"On"}).pitch,high.pitch);
  assert.equal(api.ninefoldCinemaProfile(system,{graphics:"High",motion:"On"},{key:"chorus"}).pitch,high.pitch+2);
  assert.equal(api.ninefoldCinemaProfile(system,{graphics:"High",motion:"On"},{key:"quiet"}).pitch,high.pitch-2);
}
assert.equal(api.ninefoldCinemaProfile({archetype:{key:"unknown"}}).family,"unknown");
assert.equal(api.ninefoldCinemaProfile(null).density,3);
const params={system:{seed:17,archetype:{key:"crystalReach"}},settings:{graphics:"High"},pulse:{key:"veil"}};
const operations=[];
const context={
  globalCompositeOperation:"source-over",
  save(){operations.push("save");},restore(){operations.push("restore");},
  createLinearGradient(){return {addColorStop(){}};},
  beginPath(){},moveTo(){},lineTo(){},bezierCurveTo(){},arc(){},stroke(){},
};
const env={
  abyssalProfile:()=>({light:"#bba987",dust:"#80755d",turn:0}),
  rgba:(color,alpha)=>"rgba(25,20,15,"+alpha+")",
  Math
};
vm.runInNewContext(section+"\npaintNinefoldCinematicTraces(ctx,300,600,sys,{graphics:\"High\"},null);",{...env,ctx:context,sys:params.system});
assert.equal(operations.filter(x=>x==="save").length,1);
assert.equal(operations.filter(x=>x==="restore").length,1);
for(const pattern of [
  /paintNinefoldCinematicTraces\(c,width,height,game\.system,game\.settings,pulse\)/,
  /drawNinefoldCinematicDrift\(\)/,
  /drawNinefoldFormationHalo\(b,p\.x,p\.y,r\)/,
  /pitch=ninefoldCinemaProfile\(game\.system,game\.settings,currentLivingReachPulse\(\)\)\.pitch/,
  /audioHz\(note\+pitch\)/,
  /playSound\("discovery"\)/,
  /playSound\("signal"\)/,
  /playSound\("encounter"\)/,
  /\.menu\[data-section="ninefold"\] \.card/,
  /SAVE_VERSION = 20/
])assert.match(html,pattern);
console.log("Pass 87 Ninefold cinematic and audio integration checks passed.");
