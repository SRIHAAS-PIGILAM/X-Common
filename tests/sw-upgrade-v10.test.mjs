import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
const current=source.match(/const CACHE='([^']+)'/)[1];
const files=JSON.parse(source.match(/const FILES=(\[[^;]+\]);/)[1].replaceAll("'",'"'));
const scope='https://common.example/';
const absolute=value=>new URL(typeof value==='string'?value:value.url||value.href,scope).href;

function environment(){
 const stores=new Map(),handlers=new Map();let failFetch='',failPut='',redirect='',offline=false,fetches=0;
 const storage={
  async keys(){return [...stores.keys()]},
  async delete(name){return stores.delete(name)},
  async open(name){
   if(!stores.has(name))stores.set(name,new Map());
   const entries=stores.get(name);
   return {
    async match(key){const response=entries.get(absolute(key));return response?.clone()},
    async put(key,response){if(absolute(key).endsWith(failPut)&&failPut)throw new Error('quota');entries.set(absolute(key),response.clone())},
    async keys(){return [...entries.keys()].map(url=>new Request(url))}
   };
  }
 };
 const fetch=async input=>{
  const url=absolute(input);fetches++;
  if(offline||failFetch&&url.endsWith(failFetch))throw new Error('offline');
  const response=new Response('network:'+new URL(url).pathname);
  Object.defineProperty(response,'url',{value:redirect||url});return response;
 };
 const self={registration:{scope},location:{origin:new URL(scope).origin},skipWaiting(){},clients:{claim:async()=>{}},addEventListener:(name,fn)=>handlers.set(name,fn)};
 vm.runInNewContext(source,{self,caches:storage,fetch,Response,URL,Date,Set,JSON,Number,Error});
 return {
  storage,stores,
  setFailure({network='',put='',destination='',disconnected=false}={}){failFetch=network;failPut=put;redirect=destination;offline=disconnected},
  async seed(name,{marked=true,body='previous',stamp=null,all=false}={}){
   const cache=await storage.open(name);
   for(const p of all?files:['./','./index.html','./core.js'])await cache.put(new URL(p,scope),new Response(body+':'+p));
   if(marked)await cache.put(new URL('./.offline-ready',scope),new Response(stamp?JSON.stringify(stamp):name));
  },
  async install(){let work,result;handlers.get('message')({data:{type:'CACHE_APP'},ports:[{postMessage:value=>{result=value}}],waitUntil:value=>{work=value}});await work;return result},
  async request(path,{method='GET',mode='cors'}={}){let response;handlers.get('fetch')({request:{url:absolute(path),method,mode},respondWith:value=>{response=value}});return response?await response:null},
  fetchCount:()=>fetches
 };
}

test('automatic worker update serves a previously complete legacy pack offline',async()=>{
 const h=environment();await h.seed('common-v9-pack-old',{body:'legacy'});h.setFailure({disconnected:true});
 assert.equal(await (await h.request('./index.html',{mode:'navigate'})).text(),'legacy:./index.html');
 assert.equal(await (await h.request('./core.js')).text(),'legacy:./core.js');
});
test('failed re-install download preserves the completed current bank',async()=>{
 const h=environment();await h.seed(current,{body:'working',all:true});h.setFailure({network:'core.js'});
 assert.equal((await h.install()).ok,false);assert.ok(h.stores.has(current));assert.ok(!h.stores.has(current+'-next'));
 h.setFailure({disconnected:true});assert.equal(await (await h.request('./core.js')).text(),'working:./core.js');
});
test('Cache.put quota failure preserves the completed alternate bank',async()=>{
 const h=environment();await h.seed(current+'-next',{body:'alternate',all:true,stamp:{schema:1,release:current,installedAt:10}});h.setFailure({put:'i18n.js'});
 assert.equal((await h.install()).ok,false);assert.ok(h.stores.has(current+'-next'));assert.ok(!h.stores.has(current));
 h.setFailure({disconnected:true});assert.equal(await (await h.request('./core.js')).text(),'alternate:./core.js');
});
test('failure writing the completion marker preserves the old complete pack',async()=>{
 const h=environment();await h.seed(current,{body:'working',all:true});h.setFailure({put:'.offline-ready'});
 assert.equal((await h.install()).ok,false);h.setFailure({disconnected:true});
 assert.equal(await (await h.request('./index.html')).text(),'working:./index.html');
});
test('successful upgrade commits every current asset and retains only one recovery pack',async()=>{
 const h=environment();await h.seed('common-v7-pack-old');await h.seed('common-v8-pack-old');await h.seed('common-v9-pack-old');await h.storage.open('unrelated-cache');
 assert.equal((await h.install()).ok,true);
 const names=await h.storage.keys();assert.equal(names.filter(x=>x.startsWith('common-v')).length,2);assert.ok(names.includes('common-v9-pack-old'));assert.ok(names.includes('unrelated-cache'));
 const pack=await h.storage.open(current);for(const p of files)assert.ok(await pack.match(new URL(p,scope)),p);
 h.setFailure({disconnected:true});assert.equal(await (await h.request('./core.js')).text(),'network:/core.js');
});
test('unmarked partial caches and missing files never borrow another release',async()=>{
 const h=environment();await h.seed('common-v9-pack-old',{body:'prior'});await h.seed(current,{marked:false,body:'partial'});h.setFailure({disconnected:true});
 assert.equal(await (await h.request('./core.js')).text(),'prior:./core.js');
 assert.equal((await h.request('./locale-v10-core.js')).status,503);
});
test('cross-origin and non-allowlisted URLs are never intercepted or served',async()=>{
 const h=environment();h.setFailure({disconnected:true});
 for(const p of ['https://elsewhere.example/core.js','./api/private','./.offline-ready'])assert.equal(await h.request(p),null);
 assert.equal(await h.request('./core.js',{method:'POST'}),null);assert.equal(h.fetchCount(),0);
});
test('foreign or wrong-asset redirects fail installation without damaging previous pack',async()=>{
 for(const destination of ['https://elsewhere.example/core.js','https://common.example/core.js','https://common.example/login']){
  const h=environment();await h.seed(current,{body:'working',all:true});h.setFailure({destination});
  assert.equal((await h.install()).ok,false);h.setFailure({disconnected:true});assert.equal(await (await h.request('./core.js')).text(),'working:./core.js');
 }
});
test('simultaneous install messages share one installation',async()=>{
 const h=environment();const results=await Promise.all([h.install(),h.install()]);assert.ok(results.every(x=>x.ok));assert.equal(h.fetchCount(),files.length);
});

const coreSource=fs.readFileSync(new URL('../dist/core.js',import.meta.url),'utf8');
const statusSource=coreSource.slice(coreSource.indexOf('async function getOfflineStatus(){'),coreSource.indexOf('async function installOffline()'));
async function status(h){return vm.runInNewContext(statusSource+'\ngetOfflineStatus();',{navigator:{serviceWorker:{}},window:{caches:h.storage},caches:h.storage,location:{href:scope+'#home'},URL,OFFLINE_CACHE:current,OFFLINE_FILES:files})}
test('status recognizes a completed alternate bank and older fallback packs',async()=>{
 const h=environment();await h.seed(current+'-next',{all:true,stamp:{schema:1,release:current,installedAt:20}});
 let s=await status(h);assert.equal(s.installed,true);assert.equal(s.updateAvailable,false);
 await h.storage.delete(current+'-next');await h.seed('common-v9-pack-old');s=await status(h);assert.equal(s.installed,true);assert.equal(s.updateAvailable,true);
});
