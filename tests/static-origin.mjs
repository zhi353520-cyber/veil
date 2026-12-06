import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const app=fileURLToPath(new URL('../app',import.meta.url));
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css',
  '.webmanifest':'application/manifest+json','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};

export async function startStaticOrigin({root=()=>app,prefix='/',onRequest=()=>{}}={}){
  const server=createServer(async(req,res)=>{
    try{
      onRequest(req);
      const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
      if(!pathname.startsWith(prefix)||!['GET','HEAD'].includes(req.method)){
        res.writeHead(404).end();
        return;
      }
      const directory=resolve(root());
      const file=resolve(directory,pathname.slice(prefix.length)||'index.html');
      if(!file.startsWith(directory+sep)){
        res.writeHead(404).end();
        return;
      }
      const body=await readFile(file);
      res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream',
        'Content-Length':body.byteLength,'Cache-Control':'no-cache'});
      res.end(req.method==='HEAD'?undefined:body);
    }catch{res.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+prefix;
  let closing;
  return {
    url,
    stop(){
      if(!closing){
        closing=new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
        server.closeAllConnections();
      }
      return closing;
    }
  };
}
