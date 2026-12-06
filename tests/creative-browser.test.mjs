import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startStaticOrigin} from './static-origin.mjs';
import {fileURLToPath} from 'node:url';
const {chromium,webkit,devices}=createRequire(import.meta.url)('playwright');
const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const profile=devices['iPhone 13'];
const photo=fileURLToPath(new URL('./fixtures/nasa-astronaut.jpg',import.meta.url));
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const tab=(page,name)=>page.getByRole('tab',{name,exact:true}).click();
const saved=page=>page.getByText('草稿已保存',{exact:true}).waitFor();
async function launch(){
  return engine==='webkit'?webkit.launch({executablePath:process.env.VEIL_WEBKIT}):chromium.launch({
    executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']
  });
}
async function download(page,name){
  const event=page.waitForEvent('download');
  await button(page,name).click();
  return Buffer.concat(await Array.fromAsync(await (await event).createReadStream()));
}
async function getDraft(page,name){
  return page.evaluate(name=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('veil-projects');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,req=db.transaction('projects').objectStore('projects').getAll();
      req.onsuccess=()=>{resolve(req.result.find(item=>item.name===name));db.close();};
      req.onerror=()=>reject(req.error);
    };
  }),name);
}
test(engine+' creative template, real local photo layers, edited player, 4000 px PNG and numbered social ZIP',async()=>{
  const origin=await startStaticOrigin({prefix:'/veil/'});
  const browser=await launch();
  try{
    const context=await browser.newContext({isMobile:true,viewport:profile.viewport,hasTouch:true,acceptDownloads:true});
    const errors=[],foreign=[];
    context.on('request',req=>{
      if(/^https?:/.test(req.url())&&(new URL(req.url()).origin!==new URL(origin.url).origin||req.method()!=='GET'))foreign.push(req.url());
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin.url);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await button(page,'创意模板').click();
    await button(page,'EDITORIAL').click();
    assert.equal(await page.locator('.creative-preview canvas').count(),2);
    await button(page,'偏轴封面').click();
    await page.waitForFunction(()=>document.querySelector('.template-detail canvas')?.width>300);
    await button(page,'收藏模板').click();await button(page,'已收藏').waitFor();
    await button(page,'使用模板').click();await saved(page);
    await page.locator('#photo-picker').setInputFiles(photo);await button(page,'nasa-astronaut.jpg').waitFor();await saved(page);
    let draft=await getDraft(page,'偏轴封面');
    assert.equal(draft.assets.length,1);
    assert.ok(draft.edit.layers.some(layer=>layer.asset===draft.assets[0]&&layer.placeholder));
    await button(page,'水平镜像图层').click();await saved(page);
    await page.locator('.stack-row').filter({has:page.locator('.stack-name[aria-pressed=true]')})
      .getByRole('button',{name:/^隐藏 /}).click();await saved(page);
    assert.ok((await getDraft(page,'偏轴封面')).edit.layers.find(layer=>layer.asset).hidden);
    await button(page,'撤销').click();await saved(page);
    assert.equal((await getDraft(page,'偏轴封面')).edit.layers.find(layer=>layer.asset).hidden,undefined);
    await button(page,'音乐播放器').click();
    assert.equal(await page.locator('.creative-preview canvas').count(),15);
    await button(page,'CD 唱片').click();await saved(page);
    await page.getByLabel('歌曲名称').fill('Track locality');
    await page.getByLabel('歌曲名称').press('Tab');await saved(page);
    await page.getByLabel('播放时间').fill('2:13');
    await page.getByLabel('播放时间').press('Tab');await saved(page);
    await page.getByLabel('照片封面').selectOption(draft.assets[0]);await saved(page);
    draft=await getDraft(page,'偏轴封面');
    assert.equal(draft.edit.layers.find(layer=>layer.kind==='player').player.elapsed,'2:13');
    assert.equal(draft.edit.layers.find(layer=>layer.kind==='player').player.title,'Track locality');
    assert.equal(draft.edit.layers.find(layer=>layer.kind==='player').cover,draft.assets[0]);
    await button(page,'导出').click();
    await page.getByLabel('格式',{exact:true}).selectOption('image/png');
    await page.getByLabel('尺寸',{exact:true}).selectOption('custom');
    await page.getByLabel('长边（像素）').fill('4000');
    await button(page,'生成图片').click();
    const png=await download(page,'下载图片');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[3200,4000]);
    await button(page,'关闭').click();
    await tab(page,'画布');
    await button(page,'创意模板').click();
    await button(page,'保存当前为模板').click();
    await page.getByLabel('模板名称').fill('我的版式');
    await button(page,'保存模板').click();
    await page.getByLabel('我的模板').waitFor();
    await button(page,'关闭').click();
    await button(page,'朋友圈排版').click();
    await page.getByLabel('配图数量').selectOption('3');
    await button(page,'应用排版').click();await saved(page);
    await button(page,'批量导出配图').click();
    await page.getByLabel('单格边长（像素）').fill('180');
    await button(page,'生成编号图片').click();
    const zip=await download(page,'下载配图 ZIP');
    let offset=0;
    for(let index=1;index<=3;index++){
      assert.equal(zip.readUInt32LE(offset),0x04034b50);
      const length=zip.readUInt32LE(offset+18),n=zip.readUInt16LE(offset+26);
      assert.equal(zip.subarray(offset+30,offset+30+n).toString(),'VEIL-0'+index+'.png');
      const at=offset+30+n;
      assert.deepEqual([zip.readUInt32BE(at+16),zip.readUInt32BE(at+20)],[180,180]);
      offset=at+length;
    }
    assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
  }finally{await browser.close();await origin.stop();}
});
test(engine+' offline Smart Cut, transparent PNG, private collection, backup, isolation and reopened canvas',async()=>{
  const origin=await startStaticOrigin({prefix:'/veil/'});
  const browser=await launch();
  try{
    const context=await browser.newContext({viewport:profile.viewport,isMobile:true,hasTouch:true,acceptDownloads:true});
    const outbound=[];
    context.on('request',req=>{
      if(/^https?:/.test(req.url())&&(new URL(req.url()).origin!==new URL(origin.url).origin||req.method()!=='GET'))outbound.push(req.url());
    });
    context.setDefaultTimeout(9000);
    let page=await context.newPage();
    await page.goto(origin.url);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const source=Buffer.from(await page.evaluate(async()=>{
      const c=document.createElement('canvas');c.width=180;c.height=120;
      const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,180,120);
      ctx.fillStyle='#342743';ctx.fillRect(17,22,50,64);ctx.fillStyle='#fff';ctx.fillRect(29,45,25,24);
      ctx.fillStyle='#23426e';ctx.beginPath();ctx.arc(130,60,24,0,Math.PI*2);ctx.fill();
      const b=await new Promise(resolve=>c.toBlob(resolve,'image/png'));return Array.from(new Uint8Array(await b.arrayBuffer()));
    }));
    const isolated=await browser.newContext();
    isolated.setDefaultTimeout(9000);
    const separate=await isolated.newPage();await separate.goto(origin.url);
    await separate.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await origin.stop();
    await page.close();page=await context.newPage();await page.goto(origin.url);
    await button(page,'素材库').click();
    await button(page,'内置素材').click();
    await page.getByLabel('搜索素材').fill('马眼');
    await button(page,'马眼切割').waitFor();
    assert.equal(await page.locator('.material-gallery canvas').count(),1);
    await button(page,'收藏 马眼切割').click();
    await button(page,'取消收藏 马眼切割').waitFor();
    await button(page,'Smart Cut').click();
    await page.locator('#dialog input[type=file]').setInputFiles({name:'offline-art.png',mimeType:'image/png',buffer:source});
    await page.getByText(/2 个输出区域/).waitFor();
    const alpha=await page.locator('.cut-original').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data));
    assert.equal(alpha[3],255);
    await button(page,'选择素材 1').click();
    await page.getByText('修复边缘',{exact:true}).click();
    const transparent=page.getByLabel('独立透明素材预览');
    const alphaAtCenter=()=>transparent.evaluate(c=>c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data[3]);
    await page.getByRole('slider',{name:'画笔大小'}).focus();
    assert.equal(await alphaAtCenter(),255);
    await transparent.scrollIntoViewIfNeeded();
    const rect=await transparent.boundingBox();
    await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
    assert.equal(await alphaAtCenter(),0);
    await button(page,'撤销画笔').click();assert.equal(await alphaAtCenter(),255);
    await button(page,'重做画笔').click();assert.equal(await alphaAtCenter(),0);
    await button(page,'恢复').click();
    await transparent.scrollIntoViewIfNeeded();
    const restore=await transparent.boundingBox();
    await page.mouse.click(restore.x+restore.width/2,restore.y+restore.height/2);
    assert.equal(await alphaAtCenter(),255);
    const out=await download(page,'导出透明 PNG');
    assert.equal(out.readUInt32BE(12),0x49484452);
    const sample=await page.evaluate(async base64=>{
      const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      return [ctx.getImageData(0,0,1,1).data[3],Array.from(ctx.getImageData(23,35,1,1).data)];
    },out.toString('base64'));
    assert.deepEqual(sample,[0,[255,255,255,255]]);
    await button(page,'选择素材 1').click();
    await button(page,'选择素材 2').click();
    const selection=button(page,'选择素材 2');
    await selection.scrollIntoViewIfNeeded();
    const beforeMove=await selection.boundingBox();
    const start=[beforeMove.x+beforeMove.width*.52,beforeMove.y+beforeMove.height*.45];
    await page.mouse.move(...start);await page.mouse.down();
    await page.mouse.move(start[0]+8,start[1]+5,{steps:4});await page.mouse.up();
    assert.ok((await selection.boundingBox()).x>beforeMove.x+3);
    const handle=selection.locator('.cut-handle');
    const corner=await handle.boundingBox();
    await page.mouse.move(corner.x+5,corner.y+5);await page.mouse.down();
    await page.mouse.move(corner.x+14,corner.y+13,{steps:3});await page.mouse.up();
    assert.ok((await selection.boundingBox()).width>beforeMove.width+3);
    await selection.click();
    await button(page,'保存到私人素材库').click();
    await page.getByText('已保存 2 个私人素材。').waitFor();
    await button(page,'返回素材库').click();
    await button(page,'offline-art-01').waitFor();
    await button(page,'新建合集').click();
    await page.getByLabel('合集名称').fill('离线样图');await button(page,'保存合集').click();
    await button(page,'全部').click();
    await button(page,'offline-art-01').click();
    await page.getByText('管理与备份',{exact:true}).click();
    const collection=await page.getByLabel('移动素材至合集').locator('option').filter({hasText:'离线样图'}).getAttribute('value');
    await page.getByLabel('移动素材至合集').selectOption(collection);
    await button(page,'移动选中素材').click();
    await page.getByText('素材已移动。',{exact:true}).waitFor();
    assert.equal(await button(page,'离线样图').getAttribute('aria-pressed'),'true');
    await button(page,'offline-art-01').click();
    await page.getByText('管理与备份',{exact:true}).click();
    await button(page,'使用所选素材作封面').click();
    await page.getByRole('img',{name:'合集封面'}).waitFor();
    await button(page,'offline-art-01').click();
    await page.getByText('管理与备份',{exact:true}).click();
    await button(page,'重命名选中素材').click();
    await page.getByLabel('素材名称').fill('白色镂空');
    await button(page,'保存名称').click();
    await button(page,'白色镂空').waitFor();
    await page.getByText('管理与备份',{exact:true}).click();
    const backup=await download(page,'备份素材库');
    const json=JSON.parse(backup);
    assert.equal(json.items.length,2);assert.equal(json.collections.length,1);
    assert.ok(json.items.some(item=>item.displayName==='白色镂空'));
    await button(separate,'素材库').click();
    await separate.getByText(/0 项本机素材/).waitFor();
    await separate.locator('#dialog input[type=file]').nth(1).setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backup});
    await separate.getByText('已合并 2 项素材。').waitFor();
    await button(page,'白色镂空').click();await button(page,'添加选中素材').click();
    await button(page,'白色镂空.png').waitFor();await saved(page);
    await button(page,'返回').click();await page.reload();
    await page.getByRole('button',{name:/^素材画布/}).click();
    await button(page,'白色镂空.png').waitFor();
    assert.deepEqual(outbound,[]);
  }finally{await browser.close();await origin.stop();}
});
