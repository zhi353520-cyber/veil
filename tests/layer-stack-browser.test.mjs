import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {startStaticOrigin} from './static-origin.mjs';

const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const saved=page=>page.getByText('草稿已保存',{exact:true}).waitFor();
const names=page=>page.locator('.stack-name').allTextContents();
const thumb=(page,name)=>page.locator('.stack-row').filter({has:button(page,name)}).locator('canvas');
const current=page=>page.evaluate(async()=>{
  const {listProjects}=await import('./store.mjs');
  return (await listProjects()).find(project=>project.id==='layer-test');
});
const color=page=>page.locator('#preview').evaluate(async canvas=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  return Array.from(canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data);
});
async function drag(page,context,from,to){
  await from.scrollIntoViewIfNeeded();
  await to.scrollIntoViewIfNeeded();
  const start=await from.boundingBox(),end=await to.boundingBox();
  const [x,y]=[start.x+start.width/2,start.y+start.height/2];
  const [dx,dy]=[end.x+end.width/2,end.y+end.height/2];
  assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.classList.contains('stack-thumb'),[dx,dy]),true,
    'the destination thumbnail is in the visible list');
  if(engine==='chromium'){
    const touch=await context.newCDPSession(page);
    const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await send('touchStart',[{x,y}]);
    await page.locator('.layer-stack[data-sorting=true]').waitFor();
    for(let step=1;step<=5;step++)await send('touchMove',[{x:x+(dx-x)*step/5,y:y+(dy-y)*step/5}]);
    return async()=>{await send('touchEnd',[]);await touch.detach();};
  }
  await page.mouse.move(x,y);await page.mouse.down();
  await page.locator('.layer-stack[data-sorting=true]').waitFor();
  await page.mouse.move(dx,dy,{steps:6});
  return ()=>page.mouse.up();
}
async function seed(page){
  await page.evaluate(async()=>{
    const {saveProject}=await import('./store.mjs');
    const {makeLayer,DEFAULT_COLLAGE}=await import('./model.mjs');
    function box(id,asset){
      return {...makeLayer(asset,0),id,label:id,x:.5,y:.5,scale:.88,window:[1,1]};
    }
    function file(name,color,transparent=false){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
      const context=canvas.getContext('2d');context.fillStyle=color;
      if(transparent){context.beginPath();context.arc(64,64,47,0,Math.PI*2);context.fill();}
      else context.fillRect(0,0,128,128);
      const bytes=Uint8Array.from(atob(canvas.toDataURL().split(',')[1]),char=>char.charCodeAt(0)).buffer;
      return {id:name,file:{type:'image/png',bytes},name:name+'.png'};
    }
    const photos=[file('red','#db2828'),file('blue','#2828db',true),file('mask','#fff',true)];
    await saveProject({id:'layer-test',name:'图层验收',type:'collage',updated:Date.now(),assets:photos.map(item=>item.id),
      edit:{...DEFAULT_COLLAGE,ratio:'1:1',layers:[
        box('原片','red'),{...box('透明素材','blue'),shape:'raster',maskAsset:'mask'},
        {...box('文字',''),kind:'text',text:'Layer proof',font:'杂志衬线',ink:'#123456',fontSize:.13,x:.28,y:.85,scale:.27}
      ]}},photos);
  });
  await page.reload();
  await page.getByRole('button',{name:/^图层验收/}).click();
  await button(page,'透明素材').waitFor();
}

test(engine+' manages layers, groups, merge, undo and offline HD export', {timeout:155000},async()=>{
  const external=process.env.VEIL_TEST_URL;
  const origin=external?null:await startStaticOrigin({prefix:'/veil/'});
  const url=external??origin.url;
  const args=['--no-sandbox'];
  if(process.env.VEIL_TEST_TLS_PIN)args.push('--ignore-certificate-errors-spki-list='+process.env.VEIL_TEST_TLS_PIN);
  const browser=engine==='webkit'?await webkit.launch({executablePath:process.env.VEIL_WEBKIT}):
    await chromium.launch({executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',args});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,
      hasTouch:true,acceptDownloads:true});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(22000);
    assert.equal((await page.goto(url)).status(),200);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert.equal(await page.locator('.version').textContent(),'V0.4.3');
    await seed(page);
    const red=[219,40,40,255],blue=[40,40,219,255];
    assert.deepEqual(await names(page),['文字','透明素材','原片']);
    assert.deepEqual(await color(page),blue);
    assert.ok(await thumb(page,'透明素材').evaluate(canvas=>canvas.getContext('2d').getImageData(42,42,1,1).data[3]>0));
    await button(page,'透明素材').click();
    await button(page,'下移').click();assert.deepEqual(await color(page),red);
    await button(page,'上移').click();assert.deepEqual(await color(page),blue);
    await button(page,'置顶').click();assert.deepEqual(await names(page),['透明素材','文字','原片']);
    await button(page,'置底').click();assert.deepEqual(await color(page),red);
    await button(page,'撤销').click();assert.deepEqual(await color(page),blue);
    await button(page,'重做').click();assert.deepEqual(await color(page),red);
    const finish=await drag(page,context,thumb(page,'透明素材'),thumb(page,'文字'));
    await page.locator('.stack-row.drop-target').waitFor();
    assert.deepEqual(await color(page),blue,'canvas changes while holding the thumbnail');
    await finish();await saved(page);
    assert.deepEqual(await names(page),['透明素材','文字','原片']);
    await button(page,'重命名').click();
    await page.getByLabel('图层名称').fill('羽翼素材');
    await button(page,'保存名称').click();
    await button(page,'隐藏 羽翼素材').click();assert.deepEqual(await color(page),red);
    await button(page,'显示 羽翼素材').click();assert.deepEqual(await color(page),blue);
    await button(page,'锁定 羽翼素材').click();assert.equal(await button(page,'复制').isDisabled(),true);
    await button(page,'解锁 羽翼素材').click();
    await button(page,'复制').click();
    assert.equal((await names(page)).filter(name=>name==='羽翼素材').length,2);
    await button(page,'删除').click();
    assert.equal((await names(page)).filter(name=>name==='羽翼素材').length,1);

    await button(page,'羽翼素材').click();
    await button(page,'多选').click();await button(page,'文字').click();
    await button(page,'编组').click();await saved(page);
    let grouped=(await current(page)).edit.layers;
    assert.ok(grouped[1].group);
    assert.equal(grouped[1].group,grouped[2].group);
    await button(page,'撤销').click();await saved(page);
    assert.ok((await current(page)).edit.layers.every(layer=>!layer.group));
    await button(page,'重做').click();await saved(page);
    await button(page,'图层组').click();
    const beforeMove=(await current(page)).edit.layers;
    const photo=await page.locator('#preview').boundingBox();
    await page.mouse.move(photo.x+photo.width*.5,photo.y+photo.height*.5);
    await page.mouse.down();
    await page.mouse.move(photo.x+photo.width*.58,photo.y+photo.height*.52,{steps:5});
    await page.mouse.up();await saved(page);
    grouped=(await current(page)).edit.layers;
    assert.ok(grouped[1].x>beforeMove[1].x+.05&&grouped[2].x>beforeMove[2].x+.05);
    await page.getByText('整组变换',{exact:true}).click();
    for(const [name,value] of [['整组缩放','.75'],['整组旋转','20']]){
      await page.getByRole('slider',{name,exact:true}).evaluate((input,value)=>{
        input.value=value;input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'));
      },value);
      await saved(page);
    }
    grouped=(await current(page)).edit.layers;
    assert.ok(grouped.slice(1).every((layer,i)=>layer.angle===20&&layer.scale<beforeMove[i+1].scale));
    await button(page,'解除编组').click();await saved(page);
    assert.ok((await current(page)).edit.layers.every(layer=>!layer.group));
    await button(page,'撤销').click();await saved(page);
    await button(page,'图层组').click();
    const beforeMerge=await color(page);
    await button(page,'合并选中').click();await saved(page);
    assert.deepEqual(await names(page),['合并图层','原片']);
    assert.deepEqual(await color(page),beforeMerge);
    await button(page,'撤销').click();await saved(page);
    assert.ok((await current(page)).edit.layers.every(layer=>!layer.merged));
    await button(page,'重做').click();await saved(page);
    await button(page,'合并图层').click();
    const properties=page.getByText('合并图层属性',{exact:true});
    if(!await page.getByRole('slider',{name:'合并图层透明度'}).isVisible())await properties.click();
    await page.getByRole('slider',{name:'合并图层透明度'}).evaluate(input=>{
      input.value='.5';input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'));
    });
    await saved(page);
    assert.notDeepEqual(await color(page),beforeMerge);
    await button(page,'撤销').click();await saved(page);
    const merged=(await current(page)).edit.layers;
    assert.ok(merged.slice(1).every(layer=>layer.merged));
    await button(page,'返回').click();
    if(origin)await origin.stop();else await context.setOffline(true);
    await page.reload();
    await page.getByRole('button',{name:/^图层验收/}).click();
    await button(page,'合并图层').waitFor();
    assert.deepEqual(await names(page),['合并图层','原片']);
    assert.deepEqual((await current(page)).edit.layers,merged);
    const expected=await color(page);
    await button(page,'导出').click();
    await page.getByLabel('格式',{exact:true}).selectOption('image/png');
    await page.getByLabel('尺寸',{exact:true}).selectOption('custom');
    await page.getByLabel('长边（像素）').fill('4000');
    await button(page,'生成图片').click();
    const pending=page.waitForEvent('download');await button(page,'下载图片').click();
    const png=await readFile(await (await pending).path());
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[4000,4000]);
    const sampled=await page.evaluate(async data=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,2000,2000,1,1,0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data);
    },png.toString('base64'));
    assert.deepEqual(sampled,expected);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await origin?.stop();}
});
