import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
function extract(from,to){
 const a=html.indexOf("      function "+from+"(");
 const b=html.indexOf("      function "+to+"(",a+1);
 assert.ok(a>=0 && b>a,"Unable to extract "+from);return html.slice(a,b);
}
// Rescue completion must not run the normal ship input/physics branch on
// the same frame even if the Pioneer clears the rescue state during docking.
const s={x:0,y:0,angle:0};
const game={ship:s};
let rescue={phase:"returning"},physics=0,orbit=0;
const updateShip=new Function("game","shipStats","getRescue","setRescue","updatePioneerRescue",
 "updateOrbit","touch","keys","angleDiff","flightTurnBlend","Math","gravity",
 extract("updateShip","scanPlanet")
 .replaceAll("pioneerRescue","getRescue()")
 .replace("if (getRescue()) updateOrbit(dt);","if (getRescue()) updateOrbit(dt);")
 + "\nreturn updateShip;")(
 game,()=>({turn:1,thrust:10,fuelDrain:1}),
 ()=>rescue,v=>{rescue=v},()=>{rescue=null},
 ()=>{orbit++;return false},{active:false},new Set(["w"]),()=>0,()=>0,Math,
 ()=>{physics++}
);
updateShip(1);
assert.equal(rescue,null);
assert.equal(orbit,0,"Completing rescue should not apply orbit movement again");
assert.equal(physics,0,"Completing rescue must not run free-flight movement");
assert.equal(s.x,0);
// Fleet mission bars need a numeric 0-100 result for broken/old timestamps.
const progress=new Function("clamp","Date",extract("fleetActiveProgress","timeLeft")+"\nreturn fleetActiveProgress;")(
 (x,a,b)=>Math.min(b,Math.max(a,x)),{now:()=>150}
);
assert.equal(progress({startAt:100,endAt:200}),50);
assert.equal(progress({startAt:100,endAt:100}),0);
assert.equal(progress({startAt:NaN,endAt:200}),0);
assert.equal(progress({startAt:0,endAt:Infinity}),0);
assert.equal(progress(null),0);
assert.equal(progress({startAt:100,endAt:101}),100);
// Turn blending must not become NaN or infinite after malformed frame data.
const turn=new Function(extract("flightTurnBlend","flightBrakeRetention")+"\nreturn flightTurnBlend;")();
assert.equal(turn(NaN),0);
assert.equal(turn(Infinity),0);
assert.equal(turn(-1),0);
assert.ok(turn(1,1)>0 && turn(1,1)<0.42);
assert.ok(Number.isFinite(turn(1000,NaN)));
assert.ok(Number.isFinite(turn(1,Infinity)));
// Command overview must filter poisoned production instead of displaying NaN.
const overview=extract("pioneerCommandHubHtml","navIcon");
assert.match(overview,/Number\.isFinite\(value\) && value >= 1/);
assert.match(html,/function protectFuelFromJoystick\(/);
assert.match(html,/button\.orbit-release,button\.brake,button\.touch/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 102: post-rescue input isolation, valid fleet meters, turn blending and mobile command economy safeguards passed.");
