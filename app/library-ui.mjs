import {PACKS,studioArt,STUDIO_ART} from './studio-stock.mjs';
import {ARTWORK,drawArtwork} from './artwork.mjs';
import {IMAGE_TYPES,listLibrary,listCollections,putCollection,updateLibraryItem,storeLibrary,libraryFile,removeCollection,
  removeLibraryItems,backupLibrary,restoreLibrary} from './library.mjs';
import {extractRegions,combineBoxes,clampBox,brushPixels,trimAlpha,clearMatteAt} from './smart-cut.mjs';
import {decodePhoto,encodeCanvas} from './image.mjs';
import {zipImages} from './zip.mjs';

const bytes=value=>(value/1024/1024).toFixed(1)+' MB';
const newEntry=()=>({id:crypto.randomUUID(),name:'',cover:''});
const downloadName='VEIL-私人素材库.json';
const privateLabel=(item,index)=>item.displayName??(/^((IMG|DSC)[_-]?|VEIL-)[0-9]/i.test(item.name)?'素材 '+String(index+1).padStart(2,'0'):item.name.replace(/\.[A-Za-z0-9]+$/,''));
const stockThumbs=new Map();
function stockThumbnail(item){
  if(!stockThumbs.has(item.id)){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.translate(128,128);
    drawArtwork(ctx,item.id,241,241,null);
    if(stockThumbs.size>=30)stockThumbs.delete(stockThumbs.keys().next().value);
    stockThumbs.set(item.id,canvas);
  }
  return stockThumbs.get(item.id);
}

export function createLibraryUI(ui){
  const {el,button,field,select,number,controls,notice,report,showDialog,closeDialog,dialogActions,downloadFile,
    active,openCanvas,appendFiles,appendStock,readSetting,writeSetting,packExample}=ui;
  let session=0,activeURLs=[],stockFavorites=[],worker;
  function clear(){
    session++;worker?.terminate();worker=null;
    for(const url of activeURLs)URL.revokeObjectURL(url);
    activeURLs=[];
  }
  ui.onClose(clear);

  function urlFor(blob){
    const url=URL.createObjectURL(blob);
    activeURLs.push(url);return url;
  }
  const picker=(accept,multiple,callback)=>{
    const input=el('input');input.type='file';input.accept=accept;input.multiple=multiple;input.hidden=true;
    input.onchange=()=>callback(Array.from(input.files)).catch(report);
    return input;
  };
  async function preview(file){
    const photo=await decodePhoto(file),canvas=el('canvas');
    const scale=Math.min(1,128/Math.max(photo.width,photo.height));
    canvas.width=Math.max(1,Math.round(photo.width*scale));canvas.height=Math.max(1,Math.round(photo.height*scale));
    canvas.getContext('2d').drawImage(photo.image,0,0,canvas.width,canvas.height);
    const blob=await encodeCanvas(canvas,'image/png');canvas.width=canvas.height=1;return blob;
  }

  async function showLibrary(mode='stock',collection=''){
    clear();
    const current=session;
    const body=el('div',undefined,'library-body'),actions=dialogActions();
    const tabs=el('div',undefined,'category-rail');
    const stock=mode==='stock';
    const fromStock=button('内置素材',()=>showLibrary('stock')),fromPrivate=button('私人素材',()=>showLibrary('private'));
    fromStock.setAttribute('aria-pressed',String(stock));fromPrivate.setAttribute('aria-pressed',String(!stock));
    tabs.append(fromStock,fromPrivate,button('主题素材包',showPacks),button('Smart Cut',()=>showCut()));
    body.append(tabs);
    actions.append(button('关闭',closeDialog));
    showDialog('素材库',body,actions,'library');
    try{
      const [items,collections,faves,recentItems]=await Promise.all([
        stock?Promise.resolve([]):listLibrary(),stock?Promise.resolve([]):listCollections(),readSetting('stock-favorites'),readSetting('library-recent')
      ]);
      if(session!==current)return;
      stockFavorites=faves??[];
      const chosen=new Set(),list=el('div',undefined,'material-gallery'),tools=el('div'),options=el('div');
      const query=el('input');query.type='search';query.placeholder='搜索素材';query.setAttribute('aria-label','搜索素材');
      query.className='library-search';
      const categories=el('div',undefined,'category-rail');
      body.append(query,categories,tools,list,options);
      let category=collection,limit=20,filter='all',recent=recentItems??[];
      function chip(label,isActive,change){
        const control=button(label,change,'choice');control.setAttribute('aria-pressed',String(isActive));return control;
      }
      const namespace=stock?'stock:':'private:';
      const run=task=>async()=>{
        try{await task();}catch(error){report(error);}
      };
      async function recordRecent(selected){
        const next=[...selected.map(item=>namespace+item.id),...recent].filter((id,index,list)=>list.indexOf(id)===index).slice(0,60);
        recent=next;
        try{await writeSetting('library-recent',next);}catch(error){report(error);}
      }
      const add=button('添加选中素材',run(async()=>{
        const selected=stock?ARTWORK.filter(item=>chosen.has(item.id)):items.filter(item=>chosen.has(item.id));
        if(!selected.length)return;
        await recordRecent(selected.slice(0,stock?32:12));
        if(session!==current)return;
        if(stock){
          if(!active())openCanvas();
          appendStock(selected);closeDialog();return;
        }
        const imported=await Promise.all(selected.slice(0,12).map(libraryFile));
        if(session!==current)return;
        if(!active())openCanvas();
        closeDialog();await appendFiles(imported);
      }),'button primary');
      add.disabled=true;
      actions.append(add);

      const draw=()=>{
        if(session!==current)return;
        for(const url of activeURLs)URL.revokeObjectURL(url);
        activeURLs=[];
        list.replaceChildren();
        categories.replaceChildren(chip('全部',!category&&filter==='all',()=>stock?setView('','all'):showLibrary('private')),
          chip('收藏',filter==='favorites',()=>setView('','favorites')),
          chip('最近使用',filter==='recent',()=>setView('','recent')));
        const groupsList=stock?[...PACKS,...[...new Set(ARTWORK.filter(item=>item.type!=='raster').map(item=>item.category))].map(name=>({id:name,name}))]:collections;
        for(const entry of groupsList){
          const control=chip(entry.name,category===entry.id&&filter==='all',()=>{
            if(stock)setView(entry.id,'all');else showLibrary('private',entry.id);
          });
          const cover=!stock&&items.find(item=>item.id===entry.cover);
          if(cover?.preview){
            const picture=el('img');picture.alt='';picture.src=urlFor(new Blob([cover.preview],{type:cover.previewType}));control.prepend(picture);
          }
          categories.append(control);
        }
        const search=query.value.toLowerCase().trim(),source=stock?[...STUDIO_ART,...ARTWORK.filter(item=>item.type!=='raster')]:items;
        const groups=source.filter((item,index)=>{
          if(filter==='favorites'&&!(stock?stockFavorites.includes(item.id):item.favorite))return false;
          if(filter==='recent'&&!recent.includes(namespace+item.id))return false;
          if(category&&(stock?!item.packs?.includes(category)&&item.category!==category:item.collection!==category))return false;
          const title=stock?item.name:privateLabel(item,index);
          return (title+' '+item.name+' '+(item.category??'')+' '+(item.keywords??'')+' '+(item.tags??[]).join(' ')).toLowerCase().includes(search);
        });
        if(filter==='recent')groups.sort((a,b)=>recent.indexOf(namespace+a.id)-recent.indexOf(namespace+b.id));
        for(const item of groups.slice(0,limit)){
          const card=el('div',undefined,'material-tile');
          const title=stock?item.name:privateLabel(item,items.indexOf(item));
          const selectTile=button(title,()=>{
            if(chosen.has(item.id))chosen.delete(item.id);else chosen.add(item.id);
            selectTile.setAttribute('aria-pressed',String(chosen.has(item.id)));add.disabled=!chosen.size;
          },'choice');
          selectTile.setAttribute('aria-pressed',String(chosen.has(item.id)));
          if(!stock&&title!==item.name)selectTile.title=item.name;
          if(item.type==='raster'){
            const img=el('img');img.alt='';img.loading='lazy';
            img.src=new URL('./assets/objects/'+item.source+'.webp',import.meta.url).href;
            selectTile.prepend(img);
          }else if(stock){
            const canvas=el('canvas');canvas.width=canvas.height=256;
            canvas.getContext('2d').drawImage(stockThumbnail(item),0,0);
            selectTile.prepend(canvas);
          }else if(item.preview){
            const img=el('img');img.alt='';img.src=urlFor(new Blob([item.preview],{type:item.previewType}));
            selectTile.prepend(img);
          }
          const isFavorite=()=>stock?stockFavorites.includes(item.id):!!item.favorite;
          const star=button(isFavorite()?'♥':'♡',run(async()=>{
            const favorite=!isFavorite();star.disabled=true;
            try{
              if(stock){
                const next=favorite?[...stockFavorites,item.id]:stockFavorites.filter(id=>id!==item.id);
                await writeSetting('stock-favorites',next);stockFavorites=next;
              }else {await updateLibraryItem(item.id,{favorite});item.favorite=favorite;}
              draw();
            }finally{star.disabled=false;}
          }),'collection-fave');
          star.setAttribute('aria-label',(isFavorite()?'取消收藏 ':'收藏 ')+title);
          const detail=button('↗',()=>assetDetail(item,title,stock,()=>showLibrary(mode,collection)),'button secondary asset-view');
          detail.setAttribute('aria-label','放大查看 '+title);
          card.append(selectTile,star,detail);list.append(card);
        }
        if(!groups.length)list.append(el('p','没有符合条件的素材。'));
        else if(groups.length>limit)list.append(button('显示更多素材',()=>{limit+=24;draw();}));
      };

      function setView(next,type){category=next;filter=type;limit=20;draw();}
      if(!stock){
        const entry=collections.find(item=>item.id===collection),editButtons=el('details',undefined,'library-manage');
        editButtons.append(el('summary','管理与备份'));
        const input=picker(IMAGE_TYPES.join(','),true,async files=>{
          if(!files.length)return;
          if(files.length>20||files.reduce((sum,file)=>sum+file.size,0)>36*1024*1024)throw new Error('每次最多导入 20 张、合计 36 MB。');
          const buffer=[];
          for(const file of files)buffer.push({file,preview:await preview(file)});
          await storeLibrary(buffer,collection);await showLibrary('private',collection);
        });
        const backup=picker('application/json,.json',false,async files=>{
          if(!files[0])return;
          const added=await restoreLibrary(files[0]);
          await showLibrary('private',collection);notice('已合并 '+added+' 项素材。');
        });
        const nameEditor=target=>{
          const area=el('div'),actions=dialogActions(),input=field(area,'合集名称',el('input'));
          input.maxLength=60;input.value=target.name;
          actions.append(button('返回素材库',()=>showLibrary('private',collection)),button('保存合集',run(async()=>{
            if(!input.value.trim())throw new Error('请输入合集名称。');
            await putCollection({...target,name:input.value.trim()});await showLibrary('private',target.id);
          }),'button primary'));
          showDialog('管理私人合集',area,actions);
        };
        controls(tools,button('批量导入素材',()=>input.click()),button('新建合集',()=>nameEditor(newEntry())));
        if(entry){
          const cover=items.find(item=>item.id===entry.cover);
          if(cover?.preview){
            const image=el('img');image.alt='合集封面';image.className='collection-cover';
            image.src=URL.createObjectURL(new Blob([cover.preview],{type:cover.previewType}));
            image.onload=()=>URL.revokeObjectURL(image.src);tools.append(image);
          }
          controls(editButtons,button('重命名合集',()=>nameEditor(entry)),button('使用所选素材作封面',run(async()=>{
            const [id]=chosen;
            if(!id)throw new Error('请先选择一张素材。');
            await putCollection({...entry,cover:id});await showLibrary('private',collection);
          })),button('删除合集',()=>confirm('删除合集','合集内素材将移入「全部素材」。',async()=>{
            await removeCollection(collection);await showLibrary('private');
          },()=>showLibrary('private',collection))));
        }
        if(collections.length){
          const move=field(editButtons,'移动素材至合集',select([['','未分类'],...collections.map(item=>[item.id,item.name])],''));
          controls(editButtons,button('移动选中素材',run(async()=>{
            if(!chosen.size)throw new Error('请先选择素材。');
            const destination=move.value;
            await Promise.all([...chosen].map(id=>updateLibraryItem(id,{collection:destination})));
            if(session===current){await showLibrary('private',destination);notice('素材已移动。');}
          })));
        }
        controls(editButtons,button('重命名选中素材',()=>{
          if(chosen.size!==1){notice('选择一项素材即可重命名。');return;}
          const item=items.find(entry=>chosen.has(entry.id)),area=el('div'),actions=dialogActions();
          const title=field(area,'素材名称',el('input'));title.maxLength=65;title.value=item.displayName??privateLabel(item,items.indexOf(item));
          const tags=field(area,'标签',el('input'));tags.placeholder='用逗号分隔';tags.value=item.tags?.join(', ')??'';tags.maxLength=190;
          actions.append(button('取消',()=>showLibrary('private',collection)),button('保存名称',run(async()=>{
            if(!title.value.trim())throw new Error('请输入素材名称。');
            await updateLibraryItem(item.id,{displayName:title.value.trim(),tags:tags.value.split(/[,，]/).map(value=>value.trim()).filter(Boolean).slice(0,12)});await showLibrary('private',collection);
          }),'button primary'));
          showDialog('重命名素材',area,actions,'library');
        }),button('备份素材库',run(async()=>downloadFile(await backupLibrary(),downloadName))),
          button('恢复素材库',()=>backup.click()),button('删除选中素材',()=>{
            if(!chosen.size){notice('请先选择素材。');return;}
            confirm('删除素材','将从私人素材库移除 '+chosen.size+' 项。已有草稿中的副本可以继续使用。',async()=>{
              await removeLibraryItems([...chosen]);await showLibrary('private',collection);
            },()=>showLibrary('private',collection));
          }));
        options.append(input,backup,editButtons);
        const status=el('p',items.length+' 项本机素材 · '+bytes(items.reduce((sum,item)=>sum+item.size,0)));
        options.append(status);
        navigator.storage?.estimate().then(estimate=>{
          if(estimate?.quota)status.textContent+=' · 本站约剩 '+bytes(Math.max(0,estimate.quota-(estimate.usage??0)));
        }).catch(()=>{});
      }
      query.oninput=()=>{limit=20;draw();};draw();
    }catch(error){report(error);}
  }

  function showPacks(){
    clear();
    const body=el('div'),actions=dialogActions();
    for(const pack of PACKS){
      const row=el('div',undefined,'theme-pack'),cover=el('img'),title=el('div');
      const stockItem=STUDIO_ART.find(item=>item.id===pack.cover);
      cover.alt='';cover.loading='lazy';cover.src=new URL('./assets/objects/'+stockItem.source+'.webp',import.meta.url).href;
      title.append(el('strong',pack.name),el('p',pack.note));
      const buttons=el('div');
      buttons.append(button('浏览',()=>showLibrary('stock',pack.id),'choice'),button('成品',()=>packExample(pack.scene),'choice'));
      row.append(cover,title,buttons);body.append(row);
    }
    actions.append(button('返回素材库',()=>showLibrary()),button('关闭',closeDialog));
    showDialog('主题素材包',body,actions,'library');
  }

  async function assetDetail(item,title,stock,back){
    const body=el('div',undefined,'asset-detail'),actions=dialogActions();
    if(item.type==='raster'){
      const img=el('img');img.alt=title;
      const source=await studioArt(item);
      if(source){img.src=source.src;body.append(img);}
    }else if(stock){
      const canvas=el('canvas');canvas.width=canvas.height=500;
      const ctx=canvas.getContext('2d');ctx.translate(250,250);drawArtwork(ctx,item.id,480,480,null);body.append(canvas);
    }else{
      const img=el('img');img.alt=title;img.src=urlFor(await libraryFile(item));body.append(img);
    }
    actions.append(button('返回素材库',back),button('添加到画布',async()=>{
      try{
        if(!active())openCanvas();
        if(stock)appendStock([item]);else await appendFiles([await libraryFile(item)]);
        const recent=await readSetting('library-recent')??[],key=(stock?'stock:':'private:')+item.id;
        await writeSetting('library-recent',[key,...recent.filter(value=>value!==key)].slice(0,60));
        closeDialog();
      }catch(error){report(error);}
    },'button primary'));
    showDialog(title,body,actions,'library');
  }

  function confirm(title,message,commit,back){
    const actions=dialogActions();
    actions.append(button('取消',back),button('确认删除',async()=>{try{await commit();}catch(error){report(error);}},'button primary'));
    showDialog(title,el('p',message),actions);
  }

  function showCut(){
    clear();
    const current=session,body=el('div'),actions=dialogActions();
    const source=el('div'),settings=el('details',undefined,'cut-settings'),review=el('div'),selected=new Set();
    settings.append(el('summary','高级设置'));
    let input=null,work=null,boxes=[],filename='',renderGeneration=0,sourceImage;
    let drawMode=false,multi=false,selectedPreview=-1,busy=false;
    const mode=field(settings,'提取模式',select([['components','智能拆分'],['grid','网格拆分'],['background','仅去背景']],'components'));
    const background=field(settings,'背景',select([['auto','自动识别边缘'],['white','去白底'],['black','去黑底'],['existing','保留原透明度']],'auto'));
    const tolerance=field(settings,'背景颜色容差',number(28,0,120));
    const softness=field(settings,'边缘柔化',number(16,0,120));
    const edge=field(settings,'边缘修复宽度',number(1,0,6));
    const join=field(settings,'合并间距',number(8,0,80));
    const rows=field(settings,'网格行数',number(2,1,8)),cols=field(settings,'网格列数',number(2,1,8));
    const check=(label,checked)=>{const node=el('input');node.type='checkbox';node.checked=checked;return field(settings,label,node);};
    const autoGrid=check('自动寻找网格分隔线',true),invert=check('反相透明遮罩',false),purify=check('边缘去杂色',true);
    const details=check('清理链条与蕾丝的细小镂空',false),trim=check('导出时裁去透明留边',true);
    const status=el('p','导入素材图后，选区会直接显示在原图上。');
    status.setAttribute('role','status');
    const stage=el('div',undefined,'cut-stage'),canvas=el('canvas');
    canvas.className='cut-original';stage.hidden=true;
    canvas.setAttribute('aria-label','原图和素材选区');
    const overlay=el('div',undefined,'cut-overlay');
    stage.append(canvas,overlay);
    const inspector=el('section',undefined,'cut-inspector');
    const fileInput=picker('image/*',false,async files=>{
      const file=files[0];if(!file||busy)return;
      const generation=++renderGeneration;
      const photo=await decodePhoto(file);
      if(current!==session||generation!==renderGeneration)return;
      const scale=Math.min(1,1600/Math.max(photo.width,photo.height)),base=el('canvas');
      base.width=Math.max(1,Math.round(photo.width*scale));base.height=Math.max(1,Math.round(photo.height*scale));
      const ctx=base.getContext('2d',{willReadFrequently:true});ctx.drawImage(photo.image,0,0,base.width,base.height);
      input=ctx.getImageData(0,0,base.width,base.height);sourceImage=base;
      filename=file.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,55)||'VEIL';
      canvas.width=base.width;canvas.height=base.height;
      // Keep the image and selection overlay in the same fitted rectangle.
      stage.style.setProperty('--cut-ratio',base.width/base.height);
      canvas.getContext('2d').drawImage(sourceImage,0,0);
      process();
    });
    const run=button('重新识别',()=>process());
    run.hidden=true;
    controls(source,button('导入素材图',()=>fileInput.click(),'button primary'),run);
    source.append(fileInput,status,stage);
    const modeVisibility=()=>{
      for(const input of [rows,cols,autoGrid])input.parentElement.hidden=mode.value!=='grid';
      join.parentElement.hidden=mode.value!=='components';
    };
    mode.onchange=modeVisibility;modeVisibility();
    body.append(source,inspector,review,settings);
    const back=button('返回素材库',()=>showLibrary('private')),close=button('关闭',closeDialog);
    actions.append(back,close);
    showDialog('Smart Cut',body,actions,'cut');

    function process(){
      if(!input||current!==session||busy)return;
      const {width,height,data}=input,id=++renderGeneration;
      status.textContent='正在本机识别…';
      run.hidden=false;run.disabled=true;stage.hidden=false;
      review.replaceChildren();inspector.replaceChildren();overlay.replaceChildren();
      const get=(el,min,max)=>Math.min(max,Math.max(min,Math.round(Number(el.value)||0)));
      const options={mode:mode.value,background:background.value,tolerance:get(tolerance,0,120),
        softness:get(softness,0,120),edge:get(edge,0,6),details:details.checked,invert:invert.checked,decontaminate:purify.checked,
        rows:get(rows,1,8),columns:get(cols,1,8),autoGrid:autoGrid.checked,join:get(join,0,80)};
      const finish=result=>{
        if(current!==session||id!==renderGeneration)return;
        run.disabled=false;work=new ImageData(result.data,width,height);
        boxes=result.boxes;selected.clear();selectedPreview=-1;drawMode=false;undoBrush=[];redoBrush=[];
        const found=result.mode==='white'?'白底已提取':result.mode==='black'?'黑底已提取':'保留原透明度';
        status.textContent=boxes.length+' 个输出区域 · '+found;
        redraw();
      };
      const fallback=()=>{
        if(current!==session||id!==renderGeneration)return;
        try{finish(extractRegions(data,width,height,options));}
        catch(error){run.disabled=false;report(error);}
      };
      try{
        worker??=new Worker(new URL('./smart-cut-worker.mjs',import.meta.url),{type:'module'});
        worker.onmessage=event=>{
          if(event.data.id!==id)return;
          if(event.data.error)fallback();else finish(event.data.result);
        };
        worker.onerror=()=>{worker?.terminate();worker=null;fallback();};
        const transferable=data.slice();
        worker.postMessage({id,data:transferable,width,height,options},[transferable.buffer]);
      }catch{fallback();}
    }

    function selectBox(index){
      if(multi){
        if(selected.has(index))selected.delete(index);else selected.add(index);
      }else if(selected.size===1&&selected.has(index)){selected.clear();}
      else{selected.clear();selected.add(index);}
      selectedPreview=selected.has(index)?index:[...selected].at(-1)??-1;
      redraw();
    }
    function position(node,box){
      node.style.cssText='left:'+box.x/work.width*100+'%;top:'+box.y/work.height*100+
        '%;width:'+box.width/work.width*100+'%;height:'+box.height/work.height*100+'%';
    }
    function point(event){
      const rect=overlay.getBoundingClientRect();
      return [Math.max(0,Math.min(work.width,Math.round((event.clientX-rect.left)*work.width/rect.width))),
        Math.max(0,Math.min(work.height,Math.round((event.clientY-rect.top)*work.height/rect.height)))];
    }
    const around=(a,b)=>clampBox({x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(b[0]-a[0]),height:Math.abs(b[1]-a[1])},work.width,work.height);
    let gesture;
    overlay.onpointerdown=event=>{
      if(busy||!work||!event.isPrimary)return;
      const target=event.target.closest('[data-cut-index]');
      if(!drawMode&&!target)return;
      const index=target?Number(target.dataset.cutIndex):-1;
      gesture={id:event.pointerId,from:point(event),mode:drawMode?'new':event.target.matches('.cut-handle')?'size':'move',
        box:index>=0?{...boxes[index]}:null,index,node:target,changed:false};
      if(drawMode){
        gesture.node=el('div',undefined,'cut-box is-new');overlay.append(gesture.node);
      }
      overlay.setPointerCapture(event.pointerId);
      event.preventDefault();
    };
    overlay.onpointermove=event=>{
      const g=gesture;
      if(!g||g.id!==event.pointerId)return;
      const pos=point(event),dx=pos[0]-g.from[0],dy=pos[1]-g.from[1];
      const rect=overlay.getBoundingClientRect();
      g.changed||=Math.hypot(dx*rect.width/work.width,dy*rect.height/work.height)>4;
      if(!g.changed)return;
      if(g.mode==='new')g.next=around(g.from,pos);
      else if(g.mode==='size')g.next=clampBox({...g.box,width:Math.max(3,g.box.width+dx),height:Math.max(3,g.box.height+dy)},work.width,work.height);
      else g.next={...g.box,x:Math.max(0,Math.min(work.width-g.box.width,g.box.x+dx)),y:Math.max(0,Math.min(work.height-g.box.height,g.box.y+dy))};
      position(g.node,g.next);
    };
    function endGesture(event){
      const g=gesture;if(!g||g.id!==event.pointerId)return;
      gesture=null;
      if(event.type==='pointercancel'){redraw();return;}
      if(g.changed&&g.next){
        const index=g.mode==='new'?boxes.length:g.index;
        if(g.mode==='new')boxes.push(g.next);else boxes[index]=g.next;
        if(!multi)selected.clear();
        selected.add(index);selectedPreview=index;drawMode=false;redraw();
      }else if(g.index>=0&&!drawMode)selectBox(g.index);
      else g.node?.remove();
    }
    overlay.onpointerup=overlay.onpointercancel=endGesture;

    let brushMode='erase',zoom=1,stroke=null,undoBrush=[],redoBrush=[];
    const syncBrush=(patch,direction)=>{
      if(!patch)return;
      for(const [offset,previous,next] of patch)work.data.set(direction==='undo'?previous:next,offset);
    };
    function inspect(){
      inspector.replaceChildren();
      const box=boxes[selectedPreview];if(!box)return;
      const wrap=el('div',undefined,'cut-transparency'),target=el('canvas');
      target.setAttribute('aria-label','独立透明素材预览');
      const ctx=target.getContext('2d');
      function draw(){
        target.width=box.width;target.height=box.height;ctx.putImageData(work,-box.x,-box.y);
        target.style.width=100*zoom+'%';
      }
      draw();
      const tools=el('details',undefined,'cut-settings');
      tools.append(el('summary','修复边缘'));
      const menu=controls(tools,button('擦除',()=>setBrush('erase'),'choice'),button('恢复',()=>setBrush('restore'),'choice'),button('点除孔洞',()=>setBrush('hole'),'choice'),
        button('缩小画笔预览',()=>{zoom=Math.max(1,zoom-1);draw();},'choice'),
        button('放大画笔预览',()=>{zoom=Math.min(4,zoom+1);draw();},'choice'));
      const undo=button('撤销画笔',()=>{const patch=undoBrush.pop();if(patch){syncBrush(patch,'undo');redoBrush.push(patch);draw();history();}},'choice');
      const redo=button('重做画笔',()=>{const patch=redoBrush.pop();if(patch){syncBrush(patch,'redo');undoBrush.push(patch);draw();history();}},'choice');
      function setBrush(mode){brushMode=mode;[...menu.children].slice(0,3).forEach((node,i)=>node.setAttribute('aria-pressed',String(mode===['erase','restore','hole'][i])));}
      function history(){undo.disabled=!undoBrush.length;redo.disabled=!redoBrush.length;}
      setBrush(brushMode);history();controls(tools,undo,redo);
      const radius=el('input');radius.type='range';radius.min='3';radius.max='35';radius.value='12';field(tools,'画笔大小',radius);
      const paintPosition=event=>{
        const r=target.getBoundingClientRect(),fractionX=(event.clientX-r.left)/r.width,fractionY=(event.clientY-r.top)/r.height;
        return [box.x+fractionX*box.width,box.y+fractionY*box.height];
      };
      target.onpointerdown=event=>{
        if(!tools.open||busy)return;
        event.preventDefault();target.setPointerCapture(event.pointerId);
        const spot=paintPosition(event);
        if(brushMode==='hole'){
          const pixels=clearMatteAt(work,box,...spot);
          if(!pixels){notice('点选选区内一块白色或黑色孔洞。');return;}
          undoBrush.push(Array.from(pixels,([at,previous])=>[at,previous,work.data.slice(at,at+4)]));
          if(undoBrush.length>12)undoBrush.shift();redoBrush=[];history();
          ctx.putImageData(work,-box.x,-box.y);return;
        }
        stroke={id:event.pointerId,map:new Map(),last:spot};
        brushPixels(work,input,...stroke.last,Number(radius.value),brushMode,stroke.map,box);ctx.putImageData(work,-box.x,-box.y);
      };
      target.onpointermove=event=>{
        if(!stroke||stroke.id!==event.pointerId)return;
        const next=paintPosition(event),[x,y]=stroke.last,[dx,dy]=[next[0]-x,next[1]-y];
        const rad=Number(radius.value),steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(rad*.45)));
        for(let i=1;i<=steps;i++)brushPixels(work,input,x+dx*i/steps,y+dy*i/steps,rad,brushMode,stroke.map,box);
        stroke.last=next;ctx.putImageData(work,-box.x,-box.y);
      };
      target.onpointerup=target.onpointercancel=event=>{
        if(!stroke||stroke.id!==event.pointerId)return;
        const patch=Array.from(stroke.map,([offset,previous])=>[offset,previous,work.data.slice(offset,offset+4)]);
        stroke=null;
        if(patch.length){undoBrush.push(patch);if(undoBrush.length>12)undoBrush.shift();redoBrush=[];history();}
      };
      tools.ontoggle=()=>target.classList.toggle('brushing',tools.open);
      wrap.append(target);inspector.append(el('h3','透明预览'),wrap,tools);
    }

    function redraw(){
      overlay.replaceChildren();
      overlay.classList.toggle('drawing',drawMode);
      const indices=[...selected].sort((a,b)=>a-b),index=indices[0];
      boxes.forEach((box,i)=>{
        const tile=button('',event=>{if(event.detail===0)selectBox(i);},'cut-box');
        tile.dataset.cutIndex=i;tile.setAttribute('aria-label','选择素材 '+(i+1));
        tile.setAttribute('aria-pressed',String(selected.has(i)));
        if(selected.has(i)){
          const corner=el('span',undefined,'cut-handle');
          corner.setAttribute('aria-hidden','true');tile.append(corner);
        }
        position(tile,box);overlay.append(tile);
      });
      inspect();
      review.replaceChildren(el('p',selected.size?selected.size+' 项已选 · 滑动边框可移动，拖角点可调整大小。':'点选原图中的区域查看透明预览。'));
      const edit=next=>{boxes=next;selected.clear();selectedPreview=-1;redraw();};
      const toggle=button(multi?'结束多选':'多选',()=>{multi=!multi;redraw();},'choice');
      toggle.setAttribute('aria-pressed',String(multi));
      const create=button(drawMode?'取消添加':'新增选区',()=>{drawMode=!drawMode;redraw();if(drawMode)status.textContent='在原图上拖出选区。';},'choice');
      create.disabled=boxes.length>=64;
      const merge=button('合并',()=>edit(boxes.filter((_,i)=>!selected.has(i)).concat(combineBoxes(indices.map(i=>boxes[i])))),'choice');
      merge.disabled=indices.length<2;
      const split=axis=>button(axis==='width'?'左右拆分':'上下拆分',()=>{
        const a={...boxes[index]},b={...a},key=axis==='width'?'x':'y';
        a[axis]=Math.floor(b[axis]/2);b[key]+=a[axis];b[axis]-=a[axis];
        edit(boxes.flatMap((box,i)=>i===index?[a,b]:[box]));
      },'choice');
      const sx=split('width'),sy=split('height');
      sx.disabled=indices.length!==1||boxes[index]?.width<2||boxes.length>=64;
      sy.disabled=indices.length!==1||boxes[index]?.height<2||boxes.length>=64;
      const remove=button('移除选区',()=>edit(boxes.filter((_,i)=>!selected.has(i))),'choice');
      remove.disabled=!indices.length;
      controls(review,toggle,create,merge,sx,sy,remove);
      actions.replaceChildren(back,close);
      for(const [kind,label] of [['zip','导出透明 PNG'],['library','保存到私人素材库'],['canvas','加入画布']]){
        const task=button(label,async()=>{
          if(busy)return;
          busy=true;run.disabled=true;fileInput.disabled=true;
          const changedControls=[...body.querySelectorAll('button,input,select')].filter(node=>!node.disabled);
          changedControls.forEach(node=>node.disabled=true);
          try{
            const result=[],crop=el('canvas');
            const target=indices.length?indices.map(i=>[i,boxes[i]]):boxes.map((box,i)=>[i,box]);
            for(const [i,selection] of target){
              if(current!==session)return;
              const box=trim.checked?trimAlpha(work.data,work.width,selection):selection;
              if(!box)continue;
              crop.width=box.width;crop.height=box.height;
              crop.getContext('2d').putImageData(work,-box.x,-box.y);
              const blob=await encodeCanvas(crop,'image/png');
              result.push(new File([blob],filename+'-'+String(i+1).padStart(2,'0')+'.png',{type:'image/png'}));
            }
            crop.width=crop.height=1;
            if(current!==session)return;
            if(!result.length){notice('选区只有透明像素。');return;}
            if(kind==='zip'){
              if(result.length===1)downloadFile(result[0],result[0].name);
              else downloadFile(await zipImages(result.map(file=>[file.name,file])),'VEIL-Smart-Cut.zip');
            }else if(kind==='library'){
              const entries=[];
              for(const file of result)entries.push({file,preview:await preview(file)});
              await storeLibrary(entries);if(current===session)notice('已保存 '+entries.length+' 个私人素材。');
            }else{
              if(!active())openCanvas();
              closeDialog();await appendFiles(result);
            }
          }catch(error){report(error);}
          finally{busy=false;changedControls.forEach(node=>node.disabled=false);run.disabled=false;fileInput.disabled=false;}
        },kind==='library'?'button primary':'button secondary');
        task.disabled=!boxes.length;actions.append(task);
      }

    }
  }
  return {showLibrary,showCut};
}
