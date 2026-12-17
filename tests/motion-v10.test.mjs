import test from 'node:test';
import assert from 'node:assert/strict';
import {mountPromotionRotators,readPromotionMetrics} from '../dist/promotion-rotation.js';

// A deterministic DOM/timer harness exercises the actual controller without
// sleeping, network requests or substituting its scheduling implementation.
class Events{
 constructor(){this.listeners=new Map()}
 addEventListener(type,fn,options){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add({fn,options})}
 removeEventListener(type,fn){for(const item of this.listeners.get(type)||[])if(item.fn===fn)this.listeners.get(type).delete(item)}
 count(type){return this.listeners.get(type)?.size||0}
 emit(type,extra={}){
  const event={type,target:this,defaultPrevented:false,stopped:false,
   preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){this.stopped=true},...extra};
  for(const {fn}of [...(this.listeners.get(type)||[])]){fn(event);if(event.stopped)break}
  return event;
 }
}
class Classes{
 constructor(...names){this.values=new Set(names)}
 add(...names){names.forEach(name=>this.values.add(name))}
 remove(...names){names.forEach(name=>this.values.delete(name))}
 contains(name){return this.values.has(name)}
 toggle(name,on){if(on)this.add(name);else this.remove(name)}
}
class Element extends Events{
 constructor(tag='div',classes=[]){super();this.tagName=tag.toUpperCase();this.classList=new Classes(...classes);this.dataset={};this.attributes={};this.children=[];this.parent=null;this.tabIndex=0;this.inert=false}
 append(child){child.parent=this;this.children.push(child);return child}
 setAttribute(name,value){this.attributes[name]=String(value)}
 contains(element){return element===this||this.children.some(child=>child.contains(element))}
 all(){return this.children.flatMap(child=>[child,...child.all()])}
 matches(selector){
  if(selector==='.promo-slide')return this.classList.contains('promo-slide');
  if(selector==='[data-promo-rotator]')return this.isRotator===true;
  if(selector==='[data-promo-destination]')return this.isDestination===true;
  if(selector==='a'||selector==='button')return this.tagName===selector.toUpperCase();
  if(selector==='ins.adsbygoogle')return this.tagName==='INS'&&this.classList.contains('adsbygoogle');
  if(selector==='[data-ad-source="google"]')return this.dataset.adSource==='google';
  if(selector==='[data-ad-provider="google"]')return this.dataset.adProvider==='google';
  return false;
 }
 querySelectorAll(selector){return this.all().filter(element=>selector.split(',').some(part=>element.matches(part.trim())))}
 closest(selector){for(let node=this;node;node=node.parent)if(selector.split(',').some(part=>node.matches(part.trim())))return node;return null}
}
let visits=0;
function harness(t,{blocks=1,slides=3,analytics=true,reduceMotion=false,dataSaver=false,systemReduced=false,intersection=true,google=false,empty=false,viewId}={}){
 const globals={document:globalThis.document,window:globalThis.window,localStorage:globalThis.localStorage,IntersectionObserver:globalThis.IntersectionObserver,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
 const root=new Element(),document=new Events(),window=new Events(),media=new Events(),storage=new Map();
 root.ownerDocument=document;document.defaultView=window;document.hidden=false;document.activeElement=null;document.overlay=false;
 document.querySelector=()=>document.overlay?{}:null;media.matches=systemReduced;window.mediaReads=0;
 window.matchMedia=()=>{window.mediaReads++;return media};
 const groups=Array.from({length:blocks},(_,i)=>{
  const block=root.append(new Element('aside'));block.isRotator=true;
  block.dataset={slotId:'HOME-D-L-'+String(i+1).padStart(2,'0'),interval:'6',adSource:google?'google':'direct'};
  const items=Array.from({length:empty?0:slides},(_,j)=>{
   const slide=block.append(new Element('div',['promo-slide',...(j===0?['is-active']:[])]));slide.dataset.creative='creative-'+j;
   const link=slide.append(new Element('a'));link.isDestination=true;link.dataset.creative=slide.dataset.creative;
   return {slide,link};
  });return {block,items};
 });
 let clock=0,serial=0,peakTimers=0;const timers=new Map(),observers=[];
 globalThis.setTimeout=(fn,delay)=>{const id=++serial;timers.set(id,{fn,at:clock+Number(delay)});peakTimers=Math.max(peakTimers,timers.size);return id};
 globalThis.clearTimeout=id=>timers.delete(id);
 globalThis.IntersectionObserver=intersection?class{
  constructor(callback){this.callback=callback;this.targets=[];this.disconnected=false;observers.push(this)}
  observe(element){this.targets.push(element)}
  disconnect(){this.disconnected=true}
 }:undefined;
 globalThis.document=document;globalThis.window=window;
 globalThis.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
 const prefs={reduceMotion,dataSaver},consent={analytics};
 const stop=mountPromotionRotators({root,getPrefs:()=>prefs,getConsent:()=>consent,viewId:viewId||'motion-test-'+(++visits),now:()=>clock});
 function advance(ms){
  const end=clock+ms;let steps=0;
  for(;;){
   const due=[...timers.entries()].filter(([,item])=>item.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
   if(!due)break;assert.ok(++steps<10000,'scheduler must not busy-loop');clock=due[1].at;timers.delete(due[0]);due[1].fn();
  }clock=end;
 }
 function visible(ratio=1,index){const targets=index===undefined?groups:[groups[index]];observers[0]?.callback(targets.map(({block})=>({target:block,intersectionRatio:ratio,isIntersecting:ratio>0})))}
 function active(index=0){return groups[index].items.findIndex(({slide})=>slide.classList.contains('is-active'))}
 function metric(creative=0,block=0){return readPromotionMetrics()[groups[block].block.dataset.slotId+'::creative-'+creative]}
 t.after(()=>{stop();for(const [key,value]of Object.entries(globals)){if(value===undefined)delete globalThis[key];else globalThis[key]=value}});
 return {root,groups,document,window,media,prefs,consent,observers,timers,storage,visible,active,metric,advance,stop,peakTimers:()=>peakTimers};
}

test('a promotion needs half visibility for one uninterrupted second to count a view',t=>{
 const h=harness(t);h.visible(.49);h.advance(3000);assert.equal(h.metric(),undefined);assert.equal(h.active(),0);
 h.visible(.5);h.advance(700);h.visible(.4);h.advance(1000);assert.equal(h.metric(),undefined);
 h.visible(.5);h.advance(999);assert.equal(h.metric(),undefined);h.advance(1);assert.equal(h.metric().views,1);
});

test('rotation starts only in view and leaves inactive slides inert and unfocusable',t=>{
 const h=harness(t);h.advance(30000);assert.equal(h.active(),0);h.visible();h.advance(5999);assert.equal(h.active(),0);h.advance(1);assert.equal(h.active(),1);
 assert.equal(h.groups[0].items[0].slide.inert,true);assert.equal(h.groups[0].items[0].link.tabIndex,-1);
 assert.equal(h.groups[0].items[1].slide.inert,false);assert.equal(h.groups[0].items[1].link.tabIndex,0);
 assert.equal(h.groups[0].items[0].slide.attributes['aria-hidden'],'true');
});

test('new creative view timing starts after its transition has settled',t=>{
 const h=harness(t);h.visible();h.advance(6000);assert.equal(h.active(),1);h.advance(1449);assert.equal(h.metric(1),undefined);
 h.advance(1);assert.equal(h.metric(1).views,1);
});

test('hover pauses rotation and leaving grants a fresh full reading interval',t=>{
 const h=harness(t),block=h.groups[0].block;h.visible();h.advance(5000);block.emit('mouseenter');h.advance(30000);assert.equal(h.active(),0);
 block.emit('mouseleave');h.advance(5999);assert.equal(h.active(),0);h.advance(1);assert.equal(h.active(),1);
});

test('focus latches a pause after focus leaves; unrelated preferences do not resume',async t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();h.document.activeElement=items[0].link;block.emit('focusin');
 h.document.activeElement=null;block.emit('focusout');await Promise.resolve();h.advance(30000);assert.equal(h.active(),0);
 h.window.emit('common-preferences');h.advance(30000);assert.equal(h.active(),0);
 h.window.emit('common-preferences',{detail:{motionResume:true}});h.advance(6000);assert.equal(h.active(),1);
});

test('an explicit global motion off then on resumes a focus-paused promotion',async t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();h.document.activeElement=items[0].link;block.emit('focusin');
 h.document.activeElement=null;block.emit('focusout');await Promise.resolve();
 h.prefs.reduceMotion=true;h.window.emit('common-preferences');h.advance(20000);assert.equal(h.active(),0);
 h.prefs.reduceMotion=false;h.window.emit('common-preferences');h.advance(6000);assert.equal(h.active(),1);
});

test('global resume never moves content that still has keyboard focus',t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();h.document.activeElement=items[0].link;block.emit('focusin');
 h.window.emit('common-preferences',{detail:{motionResume:true}});h.advance(30000);assert.equal(h.active(),0);
});

test('system reduced motion and data saver each prevent rotation',t=>{
 const h=harness(t,{systemReduced:true});h.visible();h.advance(30000);assert.equal(h.active(),0);assert.equal(h.metric().views,1);
 h.media.matches=false;h.media.emit('change');h.prefs.dataSaver=true;h.window.emit('common-preferences');h.advance(30000);assert.equal(h.active(),0);
 h.prefs.dataSaver=false;h.window.emit('common-preferences');h.advance(6000);assert.equal(h.active(),1);assert.equal(h.window.mediaReads,1);
});

test('hidden tabs and overlays suspend movement and restart view eligibility',t=>{
 const h=harness(t);h.visible();h.advance(700);h.document.hidden=true;h.document.emit('visibilitychange');h.advance(30000);assert.equal(h.metric(),undefined);assert.equal(h.active(),0);
 h.document.hidden=false;h.document.emit('visibilitychange');h.advance(700);h.document.overlay=true;h.window.emit('common-overlay');h.advance(30000);assert.equal(h.metric(),undefined);
 h.document.overlay=false;h.window.emit('common-overlay');h.advance(999);assert.equal(h.metric(),undefined);h.advance(1);assert.equal(h.metric().views,1);
 h.advance(4999);assert.equal(h.active(),0);h.advance(1);assert.equal(h.active(),1);
});

test('leaving the viewport cancels rotation instead of catching up offscreen',t=>{
 const h=harness(t);h.visible();h.advance(5000);h.visible(0);h.advance(60000);assert.equal(h.active(),0);
 h.visible();h.advance(5999);assert.equal(h.active(),0);h.advance(1);assert.equal(h.active(),1);
});

test('pointerdown keeps the same destination stable until release and a new dwell',t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();h.advance(5900);block.emit('pointerdown',{target:items[0].link,pointerId:7});h.advance(20000);assert.equal(h.active(),0);
 h.window.emit('pointerup',{pointerId:7});const event=block.emit('click',{target:items[0].link});assert.equal(event.defaultPrevented,false);assert.equal(h.metric().clicks,1);
 h.advance(5999);assert.equal(h.active(),0);h.advance(1);assert.equal(h.active(),1);
});

test('clicks during transition or on inactive links do not navigate or count',t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();h.advance(6000);
 const moving=block.emit('click',{target:items[1].link});assert.equal(moving.defaultPrevented,true);assert.equal(moving.stopped,true);assert.equal(h.metric(1),undefined);
 h.advance(450);const hidden=block.emit('click',{target:items[0].link});assert.equal(hidden.defaultPrevented,true);assert.equal(h.metric().clicks,0);
 const ready=block.emit('click',{target:items[1].link});assert.equal(ready.defaultPrevented,false);assert.equal(h.metric(1).clicks,1);assert.equal(h.metric(1).views,0);
});

test('pointer cancellation releases its hold without changing the current creative',t=>{
 const h=harness(t),{block,items}=h.groups[0];h.visible();block.emit('pointerdown',{target:items[0].link,pointerId:2});h.advance(15000);assert.equal(h.active(),0);
 h.window.emit('pointercancel',{pointerId:2});h.advance(6000);assert.equal(h.active(),1);
});

test('analytics consent is required and later acceptance starts a new visibility period',t=>{
 const h=harness(t,{analytics:false,slides:1});h.visible();h.advance(10000);assert.equal(h.storage.size,0);
 h.consent.analytics=true;h.window.emit('common-consent');h.advance(600);h.consent.analytics=false;h.window.emit('common-consent');h.advance(1000);assert.equal(h.storage.size,0);
 h.consent.analytics=true;h.window.emit('common-consent');h.advance(999);assert.equal(h.metric(),undefined);h.advance(1);assert.equal(h.metric().views,1);
});

test('a creative gets one view per visit even after several rotation cycles',t=>{
 const h=harness(t);h.visible();h.advance(60000);for(let index=0;index<3;index++)assert.equal(h.metric(index).views,1);
});

test('all blocks share one observer, one scheduler and one set of global listeners',t=>{
 const h=harness(t,{blocks:5});assert.equal(h.observers.length,1);assert.equal(h.observers[0].targets.length,5);
 assert.equal(h.window.count('common-preferences'),1);assert.equal(h.document.count('visibilitychange'),1);assert.equal(h.media.count('change'),1);
 h.visible();h.advance(60000);assert.equal(h.peakTimers(),1);assert.equal(h.window.mediaReads,1);
});

test('a single creative has no rotation timer after its qualifying view',t=>{
 const h=harness(t,{slides:1});h.visible();h.advance(1000);assert.equal(h.metric().views,1);assert.equal(h.timers.size,0);
 h.advance(60000);assert.equal(h.active(),0);
});

test('without IntersectionObserver the first creative stays usable without invented views',t=>{
 const h=harness(t,{intersection:false});h.advance(60000);assert.equal(h.active(),0);assert.equal(h.metric(),undefined);assert.equal(h.timers.size,0);
 const {block,items}=h.groups[0];assert.equal(block.emit('click',{target:items[0].link}).defaultPrevented,false);assert.equal(h.metric().clicks,1);
});

test('Google inventory and empty blocks never enter the rotation controller',t=>{
 const h=harness(t,{google:true});assert.equal(h.observers.length,0);assert.equal(h.window.count('common-preferences'),0);assert.equal(h.groups[0].block.count('click'),0);assert.equal(h.timers.size,0);
});

test('empty blocks do not add clocks or observers',t=>{
 const h=harness(t,{empty:true});assert.equal(h.observers.length,0);assert.equal(h.timers.size,0);
});

test('cleanup removes the shared timer, listeners, observer and queued focus work',async t=>{
 const h=harness(t);h.visible();h.advance(6500);const {block}=h.groups[0];block.emit('focusout');h.stop();h.stop();await Promise.resolve();
 assert.equal(h.timers.size,0);assert.equal(h.observers[0].disconnected,true);assert.equal(h.window.count('common-preferences'),0);assert.equal(h.window.count('pointerup'),0);assert.equal(h.document.count('visibilitychange'),0);assert.equal(h.media.count('change'),0);assert.equal(block.count('click'),0);
 const before=JSON.stringify(readPromotionMetrics());h.advance(30000);assert.equal(JSON.stringify(readPromotionMetrics()),before);
});
