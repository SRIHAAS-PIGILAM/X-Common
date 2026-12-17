import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {languages,validLanguage,t,th,translate,addTranslations,prepareLocale,watchTranslations,getLanguage} from '../dist/i18n.js';
import {semanticMessages} from '../dist/locale-v10-core.js';
import {coreTranslations} from '../dist/locale-core.js';
import {shellTranslations} from '../dist/locale-shell.js';

const ids=['en','te','te-en','hi','hi-en','te-Latn'];
test('six distinct modes retain appropriate script metadata and safe defaults',()=>{
 assert.deepEqual(languages.map(x=>x.id),ids);
 for(const id of ids)assert.equal(validLanguage(id),id);
 for(const input of ['fr','te-EN','hi-Latn','__proto__',null,{},['te']])assert.equal(validLanguage(input),'en');
 assert.equal(languages.find(x=>x.id==='hi-en').htmlLang,'hi');
 assert.equal(languages.find(x=>x.id==='te-Latn').htmlLang,'te-Latn');
});
test('every semantic message has six authored values and identical parameter names',()=>{
 for(const [id,row]of Object.entries(semanticMessages)){
  const parameters=value=>[...value.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)].map(m=>m[1]).sort();
  for(const language of ids){assert.equal(typeof row[language],'string',id+' '+language);assert.ok(row[language].trim(),id+' '+language);assert.deepEqual(parameters(row[language]),parameters(row.en),id+' '+language);}
 }
});
test('core and shell have five non-English variants for each whole phrase',()=>{
 for(const catalog of [coreTranslations,shellTranslations])for(const [source,row]of Object.entries(catalog)){assert.equal(row.length,5,source);assert.ok(row.every(value=>typeof value==='string'&&value.trim()),source);}
});
test('a fresh shell-only locale resolves auth roles and home accessibility labels',async()=>{
 // A fresh module instance prevents an earlier tools visit from masking a missing entry.
 const fresh=await import('../dist/i18n.js?shell-first-v10');
 const phrases=['Vendor or client','Team member','Explore your everyday kit','Find something useful'];
 assert.equal(fresh.translate('Vendor or client','te'),'Vendor or client');
 for(const [index,language]of ids.slice(1).entries()){
  await fresh.prepareLocale(language,['shell']);
  for(const phrase of phrases){
   assert.equal(fresh.translate(phrase),shellTranslations[phrase][index],language+': '+phrase);
   if(language==='te'||language==='hi')assert.notEqual(fresh.translate(phrase),phrase,language+': '+phrase);
  }
 }
});
test('bookmark, settings-save, draft-save and submission remain different actions',()=>{
 for(const language of ['te','hi','hi-en','te-Latn']){
  assert.equal(translate('Save',language,'myspace'),t('saved.action',{},language));
  assert.equal(translate('Save',language,'settings'),t('profile.saveChanges',{},language));
  assert.equal(translate('Save',language,'draft'),t('draft.save',{},language));
  assert.notEqual(t('draft.save',{},language),t('form.submit',{},language));
  assert.notEqual(t('saved.heading',{},language),t('saved.confirmed',{},language));
 }
});
test('parameters preserve zero, ignore prototype properties and never recursively expand',()=>{
 assert.equal(t('saved.count',{count:0},'en'),'Saved items: 0');
 assert.equal(t('profile.greeting',Object.create({name:'Inherited'}),'en'),'Hi, {name}.');
 assert.equal(t('profile.greeting',{name:'{count}'},'en'),'Hi, {count}.');
 assert.equal(t('profile.greeting',{name:null},'en'),'Hi, .');
 assert.equal(t('unknown.message',{},'hi'),'unknown.message');
});
test('HTML rendering escapes hostile variable values without altering plain-text meaning',()=>{
 const name='<img src=x onerror="alert(1)"> & \'quote\'';
 assert.equal(t('profile.greeting',{name},'en'),'Hi, '+name+'.');
 const rendered=th('profile.greeting',{name},'en');
 assert.doesNotMatch(rendered,/<img|onerror="/);assert.match(rendered,/&lt;img/);assert.match(rendered,/&quot;/);assert.match(rendered,/&#39;/);
});
test('three-value compatibility and locale-object catalogs never manufacture missing styles',()=>{
 addTranslations({'Legacy test phrase':['పాత పదం','Legacy పదం','पुराना शब्द']});
 assert.equal(translate('Legacy test phrase','te'),'పాత పదం');
 assert.equal(translate('Legacy test phrase','hi-en'),'Legacy test phrase');
 addTranslations({'te':{'Locale map test':'పరీక్ష'},'hi-en':{'Locale map test':'Test चुनें'},'te-Latn':{'Locale map test':'Test enchukondi'}});
 assert.equal(translate('Locale map test','hi-en'),'Test चुनें');
 assert.equal(translate('Locale map test','te-Latn'),'Test enchukondi');
});
test('later page registration cannot silently replace existing shared terminology',()=>{
 addTranslations({'Stable test phrase':['మొదటి','First పదం','पहला','First चुनें','Modati']});
 addTranslations({'Stable test phrase':['రెండో','Second పదం','दूसरा','Second चुनें','Rendo']});
 assert.equal(translate('Stable test phrase','te'),'మొదటి');
 addTranslations({'Stable test phrase':['సందర్భం','Context','संदर्भ','Context','Sandarbham']},{context:'special'});
 assert.equal(translate('Stable test phrase','te','special'),'సందర్భం');
});
test('ambiguous reverse phrases are left intact instead of guessing a meaning',()=>{
 addTranslations({'Collision A':['ఒకటే','Mixed A','एक','Mixed A','Okate'],'Collision B':['ఒకటే','Mixed B','एक','Mixed B','Okate']});
 assert.equal(translate('ఒకటే','en'),'ఒకటే');
 assert.equal(translate('  Collision A  ','hi'),'  एक  ');
 assert.equal(translate('File: Collision A.txt','te'),'File: Collision A.txt');
});
test('preparing a mode sets explicit rendering defaults without starting an observer',async()=>{
 await prepareLocale('te-Latn');assert.equal(getLanguage(),'te-Latn');assert.equal(translate('My space'),'My space');
 watchTranslations(()=> 'hi-en');assert.equal(getLanguage(),'hi-en');assert.equal(translate('My space'),'My space');
 const source=await readFile(new URL('../dist/i18n.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/new\s+MutationObserver|observer\.observe|setInterval\s*\(/);
});

// DOM assertions run through tests/i18n-v10-browser-body.js in the CUA QA page.
