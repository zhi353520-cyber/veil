import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {writeFile,mkdir} from 'node:fs/promises';
import {startStaticOrigin} from './static-origin.mjs';
import release from '../app/version.json' with { type:'json' };
const {version:releaseVersion}=release;
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const externalURL=process.env.VEIL_TEST_URL;
const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const offline=process.env.VEIL_TEST_ONLINE_ONLY!=='1';
const photoFixture=fileURLToPath(new URL('./fixtures/nasa-astronaut.jpg',import.meta.url));
async function saved(page){
  const state=page.locator('#save-state');
  try{await page.getByText('草稿已保存',{exact:true}).waitFor();}
  catch(error){throw new Error('Draft state: '+await state.innerText(),{cause:error});}
}
const tab=(page,name)=>page.getByRole('tab',{name,exact:true}).click();
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function setRange(slider,value){
  if(engine!=='webkit'){await slider.fill(String(value));return;}
  await slider.focus();
  const direction=Number(await slider.inputValue())>value?'ArrowLeft':'ArrowRight';
  await slider.press(direction);
}
const picker=(page,id,name,type,data)=>page.locator('#'+id).setInputFiles({name,mimeType:type,buffer:data});

async function launch(){
  if(engine==='webkit')return webkit.launch({executablePath:process.env.VEIL_WEBKIT});
  return chromium.launch({executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',
      '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
}
async function waitForCanvas(page){
  await page.waitForFunction(()=>document.querySelector('#dimensions').textContent.includes(' px'));
}
const pixels=page=>page.locator('#preview').evaluate(async canvas=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
  let weighted=0;for(let i=0;i<data.length;i+=12)weighted+=data[i]*3+data[i+1]+data[i+2]*2;
  return [weighted,canvas.width,canvas.height];
});

async function exportFile(page,format,edge){
  await button(page,'导出').click();
  await page.getByLabel('格式',{exact:true}).selectOption(format);
  await page.getByLabel('尺寸',{exact:true}).selectOption('custom');
  await page.getByLabel('长边（像素）').fill(String(edge));
  await button(page,'生成图片').click();
  const event=page.waitForEvent('download');
  await button(page,'下载图片').click();
  const download=await event;
  const data=Buffer.concat(await Array.fromAsync(await download.createReadStream()));
  await page.locator('#dialog-content').getByRole('button',{name:'关闭',exact:true}).click();
  return data;
}

test(engine+' mobile layout, calibrated metadata, filters, RGB, '+(offline?'offline ':'')+'face landmarks and layered collage',async()=>{
  const browser=await launch();
  let origin;
  try{
    origin=externalURL?null:await startStaticOrigin({prefix:'/veil/'});
    const url=externalURL??origin.url;
    const profile=devices['iPhone 13'];
    const context=await browser.newContext({viewport:profile.viewport,deviceScaleFactor:2,isMobile:true,hasTouch:true,
      acceptDownloads:true,userAgent:profile.userAgent});
    let page=await context.newPage();
    page.setDefaultTimeout(engine==='webkit'?45000:20000);
    const errors=[],foreign=[];
    context.on('page',trackErrors);
    function trackErrors(current){
      current.on('pageerror',error=>errors.push(error.message));
      if(process.env.VEIL_TEST_LOG)current.on('console',message=>console.error(message.text()));
    }
    trackErrors(page);
    context.on('request',req=>{
      const target=new URL(req.url());
      if(/^https?:$/.test(target.protocol)&&(new URL(url).origin!==target.origin||req.method()!=='GET'))foreign.push(req.url());
    });
    await page.goto(url);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert.equal(await page.locator('.version').innerText(),'V'+releaseVersion);
    const shots=process.env.VEIL_SCREENSHOTS;
    if(shots)await mkdir(shots,{recursive:true});
    const fileData=await page.evaluate(async()=>{
      const {attachCaptureMetadata}=await import('./image.mjs');
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
      const ctx=canvas.getContext('2d');
      const gradient=ctx.createLinearGradient(0,0,512,384);
      gradient.addColorStop(0,'#142438');gradient.addColorStop(1,'#e85020');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,512,384);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
      const output=attachCaptureMetadata(blob,
        {make:'Fixture camera',model:'Test rig',lens:'rear ultra wide',focal:2.2,equivalent:13});
      return Array.from(new Uint8Array(await output.arrayBuffer()));
    });
    const raster=Buffer.from(fileData);
    const fingerprint=createHash('sha256').update(raster).digest('hex');
    const calibration={schema:1,projection:'brown-radial',state:'uncorrected',width:512,height:384,
      k1:-.8,k2:.02,cx:.5,cy:.5,
      camera:{make:'Fixture camera',model:'Test rig',lens:'rear ultra wide',focal:2.2,orientation:1},
      evidence:{source:'Synthetic QA only',capturePipeline:'Synthetic camera fixture',holdoutCount:3,beforeRmsPx:4,afterRmsPx:.4},
      uncorrectedSHA256:[fingerprint]};
    await button(page,'设置').click();
    await picker(page,'catalog-picker','catalog.json','application/json',Buffer.from(JSON.stringify({schema:1,profiles:[calibration]})));
    await page.getByText('本机校准库已保存，下次导入照片时自动核对。').waitFor();
    await button(page,'关闭').click();
    await picker(page,'photo-picker','gradient.jpg','image/jpeg',raster);
    await page.getByText('已匹配可靠的校准，可一键校正。').waitFor();
    await waitForCanvas(page);
    assert.equal(await button(page,'导入校准参数').isVisible(),false);
    const sample=id=>page.locator('#'+id).evaluate(async canvas=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return Array.from(canvas.getContext('2d').getImageData(Math.floor(canvas.width*.91),Math.floor(canvas.height*.58),1,1).data);
    });
    const beforeOptical=await sample('preview');
    await button(page,'一键光学校正').click();
    await page.getByText('已应用核验校准。来源：Synthetic QA only').waitFor();
    assert.notDeepEqual(await sample('preview'),beforeOptical);
    await button(page,'校正前后对比').click();
    assert.deepEqual(await sample('original'),beforeOptical);
    await button(page,'校正前后对比').click();
    await button(page,'撤销').click();
    assert.deepEqual(await sample('preview'),beforeOptical);
    await button(page,'重做').click();
    assert.notDeepEqual(await sample('preview'),beforeOptical);
    assert.equal(await page.locator('.meta dd').first().innerText(),'Test rig');
    const metadata=await page.locator('.meta').innerText();
    assert.match(metadata,/2.2 mm/);assert.match(metadata,/超广角/);
    await page.locator('#panel').getByText('高级校准设置',{exact:true}).click();
    await page.getByLabel('原片校正状态').selectOption('corrected');
    await page.getByText('照片标记为系统已校正，光学校正已停用。').waitFor();
    assert.equal(await button(page,'导入校准参数').count(),0);
    assert.equal(await button(page,'一键光学校正').count(),0);
    assert.deepEqual(await sample('preview'),beforeOptical);
    await button(page,'撤销').click();
    await page.getByRole('slider',{name:'校正强度',exact:true}).waitFor();
    await setRange(page.getByRole('slider',{name:'校正强度',exact:true}),.45);
    await saved(page);
    const visibleStage=await page.locator('#stage').boundingBox();
    await tab(page,'调色');
    const shadows=page.getByRole('slider',{name:'阴影控制点',exact:true});
    await shadows.scrollIntoViewIfNeeded();
    const afterScroll=await page.locator('#stage').boundingBox();
    assert.deepEqual(afterScroll,visibleStage);
    assert.equal(await page.evaluate(()=>scrollY),0);
    let before=await pixels(page);
    await setRange(shadows,.22);
    await saved(page);
    assert.notDeepEqual(await pixels(page),before);
    await button(page,'收起参数面板').click();
    const expanded=await page.locator('#stage').boundingBox();
    assert.ok(expanded.height>visibleStage.height);
    await button(page,'全屏预览').click();
    assert.equal(await page.locator('.tools').isVisible(),false);
    await button(page,'退出全屏预览').click();
    await button(page,'展开参数面板').click();
    await tab(page,'滤镜');
    const monochrome=button(page,'黑白');
    await page.waitForFunction(()=>[...document.querySelectorAll('.tile-choice canvas')].every(canvas=>canvas.width!==300));
    const thumbnail=await monochrome.locator('canvas').evaluate(canvas=>{
      const ctx=canvas.getContext('2d');return Array.from(ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data);
    });
    assert.ok(Math.abs(thumbnail[0]-thumbnail[1])<=2&&Math.abs(thumbnail[1]-thumbnail[2])<=2);
    before=await pixels(page);
    await monochrome.click();await saved(page);
    assert.notDeepEqual(await pixels(page),before);
    await setRange(page.getByRole('slider',{name:'滤镜强度',exact:true}),.4);
    await saved(page);
    if(shots)await page.screenshot({path:shots+'/v02-filters-'+engine+'.png'});
    await button(page,'返回').click();

    if(offline&&origin){
      await origin.stop();
      await assert.rejects(fetch(new URL('./index.html',url),{cache:'no-store'}));
    }else if(offline)await context.setOffline(true);
    if(offline){
      await page.close();
      page=await context.newPage();
      const navigation=await page.goto(url);
      assert.equal(navigation.status(),200);
      if(engine==='chromium')assert.equal(navigation.fromServiceWorker(),true);
      assert.equal(await page.evaluate(async()=>{
        try{await fetch('./uncached-network-probe.txt',{cache:'no-store'});return false;}
        catch{return true;}
      }),true,'an uncached browser request cannot reach the source');
    }else await page.reload();
    await page.locator('#hero-title').waitFor();
    await page.locator('#photo-picker').setInputFiles(photoFixture);
    await waitForCanvas(page);
    await tab(page,'人像');
    before=await pixels(page);
    await button(page,'自然').click();
    await page.getByText(/本机已生成 [1-3] 个局部遮罩/).waitFor({timeout:45000});
    await saved(page);
    assert.notDeepEqual(await pixels(page),before);
    for(const name of ['立体光影','柔和']){
      before=await pixels(page);
      await button(page,name).click();
      await saved(page);
      assert.notDeepEqual(await pixels(page),before);
    }
    await setRange(page.getByRole('slider',{name:'人像强度',exact:true}),.8);
    await saved(page);
    const portrait=await pixels(page);
    const stored=await page.evaluate(async()=>{
      return new Promise((resolve,reject)=>{
        const conn=indexedDB.open('veil-projects');
        conn.onerror=reject;
        conn.onsuccess=()=>{
          const db=conn.result;
          const req=db.transaction('projects').objectStore('projects').getAll();
          req.onsuccess=()=>{resolve(req.result.find(row=>row.name==='nasa-astronaut.jpg').edit);db.close();};
          req.onerror=reject;
        };
      });
    });
    assert.equal(stored.portrait.style,'柔和');
    assert.deepEqual(Object.keys(stored.portrait).sort(),['strength','style']);
    if(shots)await page.screenshot({path:shots+'/v02-portrait-'+engine+'.png'});
    await page.reload();
    await page.getByRole('button',{name:/^nasa-astronaut.jpg/}).click();
    await tab(page,'人像');
    await page.getByText(/本机已生成 [1-3] 个局部遮罩/).waitFor({timeout:45000});
    const restored=await pixels(page);
    assert.deepEqual(restored.slice(1),portrait.slice(1));
    assert.ok(Math.abs(restored[0]-portrait[0])<=portrait[0]*.00025,'restored portrait at equivalent strength');
    const jpeg=await exportFile(page,'image/jpeg',420);
    assert.equal(jpeg.readUInt16BE(0),0xffd8);
    assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9);
    await button(page,'返回').click();

    await button(page,'自由拼贴').click();
    await page.locator('#photo-picker').evaluate(input=>input.multiple=true);
    await picker(page,'photo-picker','collage.jpg','image/jpeg',raster);
    await saved(page);
    await tab(page,'画布');
    await button(page,'9:16').click();
    assert.equal(await page.locator('.template canvas').count(),9);
    await button(page,'银色透明玻璃').click();await saved(page);
    await tab(page,'图层');
    if(engine==='chromium'){
      await page.locator('#panel summary').getByText('高级参数',{exact:true}).click();
      await waitForCanvas(page);
      const stage=await page.locator('#preview').boundingBox();
      const [x,y]=[stage.x+stage.width*.5,stage.y+stage.height*.5];
      const touch=await context.newCDPSession(page);
      const emit=(type,coordinates)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:coordinates.map(([x,y],id)=>({x,y,id}))});
      await emit('touchStart',[[x-20,y],[x+20,y]]);
      await emit('touchMove',[[x-37,y-13],[x+35,y+17]]);
      await emit('touchEnd',[]);
      await saved(page);
      assert.ok(Number(await page.getByRole('slider',{name:'缩放',exact:true}).inputValue())>.69);
      assert.ok(Math.abs(Number(await page.getByRole('slider',{name:'旋转',exact:true}).inputValue()))>8);
      await button(page,'绘制自由遮罩').click();
      const points=[[x-40,y-32],[x+35,y-29],[x+22,y+25],[x-40,y-32]];
      await emit('touchStart',[points[0]]);
      for(const point of points.slice(1))await emit('touchMove',[point]);
      await emit('touchEnd',[]);
      await saved(page);
      assert.equal(await page.getByLabel('遮罩',{exact:true}).inputValue(),'polygon');
    }
    await button(page,'添加文字').click();
    const text=page.getByLabel('图层文字');
    await text.fill('VÉIL. Studio\n私人影像');
    await text.blur();
    if(!await page.getByLabel('字体',{exact:true}).isVisible())await page.locator('#panel summary').getByText('高级参数',{exact:true}).click();
    await page.getByLabel('字体',{exact:true}).selectOption('等宽');
    await tab(page,'添加');
    await button(page,'添加素材').click();
    await tab(page,'图层');
    await button(page,'下移').click();
    await page.locator('.stack-row').filter({has:page.locator('.stack-name[aria-pressed=true]')})
      .getByRole('button',{name:/^锁定 /}).click();
    await page.locator('.stack-row').filter({has:page.locator('.stack-name[aria-pressed=true]')})
      .getByRole('button',{name:/^解锁 /}).click();
    if(!await page.getByRole('slider',{name:'透明度',exact:true}).isVisible())await page.locator('#panel summary').getByText('高级参数',{exact:true}).click();
    await setRange(page.getByRole('slider',{name:'透明度',exact:true}),.55);
    await saved(page);
    const rendered=await page.locator('#preview').evaluate(canvas=>canvas.toDataURL());
    if(shots)await page.screenshot({path:shots+'/v02-collage-'+engine+'.png'});
    assert.ok(rendered.length>10000);
    const data=await exportFile(page,'image/png',720);
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[405,720]);
    const heic=await page.evaluate(async()=>{
      const canvas=document.createElement('canvas');
      const out=await new Promise(resolve=>canvas.toBlob(resolve,'image/heic'));
      return out?.type??null;
    });
    if(shots)await writeFile(shots+'/heic-'+engine+'.txt',String(heic));
    assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  }finally{await browser.close();await origin?.stop();}
});

test('Chromium camera permission, live stream, composition controls and genuine captured frame',{skip:engine!=='chromium'},async()=>{
  const browser=await launch();
  let origin;
  try{
    origin=externalURL?null:await startStaticOrigin({prefix:'/veil/'});
    const url=externalURL??origin.url;
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await page.goto(url);
    await button(page,'导入照片').click();
    await button(page,'打开相机').click();
    await page.waitForFunction(()=>document.querySelector('#camera-video').videoWidth>0);
    await page.evaluate(()=>{
      window.testTrack=document.querySelector('#camera-video').srcObject.getVideoTracks()[0];
    });
    const toggle=button(page,'预览镜像');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await button(page,'构图网格').click();
    assert.equal(await page.locator('#camera-grid').isVisible(),false);
    await button(page,'拍照并编辑').click();
    await saved(page);await waitForCanvas(page);
    assert.match(await page.locator('#project-name').innerText(),/^VEIL-CAMERA-/);
    assert.ok((await pixels(page))[0]>0);
    assert.equal(await page.evaluate(()=>window.testTrack.readyState),'ended');
    assert.equal(await button(page,'水平镜像').getAttribute('aria-pressed'),'false');
  }finally{await browser.close();await origin?.stop();}
});
