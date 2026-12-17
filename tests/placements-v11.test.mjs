import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {getSlot,getSlotCreatives,selectFeatured,planRails,slots,adPages,fitsRail,normalizeAdConfig} from '../dist/ad-config.js';
import {studentLayout} from '../dist/ad-studio.js';
const local=new Map();
globalThis.localStorage={getItem:k=>local.get(k)??null};
beforeEach(()=>local.clear());
const write=x=>local.set('common-v2-ad-config',JSON.stringify(x));
const home='HOME-D-L-01',right='HOME-D-R-01',top='HOME-D-TOP-01';
const c=(title,patch={})=>({enabled:true,title,url:'https://example.org/'+title,source:'direct',...patch});
const row=(id,titles)=>({id,items:[...titles].map(x=>c(x))});
const script=readFileSync(new URL('../dist/core.js',import.meta.url),'utf8');
function visitor(options={}){
 const ctx=vm.createContext({
  innerWidth:1440,route:'home',routeId:'',state:{campus:'SRM AP'},browseCampus:'SRM AP',
  adViewMode:'public',getSlot,getSlotCreatives,selectFeatured,planRails,esc:x=>String(x),icon:()=>'',...options
 });
 vm.runInContext(script.slice(script.indexOf('function adPage()'),script.indexOf('function initPromotions()')),ctx);
 return ctx;
}

test('UI-15 first use supplies configured house links, empty plans do not',()=>{
 assert.equal(getSlot(home).source,'house');
 for(const state of [{},{slots:{}},null,[],{slots:{[home]:null}},'not an object']){
  write(state);assert.equal(getSlot(home),null);
 }
 local.set('common-v2-ad-config','bad-json');assert.equal(getSlot(home),null);
});
test('UI-13 all combinations of one to four overlapping creatives keep opposite players distinct',()=>{
 const variants=['A','B','AB','BA','BC','ABC','ACD','ABCD','DCBA','AAAA'];
 for(const a of variants)for(const b of variants){
  const result=planRails([row(home,a)],[row(right,b)]);
  const l=result.left.flatMap(r=>r.items.map(c=>c.title)),r=result.right.flatMap(r=>r.items.map(c=>c.title));
  assert.equal(l.length+r.length,new Set([...a,...b]).size,a+' '+b);
  assert.ok(l.every(key=>!r.includes(key)),a+' '+b);
  if(new Set([...a,...b]).size>1)assert.ok(l.length&&r.length,a+' '+b);
 }
});
test('UI-13 one paid campaign has only one eligible rail even with different copy',()=>{
 const creative=(title,priority)=>c(title,{priority,campaignId:'launch'});
 write({slots:{[home]:creative('tea',25),[right]:creative('coffee',70)}});
 const view=visitor().railMarkup();
 assert.equal(view.left,'');assert.match(view.right,/coffee/);
});
test('UI-13 strips remove duplicates and prevent redundant paid campaigns in rails',()=>{
 const campaignId='event';
 write({slots:{[top]:c('banner',{campaignId}),'HOME-D-TOP-02':c('banner'),[home]:c('short',{campaignId}),[right]:c('other')}});
 const v=visitor();
 assert.equal(v.featuredSlots().length,1);
 assert.doesNotMatch(v.sponsorBand(),/data-loop-copy/);
 assert.equal(v.railMarkup().left,'');assert.match(v.railMarkup().right,/other/);
});
test('UI-15 partial inventory renders only intended sides with no substitute promotions',()=>{
 for(const [left,rightOn] of [[true,true],[true,false],[false,true],[false,false]]){
  write({slots:{[home]:c('one',{enabled:left}),[right]:c('two',{enabled:rightOn})}});
  const markup=visitor().railMarkup();
  assert.equal(Boolean(markup.left),left);assert.equal(Boolean(markup.right),rightOn);
  assert.equal(visitor().sponsorBand(),'<div class="sponsor-band-mount"></div>');
 }
});
test('UI-15 no ghost rails on small screens or private surfaces',()=>{
 for(const patch of [{innerWidth:1319},{route:'legal'},{route:'you',routeId:'saved'},{route:'unknown'},{route:'game',adViewMode:'private'},{route:'tool',routeId:'notes'}]){
  const view=visitor(patch).railMarkup();assert.equal(view.left+view.right,'');
 }
});
test('UI-14 every page resolves actual named inventory and device sizes',()=>{
 for(const page of adPages){
  const desktop=visitor({route:page.id});
  const sides=desktop.railMarkup();
  assert.match(sides.left,new RegExp(page.prefix+'-D-L-01'));
  assert.match(sides.right,new RegExp(page.prefix+'-D-R-01'));
  assert.match(sides.right,/data-i18n-context="rail"/);
  for(const device of ['desktop','mobile']){
   const v=visitor({route:page.id,innerWidth:device==='desktop'?1320:360});
   const top=slots.filter(s=>s.page===page.id&&s.position==='top'&&s.device===device);
   assert.equal(v.featuredSlots().length,top.length);
   assert.match(v.sponsor(),new RegExp(page.prefix+'-'+(device==='mobile'?'M':'D')+'-(MID|BOTTOM)-01'));
  }
 }
});
test('UI-12 short copy validator preserves combining marks and rejects long single tokens',()=>{
 assert.ok(fitsRail('ఒక్కసారి చూడండి'));assert.ok(fitsRail('Big tasks. Smaller effort.'));
 assert.equal(fitsRail('Uncharacteristically long'),false);assert.equal(fitsRail('Plan '.repeat(10)),false);
});
test('UI-16 programmed intervals remain between 6–30 seconds, 12 by default',()=>{
 for(const [raw,expected] of [[undefined,12],[0,6],[60,30],[20,20]]){
  assert.equal(normalizeAdConfig({slots:{[home]:c('one',{rotationSeconds:raw})}}).slots[home].rotationSeconds,expected);
 }
});
test('UI-36 Ad Studio schematic uses eligible visitor ads, no inactive or duplicate campaigns',()=>{
 const ctx={state:{role:'owner'},route:'adstudio',esc:x=>String(x)};
 write({slots:{[top]:c('top'),[home]:c('left'),[right]:c('left')}});
 const layout=studentLayout(ctx);
 assert.ok(layout.includes('HOME-D-TOP-01')&&layout.includes(home)&&!layout.includes(right));
 assert.doesNotMatch(layout,/data-promo-rotator|data-track-slot/);
 write({enabled:false});assert.doesNotMatch(studentLayout(ctx),/as-visitor-card|as-visitor-rail/);
});

test('UI-48 visible featured links count once per original card, never clones',async t=>{
 const {mountPromotionRotators,readPromotionMetrics}=await import('../dist/promotion-rotation.js');
 const originalObserver=globalThis.IntersectionObserver;
 const beforeSet=globalThis.setTimeout,beforeClear=globalThis.clearTimeout;
 const timers=new Map(),observed=[];
 let time=0,onVisibility,sequence=0;
 globalThis.setTimeout=(fn,ms)=>{const id=++sequence;timers.set(id,{fn,at:time+ms});return id};
 globalThis.clearTimeout=id=>timers.delete(id);
 const advance=ms=>{time+=ms;for(const [id,event] of timers){if(event.at<=time){timers.delete(id);event.fn()}}};
 globalThis.IntersectionObserver=class{
  constructor(fn){onVisibility=fn}
  observe(card){observed.push(card)}
  disconnect(){observed.length=0}
 };
 t.after(()=>{
  if(originalObserver===undefined)delete globalThis.IntersectionObserver;
  else globalThis.IntersectionObserver=originalObserver;
  globalThis.setTimeout=beforeSet;globalThis.clearTimeout=beforeClear;
 });
 const original={dataset:{trackSlot:top,trackCreative:'primary'}},clone={dataset:{trackSlot:top,trackCreative:'primary',loopCopy:true}};
 const doc=new EventTarget();doc.defaultView=new EventTarget();doc.querySelector=()=>null;
 const root={ownerDocument:doc,querySelectorAll:selector=>{
  if(selector==='[data-promo-rotator]')return [];
  return selector.includes(':not([data-loop-copy])')?[original]:[original,clone];
 }};
 localStorage.setItem=(key,value)=>local.set(key,value);
 const stop=mountPromotionRotators({root,getConsent:()=>({analytics:true}),viewId:'top-only',now:()=>time});
 t.after(stop);
 assert.deepEqual(observed,[original]);
 const visible=ratio=>onVisibility([{target:original,isIntersecting:ratio>0,intersectionRatio:ratio}]);
 visible(.8);advance(900);visible(.2);advance(500);
 assert.equal(readPromotionMetrics()[top+'::primary'],undefined);
 visible(.6);advance(1000);visible(0);visible(1);advance(1500);
 assert.equal(readPromotionMetrics()[top+'::primary'].views,1);
 stop();assert.equal(timers.size,0);assert.equal(observed.length,0);
});
