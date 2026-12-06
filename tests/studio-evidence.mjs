import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {startStaticOrigin} from './static-origin.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const out=resolve(process.argv[2]??'studio-evidence');
const baseline=process.env.VEIL_V041_APP;
await mkdir(out,{recursive:true});
let root=baseline??fileURLToPath(new URL('../app/',import.meta.url));
const server=await startStaticOrigin({prefix:'/veil/',root:()=>root});
const browser=await chromium.launch({executablePath:process.env.VEIL_CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox']});
const screens=async(page,file)=>page.screenshot({path:resolve(out,file),animations:'disabled',fullPage:false});
const button=(page,label)=>page.getByRole('button',{name:label,exact:true});
async function newPage(){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  page.on('pageerror',error=>console.error(error.message));await page.goto(server.url);return page;
}
try{
  if(baseline){
    const page=await newPage();await page.waitForFunction(()=>document.querySelector('#inspiration-rail canvas')?.height>300);
    await screens(page,'before-home.png');
    await button(page,'素材库').click();await button(page,'内置素材').click();
    await page.locator('.material-tile').first().waitFor();await screens(page,'before-library.png');
    await button(page,'关闭').click();await button(page,'音乐播放器').click();
    await page.locator('#dialog canvas').first().waitFor();await page.waitForTimeout(320);await screens(page,'before-music.png');await page.context().close();
  }
  root=fileURLToPath(new URL('../app/',import.meta.url));
  const page=await newPage();await page.waitForFunction(()=>document.querySelector('#inspiration-rail canvas')?.height>300);
  await screens(page,'after-home.png');
  await button(page,'素材库').click();await button(page,'内置素材').click();
  await page.locator('.material-tile img').first().waitFor();await page.waitForTimeout(320);await screens(page,'after-library.png');
  await button(page,'主题素材包').click();await page.locator('.theme-pack').first().waitFor();await screens(page,'theme-pack-browser.png');
  await button(page,'关闭').click();await button(page,'音乐播放器').click();
  await page.locator('#dialog canvas').first().waitFor();await page.waitForTimeout(320);await screens(page,'after-music.png');
  await button(page,'关闭').click();await button(page,'创意模板').click();await button(page,'INS AESTHETICS').click();
  await page.waitForFunction(()=>document.querySelector('#dialog canvas')?.height>=320);await screens(page,'ins-gallery.png');
  await button(page,'关闭').click();await button(page,'设置').click();await page.getByLabel('界面外观').selectOption('dark');await button(page,'关闭').click();
  await screens(page,'dark-home.png');
  const metrics=await page.evaluate(async()=>{
    const [{FAMILIES,designCollage,makePlayer,gridPlan},{renderTo,renderCollageSlice},{studioSamples},{prepareStudioArt,PACKS,STUDIO_ART,studioArt},
      {DEFAULT_COLLAGE,makeLayer},{colorsFor},{SOCIAL,socialPreview,renderSocialCell},{extractRegions,trimAlpha,clearMatteAt}]=await Promise.all([
        import('./creative.mjs'),import('./render.mjs'),import('./studio-samples.mjs'),import('./studio-stock.mjs'),import('./model.mjs'),
        import('./chroma.mjs'),import('./studio-social.mjs'),import('./smart-cut.mjs')
      ]);
    const assets=await studioSamples();
    const files=[];
    const photoSize=(edit,edge)=>{
      const [rw,rh]=edit.ratio.split(':').map(Number);
      return [Math.round(edge*rw/Math.max(rw,rh)),Math.round(edge*rh/Math.max(rw,rh))];
    };
    async function add(name,edit,width,height,photoMap=assets){
      await prepareStudioArt(edit);
      const canvas=document.createElement('canvas');
      renderTo(canvas,{type:'collage',edit},photoMap,width,height,{exporting:true});
      files.push({name,data:canvas.toDataURL('image/png')});
      canvas.width=canvas.height=1;
    }
    const renderEdit=(id)=>{
      const family=FAMILIES.find(family=>family.designs.some(item=>item.id===id));
      const edit=structuredClone(DEFAULT_COLLAGE);
      designCollage(edit,family,family.designs.find(item=>item.id===id),{preview:true});return edit;
    };
    for(const family of FAMILIES.filter(item=>['sense','ins'].includes(item.id))){
      for(const design of family.designs){
        const edit=renderEdit(design.id);
        await add(design.id+'.png',edit,...photoSize(edit,family.id==='sense'?1560:1000));
      }
    }
    const swatches={};
    for(const sample of ['sense-portrait','sense-coffee','sense-rain']){
      const edit=renderEdit('ins-palette');
      edit.layers.find(layer=>!layer.kind).asset=sample;
      swatches[sample]=colorsFor([assets.get(sample)],6);
      await add('palette-'+sample+'.png',edit,1120,1400);
    }
    const glass=renderEdit('ins-palette'),testCanvas=document.createElement('canvas');
    const settings=glass.layers.find(layer=>layer.kind==='palette');
    renderTo(testCanvas,{type:'collage',edit:glass},assets,512,640,{exporting:true});
    const strong=testCanvas.toDataURL();
    settings.glassBlur=0;
    renderTo(testCanvas,{type:'collage',edit:glass},assets,512,640,{exporting:true});
    if(strong===testCanvas.toDataURL())throw new Error('Glass blur produced no pixel change');
    settings.glassBlur=.62;
    renderTo(testCanvas,{type:'collage',edit:glass},assets,512,640);
    const preview=testCanvas.toDataURL();
    renderTo(testCanvas,{type:'collage',edit:glass},assets,512,640,{exporting:true});
    if(preview!==testCanvas.toDataURL())throw new Error('Glass preview and export pixels differ');
    for(const pack of PACKS){
      const canvas=document.createElement('canvas');canvas.width=1050;canvas.height=560;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=pack.id==='grunge'?'#343137':'#eee9e1';ctx.fillRect(0,0,1050,560);
      ctx.fillStyle=pack.id==='grunge'?'#f4efe8':'#302b2e';
      ctx.font='40px "Veil Serif", serif';ctx.fillText(pack.name,37,57);
      const members=STUDIO_ART.filter(item=>item.packs.includes(pack.id));
      for(let i=0;i<members.length;i++){
        const image=await studioArt(members[i]),x=38+i%3*200,y=90+Math.floor(i/3)*142;
        if(image){
          const scale=Math.min(165/image.width,118/image.height);
          ctx.drawImage(image,x+(165-image.width*scale)/2,y,image.width*scale,image.height*scale);
          ctx.font='11px "Veil Sans", sans-serif';ctx.fillText(members[i].source.toUpperCase(),x+5,y+132);
        }
      }
      const scene=renderEdit(pack.scene),example=document.createElement('canvas');await prepareStudioArt(scene);
      renderTo(example,{type:'collage',edit:scene},assets,375,470,{exporting:true});
      ctx.drawImage(example,640,65);
      files.push({name:'pack-'+pack.id+'.png',data:canvas.toDataURL('image/png')});
    }
    for(const mode of ['native','adaptive','floating','mini','lock','album','editorial','digital']){
      const music=makePlayer(mode);music.cover='sense-rain';music.player.album='After the Rain';music.player.elapsed='1:18';
      music.x=.50;music.y=.54;music.scale=.91;
      const edit={...DEFAULT_COLLAGE,bg:'#a79ba5',layers:[music]};
      if(mode==='floating'||mode==='mini')edit.layers.unshift({...makeLayer('sense-rain',0),scale:1.26,x:.5,y:.5,window:[4,5],blur:.30});
      await add('music-'+mode+'.png',edit,920,1150);
    }
    for(const style of Object.keys(SOCIAL)){
      const edit=socialPreview(style),plan=gridPlan(edit.grid.count,400);
      const grid=document.createElement('canvas');grid.width=plan.width;grid.height=plan.height;
      const frame=grid.getContext('2d'),tile=document.createElement('canvas');
      for(const region of plan.regions){
        renderSocialCell(tile,edit,assets,region,plan,true,renderTo,renderCollageSlice);frame.drawImage(tile,region.x,region.y);
      }
      files.push({name:'social-'+style+'.png',data:grid.toDataURL('image/png')});
    }
    const demo=structuredClone(DEFAULT_COLLAGE);
    const frames=['lace','chain','stamp','acrylic'],shapes=['heart','geometric','wave','circle'];
    demo.layers=frames.map((type,i)=>({...makeLayer(['sense-bag','sense-portrait','sense-coffee','sense-rain'][i],i),
      x:.27+i%2*.46,y:.30+Math.floor(i/2)*.42,window:[1,1],scale:.35,shape:shapes[i],
      feather:i===2?.13:0,effect:{type:i===0?'soft':i===2?'laser':'matte',strength:.36},border:{type,width:.067}}));
    await add('borders-masks-effects.png',demo,1120,1400);
    const sheet=document.createElement('canvas');sheet.width=1020;sheet.height=720;const sheetCtx=sheet.getContext('2d',{willReadFrequently:true});
    sheetCtx.fillStyle='#fff';sheetCtx.fillRect(0,0,sheet.width,sheet.height);
    const subjectNames=['pearls','lace','feather','chain','wings','glass'];
    for(const [i,id] of subjectNames.entries()){
      const image=await studioArt(STUDIO_ART.find(item=>item.source===id));
      const scale=Math.min(264/image.width,252/image.height),w=image.width*scale,h=image.height*scale;
      sheetCtx.drawImage(image,39+(i%3)*340+(264-w)/2,35+Math.floor(i/3)*360+(252-h)/2,w,h);
    }
    files.push({name:'smart-cut-source.png',data:sheet.toDataURL()});
    const pixels=sheetCtx.getImageData(0,0,sheet.width,sheet.height);
    const result=extractRegions(pixels.data,sheet.width,sheet.height,{mode:'components',join:8,details:true});
    for(const [i,box] of result.boxes.entries()){
      if(i>=15)break;
      const crop=trimAlpha(result.data,sheet.width,box);if(!crop)continue;
      const dest=document.createElement('canvas');dest.width=crop.width;dest.height=crop.height;
      dest.getContext('2d').putImageData(new ImageData(result.data,sheet.width,sheet.height),-crop.x,-crop.y);
      files.push({name:'smart-cut-result-'+(i+1)+'.png',data:dest.toDataURL()});
    }
    const gridResult=extractRegions(pixels.data,sheet.width,sheet.height,{mode:'grid',rows:2,columns:3,autoGrid:true,join:8,details:true});
    const holeBox=gridResult.boxes[0];
    const holeData={width:sheet.width,data:gridResult.data};
    const once=clearMatteAt(holeData,holeBox,170,160);
    for(const [i,box] of gridResult.boxes.entries()){
      const crop=trimAlpha(gridResult.data,sheet.width,box);if(!crop)continue;
      const dest=document.createElement('canvas');dest.width=crop.width;dest.height=crop.height;
      dest.getContext('2d').putImageData(new ImageData(gridResult.data,sheet.width,sheet.height),-crop.x,-crop.y);
      files.push({name:'smart-cut-grid-'+subjectNames[i]+'.png',data:dest.toDataURL()});
    }
    return {files,swatches,smartCut:{expected:6,automatic:result.boxes.length,grid:gridResult.boxes.length,manuallyClearedPearlPixels:once?.size??0}};
  });
  for(const {name,data} of metrics.files)await writeFile(resolve(out,name),Buffer.from(data.split(',')[1],'base64'));
  const {files,...facts}=metrics;
  await writeFile(resolve(out,'metrics.json'),JSON.stringify({...facts,images:files.length},null,2));
  console.log(JSON.stringify({...facts,images:files.length}));
}finally{await browser.close();await server.stop();}
