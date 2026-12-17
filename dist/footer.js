// A drawn signature keeps the same spacing even when the interface font changes.
const signature=()=>{
 const o='M49 0C19 0 0 20 0 51S19 102 49 102 98 82 98 51 79 0 49 0ZM49 21C63 21 71 32 71 51S63 81 49 81 27 70 27 51 35 21 49 21Z';
 const m='M0 2H25V15C31 5 40 0 53 0C66 0 75 5 80 16C87 5 98 0 111 0C132 0 143 13 143 37V100H116V43C116 29 111 23 101 23C90 23 84 31 84 44V100H58V43C58 29 53 23 43 23C32 23 27 31 27 44V100H0Z';
 return `<div class="signature-row" aria-hidden="true"><svg class="signature-word" viewBox="0 0 719 102" fill="currentColor" fill-rule="evenodd" focusable="false">
 <path d="M92 36L66 39C64 27 58 21 48 21C35 21 27 31 27 51S35 81 48 81C59 81 65 75 67 63L93 66C89 89 72 102 48 102C18 102 0 82 0 51S18 0 48 0C72 0 89 14 92 36Z"/>
 <path transform="translate(96)" d="${o}"/><path transform="translate(199)" d="${m}"/><path transform="translate(349)" d="${m}"/>
 <path transform="translate(497)" d="${o}"/><path transform="translate(600)" d="M0 2H26V16C32 5 43 0 56 0C77 0 89 14 89 38V100H62V44C62 30 57 23 46 23C34 23 27 31 27 46V100H0Z"/>
 <circle cx="706" cy="89" r="13"/></svg>
 <svg viewBox="0 0 110 110" class="signature-flower" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" focusable="false">${[0,30,60,90,120,150].map(angle=>`<path transform="rotate(${angle} 55 55)" d="M55 7V103"/>`).join('')}</svg></div>`;
};
export function renderFooter({brandMarkup='',socialMarkup='',personalHome='you',icon,year=new Date().getFullYear()}={}){
 const home=['you','owner','team','vendor','workspace'].includes(personalHome)?personalHome:'you';
 const currentYear=Number.isInteger(year)&&year>=2020&&year<=2200?year:new Date().getFullYear();
 const route=(path,label,style='')=>`<a class="${style}" href="#${path}" data-nav="${path}">${label}</a>`;
 const column=(title,content)=>`<nav class="end-links" aria-label="${title}"><h3>${title}</h3>${content}</nav>`;
 return `<footer class="site-footer common-footer" aria-label="COMMON footer"><div class="end-inner">
 <div class="end-head"><h2>For the busy bits. <span>And the good bits in between.</span></h2>${route('partner','Partner with us','end-partner')}</div>
 <div class="end-grid">
 <div class="end-brand"><a class="brand" href="#home" data-nav="home" aria-label="COMMON home" translate="no">${brandMarkup}</a>
 <div class="end-socials" aria-label="COMMON social channels">${socialMarkup}</div>
 <p>Created by ${route('about','PSY')}</p></div>
 ${column('Tools & games',route('tools/Calculate','Calculators')+route('tools/Files','Files & PDF')+route('tools/Images','Image studio')+route('tools/Plan','Plan your day')+route('play','The arcade'))}
 ${column('Explore',route('campus','Your campus')+route('education','Learning roadmaps')+route('creators','Creators')+route(home,home==='you'?'My space':'My dashboard')+route('about','Meet PSY'))}
 ${column('Support',route('legal/contact','Help & contact')+route('legal/community','Community guidelines')+route('legal/advertising','Advertising')+route('legal/accessibility','Accessibility')+'<button data-info="offline">Offline essentials</button>')}
 </div>
 ${signature()}
 <div class="end-bottom"><span>© ${currentYear} COMMON</span>
 <nav aria-label="Legal information">${route('legal/terms','Terms & conditions')}${route('legal/privacy','Privacy policy')}${route('legal/cookies','Cookie policy')}<button data-cookie-settings>Privacy choices</button></nav>
 <div class="end-options"><button data-language-menu aria-label="Language">${icon('globe')}</button><button data-display-menu aria-label="Display & motion">${icon('settings')}</button><button data-top aria-label="Back to top">${icon('up')}</button></div></div>
 </div></footer>`;
}
