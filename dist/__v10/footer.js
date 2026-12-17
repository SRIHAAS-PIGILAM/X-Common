// Footer composition shared by the public pages and account workspaces.
export function renderFooter({brandMarkup='',socialMarkup='',personalHome='you',icon,theme='light',reduceMotion=false,year=new Date().getFullYear()}={}){
 const home=['you','owner','team','vendor','workspace'].includes(personalHome)?personalHome:'you';
 const themeName=['light','dark','system'].includes(theme)?theme:'light';
 const currentYear=Number.isInteger(year)&&year>=2020&&year<=2200?year:new Date().getFullYear();
 const route=(path,label)=>`<a href="#${path}" data-nav="${path}">${label}</a>`;
 const column=(title,label,content)=>`<nav class="cf7-links" aria-label="${label}"><h3>${title}</h3>${content}</nav>`;
 return `<footer class="site-footer common-footer-v7" aria-label="COMMON footer"><div class="cf7-inner">
 <div class="cf7-invitation"><div><p class="cf7-kicker">A little advantage, every day.</p><h2>Your kind of college.<br>Your kind of <em>common.</em></h2></div><button class="cf7-top" data-top aria-label="Back to top">${icon?.('arrowUp')||'↑'}</button></div>
 <div class="cf7-main"><div class="cf7-brand"><a class="brand" href="#home" data-nav="home" aria-label="COMMON home">${brandMarkup}</a><p>For the busy bits.<br>And the good bits in between.</p><div class="cf7-socials" aria-label="COMMON social channels">${socialMarkup}</div></div>
 ${column('The everyday kit','Tools and games',route('tools','All tools')+route('tools/Calculate','Calculators')+route('tools/Files','Files & PDF')+route('tools/Images','Image studio')+route('tools/Plan','Plan your day')+route('play','The arcade'))}
 ${column('A little further','Campus, discovery and COMMON',route('campus','Your campus')+route('education','Learning roadmaps')+route('creators','Creators')+route(home,home==='you'?'My space':'My dashboard')+route('about','Meet PSY')+route('partner','Partner with us'))}
 ${column('Here to help','Help and preferences',route('legal/contact','Help & contact')+route('legal/community','Community guidelines')+route('legal/advertising','Advertising')+route('legal/accessibility','Accessibility')+'<button data-cookie-settings>Privacy choices</button><button data-info="offline">Offline essentials</button>')}
 </div>
 <div class="cf7-meta"><p>Created by ${route('about','PSY')}</p><div class="cf7-settings" aria-label="Display preferences"><button data-language-menu>Language</button><button data-theme-cycle>Theme: ${themeName}</button><button data-motion-toggle>${reduceMotion?'Enable subtle motion':'Reduce motion'}</button><button data-info="accessibility">Display settings</button></div></div>
 <div class="cf7-wordmark" aria-hidden="true"><span class="cf7-word" translate="no">common</span><svg class="cf7-star" viewBox="0 0 120 120" fill="none" focusable="false"><g stroke="currentColor" stroke-width="10" stroke-linecap="round"><path d="M60 10v100M10 60h100M25 25l70 70M25 95l70-70"/><path d="M41 14l38 92M14 41l92 38M14 79l92-38M41 106l38-92" opacity=".65"/></g></svg></div>
 <div class="cf7-bottom"><span>© ${currentYear} COMMON</span><nav aria-label="Legal information">${route('legal/terms','Terms & conditions')}${route('legal/privacy','Privacy policy')}${route('legal/cookies','Cookie policy')}</nav><span class="cf7-signoff">Made for your everyday.</span></div>
 </div></footer>`;
}
