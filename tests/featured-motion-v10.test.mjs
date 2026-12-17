import test from 'node:test';
import assert from 'node:assert/strict';
import {mountFeaturedMotion} from '../dist/featured-motion.js';
function setup(t,{count=3,reduced=false}={}){
 const originals=Object.fromEntries(['window','document','matchMedia','ResizeObserver','IntersectionObserver','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
 const style=()=>({values:{},setProperty(k,v){this.values[k]=v},removeProperty(k){delete this.values[k]}});
 const media=new EventTarget();media.matches=reduced;
 const win=new EventTarget(),doc=new EventTarget();doc.hidden=false;
 const copies=Array.from({length:count},()=>({hidden:false})),animations=[];
 const track={style:style(),querySelectorAll:()=>copies,animate(frames,options){const a={frames,options,state:'running',play(){this.state='running'},pause(){this.state='paused'},cancel(){this.state='canceled'}};animations.push(a);return a}};
 const viewport=new EventTarget();Object.assign(viewport,{clientWidth:1000,scrollLeft:0,style:style(),querySelector:()=>track});
 const band={dataset:{adCount:String(count)}},root={querySelector:q=>q==='.sponsor-viewport'?viewport:q==='.sponsor-band'?band:null};
 let ro,io,frames=0,canceledFrames=0;
 Object.assign(globalThis,{window:win,document:doc,matchMedia:()=>media,ResizeObserver:class{constructor(fn){this.fn=fn;ro=this}observe(){}disconnect(){this.closed=true}},IntersectionObserver:class{constructor(fn){this.fn=fn;io=this}observe(){}disconnect(){this.closed=true}},requestAnimationFrame:fn=>{frames++;fn();return frames},cancelAnimationFrame:()=>canceledFrames++});
 win.IntersectionObserver=globalThis.IntersectionObserver;
 const prefs={reduceMotion:false,dataSaver:false};const cleanup=mountFeaturedMotion({root,getPrefs:()=>prefs});
 const emit=(target,name,props={})=>{const event=new Event(name);Object.assign(event,props);target.dispatchEvent(event)};
 t.after(()=>{cleanup();for(const [k,v] of Object.entries(originals))if(v===undefined)delete globalThis[k];else globalThis[k]=v});
 return{track,viewport,band,copies,animations,win,doc,media,prefs,emit,cleanup,ro:()=>ro,io:()=>io,frames:()=>frames};
}
test('featured strip uses one linear compositor animation without a per-frame JavaScript loop',t=>{const h=setup(t);assert.equal(h.animations.length,1);assert.equal(h.animations[0].options.iterations,Infinity);assert.equal(h.frames(),0);assert.equal(h.band.dataset.motion,'on');assert.ok(h.animations[0].options.duration>10000)});
test('hover pauses and resumes the same animation',t=>{const h=setup(t);h.emit(h.viewport,'mouseenter');assert.equal(h.animations[0].state,'paused');h.emit(h.viewport,'mouseleave');assert.equal(h.animations[0].state,'running');assert.equal(h.animations.length,1)});
test('keyboard focus latches a static list until an explicit global resume',t=>{const h=setup(t);h.emit(h.viewport,'focusin');assert.equal(h.animations[0].state,'canceled');assert.equal(h.band.dataset.motion,'manual');assert.ok(h.copies.every(x=>!x.hidden));h.emit(h.viewport,'focusout');h.emit(h.win,'common-preferences',{detail:{}});assert.equal(h.animations.length,1);h.emit(h.win,'common-preferences',{detail:{motionResume:true}});assert.equal(h.animations.length,2);assert.equal(h.band.dataset.motion,'on')});
test('touch navigation becomes a stable swipe list',t=>{const h=setup(t);h.emit(h.viewport,'pointerdown',{pointerType:'touch'});assert.equal(h.band.dataset.motion,'manual');assert.equal(h.animations[0].state,'canceled')});
test('global reduced motion cancels the loop and restores it when explicitly enabled',t=>{const h=setup(t);h.prefs.reduceMotion=true;h.emit(h.win,'common-preferences');assert.equal(h.animations[0].state,'canceled');h.prefs.reduceMotion=false;h.emit(h.win,'common-preferences',{detail:{motionResume:true}});assert.equal(h.animations.length,2);assert.equal(h.animations[1].state,'running')});
test('system reduced motion cannot be overridden by the global enable action',t=>{const h=setup(t,{reduced:true});assert.equal(h.animations.length,0);h.emit(h.win,'common-preferences',{detail:{motionResume:true}});assert.equal(h.animations.length,0);assert.ok(h.copies.every(x=>x.hidden))});
test('off-screen, hidden-page and open-overlay states pause work',t=>{const h=setup(t);h.io().fn([{target:h.viewport,isIntersecting:false}]);assert.equal(h.animations[0].state,'paused');h.io().fn([{target:h.viewport,isIntersecting:true}]);assert.equal(h.animations[0].state,'running');h.doc.hidden=true;h.emit(h.doc,'visibilitychange');assert.equal(h.animations[0].state,'paused');h.doc.hidden=false;h.emit(h.win,'common-overlay',{detail:{open:true}});assert.equal(h.animations[0].state,'paused');h.emit(h.win,'common-overlay',{detail:{open:false}});assert.equal(h.animations[0].state,'running')});
test('data saver produces a static list',t=>{const h=setup(t);h.prefs.dataSaver=true;h.emit(h.win,'common-preferences');assert.equal(h.band.dataset.motion,'off');assert.equal(h.animations[0].state,'canceled')});
test('a single featured link does not animate',t=>{const h=setup(t,{count:1});assert.equal(h.animations.length,0);assert.equal(h.band.dataset.motion,'off')});
test('disposing a page cancels its animation and disconnects observers',t=>{const h=setup(t);h.cleanup();assert.equal(h.animations[0].state,'canceled');assert.equal(h.ro().closed,true);assert.equal(h.io().closed,true);h.emit(h.win,'common-preferences',{detail:{motionResume:true}});assert.equal(h.animations.length,1)});

test('pointer focus freezes a moving link at the same visual offset',t=>{const h=setup(t);const a=h.animations[0];a.currentTime=a.options.duration/2;const expected=a.currentTime*.018;h.emit(h.viewport,'pointerdown',{pointerType:'mouse'});h.emit(h.viewport,'focusin');assert.ok(Math.abs(h.viewport.scrollLeft-expected)<.001);assert.equal(h.band.dataset.motion,'manual');assert.ok(h.copies.every(x=>!x.hidden));assert.equal(a.state,'canceled')});

test('static swipe position survives hover, visibility and unrelated preferences',t=>{const h=setup(t,{reduced:true});h.viewport.scrollLeft=310;h.emit(h.viewport,'mouseenter');h.emit(h.viewport,'mouseleave');h.emit(h.doc,'visibilitychange');h.emit(h.win,'common-preferences',{detail:{}});assert.equal(h.viewport.scrollLeft,310)});
