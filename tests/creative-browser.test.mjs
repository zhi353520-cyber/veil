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
    await page.getByLabel('模板风格').selectOption('editorial');
    assert.equal(await page.locator('.creative-preview canvas').count(),2);
    await button(page,'偏轴封面').click();await saved(page);
    await page.locator('#photo-picker').setInputFiles(photo);await button(page,'nasa-astronaut.jpg').waitFor();await saved(page);
    let draft=await getDraft(page,'偏轴封面');
    assert.equal(draft.assets.length,1);
    assert.ok(draft.edit.layers.some(layer=>layer.asset===draft.assets[0]&&layer.placeholder));
    await button(page,'水平镜像图层').click();await saved(page);
    await button(page,'隐藏图层').click();await saved(page);
    assert.ok((await getDraft(page,'偏轴封面')).edit.layers.find(layer=>layer.asset).hidden);
    await button(page,'撤销').click();await saved(page);
    assert.equal((await getDraft(page,'偏轴封面')).edit.layers.find(layer=>layer.asset).hidden,undefined);
    await button(page,'音乐播放器').click();
    assert.equal(await page.locator('.creative-preview canvas').count(),7);
    await button(page,'CD 唱片').click();await saved(page);
    await page.getByLabel('歌曲名称').fill('Track locality');
    await page.getByLabel('歌曲名称').press('Tab');await saved(page);
    await page.getByLabel('照片封面').selectOption(draft.assets[0]);await saved(page);
    draft=await getDraft(page,'偏轴封面');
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
