import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
const handlers=new Map();
const cached=new Map();
const deleted=[];
let installResult="ok",skipCalls=0,writeFails=false, network=()=>new Response("online");
let installed;
const cache={
 addAll:async requests=>{installed=requests;if(installResult==="fail")throw Error("asset unavailable");},
 match:async key=>cached.get(typeof key==="string"?key:key.url)?.clone(),
 put:async(key,value)=>{if(writeFails)throw Error("quota");cached.set(typeof key==="string"?key:key.url,value.clone());}
};
const self={
 registration:{scope:"https://example.com/game/"},
 clients:{claim:()=>{}},
 skipWaiting:()=>{skipCalls++;},
 addEventListener:(type,fn)=>handlers.set(type,fn)
};
vm.runInNewContext(source,{
 self,URL,Response,Request,caches:{
 open:async()=>cache,
 keys:async()=>["orbital-drift-v0.26.0-between13","unrelated-app-cache"],
 delete:async name=>{deleted.push(name);return true;}
 },
 // Browser fetch always returns a Promise, including when the mocked network
 // responds synchronously with a Response in these deterministic tests.
 fetch:(request)=>Promise.resolve().then(()=>network(request))
});
async function install(){
 let task;handlers.get("install")({waitUntil:p=>task=p});return task;
}
installResult="fail";
await assert.rejects(install());
assert.equal(skipCalls,0,"Failed shell install must not activate an incomplete worker");
installResult="ok";
await install();
assert.equal(skipCalls,1);
assert.ok(installed.every(req=>req.cache==="reload"),"Updates must bypass stale HTTP cache entries");
for(const path of ["","index.html","assets/threshold-cinematic-premium.svg"])
 assert.ok(installed.some(req=>req.url===self.registration.scope+path),path+" missing from offline install");
let active;handlers.get("activate")({waitUntil:p=>active=p});await active;
assert.deepEqual(deleted,["orbital-drift-v0.26.0-between13"]);

function dispatch(url,mode="navigate",method="GET"){
 let task,intercepted=false;
 handlers.get("fetch")({request:{url,mode,method},respondWith:p=>{task=p;intercepted=true;}});
 return {intercepted,task};
}
for(const url of ["https://other.example/game/","https://example.com/other/","https://example.com/gameish/"]){
 assert.equal(dispatch(url).intercepted,false,"Do not hijack navigation outside scope");
}
assert.equal(dispatch("https://example.com/game/api/profile","cors").intercepted,false);
assert.equal(dispatch("https://example.com/game/","navigate","POST").intercepted,false);
cached.set("./index.html",new Response("offline game"));
network=()=>Promise.reject(Error("offline"));
assert.equal(await (await dispatch("https://example.com/game/").task).text(),"offline game");
network=()=>new Response("server error",{status:503});
assert.equal(await (await dispatch("https://example.com/game/").task).text(),"offline game");
network=()=>new Response("new build");
writeFails=true;
assert.equal(await (await dispatch("https://example.com/game/").task).text(),"new build",
 "Cache quota errors cannot block online navigation");
writeFails=false;
assert.equal(await (await dispatch("https://example.com/game/").task).text(),"new build");
assert.equal(await (await cache.match("./index.html")).text(),"new build");
cached.delete("./index.html");
network=()=>Promise.reject(Error("offline"));
assert.equal((await dispatch("https://example.com/game/").task).type,"error");
const assetRequest=dispatch("https://example.com/game/assets/deep-field.webp","cors");
assert.equal(assetRequest.intercepted,true);
await assert.rejects(assetRequest.task,/offline/,
 "Uncached shell assets should reject on network loss without leaving unhandled promises");
console.log("Pass 111: scoped navigations, atomic install, cache quota recovery and offline fallback passed.");
