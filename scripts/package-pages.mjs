import assert from 'node:assert/strict';
import {cp,readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';

const app=new URL('../app/',import.meta.url);
const target=resolve(process.argv[2]??'_site');
const json=async path=>JSON.parse(await readFile(new URL(path,app),'utf8'));

const release=await json('version.json');
assert.match(release.version,/^\d+\.\d+\.\d+$/);
const packageJSON=JSON.parse(await readFile(new URL('../package.json',app),'utf8'));
assert.equal(packageJSON.version,release.version,'npm version and public release must match');
const manifest=await json('manifest.webmanifest');
for(const field of ['id','scope','start_url'])assert.equal(manifest[field],'./',field+' must remain compatible with the installed PWA');

const html=await readFile(new URL('index.html',app),'utf8');
assert.ok(html.includes('name="veil-release" content="'+release.version+'"'));
assert.ok(html.includes('class="version">V'+release.version+'</span>'));
const sw=await readFile(new URL('sw.js',app),'utf8');
const worker=runInNewContext(sw+'\n({version:VERSION,resources:APP})',{
  URL,self:{registration:{scope:'https://example.org/veil/'},addEventListener(){}}
},{timeout:1000});
assert.equal(worker.version,release.version,'worker and app release must match');
const resources=new Set(worker.resources);
assert.equal(resources.size,worker.resources.length,'duplicate cache resource');
for(const path of ['./','./version.json','./index.html','./manifest.webmanifest','./updates.mjs'])assert.ok(resources.has(path),path);
for(const path of resources){
  assert.match(path,/^\.\/(?:[\w.-]+\/)*[\w.-]*$/);
  assert.ok(!path.slice(2).split('/').includes('..'));
  const file=await stat(new URL(path==='./'?'index.html':path,app));
  assert.ok(file.isFile()&&file.size>0,'missing or empty cache resource: '+path);
}
for(const icon of manifest.icons)assert.ok(resources.has(icon.src),'missing cached icon '+icon.src);

await cp(fileURLToPath(app),target,{recursive:true,force:false,errorOnExist:true});
console.log('Packaged VÉIL. '+release.version+' for GitHub Pages ('+resources.size+' precached URLs).');
