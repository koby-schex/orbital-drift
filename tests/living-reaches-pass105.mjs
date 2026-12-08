import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const section=html.split("// BEGIN PASS 105 — LIVING REACH EXPEDITION DOSSIERS")[1]?.split("// END PASS 105 — LIVING REACH EXPEDITION DOSSIERS")[0];
assert.ok(section,"Field assignment implementation present");
const game={system:{seed:300, name:"Test reach",archetype:{key:"innerForge"},isTutorial:false},
 codex:{},resources:{DataCores:0,Alloy:0},vault:{discoveryKeys:[]}};
let activity=0;
const fn=vm.runInNewContext(section+"\n({livingReachDossier,awardLivingReachDossier,livingReachDossierHtml,REACH_DOSSIERS})",{
 game,vaultState:()=>game.vault,addActivity:()=>activity++,
 // Pass 115 links filed dossiers to cross-reach synthesis. This VM isolates
 // dossier rewards, so stub only the external synthesis integration here.
 awardFieldSynthesis:()=>null,
 fmt:r=>JSON.stringify(r),esc:x=>String(x),label:x=>x
});
assert.equal(Object.keys(fn.REACH_DOSSIERS).length,8);
assert.equal(fn.livingReachDossier().task,"Breadth");
assert.equal(fn.awardLivingReachDossier(),null);
game.codex.a={key:"a",system:"Test reach",surveyed:true,fieldMethod:"Field",biome:"A",rarity:"Common"};
game.codex.b={key:"b",system:"Test reach",surveyed:true,fieldMethod:"Field",biome:"B",rarity:"Common"};
assert.equal(fn.livingReachDossier().complete,true);
assert.equal(fn.awardLivingReachDossier().Alloy,5);
assert.equal(game.resources.Alloy,5);assert.equal(game.resources.DataCores,2);
assert.equal(fn.awardLivingReachDossier(),null,"No repeat farming");
assert.equal(activity,1);
assert.match(fn.livingReachDossierHtml(),/Research filed/);
game.system.isTutorial=true;
assert.equal(fn.livingReachDossier(),null);
assert.equal(fn.awardLivingReachDossier(),null);
game.system.isTutorial=false;
game.system={seed:301,name:"Contrast",specialType:"bioCluster"};
game.codex={a:{key:"a",system:"Contrast",surveyed:true,fieldMethod:"Field",biome:"A"},
b:{key:"b",system:"Contrast",surveyed:true,fieldMethod:"Field",biome:"A"}};
assert.equal(fn.livingReachDossier().task,"Contrast");
assert.equal(fn.livingReachDossier().complete,false);
game.codex.b.biome="B";
assert.equal(fn.awardLivingReachDossier().BioGel,5);
game.system={seed:302,name:"Exceptional",specialType:"voidRim"};
game.codex={a:{key:"a",system:"Exceptional",surveyed:true,fieldMethod:"Field",rarity:"Rare"}};
assert.equal(fn.livingReachDossier().task,"Exceptional");
assert.equal(fn.awardLivingReachDossier().DataCores,5);
assert.equal(game.vault.discoveryKeys.length,3);
assert.match(html,/const dossierReward=awardLivingReachDossier\(\)/);
assert.match(html,/SAVE_VERSION = 20/);
console.log("Pass 105: eight family-specific dossiers, three observation tasks, one-time rewards and tutorial isolation passed.");
