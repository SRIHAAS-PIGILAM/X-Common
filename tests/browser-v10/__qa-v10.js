import {runI18nBrowserChecks} from './__qa-i18n.js';
import * as languageAPI from './i18n.js';
const $=s=>document.querySelector(s),frame=$('#frame'),status=$('#status'),output=$('#results');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const evidence=JSON.parse(localStorage.getItem('common-v10-qa-evidence')||'null')||{baseline:[],current:[],layouts:[],flows:[]};
const persist=()=>localStorage.setItem('common-v10-qa-evidence',JSON.stringify(evidence));output.textContent=JSON.stringify(evidence,null,2);
window.commonV10Evidence=evidence;
async function openPage({build=$('#build').value,width=Number($('#width').value),lang=$('#language').value,route=$('#route').value,theme=$('#theme').value,embedded=true}={}){
  const auth=await import('./'+build+'auth.js');
  auth.createReviewSession('student');
  localStorage.setItem('common-v2-prefs',JSON.stringify({language:lang,theme,reduceMotion:false,pointer:true,dataSaver:false}));
  localStorage.setItem('common-v2-sponsorMotionPaused','false');
  localStorage.removeItem('common-v2-ad-config');
  frame.width=width;frame.style.width=width+'px';frame.height=width<768?844:960;
  await new Promise(resolve=>{frame.onload=resolve;frame.src='./'+build+'index.html?'+(embedded?'embed=1&':'')+'qa='+Date.now()+'#'+route});
  for(let i=0;i<80;i++){const d=frame.contentDocument;if(d?.querySelector(route==='auth'?'.entry-shell, .entry-sign-in':'#page')&&!d.querySelector('.loading-view'))break;await wait(50)}
  await wait(140);
  return frame.contentWindow;
}
function measure(){const d=frame.contentDocument,w=frame.contentWindow,visible=el=>{const r=el.getBoundingClientRect(),s=w.getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!el.closest('[inert],[aria-hidden=true]')};const ids=[...d.querySelectorAll('[id]')].map(e=>e.id);return{route:w.location.hash,width:w.innerWidth,theme:d.documentElement.dataset.theme,language:d.documentElement.dataset.language,scrollWidth:d.documentElement.scrollWidth,overflow:d.documentElement.scrollWidth>w.innerWidth+1,loaded:!!d.querySelector('#page,.entry-sign-in')&&!d.querySelector('.loading-view'),error:/This space couldn’t open|This page isn’t in the current collection/.test(d.body.innerText),media:d.querySelectorAll('video,iframe').length,duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),unnamedButtons:[...d.querySelectorAll('button')].filter(visible).filter(e=>!e.textContent.trim()&&!e.getAttribute('aria-label')&&!e.title).length,promotionControls:d.querySelectorAll('[data-carousel-prev],[data-carousel-next],[data-carousel-pause],[data-promo-prev],[data-promo-next],[data-promo-pause],.promo-position').length,hero:d.querySelector('h1')?.innerText,headOverflow:(()=>{const h=d.querySelector('.header-inner');return h?h.scrollWidth>h.clientWidth+1:false})()}}
async function benchmark(build){const rows=[];for(const width of [390,1440])for(const lang of ['en','te']){status.textContent='Benchmark '+(build?'baseline':'current')+' '+width+' '+lang;const w=await openPage({build,width,lang,route:'home'}),d=w.document;const deltas=[],tasks=[];let observer;try{observer=new w.PerformanceObserver(list=>tasks.push(...list.getEntries().map(e=>e.duration)));observer.observe({type:'longtask',buffered:false})}catch{}const start=w.performance.now();let last=0;await new Promise(resolve=>{function step(now){if(last)deltas.push(now-last);last=now;const elapsed=now-start;w.scrollTo({top:Math.min(d.documentElement.scrollHeight-w.innerHeight,elapsed*.35),behavior:'instant'});d.body.dispatchEvent(new w.PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:80+elapsed%300,clientY:150}));if(elapsed<2200)w.requestAnimationFrame(step);else resolve()}w.requestAnimationFrame(step)});observer?.disconnect();const sorted=[...deltas].sort((a,b)=>a-b);rows.push({width,lang,samples:deltas.length,frameMedianMs:+(sorted[Math.floor(sorted.length*.5)]||0).toFixed(2),frameP95Ms:+(sorted[Math.floor(sorted.length*.95)]||0).toFixed(2),framesOver50ms:deltas.filter(x=>x>50).length,longTasks:tasks.length,longTaskMs:+tasks.reduce((a,b)=>a+b,0).toFixed(1),domNodes:d.querySelectorAll('*').length,resources:w.performance.getEntriesByType('resource').length,...measure()});output.textContent=JSON.stringify(rows,null,2)}evidence[build?'baseline':'current']=rows;persist();status.textContent='Benchmark complete';output.textContent=JSON.stringify(evidence,null,2)}
$('#open').onclick=async()=>{await openPage();status.textContent='Ready'};
$('#measure').onclick=()=>output.textContent=JSON.stringify(measure(),null,2);
$('#baseline').onclick=()=>benchmark('__baseline/');$('#benchmark').onclick=()=>benchmark('');
$('#matrix').onclick=async()=>{evidence.layouts=[];for(const lang of ['en','te','te-en','hi','hi-en','te-Latn'])for(const width of [320,390,768,1024,1440,1920,2560])for(const route of ['home','tools','play','campus','creators','you','auth']){status.textContent='Layout '+lang+' '+width+' '+route;await openPage({lang,width,route});evidence.layouts.push(measure());persist();output.textContent=JSON.stringify({completed:evidence.layouts.length,failures:evidence.layouts.filter(r=>r.overflow||r.headOverflow||!r.loaded||r.error||r.media||r.duplicateIds.length||r.unnamedButtons||r.promotionControls)},null,2)}status.textContent='Layout matrix complete';output.textContent=JSON.stringify(evidence,null,2)};
$('#flows').onclick=async()=>{
 evidence.flows=[];
 const check=(name,pass,detail={})=>{evidence.flows.push({name,pass:!!pass,...detail});persist();output.textContent=JSON.stringify(evidence.flows,null,2)};
 const settle=async(test,limit=80)=>{for(let i=0;i<limit;i++){if(test())return true;await wait(35)}return false};
 const switchLanguage=async(w,lang)=>{w.document.querySelector('[data-language-menu]').click();w.document.querySelector('[data-language-choice="'+lang+'"]').click();return settle(()=>w.document.documentElement.dataset.language===lang&&!w.document.querySelector('#app-dialog').open)};
 status.textContent='Checking motion and language flows';
 try{
  let w=await openPage({width:1440,lang:'en',route:'home'}),d=w.document,track=d.querySelector('.sponsor-track');
  check('All repeated promotion controls are absent',measure().promotionControls===0);
  check('Featured strip exists with no slide counters',!!track&&d.querySelectorAll('.promo-position').length===0);
  const before=track?.getAnimations()[0]?.currentTime;await settle(()=>Number(track?.getAnimations()[0]?.currentTime)>Number(before),120);const after=track?.getAnimations()[0]?.currentTime;
  check('Featured cards move automatically',Number.isFinite(before)&&after>before,{before,after});
  d.querySelector('[data-display-menu]').click();d.querySelector('[data-display-setting="reduceMotion"]').click();d.querySelector('[data-close-modal]').click();
  check('Global motion off cancels the featured animation',d.documentElement.dataset.reduceMotion==='true'&&track.getAnimations().length===0);
  check('Stopped strip keeps original links and hides duplicate links',[...track.querySelectorAll('[data-loop-copy]')].every(e=>e.hidden));
  d.querySelector('[data-display-menu]').click();d.querySelector('[data-display-setting="reduceMotion"]').click();d.querySelector('[data-close-modal]').click();await wait(100);
  check('Global motion on resumes the featured strip',track.getAnimations().length===1);
  track.querySelector('a').focus();await wait(50);d.querySelector('#home-search').focus();
  check('Keyboard interaction keeps the moving strip stable',track.getAnimations().length===0);
  check('Focused links keep the full strip available',track.querySelectorAll('[data-loop-copy]:not([hidden])').length>0);
  w=await openPage({width:390,lang:'en',route:'tool/scientific'});d=w.document;
  const input=d.querySelector('#sc-expression');input.value='sin(30)+2^3';input.dispatchEvent(new w.Event('input',{bubbles:true}));d.querySelector('[data-sc-key="equals"]').click();
  check('Scientific calculation still gives 8.5',d.querySelector('#sc-answer').textContent==='8.5');
  for(const lang of ['te','te-en','hi','hi-en','te-Latn','en']){
   await switchLanguage(w,lang);check('Language '+lang+' preserves expression and result',input.value==='sin(30)+2^3'&&d.querySelector('#sc-answer').textContent==='8.5'&&d.documentElement.dataset.language===lang,{expression:input.value,answer:d.querySelector('#sc-answer').textContent});
  }
  d.querySelector('[data-sc-mode="statistics"]').click();
  check('Calculator tabs remain interactive after language switching',!d.querySelector('#sc-panel-statistics').hidden);
  w=await openPage({width:390,lang:'en',route:'tool/daily-plan'});d=w.document;
  d.querySelector('#t-task-text').value='Save';d.querySelector('#t-task-form').requestSubmit();
  const taskBox=[...d.querySelectorAll('[data-task-toggle]')].at(-1),taskId=taskBox.dataset.taskToggle;
  taskBox.checked=true;taskBox.dispatchEvent(new w.Event('change',{bubbles:true}));
  for(const lang of ['te','te-en','hi','hi-en','te-Latn','en']){
   await switchLanguage(w,lang);const counter=d.querySelector('#t-task-count'),params=JSON.parse(counter.dataset.i18nParams||'{}');
   check('Task state and private text survive '+lang,counter.textContent===languageAPI.t('tools.taskProgress',params,lang)&&d.querySelector('[data-task-toggle="'+taskId+'"]').checked&&d.querySelector('[data-task-toggle="'+taskId+'"]').nextElementSibling.textContent==='Save');
  }
  d.querySelector('[data-task-delete="'+taskId+'"]').click();
  w=await openPage({width:390,lang:'en',route:'game/tictactoe'});d=w.document;
  for(const move of [0,3,1,4,2])d.querySelector('[data-xo-cell="'+move+'"]').click();
  for(const lang of ['te','te-en','hi','hi-en','te-Latn','en']){
   await switchLanguage(w,lang);check('Game winner and board survive '+lang,d.querySelector('.arc-game-status').textContent===languageAPI.t('games.roundWinner',{player:'X'},lang)&&[...d.querySelectorAll('[data-xo-cell]')].filter(e=>e.textContent.trim()).length===5);
  }
  d.querySelector('[data-game-action="new-round"]').click();check('New round works after six language switches',d.querySelector('[data-i18n="games.round"]').textContent===languageAPI.t('games.round',{number:2},'en'));
  w=await openPage({width:390,lang:'en',route:'home'});d=w.document;w.scrollTo({top:520,behavior:'instant'});await wait(80);const oldY=w.scrollY;
  d.querySelector('[data-open-tool="scientific"]').click();await settle(()=>w.location.hash==='#tool/scientific'&&d.querySelector('#sc-expression'));
  w.history.back();await settle(()=>w.location.hash==='#home'&&d.querySelector('#home-search'));await wait(150);
  check('Browser Back restores the previous page and position',w.location.hash==='#home'&&Math.abs(w.scrollY-oldY)<8,{expected:oldY,actual:w.scrollY});
  d.querySelector('#page [data-nav="creators"]').click();await settle(()=>w.location.hash==='#creators'&&!d.querySelector('.loading-view'));
  check('Creators use outbound links without embedded players',d.querySelectorAll('iframe,video').length===0&&[...d.querySelectorAll('#page a[target="_blank"]')].every(a=>a.protocol==='https:'));
  d.querySelector('[data-account]').click();d.querySelector('[data-logout]').click();await settle(()=>!!d.querySelector('.entry-sign-in'));
  check('Sign out returns to the entry screen with a native cursor',!!d.querySelector('.entry-sign-in')&&!d.documentElement.classList.contains('custom-cursor'));
  check('Motion setting remains available before sign in',!!d.querySelector('[data-display-menu]'));
  for(const role of ['vendor','team','owner','student']){
   d.querySelector('#entry-review summary').click();d.querySelector('[data-entry-review="'+role+'"]').click();const expected=role==='student'?'home':role;
   await settle(()=>w.location.hash==='#'+expected&&!d.querySelector('.loading-view'));
   check('Local '+role+' account opens its own portal',w.location.hash==='#'+expected,{route:w.location.hash});
   d.querySelector('[data-account]').click();d.querySelector('[data-logout]').click();await settle(()=>!!d.querySelector('.entry-sign-in'));
  }
  w=await openPage({width:1440,lang:'te',route:'home'});d=w.document;
  w.localStorage.setItem('common-v2-ad-config',JSON.stringify({enabled:false}));w.dispatchEvent(new w.CustomEvent('common-ad-config'));
  check('Disabled promotions leave no visible boxes',d.querySelectorAll('.sponsor-band,.promo-block,.side-rail').length===0&&d.querySelector('.site-grid').classList.contains('no-rails'));
  w.localStorage.removeItem('common-v2-ad-config');w.dispatchEvent(new w.CustomEvent('common-ad-config'));
  check('Re-enabled promotions recover without a page reload',!!d.querySelector('.sponsor-band')&&d.querySelectorAll('.promo-block').length>0);
  localStorage.removeItem('common-v5-consent');
  w=await openPage({width:390,lang:'en',route:'home',embedded:false});d=w.document;
  await settle(()=>!!d.querySelector('#common-cookie-banner'),180);
  for(const lang of ['hi','te','en']){
   await switchLanguage(w,lang);await languageAPI.prepareLocale(lang,['shell']);
   const banner=d.querySelector('#common-cookie-banner');
   check('Existing privacy banner follows '+lang,banner?.querySelector('h2').textContent===languageAPI.translate('Your privacy choices',lang,'legal')&&banner.getAttribute('aria-label')===languageAPI.translate('Cookie and storage choices',lang,'legal'));
  }
  d.querySelector('[data-trust-reject]').click();check('Privacy choice buttons remain functional',!d.querySelector('#common-cookie-banner'));
  status.textContent='Flow checks complete · '+evidence.flows.filter(x=>x.pass).length+'/'+evidence.flows.length;
 }catch(error){check('Unexpected flow exception',false,{error:String(error),stack:error.stack});status.textContent='Flow checks stopped with an error'}
 persist();output.textContent=JSON.stringify(evidence.flows,null,2);
};

$('#i18n').onclick=async()=>{status.textContent='Checking language integrity';evidence.i18n=await runI18nBrowserChecks(languageAPI);persist();output.textContent=JSON.stringify(evidence.i18n,null,2);status.textContent=evidence.i18n.pass?'Language integrity passed':'Language integrity has failures'};
