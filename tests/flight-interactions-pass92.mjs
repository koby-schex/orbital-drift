import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const helper=html.split("// BEGIN PASS 92 — FLIGHT RESPONSE AND FAST RECOVERY")[1]?.split("// END PASS 92 — FLIGHT RESPONSE AND FAST RECOVERY")[0];
const css=html.split("/* BEGIN PASS 92 — COMPACT SAFE FLIGHT ZONES */")[1]?.split("/* END PASS 92 — COMPACT SAFE FLIGHT ZONES */")[0];
assert.ok(helper&&css);
const {flightTurnBlend,flightBrakeRetention,pioneerRecoverySeconds}=vm.runInNewContext(helper+"\n({flightTurnBlend,flightBrakeRetention,pioneerRecoverySeconds})",{
 clamp:(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
});
assert.equal(flightTurnBlend(0),0);
assert.ok(flightTurnBlend(1)>.12 && flightTurnBlend(1)<.14);
assert.ok(flightTurnBlend(100)<=.42,"No overshoot on long frame");
assert.ok(flightTurnBlend(2)>flightTurnBlend(1));
assert.equal(flightBrakeRetention(5,0,1),1);
assert.ok(flightBrakeRetention(14,.2,2)<flightBrakeRetention(4,.2,2));
assert.ok(flightBrakeRetention(12,.2,100)>=.12);
assert.equal(["outbound","service","returning"].map(pioneerRecoverySeconds).join(","),"7,3,7");
assert.equal(pioneerRecoverySeconds("unknown"),0);
assert.match(html,/s\.angle \+= angleDiff\(a, s\.angle\) \* flightTurnBlend\(dt, Math\.hypot\(touch\.x, touch\.y\)\)/);
assert.match(html,/const brake = flightBrakeRetention\(Math\.hypot\(s\.vx,s\.vy\),cls\.brake,dt\)/);
assert.match(html,/Math\.abs\(tan\)<\.08 \? \(s\.lockDirection===-1\?-1:1\)/);
assert.match(html,/duration: pioneerRecoverySeconds\("outbound"\)/);
assert.match(html,/rescue\.duration = pioneerRecoverySeconds\("service"\)/);
assert.match(html,/rescue\.duration = pioneerRecoverySeconds\("returning"\)/);
assert.match(css,/body\.joystick-large \.stick/);
assert.match(css,/fuel-hud/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 92: flight response and fast rescue checks passed");
