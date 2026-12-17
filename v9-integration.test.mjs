import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {SESSION_KEY,SESSION_TTL,createReviewSession,createSession,readSession,clearSession,campusFromEmail,routeAllowed,safeReturnTo} from './dist/auth.js';
import {safeURL,notificationTarget} from './dist/experience.js';
import {httpsURL,catalogue,platformFor} from './dist/discovery-data.js';
import {render as renderWorkspace,workspacePermission,workspacePages} from './dist/manage.js';
import {canManagePlacement,render as renderAdStudio} from './dist/ad-studio.js';
import {render as renderCommunity} from './dist/community.js';
import {spaceId,storageKey,readStored} from './dist/local-space.js';
import {translateDOM,addTranslations,validLanguage} from './dist/i18n.js';

const base=dirname(fileURLToPath(import.meta.url)),dist=resolve(base,'dist');
const source=name=>readFileSync(resolve(dist,name),'utf8');
const now=Date.parse('2026-12-15T12:00:00Z');
function storage(){const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}

// Run production core normalization rather than maintaining a second schema in tests.
function coreData(records={}){
  const code=source('core.js'),from=code.indexOf('const esc='),to=code.indexOf('\nconst save=',from);
  assert.ok(from>=0&&to>from);
  const box=vm.createContext({localStorage:{},readSession:()=>null,readStored:(_storage,key)=>Object.hasOwn(records,key)?JSON.stringify(records[key]):null});
  vm.runInContext(code.slice(from,to)+';globalThis.coreRead=read;globalThis.coreEsc=esc;',box);
  return {read:box.coreRead,esc:box.coreEsc};
}
function context(records={},overrides={}){
  return {...coreData(records),icon:()=>'',sponsor:()=>'',isSaved:()=>false,can:()=>true,t:x=>x,
    state:{role:'owner',campus:'SRM AP',profile:{name:'PSY',email:'owner@example.com'},prefs:{theme:'light',language:'en'},session:{profile:{email:'owner@example.com'}}},
    route:'owner',id:'overview',...overrides};
}
function teamContext({teamRole='Content editor',teamCampus='SRM AP',teamPages,teamActions}={},records={},id='content'){
  const session={teamRole,teamCampus,profile:{email:'team@example.com'},...(teamPages?{teamPages}:{}),...(teamActions?{teamActions}:{})};
  return context(records,{route:'team',id,state:{role:'team',campus:'SRM AP',profile:session.profile,session}});
}
function published(records,patch={}){
  const code=source('core.js'),from=code.indexOf('function publishedContent('),to=code.indexOf('\nfunction initCarousel(',from);
  assert.ok(from>=0&&to>from);
  class Clock extends Date{static now(){return now}}
  const box=vm.createContext({...coreData({'studio-content':records}),route:'home',routeId:'',browseCampus:'SRM AP',state:{campus:'SRM AP'},adViewMode:'public',safeURL,icon:()=>'',Date:Clock,...patch});
  vm.runInContext(code.slice(from,to),box);return box.publishedContent();
}

test('college detection uses exact supported email domains, not suffix lookalikes',()=>{
  assert.equal(campusFromEmail('Student@SRMAP.EDU.IN'),'SRM AP');
  assert.equal(campusFromEmail('s@vitapstudent.ac.in'),'VIT AP');
  for(const email of ['s@evil-srmap.edu.in','s@srmap.edu.in.evil.com','s@srmap.edu.in@evil.com','s@srmap.edu.in\nX','s@example.com'])assert.equal(campusFromEmail(email),null,email);
});
test('local review sessions expire exactly at the TTL and clear malformed storage',()=>{
  const s=storage();const row=createReviewSession('student',s,now);
  assert.equal(row.demo,true);assert.equal(readSession(s,now+SESSION_TTL-1).role,'student');
  assert.equal(readSession(s,now+SESSION_TTL),null);assert.equal(s.getItem(SESSION_KEY),null);
  for(const raw of ['{','null','[]','x'.repeat(2049),JSON.stringify({...row,role:'__proto__'}),JSON.stringify({...row,demo:false}),JSON.stringify({...row,issuedAt:now+120000,expiresAt:now+120000+SESSION_TTL})]){s.setItem(SESSION_KEY,raw);assert.equal(readSession(s,now),null);assert.equal(s.getItem(SESSION_KEY),null);}
});
test('session creation rejects malformed roles/profiles and sign-out removes its session',()=>{
  const s=storage();assert.throws(()=>createSession('administrator',{name:'X',email:'a@example.com'},s,now));
  assert.throws(()=>createSession('student',{name:'X',email:'a@example.com'},s,now));
  assert.throws(()=>createSession('owner',{name:{},email:'a@example.com'},s,now));
  createReviewSession('owner',s,now);assert.equal(clearSession(s),true);assert.equal(readSession(s,now),null);
});
test('route gates reject workspace crossovers, private notes and forged route strings',()=>{
  assert.equal(routeAllowed('owner','owner'),true);assert.equal(routeAllowed('vendor','vendor'),true);
  for(const role of ['student','vendor','team',null])assert.equal(routeAllowed('owner',role),false);
  assert.equal(routeAllowed('team','vendor'),false);assert.equal(routeAllowed('vendor','team'),false);
  for(const role of ['vendor','team',null])for(const route of ['you/preferences','plan','tool/notes','tool/daily-plan'])assert.equal(routeAllowed(route,role),false,role+':'+route);
  for(const route of ['https://evil.com','//evil.com','#owner/../../auth','javascript:alert(1)','tool/scientific/extra','home?role=owner'])assert.equal(routeAllowed(route,'owner'),false,route);
  assert.equal(routeAllowed('legal/privacy',null),true);assert.equal(routeAllowed('partner/creators',null),true);
});
test('post-login destinations cannot escape the site or escalate the chosen role',()=>{
  for(const value of ['https://evil.com','//evil.com','owner','adstudio','#auth/owner','tools/../../owner'])assert.equal(safeReturnTo(value,'student'),'home',value);
  assert.equal(safeReturnTo('#tool/scientific','student'),'tool/scientific');assert.equal(safeReturnTo('you/saved','student'),'you/saved');
});
test('personal storage uses account namespaces and does not fall through to an unclaimed legacy account',()=>{
  const a={role:'student',profile:{email:'a@srmap.edu.in'}},b={role:'student',profile:{email:'b@srmap.edu.in'}},s=storage();
  assert.notEqual(spaceId(a),spaceId(b));assert.notEqual(storageKey('notes',a),storageKey('notes',b));
  assert.equal(storageKey('studio-content',a),storageKey('studio-content',b));
  s.setItem('common-v2-notes','legacy private note');assert.equal(readStored(s,'notes',b),null);
  s.setItem('common-v6-legacy-owner',spaceId(a));assert.equal(readStored(s,'notes',a),'legacy private note');assert.equal(readStored(s,'notes',b),null);
});
test('external destinations reject unsafe protocols, credentials and control characters',()=>{
  for(const guard of [safeURL,httpsURL]){
    assert.equal(guard('https://example.com/a?next=x&y=1'),'https://example.com/a?next=x&y=1');
    for(const value of ['javascript:alert(1)','data:text/html,<script>','http://example.com','//example.com','https://user:pass@example.com','https://example.com/\nnext',null,{toString:null}])assert.equal(guard(value),'');
  }
  assert.equal(platformFor('https://instagram.com.evil.com/page'),'Website');assert.equal(platformFor('https://www.instagram.com/page'),'Instagram');
});
test('notification deep links are internal and constrained to known route prefixes',()=>{
  assert.equal(notificationTarget('#tool/scientific'),'tool/scientific');
  for(const value of ['https://example.com','//example.com','javascript:alert(1)','home?x=1','tool/../../owner','unknown/route',null])assert.equal(notificationTarget(value),'');
});
test('workspace editing intersects role, page, campus and explicitly assigned actions',()=>{
  const c=teamContext({teamPages:['education'],teamActions:['view','edit']});
  const item={page:'education',campus:'SRM AP'};
  assert.equal(workspacePermission(c,'content','view',item),true);assert.equal(workspacePermission(c,'content','edit',item),true);
  assert.equal(workspacePermission(c,'content','create',item),false);assert.equal(workspacePermission(c,'content','publish',item),false);
  assert.equal(workspacePermission(c,'content','edit',{...item,page:'creators'}),false);
  assert.equal(workspacePermission(c,'content','edit',{...item,campus:'VIT AP'}),false);
  assert.equal(workspacePermission(c,'content','edit',{...item,campus:'All campuses'}),false);
  assert.equal(workspacePermission(c,'content','view',{...item,campus:'All campuses'}),true);
});
test('team grants cannot create role capabilities or permit an empty page assignment',()=>{
  const c=teamContext({teamRole:'Finance',teamPages:['home'],teamActions:['view','edit','publish']});
  assert.equal(workspacePermission(c,'campaigns','edit',{page:'home',campus:'SRM AP'}),false);
  assert.equal(workspacePermission(c,'content','view',{page:'home',campus:'SRM AP'}),false);
  const none=teamContext({teamPages:[],teamActions:['view','edit']});assert.equal(workspacePermission(none,'content','edit'),false);
  assert.deepEqual(workspacePages(none),[]);
});
test('vendor mutations cannot change another vendor campaign or approve a campaign',()=>{
  const profile={email:'partner@example.com'},c=context({}, {route:'vendor',state:{role:'vendor',session:{profile}}});
  assert.equal(workspacePermission(c,'campaigns','edit',{vendorId:'vendor:partner@example.com'}),true);
  assert.equal(workspacePermission(c,'campaigns','edit',{vendorId:'vendor:other@example.com'}),false);
  assert.equal(workspacePermission(c,'campaigns','publish',{vendorId:'vendor:partner@example.com'}),false);
  assert.equal(workspacePermission(c,'settings','edit'),false);
});
test('placement authorization rejects unknown slots and non-advertising account roles',()=>{
  const owner=context();assert.equal(canManagePlacement(owner,{id:'HOME-D-L-01',campus:'All campuses'},'publish'),true);
  assert.equal(canManagePlacement(owner,{id:'UNKNOWN-D-L-01',campus:'SRM AP'},'edit'),false);
  assert.equal(canManagePlacement(owner,{id:'HOME-D-L-01',campus:'SRM AP'},'unknown'),false);
  for(const role of ['student','vendor',null])assert.equal(canManagePlacement(context({}, {state:{role}}),{id:'HOME-D-L-01'},'edit'),false);
});
test('placement mutation permissions intersect page, campus and each explicit action',()=>{
  const c=teamContext({teamRole:'Ad manager',teamPages:['campus'],teamActions:['view','edit']});
  const slot={id:'CAMPUS-D-L-01',campus:'SRM AP'};
  assert.equal(canManagePlacement(c,slot,'edit'),true);assert.equal(canManagePlacement(c,slot,'view'),true);
  for(const action of ['create','reorder','archive','publish'])assert.equal(canManagePlacement(c,slot,action),false,action);
  assert.equal(canManagePlacement(c,{...slot,campus:'VIT AP'},'edit'),false);
  assert.equal(canManagePlacement(c,{...slot,campus:'All campuses'},'edit'),false);
  assert.equal(canManagePlacement(c,{id:'HOME-D-L-01',campus:'SRM AP'},'edit'),false);
  assert.equal(canManagePlacement(teamContext({teamRole:'Content editor',teamPages:['campus'],teamActions:['view','edit']}),slot,'edit'),false);
});
test('individual game/tool ad placements inherit the assigned Play/Tools page permission',()=>{
  const c=teamContext({teamRole:'Ad manager',teamPages:['tools','play'],teamActions:['view','edit','publish']});
  assert.equal(canManagePlacement(c,{id:'TOOL-D-BOTTOM-01',campus:'SRM AP'},'publish'),true);
  assert.equal(canManagePlacement(c,{id:'GAME-D-BOTTOM-01',campus:'SRM AP'},'publish'),true);
  assert.equal(canManagePlacement(c,{id:'EDU-D-MID-01',campus:'SRM AP'},'publish'),false);
});
test('team Ad Studio exposes only assigned pages and cannot toggle global ad inventory',()=>{
  const c=teamContext({teamRole:'Ad manager',teamPages:['campus'],teamActions:['view','edit']});
  const html=renderAdStudio({...c,route:'adstudio'}),pageSelect=html.match(/<select id="as-page"[^>]*>([\s\S]*?)<\/select>/)?.[1];
  assert.ok(pageSelect);assert.match(pageSelect,/value="campus"/);assert.doesNotMatch(pageSelect,/value="(?:home|tools|creators|you)"/);
  assert.match(html,/<button[^>]+id="as-master"[^>]+disabled/);
  assert.match(html,/<select name="campus"[^>]+disabled/);
});
test('campus-wide moderation records do not expose edit actions to a single-campus moderator',()=>{
  const item={id:'global',title:'Global review',type:'Event',campus:'All campuses',status:'Pending'};
  const c=teamContext({teamRole:'Campus moderator'}, {'studio-moderation':[item]},'moderation');
  assert.equal(workspacePermission(c,'moderation','edit',item),false);
  assert.doesNotMatch(renderWorkspace(c),/data-mg-action="moderate"/);
});
test('corrupt managed roles cannot resolve inherited object properties and break People',()=>{
  for(const role of ['__proto__','constructor','toString'])assert.doesNotThrow(()=>renderWorkspace(context({'studio-team':[{id:'x',name:'Unknown',role}]},{id:'people'})),role);
});
test('malformed managed text and dates cannot crash content/audit rendering',()=>{
  for(const [key,row,id] of [['studio-content',{id:'x',title:{toString:{}}},'content'],['studio-audit',{id:'x',date:{toString:{}}},'audit']])assert.doesNotThrow(()=>renderWorkspace(context({[key]:[null,[],1,row]},{id})),key);
});
test('published content respects canonical publishing time and status, including legacy schedules',()=>{
  const row={id:'x',title:'Scheduled lesson',page:'home',status:'Published',campus:'SRM AP'};
  assert.equal(published([{...row,scheduledAt:'2026-12-16T12:00:00Z'}]),'');
  assert.equal(published([{...row,scheduledAt:'invalid'}]),'');
  assert.equal(published([{...row,schedule:'2026-12-16T12:00:00Z'}]),'');
  assert.equal(published([{...row,status:'Scheduled',scheduledAt:'2026-12-14T12:00:00Z'}]),'');
  assert.match(published([{...row,scheduledAt:'2026-12-15T12:00:00Z'}]),/Scheduled lesson/);
});
test('published content limits audience, exact page targets, order and count',()=>{
  const row={title:'Published',page:'campus',status:'Published',campus:'VIT AP'};
  assert.equal(published([row]),'');assert.equal(published([row],{route:'campus'}),'');
  assert.match(published([row],{route:'campus',browseCampus:'VIT AP'}),/Published/);
  const records=Array.from({length:12},(_,i)=>({title:'Item '+i,page:'home',status:'Published',order:12-i}));
  const html=published(records);assert.equal((html.match(/class="published-card"/g)||[]).length,8);assert.ok(html.indexOf('Item 11')<html.indexOf('Item 10'));
});
test('published managed text escapes HTML and rejects executable destination URLs',()=>{
  const html=published([{title:'<img src=x onerror=alert(1)>',summary:'</p><script>x</script>',page:'home',status:'Published',url:'javascript:alert(1)'}]);
  assert.doesNotMatch(html,/<img|<script|href="javascript:/);assert.match(html,/&lt;img/);assert.match(html,/&lt;script/);
});
test('creator catalogue only returns approved, current, campus-relevant HTTPS destinations',()=>{
  const row={id:'a',title:'A useful account',business:'An account',url:'https://instagram.com/useful',status:'Approved',placement:'CREATORS-DIRECTORY',page:'creators',campus:'SRM AP',source:'direct'};
  const c=context({'studio-campaigns':[row,{...row,id:'b',url:'https://example.com/b',status:'Draft'},{...row,id:'c',url:'https://example.com/c',campus:'VIT AP'},{...row,id:'d',url:'javascript:alert(1)'},{...row,id:'e',url:'https://example.com/e',start:'2026-12-16'},{...row,id:'f',url:'https://example.com/f',end:'2026-12-14'},null]});
  const items=catalogue(c,now);assert.equal(items.length,1);assert.equal(items[0].url,row.url);assert.equal(items[0].paid,true);
});
test('My space only asks for distinct ad placements on its overview',()=>{
  const requested=[];let c=context({}, {route:'you',id:'continue',sponsor:p=>(requested.push(p),'')});
  renderCommunity(c);assert.deepEqual(requested,['inline','banner']);
  for(const id of ['saved','drafts','preferences']){requested.length=0;c={...c,id};const html=renderCommunity(c);assert.deepEqual(requested,[]);assert.match(html,/data-private-view="true"/);}
});
test('malformed private draft and goal values cannot crash My space or execute markup',()=>{
  const records={'campus-drafts':[{id:'bad',text:{toString:{}}},{id:'valid',kind:{toString:{}},text:'<img src=x onerror=alert(1)>'}], 'personal-goals':[{id:'bad',title:{toString:{}}},{id:'good',title:'A useful goal',done:'false'}]};
  const c=context(records,{route:'you',id:'drafts'});let html;assert.doesNotThrow(()=>{html=renderCommunity(c)});assert.doesNotMatch(html,/<img src=x/);assert.match(html,/&lt;img/);
  assert.doesNotThrow(()=>{html=renderCommunity({...c,id:'continue'})});assert.match(html,/A useful goal/);assert.doesNotMatch(html,/class="cm-goal-item done"/);
});

// Minimal DOM-shaped text tree: selector filtering and option values match browser behavior.
function translationHarness(t){
  const previous={document:globalThis.document,NodeFilter:globalThis.NodeFilter};
  class Element{
    constructor(tag,text,attrs={}){this.tagName=tag;this.attrs={...attrs};this.nodeType=1;this.text={nodeType:3,nodeValue:text,parentElement:this};this.childNodes=[this.text];}
    hasAttribute(k){return Object.hasOwn(this.attrs,k)}getAttribute(k){return this.attrs[k]??null}setAttribute(k,v){this.attrs[k]=String(v)}removeAttribute(k){delete this.attrs[k]}
    get value(){return this.hasAttribute('value')?this.attrs.value:this.text.nodeValue}
    matches(selector){return selector.split(',').some(s=>{s=s.trim();if(/^[a-z]+$/i.test(s))return s.toUpperCase()===this.tagName;const m=s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);return !!m&&this.hasAttribute(m[1])&&(m[2]===undefined||this.getAttribute(m[1])===m[2]);})}
    closest(selector){return this.matches(selector)?this:null;}
    querySelectorAll(){return []}
  }
  const root={nodeType:1,children:[],hasAttribute:()=>false,getAttribute:()=>null,matches:()=>false,closest:()=>null,querySelectorAll(selector){return this.children.filter(x=>x.matches(selector))}};
  globalThis.NodeFilter={SHOW_TEXT:4};globalThis.document={documentElement:{dataset:{}},createTreeWalker(target){let i=0;return {nextNode:()=>target.children[i++]?.text||null}}};
  t.after(()=>{for(const [k,v]of Object.entries(previous)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}});
  return {root,add:(tag,text,attrs)=>{const node=new Element(tag,text,attrs);root.children.push(node);return node}};
}
test('language options are the six requested modes with a stable fallback',()=>{
  for(const x of ['en','te','te-en','hi','hi-en','te-Latn'])assert.equal(validLanguage(x),x);for(const x of ['fr','__proto__',null,{}])assert.equal(validLanguage(x),'en');
});
test('translating an option without explicit value preserves its original submitted value',t=>{
  const h=translationHarness(t);addTranslations({'Integration choice':['ఎంపిక','Choice ఎంపిక','विकल्प','Choice चुनें','Enchukondi']});
  const option=h.add('OPTION','Integration choice');translateDOM(h.root,'hi');assert.equal(option.text.nodeValue,'विकल्प');assert.equal(option.value,'Integration choice');
  translateDOM(h.root,'te');assert.equal(option.text.nodeValue,'ఎంపిక');assert.equal(option.value,'Integration choice');
  translateDOM(h.root,'hi-en');assert.equal(option.text.nodeValue,'Choice चुनें');assert.equal(option.value,'Integration choice');
  translateDOM(h.root,'te-Latn');assert.equal(option.text.nodeValue,'Enchukondi');assert.equal(option.value,'Integration choice');
  translateDOM(h.root,'en');assert.equal(option.text.nodeValue,'Integration choice');assert.equal(option.value,'Integration choice');
});
test('translation localizes placeholder labels but preserves option values and private text controls',t=>{
  const h=translationHarness(t);addTranslations({'Integration choice':['ఎంపిక','Choice ఎంపిక','विकल्प']});
  const explicit=h.add('OPTION','Integration choice',{value:'canonical-id'}),placeholder=h.add('OPTION','Integration choice',{value:''}),privateText=h.add('SPAN','Integration choice',{translate:'no'}),input=h.add('INPUT','Integration choice',{value:'user value',placeholder:'Integration choice'}),note=h.add('TEXTAREA','Integration choice');
  translateDOM(h.root,'hi');assert.equal(explicit.value,'canonical-id');assert.equal(explicit.text.nodeValue,'विकल्प');assert.equal(placeholder.value,'');assert.equal(placeholder.text.nodeValue,'विकल्प');assert.equal(privateText.text.nodeValue,'Integration choice');assert.equal(input.value,'user value');assert.equal(input.getAttribute('placeholder'),'विकल्प');assert.equal(note.text.nodeValue,'Integration choice');
});
test('every offline manifest entry exists and resolves inside dist',()=>{
  const sw=source('sw.js'),match=sw.match(/const FILES=(\[[\s\S]*?\]);/);assert.ok(match);
  const files=vm.runInNewContext(match[1]);assert.equal(new Set(files).size,files.length);
  for(const file of files){const path=resolve(dist,file==='./'?'index.html':file);assert.ok(path.startsWith(dist+'/'),file);assert.ok(existsSync(path),file);}
  const manifest=JSON.parse(source('manifest.webmanifest'));for(const icon of manifest.icons)assert.ok(existsSync(resolve(dist,icon.src)),icon.src);
});
test('every relative JavaScript dependency is present and included in the offline pack',()=>{
  const sw=source('sw.js'),files=new Set(vm.runInNewContext(sw.match(/const FILES=(\[[\s\S]*?\]);/)[1]).map(x=>x.replace(/^\.\//,'')));
  for(const file of readdirSync(dist).filter(x=>x.endsWith('.js')&&x!=='sw.js')){
    const code=source(file),imports=[...code.matchAll(/(?:from\s*|import\s*\(\s*)['"](\.\/[^'"]+\.js)['"]/g)].map(m=>m[1]);
    for(const name of imports){assert.ok(existsSync(resolve(dist,name)),file+' → '+name);assert.ok(files.has(name.replace(/^\.\//,'')),file+' offline dependency '+name);}
  }
});
test('published runtime contains no video/iframe embedding or external executable imports',()=>{
  for(const file of readdirSync(dist).filter(x=>/\.(?:js|html)$/.test(x))){const code=source(file);assert.doesNotMatch(code,/<\s*(?:video|iframe)\b/i,file);assert.doesNotMatch(code,/createElement\s*\(\s*['"](?:video|iframe)['"]/i,file);assert.doesNotMatch(code,/(?:from\s*|import\s*\(\s*)['"]https?:\/\//i,file);}
});
