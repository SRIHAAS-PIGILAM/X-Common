// Direct and house promotions only. Google inventory never enters this player.
const KEY='common-v9-promotion-metrics';
const seen=new Set();
let visit='';
export function beginPromotionView(id){if(visit!==id){visit=id;seen.clear()}}
export function readPromotionMetrics(){const result=Object.create(null);try{const all=JSON.parse(localStorage.getItem(KEY)||'{}');if(!all||typeof all!=='object'||Array.isArray(all))return result;for(const [key,row]of Object.entries(all).slice(-1000)){if(!row||typeof row!=='object'||Array.isArray(row)||!/^([A-Z]+-[DM]-[A-Z]+-\d{2})$/.test(row.slot||'')||!/^[a-zA-Z0-9_-]{1,64}$/.test(row.creative||''))continue;const count=value=>Number.isSafeInteger(value)&&value>=0?Math.min(1000000000,value):0;result[row.slot+'::'+row.creative]={slot:row.slot,creative:row.creative,views:count(row.views),clicks:count(row.clicks),updatedAt:typeof row.updatedAt==='string'?row.updatedAt.slice(0,40):''}}return result}catch{return result}}

export function clearPromotionMetrics(slot){try{if(slot){const all=readPromotionMetrics();for(const key of Object.keys(all))if(all[key].slot===slot)delete all[key];localStorage.setItem(KEY,JSON.stringify(all))}else localStorage.removeItem(KEY)}catch{}}
export function countPromotion(slot,creative,event,consent){
 if(!consent?.analytics||!['view','click'].includes(event)||!/^([A-Z]+-[DM]-[A-Z]+-\d{2})$/.test(slot||'')||!/^[a-zA-Z0-9_-]{1,64}$/.test(creative||''))return;
 const key=slot+'::'+creative;
 if(event==='view'&&seen.has(key))return;
 if(event==='view')seen.add(key);
 const all=readPromotionMetrics(),row=all[key]||{slot,creative,views:0,clicks:0};
 row[event==='view'?'views':'clicks']=(Number(row[event==='view'?'views':'clicks'])||0)+1;
 row.updatedAt=new Date().toISOString();all[key]=row;
 try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(all).slice(-1000))))}catch{}
}
export function mountPromotionRotators({root=document,getPrefs=()=>({}),getConsent=()=>({}),viewId='',now=()=>performance.now()}){
 beginPromotionView(viewId);
 const documentRoot=root.ownerDocument||(root.nodeType===9?root:document);
 const windowRoot=documentRoot.defaultView||window;
 const media=windowRoot.matchMedia?.('(prefers-reduced-motion:reduce)')||{matches:false};
 const states=[],byBlock=new Map(),listeners=[];
 let timer=0,disposed=false,flags={},previousReduced=Boolean(getPrefs().reduceMotion);
 const on=(element,type,callback,options)=>{
  element?.addEventListener?.(type,callback,options);
  listeners.push(()=>element?.removeEventListener?.(type,callback,options));
 };
 function readFlags(){
  const prefs=getPrefs();
  flags={hidden:documentRoot.hidden,overlay:!!documentRoot.querySelector('dialog[open],.nav-item.open'),
   reduced:Boolean(prefs.reduceMotion||prefs.dataSaver||media.matches),analytics:getConsent()?.analytics===true};
 }
 const canView=s=>s.visible&&!flags.hidden&&!flags.overlay&&s.block.isConnected!==false;
 const canRotate=s=>s.slides.length>1&&canView(s)&&!flags.reduced&&!s.hover&&!s.focused&&!s.focusLatched&&!s.pressed;
 const slotId=s=>s.block.dataset.trackSlot||s.block.dataset.slotId;
 const creativeId=s=>s.block.dataset.trackCreative||s.slides[s.index].dataset.creative;
 const viewKey=s=>slotId(s)+'::'+creativeId(s);
 function setActive(s,index,active){
  const slide=s.slides[index];
  slide.classList.toggle('is-active',active);
  slide.inert=!active;
  slide.setAttribute('aria-hidden',String(!active));
  s.links[index].forEach(link=>{link.tabIndex=active?0:-1});
 }
 function finishTransition(s){
  if(s.leaving)s.leaving.classList.remove('is-leaving');
  s.leaving=null;s.settleAt=0;
 }
 function showNext(s,time){
  finishTransition(s);
  const previous=s.index;
  s.index=(s.index+1)%s.slides.length;
  s.phase=0;
  setActive(s,previous,false);setActive(s,s.index,true);
  if(!flags.reduced){
   s.leaving=s.slides[previous];s.leaving.classList.add('is-leaving');s.settleAt=time+450;
  }
  s.rotateAt=0;s.viewAt=0;s.pressSlide=null;
 }
 // A single clock schedules rotation, transition cleanup and visibility checks.
 // Neither scroll position nor layout geometry is read while it runs.
 function schedule(){
  clearTimeout(timer);timer=0;
  if(disposed)return;
  const time=now();let next=Infinity;
  for(const s of states){
   if(canRotate(s)){if(!s.rotateAt)s.rotateAt=time+Math.min(30000,s.interval+s.phase)}else s.rotateAt=0;
   if(canView(s)&&flags.analytics&&!seen.has(viewKey(s))){if(!s.viewAt)s.viewAt=Math.max(time,s.settleAt)+1000}else s.viewAt=0;
   if(s.rotateAt)next=Math.min(next,s.rotateAt);
   if(s.viewAt)next=Math.min(next,s.viewAt);
   if(s.settleAt)next=Math.min(next,s.settleAt);
  }
  if(Number.isFinite(next))timer=setTimeout(tick,Math.max(1,Math.ceil(next-time)));
 }
 function tick(){
  timer=0;if(disposed)return;
  readFlags();const time=now();
  for(const s of states){
   if(s.settleAt&&s.settleAt<=time)finishTransition(s);
   if(s.viewAt&&s.viewAt<=time){
    s.viewAt=0;
    if(canView(s)&&flags.analytics)countPromotion(slotId(s),creativeId(s),'view',getConsent());
   }
   if(s.rotateAt&&s.rotateAt<=time){
    s.rotateAt=0;if(canRotate(s))showNext(s,time);
   }
  }
  schedule();
 }
 function sync(){
  if(disposed)return;
  readFlags();
  if(flags.reduced)states.forEach(finishTransition);
  schedule();
 }
 function preferences(event){
  const reduced=Boolean(getPrefs().reduceMotion);
  const resume=(previousReduced&&!reduced)||event?.detail?.motionResume===true;
  previousReduced=reduced;
  if(resume)states.forEach(s=>{s.focusLatched=false});
  sync();
 }
 function releasePointer(event){
  let changed=false;
  for(const s of states){
   if(s.pressed&&(event.pointerId===undefined||s.pointerId===event.pointerId)){
    s.pressed=false;changed=true;
    if(event.type==='pointercancel')s.pressSlide=null;
   }
  }
  if(changed)sync();
 }
 function register(block){
  if(byBlock.has(block))return;
  if([block.dataset.adSource,block.dataset.adProvider,block.dataset.source].includes('google')||
   block.closest?.('ins.adsbygoogle,[data-ad-source="google"],[data-ad-provider="google"]'))return;
  const slides=[...block.querySelectorAll('.promo-slide')];
  if(!slides.length)return;
  const s={block,slides,links:slides.map(slide=>[...slide.querySelectorAll('a,button')]),
   index:Math.max(0,slides.findIndex(slide=>slide.classList.contains('is-active'))),
   interval:Math.max(6,Math.min(30,Number(block.dataset.interval)||12))*1000,
   phase:/-D-R-/.test(block.dataset.slotId)?1650:/-MID-02$/.test(block.dataset.slotId)?850:0,
   visible:false,hover:false,focused:block.contains(documentRoot.activeElement),focusLatched:false,
   pressed:false,pointerId:null,pressSlide:null,rotateAt:0,viewAt:0,settleAt:0,leaving:null};
  s.focusLatched=s.focused;
  states.push(s);byBlock.set(block,s);
  slides.forEach((slide,index)=>{slide.classList.remove('is-leaving');setActive(s,index,index===s.index)});
  const firstListener=listeners.length;
  on(block,'mouseenter',()=>{s.hover=true;sync()});
  on(block,'mouseleave',()=>{s.hover=false;sync()});
  on(block,'focusin',()=>{s.focused=true;s.focusLatched=true;sync()});
  on(block,'focusout',()=>queueMicrotask(()=>{
   if(disposed)return;
   s.focused=block.contains(documentRoot.activeElement);sync();
  }));
  on(block,'pointerdown',event=>{
   s.pressed=true;s.pointerId=event.pointerId;
   s.pressSlide=s.slides[s.index];sync();
  },{passive:true});
  on(block,'click',event=>{
   const target=event.target.closest?.('[data-promo-destination]');
   if(!target||!block.contains(target))return;
   const active=s.slides[s.index],targetSlide=target.closest?.('.promo-slide');
   // Do not let a tap land on a different destination during a slide change.
   if(s.settleAt>now()||targetSlide!==active||(s.pressSlide&&s.pressSlide!==active)){
    event.preventDefault();event.stopImmediatePropagation();return;
   }
   s.pressSlide=null;
   countPromotion(block.dataset.slotId,target.dataset.creative||active.dataset.creative,'click',getConsent());
  },true);
  s.listeners=listeners.splice(firstListener);
  return s;
 }
 root.querySelectorAll('[data-promo-rotator]').forEach(register);
 // Observe only original strip cards. Loop copies can receive a genuine
 // click but cannot generate duplicate views. One shared timer for all slots.
 root.querySelectorAll('.sponsor-card[data-track-slot]:not([data-loop-copy])').forEach(block=>{
  const s={block,slides:[block],index:0,visible:false,settleAt:0};
  states.push(s);byBlock.set(block,s);
 });
 const results=root.querySelector?.('#tool-results, [data-game-catalog]');
 if(!states.length&&!results)return ()=>{};
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(disposed)return;
  for(const entry of entries){const s=byBlock.get(entry.target);if(s)s.visible=entry.isIntersecting!==false&&entry.intersectionRatio>=.5}
  sync();
 },{threshold:[0,.5]}):null;
 states.forEach(s=>observer?.observe(s.block));
 // Search and filters replace catalog rows without opening a new page.
 // Watch only the result container, never the document or animation styles.
 if(results&&typeof MutationObserver==='function'){
  const changes=new MutationObserver(()=>{
   if(disposed)return;
   for(const s of [...states]){
    if(s.block.isConnected!==false)continue;
    observer?.unobserve(s.block);byBlock.delete(s.block);
    states.splice(states.indexOf(s),1);
    s.listeners?.forEach(remove=>remove());
    finishTransition(s);
   }
   for(const block of results.querySelectorAll('[data-promo-rotator]')){
    if(register(block))observer?.observe(block);
   }
   sync();
  });
  changes.observe(results,{childList:true});
  listeners.push(()=>changes.disconnect());
 }
 on(windowRoot,'common-preferences',preferences);
 on(windowRoot,'common-overlay',sync);
 on(windowRoot,'common-consent',sync);
 on(documentRoot,'visibilitychange',sync);
 on(windowRoot,'pointerup',releasePointer,{passive:true});
 on(windowRoot,'pointercancel',releasePointer,{passive:true});
 on(windowRoot,'blur',()=>{
  for(const s of states){s.pressed=false;s.pressSlide=null;s.hover=false}
  sync();
 });
 if(media.addEventListener)on(media,'change',sync);
 else if(media.addListener){media.addListener(sync);listeners.push(()=>media.removeListener(sync))}
 sync();
 return ()=>{
  if(disposed)return;
  disposed=true;clearTimeout(timer);timer=0;observer?.disconnect();
  listeners.forEach(remove=>remove());
  for(const s of states){s.listeners?.forEach(remove=>remove());finishTransition(s)}
  byBlock.clear();
 };
}
