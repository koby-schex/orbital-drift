import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.split("// BEGIN PASS 125 — CONTEXTUAL EXPEDITION BRIEF ACTION")[1]
 ?.split("// END PASS 125 — CONTEXTUAL EXPEDITION BRIEF ACTION")[0];
assert.ok(src,"Pass 125 implementation bundled");
const {expeditionBriefPrimaryAction,expeditionBriefPrimaryActionHtml}=vm.runInNewContext(
 src+"\n({expeditionBriefPrimaryAction,expeditionBriefPrimaryActionHtml})",
 {btn:(label,action,arg,enabled)=>[label,action,arg,enabled].join("|"),
  esc:String});
const choose=(key,chain)=>expeditionBriefPrimaryAction({key},chain);
assert.equal(expeditionBriefPrimaryAction(null),null);
for(const key of ["signal","encounter","intelligence","echo","living"]){
 const a=choose(key,{ready:true,claimed:false});
 assert.equal(a.key,"signal","Active events must take precedence");
 assert.equal(a.action,"setMenuTab");
 assert.equal(a.arg,"system|travel");
}
assert.equal(choose("crossing",{ready:true,claimed:false}).key,"file");
assert.equal(choose("survey",{ready:true,claimed:false}).key,"file");
assert.equal(choose("crossing",{ready:true,claimed:false}).action,"claimLivingExpeditionChain");
assert.equal(choose("crossing",{ready:true,claimed:true}).key,"atlas");
assert.equal(choose("survey",{ready:false,claimed:false}).arg,"planets");
assert.equal(choose("dossier").key,"survey");
assert.equal(choose("flight").key,"flight");
assert.equal(choose("flight").arg,"system|travel");
assert.equal(choose("crossing").key,"atlas");
assert.equal(choose("crossing").action,"setMenuTab");
assert.match(expeditionBriefPrimaryActionHtml({key:"crossing"}),/Open Crossing Atlas/);
assert.match(expeditionBriefPrimaryActionHtml({key:"survey"}, {ready:true,claimed:false}),/File expedition/);
assert.equal(expeditionBriefPrimaryActionHtml(null),"");
assert.match(html,/expeditionBriefPrimaryActionHtml\(priority,livingExpeditionChain\(system\)\)/);
assert.match(html,/SAVE_VERSION = 20/);
for(const [,script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
 assert.doesNotThrow(()=>new Function(script),"Full game script syntax");
console.log("Pass 125: clear next-step actions, event precedence, filing and safe Atlas routing passed");
