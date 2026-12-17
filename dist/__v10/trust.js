import {tr as localText,html as localHTML,setText} from './i18n.js';
// First-party preferences and public information. No advertising or analytics SDK is loaded here.
const CONSENT_KEY='common-v5-consent';
const CONSENT_VERSION=1;
const CONSENT_AGE=180*24*60*60*1000;
const ANALYTICS_KEY='common-v2-analytics';
const AD_DISMISS_KEY='common-v5-ad-support-dismissed';
let memoryConsent=null,memoryOnly=false,consentObserver=null,consentResize=null,latestContext=null,adCheckRunning=false,adAutomaticChecked=false;
const blankConsent=()=>({version:CONSENT_VERSION,necessary:true,analytics:false,promotions:false,decided:false,updatedAt:null});
export function normalizeConsent(value,now=Date.now()){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==CONSENT_VERSION||value.necessary!==true||typeof value.analytics!=='boolean'||typeof value.promotions!=='boolean'||typeof value.updatedAt!=='string')return blankConsent();
 const date=Date.parse(value.updatedAt);if(!Number.isFinite(date)||date>now+60000||now-date>CONSENT_AGE)return blankConsent();
 return {version:CONSENT_VERSION,necessary:true,analytics:value.analytics,promotions:value.promotions,decided:true,updatedAt:new Date(date).toISOString()};
}
export function readConsent(){
 if(memoryOnly&&memoryConsent)return normalizeConsent(memoryConsent);
 let raw;try{raw=localStorage.getItem(CONSENT_KEY)}catch{return memoryConsent?normalizeConsent(memoryConsent):blankConsent()}
 if(!raw||raw.length>2048)return blankConsent();
 try{return normalizeConsent(JSON.parse(raw))}catch{return blankConsent()}
}
export function saveConsent(choice={}){
 const value={version:CONSENT_VERSION,necessary:true,analytics:choice?.analytics===true,promotions:choice?.promotions===true,updatedAt:new Date().toISOString()};
 memoryConsent=value;let persisted=false;
 try{localStorage.setItem(CONSENT_KEY,JSON.stringify(value));localStorage.setItem(ANALYTICS_KEY,JSON.stringify(value.analytics));if(!value.analytics){localStorage.removeItem('common-v2-local-metrics');localStorage.removeItem('common-v9-promotion-metrics');}persisted=true}catch{}
 memoryOnly=!persisted;
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('common-consent',{detail:{...value}}));
 if(typeof document!=='undefined'){removeConsentBanner();if(!value.promotions)document.getElementById('common-ad-support')?.remove()}
 return {...value,decided:true,persisted};
}
function informSaved(ctx,choice){const result=saveConsent(choice);ctx.toast?.(result.persisted?'Your preferences are saved.':'Your preferences apply for this visit.');return result}
function removeConsentBanner(){consentResize?.disconnect();consentResize=null;document.getElementById('common-cookie-banner')?.remove();document.documentElement?.style?.removeProperty('--trust-banner-space')}
export function openCookiePreferences(ctx=latestContext){
 if(!ctx?.modal)return;latestContext=ctx;const current=readConsent();
 ctx.modal('Your privacy choices',`<div class="trust-preference-intro"><p>Optional choices are off by default. You can change them at any time.</p></div><form id="trust-preferences"><div class="trust-preference-row"><div><strong>Essential storage</strong><p>Your session, saved work, settings and privacy choices.</p></div><span class="trust-always">Always on</span></div><label class="trust-preference-row" for="trust-analytics"><span><strong>Usage measurement</strong><span>Local page counts and visible promotion views/clicks. No external analytics service.</span></span><input id="trust-analytics" type="checkbox" ${current.analytics?'checked':''}></label><label class="trust-preference-row" for="trust-promotions"><span><strong>Advertising preferences</strong><span>Remember your choice and allow ad-support notices. No ad provider is connected.</span></span><input id="trust-promotions" type="checkbox" ${current.promotions?'checked':''}></label><div class="trust-choice-actions"><button class="button secondary" type="button" data-trust-essential>Reject optional</button><button class="button lime" type="submit">Save preferences</button></div><a class="trust-inline-link" href="#legal/cookies" data-nav="legal/cookies">Cookie policy</a></form>`,dialog=>{
  const form=dialog.querySelector('#trust-preferences');
  form.addEventListener('submit',event=>{event.preventDefault();informSaved(ctx,{analytics:form.querySelector('#trust-analytics').checked,promotions:form.querySelector('#trust-promotions').checked});ctx.closeModal()});
  form.querySelector('[data-trust-essential]').addEventListener('click',()=>{informSaved(ctx,{analytics:false,promotions:false});ctx.closeModal()});
 });
}
function showConsentBanner(ctx){
 if(readConsent().decided||document.getElementById('common-cookie-banner'))return;
 const el=document.createElement('section');el.id='common-cookie-banner';el.className='trust-cookie-banner';el.setAttribute('aria-label','Cookie and storage choices');
 el.innerHTML=localHTML(`<div class="trust-cookie-copy"><span class="trust-cookie-icon">${ctx.icon('shield')}</span><div><h2>Your privacy choices</h2><p>Storage keeps your work and settings. Optional usage measurement and ad preferences stay off unless you allow them.</p></div></div><div class="trust-banner-actions"><button class="button secondary" data-trust-reject>Reject optional</button><button class="button secondary" data-trust-accept>Accept optional</button><button class="trust-customize" data-trust-customize>Manage choices</button></div>`,"legal");
 document.body.append(el);ctx.localize?.(el);
 const reserveSpace=()=>{if(el.isConnected)document.documentElement.style.setProperty('--trust-banner-space',Math.ceil(el.getBoundingClientRect().height)+Math.max(0,parseFloat(getComputedStyle(el).bottom)||0)+16+'px')};reserveSpace();if(typeof ResizeObserver!=='undefined'){consentResize=new ResizeObserver(reserveSpace);consentResize.observe(el)}
 el.querySelector('[data-trust-reject]').onclick=()=>informSaved(ctx,{analytics:false,promotions:false});
 el.querySelector('[data-trust-accept]').onclick=()=>informSaved(ctx,{analytics:true,promotions:true});
 el.querySelector('[data-trust-customize]').onclick=()=>openCookiePreferences(ctx);
}
export function initTrust(ctx){
 latestContext=ctx;
 if(!['home','tools','play','campus','education','creators'].includes(ctx.route)||!ctx.state?.session)document.getElementById('common-ad-support')?.remove();
 if(new URLSearchParams(location.search).has('embed'))return;
 // An expired or malformed choice must not leave legacy measurement enabled.
 if(!readConsent().decided){try{localStorage.setItem(ANALYTICS_KEY,'false')}catch{}}
 if(readConsent().decided){removeConsentBanner();return}
 if(document.querySelector('.welcome')){
  if(!consentObserver){consentObserver=new MutationObserver(()=>{if(!document.querySelector('.welcome')){consentObserver.disconnect();consentObserver=null;showConsentBanner(latestContext)}});consentObserver.observe(document.body,{childList:true})}
  return;
 }
 showConsentBanner(ctx);
}
function adSupportDismissed(){try{return sessionStorage.getItem(AD_DISMISS_KEY)==='1'}catch{return false}}
function dismissAdSupport(){try{sessionStorage.setItem(AD_DISMISS_KEY,'1')}catch{}document.getElementById('common-ad-support')?.remove()}
function showAdHelp(ctx){
 ctx.modal('Allow ads on COMMON',`<p>Open your content blocker and allow this website, then check again.</p><p>You can also keep your current settings. This check cannot identify extensions or scan your device.</p><div class="trust-choice-actions"><button class="button secondary" data-trust-support-close>Keep my settings</button><button class="button lime" data-trust-check-again>Check again</button></div>`,dialog=>{
  dialog.querySelector('[data-trust-support-close]').onclick=()=>{dismissAdSupport();ctx.closeModal()};
  dialog.querySelector('[data-trust-check-again]').onclick=()=>{ctx.closeModal();checkAdSupport(ctx,{manual:true})};
 });
}
function currentAdContext(ctx,manual){const current=latestContext||ctx;if(document.body.dataset.route!==ctx.route||current.route!==ctx.route||String(current.id||'')!==String(ctx.id||''))return false;return manual&&ctx.route==='legal'&&ctx.id==='advertising'||!!current.state?.session&&['home','tools','play','campus','education','creators'].includes(ctx.route)}
function showAdNotice(ctx,manual=false){
 if(!currentAdContext(ctx,manual)||document.getElementById('common-cookie-banner')||document.querySelector('#app-dialog[open]')||document.getElementById('common-ad-support'))return;
 const el=document.createElement('aside');el.id='common-ad-support';el.className='trust-ad-support';el.setAttribute('aria-label','Advertising visibility');
 el.innerHTML=localHTML(`<div><strong>Ads may be hidden.</strong><p>If you’d like, allow COMMON in your blocker to support the site.</p></div><button class="text-link" data-trust-ad-help>How to allow this site</button><button class="icon-button" data-trust-ad-dismiss aria-label="Dismiss advertising message">${ctx.icon('close')}</button>`,"legal");
 document.body.append(el);ctx.localize?.(el);el.querySelector('[data-trust-ad-help]').onclick=()=>showAdHelp(ctx);el.querySelector('[data-trust-ad-dismiss]').onclick=dismissAdSupport;
}
function baitHidden(el){const style=getComputedStyle(el);return !el.isConnected||style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||style.opacity==='0'||el.getBoundingClientRect().width<1||el.getBoundingClientRect().height<1}
export async function checkAdSupport(ctx=latestContext,{manual=false}={}){
 if(!ctx||adCheckRunning)return 'busy';
 if(!currentAdContext(ctx,manual))return 'skipped';
 if(!navigator.onLine||document.visibilityState==='hidden'){if(manual)ctx.toast?.('Check again when you’re online and this page is visible.');return 'unavailable'}
 if(!manual&&(adAutomaticChecked||adSupportDismissed()||!readConsent().decided||!readConsent().promotions||document.getElementById('common-cookie-banner')||document.querySelector('.welcome')||!['home','tools','play','campus','education','creators'].includes(ctx.route)))return 'skipped';
 adCheckRunning=true;if(!manual)adAutomaticChecked=true;
 const bait=document.createElement('div');bait.className='adsbox ad-banner pub_300x250';bait.setAttribute('aria-hidden','true');bait.setAttribute('data-common-visibility-check','');bait.style.cssText='position:fixed;left:-10000px;top:0;width:12px;height:12px;pointer-events:none;';document.body.append(bait);
 try{
  await new Promise(resolve=>requestAnimationFrame(resolve));const first=baitHidden(bait);
  await new Promise(resolve=>setTimeout(resolve,180));const hidden=first&&baitHidden(bait);
  if(!currentAdContext(ctx,manual)||!manual&&!readConsent().promotions)return 'cancelled';
  if(hidden){if(manual){try{sessionStorage.removeItem(AD_DISMISS_KEY)}catch{}}showAdNotice(ctx,manual);return 'possibly-blocked'}
  document.getElementById('common-ad-support')?.remove();if(manual)ctx.toast?.('The visibility check passed. Ad delivery can still vary.');return 'clear';
 }catch{if(manual)ctx.toast?.('This browser could not complete the visibility check.');return 'unavailable'}finally{bait.remove();adCheckRunning=false}
}
export const legalPages=[
 ['terms','Terms & conditions','file'],['privacy','Privacy policy','shield'],['cookies','Cookie policy','settings'],['community','Community guidelines','heart'],['advertising','Advertising policy','briefcase'],['accessibility','Accessibility','user'],['contact','Contact & help','message']
];
const block=(title,body)=>`<section class="trust-section"><h2>${title}</h2>${body}</section>`;
const link=(id,label)=>`<a href="#legal/${id}" data-nav="legal/${id}">${label}</a>`;
function policyBody(id,ctx){
 switch(id){
 case 'terms':return block('Using COMMON',`<p>COMMON is an independent student platform by PSY, bringing tools, games, campus discoveries and learning resources together. It is not an official college service or a college endorsement.</p><p>Use the platform lawfully and respect other people. Do not disrupt the service, generate artificial ad traffic, impersonate anyone or access another person’s work without permission.</p>`)+block('Accounts and access',`<p>Account sign-in is not available yet. Explore interface uses local sample accounts; it does not verify identity, college membership or business authority.</p><p>Student access will require a verified college email. Team and owner permissions must be assigned to the authenticated account.</p>`)+block('Your work and community content',`<p>You retain your rights in work you create. Only share material you own or have permission to use. Respect other people’s privacy.</p><p>Drafts stay on this device. Saving a draft does not send a message or publish a post. See the ${link('community','community guidelines')} for shared-content standards.</p>`)+block('Tools and external links',`<p>Check important calculations and file outputs before relying on them, and keep your originals. Unavailable tools are labelled where they appear.</p><p>External services have their own terms, prices and privacy practices. A listing does not guarantee availability, quality or an outcome.</p>`)+block('Payments and changes',`<p>COMMON does not currently accept payments or sell subscriptions. Campaign drafts are not bookings or purchase commitments. Any paid offer must show its price, delivery, cancellation and refund terms before checkout.</p><p>Material changes to accounts, data use or paid services will be explained before they apply. Questions can be prepared through ${link('contact','Contact & help')}.</p>`);
 case 'privacy':return block('Your data',`<p>Application data stays in this browser: saved items, notes, tasks, progress, campaign drafts and preferences. The hosting platform’s sign-in is separate from COMMON’s local sample accounts.</p><p>Working file tools process files on your device without uploading them to a COMMON application server. Avoid storing sensitive information on a shared device.</p>`)+block('Usage and advertising',`<p>Usage measurement is off by default. If you allow it, COMMON stores public-page counts on this device. Those counts exclude note text, file contents, calculator inputs and private workspaces.</p><p>No external analytics or ad provider is connected. Advertising preferences record your choice and allow ad-support notices; they do not send data to advertisers.</p><button class="button secondary small" data-cookie-settings>Privacy choices</button>`)+block('Hosting and external links',`<p>The hosting platform processes requests to serve this website and may provide a separate sign-in layer under its own privacy terms. Opening an external link sends a visit to that service.</p><p>New account, cloud-processing, analytics or advertising services will require updated information about their data use, recipients, retention and your controls.</p>`)+block('Your controls',`<p>Change optional choices at any time through the footer or this page. Turning usage measurement off removes its local page counts. Signing out ends the session but keeps saved work on the device.</p><p>Use My Space’s data controls or your browser’s site-data settings to remove stored work. Export anything you need first: clearing storage can permanently remove local drafts and progress.</p>`);
 case 'cookies':return block('Storage and your choices',`<p>COMMON uses browser storage to keep your work and preferences. The hosting sign-in layer may use its own necessary cookies. No external advertising or analytics SDK is loaded.</p><div class="trust-table-wrap"><table><thead><tr><th>Category</th><th>Purpose</th><th>Choice</th></tr></thead><tbody><tr><td>Essential</td><td>Session, saved work, settings and privacy choices.</td><td>Used for requested features.</td></tr><tr><td>Usage measurement</td><td>Local public-page counts.</td><td>Off until allowed.</td></tr><tr><td>Advertising preferences</td><td>Your choice and optional ad-support notices.</td><td>Off until allowed. No provider connected.</td></tr></tbody></table></div>`)+block('Change your choice',`<p>Accept optional categories, reject them, or choose individually. Rejecting optional storage does not block tools or games. Choices are remembered for up to 180 days, unless storage is cleared or the policy changes.</p><p>Notification sound and notification preferences are separate.</p><button class="button lime" data-cookie-settings>Manage choices</button>`)+block('Advertising services',`<p>This preference panel is not a Google-certified consent platform. When advertising services are connected, consent handling must match the provider, audience and ad format.</p><p>See ${link('privacy','Privacy')} for data controls and ${link('advertising','Advertising')} for placement details.</p>`);
 case 'community':return block('Respect the community',`<p>Keep posts relevant and treat people with respect. Disagreement is welcome; harassment, threats, hate and targeted humiliation are not.</p><p>Do not expose private contact details, impersonate others, make deceptive offers or publish material without permission.</p>`)+block('Confessions, creators and offers',`<p>Anonymous-style posts must still respect privacy. Leave out identifying details about other people and do not use confessions to accuse or intimidate them.</p><p>Creator and business submissions must describe the account or offer accurately. Disclose paid promotions and do not imply college endorsement without permission.</p>`)+block('Reporting and review',`<p>Community publishing and live moderation are not available yet. Saved reports and submissions stay on this device and do not notify a team.</p><p>When publishing opens, content will need a working report, review and appeal process. Do not rely on a saved draft for urgent help.</p>`);
 case 'advertising':return block('Clear promotions',`<p>Paid sponsors, affiliate links and COMMON’s own promotions are distinct from editorial recommendations. Ads must not imitate navigation, download buttons or game controls.</p><p>Google ad serving is not connected. Local campaign settings do not create a paid booking or delivery guarantee.</p>`)+block('Placement',`<p>Promotions may appear in the partner strip, beside wide-screen content or between sections. Sign-in, private notes, drafts, account settings and policy pages stay ad-free. The My space overview may show clearly labelled promotions. Disabled or empty placements leave no visible ad box.</p><p>Moving direct promotions pause on interaction and respect reduced motion. Google display inventory stays separate.</p>`)+block('Ad blockers',`<p>You can keep using COMMON with your content blocker. A hidden ad-shaped element is not proof of an installed blocker: browser settings and other software can have the same effect.</p><p>COMMON cannot inspect extensions, scan your device or detect adware. You may allow this website in your blocker. Never click an ad just to support COMMON.</p><button class="button secondary" data-ad-check>Check ad visibility</button>`)+block('Campaigns and offers',`<p>Campaigns need approval before placement. The destination service is responsible for its own offer, terms and availability.</p><p>For partnerships or advertising concerns, use ${link('contact','Contact & help')}.</p>`);
 case 'accessibility':return block('Your display preferences',`<p>Use COMMON with keyboard, touch or a pointer. Reduce motion or turn off the custom pointer whenever you prefer.</p><div class="trust-comfort-actions"><button class="button secondary" data-motion-toggle>${ctx.state?.prefs?.reduceMotion?'Enable subtle motion':'Reduce motion'}</button><button class="button secondary" data-pointer-toggle>${ctx.state?.prefs?.pointer?'Turn off pointer accent':'Enable pointer accent'}</button></div>`)+block('Navigation and reading',`<p>Tab and Shift+Tab move between controls. Enter or Space activates a control; Escape closes a dialog. Use Skip to content to move past navigation. Browser zoom and text-size settings remain available.</p><p>Cookie and ad notices do not require a positive choice to continue. Ads remain separate from task and game controls.</p>`)+block('Report an access issue',`<p>If something blocks a task, include the page, device, browser and what you were trying to do in ${link('contact','Contact & help')}.</p><p>Accessibility work is ongoing. This statement is not a claim of independently certified standards conformance.</p>`);
 case 'contact':return block('How can we help?',`<p>Prepare a question, partnership idea or issue below. You can save or download your note; message delivery is not connected.</p><form id="trust-contact-form"><div class="field"><label for="trust-contact-topic">Topic</label><select id="trust-contact-topic" class="input"><option value="feedback">Feedback</option><option value="privacy">Privacy or data</option><option value="accessibility">Accessibility</option><option value="advertising">Advertising or partnership</option><option value="community">Community concern</option></select></div><div class="field"><label for="trust-contact-message">Your message</label><textarea id="trust-contact-message" class="input" rows="5" maxlength="1200" required placeholder="What would you like to share?"></textarea></div><p class="trust-form-note">Keep passwords, payment details and sensitive personal information out of your note.</p><div class="trust-choice-actions"><button class="button lime" type="submit">Save draft</button><button class="button secondary" type="button" data-trust-download>Download note</button></div><p id="trust-contact-status" role="status" aria-live="polite"></p></form>`)+block('Useful links',`<div class="trust-help-links"><a href="#about" data-nav="about">About PSY</a><a href="#legal/privacy" data-nav="legal/privacy">Privacy and data</a><a href="#legal/community" data-nav="legal/community">Community guidelines</a></div>`);
 default:return '';
 }
}
export function render(ctx){
 const candidate=String(ctx.id||'terms');const id=legalPages.some(p=>p[0]===candidate)?candidate:'terms';const item=legalPages.find(p=>p[0]===id);
 return `<div class="trust-page" data-private-view><header class="trust-heading"><h1>${item[1]}</h1><span class="trust-updated">Updated 15 December 2026</span></header><div class="trust-layout"><div class="trust-mobile-index"><label for="trust-page-select">Help & policies</label><select id="trust-page-select">${legalPages.map(([slug,title])=>`<option value="${slug}" ${slug===id?'selected':''}>${title}</option>`).join('')}</select></div><nav class="trust-nav" aria-label="Policies and help">${legalPages.map(([slug,title,ic])=>`<a href="#legal/${slug}" data-nav="legal/${slug}" ${slug===id?'aria-current="page"':''}><span>${ctx.icon(ic)}</span>${title}</a>`).join('')}<button data-cookie-settings>${ctx.icon('settings')}Privacy choices</button></nav><article class="trust-body">${policyBody(id,ctx)}</article></div></div>`;
}
export function mount(ctx){
 const events=new AbortController();
 const select=ctx.root.querySelector('#trust-page-select');
 select?.addEventListener('change',()=>{if(legalPages.some(([id])=>id===select.value))ctx.navigate?.('legal/'+select.value)},{signal:events.signal});
 const form=ctx.root.querySelector('#trust-contact-form');if(!form)return ()=>events.abort();
 const topic=form.querySelector('#trust-contact-topic'),message=form.querySelector('#trust-contact-message'),status=form.querySelector('#trust-contact-status');const topics=['feedback','privacy','accessibility','advertising','community'];
 const saved=ctx.read?.('support-draft',{})||{};
 if(topics.includes(saved.topic))topic.value=saved.topic;
 if(typeof saved.message==='string')message.value=saved.message.slice(0,1200);
 const note=()=>({topic:topics.includes(topic.value)?topic.value:'feedback',message:message.value.trim().slice(0,1200),createdAt:new Date().toISOString()});
 form.addEventListener('submit',event=>{event.preventDefault();message.setCustomValidity('');const value=note();if(!value.message){message.setCustomValidity(localText('Write a short message first.','legal'));message.reportValidity();return}try{if(!ctx.save||ctx.save('support-draft',value)===false)throw new Error('Storage unavailable');const stored=ctx.read?.('support-draft',{});if(!stored||stored.message!==value.message||stored.topic!==value.topic)throw new Error('Storage unavailable');setText(status,'Draft saved on this device. Not sent.',"legal");ctx.toast?.('Draft saved.')}catch{setText(status,'Could not save. Download your note to keep a copy.',"legal")}},{signal:events.signal});
 message.addEventListener('input',()=>message.setCustomValidity(''),{signal:events.signal});
 form.querySelector('[data-trust-download]').addEventListener('click',()=>{const value=note();message.setCustomValidity('');if(!value.message){message.setCustomValidity(localText('Write a short message first.','legal'));message.reportValidity();return}const blob=new Blob([`COMMON contact draft\nTopic: ${value.topic}\nDate: ${value.createdAt}\n\n${value.message}\n\nThis note has not been sent.\n`],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='common-contact-note.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setText(status,'Note downloaded. Not sent.',"legal")},{signal:events.signal});
 return ()=>events.abort();
}
