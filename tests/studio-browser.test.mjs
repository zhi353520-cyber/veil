import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startStaticOrigin} from './static-origin.mjs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const engine=process.env.VEIL_TEST_ENGINE??'chromium';
const file=name=>fileURLToPath(new URL('../app/assets/studio/'+name+'.webp',import.meta.url));
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const saved=page=>page.getByText('草稿已保存',{exact:true}).waitFor();
const tab=(page,name)=>page.getByRole('tab',{name,exact:true}).click();
async function launch(){
  return engine==='webkit'?webkit.launch({executablePath:process.env.VEIL_WEBKIT}):chromium.launch({
    executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']
  });
}
async function download(page,label){
  const event=page.waitForEvent('download');await button(page,label).click();
  return Buffer.concat(await Array.fromAsync(await (await event).createReadStream()));
}

test(engine+' applies Glass Palette, recalculates colors, keeps themes out of rendering and restores a studio pack',async()=>{
  const origin=await startStaticOrigin({prefix:'/veil/'}),browser=await launch();
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
    context.setDefaultTimeout(16000);
    const page=await context.newPage(),requests=[],errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(/^https?:/.test(request.url())&&(!request.url().startsWith(origin.url)||request.method()!=='GET'))requests.push(request.url());});
    await page.goto(origin.url);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await button(page,'创意模板').click();
    await page.getByRole('searchbox',{name:'搜索模板'}).fill('Glass Palette');
    await button(page,'Glass Palette').click();await button(page,'使用模板').click();await saved(page);
    await page.locator('#photo-picker').setInputFiles(file('sense-coffee'));
    await button(page,'sense-coffee.webp').waitFor();await saved(page);
    await button(page,'CHROMA.').click();
    const initial=await page.locator('.color-swatches small').allTextContents();assert.equal(initial.length,6);
    await button(page,'收藏配色').click();
    await page.getByLabel('私人集合').fill('Silver');
    await button(page,'保存到收藏夹').click();
    await page.getByText('已保存到私人审美。',{exact:true}).waitFor();
    await button(page,'sense-coffee.webp').click();
    const chooser=page.waitForEvent('filechooser');
    await button(page,'替换照片').click();
    await (await chooser).setFiles(file('sense-rain'));
    await button(page,'sense-rain.webp').waitFor();await saved(page);
    await button(page,'CHROMA.').click();
    const replacement=await page.locator('.color-swatches small').allTextContents();
    assert.equal(replacement.length,6);assert.notDeepEqual(replacement,initial);
    await button(page,'从照片取色').click();await page.locator('.eyedropper-image').click();
    await saved(page);
    await button(page,'导出').click();
    await page.getByLabel('格式',{exact:true}).selectOption('image/png');
    await page.getByLabel('尺寸',{exact:true}).selectOption('custom');
    await page.getByLabel('长边（像素）').fill('4000');
    await button(page,'生成图片').click();
    const png=await download(page,'下载图片');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[3200,4000]);await button(page,'关闭').click();
    const before=await page.locator('#preview').evaluate(canvas=>canvas.toDataURL());
    await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});
    const after=await page.locator('#preview').evaluate(canvas=>canvas.toDataURL());
    assert.equal(after,before);
    await button(page,'返回').click();
    await page.evaluate(async()=>{
      const {storeLibrary,putCollection}=await import('./library.mjs');
      const canvas=document.createElement('canvas');canvas.width=canvas.height=18;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#bc98ae';ctx.fillRect(4,4,10,10);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      const id=crypto.randomUUID();
      const [entry]=await storeLibrary([{file:new File([blob],'test-studio-object.png',{type:'image/png'}),preview:blob}],id);
      await putCollection({id,name:'Silver assets',cover:entry.id});
    });
    await button(page,'私人审美').click();await button(page,'Silver').click();
    await button(page,'CHROMA. 配色').waitFor();
    const packageScope=page.getByLabel('随包分享的素材');
    await packageScope.selectOption({label:'Silver assets'});
    await button(page,'导出工作室包').click();
    const pack=await download(page,'下载素材包');
    const second=await browser.newContext({isMobile:true,viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true});
    const target=await second.newPage();await target.goto(origin.url);
    await button(target,'私人审美').click();
    await target.locator('#dialog input[type=file]').setInputFiles({name:'studio.veil',mimeType:'application/json',buffer:pack});
    await target.getByText('素材包已打开，新增 1 个素材。',{exact:true}).waitFor();
    const restored=await target.evaluate(async()=>{
      const {listLibrary,listCollections}=await import('./library.mjs');
      return [(await listLibrary())[0].name,(await listCollections())[0].name];
    });
    assert.deepEqual(restored,['test-studio-object.png','Silver assets']);
    await button(target,'CHROMA. 配色').click();
    await target.locator('.color-swatches').waitFor();
    assert.deepEqual(await target.locator('.color-swatches small').allTextContents(),initial);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  }finally{await browser.close();await origin.stop();}
});

test(engine+' social studio chooses a tile, edits it, changes order and exports numbered PNGs',async()=>{
  const origin=await startStaticOrigin({prefix:'/veil/'}),browser=await launch();
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
    const page=await context.newPage();await page.goto(origin.url);
    await button(page,'朋友圈设计').click();await button(page,'六图 · Photo Dump').click();await saved(page);
    await tab(page,'画布');await button(page,'朋友圈发布预览').click();
    assert.equal(await page.locator('.social-proof canvas').count(),6);
    await button(page,'配图 2').click();await button(page,'向前移').click();
    await button(page,'编辑所选配图').click();await saved(page);
    assert.equal(await page.getByLabel('正在编辑的配图').inputValue(),'2');
    await page.locator('#photo-picker').setInputFiles(file('sense-bag'));await saved(page);
    await tab(page,'图层');await button(page,'sense-bag.webp').waitFor();
    assert.equal(await button(page,'Quiet things').count(),1);
    await tab(page,'画布');await button(page,'批量导出配图').click();
    await page.getByLabel('单格边长（像素）').fill('300');
    await button(page,'生成编号图片').click();const zip=await download(page,'下载配图 ZIP');
    assert.equal(zip.readUInt16LE(zip.length-12),6);
    assert.equal(zip.toString('utf8',30,41),'VEIL-01.png');
  }finally{await browser.close();await origin.stop();}
});
