import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
function extract(from, to) {
  const start = html.indexOf("      function " + from + "(");
  const end = html.indexOf("      function " + to + "(", start + 1);
  assert.ok(start >= 0 && end > start, "Unable to extract " + from);
  return html.slice(start, end);
}
const source = extract("awardFieldSurveyMilestones", "recordCodex");
const events = [], vault = {discoveryKeys:[]};
const game = { system:{name:"The Fracture Survey",seed:891,isTutorial:false},
  codex:{}, resources:{DataCores:1} };
const milestone = new Function("game", "vaultState", "addActivity", source +
  "\nreturn awardFieldSurveyMilestones;")(game,()=>vault,(...args)=>events.push(args));
function survey(name, biome="Glass reef") {
  game.codex[name]={key:name,name,system:game.system.name,surveyed:true,fieldMethod:"Harmonic survey",biome};
}
survey("First");survey("Second");
assert.deepEqual(milestone(),[],"Two surveys cannot claim a milestone");
survey("Third");
assert.deepEqual(milestone(),[{count:3,cores:5}]);
assert.equal(game.resources.DataCores,6);
assert.deepEqual(milestone(),[],"Repeat scan cannot mint a second reward");
survey("Fourth");survey("Fifth");
assert.deepEqual(milestone(),[],"Diversified research requires two environments");
survey("Fifth","Folded shoal");
assert.deepEqual(milestone(),[{count:5,cores:8}]);
assert.equal(game.resources.DataCores,14);
assert.equal(vault.discoveryKeys.length,2);
assert.deepEqual(milestone(),[],"A relaunch cannot re-claim milestones");
game.system.isTutorial=true;
game.system.seed=892;
assert.deepEqual(milestone(),[],"Tutorial remains unaffected");
game.system.isTutorial=false;
game.system.seed=893;
assert.equal(milestone().length,2,"Separate reaches have independent claims");
const scan=extract("scanPlanet","capture");
assert.match(scan,/const milestones = awardFieldSurveyMilestones\(\)/);
assert.ok(scan.indexOf("recordCulturalSurvey(b);") < scan.indexOf("awardFieldSurveyMilestones()"));
const contact=extract("advanceCivilizationContact","recordCivilizationEcho");
assert.match(contact,/b\.memory\.firstContact===3 && !b\.memory\.accordResearchClaimed/);
assert.match(contact,/b\.memory\.accordResearchClaimed=true/);
assert.match(contact,/\+8 DataCores/);
assert.match(html,/SAVE_VERSION = 20/,"No save schema change");
console.log("Pass 98: bounded repeat-safe field milestones, diversified research, tutorial protection and accord archive rewards passed.");
