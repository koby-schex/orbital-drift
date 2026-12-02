import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const artwork=readFileSync(new URL("../assets/threshold-cinematic-premium.svg",import.meta.url),"utf8");
const css=html.split("/* BEGIN PASS 90 — PREMIUM MOBILE GAME PRESENTATION")[1]?.split("/* END PASS 90 — PREMIUM MOBILE GAME PRESENTATION */")[0];
assert.ok(css&&css.length>18000,"Premium UI overrides must be bundled for offline iOS");
const selectors=[
  ".menu-head h3,#menuTitle",".menu-nav button",".menu .route-row",
  ".menu .card",".menu .command-status",".menu .menu-secondary-details",
  ".overlay:not(#titleOverlay):not(#onboardingOverlay)>.dialog",
  "#titleOverlay .title-screen","#titleOverlay .title-showcase",
  "#titleOverlay .title-actions button","#titleOverlay .title-logo",
  ".hud,.hud.collapsed",".fuel-hud",".objective-pill",".mini-map",
  ".touch,.brake,.orbit-release,.smart",".stick .knob",
  "@media(max-width:720px)","@media(max-width:350px)",
  "@media(max-height:660px)","@media(prefers-reduced-motion:reduce)"
];
for(const selector of selectors)assert.ok(css.includes(selector),"Missing visual treatment: "+selector);
for(const pattern of [
  /overflow-wrap:anywhere/,
  /min-width:0/,
  /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/,
  /safeTop/,
  /safeBottom/,
  /white-space:normal!important/,
  /min-height:44px!important/,
  /height:auto!important/,
  /premium-label-compact/
])assert.match(css,pattern);
assert.match(css,/threshold-cinematic-premium\.svg/);
assert.ok(artwork.startsWith("<svg")&&artwork.includes('viewBox="0 0 1080 1920"'));
assert.match(artwork,/<filter id="grain">/);
assert.match(artwork,/<linearGradient id="stone2"/);
assert.match(artwork,/<radialGradient id="farGlow"/);
assert.ok(!/<image\b/i.test(artwork),"Cinematic scene must remain local, self-contained and offline");
assert.ok(!/\b(Saturn|Mars|Venus|Jupiter)\b/.test(artwork),"Key art must not introduce conventional planets");
assert.match(html,/SAVE_VERSION = 20/);

const visual=html.split("// BEGIN PASS 90 — FILMIC DEPTH AND MATERIALS")[1]?.split("// END PASS 90 — FILMIC DEPTH AND MATERIALS")[0];
assert.ok(visual);
const lab=html.split("// BEGIN PASS 90 — VISIBLE LABEL SAFETY")[1]?.split("// END PASS 90 — VISIBLE LABEL SAFETY")[0];
assert.ok(lab);
const V=vm.runInNewContext(visual+"\n({premiumSceneBudget,paintPremiumCachedDepth,paintPremiumFormationMaterial})");
const B=V.premiumSceneBudget;
assert.equal(B({graphics:"Low"}).cachedStrata,2);
assert.equal(B({graphics:"Low"}).mineralEtches,0);
assert.equal(B({graphics:"High"}).cachedStrata,9);
assert.equal(B({graphics:"Medium"}).mineralEtches,3);
assert.equal(B({graphics:"High",performanceMode:"Battery Saver"}).polished,false);
assert.equal(B({graphics:"High",motion:"Reduced"}).moving,false);
const actions=[];
const gradient={addColorStop:(...v)=>actions.push(["stop",...v])};
const ctx={
  save(){actions.push("save")},restore(){actions.push("restore")},
  createRadialGradient(){return gradient},createLinearGradient(){return gradient},
  fillRect(){actions.push("fillRect")},beginPath(){},moveTo(){},lineTo(){},stroke(){actions.push("stroke")},clip(){actions.push("clip")}
};
const G=vm.runInNewContext(visual+
  "\n({paintPremiumCachedDepth,paintPremiumFormationMaterial})",
  {
    abyssalProfile:()=>({light:"#e2d3b3",dust:"#95b0ab",focus:[.5,.35]}),
    rgba:(color,a)=>"rgba(150,180,180,"+a+")",
    betweenContourPath:()=>{},Math
  });
G.paintPremiumCachedDepth(ctx,390,844,{seed:22},{graphics:"High"});
assert.ok(actions.includes("stroke"));
assert.equal(actions.filter(x=>x==="save").length,1);
assert.equal(actions.filter(x=>x==="restore").length,1);
actions.length=0;
G.paintPremiumCachedDepth(ctx,390,844,{seed:22},{graphics:"Low"});
assert.equal(actions.filter(x=>x==="stroke").length,0,"Low quality should skip extra stratum strokes");
actions.length=0;
G.paintPremiumFormationMaterial(ctx,{type:"planet",featureSeed:34},120,180,32,{graphics:"High"});
assert.ok(actions.includes("clip"));
assert.ok(actions.filter(x=>x==="stroke").length>0);
actions.length=0;
G.paintPremiumFormationMaterial(ctx,{type:"planet",featureSeed:34},120,180,5,{graphics:"High"});
assert.equal(actions.length,0,"Tiny forms should skip the shader pass");

function button({width=100,height=46,scrollWidth=100,scrollHeight=46,hidden=false,disabled=false}={}){
 const classes=new Set();
 return {hidden,disabled,clientWidth:width,clientHeight:height,scrollWidth,scrollHeight,
   classList:{add:s=>classes.add(s),remove:s=>classes.delete(s),contains:s=>classes.has(s)}};
}
const L=vm.runInNewContext(lab+"\n({premiumOverflowingLabel,premiumFitVisibleLabels,queuePremiumLabelCheck})",{requestAnimationFrame:f=>f()});
const safe=button(),overflow=button({scrollWidth:127}),tall=button({scrollHeight:78}),hidden=button({scrollWidth:120,hidden:true}),disabled=button({scrollWidth:120,disabled:true});
const root={isConnected:true,querySelectorAll:()=>[safe,overflow,tall,hidden,disabled]};
assert.equal(L.premiumFitVisibleLabels(root),2);
assert.equal(overflow.classList.contains("premium-label-compact"),true);
assert.equal(tall.classList.contains("premium-label-compact"),true);
assert.equal(safe.classList.contains("premium-label-compact"),false);
assert.equal(hidden.classList.contains("premium-label-compact"),false);
assert.equal(disabled.classList.contains("premium-label-compact"),false);
overflow.scrollWidth=100;tall.scrollHeight=46;
assert.equal(L.premiumFitVisibleLabels(root),0);
assert.equal(overflow.classList.contains("premium-label-compact"),false);
L.queuePremiumLabelCheck(root);
assert.equal(root.__premiumLabelPending,false);

for(const pattern of [
 /paintPremiumCachedDepth\(c,width,height,game\.system,game\.settings\)/,
 /paintPremiumFormationMaterial\(ctx,b,p\.x,p\.y,r,game\.settings\)/,
 /queuePremiumLabelCheck\(ui\.menu\)/,
 /queuePremiumLabelCheck\(ui\.titleOverlay\)/,
 /queuePremiumLabelCheck\(ui\.pauseOverlay\)/,
 /drawShipVisual\(c,sc\*2\.7,skin,false\)/
])assert.match(html,pattern);
console.log("Pass 90: cinematic offline art, complete mobile material system, bounded render quality, and dynamic text-overflow safeguards passed.");
