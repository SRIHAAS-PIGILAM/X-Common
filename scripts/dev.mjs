import {createServer} from 'node:http';
import {realpath,readFile,stat} from 'node:fs/promises';
import {join,sep,extname} from 'node:path';
const root=await realpath('dist');
const types={html:'text/html',css:'text/css',js:'text/javascript',webmanifest:'application/manifest+json',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',txt:'text/plain',png:'image/png',jpg:'image/jpeg',ico:'image/x-icon'};
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  const fail=n=>res.writeHead(n).end(String(n));
  if(!['GET','HEAD'].includes(req.method))return fail(405);
  try{
    const path=decodeURIComponent(req.url.split('?')[0]);
    if(!path.startsWith('/')||path.startsWith('//')||/[\\:\0]/.test(path)||path.split('/').includes('..'))return fail(403);
    let file=await realpath(join(root,path));
    if(file!==root&&!file.startsWith(root+sep))return fail(403);
    if((await stat(file)).isDirectory()){
      if(!path.endsWith('/'))return res.writeHead(308,{Location:req.url.split('?')[0]+'/'}).end();
      file=await realpath(join(file,'index.html'));
    }
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile())return fail(404);
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file).slice(1)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':data.length});
    res.end(req.method==='HEAD'?undefined:data);
  }catch(e){fail(e instanceof URIError?400:404)}
}).listen(port,'0.0.0.0',()=>console.log('COMMON server running on port '+port));
