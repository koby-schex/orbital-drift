import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const begin="// BEGIN PASS 89 RELEASE RELIABILITY",end="// END PASS 89 RELEASE RELIABILITY";
assert.ok(html.includes(begin)&&html.includes(end));
const source=html.split(begin)[1].split(end)[0];
const {selectValidRecoverySnapshot,backgroundSaveDue,canvasResizeSignature}=vm.runInNewContext(
  source+"\n({selectValidRecoverySnapshot,backgroundSaveDue,canvasResizeSignature})"
);
const isValid=data=>!!data&&data.version===20&&data.ship?.fuel>=0&&data.resources?.DataCores>=0;
const primary=JSON.stringify({version:20,ship:{fuel:6},resources:{DataCores:4}});
const backup=JSON.stringify({version:20,ship:{fuel:3},resources:{DataCores:2}});
const invalid=JSON.stringify({version:20,ship:{fuel:-1},resources:{DataCores:4}});
const select=(a,b)=>selectValidRecoverySnapshot(a,b,isValid);
assert.equal(select(primary,backup).data.ship.fuel,6,"Valid current save takes precedence");
assert.equal(select(primary,"{broken").recoveredBackup,false,"Bad backup must not poison a good primary");
assert.equal(select("{broken",backup).data.ship.fuel,3,"Corrupt JSON should fall back to backup");
assert.equal(select(invalid,backup).recoveredBackup,true,"Invalid nested data should fall back to backup");
assert.equal(select(null,backup).recoveredBackup,true,"Missing primary should fall back to backup");
assert.equal(select("{broken","{broken"),null,"Both corrupt snapshots reject without throwing");
assert.equal(select(invalid,null),null,"Invalid current data cannot be loaded");
assert.equal(select(primary,null).recoveredBackup,false);
assert.equal(select(null,null),null);

assert.equal(backgroundSaveDue(1200,0),true);
assert.equal(backgroundSaveDue(1199,0),false);
assert.equal(backgroundSaveDue(2000,2000),false);
assert.equal(backgroundSaveDue(2500,1000),true);
assert.equal(backgroundSaveDue(NaN,0),false);
assert.equal(backgroundSaveDue(0,NaN),false);

const old={graphics:"High",performanceMode:"",motion:"On"};
const key=canvasResizeSignature(390,844,2,old);
assert.equal(key,canvasResizeSignature(390,844,2,{...old}));
assert.notEqual(key,canvasResizeSignature(390,843,2,old));
assert.notEqual(key,canvasResizeSignature(390,844,1.5,old));
assert.notEqual(key,canvasResizeSignature(390,844,2,{...old,graphics:"Medium"}));
assert.notEqual(key,canvasResizeSignature(390,844,2,{...old,performanceMode:"Battery Saver"}));
assert.notEqual(key,canvasResizeSignature(390,844,2,{...old,motion:"Reduced"}));

for(const integration of [
 /const serialized = JSON\.stringify\(snapshot\)/,
 /if \(previousSnapshot\)\s+localStorage\.setItem\(SAVE_BACKUP_KEY, previousSnapshot\.raw\)/,
 /localStorage\.setItem\(SAVE_KEY, serialized\)/,
 /selectValidRecoverySnapshot\(storedPrimary,storedBackup\)/,
 /const \{raw,data:d,recoveredBackup\} = selected/,
 /if\(saveGame\(false,true\)\)lastLifecycleSaveAt=backgroundAt/,
 /if\(document\.hidden\|\|loop\.nativeInactive\)return/,
 /if\(signature===lastCanvasResizeSignature\)return/,
 /buildBackdrop\(\)/,
 /SAVE_VERSION = 20/
])assert.match(html,integration);
console.log("Pass 89 release reliability: broken primary/backup recovery, write isolation, lifecycle retry gating, resize signatures and existing save version passed.");
