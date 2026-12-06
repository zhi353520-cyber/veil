import {readdir,readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const args=process.argv.slice(2);
const local=args[0]==='--local';
const target=args[local?1:0];
if(!target||args.length!==(local?2:1)){
  console.error('Usage: node scripts/verify-static.mjs [--local] https://example.org/veil/');
  process.exit(2);
}

const allowed={'.html':['text/html'],'.css':['text/css'],
  '.js':['text/javascript','application/javascript','application/x-javascript'],
  '.mjs':['text/javascript','application/javascript','application/x-javascript'],
  '.webmanifest':['application/manifest+json','application/json'],
  '.png':['image/png'],'.webp':['image/webp']};

async function list(dir,prefix=''){
  const files=[];
  for(const item of await readdir(dir,{withFileTypes:true})){
    const path=prefix+item.name;
    if(item.isDirectory())files.push(...await list(new URL(item.name+'/',dir),path+'/'));
    else if(item.isFile())files.push(path);
  }
  return files.sort();
}

async function verify(scope,root,path){
  const served=await fetch(new URL(path,scope),{redirect:'manual',signal:AbortSignal.timeout(15000)});
  if(served.status!==200)throw new Error('HTTP '+served.status+'; expected direct unauthenticated HTTP 200');
  const source=await readFile(new URL(path||'index.html',root));
  const body=Buffer.from(await served.arrayBuffer());
  if(!body.equals(source))throw new Error('served bytes differ from the VÉIL. static package');
  const mime=served.headers.get('content-type')?.toLowerCase().split(';')[0].trim();
  const types=allowed[extname(path||'index.html')];
  if(types&&!types.includes(mime))throw new Error('invalid Content-Type '+String(mime));
  if(path==='sw.js'){
    const value=served.headers.get('service-worker-allowed');
    if(value){
      const allowedScope=new URL(value,new URL(path,scope));
      if(scope.origin!==allowedScope.origin||!scope.pathname.startsWith(allowedScope.pathname)){
        throw new Error('Service-Worker-Allowed excludes the installed app path');
      }
    }
  }
}

try{
  const scope=new URL(target);
  const loopback=['127.0.0.1','localhost','[::1]'].includes(scope.hostname);
  if(scope.username||scope.password||scope.search||scope.hash||!scope.pathname.endsWith('/')||
     (scope.protocol!=='https:'&&!(local&&loopback&&scope.protocol==='http:'))){
    throw new Error('use the final HTTPS directory URL ending in /, without a token, query or fragment');
  }
  const root=new URL('../app/',import.meta.url);
  const files=['',...await list(root)];
  const failures=[];
  for(let i=0;i<files.length;i+=6){
    await Promise.all(files.slice(i,i+6).map(async path=>{
      try{await verify(scope,root,path);}
      catch(error){failures.push((path||'/')+': '+error.message);}
    }));
  }
  if(failures.length)throw new Error(failures.join('\n'));
  console.log('VÉIL. static release verified at '+scope.href+' ('+files.length+' paths, no login).');
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
