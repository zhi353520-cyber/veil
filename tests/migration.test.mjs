import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startStaticOrigin} from './static-origin.mjs';
import release from '../app/version.json' with { type:'json' };
const {version:releaseVersion}=release;

const legacy=process.env.VEIL_V01_APP;
const current=fileURLToPath(new URL('../app',import.meta.url));

test('V0.1 upgrade via the offline resource refresh retains original bytes, edit state and undo history',{skip:!legacy},async()=>{
  const {chromium}=createRequire(import.meta.url)('playwright');
  let release=legacy;
  const requests=[];
  const server=await startStaticOrigin({root:()=>release,onRequest:req=>requests.push([
    req.url,release===legacy?'V0.1':'V0.4'
  ])});
  try{
    const profile=await mkdtemp(resolve(tmpdir(),'veil-migration-'));
    const launch=()=>chromium.launchPersistentContext(profile,{executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',
      viewport:{width:390,height:844},args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
    let context=await launch();
    try{
      const url=server.url;
      let page=await context.newPage();
      const saved=()=>page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
      const records=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
        const request=indexedDB.open('veil-projects',1);
        request.onerror=reject;
        request.onsuccess=()=>{
          const db=request.result;
          const tx=db.transaction(['projects','assets']);
          const projects=tx.objectStore('projects').getAll(), assets=tx.objectStore('assets').getAll();
          tx.onerror=reject;
          tx.oncomplete=async()=>{
            const file=assets.result[0].file;
            resolve({project:projects.result[0],bytes:Array.from(new Uint8Array(await file.arrayBuffer()))});
            db.close();
          };
        };
      }));
      await page.goto(url);
      assert.equal(await page.locator('.version').innerText(),'V0.1');
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
      await page.locator('#photo-picker').setInputFiles(fileURLToPath(new URL('./fixtures/nasa-astronaut.jpg',import.meta.url)));
      await saved();
      await page.getByRole('button',{name:'水平镜像',exact:true}).click();
      await saved();
      const before=await records();
      assert.equal(before.project.edit.flip,true);
      assert.equal(before.project.undo.length,1);
      release=current;
      await page.goto(new URL('./update.html',url).href);
      await page.getByRole('button',{name:'重新准备离线资源'}).click();
      await page.getByRole('link',{name:'重新打开 VÉIL.'}).waitFor();
      await context.close();
      context=await launch();
      page=await context.newPage();
      await page.goto(url);
      assert.equal(await page.locator('.version').innerText(),'V'+releaseVersion,JSON.stringify(requests));
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
      const after=await records();
      assert.deepEqual(after,before);
      await context.setOffline(true);
      await page.getByRole('button',{name:/^nasa-astronaut.jpg/}).click();
      assert.equal(await page.getByRole('button',{name:'水平镜像',exact:true}).getAttribute('aria-pressed'),'true');
      await page.getByRole('button',{name:'撤销',exact:true}).click();
      await saved();
      assert.equal(await page.getByRole('button',{name:'水平镜像',exact:true}).getAttribute('aria-pressed'),'false');
    }finally{await context.close();await rm(profile,{recursive:true,force:true});}
  }finally{await server.stop();}
});
