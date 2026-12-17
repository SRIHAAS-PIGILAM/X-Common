import {avatarMarkup,profileFor} from './avatar.js';
import {icon} from './icons.js';
import {renderFooter} from './footer.js';
import {toolCatalog} from './tools-data.js';
import {gameCatalog} from './games-data.js';
import {safeURL,notify,unreadCount,openNotifications,relatedDiscovery,configureNotificationStorage} from './experience.js';
import {storageKey,readStored,claimLegacySpace} from './local-space.js';
import {getAdConfig,getSlot,getSlotCreatives,selectFeatured,planRails} from './ad-config.js';
import {mountPromotionRotators,countPromotion,clearPromotionMetrics} from './promotion-rotation.js';
import {languages,validLanguage,translate,translateDOM,prepareLocale,applyLanguageMetadata,localizeHTML,t as message} from './i18n.js';
import {mountFeaturedMotion} from './featured-motion.js';
import {readSession,createSession,clearSession,homeForRole,routeAllowed,renderAuth as authView,mountAuth} from './auth.js';
import {initTrust,openCookiePreferences,checkAdSupport,readConsent,saveConsent} from './trust.js';

const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>[...root.querySelectorAll(q)];
const params=new URLSearchParams(location.search);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{const raw=readStored(localStorage,key,readSession());if(raw===null)return fallback;const value=JSON.parse(raw);if(Array.isArray(fallback)){if(!Array.isArray(value))return fallback;if(['saved','activity'].includes(key))return value.filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&typeof x.type==='string'&&typeof x.title==='string');if(['personal-goals','campus-drafts','report-drafts','tasks'].includes(key))return value.filter(x=>x&&typeof x==='object'&&typeof x.id==='string');return value;}if(fallback!==null&&typeof fallback==='object')return value&&typeof value==='object'&&!Array.isArray(value)?{...fallback,...value}:fallback;if(typeof fallback==='number')return typeof value==='number'&&Number.isFinite(value)?value:fallback;if(fallback!==null&&typeof value!==typeof fallback)return fallback;return value}catch{return fallback}};
const save=(key,value)=>{try{if(key==='profile'&&(!authSession||!readSession()))return false;if(key==='profile'&&authSession){
 const session=readSession();
 if(!session||session.role!==authSession.role||session.profile.email!==authSession.profile.email)return false;
 const profile={name:value.name,avatarId:value.avatarId||''};
 const keyName=storageKey(key,session),before=localStorage.getItem(keyName);
 localStorage.setItem(keyName,JSON.stringify(profile));
 try{authSession=createSession(session.role,{...session.profile,name:value.name});state.session=authSession;scheduleSessionExpiry()}
 catch(error){if(before===null)localStorage.removeItem(keyName);else localStorage.setItem(keyName,before);throw error}
 return true;
}localStorage.setItem(storageKey(key,readSession()),JSON.stringify(value));if(key==='focus-state')scheduleFocus();return true}catch{toast('Your browser could not save this change.');return false}};
configureNotificationStorage({read,save});
document.addEventListener('error',event=>{
 if(event.target.matches?.('img.portrait-img'))event.target.remove();
},true);
const forcedAccess=null; // URL parameters never create a session.
const motionQuery=matchMedia('(prefers-reduced-motion:reduce)'),pointerQuery=matchMedia('(hover:hover) and (pointer:fine) and (min-width:861px)');
const prefsDefault={language:'en',theme:'light',reduceMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,pointer:true,dataSaver:!!navigator.connection?.saveData};
let authSession=readSession(),entryReturn='',focusNotifyTimer=null;
try{claimLegacySpace(localStorage,authSession)}catch{}
const state={access:authSession?'member':'guest',role:authSession?.role||null,session:authSession,campus:authSession?.profile?.campus||read('campus','SRM AP'),profile:profileFor(authSession,read),plan:read('plan','free'),prefs:{...prefsDefault,...read('prefs',{})}};
if(!['guest','member','verified'].includes(state.access))state.access='guest';
if(!['SRM AP','VIT AP','Another campus'].includes(state.campus))state.campus='SRM AP';
if(typeof state.profile.name!=='string')state.profile.name='Student';
state.prefs.language=validLanguage(state.prefs.language);
if(!['light','dark','system'].includes(state.prefs.theme))state.prefs.theme='light';
if(['light','dark'].includes(params.get('theme')))state.prefs.theme=params.get('theme');
for(const key of ['reduceMotion','pointer','dataSaver'])if(typeof state.prefs[key]!=='boolean')state.prefs[key]=prefsDefault[key];
const rank={guest:0,member:1,verified:2};
const can=level=>level==='guest'||!!readSession()&&(rank[state.access]||0)>=(rank[level]||0);
const brand=()=>'<span class="brand-mark" aria-hidden="true"></span><span>common</span>';
let route='home',routeId='',moduleCleanup=null,carouselCleanup=null,promotionCleanup=null,renderToken=0,gateIntent=null,lastFocus=null;
let previousScroll=0,chromeCleanup=null,browseCampus=state.campus,adViewMode='public',adScheduleTimer=null;
const campusDomains={'srmap.edu.in':'SRM AP','vitapstudent.ac.in':'VIT AP'};
const campusFromEmail=email=>campusDomains[String(email).trim().toLowerCase().split('@')[1]]||null;
const viewHistory=new Map();let entryKey='',handledURL='',entryDepth=0;
const newEntry=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
function rememberView(){if(!entryKey)return;const rememberFields=['home','tools','play','creators','education'].includes(route)||(route==='tool'&&(toolCatalog.find(t=>t.id===routeId)?.category==='Calculate'||['word-count','text-case','random-picker'].includes(routeId)));const fields=!rememberFields?[]:$$('#page input:not([type=file]):not([type=password]),#page textarea,#page select').filter(x=>x.id).map(x=>({id:x.id,value:x.value,checked:x.checked}));const f=document.activeElement;
 const focus=f?.closest('#page')&&f.matches('button,a,input,select,textarea')?$$('#page :is(button,a,input,select,textarea)').indexOf(f):-1;
 viewHistory.set(entryKey,{y:scrollY,fields,focus});if(viewHistory.size>40)viewHistory.delete(viewHistory.keys().next().value)}
function restoreFields(snapshot){if(!snapshot)return;for(const f of snapshot.fields||[]){const el=document.getElementById(f.id);if(!el)continue;el.value=f.value;if(typeof f.checked==='boolean')el.checked=f.checked;if(el.type==='search'||el.tagName==='TEXTAREA')el.dispatchEvent(new Event('input',{bubbles:true}));else if(route==='tool'||el.tagName==='SELECT')el.dispatchEvent(new Event('change',{bubbles:true}));}}
function travel(){if(handledURL===location.href&&history.state?.commonEntry===entryKey)return;rememberView();entryKey=history.state?.commonEntry||newEntry();entryDepth=Number.isInteger(history.state?.commonDepth)?history.state.commonDepth:0;history.replaceState({...history.state,commonEntry:entryKey,commonDepth:entryDepth},'',location.href);handledURL=location.href;render(false,viewHistory.get(entryKey));}
const alias={login:'auth',scientific:'tool/scientific',percentage:'tool/percentage',attendance:'tool/attendance',grades:'tool/grades',game:'game/tictactoe',pdf:'tool/merge-pdf',focus:'tool/focus'};
function parseRoute(){let path=location.hash.slice(1)||params.get('screen')||'home';try{path=decodeURIComponent(path)}catch{path='home'}if(path==='page'||path==='main')path='home';path=alias[path]||path;const bits=path.split('/');return {route:bits[0],id:bits.slice(1).join('/')}}
function currentPath(){return route+(routeId?'/'+routeId:'')}
function navigate(path){if(route==='auth'&&path!=='auth'&&gateIntent?.stage==='auth')gateIntent=null;closeModal();closeNav();rememberView();if(location.hash.slice(1)===path){window.scrollTo({top:0,behavior:state.prefs.reduceMotion?'instant':'smooth'});return}entryKey=newEntry();entryDepth++;history.pushState({commonEntry:entryKey,commonDepth:entryDepth},'',location.pathname+location.search+'#'+path);handledURL=location.href;return render()}
function toast(message){const box=$('#toast');box.textContent=translate(message,state.prefs.language);box.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>box.classList.remove('show'),3600)}
function applyPrefs(){
 const p=state.prefs,theme=p.theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):p.theme;
 document.documentElement.dataset.theme=theme;document.documentElement.dataset.reduceMotion=String(p.reduceMotion||motionQuery.matches);document.documentElement.dataset.pointer=String(p.pointer);document.documentElement.dataset.dataSaver=String(p.dataSaver);applyLanguageMetadata(p.language);
 $$('[data-theme-toggle]').forEach(b=>{b.innerHTML=icon(theme==='dark'?'sun':'moon');b.setAttribute('aria-label',translate('Switch to '+(theme==='dark'?'light':'dark')+' theme',p.language))});
 $$('.common-footer [data-theme-cycle]').forEach(b=>b.textContent=translate('Theme: '+p.theme,p.language));
 $$('[data-motion-toggle]').forEach(b=>b.textContent=translate(p.reduceMotion?'Enable subtle motion':'Reduce motion',p.language));
 $$('[data-language-menu] .language-short').forEach(el=>el.textContent=languages.find(x=>x.id===p.language).short);
 $$('[data-display-setting]').forEach(b=>{const key=b.dataset.displaySetting,value=key==='reduceMotion'?!p.reduceMotion:key==='darkTheme'?theme==='dark':p[key];b.setAttribute('aria-checked',String(value));if(key==='reduceMotion'){b.disabled=motionQuery.matches;b.setAttribute('aria-checked',String(value&&!motionQuery.matches))}});
}
let preferenceRequest=0;
async function setPrefs(patch){
 const explicitLanguage=Object.hasOwn(patch,'language'),request=explicitLanguage?++preferenceRequest:preferenceRequest;
 const languageChanged=explicitLanguage&&validLanguage(patch.language)!==state.prefs.language;
 if(explicitLanguage){
  patch.language=validLanguage(patch.language);
  try{
   let preparedRoute;
   do{preparedRoute=route;await prepareLocale(patch.language,localeSections(preparedRoute));if(request!==preferenceRequest){applyLanguageMetadata(state.prefs.language);return}}while(route!==preparedRoute);
  }catch{if(request!==preferenceRequest)return;applyLanguageMetadata(state.prefs.language);toast('This language could not load. Please try again.');return}
 }
 const motionResume=patch.reduceMotion===false;
 state.prefs={...state.prefs,...patch};save('prefs',state.prefs);applyPrefs();
 if(languageChanged){translateDOM($('#app'),state.prefs.language,route);translateDOM($('#app-dialog'),state.prefs.language,route);translateDOM($('#common-cookie-banner'),state.prefs.language,'legal');translateDOM($('#common-ad-support'),state.prefs.language,'legal');window.dispatchEvent(new CustomEvent('common-language',{detail:{language:state.prefs.language}}))}
 window.dispatchEvent(new CustomEvent('common-preferences',{detail:{motionResume}}));
}

applyPrefs();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(state.prefs.theme==='system')applyPrefs()});
motionQuery.addEventListener('change',()=>{applyPrefs();window.dispatchEvent(new CustomEvent('common-preferences'))});
const localized=value=>localizeHTML(value,state.prefs.language,route);
function modal(title,html,onMount){const d=$('#app-dialog');if(!d.open)lastFocus=document.activeElement;if(d.open)d.close();d.innerHTML=localized(`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button" aria-label="Close dialog" data-close-modal>${icon('close')}</button></div><div class="dialog-body">${html}</div>`);hidePointer();d.showModal();d.scrollTop=0;syncOverlay();onMount?.(d);translateDOM(d,state.prefs.language,route);return d}
function closeModal(){if(gateIntent?.stage==='prompt')gateIntent=null;const d=$('#app-dialog');if(d.open){d.close();syncOverlay();hidePointer();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})}}
$('#app-dialog').addEventListener('click',e=>{if(e.target===$('#app-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
function requireAccess(level,onAllowed,label='this feature'){if(can(level)){onAllowed?.();return true}if(level==='verified'){modal('College verification',`<div class="auth-callout"><strong>${esc(label)}</strong><p>Verified campus access is not available yet.</p></div><button class="button secondary full" data-close-modal>Close</button>`);return false}gateIntent={level,onAllowed,label,origin:currentPath(),stage:'prompt'};modal('Your COMMON account',`<div class="auth-callout"><strong>${esc(label)}</strong><p>Sign in to continue.</p></div><button class="button lime full" data-nav="auth">Continue to sign in</button><button class="button ghost full" data-close-modal>Go back</button>`);return false}
function toggleSaved(type,id,title){let items=read('saved',[]);const exists=items.some(x=>x.type===type&&x.id===id);items=exists?items.filter(x=>!(x.type===type&&x.id===id)):[{type,id,title,date:new Date().toISOString()},...items].slice(0,100);save('saved',items);return !exists}
const isSaved=(type,id)=>read('saved',[]).some(x=>x.type===type&&x.id===id);
function record(type,id,title){const items=read('activity',[]).filter(x=>!(x.type===type&&x.id===id));save('activity',[{type,id,title,date:new Date().toISOString()},...items].slice(0,30))}

function adPage(){return {roadmap:'education'}[route]||route}
function adPrefix(){return {home:'HOME',tools:'TOOLS',tool:'TOOL',play:'PLAY',game:'GAME',campus:'CAMPUS',education:'EDU',roadmap:'EDU',creators:'CREATORS',you:'SPACE'}[route]||'HOME'}
function slotId(device,position,index=1){return adPrefix()+'-'+device+'-'+position+'-'+String(index).padStart(2,'0')}
function publicSlot(id){
 if(!['home','tools','tool','play','game','campus','education','roadmap','creators','you'].includes(route)||(route==='you'&&['preferences','settings','drafts','saved'].includes(routeId))||adViewMode==='private'||route==='tool'&&['daily-plan','notes'].includes(routeId))return null;
 const c=getSlot(id);if(!c||c.source==='google'||!c.title?.trim()||!c.url)return null;
 return !c.campus||c.campus==='All campuses'||c.campus===(route==='campus'?browseCampus:state.campus)?c:null;
}
function adColor(color){return {lime:'',green:'',lilac:'violet',violet:'violet',coral:'rose',rose:'rose',ink:'ink'}[color]||''}
function adLabel(c){return c.source==='house'?'COMMON':c.source==='affiliate'?'Affiliate link':'Sponsored'}
function adAction(c){const route=(c.url||'').split('/')[0];return {'#tools':'Explore tools','#play':'Find a game','#education':'Find a roadmap','#creators':'Discover creators','#campus':'Explore campus','#about':'Meet PSY'}[route]||'View offer'}
function adImage(c){return c.image?`<img class="ad-creative-image" src="${esc(c.image)}" alt="" loading="lazy" decoding="async">`:''}
function promotionLink(c){const internal=(c.url||'').startsWith('#');return `href="${esc(c.url)}" ${internal?`data-nav="${esc(c.url.slice(1))}"`:`target="_blank" rel="noopener noreferrer${c.source==='house'?'':' sponsored'}"`}`}
function sponsorCard(c,id,duplicate=false){return `<a class="sponsor-card ${adColor(c.color)} ${c.image?'has-ad-image':''}" ${promotionLink(c)} data-track-slot="${esc(id)}" data-track-creative="primary" ${duplicate?'tabindex="-1" aria-hidden="true" data-loop-copy':''}>${adImage(c)}${c.source==='house'?'':`<span class="partner">${adLabel(c)}</span>`}<strong ${c.source!=='house'?'data-no-translate':''}>${esc(c.title)}</strong>${c.body?`<span class="ad-bottom" ${c.source!=='house'?'data-no-translate':''}>${esc(c.body)}</span>`:''}<span class="ad-art" aria-hidden="true">${c.color==='ink'?'▤':c.color==='coral'?'♫':'✳'}</span></a>`}

function featuredSlots(){
 const device=innerWidth<=1023?'M':'D';
 return selectFeatured([1,2,3].map(i=>{const id=slotId(device,'TOP',i);return {id,c:publicSlot(id)}}));
}
function sponsorBand(){
 const items=featuredSlots();
 if(!items.length)return '<div class="sponsor-band-mount"></div>';
 const multiple=items.length>1;
 return `<div class="sponsor-band-mount"><section class="sponsor-band ${multiple?'':'sponsor-single'}" aria-label="Featured links" data-ad-count="${items.length}"><div class="sponsor-viewport" aria-label="Featured links"><div class="sponsor-track">${items.map(x=>sponsorCard(x.c,x.id)).join('')}${multiple?items.map(x=>sponsorCard(x.c,x.id,true)).join(''):''}</div></div></section></div>`;
}
function slotMarkup(id,layout='inline',planned=null){
 const c=publicSlot(id);if(!c)return '';
 const creatives=planned||getSlotCreatives(id);
 if(!creatives.length)return '';
 return `<aside class="promo-block promo-${layout}" data-promo-rotator ${layout==='rail'&&c.source==='house'?'data-i18n-context="rail"':''} data-ad-source="${esc(c.source)}" data-slot-id="${esc(id)}" data-interval="${c.rotationSeconds||12}" aria-label="${c.source==='house'?'COMMON highlights':adLabel(c)}"><div class="promo-window">${creatives.map((creative,index)=>`<div class="promo-slide ${index===0?'is-active':''} ${adColor(creative.color)}" data-creative="${esc(creative.creativeId)}" ${index?'inert aria-hidden="true"':'aria-hidden="false"'}><a class="promo-link ${creative.image?'has-ad-image':''}" ${promotionLink(creative)} data-promo-destination data-creative="${esc(creative.creativeId)}" ${index?'tabindex="-1"':''}>${adImage(creative)}<span class="promo-symbol" aria-hidden="true">✳</span><div class="promo-copy">${creative.source==='house'?'':`<span class="promo-label">${adLabel(creative)}</span>`}<strong ${creative.source!=='house'?'data-no-translate':''}>${esc(creative.title)}</strong>${creative.body&&(layout!=='rail'||creative.source!=='house')?`<span class="promo-body" ${creative.source!=='house'?'data-no-translate':''}>${esc(creative.body)}</span>`:''}</div><span class="promo-cta">${adAction(creative)}</span></a></div>`).join('')}</div></aside>`;
}
function sponsor(kind='inline'){if(['plan','auth','owner','team','vendor','workspace','about','partner','adstudio','legal','blocked'].includes(route))return '';const position=['tool','game'].includes(route)?'BOTTOM':'MID';const id=/^[A-Z]+-[DM]-[A-Z]+-\d{2}$/.test(kind)?kind:slotId(innerWidth<=1023?'M':'D',position,kind==='banner'&&['play','education','roadmap','you'].includes(route)?2:1);return `<div class="ad-mount" data-ad-base="${esc(id)}">${slotMarkup(id)}</div>`}
function railMarkup(){
 if(innerWidth<1320)return {left:'',right:''};
 const rows=position=>[1,2,3,4].flatMap(i=>{
  const id=slotId('D',position,i);
  return publicSlot(id)?[{id,items:getSlotCreatives(id)}]:[];
 });
 const plan=planRails(rows('L'),rows('R'),featuredSlots());
 function rail(side){
  const units=plan[side].map(({id,items})=>slotMarkup(id,'rail',items)).filter(Boolean);
  return units.length?`<aside class="side-rail rail-${side}" aria-label="${side==='left'?'Left':'Right'} promotions"><div class="rail-stack">${units.map(html=>`<div class="rail-unit">${html}</div>`).join('')}</div></aside>`:'';
 }
 return {left:rail('left'),right:rail('right')};
}
function openAdSlot(id){const c=publicSlot(id);if(!c)return;if(c.url.startsWith('#'))navigate(c.url.slice(1));else if(safeURL(c.url))window.open(c.url,'_blank','noopener,noreferrer')}
function initPromotions(){promotionCleanup?.();promotionCleanup=mountPromotionRotators({getPrefs:()=>state.prefs,getConsent:readConsent,icon,viewId:entryKey})}

function homeCreatorSection(){return `<section class="home-discovery"><div><span class="eyebrow">Good things, waiting to be found.</span><h2>Your next<br>favourite corner.</h2><p>Channels worth your time. Courses for your next move. Music for the in-between.</p><a class="button" href="#creators" data-nav="creators">Meet your next favourite</a></div><div class="discovery-art"><a href="#creators/youtube" data-nav="creators/youtube">${icon('youtube')}Channels</a><a href="#creators/music" data-nav="creators/music">${icon('music')}Music</a><a href="#education" data-nav="education">${icon('book')}Learn</a><a href="#creators" data-nav="creators">${icon('sparkles')}Discover</a></div></section>`}
function publishedContent(){const now=Date.now();const rows=read('studio-content',[]).filter(x=>x&&typeof x.title==='string'&&x.status==='Published'&&(!x.page?(route==='home'||route==='education'):x.page===route)&&(!x.campus||x.campus==='All campuses'||x.campus===(route==='campus'?browseCampus:state.campus))&&(!(x.scheduledAt||x.schedule)||Date.parse(x.scheduledAt||x.schedule)<=now)).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).slice(0,8);if(!rows.length)return '';return `<section class="section"><div class="section-heading"><h2>On our radar.</h2></div><div class="published-grid">${rows.map(x=>{const u=safeURL(x.url);return `<article class="published-card" data-no-translate><span class="badge">${esc(typeof x.type==='string'?x.type:'Update')}</span><h3>${esc(x.title)}</h3><p>${esc(typeof x.summary==='string'?x.summary:'')}</p>${u?`<a class="button secondary small" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Explore ${icon('arrowUp')}</a>`:''}</article>`}).join('')}</div></section>`}

function initCarousel(){carouselCleanup?.();carouselCleanup=mountFeaturedMotion({getPrefs:()=>state.prefs})}
const destinations=[['home','Home'],['tools','Tools'],['play','Play'],['campus','Campus'],['education','Education'],['creators','Creators'],['you','My space']];
function activeTab(){if(['tool','plan'].includes(route))return 'tools';if(route==='game')return'play';if(route==='roadmap')return'education';return route}
const navMenus={
 creators:{title:'Find your next favourite.',note:'Good ideas. Good people.',icon:'sparkles',items:[['creators','Creator discovery','Channels, courses and little discoveries.','sparkles'],['creators/saved','Saved discoveries','Build your own collection.','pin'],['about','Meet the founder','PSY.','user'],['partner','Partner with us','Bring something useful to campus.','briefcase']]},
 tools:{title:'Your everyday kit.',note:'A little less busywork.',icon:'tools',items:[['tools/Calculate','Calculators','Numbers, sorted.','calculator'],['tools/Files','Files & PDF','From scans to submissions.','pdf'],['tools/Images','Image studio','A quick finishing touch.','image'],['tools/Plan','Plan your day','Make room for what matters.','calendar'],['tools/More','Little helpers','Useful in unexpected ways.','sparkles']]},
 play:{title:'Make room for play.',note:'A good little break.',icon:'play',items:[['play','The arcade','Find your five-minute reset.','play'],['game/imposter','Imposter','One phone. Everyone in.','user'],['game/2048','2048','One more move.','grid'],['game/snake','Snake','A familiar favourite.','bolt']]},
 campus:{title:'A little closer.',note:'Your people. Your place.',icon:'campus',items:[['campus','Around campus','Events, clubs and the good stuff.','campus'],['campus/community','Your community','Conversations closer to home.','message'],['premium','Explore campuses','A little further, with Premium.','globe']]},
 education:{title:'Your next chapter.',note:'Start with one small step.',icon:'book',items:[['education','All roadmaps','Find your direction.','compass'],['roadmap/placement','Career preparation','From practice to opportunity.','briefcase'],['roadmap/design','Design & creativity','Ideas into things.','sparkles'],['roadmap/data','Data & analysis','Make sense of the numbers.','grid']]},
 you:{title:'Make it yours.',note:'A familiar place to return to.',icon:'user',items:[['you','My space','Your saved things and progress.','user'],['plan','Today’s plan','Keep the next step close.','calendar'],['tool/focus','Focus timer','One thing at a time.','timer'],['you/preferences','Preferences','Your comfort. Your pace.','settings']]}
};
function visibleDestinations(){return destinations.map(([id,title])=>id==='you'&&state.role&&state.role!=='student'?[homeForRole(state.role),'My portal']:[id,title])}
function languageControl(extra=''){const language=languages.find(x=>x.id===state.prefs.language)||languages[0];return `<button class="language-control ${extra}" data-language-menu aria-label="Choose your language" title="Language"><span class="language-short" translate="no">${language.short}</span></button>`}
function openLanguage(){modal('Choose your language',`<div class="language-options">${languages.map(language=>`<button data-language-choice="${language.id}" class="language-option ${language.id===state.prefs.language?'is-selected':''}" aria-pressed="${language.id===state.prefs.language}"><span translate="no" lang="${language.htmlLang}"><strong>${language.native}</strong><small>${language.label}</small><span class="language-example">${language.example}</span></span>${icon(language.id===state.prefs.language?'checkSquare':'globe')}</button>`).join('')}</div>`)}
function displayControl(){return `<button class="icon-button display-launch" data-display-menu aria-label="Display & motion" title="Display & motion">${icon('settings')}<span class="display-label">Motion</span></button>`}
function openDisplay(){modal('Display & motion',`<div class="display-options">${[['darkTheme','Dark theme','Use a darker colour palette.'],['reduceMotion','Animations',motionQuery.matches?'Your device’s reduced-motion setting is on.':'Moving promotions and gentle effects.'],['dataSaver','Data saver','Fewer effects and no automatic promotion motion.'],['pointer','Pointer accent','A dot and ring on devices with a mouse.']].map(([key,label,note])=>`<div class="display-option"><div><strong id="display-${key}">${label}</strong><small>${note}</small></div><button class="display-switch" role="switch" aria-labelledby="display-${key}" data-display-setting="${key}" aria-checked="${key==='reduceMotion'?!state.prefs.reduceMotion&&!motionQuery.matches:key==='darkTheme'?document.documentElement.dataset.theme==='dark':state.prefs[key]}" ${key==='reduceMotion'&&motionQuery.matches?'disabled':''}></button></div>`).join('')}</div>`)}
function buddyMarkup(){const day=Math.floor((Date.now()+19800000)/86400000),index=day%4;return `<button class="common-buddy" data-buddy="${index}" aria-label="Greet your COMMON companion" title="Your daily companion"><span class="buddy-sprite buddy-${index}" aria-hidden="true"></span></button>`}
function cycleBuddy(button){const index=(Number(button.dataset.buddy)+1)%4;button.dataset.buddy=String(index);const sprite=button.querySelector('.buddy-sprite');sprite.className='buddy-sprite buddy-'+index;button.classList.remove('buddy-wave');requestAnimationFrame(()=>button.classList.add('buddy-wave'));clearTimeout(cycleBuddy.timer);cycleBuddy.timer=setTimeout(()=>button.classList.remove('buddy-wave'),600)}
function localeSections(page){return ['tools','tool','plan','play','game','home'].includes(page)?['features']:['campus','education','roadmap','you'].includes(page)?['community','features']:['creators','about','partner','vendor','owner','team','adstudio'].includes(page)?['discovery','community']:['shell']}
function ensureLocales(){return prepareLocale(state.prefs.language,localeSections(route))}
function header(){const a=activeTab();return `<header class="site-header" id="site-header"><div class="header-inner"><a class="brand" href="#home" data-nav="home" aria-label="Common home">${brand()}</a>${buddyMarkup()}<nav class="desktop-nav" aria-label="Main navigation">${visibleDestinations().map(([id,title])=>{const menu=navMenus[id];return `<div class="nav-item ${a===id?'active':''}" ${menu?`data-nav-item="${id}"`:''}><a href="#${id}" data-nav="${id}" class="nav-link ${a===id?'active':''}" ${a===id?'aria-current="page"':''}>${title}</a>${menu?`<button class="nav-caret" data-menu-toggle="${id}" aria-label="Open ${title} menu" aria-expanded="false" aria-controls="menu-${id}">${icon('down')}</button><div class="nav-panel" id="menu-${id}" hidden><div class="nav-panel-feature"><span class="nav-feature-icon">${icon(menu.icon)}</span><h2>${menu.title}</h2><p>${menu.note}</p><a href="#${id}" data-nav="${id}">Explore ${title.toLowerCase()} ${icon('arrow')}</a><span class="nav-feature-art" aria-hidden="true">✳</span></div><div class="nav-panel-links">${menu.items.map(([path,label,note,ic])=>`<button ${path==='premium'?'data-premium':path.startsWith('game/')?`data-menu-game="${path.slice(5)}"`:`data-nav="${path}"`}><span class="nav-menu-icon">${icon(ic)}</span><span><strong>${label}</strong><small>${note}</small></span>${icon('chevron')}</button>`).join('')}</div></div>`:''}</div>`}).join('')}</nav><div class="header-actions">${languageControl()}${displayControl()}${state.role==='student'?`<span class="home-campus" title="Your home campus">${icon('campus')}<span>${esc(state.campus)}</span></span>`:''}<button class="icon-button search-launch" data-search aria-label="Search everything">${icon('search')}</button><button class="icon-button notification-launch" data-notifications aria-label="Open notifications">${icon('bell')}<span class="notification-dot" ${unreadCount()?'':'hidden'}>${unreadCount()||''}</span></button><button class="icon-button theme-toggle" data-theme-toggle aria-label="Switch theme">${icon('moon')}</button><button class="icon-button account-button" data-account aria-label="${authSession?'Account and sign out':'Open sign in'}">${can('member')?avatarMarkup(state.profile,esc):icon('user')}</button><button class="icon-button mobile-menu-toggle" data-mobile-menu aria-label="Open navigation">${icon('menu')}</button></div></div><div class="scroll-progress" aria-hidden="true"><span></span></div></header>`}
function closeNav(){clearTimeout(closeNav.timer);clearTimeout(showNav.timer);if(!$('.nav-item.open'))return;$$('.nav-panel').forEach(p=>p.hidden=true);$$('[data-menu-toggle]').forEach(b=>b.setAttribute('aria-expanded','false'));$$('.nav-item.open').forEach(x=>x.classList.remove('open'));syncOverlay()}
function showNav(id){closeNav();const p=$('#menu-'+id),b=$(`[data-menu-toggle="${id}"]`);if(p){p.hidden=false;b?.setAttribute('aria-expanded','true');b?.closest('.nav-item').classList.add('open');syncOverlay()}}
function bindChrome(){chromeCleanup?.();const clean=[];for(const item of $$('[data-nav-item]')){const enter=()=>{clearTimeout(closeNav.timer);clearTimeout(showNav.timer);if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!item.classList.contains('open'))showNav.timer=setTimeout(()=>showNav(item.dataset.navItem),115)},leave=()=>{clearTimeout(showNav.timer);closeNav.timer=setTimeout(()=>{if(!item.contains(document.activeElement))closeNav()},160)},focusout=()=>setTimeout(()=>{if(item.classList.contains('open')&&!item.contains(document.activeElement)&&!item.matches(':hover'))closeNav()},0);item.addEventListener('mouseenter',enter);item.addEventListener('mouseleave',leave);item.addEventListener('focusout',focusout);clean.push(()=>{item.removeEventListener('mouseenter',enter);item.removeEventListener('mouseleave',leave);item.removeEventListener('focusout',focusout)})}const column=$('.content-column');
 const fit=()=>{
  const rails=$$('.side-rail');
  if(!rails.length||!column)return;
  // Read geometry together before writing visibility. Equal-height tracks on
  // opposite sides stay aligned despite different playlist lengths.
  const height=column.clientHeight;
  const groups=rails.map(r=>$$('.rail-unit',r));
  const tallest=Math.max(300,...groups.flat().map(u=>$('.promo-window',u)?.offsetHeight||0));
  const capacity=Math.max(1,Math.floor((height-24)/(tallest+150)));
  const count=Math.min(capacity,Math.max(...groups.map(units=>units.length)));
  for(const units of groups)for(const [index,u] of units.entries()){
   u.hidden=index>=count;u.inert=u.hidden;
   u.style.flexBasis=(100/count)+'%';
  }
 };
 let ro;if(column&&$('.side-rail')){ro=new ResizeObserver(fit);ro.observe(column);fit()}
 chromeCleanup=()=>{clean.forEach(f=>f());ro?.disconnect();clearTimeout(closeNav.timer)}}
function mobileMenu(){modal('Find your common.',`<div class="mobile-quick-actions"><button class="button secondary" data-search>${icon('search')}Search</button><button class="button secondary" data-notifications>${icon('bell')}Notifications</button><button class="button secondary" data-language-menu>${icon('globe')}Language</button><button class="button secondary" data-display-menu>${icon('settings')}Display & motion</button></div><div class="mobile-menu-grid">${visibleDestinations().map(([id,title])=>`<button data-nav="${id}">${icon({home:'home',tools:'tools',play:'play',campus:'campus',education:'book',creators:'sparkles',you:'user',owner:'shield',team:'user',vendor:'briefcase'}[id])}<span>${title}</span>${icon('chevron')}</button>`).join('')}</div>${authSession?`<div class="mobile-account-row"><button class="button secondary" data-account>${icon('user')}Your account</button><button class="button secondary" data-logout>Sign out</button></div>`:`<button class="button lime full" data-nav="auth/student">Sign in</button>`}`)}

function bottomNav(){const a=activeTab(),business=['workspace','owner','team','vendor','adstudio'].includes(route)&&state.role!=='student';if(business){const role=state.role,links=role==='owner'?[['owner','Overview','grid'],['owner/campaigns','Campaigns','briefcase'],['adstudio','Ad Studio','image'],['owner/people','Team','user']]:role==='team'?[['team','Overview','grid'],['team/content','Content','book'],['team/audit','Activity','clock'],['team/permissions','Access','shield']]:[['vendor','Overview','grid'],['vendor/campaigns','Campaigns','briefcase'],['vendor/placements','Placements','grid'],['vendor/support','Support','message']];return `<nav class="bottom-nav business-bottom" aria-label="Workspace navigation">${links.map(([id,title,ic])=>`<a href="#${id}" data-nav="${id}" class="${currentPath()===id||!routeId&&id===route?'active':''}">${icon(ic)}<span>${title}</span></a>`).join('')}<button data-account aria-label="Account and sign out">${icon('user')}<span>Account</span></button></nav>`}return `<nav class="bottom-nav" aria-label="Mobile navigation">${[['home','Home','home'],['tools','Tools','tools'],['play','Play','play']].map(([id,title,ic])=>`<a href="#${id}" data-nav="${id}" class="${a===id?'active':''}" ${a===id?'aria-current="page"':''}>${icon(ic)}<span>${title}</span></a>`).join('')}<button data-explore class="${['campus','education','creators'].includes(a)?'active':''}" aria-label="Explore campus, education and creators">${icon('compass')}<span>Explore</span></button><a href="#${state.role&&state.role!=='student'?homeForRole(state.role):'you'}" data-nav="${state.role&&state.role!=='student'?homeForRole(state.role):'you'}" class="${a==='you'||a===state.role?'active':''}">${icon('user')}<span>${state.role&&state.role!=='student'?'Portal':'You'}</span></a></nav>`}
const socialLinks=[['instagram','Instagram','https://www.instagram.com/'],['whatsapp','WhatsApp','https://www.whatsapp.com/'],['x','X','https://x.com/']];
function footer(){const personal=state.role&&state.role!=='student'?homeForRole(state.role):'you';const configured=read('business-links',{}),social=socialLinks.map(([ic,label,url])=>`<a href="${esc(safeURL(configured[ic])||url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}">${icon(ic)}</a>`);const email=typeof configured.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured.email)?configured.email:'';social.splice(2,0,`<a href="${email?'mailto:'+esc(email):'#legal/contact'}" ${email?'':'data-nav="legal/contact"'} aria-label="Email COMMON" title="Email">${icon('mail')}</a>`);return renderFooter({brandMarkup:brand(),socialMarkup:social.join(''),personalHome:personal,icon,theme:state.prefs.theme,reduceMotion:state.prefs.reduceMotion,year:new Date().getFullYear()})}

function startTool(id){const item=toolCatalog.find(x=>x.id===id);if(!item){navigate('tools');return}requireAccess(item.access||'guest',()=>navigate('tool/'+item.id),item.title)}
function startGame(id){const item=gameCatalog.find(x=>x.id===id);if(!item){navigate('play');return}requireAccess(item.access||'guest',()=>navigate('game/'+item.id),item.title)}
const toolName=t=>t.title||t.name||'Tool';
function renderHome(){const ready=toolCatalog.filter(x=>x.status==='ready');const featured=['scientific','resize-image','images-to-pdf','word-count'].map(id=>ready.find(t=>t.id===id)).filter(Boolean);const showcase=gameCatalog.filter(x=>x.status==='ready').slice(0,4);const saved=read('saved',[]).slice(0,5);return `<section class="home-hero"><div class="hero-copy"><div class="eyebrow">Your everyday campus advantage</div><h1><span data-i18n="home.hero.lead">Good days.</span><br><span class="highlight-word" data-i18n="home.hero.tail">Made easier.</span></h1><p data-i18n="home.hero.body">Get things done. Take a break. Find what’s next.</p></div><div class="hero-aside" aria-label="Explore your everyday kit"><div class="orbit-ring"></div><button class="orbit-center" data-search aria-label="Find something useful"><span class="brand-mark"></span></button><button class="orbit-pill top" data-nav="tools">${icon('checkSquare')}All sorted.</button><button class="orbit-pill right" data-nav="play">${icon('play')}A little reset.</button><button class="orbit-pill bottom" data-nav="education">${icon('book')}Your next chapter.</button></div></section><div class="hero-search">${icon('search')}<input type="search" id="home-search" aria-label="Search tools, games and learning" placeholder="What do you need a hand with?" autocomplete="off"><kbd>Ctrl K</kbd></div><div id="home-results" aria-live="polite"></div><div class="search-hints"><span>A good place to start:</span><button data-search-term="image">Resize an image</button><button data-search-term="imposter">Imposter night</button><button data-nav="education">Find a roadmap</button></div>${saved.length?`<div class="saved-preview"><span class="eyebrow">Your shortcuts</span>${saved.map(s=>`<button class="chip" data-saved-open="${esc(s.type)}|${esc(s.id)}">${esc(s.title)}</button>`).join('')}</div>`:''}<section class="section"><div class="section-heading"><div><div class="eyebrow">One place. Plenty of possibilities.</div><h2>What’s on your mind?</h2></div><button class="text-link" data-search>Find anything</button></div><div class="feature-grid"><a href="#tools" data-nav="tools" class="destination-card lime"><div class="card-top">${icon('tools')}<span>THE EVERYDAY KIT</span></div><h3>A tool for<br>that thing.</h3><p>Calculate, convert, compress and carry on with your day.</p><span class="destination-art" aria-hidden="true">＋</span></a><a href="#play" data-nav="play" class="destination-card ink"><div class="card-top">${icon('play')}<span>FIVE MINUTES, WELL SPENT</span></div><h3>Press pause.<br>Then play.</h3><p>Small games. Big rivalry. A little room for fun.</p><span class="destination-art" aria-hidden="true">×○</span></a><a href="#education" data-nav="education" class="destination-card lilac"><div class="card-top">${icon('book')}<span>YOUR NEXT CHAPTER</span></div><h3>A clearer<br>way forward.</h3><p>Find a path. Pick a small step. Keep going.</p><span class="destination-art" aria-hidden="true">✳</span></a></div><div class="quick-bar">${[['Calculate','calculator','Quick calculations'],['Files','pdf','Files, all sorted'],['Images','image','Make it fit'],['Plan','timer','Plan a little'],['More','bolt','Little helpers']].map(([cat,ic,title])=>`<a class="quick-tile" href="#tools/${cat}" data-nav="tools/${cat}">${icon(ic)}<strong>${title}</strong><small>${cat}</small></a>`).join('')}</div></section><section class="section home-two"><div><div class="section-heading"><div><div class="eyebrow">Quick wins</div><h2>A little less hassle.</h2></div><a class="text-link" href="#tools" data-nav="tools">All tools</a></div><div class="tool-mini-list">${featured.map(t=>`<div class="mini-row"><div class="mini-icon">${icon(t.icon||'tools')}</div><button class="mini-text" data-open-tool="${esc(t.id)}"><strong>${esc(toolName(t))}</strong><span>${esc(t.description||'A useful shortcut for your day.')}</span></button><button class="save-toggle ${isSaved('tool',t.id)?'saved':''}" data-save-tool="${esc(t.id)}" aria-label="${isSaved('tool',t.id)?'Unpin':'Pin'} ${esc(toolName(t))}" aria-pressed="${isSaved('tool',t.id)}">${icon('pin')}</button></div>`).join('')}</div></div><div class="daily-home-card"><div class="eyebrow">Make a little progress</div><h3>One thing.<br>Your full attention.</h3><p>Your next big thing can start with 25 quiet minutes.</p><div class="mini-timer"><span>25</span><p>25 minutes.<br>Focus timer</p></div><button class="button" data-nav="tool/focus">Make room for today</button></div></section>${sponsor()}${homeCreatorSection()}<section class="section"><div class="section-heading"><div><div class="eyebrow">Small games. Good breaks.</div><h2>Your five-minute reset.</h2></div><a class="text-link" href="#play" data-nav="play">The arcade</a></div><div class="home-game-grid">${showcase.map((g,i)=>`<button class="home-game" data-open-game="${esc(g.id)}"><div class="home-game-cover ${['','green','coral','ink'][i]}"><span class="badge">${esc(g.players||'PLAY ON DEVICE')}</span><span class="game-cover-text" aria-hidden="true">${/imposter/i.test(g.id)?'?':/2048/.test(g.id)?'2048':/snake/.test(g.id)?'▱':i===0?'×○':'✳'}</span></div><h3>${esc(g.title)}</h3><p>${esc(g.description)}</p></button>`).join('')}</div></section><section class="section education-feature"><div><div class="eyebrow">Education, with a little direction</div><h2>You don’t need the whole plan.<br>Just the next step.</h2><p>Find a path. Build a skill. Make your next move.</p><button class="button lime" data-nav="education">Explore your next chapter</button></div><div class="roadmap-preview" aria-label="Learning path"><div class="roadmap-node"><span class="node-dot"></span>Find your starting point</div><div class="roadmap-node active"><span class="node-dot"></span>Build one useful skill</div><div class="roadmap-node"><span class="node-dot"></span>Try a small project</div><div class="roadmap-node"><span class="node-dot"></span>Make your next move</div></div></section><section class="section"><div class="section-heading"><div><div class="eyebrow">Beyond your classroom</div><h2>${esc(state.campus)}. A little closer.</h2></div><a class="text-link" href="#campus" data-nav="campus">Your campus</a></div><div class="campus-feature"><button class="campus-poster" data-nav="campus"><span class="eyebrow">YOUR CAMPUS</span><h3>Your people.<br>Your place.</h3><small>Find events, clubs and conversations.</small><span class="poster-art" aria-hidden="true">♫</span></button><div class="campus-brief"><button data-nav="campus"><strong>Find your people.</strong><p>Clubs, conversations and the things happening around you.</p></button><button data-nav="campus"><strong>Little perks, close by.</strong><p>Explore student offers and useful campus finds.</p></button></div></div></section><section class="closing-banner"><div><h2>Make yourself<br>a little more at home.</h2><p>Keep your favourites, find your rhythm and make COMMON yours.</p></div><button class="button" data-nav="${state.role&&state.role!=='student'?homeForRole(state.role):can('member')?'you':'auth'}">${state.role&&state.role!=='student'?'Open my portal':can('member')?'Open my space':'Find your space'}</button></section>`}

function renderAuth(){return authView({...context(),entryUtilities:languageControl()+displayControl()})}
function bindAuth(){return mountAuth(context(),{requestedRole:routeId,returnTo:entryReturn,onSession:async(session,destination)=>{authSession=session;try{claimLegacySpace(localStorage,session)}catch{}state.session=session;state.role=session.role;state.profile=profileFor(session,read);state.access='member';if(session.profile.campus){state.campus=session.profile.campus;browseCampus=state.campus;save('campus',state.campus)}gateIntent=null;entryReturn='';viewHistory.clear();scheduleFocus();await navigate(destination||homeForRole(session.role));toast('Welcome to COMMON.')}})}
function openPremiumCampus(){closeNav();if(state.plan!=='premium'){modal('More campuses, one COMMON.',`<div class="premium-callout"><span class="badge">Coming later</span><h3>A little beyond your campus.</h3><p>Cross-campus discovery will be part of Premium. Your home campus stays ${esc(state.campus)}.</p></div><button class="button lime full" data-nav="campus">Explore your campus</button>`);return}modal('Explore campuses',`<div class="campus-options">${['SRM AP','VIT AP'].map(c=>`<button class="campus-option" data-browse-campus="${c}"><span><strong>${c}</strong><small>${c===state.campus?'Your home campus':'Campus discovery'}</small></span>${browseCampus===c?icon('check'):icon('campus')}</button>`).join('')}</div>`)}
function setAdMode(mode){const next=mode==='private'?'private':'public';if(next===adViewMode)return;adViewMode=next;refreshAds()}
function adGridClass(left,right){return left&&right?'has-left has-right':left?'has-left':right?'has-right':'no-rails'}
function scheduleAdUpdate(){clearTimeout(adScheduleTimer);const now=Date.now(),dates=Object.values(getAdConfig().slots).flatMap(c=>[Date.parse(c.start),Date.parse(c.end)]).filter(n=>Number.isFinite(n)&&n>now);if(dates.length)adScheduleTimer=setTimeout(refreshAds,Math.min(2147483000,Math.max(50,Math.min(...dates)-now+50)))}
function refreshAds(){const grid=$('.site-grid');if(!grid)return;const {left,right}=railMarkup();$$('.side-rail',grid).forEach(el=>el.remove());if(left)grid.insertAdjacentHTML('afterbegin',localized(left));if(right)grid.insertAdjacentHTML('beforeend',localized(right));grid.classList.remove('has-left','has-right','no-rails');grid.classList.add(...adGridClass(left,right).split(' '));grid.classList.toggle('private-view',adViewMode==='private');const band=$('.sponsor-band-mount');if(band)band.outerHTML=localized(sponsorBand());$$('.ad-mount').forEach(el=>{const id=el.dataset.adBase;if(id)el.innerHTML=localized(slotMarkup(id.replace(/-[DM]-/,'-'+(innerWidth<=1023?'M':'D')+'-')))});initCarousel();initPromotions();bindChrome();scheduleAdUpdate()}
function syncOverlay(){window.dispatchEvent(new CustomEvent('common-overlay',{detail:{open:!!$('#app-dialog')?.open||!!$('.nav-item.open')}}))}
let sessionExpiryTimer=null;
function finishFocus(){const timer=read('focus-state',null);if(!authSession||!timer?.running||!Number.isFinite(timer.end)||timer.end>Date.now())return false;if(!save('focus-state',{...timer,running:false,remaining:0}))return false;record('focus','session','Completed focus session');notify('Focus session complete','Your focus time is up. Take a moment to reset.','focus','tool/focus');toast('Focus session complete.');return true}
function scheduleFocus(){clearTimeout(focusNotifyTimer);if(!readSession())return;const timer=read('focus-state',null);if(!timer?.running||!Number.isFinite(timer.end))return;focusNotifyTimer=setTimeout(finishFocus,Math.min(2147483000,Math.max(0,timer.end-Date.now())+20))}
function scheduleSessionExpiry(){clearTimeout(sessionExpiryTimer);if(authSession)sessionExpiryTimer=setTimeout(checkSessionExpiry,Math.max(0,authSession.expiresAt-Date.now())+20)}
function checkSessionExpiry(){if(authSession&&!readSession()){const role=authSession.role;signOut(role);toast('Your session ended. Sign in to continue.');return false}return true}
function guardedRoute(parsed){const session=readSession();authSession=session;state.session=session;state.role=session?.role||null;scheduleSessionExpiry();if(!session){state.access='guest';state.profile={name:''}}const path=parsed.route+(parsed.id?'/'+parsed.id:'');if(session&&parsed.route==='auth'){
 const dest=homeForRole(session.role);
 history.replaceState(history.state,'',location.pathname+location.search+'#'+dest);
 handledURL=location.href;return {route:dest,id:''}
}if(['auth','legal','about','partner'].includes(parsed.route))return parsed;if(!session){entryReturn=path.slice(0,180);const kind=!location.hash?'':['owner','adstudio','workspace'].includes(parsed.route)?'owner':parsed.route==='team'?'team':parsed.route==='vendor'?'vendor':'student';history.replaceState({...history.state},'',location.pathname+location.search+'#auth'+(kind?'/'+kind:''));handledURL=location.href;return {route:'auth',id:kind}}if(!routeAllowed(path,session.role,{teamRole:session.teamRole||'Content editor'}))return {route:'blocked',id:path};return parsed}
function signOut(nextRole='student'){hidePointer();$('#app').replaceChildren();clearTimeout(sessionExpiryTimer);clearTimeout(focusNotifyTimer);clearSession();authSession=null;state.session=null;state.role=null;state.access='guest';state.profile={name:''};gateIntent=null;entryReturn='';viewHistory.clear();closeModal();closeNav();try{localStorage.removeItem('common-v2-access');localStorage.removeItem('common-v2-profile')}catch{}entryKey=newEntry();entryDepth=0;const kind=['student','vendor','team','owner'].includes(nextRole)?nextRole:'student';history.replaceState({commonEntry:entryKey,commonDepth:0},'',location.pathname+location.search+'#auth/'+kind);handledURL=location.href;render();toast('You’re signed out.')}
function openAccount(){if(!authSession){navigate('auth');return}const names={student:'Student',vendor:'Partner',team:'Team',owner:'Owner'},personal=state.role==='student';modal('Your account',`<div class="account-summary"><span class="account-avatar">${avatarMarkup(state.profile,esc)}</span><div><h3 data-no-translate>${esc(state.profile.name||names[state.role])}</h3><p data-no-translate>${esc(state.profile.email||'')}</p><small>${names[state.role]} · On this device</small></div></div><div class="account-actions"><button class="button secondary full" data-nav="${personal?'you':homeForRole(state.role)}">${personal?'My space':'Open your dashboard'}</button><button class="button secondary full" data-nav="${personal?'you/preferences':state.role==='vendor'?'vendor/profile':state.role==='owner'?'owner/settings':'team/permissions'}">${personal?'Settings & data':'Account settings'}</button><button class="button full" data-logout>Sign out</button></div>`)}
function blockedView(){const expected=['owner','adstudio','workspace'].includes(routeId.split('/')[0])?'owner':routeId.split('/')[0]==='team'?'team':routeId.split('/')[0]==='vendor'?'vendor':'student';return `<section class="access-state"><span class="access-symbol">${icon('shield')}</span><p class="eyebrow">YOUR ACCOUNT, YOUR SPACE</p><h1>A different portal.</h1><p>This page isn’t part of your current account’s workspace.</p><div class="access-actions"><button class="button lime" data-nav="${homeForRole(state.role)}">Return to your portal</button><button class="button secondary" data-switch-role="${expected}">Switch account</button></div></section>`}

const moduleCache=new Map(),cssCache=new Map();
function loadCSS(name){if(cssCache.has(name))return cssCache.get(name);const task=new Promise((resolve,reject)=>{const existing=$(`link[data-module-css="${name}"]`);if(existing?.dataset.loaded==='true'){resolve();return}const link=existing||document.createElement('link');link.rel='stylesheet';link.href='./'+name+'.css';link.dataset.moduleCss=name;link.onload=()=>{link.dataset.loaded='true';resolve()};link.onerror=()=>{link.remove();cssCache.delete(name);reject(new Error('Styles could not load. Check your connection and retry.'))};if(!existing)document.head.append(link)});cssCache.set(name,task);return task}
async function loadModule(name){if(!moduleCache.has(name))moduleCache.set(name,Promise.all([loadCSS(name),import('./'+name+'.js')]).then(([,mod])=>mod).catch(error=>{moduleCache.delete(name);throw error}));return moduleCache.get(name)}
function context(){return {route,id:routeId,root:$('#page'),state,t:text=>translate(text,state.prefs.language),message:(id,params)=>message(id,params,state.prefs.language),html:localized,localize:root=>translateDOM(root,state.prefs.language,route),esc,icon,read,save,navigate,rerender:()=>render(true),toast,can,requireAccess,modal,closeModal,toggleSaved,isSaved,record,setPrefs,getOfflineStatus,installOffline,clearOffline,sponsor,setAdMode,openPremiumCampus,browseCampus,safeURL,notify,readConsent,saveConsent,signOut,openCookiePreferences,checkAdSupport,finishFocus}}
const moduleNames=new Map([
 ['tools','tools'],['tool','tools'],['plan','tools'],['play','games'],['game','games'],
 ['campus','community'],['education','community'],['roadmap','community'],['you','community'],
 ['creators','discover'],['about','discover'],['partner','partner'],['legal','trust'],
 ['workspace','manage'],['owner','manage'],['vendor','manage'],['team','manage'],['adstudio','ad-studio']
]);
let chromeKey='',footerKey='';
function translateFresh(root){
 if(state.prefs.language!=='en')return translateDOM(root,state.prefs.language,route);
 for(const item of root.querySelectorAll('[data-i18n-context="rail"]'))translateDOM(item,'en','rail');
}
function installShell(grid){
 const app=$('#app'),user=state.profile;
 const nextKey=JSON.stringify([state.role,user.name,user.avatarId,state.campus,state.prefs.language]);
 const nextFooter=JSON.stringify([nextKey,read('business-links',{})]);
 const existing=$('.site-grid',app);
 if(!existing||chromeKey!==nextKey||nextFooter!==footerKey){
   app.innerHTML=header()+grid+footer()+bottomNav();
   translateFresh(app);
   chromeKey=nextKey;footerKey=nextFooter;
 }else{
   // Keep the header and footer nodes (and the companion expression) intact.
   const template=document.createElement('template');
   template.innerHTML=grid+bottomNav();
   translateFresh(template.content);
   const next=template.content;
   existing.replaceWith(next.firstElementChild);
   $('.bottom-nav',app).replaceWith(next.firstElementChild);
   const current=activeTab();
   for(const link of $$('.nav-item>.nav-link')){
     const active=link.dataset.nav===current;
     link.classList.toggle('active',active);link.parentElement.classList.toggle('active',active);
     if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
   }
   const count=unreadCount();
   for(const badge of $$('.notification-dot')){badge.hidden=!count;badge.textContent=count||''}
 }
 applyPrefs();
}
function stopView(){
 clearTimeout(adScheduleTimer);closeNav();
 chromeCleanup?.();chromeCleanup=null;moduleCleanup?.();moduleCleanup=null;
 carouselCleanup?.();carouselCleanup=null;promotionCleanup?.();promotionCleanup=null;
}
function restorePosition(n,keepScroll,snapshot,top){
 const page=$('#page');
 if(!keepScroll&&snapshot?.focus>=0)$$('#page :is(button,a,input,select,textarea)')[snapshot.focus]?.focus({preventScroll:true});
 else if(!keepScroll&&document.activeElement===document.body&&page&&!params.has('embed'))page.focus({preventScroll:true});
 window.scrollTo({top,behavior:'instant'});
 requestAnimationFrame(()=>{if(n===renderToken)updateScroll()});
}
async function render(keepScroll=false,snapshot=null){
 const n=++renderToken,oldScroll=keepScroll?scrollY:snapshot?.y||0;
 const parsed=guardedRoute(parseRoute()),name=moduleNames.get(parsed.route);
 if(parsed.route!==route||parsed.id!==routeId)closeModal();
 const app=$('#app');
 if(parsed.route==='auth'&&route!=='auth'&&!authSession&&app.querySelector('.site-grid'))app.replaceChildren();
 // Prepare CSS, page code and dictionaries together before swapping the visible view.
 app.setAttribute('aria-busy','true');
 const pending=setTimeout(()=>{if(n===renderToken)app.classList.add('opening-route')},120);
 const load=name?loadModule(name).then(mod=>({mod}),error=>({error})):{};
 const language=state.prefs.language;
 const [result]=await Promise.all([load,prepareLocale(language,localeSections(parsed.route)).catch(()=>null)]);
 clearTimeout(pending);
 if(n!==renderToken)return;
 if(language!==state.prefs.language)await prepareLocale(state.prefs.language,localeSections(parsed.route)).catch(()=>null);
 if(n!==renderToken)return;
 app.classList.remove('opening-route');app.removeAttribute('aria-busy');
 if(authSession&&!checkSessionExpiry())return;
 stopView();
 route=parsed.route;routeId=parsed.id;adViewMode='public';
 document.body.dataset.route=route;
 document.title=(route==='auth'?'Make yourself at home':destinations.find(x=>x[0]===activeTab())?.[1]||({about:'PSY',workspace:'Workspaces',owner:'Owner workspace',team:'Team workspace',vendor:'Partner workspace',adstudio:'Ad Studio'}[route])||'Your everyday advantage')+' — COMMON';if(route==='legal')document.title=({terms:'Terms & conditions',privacy:'Privacy policy',cookies:'Cookie policy',community:'Community guidelines',advertising:'Advertising policy',accessibility:'Accessibility',contact:'Contact & help'}[routeId]||'Help & information')+' — COMMON';
 document.title=translate(document.title.replace(' — COMMON',''),state.prefs.language)+' — COMMON';
 if(route==='auth'){
   app.innerHTML=renderAuth();translateFresh(app);applyPrefs();
   moduleCleanup=bindAuth()||null;initTrust(context());restoreFields(snapshot);
   window.scrollTo({top:oldScroll,behavior:'instant'});return;
 }
 const discovery=['home','tools','play','campus','education','roadmap','creators'].includes(route);
 const workspace=['workspace','owner','team','vendor','adstudio','legal','blocked'].includes(route);
 const privatePage=['plan','about','partner','workspace','owner','team','vendor','adstudio','legal','blocked'].includes(route)||(route==='tool'&&['daily-plan','notes'].includes(routeId));
 const {left:leftRail,right:rightRail}=railMarkup();
 installShell(`<div class="site-grid ${adGridClass(leftRail,rightRail)} ${privatePage?'content-only':''} ${workspace?'workspace-layout':''} ${['tool','game'].includes(route)?'task-layout':''}">${leftRail}<div class="content-column">${discovery?sponsorBand():''}${!navigator.onLine?`<div class="connection-badge">${icon('cloud')}You’re offline</div>`:''}${route==='roadmap'?`<div class="route-bar"><button data-back aria-label="Back to previous page">${icon('back')}<span>Back</span></button><span>${esc(visibleDestinations().find(x=>x[0]===activeTab())?.[1]||(route==='legal'?'Help & information':route==='about'?'About PSY':'Your space'))}</span></div>`:''}<main id="page" class="page" tabindex="-1"></main></div>${rightRail}</div>`);
 const ctx={...context(),preserveScroll:keepScroll||!!snapshot},page=ctx.root;
 let loaded=true;
 try{
   if(result.error)throw result.error;
   if(route==='home')page.innerHTML=renderHome();
   else if(route==='blocked')page.innerHTML=blockedView();
   else if(result.mod)page.innerHTML=result.mod.render(ctx);
   else{loaded=false;page.innerHTML='<div class="empty"><h2>Let’s find your way back.</h2><p>This page isn’t in the current collection.</p><button class="button" data-nav="home">Open Home</button></div>'}
   const isPrivate=page.querySelector('[data-private-view]');
   if(!isPrivate){
     if(['home','tools','play','education','campus','you'].includes(route))page.insertAdjacentHTML('beforeend',publishedContent());
     if(['tools','play','campus','education','you'].includes(route))page.insertAdjacentHTML('beforeend',relatedDiscovery(ctx));
   }
   translateFresh(page);
   if(route==='home')bindHome();
   else if(result.mod)moduleCleanup=result.mod.mount(ctx)||null;
   if(isPrivate&&adViewMode!=='private')setAdMode('private');
 }catch(error){
   loaded=false;console.error(error);
   if(n!==renderToken)return;
   page.innerHTML=localized('<div class="empty" role="alert"><h2>This space couldn’t open.</h2><p>Please try again. Your saved items remain on this device.</p><button class="button" data-retry>Try again</button><button class="button secondary" data-nav="home">Back home</button></div>');
 }
 if(n!==renderToken)return;
 if(loaded&&!keepScroll&&!params.has('embed'))recordPageView();
 initCarousel();initPromotions();bindChrome();scheduleAdUpdate();initTrust(context());
 if(authSession&&['home','tools','play','campus','education','creators'].includes(route))checkAdSupport(context(),{manual:false});
 restoreFields(snapshot);
 restorePosition(n,keepScroll,snapshot,oldScroll);
 if(!keepScroll&&!snapshot&&!['game','tool'].includes(route))page.classList.add('reveal');
 if(loaded&&!keepScroll&&['tool','game','roadmap','education','campus','creators'].includes(route))record('page',currentPath(),document.title.replace(' — COMMON',''));
}
function searchItems(query){const q=query.toLowerCase().trim();const rows=[...toolCatalog.filter(t=>t.status!=='deferred').map(t=>({type:'tool',id:t.id,title:toolName(t),desc:t.description||t.category,access:t.access})),...gameCatalog.map(g=>({type:'game',id:g.id,title:g.title,desc:g.description,access:g.access})),{type:'page',id:'education',title:'Education & learning roadmaps',desc:'Find your next chapter',access:'guest'},{type:'page',id:'campus',title:'Your campus community',desc:'Events, clubs and conversations',access:'guest'},{type:'page',id:'creators',title:'Creator discovery',desc:'YouTube, courses, music, apps and your next favourite',access:'guest'},{type:'page',id:'about',title:'PSY',desc:'Meet the founder of COMMON',access:'guest'},{type:'page',id:'you',title:'My space',desc:'Your saved items, goals and preferences',access:'guest'}];return (q?rows.filter(x=>(x.title+' '+x.desc+' '+translate(x.title,state.prefs.language)).toLowerCase().includes(q)):rows.filter(x=>x.type==='page').concat(rows.filter(x=>x.type==='tool').slice(0,5))).slice(0,9)}
function searchHTML(q){const items=searchItems(q);return items.length?items.map(x=>`<button class="search-result" data-search-open="${x.type}|${esc(x.id)}">${icon(x.type==='game'?'play':x.type==='page'?'compass':'tools')}<span><strong>${esc(x.title)}</strong><small>${esc(x.desc)}</small></span><small>${x.access==='guest'?'Open':'Member'}</small></button>`).join(''):'<div class="empty"><h3>No match yet.</h3><p>Try “image”, “PDF”, “calculator” or “game”.</p></div>'}
function bindHome(){const input=$('#home-search');input?.addEventListener('input',()=>{const box=$('#home-results');box.innerHTML=input.value.trim()?localized(`<div class="home-search-results">${searchHTML(input.value)}</div>`):''});input?.addEventListener('keydown',e=>{if(e.key==='Enter'){$('#home-results [data-search-open]')?.click();e.preventDefault()}if(e.key==='ArrowDown'){$('#home-results [data-search-open]')?.focus();e.preventDefault()}})}
function openSearch(){modal('Find your next thing.',`<label class="field"><span class="field-label">Search tools, games and learning</span><input id="command-input" class="input" type="search" placeholder="Try image, percentage, imposter…" autocomplete="off"></label><div class="command-list" id="command-results">${searchHTML('')}</div>`,d=>{const input=$('#command-input',d);input.addEventListener('input',()=>$('#command-results',d).innerHTML=localized(searchHTML(input.value)));input.addEventListener('keydown',e=>{if(e.key==='Enter'){$('[data-search-open]',d)?.click();e.preventDefault()}if(e.key==='ArrowDown'){$('[data-search-open]',d)?.focus();e.preventDefault()}});input.focus()})}
function openCampus(){openPremiumCampus()}
function openSponsor(){navigate('partner')}
function openInfo(type){if(['privacy','terms','cookies','community','advertising','contact'].includes(type)){navigate('legal/'+type);return}if(type==='about')navigate('about');else if(type==='accessibility')modal('Comfort, your way.',`<p>Use the site with a keyboard, touch or a mouse. The dot-and-ring pointer can be switched off below. Motion respects your system preference and can be reduced here.</p><button class="button full" data-motion-toggle>${state.prefs.reduceMotion?'Enable subtle motion':'Reduce motion'}</button><button class="button secondary full" data-pointer-toggle>${state.prefs.pointer?'Turn off pointer accent':'Enable pointer accent'}</button>`);else if(type==='offline')modal('Keep a little COMMON with you.',`<p>Install the current local tools and games for offline use. Private campus services and future online multiplayer still need a connection.</p><div id="offline-info" class="auth-callout">Checking this browser…</div><button class="button lime full" id="offline-install">Save offline essentials</button><button class="button secondary full" id="offline-remove">Remove offline pack</button><p class="fine">Only this site’s resources are cached. Browser storage may be cleared by the device. The hosted sign-in layer can limit offline launch; status here reflects the installed local pack.</p>`,async d=>{const update=async()=>{const s=await getOfflineStatus();for(const b of ['#offline-install','#offline-remove'])if($(b,d))$(b,d).disabled=!s.supported;const e=$('#offline-info',d);if(e){const status=!s.supported?'Offline storage is not supported in this browser.':s.updateAvailable?'An earlier offline pack is available. Save essentials again to update.':s.installed?'Offline pack installed.':'No offline pack installed yet.';e.textContent=translate(status,state.prefs.language)+(s.installed&&s.bytes?' · '+Math.round(s.bytes/1024)+' KB':'');e.setAttribute('data-no-translate','')}};await update();$('#offline-install',d)?.addEventListener('click',async()=>{try{$('#offline-install',d).disabled=true;await installOffline();await update();toast('Offline essentials saved on this device.')}catch(e){toast('Offline installation could not finish. Try again while connected.')}finally{if($('#offline-install',d))$('#offline-install',d).disabled=false}});$('#offline-remove',d)?.addEventListener('click',async()=>{try{await clearOffline();await update();toast('Offline pack removed.')}catch{toast('This browser could not remove the offline pack.')}})});else if(type==='partners'){navigate('partner')}else if(type==='feedback'){const partner=type==='partners';modal(partner?'Your campus partner, thoughtfully placed.':'A small idea can make a big difference.',`<p>${partner?'A relevant sponsor message, a clear label and a useful destination. Explore a campaign brief below.':'Tell us what would make your college day easier.'}</p><form class="request-form" id="local-feedback"><div class="field"><label for="feedback-text">${partner?'Your campaign idea':'Your feedback'}</label><textarea class="input" id="feedback-text" maxlength="1200" required placeholder="Write a short note…"></textarea></div><button class="button lime full" type="submit">Save this draft</button></form><p class="fine">Saved on this device. Your note has not been sent.</p>`,d=>$('#local-feedback',d).addEventListener('submit',e=>{e.preventDefault();save(partner?'partnerDraft':'feedbackDraft',$('#feedback-text',d).value);closeModal();toast('Draft saved on this device.')}))}}

document.addEventListener('click',e=>{const target=e.target.closest('button,a');if(!target)return;if(target.dataset.trackSlot)countPromotion(target.dataset.trackSlot,target.dataset.trackCreative||'primary','click',readConsent());if(target.tagName==='A'&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0))return;if(target.hasAttribute('data-display-menu')){openDisplay()}else if(target.hasAttribute('data-display-setting')){const key=target.dataset.displaySetting;if(key==='darkTheme')setPrefs({theme:document.documentElement.dataset.theme==='dark'?'light':'dark'});else if(['reduceMotion','dataSaver','pointer'].includes(key))setPrefs({[key]:!state.prefs[key]})}else if(target.hasAttribute('data-language-menu')){openLanguage()}else if(target.hasAttribute('data-language-choice')){setPrefs({language:validLanguage(target.dataset.languageChoice)});closeModal()}else if(target.hasAttribute('data-buddy')){cycleBuddy(target)}else if(target.hasAttribute('data-logout')){signOut()}else if(target.hasAttribute('data-switch-role')){signOut(target.dataset.switchRole)}else if(target.hasAttribute('data-cookie-settings')){openCookiePreferences(context())}else if(target.hasAttribute('data-ad-check')){checkAdSupport(context(),{manual:true})}else if(target.hasAttribute('data-notifications'))openNotifications(context());else if(target.hasAttribute('data-ad-slot'))openAdSlot(target.dataset.adSlot);else if(target.hasAttribute('data-menu-toggle')){const id=target.dataset.menuToggle;const open=target.getAttribute('aria-expanded')==='true';open?closeNav():showNav(id)}else if(target.hasAttribute('data-mobile-menu'))mobileMenu();else if(target.hasAttribute('data-menu-game')){closeNav();startGame(target.dataset.menuGame)}else if(target.hasAttribute('data-premium'))openPremiumCampus();else if(target.hasAttribute('data-browse-campus')){browseCampus=target.dataset.browseCampus;closeModal();if(route==='campus')render();else navigate('campus')}else if(target.hasAttribute('data-back')){if(entryDepth>0)history.back();else navigate(['tool','plan'].includes(route)?'tools':route==='game'?'play':route==='roadmap'?'education':'home')}else if(target.hasAttribute('data-nav')){e.preventDefault();navigate(target.dataset.nav)}else if(target.hasAttribute('data-close-modal'))closeModal();else if(target.hasAttribute('data-theme-toggle')){setPrefs({theme:document.documentElement.dataset.theme==='dark'?'light':'dark'})}else if(target.hasAttribute('data-theme-cycle')){const order=['light','dark','system'];setPrefs({theme:order[(order.indexOf(state.prefs.theme)+1)%3]});target.textContent=translate('Theme: '+state.prefs.theme,state.prefs.language)}else if(target.hasAttribute('data-motion-toggle')){setPrefs({reduceMotion:!state.prefs.reduceMotion});toast(state.prefs.reduceMotion?'Motion reduced.':'Subtle motion enabled.');target.textContent=translate(state.prefs.reduceMotion?'Enable subtle motion':'Reduce motion',state.prefs.language)}else if(target.hasAttribute('data-pointer-toggle')){setPrefs({pointer:!state.prefs.pointer});target.textContent=translate(state.prefs.pointer?'Turn off pointer accent':'Enable pointer accent',state.prefs.language)}else if(target.hasAttribute('data-top'))window.scrollTo({top:0,behavior:state.prefs.reduceMotion?'instant':'smooth'});else if(target.hasAttribute('data-account'))openAccount();else if(target.hasAttribute('data-campus'))openCampus();else if(target.hasAttribute('data-search'))openSearch();else if(target.hasAttribute('data-explore'))modal('A little more to explore.',`<div class="campus-options"><button class="campus-option" data-nav="campus"><span><strong>Your campus</strong><small>Events, clubs and community</small></span>${icon('campus')}</button><button class="campus-option" data-nav="education"><span><strong>Education</strong><small>Roadmaps, resources and your next step</small></span>${icon('book')}</button><button class="campus-option" data-nav="creators"><span><strong>Creators</strong><small>Courses, channels, music and discoveries</small></span>${icon('sparkles')}</button></div>`);else if(target.hasAttribute('data-sponsor'))openSponsor(target.dataset.sponsor);else if(target.hasAttribute('data-info'))openInfo(target.dataset.info);else if(route==='home'&&target.hasAttribute('data-open-tool'))startTool(target.dataset.openTool);else if(route==='home'&&target.hasAttribute('data-open-game'))startGame(target.dataset.openGame);else if(route==='home'&&target.hasAttribute('data-save-tool')){const t=toolCatalog.find(x=>x.id===target.dataset.saveTool);if(t)requireAccess('member',()=>{const on=toggleSaved('tool',t.id,toolName(t));target.classList.toggle('saved',on);target.setAttribute('aria-pressed',String(on));target.setAttribute('aria-label',(on?'Unpin ':'Pin ')+toolName(t));toast(on?'Pinned to your space.':'Removed from your pins.')},'Saved tools')}else if(target.hasAttribute('data-search-term')){$('#home-search').value=target.dataset.searchTerm;$('#home-search').dispatchEvent(new Event('input'));$('#home-search').focus()}else if(target.hasAttribute('data-search-open')){const [type,id]=target.dataset.searchOpen.split('|');closeModal();if(type==='tool')startTool(id);else if(type==='game')startGame(id);else navigate(id)}else if(target.hasAttribute('data-saved-open')){const [type,id]=target.dataset.savedOpen.split('|');if(type==='tool')startTool(id);else if(type==='game')startGame(id);else navigate(type==='roadmap'?'roadmap/'+id:type==='event'?'campus':type==='creator'?'creators/'+id:type==='page'?id:'you')}else if(target.hasAttribute('data-retry'))render()});
document.addEventListener('keydown',e=>{if(authSession&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}});
$('#app-dialog').addEventListener('cancel',()=>{if(gateIntent?.stage==='prompt')gateIntent=null});
$('#app-dialog').addEventListener('close',()=>{if($('#app-dialog').open)return;hidePointer();syncOverlay();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})});
$('.skip-link').addEventListener('click',e=>{e.preventDefault();$('#page')?.focus({preventScroll:false})});
let scrollHeader=null,scrollBar=null,scrollRange=0,scrollRangeDirty=true,headerScrolled=false;
const scrollSizeObserver=new ResizeObserver(()=>{scrollRangeDirty=true});scrollSizeObserver.observe(document.body);window.addEventListener('resize',()=>{scrollRangeDirty=true},{passive:true});
function updateScroll(){if(!scrollHeader?.isConnected){scrollHeader=$('#site-header');scrollBar=scrollHeader?.querySelector('.scroll-progress span');scrollRangeDirty=true;headerScrolled=false}if(!scrollHeader)return;if(scrollRangeDirty){scrollRange=document.documentElement.scrollHeight-innerHeight;scrollRangeDirty=false}const scrolled=scrollY>12;if(scrolled!==headerScrolled){scrollHeader.classList.toggle('is-scrolled',scrolled);headerScrolled=scrolled}if(scrollBar)scrollBar.style.transform=`scaleX(${scrollRange>0?Math.min(1,scrollY/scrollRange):0})`;previousScroll=scrollY}
let scrollQueued=false;window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(()=>{scrollQueued=false;updateScroll()})}},{passive:true});
window.addEventListener('pageshow',checkSessionExpiry);window.addEventListener('focus',checkSessionExpiry);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkSessionExpiry()});for(const type of ['click','submit'])document.addEventListener(type,event=>{if(!checkSessionExpiry()){event.preventDefault();event.stopImmediatePropagation()}},true);
window.addEventListener('popstate',travel);window.addEventListener('hashchange',travel);
document.addEventListener('click',e=>{if(!e.target.closest('.nav-item'))closeNav()});
document.addEventListener('keydown',e=>{const item=e.target.closest('[data-nav-item]');if(e.key==='Escape'){const open=$('.nav-item.open');closeNav();open?.querySelector('.nav-link')?.focus()}if(item&&e.key==='ArrowDown'){e.preventDefault();if(e.target.closest('.nav-panel')){const buttons=$$('.nav-panel button',item);const i=buttons.indexOf(e.target);buttons[Math.min(buttons.length-1,i+1)]?.focus()}else{showNav(item.dataset.navItem);$('.nav-panel button',item)?.focus()}}if(item&&e.key==='ArrowUp'&&e.target.closest('.nav-panel')){e.preventDefault();const buttons=$$('.nav-panel button',item);const i=buttons.indexOf(e.target);buttons[Math.max(0,i-1)]?.focus()}});
window.addEventListener('online',()=>{toast('You’re back online.');$('.connection-badge')?.remove();refreshAds()});window.addEventListener('offline',()=>{const column=$('.content-column');if(column&&!$('.connection-badge'))column.insertAdjacentHTML('afterbegin',`<div class="connection-badge" role="status">${icon('cloud')}Offline · saved tools and games remain available</div>`);toast('You’re offline. Installed features can keep working.')});
let pointerFrame=0,px=-100,py=-100,pointerVisible=false,lastPointerTarget=null;const halo=$('#cursor-halo'),dot=$('#cursor-dot'),dialogNode=$('#app-dialog');
function hidePointer(){if(pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0}if(!pointerVisible)return;pointerVisible=false;document.documentElement.classList.remove('custom-cursor');halo.style.opacity=dot.style.opacity='0';lastPointerTarget=null}
document.addEventListener('pointermove',e=>{
 if(!state.prefs.pointer||state.prefs.reduceMotion||state.prefs.dataSaver||motionQuery.matches||!pointerQuery.matches||e.pointerType!=='mouse'||dialogNode.open||e.target.closest('input,textarea,select,[contenteditable=true],iframe,dialog')){hidePointer();return}
 px=e.clientX;py=e.clientY;
 if(!pointerVisible){halo.style.transform=dot.style.transform=`translate3d(${px}px,${py}px,0)`;pointerVisible=true;document.documentElement.classList.add('custom-cursor');halo.style.opacity=dot.style.opacity='1'}
 if(lastPointerTarget!==e.target){lastPointerTarget=e.target;halo.classList.toggle('over-control',!!e.target.closest('a,button,summary'))}
 if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{const position=`translate3d(${px}px,${py}px,0)`;halo.style.transform=dot.style.transform=position;pointerFrame=0})
},{passive:true});
document.addEventListener('pointerleave',hidePointer);window.addEventListener('blur',hidePointer);window.addEventListener('common-preferences',hidePointer);pointerQuery.addEventListener('change',hidePointer);document.addEventListener('keydown',e=>{if(e.key==='Tab')hidePointer()});document.addEventListener('pointerdown',()=>halo.classList.add('pressed'));document.addEventListener('pointerup',()=>halo.classList.remove('pressed'));

const OFFLINE_CACHE='common-v10-pack-20261215b';
const OFFLINE_FILES=['./assets/NotoSansTelugu-Regular.woff2','./assets/NotoSansTelugu-Bold.woff2','./assets/NotoSansDevanagari-Regular.woff2','./assets/NotoSansDevanagari-Bold.woff2','./v10.css','./featured-motion.js','./locale-v10-core.js','./assets/common-companion-v10.webp','./i18n.js','./locale-core.js','./locale-shell.js','./locale-features.js','./community-l10n.js','./discover-l10n.js','./v9.css','./promotion-rotation.js','./ad-playlist.js','./scientific-engine.js','./scientific-ui.js','./game-engine-puzzles.js','./game-engine-ui.js','./discovery-data.js','./partner.js','./partner.css','./footer.js','./footer.css','./local-space.js','./auth.js','./auth.css','./trust.js','./trust.css','./refine.css','./experience.js','./experience.css','./ad-config.js','./discover.js','./discover.css','./manage.js','./manage.css','./ad-studio.js','./ad-studio.css','./','./index.html','./core.js','./icons.js','./shell.css','./polish.css','./tools-data.js','./tools.js','./tools.css','./games-data.js','./games.js','./games.css','./community.js','./community-data.js','./community.css','./icon.svg','./manifest.webmanifest'];
async function getOfflineStatus(){
 const supported='serviceWorker'in navigator&&'caches'in window;
 if(!supported)return {supported:false,installed:false,bytes:0};
 try{
  const base=new URL('./',location.href),ready=new URL('./.offline-ready',base),names=await caches.keys(),packs=[];
  for(let index=0;index<names.length;index++){
   const name=names[index];if(!/^common-v\d+-pack-[a-zA-Z0-9-]+$/.test(name))continue;
   const cache=await caches.open(name),marker=await cache.match(ready);if(!marker)continue;
   const text=await marker.text();let release=name,installedAt=0;
   if(text!==name){
    let value;try{value=JSON.parse(text)}catch{continue}
    if(value?.schema!==1||!/^common-v\d+-pack-[a-zA-Z0-9-]+$/.test(value.release||'')||![value.release,value.release+'-next'].includes(name)||!Number.isFinite(value.installedAt)||value.installedAt<0)continue;
    release=value.release;installedAt=value.installedAt;
   }
   packs.push({name,release,installedAt,index,cache});
  }
  packs.sort((a,b)=>Number(b.release===OFFLINE_CACHE)-Number(a.release===OFFLINE_CACHE)||b.installedAt-a.installedAt||b.index-a.index);
  for(const pack of packs){
   let bytes=0,complete=true;
   for(const path of OFFLINE_FILES){
    const response=await pack.cache.match(new URL(path,base));
    if(!response){if(pack.release===OFFLINE_CACHE){complete=false;break}continue}
    bytes+=(await response.blob()).size;
   }
   if(complete)return {supported:true,installed:true,bytes,updateAvailable:pack.release!==OFFLINE_CACHE};
  }
  return {supported:true,installed:false,bytes:0};
 }catch{return {supported:false,installed:false,bytes:0,error:'Browser storage could not be read.'}}
}

async function installOffline(){if(!('serviceWorker'in navigator)||!('caches'in window))throw new Error('Unsupported');const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});await registration.update();let worker=registration.installing||registration.waiting||registration.active;if(!worker)throw new Error('No worker');if(worker.state!=='activated')await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Worker activation timed out')),20000);const changed=()=>{if(worker.state==='activated'){clearTimeout(timeout);worker.removeEventListener('statechange',changed);resolve()}else if(worker.state==='redundant'){clearTimeout(timeout);worker.removeEventListener('statechange',changed);reject(new Error('Worker unavailable'))}};worker.addEventListener('statechange',changed);changed()});return new Promise((resolve,reject)=>{const channel=new MessageChannel();const timeout=setTimeout(()=>{channel.port1.close();reject(new Error('Timeout'))},20000);channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();e.data.ok?resolve(e.data):reject(new Error(e.data.error||'Cache failed'))};worker.postMessage({type:'CACHE_APP'},[channel.port2])})}
async function clearOffline(){if(!('caches'in window)||!('serviceWorker'in navigator))throw new Error('Unsupported');for(const key of await caches.keys())if(/^common-v\d+-pack-/.test(key))await caches.delete(key);for(const registration of await navigator.serviceWorker.getRegistrations())if(registration.scope===new URL('./',location.href).href)await registration.unregister()}

history.scrollRestoration='manual';entryKey=history.state?.commonEntry||newEntry();entryDepth=Number.isInteger(history.state?.commonDepth)?history.state.commonDepth:0;history.replaceState({...history.state,commonEntry:entryKey,commonDepth:entryDepth},'',location.href);handledURL=location.href;
render().catch(error=>{console.error(error);const button=$('.boot-fallback button');if(button)button.hidden=false});scheduleFocus();

window.addEventListener('common-notifications',()=>{$$('.notification-dot').forEach(b=>{const n=unreadCount();b.hidden=!n;b.textContent=n||''})});

function recordPageView(){if(!readConsent().analytics)return;if(route==='tool'&&['notes','daily-plan'].includes(routeId))return;const allowed=['home','tools','tool','play','game','campus','education','roadmap','creators','about'];if(!allowed.includes(route))return;const path=currentPath();const raw=read('local-metrics',{});const counts=raw.counts&&typeof raw.counts==='object'&&!Array.isArray(raw.counts)?raw.counts:{};const clean=Object.fromEntries(Object.entries(counts).filter(([k,v])=>/^[a-z]+(?:\/[a-zA-Z0-9-]+)?$/.test(k)&&Number.isFinite(v)&&v>=0).slice(0,100));clean[path]=Math.min(1000000,(clean[path]||0)+1);save('local-metrics',{counts:clean,total:Object.values(clean).reduce((a,b)=>a+b,0),updatedAt:new Date().toISOString()});window.dispatchEvent(new CustomEvent('common-pageview',{detail:{path}}))}
let currentAdDevice=(innerWidth<=1023?'M':'D')+(innerWidth>=1320?'rails':'');
window.addEventListener('resize',()=>{const device=(innerWidth<=1023?'M':'D')+(innerWidth>=1320?'rails':'');if(device===currentAdDevice)return;currentAdDevice=device;refreshAds()},{passive:true});
window.addEventListener('common-ad-config',refreshAds);
window.addEventListener('storage',event=>{if(event.key==='common-v2-ad-config')refreshAds()});
