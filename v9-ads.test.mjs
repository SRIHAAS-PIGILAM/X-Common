import test,{beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {slots,slotFor,normalizeAdConfig,getAdConfig,saveAdConfig,safeAdURL,safeAdImage,MAX_AD_IMAGE_BYTES,creativeReady,getSlot,getSlotCreatives} from './dist/ad-config.js';
import {beginPromotionView,countPromotion,readPromotionMetrics,clearPromotionMetrics,mountPromotionRotators} from './dist/promotion-rotation.js';

const memory=new Map();
const storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key),clear:()=>memory.clear()};
class Events{constructor(){this.listeners=new Map()}addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn)}removeEventListener(type,fn){this.listeners.get(type)?.delete(fn)}dispatchEvent(event){this.emit(event.type,event);return true}emit(type,event={}){for(const fn of this.listeners.get(type)||[])fn(event)}}
globalThis.localStorage=storage;
globalThis.window=new Events();
globalThis.CustomEvent??=class{constructor(type,options={}){this.type=type;this.detail=options.detail}};
const mainSlot='HOME-D-L-01',otherSlot='HOME-D-R-01',metricKey='common-v9-promotion-metrics';
const main={enabled:true,source:'direct',title:'A useful campus offer',body:'Good things nearby.',url:'https://example.com/offer',campus:'All campuses',color:'lime',creatives:[]};
let visit=0;
beforeEach(()=>{memory.clear();saveAdConfig({slots:{[mainSlot]:{...main}}});beginPromotionView('test-'+(++visit));});
function write(overrides={},slot=mainSlot){const config=getAdConfig();config.slots[slot]={...main,...overrides};return saveAdConfig(config);}
const dataURL=(kind,bytes)=>'data:image/'+kind+';base64,'+Buffer.from(bytes).toString('base64');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV1sAAAAASUVORK5CYII=';

test('placement IDs are unique and settings map both desktop and mobile positions',()=>{
  assert.equal(new Set(slots.map(s=>s.id)).size,slots.length);assert.ok(slots.length>80);
  assert.equal(slotFor('home','desktop','left',1).id,mainSlot);
  assert.equal(slotFor('you','mobile','mid',2).id,'SPACE-M-MID-02');
  assert.equal(slotFor('missing','desktop','left'),null);
});
test('ad URLs permit HTTPS and only the supported internal destination routes',()=>{
  for(const value of ['https://example.com/offer?source=common','https://example.com:443/a','#tools','#tool/scientific','#game/sudoku','#partner/creators','#legal/privacy'])assert.ok(safeAdURL(value),value);
  for(const value of ['','javascript:alert(1)','data:text/html,<h1>x</h1>','http://example.com','ftp://example.com','//example.com','mailto:x@example.com','https://user:pass@example.com/','#owner','#team','#adstudio','#tools/../../owner',{},null])assert.equal(safeAdURL(value),'',String(value));
});
test('ad text, numbers, colours, source and unknown IDs are bounded',()=>{
  const c=normalizeAdConfig({slots:{[mainSlot]:{...main,title:'x'.repeat(200),body:'y'.repeat(500),rotationSeconds:100,priority:-3,frequency:99,color:'injected',googleSlotId:'<script>',creatives:[]},'UNTRUSTED-D-L-01':main}});
  const x=c.slots[mainSlot];assert.equal(x.title.length,80);assert.equal(x.body.length,180);assert.equal(x.rotationSeconds,30);assert.equal(x.priority,1);assert.equal(x.frequency,20);assert.equal(x.color,'lime');assert.equal(x.googleSlotId,'');assert.equal(c.slots['UNTRUSTED-D-L-01'],undefined);
  assert.equal(normalizeAdConfig({slots:{[mainSlot]:{...main,source:'unknown'}}}).slots[mainSlot].source,'empty');
});
test('Google inventory never enters rotating creative output, including permitted standalone slots',()=>{
  write({source:'google',googleSlotId:'1234567890',creatives:[{id:'fake-network',enabled:true,title:'Network',url:'https://example.com'}]});
  assert.equal(getSlot(mainSlot),null);assert.deepEqual(getSlotCreatives(mainSlot),[]);
  write({source:'google'},'HOME-D-TOP-01');assert.equal(getAdConfig().slots['HOME-D-TOP-01'].source,'empty');
  for(const slot of slots.filter(s=>s.page==='you'||s.page==='game'&&['left','right'].includes(s.position)))assert.ok(!slot.allowedSources.includes('google'));
});
test('playlists contain no more than six usable creatives and inherit the parent source',()=>{
  const creatives=Array.from({length:12},(_,i)=>({id:'item-'+i,title:'Offer '+i,url:'https://example.com/'+i,enabled:true,source:i%2?'google':'direct'}));
  write({source:'affiliate',creatives});const list=getSlotCreatives(mainSlot);assert.equal(list.length,6);assert.equal(list[0].creativeId,'primary');assert.ok(list.every(c=>c.source==='affiliate'));assert.equal(getAdConfig().slots[mainSlot].creatives.length,5);
  write({creatives:[{id:'off',enabled:false,title:'Off',url:'https://example.com'},{id:'blank',title:'',url:'https://example.com'},{id:'unsafe',title:'Unsafe',url:'javascript:alert(1)'},{id:'good',title:'Good',url:'#tools'}]});assert.deepEqual(getSlotCreatives(mainSlot).map(c=>c.creativeId),['primary','good']);
});
test('disabled master, disabled placement, empty source and incomplete primary collapse eligibility',()=>{
  for(const patch of [{enabled:false},{source:'empty'},{title:''},{url:''},{url:'javascript:alert(1)'}]){write(patch);assert.equal(getSlot(mainSlot),null);assert.deepEqual(getSlotCreatives(mainSlot),[]);}
  write();const config=getAdConfig();config.enabled=false;saveAdConfig(config);assert.equal(getSlot(mainSlot),null);assert.equal(creativeReady({source:'google',title:'x',url:'#tools'}),false);
});
test('schedules apply inclusive starts, exclusive ends and reject malformed or inverted intervals',()=>{
  write({start:'2026-12-15T10:00:00Z',end:'2026-12-15T12:00:00Z'});
  assert.equal(getSlot(mainSlot,Date.parse('2026-12-15T09:59:59Z')),null);
  assert.ok(getSlot(mainSlot,Date.parse('2026-12-15T10:00:00Z')));
  assert.ok(getSlot(mainSlot,Date.parse('2026-12-15T11:59:59Z')));
  assert.equal(getSlot(mainSlot,Date.parse('2026-12-15T12:00:00Z')),null);
  for(const patch of [{start:'not-a-date'},{end:'not-a-date'},{start:'2026-12-16',end:'2026-12-15'},{start:'2026-12-15',end:'2026-12-15'}]){write(patch);assert.equal(getAdConfig().slots[mainSlot].enabled,false);assert.equal(getSlot(mainSlot),null);}
});
test('unknown campus values disable placement instead of widening its audience',()=>{
  write({campus:'Unregistered campus'});assert.equal(getAdConfig().slots[mainSlot].enabled,false);assert.equal(getSlot(mainSlot),null);
  for(const campus of ['All campuses','SRM AP','VIT AP']){write({campus});assert.equal(getSlot(mainSlot).campus,campus);}
});
function publicAdHarness(patch={}){
  // Exercise the actual production render guards with controlled state, not a mirrored predicate.
  const code=readFileSync(new URL('./dist/core.js',import.meta.url),'utf8'),from=code.indexOf('function adPage(){'),to=code.indexOf('\nfunction initPromotions()',from);
  assert.ok(from>=0&&to>from);const context=vm.createContext({route:'home',routeId:'home',adViewMode:'public',state:{campus:'SRM AP'},browseCampus:'SRM AP',innerWidth:1440,getSlot,getSlotCreatives,esc:s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),icon:()=>'',...patch});
  vm.runInContext(code.slice(from,to),context);return context;
}
test('production public-slot guard honours home campus, premium browsing campus and private views',()=>{
  write({campus:'VIT AP'});let h=publicAdHarness();assert.equal(h.publicSlot(mainSlot),null);
  h=publicAdHarness({state:{campus:'VIT AP'}});assert.ok(h.publicSlot(mainSlot));
  h=publicAdHarness({route:'campus',browseCampus:'VIT AP'});assert.ok(h.publicSlot(mainSlot));
  for(const route of ['auth','owner','team','vendor','workspace','about','partner','adstudio','legal','blocked','plan']){h=publicAdHarness({route,state:{campus:'VIT AP'}});assert.equal(h.publicSlot(mainSlot),null,route);}
  for(const routeId of ['drafts','preferences','settings'])assert.equal(publicAdHarness({route:'you',routeId,state:{campus:'VIT AP'}}).publicSlot(mainSlot),null);
  assert.equal(publicAdHarness({adViewMode:'private',state:{campus:'VIT AP'}}).publicSlot(mainSlot),null);
  for(const routeId of ['notes','daily-plan'])assert.equal(publicAdHarness({route:'tool',routeId,state:{campus:'VIT AP'}}).publicSlot(mainSlot),null);
});
test('production markup has no visible ad box for disabled or missing placements',()=>{
  write({enabled:false});assert.equal(publicAdHarness().slotMarkup(mainSlot),'');
  assert.equal(publicAdHarness().slotMarkup('NO-SUCH-SLOT'),'');
  write({source:'google'});assert.equal(publicAdHarness().slotMarkup(mainSlot),'');
  write({title:'<img src=x onerror=alert(1)>'});const html=publicAdHarness().slotMarkup(mainSlot);assert.ok(!html.includes('<img src=x'));assert.ok(html.includes('&lt;img'));
});
test('returned editable configuration is isolated from the internal cache, including creatives',()=>{
  write({creatives:[{id:'one',title:'Original',url:'#tools'}]});const copy=getAdConfig();copy.enabled=false;copy.slots[mainSlot].title='Changed';copy.slots[mainSlot].creatives[0].title='Changed nested';copy.slots[mainSlot].creatives.push({title:'Extra'});
  assert.equal(getAdConfig().enabled,true);assert.equal(getAdConfig().slots[mainSlot].title,main.title);assert.equal(getAdConfig().slots[mainSlot].creatives[0].title,'Original');assert.equal(getAdConfig().slots[mainSlot].creatives.length,1);
});
test('returned public slot cannot mutate cached creatives or source policy by reference',()=>{
  write({creatives:[{id:'one',title:'Original',url:'#tools'}]});const value=getSlot(mainSlot);value.creatives[0].title='Changed through public slot';value.allowedSources.push('new-source');
  assert.equal(getAdConfig().slots[mainSlot].creatives[0].title,'Original');assert.ok(!slots.find(s=>s.id===mainSlot).allowedSources.includes('new-source'));
});
test('raster image sanitizer permits a small genuine PNG and rejects scripts, remote URLs and bad encodings',()=>{
  assert.equal(safeAdImage(png),png);
  for(const value of ['https://example.com/picture.png','data:image/svg+xml;base64,PHN2Zy8+','data:text/html;base64,PGgxPnBhZ2U8L2gxPg==','data:image/png;base64,%%%','data:image/png;base64,aaaaa','data:image/jpeg;base64,iVBORw0KGgo=','data:image/webp;base64,YWJjZA==','data:image/png;base64,',null,{}])assert.equal(safeAdImage(value),'',String(value));
  assert.equal(safeAdImage(dataURL('png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(MAX_AD_IMAGE_BYTES)]))),'');
});
test('signature-only truncated image payloads are rejected rather than producing broken creatives',()=>{
  for(const [kind,data] of [['png',[137,80,78,71,13,10,26,10]],['jpeg',[255,216,255]],['webp',Buffer.from('RIFF0000WEBP')]])assert.equal(safeAdImage(dataURL(kind,data)),'',kind);
});
test('measurement does not write anything without analytics consent',()=>{
  countPromotion(mainSlot,'primary','view',{});countPromotion(mainSlot,'primary','click',{analytics:false});assert.equal(memory.has(metricKey),false);
  countPromotion(mainSlot,'primary','view',{analytics:true});assert.equal(readPromotionMetrics()[mainSlot+'::primary'].views,1);
});
test('visible views count once per page visit, clicks are separate and revisits may count again',()=>{
  const yes={analytics:true};countPromotion(mainSlot,'primary','view',yes);countPromotion(mainSlot,'primary','view',yes);countPromotion(mainSlot,'primary','click',yes);countPromotion(mainSlot,'primary','click',yes);
  let row=readPromotionMetrics()[mainSlot+'::primary'];assert.equal(row.views,1);assert.equal(row.clicks,2);
  beginPromotionView('test-'+visit);countPromotion(mainSlot,'primary','view',yes);assert.equal(readPromotionMetrics()[mainSlot+'::primary'].views,1);
  beginPromotionView('new-visit');countPromotion(mainSlot,'primary','view',yes);row=readPromotionMetrics()[mainSlot+'::primary'];assert.equal(row.views,2);assert.equal(row.clicks,2);
});
test('different slots and creatives have independent deduplication, and invalid events are ignored',()=>{
  const yes={analytics:true};for(const [slot,c] of [[mainSlot,'primary'],[mainSlot,'second'],[otherSlot,'primary']])countPromotion(slot,c,'view',yes);
  assert.equal(Object.keys(readPromotionMetrics()).length,3);countPromotion(mainSlot,'primary','refresh',yes);countPromotion('','primary','view',yes);countPromotion(mainSlot,'','click',yes);assert.equal(Object.keys(readPromotionMetrics()).length,3);
});
test('corrupt or malformed metric rows never throw or poison counters',()=>{
  for(const raw of ['not-json','[]','null',JSON.stringify({[mainSlot+'::primary']:'corrupt'}),JSON.stringify({[mainSlot+'::primary']:null}),JSON.stringify({[mainSlot+'::primary']:{views:-7,clicks:'NaN'}})]){
    memory.set(metricKey,raw);beginPromotionView('corrupt-'+raw);assert.doesNotThrow(()=>countPromotion(mainSlot,'primary','view',{analytics:true}));const row=readPromotionMetrics()[mainSlot+'::primary'];assert.equal(row.views,1);assert.ok((row.clicks||0)>=0);
  }
});
test('local metric storage stays bounded and can be explicitly cleared',()=>{
  for(let i=0;i<1005;i++)countPromotion(mainSlot,'creative-'+i,'click',{analytics:true});assert.equal(Object.keys(readPromotionMetrics()).length,1000);clearPromotionMetrics();assert.equal(Object.keys(readPromotionMetrics()).length,0);
});

// Promotion timing, focus, visibility and cleanup are exercised by
// tests/motion-v10.test.mjs. Per-placement arrows and pause buttons were removed.
