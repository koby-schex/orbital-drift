import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=html.split("// BEGIN PASS 104 — CROSS-REACH DISCOVERY PATH")[1]?.split("// END PASS 104 — CROSS-REACH DISCOVERY PATH")[0];
assert.ok(section,"Cross-reach discovery helpers must remain offline");
const archive={};
const game={system:{isTutorial:false},codex:archive,resources:{DataCores:0},vault:{discoveryKeys:[]}};
const events=[];
const {crossReachDiscoveryProgress,awardCrossReachDiscoveryMilestones,crossReachDiscoveryHtml}=
  vm.runInNewContext(section+"\n({crossReachDiscoveryProgress,awardCrossReachDiscoveryMilestones,crossReachDiscoveryHtml})",{
    game,vaultState:()=>game.vault,addActivity:(...args)=>events.push(args)
  });
function survey(family,reach,id=1) {
 archive[reach+"|"+id]={key:reach+"|"+id,system:reach,surveyed:true,fieldMethod:"Field study",
   archetypeKey:family};
}
survey("innerForge","A");
survey("innerForge","A",2);
assert.equal(crossReachDiscoveryProgress().families,1);
assert.equal(awardCrossReachDiscoveryMilestones().length,0,"Repeat scans cannot substitute for diversity");
survey("gasFrontier","B"); survey("crystalReach","C");
assert.equal(awardCrossReachDiscoveryMilestones()[0].cores,7);
assert.equal(game.resources.DataCores,7);
assert.equal(awardCrossReachDiscoveryMilestones().length,0);
survey("voidRim","D"); survey("parallel","E");
assert.equal(awardCrossReachDiscoveryMilestones()[0].cores,15);
assert.equal(game.resources.DataCores,22);
assert.equal(game.vault.discoveryKeys.length,2);
assert.equal(awardCrossReachDiscoveryMilestones().length,0);
assert.match(crossReachDiscoveryHtml(),/research complete/);
game.system.isTutorial=true;
survey("cosmicSpirit","F");
assert.equal(awardCrossReachDiscoveryMilestones().length,0,"Tutorial cannot claim awards");
assert.equal(crossReachDiscoveryHtml(),"");
game.system.isTutorial=false;
delete archive["F|1"]; // A tutorial fixture is not persisted as valid field evidence.
archive["Legacy"]={surveyed:true,archetypeKey:"ancientArchive",system:"Old"};
assert.equal(crossReachDiscoveryProgress().families,6-1,"Unclassified legacy evidence must be ignored");
const scan=html.slice(html.indexOf("      function scanPlanet("),html.indexOf("      function capture(",html.indexOf("      function scanPlanet(")));
assert.ok(scan.indexOf("recordCulturalSurvey(b)")<scan.indexOf("awardCrossReachDiscoveryMilestones()"));
assert.match(html,/crossReachDiscoveryHtml\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 104: diversified cross-reach milestones, repeat-safe rewards, tutorials, and mobile journey guidance passed.");
