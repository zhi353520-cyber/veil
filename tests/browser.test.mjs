import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {mkdir} from 'node:fs/promises';
import {radialPoint} from '../app/model.mjs';

import {startStaticOrigin} from './static-origin.mjs';
const chrome=process.env.VEIL_CHROMIUM??'/usr/bin/chromium';

test('mobile viewport: local editing, desktop WebGL, full-size exports and offline reload',async()=>{
  const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
  const origin=process.env.VEIL_TEST_URL?null:await startStaticOrigin({prefix:'/veil/'});
  const url=process.env.VEIL_TEST_URL??origin.url;
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,acceptDownloads:true});
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    const errors=[],foreign=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{
      const destination=new URL(request.url());
      if(['http:','https:'].includes(destination.protocol)&&(destination.origin!==new URL(url).origin||request.method()!=='GET'))foreign.push(request.url());
    });
    await page.goto(url);
    await page.locator('#hero-title').waitFor();
    const screenshots=process.env.VEIL_SCREENSHOTS;
    if(screenshots){await mkdir(screenshots,{recursive:true});await page.screenshot({path:screenshots+'/home-mobile.png',fullPage:true});}
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    async function fixture(w,h,name='test-grid.png'){
      const data=await page.evaluate(([w,h])=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        const gradient=ctx.createLinearGradient(0,0,w,0);
        gradient.addColorStop(0,'rgb(16,20,50)');gradient.addColorStop(1,'rgb(240,220,100)');
        ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#ff3030';ctx.fillRect(w*0.05,h*0.07,w*.1,h*.1);
        ctx.fillStyle='#010101';ctx.fillRect(Math.floor(w/2)-1,Math.floor(h/2)-1,3,3);
        return c.toDataURL().split(',')[1];
      },[w,h]);
      return {name,mimeType:'image/png',buffer:Buffer.from(data,'base64')};
    }
    const raster=await fixture(4000,3000);
    const second=await fixture(512,340,'second.png');
    await page.locator('#photo-picker').setInputFiles(raster);
    await page.waitForFunction(()=>document.querySelector('#dimensions').textContent==='4000 × 3000 px');
    const sample=(x,y)=>page.locator('#preview').evaluate((c,[x,y])=>Array.from(c.getContext('2d').getImageData(Math.floor(c.width*x),Math.floor(c.height*y),1,1).data),[x,y]);
    const before=await sample(.2,.5);
    assert.ok(before[0]>45&&before[0]<80&&before[3]===255);
    await page.getByRole('button',{name:'水平镜像',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
    assert.ok((await sample(.2,.5))[0]>180);
    await page.getByRole('button',{name:'撤销',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
    assert.ok(Math.abs((await sample(.2,.5))[0]-before[0])<2);
    const profile={schema:1,projection:'brown-radial',state:'uncorrected',width:4000,height:3000,k1:-.9,k2:0,cx:.5,cy:.5};
    await page.locator('#calibration-picker').setInputFiles({name:'calibration.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(profile))});
    await page.getByRole('button',{name:'应用校准'}).click();
    await page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
    const corrected=await sample(.9,.5);
    const expected=16+224*radialPoint(.9,.5,profile,1)[0];
    assert.ok(Math.abs(corrected[0]-expected)<3,'calibrated ramp sample '+corrected);
    await page.getByRole('button',{name:'滑动对比'}).click();
    await page.locator('#original').waitFor({state:'visible'});
    await page.getByRole('button',{name:'滑动对比'}).click();
    await page.getByRole('tab',{name:'调色'}).click();
    await page.getByLabel('曝光',{exact:true}).fill('0.5');
    await page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
    assert.ok((await sample(.2,.5))[0]>before[0]);
    await page.getByRole('tab',{name:'镜像',exact:true}).click();
    if(screenshots)await page.screenshot({path:screenshots+'/editor-mobile.png',fullPage:true});
    async function exportImage(format,custom){
      await page.getByRole('button',{name:'导出',exact:true}).click();
      await page.getByLabel('格式',{exact:true}).selectOption(format);
      if(custom){
        await page.getByLabel('尺寸',{exact:true}).selectOption('custom');
        await page.getByLabel('长边（像素）').fill(String(custom));
      }
      await page.getByRole('button',{name:'生成图片'}).click();
      const downloadPromise=page.waitForEvent('download');
      await page.getByRole('button',{name:'下载图片'}).click({timeout:30000});
      const download=await downloadPromise;
      const stream=await download.createReadStream();
      const chunks=[];for await(const item of stream)chunks.push(item);
      await page.getByRole('button',{name:'关闭',exact:true}).click();
      return Buffer.concat(chunks);
    }
    const png=await exportImage('image/png');
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[4000,3000]);
    const sourceDetail=await page.evaluate(async data=>{
      const blob=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'});
      const bitmap=await createImageBitmap(blob);
      const c=document.createElement('canvas');c.width=8;c.height=1;
      const ctx=c.getContext('2d');
      ctx.drawImage(bitmap,1998,1500,8,1,0,0,8,1);
      bitmap.close();
      return Array.from(ctx.getImageData(0,0,8,1).data).filter((_,i)=>i%4===0);
    },png.toString('base64'));
    assert.ok(sourceDetail[2]<18&&sourceDetail[7]>110,'full-source detail '+sourceDetail);
    const jpeg=await exportImage('image/jpeg',800);
    assert.equal(jpeg.readUInt16BE(0),0xffd8);
    const jpegSize=await page.evaluate(async data=>{
      const blob=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/jpeg'});
      const bitmap=await createImageBitmap(blob);
      return [bitmap.width,bitmap.height];
    },jpeg.toString('base64'));
    assert.deepEqual(jpegSize,[800,600]);

    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.getByRole('button',{name:'自由拼贴',exact:true}).click();
    await page.locator('#photo-picker').evaluate(input=>input.multiple=true);
    await page.locator('#photo-picker').setInputFiles([raster,second]);
    await page.getByRole('button',{name:'复制',exact:true}).click();
    await page.getByRole('tab',{name:'画布',exact:true}).click();
    await page.getByRole('button',{name:'拍立得',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#save-state').textContent==='草稿已保存');
    const collage=await exportImage('image/png',500);
    assert.deepEqual([collage.readUInt32BE(16),collage.readUInt32BE(20)],[400,500]);
    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.getByRole('button',{name:'设置',exact:true}).click();
    assert.match(await page.locator('#dialog').innerText(),/离线缓存已就绪/);
    await page.getByRole('button',{name:'关闭',exact:true}).click();
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button',{name:/^test-grid.png/}).click();
    await page.waitForFunction(()=>document.querySelector('#dimensions').textContent==='4000 × 3000 px');
    assert.ok((await sample(.2,.5))[0]>before[0]);
    const offline=await exportImage('image/png',700);
    assert.deepEqual([offline.readUInt32BE(16),offline.readUInt32BE(20)],[700,525]);
    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.getByRole('button',{name:'删除草稿 test-grid.png'}).click();
    await page.getByRole('button',{name:'删除草稿',exact:true}).click();
    await page.getByRole('button',{name:/^test-grid.png/}).waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    assert.deepEqual(foreign,[]);
    if(screenshots){
      const desktop=await browser.newPage({viewport:{width:1440,height:1000}});
      await desktop.goto(url);
      await desktop.screenshot({path:screenshots+'/home-desktop.png',fullPage:true});
    }
  }finally{await browser.close();await origin?.stop();}
});
