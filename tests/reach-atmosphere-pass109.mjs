import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x);assert.ok(x>0&&y>x);return html.slice(x,y)};
const a=section("// BEGIN PASS 109 — DISTINCT REACH AUDIO","// END PASS 109 — DISTINCT REACH AUDIO"),
      v=section("// BEGIN PASS 109 — LIVING BETWEEN ENVIRONMENTS","// END PASS 109 — LIVING BETWEEN ENVIRONMENTS"),
      c=section("// BEGIN PASS 109 — CROSSING IDENTITY","// END PASS 109 — CROSSING IDENTITY");
const sounds=vm.runInNewContext(a+"\n({reachAudioTone,REACH_AUDIO_TONES,scheduleReachAudioTone})",{
 game:{system:{seed:33,archetype:{key:"innerForge"}},settings:{music:"On",musicVolume:.55}},
 currentLivingReachPulse:()=>null,ninefoldCinemaProfile:()=>({pitch:0}),
 audioHz:n=>440*Math.pow(2,(n-69)/12),audioVoice:()=>{}});
const families=Object.keys(sounds.REACH_AUDIO_TONES);
assert.equal(families.length,8);
assert.equal(new Set(families.map(f=>sounds.REACH_AUDIO_TONES[f][0])).size,8);
assert.equal(sounds.reachAudioTone().family,"innerForge");
const system={seed:92,archetype:{key:"bioCluster"}};
assert.equal(sounds.reachAudioTone(system,{music:"On"}).family,"bioCluster");
assert.equal(sounds.reachAudioTone(system,{music:"Off"}),null);
assert.equal(sounds.reachAudioTone({isTutorial:true,archetype:{key:"innerForge"}},{music:"On"}),null);
const visual=vm.runInNewContext(v+"\n({reachAmbientProfile,REACH_AMBIENT_FORMS,drawLivingReachAtmosphere})",{
 game:{system:{archetype:{key:"voidRim"},seed:27},settings:{graphics:"High",motion:"On"}},
 W:390,H:844,t:100,ctx:{save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},
 ellipse(){},bezierCurveTo(){},stroke(){}}});
assert.equal(Object.keys(visual.REACH_AMBIENT_FORMS).length,8);
for(const f of families){
 const sys={seed:87,archetype:{key:f}};
 assert.equal(visual.reachAmbientProfile(sys,{graphics:"High",motion:"On"}).count,4);
 assert.equal(visual.reachAmbientProfile(sys,{graphics:"Medium",motion:"On"}).count,2);
 assert.equal(visual.reachAmbientProfile(sys,{graphics:"Low",motion:"On"}).count,0);
 assert.equal(visual.reachAmbientProfile(sys,{graphics:"High",motion:"Reduced"}).motion,false);
 assert.equal(visual.reachAmbientProfile(sys,{graphics:"High",performanceMode:"Battery Saver"}).count,0);
 assert.equal(JSON.stringify(visual.reachAmbientProfile(sys,{graphics:"High"})),JSON.stringify(visual.reachAmbientProfile(sys,{graphics:"High"})));
}
assert.equal(visual.reachAmbientProfile({isTutorial:true,seed:1,archetype:{key:"voidRim"}},{}),null);
assert.ok(c.includes("function drawCrossingIdentity"));
assert.match(html,/scheduleReachAudioTone\(a,bar,when,a\.bar-1\)/);
assert.match(html,/drawLivingReachAtmosphere\(\)/);
assert.match(html,/drawCrossingIdentity\(frame\)/);
assert.match(html,/drawReachDepth\(\);\s*drawFlightShear\(\);\s*drawAbyssMotion\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 109: family audio identity, motion budgets, arrival variants, reduced motion, tutorial and save integrity passed.");
