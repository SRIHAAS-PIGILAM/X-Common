import {readdirSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const pkg=json('package.json'),lock=json('package-lock.json').packages[''],cfg=json('vercel.json');
for(const key of ['name','version','engines'])assert.deepEqual(pkg[key],lock[key]);
assert.equal(cfg.framework,null);
assert.equal(cfg.outputDirectory,'dist');
const files=new Set(readdirSync('dist',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>(x.parentPath+'/'+x.name).replaceAll('\\','/').replace(/^dist\//,'')));
let refs=0,errors=0,syntax=0;
function error(...args){console.error(...args);errors++}
function ref(file,url){
  if(!url||/^(?:#|\/\/|[a-z]+:)/i.test(url))return;
  let path=decodeURIComponent(new URL(url,'https://local.invalid/'+file).pathname.slice(1));
  if(path.endsWith('/')||!path)path+='index.html';
  refs++;
  if(!files.has(path))error(file,'missing or wrong case',path);
}
ref('index.html','/');
for(const file of files){
  if(!/\.(js|css|html|webmanifest)$/.test(file))continue;
  const s=read('dist/'+file);
  if(/localhost|127\.0\.0\.1|\/workspace\/|chatgpt\.site/i.test(s))error(file,'review host reference');
  if(file.endsWith('.html')){
    const ids=new Set();
    for(const m of s.matchAll(/\s(id|src|href|poster)=["']([^"']+)["']/gi)){
      if(m[1]!=='id')ref(file,m[2]);
      else {if(ids.has(m[2])||/\s/.test(m[2]))error(file,'invalid ID',m[2]);ids.add(m[2])}
    }
  }
  if(file.endsWith('.css'))for(const m of s.matchAll(/(?:url\(\s*|@import\s+)["']?([^"')\s]+)/g))ref(file,m[1]);
  if(file.endsWith('.webmanifest')){
    const manifest=JSON.parse(s);
    for(const item of manifest.icons)ref(file,item.src);
    ref(file,manifest.start_url);
  }
  if(file.endsWith('.js')){
    for(const m of s.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bfetch\(\s*|serviceWorker\.register\(\s*)["']([./][^"']*)["'](?!\s*\+)/g))ref(file,m[1]);
    for(const m of s.matchAll(/["'](\.?\/?assets\/[\w./-]+\.\w+)["']/g))ref(file,m[1]);
    if(file.endsWith('sw.js'))for(const m of s.match(/const FILES=\[.*?\]/s)?.[0].matchAll(/'([^']+)'/g)??[])ref(file,m[1]);
  }
}
for(const group of ['B','G'])for(let i=1;i<=10;i++)for(const size of [128,256])ref('avatar.js','assets/avatars/'+group+String(i).padStart(2,'0')+'-'+size+'.webp');
for(const file of [...Array.from(files,x=>'dist/'+x),...['scripts','tests'].flatMap(dir=>readdirSync(dir,{recursive:true}).map(x=>dir+'/'+x)),...readdirSync('.')]){
  if(!/\.m?js$/.test(file))continue;
  const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  if(result.status!==0)error(file,result.stderr||result.error);
  syntax++;
}
console.log({files:files.size,refs,syntax,errors});
if(errors)process.exitCode=1;
