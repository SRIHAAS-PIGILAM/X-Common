import test from 'node:test';
import assert from 'node:assert/strict';
import {AUTH_ROLES, createReviewSession, mountAuth, readSession, renderAuth} from '../dist/auth.js';
import {languages, prepareLocale, t as message} from '../dist/i18n.js';

test('UI-02/34 · one form, preview separate, credential fields disabled and unnamed', () => {
  const html = renderAuth({entryUtilities:'<button data-language-menu>EN</button>'});
  assert.equal((html.match(/<form\b/g)||[]).length,1);
  assert.equal((html.match(/data-language-menu/g)||[]).length,1);
  const fields = [...html.matchAll(/<input[^>]*>/g)].map(match=>match[0]);
  assert.equal(fields.length,2);
  for (const field of fields) {
    assert.match(field,/ disabled\b/);
    assert.doesNotMatch(field,/\bname=/);
  }
  assert.ok(html.indexOf('</form>') < html.indexOf('<details'));
  const preview = html.slice(html.indexOf('<details'),html.indexOf('</details>'));
  for(const role of AUTH_ROLES) assert.ok(preview.includes('data-entry-review="'+role+'"'));
  assert.doesNotMatch(html, /video|iframe|sponsor-|data-entry-review="admin"/);
  for(const path of ['terms','privacy','contact']) assert.ok(html.includes('href="#legal/'+path+'"'));
});

test('UI-09/11 · localized entry copy and essential actions exist in all six modes', async()=>{
  try {
    assert.equal(languages.length,6);
    for(const {id} of languages) {
      await prepareLocale(id);
      const html = renderAuth({});
      for (const key of ['auth.welcome','auth.unavailable','auth.google','auth.explore','auth.story','auth.forgot','auth.samples']) {
        assert.notEqual(message(key),key);
        assert.ok(html.includes('data-i18n="'+key+'">'));
      }
      if (id!=='en') assert.notEqual(message('auth.openFailed'), message('auth.openFailed',{},'en'));
      if (id==='te-en') assert.doesNotMatch(html,/free time/i);
    }
  } finally { await prepareLocale('en'); }
});

// Exercise auth's actual event handlers, without a browser or a live identity.
function fixture(t, options={}) {
  const values = new Map(), handlers = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  const storage = {
    setItem:(k,v)=>values.set(k,v),
    removeItem:k=>values.delete(k),
    getItem:k=>values.get(k)??null
  };
  Object.defineProperty(globalThis,'sessionStorage',{value:storage,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'sessionStorage',previous);else delete globalThis.sessionStorage;});
  const node = () => ({
    setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    addEventListener(){},scrollIntoView(){},hidden:true
  });
  const nodes = Object.fromEntries(['#entry-review','#entry-status','.entry-review-error','#entry-email','#entry-password'].map(k=>[k,node()]));
  const root = {dataset:{},querySelector:s=>nodes[s],contains:()=>true,addEventListener:(event,cb)=>handlers.set(event,cb)};
  const cleanup = mountAuth({root},options);
  t.after(cleanup);
  async function click(dataset) {
    const item={...node(),dataset,closest:()=>item,hasAttribute:()=>!!dataset.entryUnavailable};
    await handlers.get('click')({target:item});
    return item;
  }
  return {nodes,click,storage,handlers,cleanup};
}
test('UI-34 · sign in, Google and recovery open no session, and accidental submit erases both inputs', async t=>{
  const {nodes,click,storage,handlers}=fixture(t);
  for(const entryUnavailable of ['recovery','google','email']){
    await click({entryUnavailable});
    assert.equal(readSession(storage),null);
    assert.equal(nodes['#entry-status'].hidden,false);
    assert.equal(nodes['#entry-status']['data-i18n'],entryUnavailable==='recovery'?'auth.resetHelp':'auth.previewHelp');
  }
  assert.equal(nodes['#entry-review'].open,true);
  nodes['#entry-email'].value='test@example.invalid';
  nodes['#entry-password'].value='do-not-collect';
  let cancelled=false;
  handlers.get('submit')({target:{id:'entry-form'},preventDefault(){cancelled=true}});
  assert.ok(cancelled);
  assert.equal(nodes['#entry-email'].value,'');
  assert.equal(nodes['#entry-password'].value,'');
  assert.equal(readSession(storage),null);
});
for(const [entryReview,returnTo,expected] of [
  ['owner','tool/scientific','owner'],['vendor','owner','vendor'],['team','owner','team'],
  ['student','owner','home'],['student','tool/scientific','tool/scientific']
]) test('UI-34 · '+entryReview+' via '+returnTo+' reaches '+expected+' once',async t=>{
  const visits=[];
  const {click,storage}=fixture(t,{returnTo,onSession:(s,path)=>visits.push({role:s.role,path})});
  await click({entryReview});
  await click({entryReview});
  assert.equal(readSession(storage)?.role,entryReview);
  assert.deepEqual(visits,[{role:entryReview,path:expected}]);
});
test('UI-44 · opening failure is recoverable and does not leak error text',async t=>{
  let tries=0;
  const {nodes,click,storage}=fixture(t,{onSession:()=>{if(!tries++)throw Error('private exception detail')}});
  const item=await click({entryReview:'student'});
  assert.equal(readSession(storage),null);
  assert.equal(item.disabled,false);
  assert.equal(nodes['.entry-review-error'].hidden,false);
  assert.equal(nodes['.entry-review-error'].textContent,message('auth.openFailed'));
  await click({entryReview:'student'});
  assert.equal(readSession(storage)?.role,'student');
});

test('UI-04/34 · failure from a detached login cannot sign out a newer session',async t=>{
  let fail;
  const {click,cleanup,storage}=fixture(t,{onSession:()=>new Promise((_,reject)=>{fail=reject})});
  const pending=click({entryReview:'team'});
  cleanup();
  createReviewSession('student',storage);
  fail(Error('stale route error'));
  await pending;
  assert.equal(readSession(storage)?.role,'student');
});
