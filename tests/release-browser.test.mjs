import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cp,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startStaticOrigin} from './static-origin.mjs';
import release from '../app/version.json' with { type:'json' };
const {version:releaseVersion}=release;

const nextVersion=releaseVersion.replace(/\d+$/,patch=>String(Number(patch)+1));
const legacy=process.env.VEIL_V042_APP??process.env.VEIL_V041_APP??process.env.VEIL_V04_APP??process.env.VEIL_V03_APP??process.env.VEIL_V02_APP;
const legacyVersion=process.env.VEIL_V042_APP?'0.4.2':process.env.VEIL_V041_APP?'0.4.1':process.env.VEIL_V04_APP?'0.4.0':process.env.VEIL_V03_APP?'0.3.0':'0.2';
const current=fileURLToPath(new URL('../app/',import.meta.url));
const fixture=fileURLToPath(new URL('./fixtures/nasa-astronaut.jpg',import.meta.url));
const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const waitForVersion=(page,version)=>page.waitForFunction(expected=>
  document.querySelector('.version')?.textContent===expected,'V'+version);

async function activeVersion(page,version){
  await page.waitForFunction(async expected=>{
    const worker=navigator.serviceWorker.controller;
    if(!worker)return false;
    const channel=new MessageChannel();
    try{
      return await new Promise(resolve=>{
        channel.port1.onmessage=event=>resolve(event.data===expected);
        worker.postMessage({type:'veil:version'},[channel.port2]);
        setTimeout(()=>resolve(false),400);
      });
    }finally{channel.port1.close();}
  },version,{polling:450});
}
async function requestUpdate(page){
  await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update();});
}
async function databaseContents(page){
  return page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('veil-projects',1);
      open.onsuccess=()=>resolve(open.result);
      open.onerror=()=>reject(open.error);
    });
    try{
      const read=(name,key)=>new Promise((resolve,reject)=>{
        const store=db.transaction(name).objectStore(name);
        const req=key?store.get(key):store.getAll();
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
      });
      const [projects,assets,setting]=await Promise.all([
        read('projects'),read('assets'),read('settings','release-test-setting')
      ]);
      const bytes=async blob=>blob instanceof Blob?blob.arrayBuffer():blob.bytes;
      const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await bytes(blob))));
      return {projects:await Promise.all(projects.map(async ({thumb,...item})=>({...item,thumb:await hash(thumb)}))),
        assets:await Promise.all(assets.map(async ({file,...item})=>({...item,file:await hash(file)}))),setting};
    }finally{db.close();}
  });
}

test(engine+' updates installed V'+legacyVersion+' at /veil/, protects open editors and rolls back without deleting data',{skip:!legacy,timeout:120000},async()=>{
  const {chromium,webkit}=createRequire(import.meta.url)('playwright');
  const staged=await mkdtemp(resolve(tmpdir(),'veil-v04-next-'));
  let origin,browser;
  try{
    const next=resolve(staged,'app');
    await cp(current,next,{recursive:true});
    for(const path of ['index.html','version.json','sw.js']){
      const file=resolve(next,path);
      await writeFile(file,(await readFile(file,'utf8')).replaceAll(releaseVersion,nextVersion));
    }
    let release=legacy;
    origin=await startStaticOrigin({prefix:'/veil/',root:()=>release});
    browser=engine==='webkit'?await webkit.launch({executablePath:process.env.VEIL_WEBKIT}):
      await chromium.launch({executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',
        args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    let page=await context.newPage();
    await page.goto(origin.url);
    await waitForVersion(page,legacyVersion);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.locator('#photo-picker').setInputFiles(fixture);
    await page.getByRole('button',{name:'水平镜像',exact:true}).click();
    await page.getByText('草稿已保存',{exact:true}).waitFor();
    await page.evaluate(async()=>{
      const store=await import('./store.mjs');
      await store.writeSetting('release-test-setting',{preset:'kept'});
    });
    const privateData=['0.4.1','0.4.2'].includes(legacyVersion)?await page.evaluate(async()=>{
      const store=await import('./store.mjs'),library=await import('./library.mjs');
      await store.writeSetting('creative-favorites',['swag-1']);
      await store.writeSetting('stock-favorites',['gem-0']);
      const canvas=document.createElement('canvas');canvas.width=canvas.height=10;
      const ctx=canvas.getContext('2d');ctx.fillRect(1,1,8,8);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      await library.storeLibrary([{file:new File([blob],'old-sticker.png',{type:'image/png'}),preview:blob}]);
      return (await library.listLibrary())[0].name;
    }):null;
    if(legacyVersion==='0.4.2'){
      await page.evaluate(async()=>{
        const {listProjects,fetchAsset}=await import('./store.mjs');
        const {DEFAULT_COLLAGE,makeLayer}=await import('./model.mjs');
        const [photo]=await listProjects();
        const source=await fetchAsset(photo.asset);
        const id='zz-old-stack-image';
        const {type}=source.file,bytes=await source.file.arrayBuffer();
        const layers=[{...makeLayer(id,0),id:'old-photo'},{
          ...makeLayer(null,1),id:'old-text',kind:'text',text:'Old title',font:'杂志衬线',ink:'#141414',
          align:'center',fontSize:.16,opacity:.77
        }];
        const db=await new Promise((resolve,reject)=>{
          const opening=indexedDB.open('veil-projects',1);
          opening.onsuccess=()=>resolve(opening.result);opening.onerror=()=>reject(opening.error);
        });
        try{
          await new Promise((resolve,reject)=>{
            const tx=db.transaction(['projects','assets'],'readwrite');
            tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
            tx.objectStore('projects').put({id:'zz-old-stack',type:'collage',name:'旧拼贴',assets:[id],
              updated:Date.now(),thumb:{type,bytes},edit:{...DEFAULT_COLLAGE,layers},
              undo:[{label:'旧拼贴历史',edit:{...DEFAULT_COLLAGE,layers:layers.slice(0,1)}}]});
            tx.objectStore('assets').put({id,name:source.name,file:{type,bytes}});
          });
        }finally{db.close();}
      });
    }
    const before=await databaseContents(page);
    assert.equal(before.projects[0].edit.flip,true);
    assert.equal(before.projects[0].undo.length,1);

    release=current;
    await requestUpdate(page);
    await activeVersion(page,legacyVersion==='0.2'?releaseVersion:legacyVersion);
    if(legacyVersion!=='0.2'){
      await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.ready).waiting));
      assert.deepEqual(await databaseContents(page),before);
      await page.getByRole('button',{name:'返回',exact:true}).click();
      await activeVersion(page,releaseVersion);
      await waitForVersion(page,releaseVersion);
    }
    await page.close();
    page=await context.newPage();
    await page.goto(origin.url);
    await waitForVersion(page,releaseVersion);
    assert.deepEqual(await databaseContents(page),before);
    if(privateData){
      const kept=await page.evaluate(async()=>{
        const store=await import('./store.mjs'),library=await import('./library.mjs');
        return [(await library.listLibrary())[0].name,await store.readSetting('creative-favorites'),await store.readSetting('stock-favorites')];
      });
      assert.deepEqual(kept,[privateData,['swag-1'],['gem-0']]);
    }
    if(legacyVersion==='0.4.2'){
      await page.getByRole('button',{name:/^旧拼贴/}).click();
      await page.getByRole('button',{name:'Old title',exact:true}).waitFor();
      assert.deepEqual(await page.locator('.stack-name').allTextContents(),['Old title','nasa-astronaut.jpg']);
      await page.getByRole('button',{name:'返回',exact:true}).click();
    }
    await page.getByRole('button',{name:/^nasa-astronaut.jpg/}).click();
    assert.equal(await page.getByRole('button',{name:'水平镜像',exact:true}).getAttribute('aria-pressed'),'true');

    const home=await context.newPage();
    await home.goto(origin.url);
    await waitForVersion(home,releaseVersion);
    release=next;
    await requestUpdate(home);
    await home.waitForFunction(async()=>Boolean((await navigator.serviceWorker.ready).waiting));
    await activeVersion(home,releaseVersion);
    await waitForVersion(page,releaseVersion);
    assert.equal(await page.getByRole('button',{name:'水平镜像',exact:true}).getAttribute('aria-pressed'),'true');

    await page.getByRole('button',{name:'返回',exact:true}).click();
    await waitForVersion(page,nextVersion);
    await waitForVersion(home,nextVersion);
    assert.deepEqual(await databaseContents(home),before);
    if(legacyVersion!=='0.2'){
      await home.close();
      release=legacy;
      await requestUpdate(page);
      await waitForVersion(page,legacyVersion);
      await activeVersion(page,legacyVersion);
      assert.deepEqual(await databaseContents(page),before);
    }
    await origin.stop();
    await page.reload();
    await waitForVersion(page,legacyVersion!=='0.2'?legacyVersion:nextVersion);
    await page.getByRole('button',{name:/^nasa-astronaut.jpg/}).click();
    await page.getByRole('button',{name:'撤销',exact:true}).click();
    await page.getByText('草稿已保存',{exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'水平镜像',exact:true}).getAttribute('aria-pressed'),'false');
  }finally{
    await browser?.close();
    await origin?.stop();
    await rm(staged,{recursive:true,force:true});
  }
});
