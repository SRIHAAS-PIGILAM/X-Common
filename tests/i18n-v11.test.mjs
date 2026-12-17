import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareLocale,localizeHTML,translate,t,languages} from '../dist/i18n.js';
import {semanticMessages,semanticAliases} from '../dist/locale-v10-core.js';
const modes=languages.map(x=>x.id);
const labels=['Home','Tools','Play','Campus','Education','Creators','My space'];

test('UI-10: familiar product labels in mixed and chat modes, script labels in native modes', () => {
 for(const mode of ['te-en','hi-en','te-Latn'])assert.deepEqual(labels.map(x=>translate(x,mode)),labels);
 assert.deepEqual(labels.map(x=>translate(x,'te')),['హోమ్','టూల్స్','గేమ్స్','క్యాంపస్','చదువు','క్రియేటర్లు','నా పేజీ']);
 assert.deepEqual(labels.map(x=>translate(x,'hi')),['होम','टूल्स','गेम्स','कैंपस','पढ़ाई','क्रिएटर्स','मेरा पेज']);
});

test('UI-12: rail variants are compact and independent of the top strip in every mode',()=>{
 const titles=['Big tasks. Smaller effort.','Make room for a little play.','Your next chapter starts here.','Find your next favourite.'];
 const actions=['Find a game','Find a roadmap','Explore tools','Discover creators'];
 for(const mode of modes){
   const rail=titles.map(x=>translate(x,mode,'rail'));
   assert.equal(new Set(rail).size,4);
   for(let i=0;i<titles.length;i++){
     assert.notEqual(rail[i],translate(titles[i],mode));
     assert.ok(rail[i].length<=17);
     assert.ok(translate(actions[i],mode,'rail').length<=16);
   }
   assert.equal(translate('Custom partner campaign',mode,'rail'),'Custom partner campaign');
 }
});
test('UI-09: all semantic aliases resolve and headline segments have authored variants',async()=>{
 for(const [alias,key] of Object.entries(semanticAliases))assert.ok(semanticMessages[key],alias);
 for(const key of ['home.hero.tail','play.hero.lead','play.hero.tail','education.hero.lead','education.hero.tail','campus.intro','auth.welcome','profile.chooseAvatar']){
  for(const language of ['te','hi','te-en','hi-en','te-Latn'])assert.notEqual(t(key,{},language),t(key,{},'en'),key+' '+language);
 }
 assert.doesNotMatch(t('home.hero.tail',{},'te-en'),/free time/);
 for(const source of ['games','community']){
   const code=await readFile(new URL('../dist/'+source+'.js',import.meta.url),'utf8');
   for(const [,id] of code.matchAll(/data-i18n="([\w.]+)"/g))assert.ok(semanticMessages[id],id);
 }
});
test('UI-09: core identity, consent and dashboard labels are available before a tools visit',async()=>{
 for(const lang of ['te','hi']){
  await prepareLocale(lang,['community']);
  for(const label of ['Join COMMON','Your privacy choices','Reject optional','Save profile','Your profile','Choose an avatar','Change avatar','Tools & games','Use initials','Back to top','Student view','No eligible placements','Find your roadmap','Search learning resources','Draft an event idea'])assert.notEqual(translate(label,lang),label,label);
 }
});
test('UI-04: fresh English fragments do not require a second DOM construction',()=>{
 const input='<button>Save</button><textarea>Typed work</textarea>';
 assert.equal(localizeHTML(input,'en'),input);
});
test('UI-09: a newer language takes priority over a previous pending catalog import', async()=>{
 const i18n=await import('../dist/i18n.js?language-race');
 const requests=[i18n.prepareLocale('hi',['features']),i18n.prepareLocale('en')];
 await Promise.all(requests);
 assert.equal(i18n.getLanguage(),'en');
});
