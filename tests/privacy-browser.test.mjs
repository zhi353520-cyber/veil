import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readdir} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {attachCaptureMetadata,readJPEGMetadata} from '../app/image.mjs';
import {startStaticOrigin} from './static-origin.mjs';

const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const saved=page=>page.getByText('草稿已保存',{exact:true}).waitFor();
const markers=['VEIL-QA-FILE-4721','VEIL-QA-EXIF-8629','VEIL-QA-JPEG-PAYLOAD-3917','VEIL-QA-EDIT-2036'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

async function testPhoto(page){
  const bytes=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=384;
    canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#286e47';ctx.fillRect(0,0,384,256);
    ctx.fillStyle='#efa032';ctx.fillRect(50,40,120,100);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  const jpeg=new Blob([Uint8Array.from(bytes)],{type:'image/jpeg'});
  const marked=attachCaptureMetadata(jpeg,{make:'VEIL QA',model:markers[1],lens:'synthetic lens',focal:4.2});
  const content=Buffer.from(await marked.arrayBuffer());
  const comment=Buffer.from(markers[2]);
  return Buffer.concat([content.subarray(0,2),Buffer.from([0xff,0xfe,0,comment.length+2]),comment,content.subarray(2)]);
}
async function exportPhoto(page,includeMetadata){
  await button(page,'导出').click();
  await page.getByLabel('保留基本拍摄信息').setChecked(includeMetadata);
  await button(page,'生成图片').click();
  const event=page.waitForEvent('download');
  await button(page,'下载图片').click();
  const download=await event;
  const bytes=Buffer.concat(await Array.fromAsync(await download.createReadStream()));
  await page.locator('#dialog-content').getByRole('button',{name:'关闭',exact:true}).click();
  return bytes;
}
async function snapshot(page){
  return page.evaluate(async()=>{
    const store=await import('./store.mjs');
    return Promise.all((await store.listProjects()).map(async project=>{
      const files=await Promise.all(project.assets.map(async id=>{
        const {file}=await store.fetchAsset(id);
        const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
        return Array.from(new Uint8Array(digest),part=>part.toString(16).padStart(2,'0')).join('');
      }));
      return {name:project.name,edit:project.edit,undo:project.undo??[],files};
    }));
  });
}

test(engine+' keeps photo bytes, EXIF and edits local and separates independent profiles',{timeout:120000},async()=>{
  const actual=[],attempts=[],sockets=[],errors=[];
  const origin=await startStaticOrigin({prefix:'/veil/',onRequest:req=>{
    actual.push({url:new URL(req.url,origin.url).href,method:req.method,headers:req.headers});
  }});
  let browser;
  try{
    browser=engine==='webkit'?await webkit.launch({executablePath:process.env.VEIL_WEBKIT}):await chromium.launch({
      executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',
      args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
    async function profile(){
      const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
      context.on('request',request=>{
        const url=new URL(request.url());
        if(['http:','https:'].includes(url.protocol))attempts.push({url:url.href,method:request.method(),
          headers:request.headers(),body:request.postData()});
      });
      context.on('page',page=>{
        page.on('websocket',connection=>sockets.push(connection.url()));
        page.on('pageerror',error=>errors.push(error.message));
      });
      const page=await context.newPage();
      await page.goto(origin.url);
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
      return {context,page};
    }
    const {context:contextA,page:a}=await profile();
    const {page:b}=await profile();
    assert.deepEqual(await snapshot(b),[]);
    const photo=await testPhoto(a);
    const file={name:markers[0]+'.jpg',mimeType:'image/jpeg',buffer:photo};
    await a.locator('#photo-picker').setInputFiles(file);
    await a.getByText(markers[1],{exact:true}).waitFor();
    await button(a,'水平镜像').click();
    await saved(a);
    const originalProject=(await snapshot(a))[0];
    assert.equal(originalProject.name,file.name);
    assert.deepEqual(originalProject.files,[sha(photo)]);
    assert.equal(originalProject.edit.flip,true);
    assert.equal(originalProject.undo.length,1);

    const defaultExport=await exportPhoto(a,false);
    assert.deepEqual(readJPEGMetadata(Uint8Array.from(defaultExport).buffer),{});
    const localMetadataExport=await exportPhoto(a,true);
    assert.equal(readJPEGMetadata(Uint8Array.from(localMetadataExport).buffer).model,markers[1]);
    assert.equal(localMetadataExport.includes(Buffer.from(markers[2])),false);

    await button(a,'返回').click();
    await button(a,'自由拼贴').click();
    await a.locator('#photo-picker').setInputFiles({...file,name:'synthetic-collage.jpg'});
    await button(a,'添加文字').click();
    await a.getByLabel('图层文字').fill(markers[3]);
    await a.getByLabel('图层文字').press('Tab');
    await saved(a);
    await button(a,'返回').click();
    const localDrafts=await snapshot(a);
    assert.equal(localDrafts.length,2);
    const collage=localDrafts.find(project=>project.name==='自由拼贴');
    assert.equal(collage.edit.layers.some(layer=>layer.text===markers[3]),true);
    assert.ok(collage.undo.length>=2);
    assert.deepEqual(await snapshot(b),[]);
    await b.locator('#photo-picker').setInputFiles({...file,name:'profile-b-only.jpg'});
    await saved(b);
    assert.deepEqual((await snapshot(b)).map(project=>project.name),['profile-b-only.jpg']);

    const sameProfile=await contextA.newPage();
    await sameProfile.goto(origin.url);
    assert.deepEqual(await snapshot(sameProfile),localDrafts);
    await a.reload();
    assert.deepEqual(await snapshot(a),localDrafts);

    const files=await readdir(new URL('../app/',import.meta.url),{recursive:true,withFileTypes:true});
    const appPath=fileURLToPath(new URL('../app/',import.meta.url));
    const allowed=new Set(files.filter(entry=>entry.isFile()).map(entry=>
      new URL(relative(appPath,join(entry.parentPath,entry.name)),origin.url).href));
    allowed.add(origin.url);
    allowed.add(new URL('/favicon.ico',origin.url).href);
    for(const request of [...actual,...attempts]){
      assert.ok(allowed.has(request.url),'unexpected request destination: '+request.url);
      assert.ok(['GET','HEAD'].includes(request.method),'unexpected request method: '+request.method);
      assert.ok(!request.body&&!Number(request.headers['content-length']??0),'unexpected request body');
      for(const marker of markers)assert.ok(!JSON.stringify(request).includes(marker),'canary appeared in a request');
    }
    assert.ok(actual.length>0,'server observed the app download');
    assert.deepEqual(sockets,[]);
    assert.deepEqual(errors,[]);
    console.log(engine+' privacy requests checked: '+actual.length+' server requests and '+attempts.length+' browser observations.');
  }finally{
    await browser?.close();
    await origin.stop();
  }
});
