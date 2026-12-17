// Small, dependency-free shared interactions.
export function safeURL(value){try{const text=String(value||'').trim();if(text.length>2048||/[\u0000-\u001f\u007f]/.test(text))return '';const u=new URL(text);if(u.protocol!=='https:'||u.username||u.password)return '';return u.href}catch{return ''}}
const PREFIX='common-v2-';
let storageAdapter=null;
export function configureNotificationStorage(adapter){storageAdapter=adapter&&typeof adapter.read==='function'&&typeof adapter.save==='function'?adapter:null;}
function get(key,fallback){try{if(storageAdapter)return storageAdapter.read(key,fallback);const v=JSON.parse(localStorage.getItem(PREFIX+key));return v??fallback}catch{return fallback}}
function put(key,value){try{if(storageAdapter){storageAdapter.save(key,value);return JSON.stringify(storageAdapter.read(key,null))===JSON.stringify(value);}localStorage.setItem(PREFIX+key,JSON.stringify(value));return true}catch{return false}}
export function notificationTarget(value){if(typeof value!=='string'||value.length>180)return '';const target=value.replace(/^#/,'');if(!/^[a-z]+(?:\/[a-zA-Z0-9_-]+)?$/.test(target))return '';return ['home','tools','tool','play','game','campus','education','roadmap','creators','about','you','plan','owner','team','vendor','workspace','adstudio','legal'].includes(target.split('/')[0])?target:'';}
function notifications(){const v=get('notifications',[]);return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.body==='string').slice(0,40).map(x=>({...x,target:notificationTarget(x.target),read:x.read===true})):[]}
function preferences(){const value=get('notification-prefs',{}),p=value&&typeof value==='object'?value:{};return {sound:p.sound===true,updates:p.updates!==false,promotions:p.promotions===true}}
let audioContext;
async function chime(){try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime;o.type='sine';o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(880,t+.1);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.23);o.connect(g);g.connect(audioContext.destination);o.start(t);o.stop(t+.25);o.onended=()=>{o.disconnect();g.disconnect()};return true}catch{return false}}
export function notify(title,body,kind='update',target=''){
 const p=preferences(),type=kind==='promotions'?'promotion':kind==='workspace'?'campaign':kind;
 if(type==='promotion'&&!p.promotions||type!=='promotion'&&!p.updates)return;
 const row={id:crypto.randomUUID(),title:String(title).slice(0,100),body:String(body).slice(0,400),kind:['update','promotion','campaign','system'].includes(type)?type:'update',target:notificationTarget(target),read:false,date:new Date().toISOString()};
 if(!put('notifications',[row,...notifications()].slice(0,40)))return;
 window.dispatchEvent(new Event('common-notifications'));
 if(p.sound&&document.visibilityState==='visible'&&navigator.userActivation?.hasBeenActive)chime();
 return row.id;
}
export function unreadCount(){return notifications().filter(n=>!n.read).length}
export function openNotifications(ctx){
 let filter='all',settingsOpen=false;
 const {esc,icon,modal,toast}=ctx;
 const announce=()=>window.dispatchEvent(new Event('common-notifications'));
 const draw=()=>{
  const old=document.querySelector('#app-dialog .notification-settings');if(old)settingsOpen=old.open;
  const all=notifications(),rows=filter==='unread'?all.filter(n=>!n.read):all,p=preferences();
  modal('Your updates',`<div class="notification-toolbar"><div class="notification-tabs"><button class="chip ${filter==='all'?'active':''}" data-n-filter="all" aria-pressed="${filter==='all'}">All</button><button class="chip ${filter==='unread'?'active':''}" data-n-filter="unread" aria-pressed="${filter==='unread'}">Unread <span>${all.filter(n=>!n.read).length}</span></button></div><button class="text-link" data-n-read-all ${!all.some(n=>!n.read)?'disabled':''}>Mark all read</button></div><div class="notification-list">${rows.length?rows.map(n=>{const date=new Date(n.date);return `<article class="notification-row ${n.read?'':'is-unread'}"><span class="notification-symbol">${icon(n.kind==='campaign'?'briefcase':n.kind==='promotion'?'sparkles':'bell')}</span><div><h3>${n.target?`<button class="notification-open" data-n-open="${esc(n.id)}" aria-label="Open ${esc(n.title)}">${esc(n.title)}</button>`:esc(n.title)}</h3><p>${esc(n.body)}</p>${Number.isFinite(date.getTime())?`<small>${esc(date.toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'Asia/Kolkata'}))}</small>`:''}</div><button class="icon-button" data-n-read="${esc(n.id)}" aria-label="${n.read?'Mark unread':'Mark read'}: ${esc(n.title)}">${icon(n.read?'check':'circle')}</button></article>`}).join(''):`<div class="notification-empty"><span>${icon('bell')}</span><h3>${filter==='unread'?'All caught up.':'Nothing new, for now.'}</h3><p>Your activity updates will appear here.</p></div>`}</div><details class="notification-settings" ${settingsOpen?'open':''}><summary>Notification preferences ${icon('settings')}</summary><label><span>Activity updates</span><input type="checkbox" data-n-pref="updates" ${p.updates?'checked':''}></label><label><span>Promotions from COMMON</span><input type="checkbox" data-n-pref="promotions" ${p.promotions?'checked':''}></label><label><span>Notification sound</span><input type="checkbox" data-n-pref="sound" ${p.sound?'checked':''}></label><div class="notification-actions"><button class="button secondary small" data-n-test>Test sound</button><button class="text-link" data-n-clear ${!all.length?'disabled':''}>Clear history</button></div><p class="fine">In-app updates on this device.</p></details>`,d=>{
   d.querySelectorAll('[data-n-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.nFilter;draw()});
   d.querySelector('[data-n-read-all]').onclick=()=>{put('notifications',all.map(n=>({...n,read:true})));announce();draw()};
   d.querySelectorAll('[data-n-read]').forEach(b=>b.onclick=()=>{put('notifications',all.map(n=>n.id===b.dataset.nRead?{...n,read:!n.read}:n));announce();draw()});
   d.querySelectorAll('[data-n-open]').forEach(b=>b.onclick=()=>{const item=all.find(n=>n.id===b.dataset.nOpen),target=notificationTarget(item?.target);if(!target)return;put('notifications',all.map(n=>n.id===item.id?{...n,read:true}:n));announce();ctx.closeModal();ctx.navigate(target)});
   d.querySelectorAll('[data-n-pref]').forEach(b=>b.onchange=()=>{const next={...preferences(),[b.dataset.nPref]:b.checked};if(!put('notification-prefs',next)){b.checked=!b.checked;toast('This browser could not save the preference.');return;}if(b.dataset.nPref==='sound'&&b.checked)chime()});
   d.querySelector('[data-n-test]').onclick=async()=>toast(await chime()?'Sound played.':'Sound is unavailable in this browser.');
   d.querySelector('[data-n-clear]').onclick=()=>{put('notifications',[]);announce();draw()};
  });
 };
 draw();
}
export function relatedDiscovery(ctx){
 const map={tools:[['creators','Find a useful channel','youtube'],['education','Give your next skill a direction','book']],play:[['campus','Bring your people together','campus'],['creators/music','Discover something to listen to','music']],campus:[['creators','Meet the creators','sparkles'],['education','Find your next chapter','book']],education:[['creators','Explore learning discoveries','youtube'],['tool/focus','Make room for a little progress','timer']],you:[['creators/saved','Open your discovery collection','pin'],['tool/notes','Keep a quick note','book']]};
 const rows=map[ctx.route];return rows?`<section class="next-discover"><div><h2>Keep exploring.</h2></div><div>${rows.map(([path,title,ic])=>`<a href="#${path}" data-nav="${path}"><span class="next-icon">${ctx.icon(ic)}</span><strong>${title}</strong></a>`).join('')}</div></section>`:'';
}
