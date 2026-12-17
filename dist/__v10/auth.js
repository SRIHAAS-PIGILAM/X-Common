import {setText} from './i18n.js';
import {icon as commonIcon} from './icons.js';

// These are explicitly local demonstration sessions, never authentication tokens.
export const SESSION_KEY='common-v5-session';
export const SESSION_TTL=8*60*60*1000;
export const AUTH_ROLES=Object.freeze(['student','vendor','team','owner']);
const CAMPUS_DOMAINS=Object.freeze({'srmap.edu.in':'SRM AP','vitapstudent.ac.in':'VIT AP'});
const ROLE_DETAILS=Object.freeze({
  student:{name:'Student',icon:'campus',landing:'home'},
  vendor:{name:'Vendor or client',icon:'briefcase',landing:'vendor'},
  team:{name:'Team member',icon:'building',landing:'team'},
  owner:{name:'Owner',icon:'shield',landing:'owner'}
});
const REVIEW_IDENTITIES=Object.freeze({
  student:Object.freeze({name:'Student',email:'review.student@srmap.edu.in'}),
  vendor:Object.freeze({name:'Campus partner',email:'partner@common.example'}),
  team:Object.freeze({name:'Team member',email:'team@common.example'}),
  owner:Object.freeze({name:'PSY',email:'owner@common.example'})
});
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const browserStorage=()=>{try{return typeof sessionStorage==='undefined'?null:sessionStorage}catch{return null}};
const normalRole=value=>value==='client'?'vendor':AUTH_ROLES.includes(value)?value:null;
const cleanEmail=value=>typeof value==='string'?value.trim().toLowerCase():'';
const validEmail=value=>value.length<=254&&value.split('@')[0]?.length<=64&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(value);

export function campusFromEmail(value){
  const email=cleanEmail(value);
  return validEmail(email)?CAMPUS_DOMAINS[email.split('@')[1]]||null:null;
}

function cleanProfile(role,profile){
  if(!profile||typeof profile!=='object'||Array.isArray(profile))throw new Error('Please enter your name and email.');
  const name=typeof profile.name==='string'?profile.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().replace(/\s+/g,' '):'';
  const email=cleanEmail(profile.email);
  if(!name||name.length>48)throw new Error('Use a name between 1 and 48 characters.');
  if(!validEmail(email))throw new Error('Enter a valid email address.');
  const campus=campusFromEmail(email);
  if(role==='student'&&!campus)throw new Error('Use an SRM AP or VIT AP college email.');
  return {name,email,...(role==='student'?{campus}:{})};
}

export function readSession(storage=browserStorage(),now=Date.now()){
  try{
    const raw=storage?.getItem(SESSION_KEY);
    if(!raw)return null;
    if(raw.length>2048)throw new Error('Session is too large.');
    const value=JSON.parse(raw);
    if(!value||value.schema!==1||value.demo!==true||!AUTH_ROLES.includes(value.role))throw new Error('Invalid session.');
    if(!Number.isFinite(value.issuedAt)||!Number.isFinite(value.expiresAt)||value.issuedAt>now+60000||value.expiresAt<=now||value.expiresAt-value.issuedAt!==SESSION_TTL)throw new Error('Session expired.');
    const profile=cleanProfile(value.role,value.profile);
    return {schema:1,demo:true,role:value.role,profile,...(value.role==='team'?{teamRole:'Content editor',teamCampus:'SRM AP'}:{}),issuedAt:value.issuedAt,expiresAt:value.expiresAt};
  }catch{
    try{storage?.removeItem(SESSION_KEY)}catch{}
    return null;
  }
}

export function createSession(kind,profile,storage=browserStorage(),now=Date.now()){
  const role=normalRole(kind);
  if(!role)throw new Error('Choose a portal to continue.');
  const clean=cleanProfile(role,profile);
  if(!Number.isFinite(now))throw new Error('Please try again.');
  const session={schema:1,demo:true,role,profile:clean,...(role==='team'?{teamRole:'Content editor',teamCampus:'SRM AP'}:{}),issuedAt:now,expiresAt:now+SESSION_TTL};
  try{
    if(!storage)throw new Error('Storage unavailable.');
    storage.setItem(SESSION_KEY,JSON.stringify(session));
  }catch{throw new Error('This browser cannot keep a session. Allow site storage and try again.');}
  return session;
}

// Exploration never reads an email/password from the sign-in form.
export function createReviewSession(kind,storage=browserStorage(),now=Date.now()){
  const role=normalRole(kind);
  if(!role)throw new Error('Choose an interface to explore.');
  return createSession(role,REVIEW_IDENTITIES[role],storage,now);
}

export function clearSession(storage=browserStorage()){
  try{storage?.removeItem(SESSION_KEY);return !storage?.getItem(SESSION_KEY)}catch{return false}
}

export function homeForRole(value){return ROLE_DETAILS[normalRole(value)]?.landing||'auth';}

function cleanPath(value){
  if(typeof value!=='string'||value.length>160)return null;
  const path=value.replace(/^#/,'');
  return /^[a-z][a-z0-9-]*(?:\/[a-zA-Z0-9_-]+)?$/.test(path)?path:null;
}

export function routeAllowed(value,kind,scope={}){
  const path=cleanPath(value);
  if(!path)return false;
  const [route,id]=path.split('/');
  if(route==='auth')return !id||!!normalRole(id);
  if(['about','terms','privacy','cookies','accessibility','community-guidelines','advertising-policy','refunds','contact'].includes(route))return !id;
  if(route==='partner')return !id||['creators','business','courses','apps','events'].includes(id);
  if(route==='legal')return !id||['terms','privacy','cookies','community','advertising','accessibility','contact','refunds'].includes(id);
  const role=normalRole(kind);
  if(!role)return false;
  if(route==='tool'&&['notes','daily-plan'].includes(id))return role==='student'||role==='owner';
  if(['home','tools','tool','play','game','campus','education','roadmap','creators'].includes(route))return true;
  if(['you','plan'].includes(route))return role==='student'||role==='owner';
  if(role==='team'&&route==='adstudio')return ['Operations manager','Ad manager'].includes(scope.teamRole);
  if(role==='owner')return ['owner','team','vendor','workspace','adstudio'].includes(route);
  return (role==='team'&&route==='team')||(role==='vendor'&&route==='vendor');
}

export function safeReturnTo(value,role){
  const path=cleanPath(value);
  if(!path||path==='auth'||path.startsWith('auth/')||!routeAllowed(path,role))return homeForRole(role);
  return path;
}

const brand=()=>'<span class="brand-mark" aria-hidden="true"></span><span>common</span>';
const shape=()=>'<span class="entry-symbol" aria-hidden="true"><span class="brand-mark"></span></span>';
const roleLabel=role=>ROLE_DETAILS[role]?.name||'Your portal';

const googleMark=()=>'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.7 2.9-4.2 2.9-7.5Z"/><path fill="#34A853" d="M12 22c2.7 0 4.9-.9 6.6-2.4l-3.3-2.6c-.9.6-2 .9-3.3.9-2.6 0-4.8-1.7-5.6-4H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.4H3a10 10 0 0 0 0 9.2l3.4-2.7Z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.4l3.4 2.7c.8-2.3 3-4 5.6-4Z"/></svg>';

function signInForm(ic){
  return `<div class="entry-step entry-sign-in"><h1 id="entry-title" tabindex="-1">Welcome back.</h1><p class="entry-intro">Your common, all in one place.</p><p class="entry-availability" id="entry-availability">Account sign-in is not available yet.</p><button type="button" class="button secondary entry-google" data-entry-unavailable="google" aria-describedby="entry-availability">${googleMark()}<span>Continue with Google</span></button><div class="entry-divider"><span>or use your email</span></div><form id="entry-form" class="entry-form" novalidate aria-describedby="entry-availability"><div class="entry-field"><label for="entry-email">Email</label><input id="entry-email" name="email" type="email" inputmode="email" autocomplete="off" maxlength="254" placeholder="you@college.edu.in" disabled aria-describedby="entry-availability"></div><div class="entry-field"><div class="entry-label-row"><label for="entry-password">Password</label><button type="button" class="entry-recover" data-entry-unavailable="recovery">Forgot password?</button></div><input id="entry-password" name="password" type="password" autocomplete="off" placeholder="Your password" disabled aria-describedby="entry-availability"></div><button type="button" class="button lime entry-continue" data-entry-unavailable="email" aria-describedby="entry-availability">Sign in</button></form><p class="entry-status" id="entry-status" role="status" aria-live="polite" hidden></p><details class="entry-review" id="entry-review"><summary><span>${ic('compass')}Explore interface</span>${ic('down')}</summary><div class="entry-review-content"><p>Local sample accounts. No verified identity or live account access.</p><div class="entry-review-options">${AUTH_ROLES.map(role=>`<button type="button" data-entry-review="${role}"><span>${ic(ROLE_DETAILS[role].icon)}</span>${ROLE_DETAILS[role].name}</button>`).join('')}</div><p class="entry-review-error" role="alert" hidden></p></div></details></div>`;
}

export function renderAuth(ctx){
  const ic=ctx?.icon||commonIcon;
  return `<main class="entry-page" id="page" tabindex="-1"><section class="entry-story"><a class="brand" href="#auth" data-nav="auth" aria-label="COMMON sign in">${brand()}</a><div class="entry-story-main"><p class="entry-statement"><span>Good days.</span><span>Made easier.</span></p><p class="entry-story-copy">Get things done. Find your people.<br>Make room for the good stuff.</p><div class="entry-scene" aria-hidden="true"><span class="entry-scene-line"></span>${shape()}<span class="entry-sticker entry-sticker-one">${ic('checkSquare')}All sorted.</span><span class="entry-sticker entry-sticker-two">${ic('play')}A little reset.</span><span class="entry-sticker entry-sticker-three">${ic('sparkles')}Your next thing.</span><span class="entry-asterisk">✳</span></div></div><div class="entry-story-bottom"><span>Your everyday campus advantage.</span></div></section><section class="entry-panel"><header class="entry-panel-header"><a class="brand" href="#auth" data-nav="auth" aria-label="COMMON sign in">${brand()}</a><button class="icon-button theme-toggle" data-theme-toggle aria-label="Switch theme">${ic('moon')}</button></header><div class="entry-content" id="entry-content">${signInForm(ic)}</div><nav class="entry-legal" aria-label="Information"><a href="#legal/terms" data-nav="legal/terms">Terms & conditions</a><a href="#legal/privacy" data-nav="legal/privacy">Privacy policy</a><a href="#legal/contact" data-nav="legal/contact">Help</a></nav></section></main>`;
}

export function mountAuth(ctx,options={}){
  const root=ctx.root||document.getElementById('page');
  if(!root)return ()=>{};
  let opening=false;
  const events=new AbortController();
  const status=message=>{
    const box=root.querySelector('#entry-status');
    if(box){setText(box,message,"auth");box.hidden=false;}
  };
  root.dataset.entryRole='sign-in';
  root.addEventListener('click',async event=>{
    const target=event.target.closest('button');
    if(!target||!root.contains(target))return;
    if(target.hasAttribute('data-entry-unavailable')){
      const messages={google:'Google sign-in is not connected. No account was accessed.',email:'Account sign-in is not available yet. Explore the interface below.',recovery:'Password recovery is not available yet. No email has been sent.'};
      status(messages[target.dataset.entryUnavailable]||messages.email);return;
    }
    const role=normalRole(target.dataset.entryReview);
    if(!role||opening)return;
    opening=true;target.disabled=true;target.setAttribute('aria-busy','true');
    const box=root.querySelector('.entry-review-error');
    if(box)box.hidden=true;
    try{
      const session=createReviewSession(role);
      // Non-student sample accounts always begin in their own workspace.
      const destination=role==='student'?safeReturnTo(options.returnTo,role):homeForRole(role);
      if(typeof options.onSession==='function')await options.onSession(session,destination);
      else if(typeof ctx.onSignIn==='function')await ctx.onSignIn(session,destination);
      else ctx.navigate?.(destination);
    }catch(err){
      clearSession();opening=false;target.disabled=false;target.removeAttribute('aria-busy');
      if(box){box.hidden=false;setText(box,err?.message||'This interface could not open. Please try again.',"auth");}
    }
  },{signal:events.signal});
  root.addEventListener('submit',event=>{
    if(event.target.id!=='entry-form')return;
    event.preventDefault();
    // Defensive handling if a browser or extension submits disabled fields.
    for(const id of ['entry-email','entry-password']){const field=root.querySelector('#'+id);if(field)field.value='';}
    status('Account sign-in is not available yet. No credentials were sent.');
  },{signal:events.signal});
  return ()=>{events.abort();const password=root.querySelector('#entry-password');if(password)password.value='';};
}

export function accountSummary(session){
  if(!session||!AUTH_ROLES.includes(session.role))return null;
  return {name:session.profile?.name||roleLabel(session.role),label:roleLabel(session.role),home:homeForRole(session.role),demo:true};
}
