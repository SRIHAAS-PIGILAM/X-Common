const CACHE='common-v10-pack-20261215b';
const FILES=['./assets/NotoSansTelugu-Regular.woff2','./assets/NotoSansTelugu-Bold.woff2','./assets/NotoSansDevanagari-Regular.woff2','./assets/NotoSansDevanagari-Bold.woff2','./v10.css','./featured-motion.js','./locale-v10-core.js','./assets/common-companion-v10.webp','./i18n.js','./locale-core.js','./locale-shell.js','./locale-features.js','./community-l10n.js','./discover-l10n.js','./v9.css','./promotion-rotation.js','./ad-playlist.js','./scientific-engine.js','./scientific-ui.js','./game-engine-puzzles.js','./game-engine-ui.js','./discovery-data.js','./partner.js','./partner.css','./footer.js','./footer.css','./local-space.js','./auth.js','./auth.css','./trust.js','./trust.css','./refine.css','./experience.js','./experience.css','./ad-config.js','./discover.js','./discover.css','./manage.js','./manage.css','./ad-studio.js','./ad-studio.css','./','./index.html','./core.js','./icons.js','./shell.css','./polish.css','./tools-data.js','./tools.js','./tools.css','./games-data.js','./games.js','./games.css','./community.js','./community-data.js','./community.css','./icon.svg','./manifest.webmanifest'];
const NEXT_CACHE=CACHE+'-next';
const PACK_NAME=/^common-v\d+-pack-[a-zA-Z0-9-]+$/;
const READY=new URL('./.offline-ready',self.registration.scope);
const ALLOWED=new Set(FILES.map(path=>new URL(path,self.registration.scope).pathname));
let installing=null;

// A completion marker is written last. Unmarked caches are never served.
async function completePacks(){
 const keys=await caches.keys(),packs=[];
 for(let index=0;index<keys.length;index++){
  const name=keys[index];if(!PACK_NAME.test(name))continue;
  const cache=await caches.open(name),marker=await cache.match(READY);if(!marker)continue;
  const text=await marker.text();let release=name,installedAt=0;
  if(text!==name){
   let value;try{value=JSON.parse(text)}catch{continue}
   if(value?.schema!==1||!PACK_NAME.test(value.release||'')||
      ![value.release,value.release+'-next'].includes(name)||
      !Number.isFinite(value.installedAt)||value.installedAt<0)continue;
   release=value.release;installedAt=value.installedAt;
  }
  packs.push({name,release,installedAt,index,cache});
 }
 return packs.sort((a,b)=>Number(b.release===CACHE)-Number(a.release===CACHE)||b.installedAt-a.installedAt||b.index-a.index);
}

async function installPack(){
 let target='',committed=false;
 try{
  const before=await completePacks(),previous=before[0];
  // The active complete bank remains untouched throughout download/Cache.put.
  target=previous?.name===CACHE?NEXT_CACHE:CACHE;
  await caches.delete(target);
  const stage=await caches.open(target);
  for(const path of FILES){
   const url=new URL(path,self.registration.scope);
   const response=await fetch(url,{cache:'reload'});
   const finalURL=new URL(response.url);
   const rootPath=new URL('./',self.registration.scope).pathname;
   const indexPath=new URL('./index.html',self.registration.scope).pathname;
   const samePath=finalURL.pathname===url.pathname||url.pathname===rootPath&&finalURL.pathname===indexPath;
   if(!response.ok||finalURL.origin!==url.origin||!samePath||!ALLOWED.has(finalURL.pathname)||finalURL.search||finalURL.hash)throw new Error('An app resource could not be cached');
   await stage.put(url,response);
  }
  await stage.put(READY,new Response(JSON.stringify({schema:1,release:CACHE,installedAt:Date.now()}),{headers:{'Content-Type':'application/json'}}));
  committed=true;
  // Keep one recovery pack. Cleanup failure does not undo a valid installation.
  try{
   const keep=new Set([target,...(previous?[previous.name]:[])]);
   for(const name of await caches.keys())if(PACK_NAME.test(name)&&!keep.has(name))await caches.delete(name);
  }catch{}
  return {ok:true};
 }catch{
  if(target&&!committed)try{await caches.delete(target)}catch{}
  return {ok:false,error:'Offline pack could not be installed. Any previously completed pack is unchanged.'};
 }
}

self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
 if(event.data?.type!=='CACHE_APP')return;
 if(!installing)installing=installPack().finally(()=>{installing=null});
 const job=installing;
 event.waitUntil(job.then(result=>event.ports[0]?.postMessage(result)));
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!ALLOWED.has(url.pathname))return;
 event.respondWith((async()=>{
  try{return await fetch(event.request)}catch{
   try{
    // Use one complete bundle; never borrow missing files from another version.
    const pack=(await completePacks())[0];
    if(pack){
     const bare=new URL(url.pathname,self.location.origin),response=await pack.cache.match(bare);
     if(response)return response;
     if(event.request.mode==='navigate'){
      const shell=await pack.cache.match(new URL('./index.html',self.registration.scope));
      if(shell)return shell;
     }
    }
   }catch{}
   return new Response('This feature has not been saved for offline use.',{status:503,headers:{'Content-Type':'text/plain'}});
  }
 })());
});
