import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const helpers=html.split("// BEGIN PASS 108 — MOBILE COMMAND CONTINUITY")[1]?.split("// END PASS 108 — MOBILE COMMAND CONTINUITY")[0];
const css=html.split("/* BEGIN PASS 108 — TOUCH-FIRST COMMAND COHESION */")[1]?.split("/* END PASS 108 — TOUCH-FIRST COMMAND COHESION */")[0];
assert.ok(helpers&&css,"Mobile command continuity and layout exist");
const commands=vm.runInNewContext(helpers+"\n({commandDisclosureKey,snapshotCommandDisclosures,restoreCommandDisclosures,commandMenuFocusKey,restoreCommandMenuFocus})",{});
const make=(title,open=false,id=null)=>({
 open,getAttribute:k=>k==="data-disclosure-key"?id:null,
 querySelector:k=>k==="summary"?{textContent:title}:null
});
const d1=make("Mission brief",true,"mission:a"),d2=make("Crew details",false,"crew:b");
const root={querySelectorAll:()=>[d1,d2]};
const snapshot=commands.snapshotCommandDisclosures(root);
d1.open=false;d2.open=true;
commands.restoreCommandDisclosures(root,snapshot);
assert.equal(d1.open,true);assert.equal(d2.open,false);
const other=make("Different item",false,"mission:c");
commands.restoreCommandDisclosures({querySelectorAll:()=>[other]},snapshot);
assert.equal(other.open,false,"Unrelated disclosure must remain closed");
assert.equal(commands.commandDisclosureKey(make(" Help  manual ",false),2),"help manual#2");
for(const token of ["100dvh!important","var(--safeBottom)","overscroll-behavior:contain","min-height:44px!important","min-width:0","prefers-reduced-motion:reduce","max-width:380px"])
 assert.ok(css.includes(token),"Missing compact mobile affordance: "+token);
const menu=html.slice(html.indexOf("      function renderMenu("),html.indexOf("      function menuRouteTitle("));
for(const token of ["snapshotCommandDisclosures","restoreCommandDisclosures","commandMenuFocusKey","restoreCommandMenuFocus","ui.menu.scrollTop=0"])assert.ok(menu.includes(token));
const help=html.slice(html.indexOf("      function renderHelp("),html.indexOf("      function audioSettingVolume("));
assert.match(help,/menu-compact-detail/);
assert.match(html,/data-disclosure-key="fleet-board:/);
assert.match(html,/data-disclosure-key="fleet-active:/);
assert.match(html,/pioneer-status-strip/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 108: stable disclosures, compact mobile navigation, Pioneer status and disclosure-rich help passed.");
