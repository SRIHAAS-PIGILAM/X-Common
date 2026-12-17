// Local QA only. Stage in dist alongside a temporary __v10/ baseline for review.
const q=new URLSearchParams(location.search),$=s=>document.querySelector(s),status=$('#status'),output=$('output');
const langs=['en','te','te-en','te-Latn','hi','hi-en'];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(fn,t=5000)=>{const start=performance.now();while(!fn()){if(performance.now()-start>t)throw Error('Timeout');await delay(15)}}
let frame;
const log=x=>output.textContent+=JSON.stringify(x)+'\n';
async function open(route='home',width=1366,height=768,language='en',theme='light',folder='',role='student'){
 const a=await import('./'+folder+'auth.js');
 frame?.remove();
 if(route==='auth')a.clearSession();else a.createReviewSession(role);
 localStorage.setItem('common-v2-prefs',JSON.stringify({language,theme,reduceMotion:false,pointer:true,dataSaver:false}));
 frame=document.createElement('iframe');frame.setAttribute('title','Review');frame.width=width;frame.height=height;
 const scale=Math.min(1,(innerWidth-12)/width,(innerHeight-70)/height);
 $('main').style.cssText='width:'+width*scale+'px;height:'+height*scale+'px;';frame.style.cssText='transform-origin:0 0;transform:scale('+scale+')';
 frame.src='./'+folder+'index.html?embed=1#'+route;
 await new Promise(r=>{frame.onload=r;$('main').append(frame)});
 const w=frame.contentWindow,d=w.document;
 await wait(()=>d.querySelector('h1,.entry-sign-in,#page>*:not(.loading-view)'));
 await d.fonts.ready;
 return w;
}
async function layout(){
 let failures=0,checks=0;
 const routes=['auth','home','tools','play','campus','education','creators','about','partner','you','you/preferences','legal/terms','tool/scientific','game/sudoku','owner','vendor','team','adstudio'];
 const dims=[[320,568],[390,844],[844,390],[1024,768],[1152,720],[1366,650],[1440,900],[1920,1080],[2560,1440]];
 const tests=langs.flatMap(l=>dims.map(d=>[l,d,'auth']).concat(dims.map(d=>[l,d,'home'])));
 for(const path of routes.slice(2)) for(const [i,lang] of langs.entries())tests.push([lang,dims[[1,0,5,6,3,2][i]],path]);
 for(const [l,[width,height],route] of tests){
  const theme=checks++%2?'dark':'light';status.textContent=[checks,'/',tests.length,route,width,l].join(' ');
  try{const role=['owner','vendor','team'].includes(route)?route:route==='adstudio'?'owner':'student';
   const w=await open(route,width,height,l,theme,'',role),d=w.document;
   const issues=[];
   if(d.documentElement.scrollWidth>width+1)issues.push('overflow');
   if(d.querySelector('video,iframe,.promo-position,[data-carousel-prev],[data-promo-next],.loading-view,[data-retry]'))issues.push('unexpected content');
   if(d.body.dataset.route!==route.split('/')[0])issues.push('redirect '+d.body.dataset.route);
   if(route==='auth'&&height>=650&&width>=1000&&d.querySelector('.entry-continue')?.getBoundingClientRect().bottom>height)issues.push('login action below fold');
   if(['auth','about','partner','legal/terms','you/preferences','owner','vendor','team','adstudio'].includes(route)&&d.querySelector('.promo-block,.sponsor-band'))issues.push('private ads');
   const box=el=>el.getBoundingClientRect();
   for(const el of d.querySelectorAll('.header-inner,.header-actions,.bottom-nav,.cf7-inner,.entry-panel-header,.entry-google,.sponsor-card,.promo-link,.cm-space-identity,.nav-link,.nav-item,.cf7-wordmark,.home-hero h1,.hero-search,.promo-copy,.promo-cta,.account-button')){
    if(!el.offsetWidth)continue;
    if(el.scrollWidth>el.clientWidth+3&&el.clientWidth>0)issues.push(el.className+' horizontal '+(el.scrollWidth-el.clientWidth));
    if(el.matches('.promo-link,.sponsor-card,.promo-copy')&&el.scrollHeight>el.clientHeight+3)issues.push(el.className+' vertical');
   }
   const bar=[...d.querySelectorAll('.header-inner > *')].filter(e=>e.offsetWidth);
   if(bar.some((el,i)=>i&&box(bar[i-1]).right>box(el).left+1))issues.push('header collision');
   if(issues.length){failures++;log([route,width,l,...new Set(issues)])}
  }catch(e){failures++;log([route,width,l,e.message])}
 }
 status.textContent='Complete '+checks+' layouts, '+failures+' flagged';
}
async function speed(){
 for(const build of ['__v10/','']){
 const w=await open('home',1300,780,'en','light',build),d=w.document,times=[],first=[];
 for(let i=0;i<4;i++)for(const dest of ['tools','play','campus','education','creators','you','home']){
   const link=d.querySelector('.desktop-nav a[data-nav="'+dest+'"]');
   const start=w.performance.now();
   await new Promise((resolve,reject)=>{
     const ob=new w.MutationObserver(()=>{if(d.body.dataset.route===dest&&d.querySelector('#page')&&!d.querySelector('.loading-view')){ob.disconnect();resolve()}});
     ob.observe(d.body,{subtree:true,childList:true});link.click();
     w.setTimeout(()=>{ob.disconnect();reject(Error(dest))},5000);
   });
   (i===0?first:times).push(+(w.performance.now()-start).toFixed(1));
   await delay(40);
 }
 const sorted=[...times].sort((a,b)=>a-b);
 log({build:build||'edited',first,msToDOM:times,median:sorted[10],p95:sorted[19]});
 }
 status.textContent='Route comparison complete';
}
const run=fn=>()=>{output.textContent='';status.textContent='Running';fn().catch(e=>{status.textContent='Error '+e.message;log(e.stack)})};
$('#layout').onclick=run(layout);$('#speed').onclick=run(speed);
const w=await open(q.get('page')||'home',+q.get('w')||1366,+q.get('h')||768,q.get('l')||'en',q.get('theme')||'light',q.has('old')?'__v10/':'');
if(q.has('foot'))await new Promise(r=>w.requestAnimationFrame(()=>w.requestAnimationFrame(r)));if(q.has('foot'))w.scrollTo({top:w.document.body.scrollHeight,behavior:'instant'});
