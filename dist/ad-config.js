// COMMON placement settings. No advertising provider or payment service is connected.
const KEY='common-v2-ad-config';
const SOURCES=['direct','house','google','affiliate','empty'];
const COLOURS=['lime','ink','lilac','coral'];
const CAMPUSES=['All campuses','SRM AP','VIT AP'];
export const adPages=[{id:'home',prefix:'HOME',label:'Home'},{id:'tools',prefix:'TOOLS',label:'Tools'},{id:'play',prefix:'PLAY',label:'Play'},{id:'campus',prefix:'CAMPUS',label:'Campus'},{id:'education',prefix:'EDU',label:'Education'},{id:'creators',prefix:'CREATORS',label:'Creators'},{id:'you',prefix:'SPACE',label:'My space'},{id:'tool',prefix:'TOOL',label:'Tool workspace'},{id:'game',prefix:'GAME',label:'Game workspace'}];
export const slots=adPages.flatMap(page=>{
 const task=['tool','game'].includes(page.id),list=[];
 const add=(device,position,index=1)=>{const code={top:'TOP',left:'L',right:'R',mid:'MID',bottom:'BOTTOM'}[position];list.push({id:`${page.prefix}-${device==='desktop'?'D':'M'}-${code}-${String(index).padStart(2,'0')}`,page:page.id,device,position,index,label:`${page.label} · ${device==='desktop'?'Desktop':'Mobile'} · ${{top:'Partner strip',left:'Left rail',right:'Right rail',mid:'Between sections',bottom:'After related content'}[position]}${['top','left','right'].includes(position)?' '+index:''}`,allowedSources:page.id==='you'||position==='top'||page.id==='game'&&['left','right'].includes(position)?['direct','house','affiliate','empty']:[...SOURCES]})};
 if(!task&&page.id!=='you'){for(let n=1;n<=3;n++){add('desktop','top',n);add('mobile','top',n)}}
 for(let n=1;n<=4;n++){add('desktop','left',n);add('desktop','right',n)}
 add('desktop',task?'bottom':'mid');add('mobile',task?'bottom':'mid');if(['play','education','you'].includes(page.id)){add('desktop','mid',2);add('mobile','mid',2)}return list;
});
const slotIndex=new Map(slots.map(slot=>[slot.id,slot]));
let cachedRaw,cachedConfig;
const safeText=(value,max,fallback='')=>typeof value==='string'?value.trim().slice(0,max):fallback;
export function safeAdURL(value){const s=safeText(value,2048);if(!s)return '';if(/^#(?:home|tools|play|campus|education|creators|about|you|roadmap|tool|game|legal|partner)(?:\/[a-zA-Z0-9_-]+)?$/.test(s))return s;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export const MAX_AD_IMAGE_BYTES=262144;
export function safeAdImage(value){
 if(typeof value!=='string'||value.length>Math.ceil(MAX_AD_IMAGE_BYTES/3)*4+40)return '';
 const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]*={0,2})$/.exec(value);
 if(!match||!match[2]||match[2].length%4)return '';
 const payload=match[2],bytes=payload.length/4*3-(payload.endsWith('==')?2:payload.endsWith('=')?1:0);
 if(bytes>MAX_AD_IMAGE_BYTES)return '';
 try{
  const raw=atob(payload),b=raw.slice(0,32),kind=match[1];
  const png=raw.length>=45&&[137,80,78,71,13,10,26,10].every((n,i)=>b.charCodeAt(i)===n)&&b.slice(12,16)==='IHDR'&&raw.slice(-8,-4)==='IEND';
  const jpeg=raw.length>=24&&b.charCodeAt(0)===255&&b.charCodeAt(1)===216&&b.charCodeAt(2)===255&&raw.charCodeAt(raw.length-2)===255&&raw.charCodeAt(raw.length-1)===217;
  const webp=raw.length>=30&&b.slice(0,4)==='RIFF'&&b.slice(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(b.slice(12,16))&&((b.charCodeAt(4)|(b.charCodeAt(5)<<8)|(b.charCodeAt(6)<<16)|(b.charCodeAt(7)<<24))>>>0)+8===raw.length;
  return (kind==='png'&&png||kind==='jpeg'&&jpeg||kind==='webp'&&webp)?value:'';
 }catch{return ''}
}
const safeDate=value=>{if(typeof value!=='string'||!value||!Number.isFinite(Date.parse(value)))return '';return new Date(value).toISOString()};
const number=(value,min,max,fallback)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Math.round(Number(value)))):fallback;
function defaultSlot(slot){const choice=(slot.index-1+(slot.position==='right'?2:0))%4;const ideas=[{title:'Big tasks. Smaller effort.',body:'Calculators, files and image tools for your everyday.',color:'lime',url:'#tools'},{title:'Your next chapter starts here.',body:'Find a learning path and take the first step.',color:'lilac',url:'#education'},{title:'Make room for a little play.',body:'A quick reset, or a game with your whole group.',color:'ink',url:'#play'},{title:'Find your next favourite.',body:'Courses, channels, music and useful discoveries.',color:'coral',url:'#creators'}];return {enabled:true,source:'house',creatives:slot.position==='top'?[]:[1,2].map(n=>({...ideas[(choice+n)%4],id:'house-'+((choice+n)%4),enabled:true})),rotationSeconds:12,...ideas[choice],campus:'All campuses',start:'',end:'',priority:50,frequency:3,googleSlotId:'',campaignId:'',updatedAt:''}}
function normalizeSlot(slot,raw){
 const base=defaultSlot(slot),present=raw&&typeof raw==='object'&&!Array.isArray(raw),x=present?raw:{};
 const source=Object.hasOwn(x,'source')?(slot.allowedSources.includes(x.source)?x.source:'empty'):base.source;
 const start=safeDate(x.start),end=safeDate(x.end);
 const invalidSchedule=!!((x.start&&!start)||(x.end&&!end)||(start&&end&&end<=start));
 const invalidCampus=Object.hasOwn(x,'campus')&&!CAMPUSES.includes(x.campus);
 return {
  enabled:!invalidSchedule&&!invalidCampus&&(typeof x.enabled==='boolean'?x.enabled:base.enabled),source,
  title:safeText(x.title,80,present?'':base.title),body:safeText(x.body,180,present?'':base.body),
  url:safeAdURL(Object.hasOwn(x,'url')?x.url:present?'':base.url),
  color:COLOURS.includes(x.color)?x.color:base.color,campus:CAMPUSES.includes(x.campus)?x.campus:base.campus,
  start,end,priority:number(x.priority,1,100,50),frequency:number(x.frequency,1,20,3),
  googleSlotId:/^\d{8,12}$/.test(String(x.googleSlotId||''))?String(x.googleSlotId):'',
  creatives:(Array.isArray(x.creatives)?x.creatives:present?[]:base.creatives).slice(0,5).map((creative,index)=>normalizeCreative(creative,index)).filter(Boolean),rotationSeconds:number(x.rotationSeconds,6,30,12),campaignId:safeText(x.campaignId,80),image:safeAdImage(x.image),imageName:safeText(x.imageName,120),updatedAt:safeDate(x.updatedAt)
 };
}
function normalizeCreative(raw,index){if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;return {id:safeText(raw.id,64,'creative-'+(index+1)).replace(/[^a-zA-Z0-9_-]/g,''),enabled:raw.enabled!==false,title:safeText(raw.title,80),body:safeText(raw.body,180),url:safeAdURL(raw.url),color:COLOURS.includes(raw.color)?raw.color:'lime',image:safeAdImage(raw.image),imageName:safeText(raw.imageName,120)}}
export function normalizeAdConfig(raw){
 const x=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const records=x.slots&&typeof x.slots==='object'&&!Array.isArray(x.slots)?x.slots:{};
 const normalized=slots.map(slot=>{
  // The preconfigured COMMON links belong only to the first-use state.
  // Never turn a published plan's missing or invalid inventory into house ads.
  const value=records[slot.id];
  const valid=value&&typeof value==='object'&&!Array.isArray(value);
  const data=raw===undefined?undefined:valid?value:{enabled:false,source:'empty'};
  return [slot.id,normalizeSlot(slot,data)];
 });
 return {version:2,enabled:typeof x.enabled==='boolean'?x.enabled:true,slots:Object.fromEntries(normalized)};
}
function readConfig(){
 let raw=null;try{raw=localStorage.getItem(KEY)}catch{}
 if(raw!==cachedRaw||!cachedConfig){
  cachedRaw=raw;
  try{cachedConfig=normalizeAdConfig(raw===null?undefined:JSON.parse(raw))}
  catch{cachedConfig=normalizeAdConfig({enabled:false})}
 }
 return cachedConfig;
}
export function getAdConfig(){const c=readConfig();return {...c,slots:Object.fromEntries(Object.entries(c.slots).map(([id,value])=>[id,{...value,creatives:value.creatives.map(c=>({...c}))}]))}}
export function saveAdConfig(config){const safe=normalizeAdConfig(config),raw=JSON.stringify(safe);localStorage.setItem(KEY,raw);cachedRaw=raw;cachedConfig=safe;window.dispatchEvent(new CustomEvent('common-ad-config',{detail:{enabled:safe.enabled}}));return getAdConfig()}
export function creativeReady(value){return !!value&&['direct','house','affiliate'].includes(value.source)&&!!safeText(value.title,80)&&!!safeAdURL(value.url)}
export function getSlot(id,now=Date.now()){
 const slot=slotIndex.get(id);if(!slot)return null;
 const c=readConfig(),x=c.slots[id];
 if(!c.enabled||!x.enabled||!creativeReady(x)||(x.start&&Date.parse(x.start)>now)||(x.end&&Date.parse(x.end)<=now))return null;
 return {...slot,...x,allowedSources:[...slot.allowedSources],creatives:x.creatives.map(creative=>({...creative}))};
}
export function getSlotCreatives(id,now=Date.now()){
 const c=getSlot(id,now);
 if(!c)return [];
 const ids=new Set(['primary']),list=[{...c,creativeId:'primary'}];
 for(const item of c.creatives||[]){
  if(!item.enabled||!item.title||!safeAdURL(item.url)||!item.id||ids.has(item.id))continue;
  ids.add(item.id);
  list.push({...c,...item,id:c.id,creativeId:item.id,source:c.source});
 }
 return distinctMessages(list);
}
export function slotFor(page,device,position,index=1){return slots.find(s=>s.page===page&&s.device===device&&s.position===position&&s.index===index)||null}

// Use the normalized campaign identity independently of its placement and
// creative IDs. House links only share a pool when their message also matches.
const messageKey = c => JSON.stringify([c.url, c.title.trim().replace(/\s+/g, ' ').toLowerCase()]);
function duplicates(a,b){
 return messageKey(a)===messageKey(b)||Boolean(a.campaignId&&a.campaignId===b.campaignId);
}
function distinctMessages(entries){
 const used=new Set();
 return entries.filter(c=>{
  const key=messageKey(c);
  if(used.has(key))return false;
  used.add(key);return true;
 });
}

export function selectFeatured(entries){
 const chosen=[];
 for(const entry of entries){
  if(!entry.c||chosen.some(other=>duplicates(other.c,entry.c)))continue;
  chosen.push(entry);
 }
 return chosen;
}

// A pair of visible rails must stay distinct even if one is paused, has a
// shorter timer, or is in reduced-motion mode. Partition shared messages once
// per render rather than polling layouts to coordinate active slides.
export function planRails(left,right,featured=[]){
 const prepare=rows=>rows.map(row=>({...row,items:distinctMessages(row.items).filter(c=>
  !featured.some(({c:top})=>(top.source!=='house'||c.source!=='house'||c.campaignId)&&duplicates(top,c))
 )})).filter(row=>row.items.length);
 const pending={left:prepare(left),right:prepare(right)},plan={left:[],right:[]};
 while(pending.left.length||pending.right.length){
  const a=pending.left[0],b=pending.right[0];
  if(!a||!b){
   const side=a?'left':'right';
   plan[side].push(...pending[side]);break;
  }
  if(a.items[0].campaignId&&a.items[0].campaignId===b.items[0].campaignId||
    a.items.length===1&&b.items.length===1&&duplicates(a.items[0],b.items[0])){
   pending[a.items[0].priority<b.items[0].priority?'left':'right'].shift();
   continue;
  }
  const common=a.items.filter(x=>b.items.some(y=>duplicates(x,y)));
  const l=a.items.filter(x=>!common.includes(x)),r=b.items.filter(x=>!common.some(y=>duplicates(x,y)));
  for(const x of common){
   const y=b.items.find(c=>duplicates(x,c));
   // Prefer the first slot's configured lead, unless the other slot has
   // no alternative. Preserve playlist order after assigning shared items.
   const toLeft=(!l.length&&r.length)||(l.length&&r.length&&x===a.items[0])||
    (l.length===r.length?y!==b.items[0]||x===a.items[0]:l.length<r.length);
   if(toLeft)l.push(x);else r.push(y);
  }
  plan.left.push({...a,items:a.items.filter(x=>l.includes(x))});
  plan.right.push({...b,items:b.items.filter(x=>r.includes(x))});
  pending.left.shift();pending.right.shift();
 }
 return plan;
}

// Indic combining marks should not consume a separate character allowance.
export function fitsRail(text){
 const words=String(text).trim().split(/\s+/u);
 const length=word=>Array.from(word.replace(/\p{Mark}/gu,'')).length;
 return length(String(text).trim())<=44&&words.every(word=>length(word)<=13);
}
