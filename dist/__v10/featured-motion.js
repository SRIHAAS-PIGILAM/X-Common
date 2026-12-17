// Custom featured links only. Third-party advertising never enters this loop.
// The browser animates one transform; no JavaScript runs for each frame.
export function mountFeaturedMotion({root=document,getPrefs=()=>({})}={}){
 const viewport=root.querySelector('.sponsor-viewport'),band=root.querySelector('.sponsor-band');
 if(!viewport||!band)return()=>{};
 const track=viewport.querySelector('.sponsor-track'),count=Number(band.dataset.adCount)||1;
 const copies=[...track.querySelectorAll('[data-loop-copy]')],reduced=matchMedia('(prefers-reduced-motion:reduce)'),clean=[];
 let animation=null,distance=0,hover=false,focused=false,touched=false,pointerFocus=false,overlay=false,inView=true,disposed=false,measureFrame=0;
 const on=(target,event,fn,options)=>{target.addEventListener(event,fn,options);clean.push(()=>target.removeEventListener(event,fn,options))};
 const staticMode=()=>{const p=getPrefs();return count<2||p.reduceMotion||p.dataSaver||reduced.matches||!track.animate};
 function freezeInPlace(){
  if(animation){
   // Transfer the visual transform into native scrolling without moving the
   // link under a finger/mouse between pointerdown and click.
   const duration=distance/.018,offset=duration?((Number(animation.currentTime)||0)%duration)*.018:0;
   animation.cancel();animation=null;viewport.scrollLeft+=offset;
  }
  track.style.removeProperty('will-change');
 }
 function sync(){
  if(disposed)return;
  const wasFixed=band.dataset.motion==='off',fixed=staticMode();band.dataset.motion=fixed?'off':'on';
  for(const copy of copies)copy.hidden=fixed;
  if(fixed){animation?.cancel();animation=null;if(!wasFixed)viewport.scrollLeft=0;track.style.removeProperty('will-change');return}
  if(focused||touched){band.dataset.motion='manual';freezeInPlace();return}
  if(!distance)return;
  if(!animation){const offset=viewport.scrollLeft%distance;viewport.scrollLeft=0;animation=track.animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(${-distance}px,0,0)`}],{duration:distance/.018,iterations:Infinity,easing:'linear'});animation.currentTime=offset/.018;}
  if(hover||overlay||document.hidden||!inView){animation.pause();track.style.removeProperty('will-change')}
  else{track.style.willChange='transform';animation.play()}
 }
 function measure(){
  measureFrame=0;if(disposed)return;
  const width=viewport.clientWidth,n=Math.min(count,width>780?3:width>560?2:1.08),cardWidth=count===1?width:(width-(n-1)*14)/n;
  const nextDistance=count*(cardWidth+14);
  viewport.style.setProperty('--ad-width',cardWidth+'px');
  if(Math.abs(nextDistance-distance)>.5){distance=nextDistance;animation?.cancel();animation=null;}
  sync();
 }
 const resized=()=>{if(!measureFrame)measureFrame=requestAnimationFrame(measure)};
 const ro=new ResizeObserver(resized);ro.observe(viewport);
 let io;if('IntersectionObserver'in window){io=new IntersectionObserver(entries=>{inView=entries.some(e=>e.target===viewport&&e.isIntersecting);sync()});io.observe(viewport)}
 on(viewport,'mouseenter',()=>{hover=true;sync()});on(viewport,'mouseleave',()=>{hover=false;sync()});
 // Once the user starts keyboard/swipe navigation, keep the links stable.
 on(viewport,'focusin',event=>{focused=true;sync();if(!pointerFocus)event.target.scrollIntoView?.({inline:'nearest',block:'nearest',behavior:'instant'});pointerFocus=false});
 on(viewport,'pointerdown',event=>{pointerFocus=true;if(event.pointerType!=='mouse'){touched=true;sync()}},{passive:true});
 on(window,'pointerup',()=>{pointerFocus=false},{passive:true});on(window,'pointercancel',()=>{pointerFocus=false},{passive:true});
 on(window,'common-preferences',event=>{if(event.detail?.motionResume){focused=false;touched=false}sync()});
 on(window,'common-overlay',event=>{overlay=!!event.detail?.open;sync()});
 on(document,'visibilitychange',sync);on(reduced,'change',sync);
 measure();
 return()=>{disposed=true;animation?.cancel();cancelAnimationFrame(measureFrame);ro.disconnect();io?.disconnect();clean.forEach(f=>f());track.style.removeProperty('will-change')};
}
