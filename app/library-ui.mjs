import {ARTWORK,drawArtwork} from './artwork.mjs';
import {IMAGE_TYPES,listLibrary,listCollections,putCollection,updateLibraryItem,storeLibrary,libraryFile,removeCollection,
  removeLibraryItems,backupLibrary,restoreLibrary} from './library.mjs';
import {extractRegions,combineBoxes,clampBox} from './smart-cut.mjs';
import {decodePhoto,encodeCanvas} from './image.mjs';
import {zipImages} from './zip.mjs';

const bytes=value=>(value/1024/1024).toFixed(1)+' MB';
const newEntry=()=>({id:crypto.randomUUID(),name:'',cover:''});
const downloadName='VEIL-私人素材库.json';

export function createLibraryUI(ui){
  const {el,button,field,select,number,controls,notice,report,showDialog,closeDialog,dialogActions,downloadFile,
    active,openCanvas,appendFiles,appendStock,readSetting,writeSetting}=ui;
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
    const tabs=el('div',undefined,'dialog-buttons');
    const stock=mode==='stock';
    const fromStock=button('内置素材',()=>showLibrary('stock')),fromPrivate=button('私人素材',()=>showLibrary('private'));
    fromStock.setAttribute('aria-pressed',String(stock));fromPrivate.setAttribute('aria-pressed',String(!stock));
    tabs.append(fromStock,fromPrivate,button('Smart Cut',()=>showCut()));
    body.append(tabs);
    actions.append(button('关闭',closeDialog));
    showDialog('素材库',body,actions);
    try{
      const [items,collections,faves]=await Promise.all([
        stock?Promise.resolve([]):listLibrary(),stock?Promise.resolve([]):listCollections(),readSetting('stock-favorites')
      ]);
      if(session!==current)return;
      stockFavorites=faves??[];
      const chosen=new Set(),list=el('div',undefined,'material-gallery'),tools=el('div'),options=el('div');
      const query=field(body,'搜索素材',el('input'));query.type='search';
      const favorites=el('input');favorites.type='checkbox';field(body,'只看收藏',favorites);
      body.append(tools,options,list);
      let category=null,limit=24;
      const run=task=>async()=>{
        try{await task();}catch(error){report(error);}
      };
      const add=button('添加选中素材',run(async()=>{
        const selected=stock?ARTWORK.filter(item=>chosen.has(item.id)):items.filter(item=>chosen.has(item.id));
        if(!selected.length)return;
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
        const search=query.value.toLowerCase().trim(),source=stock?ARTWORK:items;
        const groups=source.filter(item=>{
          if(favorites.checked&&!(stock?stockFavorites.includes(item.id):item.favorite))return false;
          if(stock&&category.value&&item.category!==category.value)return false;
          if(!stock&&collection&&item.collection!==collection)return false;
          return (item.name+' '+(item.category??'')).toLowerCase().includes(search);
        });
        for(const item of groups.slice(0,limit)){
          const card=el('div',undefined,'material-tile');
          const selectTile=button(item.name,()=>{
            if(chosen.has(item.id))chosen.delete(item.id);else chosen.add(item.id);
            selectTile.setAttribute('aria-pressed',String(chosen.has(item.id)));add.disabled=!chosen.size;
          },'choice');
          selectTile.setAttribute('aria-pressed',String(chosen.has(item.id)));
          if(stock){
            const canvas=el('canvas');canvas.width=112;canvas.height=112;
            drawArtwork(canvas.getContext('2d'),item.id,112,112,null);
            selectTile.prepend(canvas);
          }else if(item.preview){
            const img=el('img');img.alt='';img.src=urlFor(new Blob([item.preview],{type:item.previewType}));
            selectTile.prepend(img);
          }
          const isFavorite=()=>stock?stockFavorites.includes(item.id):!!item.favorite;
          const star=button(isFavorite()?'已收藏':'收藏',run(async()=>{
            const favorite=!isFavorite();star.disabled=true;
            try{
              if(stock){
                const next=favorite?[...stockFavorites,item.id]:stockFavorites.filter(id=>id!==item.id);
                await writeSetting('stock-favorites',next);stockFavorites=next;
              }else {await updateLibraryItem(item.id,{favorite});item.favorite=favorite;}
              draw();
            }finally{star.disabled=false;}
          }),'collection-fave');
          star.setAttribute('aria-label',(isFavorite()?'取消收藏 ':'收藏 ')+item.name);
          card.append(selectTile,star);list.append(card);
        }
        if(!groups.length)list.append(el('p','没有符合条件的素材。'));
        else if(groups.length>limit)list.append(button('显示更多素材',()=>{limit+=24;draw();}));
      };

      if(stock){
        category=field(tools,'素材分类',select([['','全部'],...[...new Set(ARTWORK.map(item=>item.category))].map(name=>[name,name])],''));
        category.onchange=()=>{limit=24;draw();};
      }else{
        const group=field(tools,'素材合集',select([['','全部素材'],...collections.map(item=>[item.id,item.name])],collection));
        group.onchange=()=>showLibrary('private',group.value);
        const entry=collections.find(item=>item.id===collection),editButtons=el('div');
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
          controls(tools,button('重命名合集',()=>nameEditor(entry)),button('使用所选素材作封面',run(async()=>{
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
        controls(editButtons,button('备份素材库',run(async()=>downloadFile(await backupLibrary(),downloadName))),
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
      query.oninput=favorites.onchange=()=>{limit=24;draw();};draw();
    }catch(error){report(error);}
  }

  function confirm(title,message,commit,back){
    const actions=dialogActions();
    actions.append(button('取消',back),button('确认删除',async()=>{try{await commit();}catch(error){report(error);}},'button primary'));
    showDialog(title,el('p',message),actions);
  }

  function showCut(){
    clear();
    const current=session,body=el('div'),actions=dialogActions();
    const source=el('div'),settings=el('div'),review=el('div'),selected=new Set();
    let input=null,work=null,boxes=[],filename='',renderGeneration=0;
    const mode=field(settings,'提取模式',select([['components','智能拆分'],['grid','网格拆分'],['background','仅去背景']],'components'));
    const background=field(settings,'背景',select([['auto','自动识别边缘'],['white','去白底'],['black','去黑底'],['existing','保留原透明度']],'auto'));
    const tolerance=field(settings,'背景颜色容差',number(28,0,120));
    const softness=field(settings,'边缘柔化',number(16,0,120));
    const edge=field(settings,'边缘修复宽度',number(1,0,6));
    const join=field(settings,'合并间距',number(8,0,80));
    const rows=field(settings,'网格行数',number(2,1,8)),cols=field(settings,'网格列数',number(2,1,8));
    const check=(label,checked)=>{const node=el('input');node.type='checkbox';node.checked=checked;return field(settings,label,node);};
    const autoGrid=check('自动寻找网格分隔线',true),invert=check('反色（反转透明遮罩）',false),purify=check('边缘去杂色',true);
    const status=el('p','导入一张素材图。Smart Cut 适用于分隔明显的平底或透明素材。');
    const canvas=el('canvas');canvas.className='cut-preview';canvas.hidden=true;canvas.setAttribute('aria-label','透明素材预览');
    const fileInput=picker('image/*',false,async files=>{
      const file=files[0];if(!file)return;
      const generation=++renderGeneration;
      const photo=await decodePhoto(file);
      if(current!==session||generation!==renderGeneration)return;
      const scale=Math.min(1,1600/Math.max(photo.width,photo.height)),base=el('canvas');
      base.width=Math.max(1,Math.round(photo.width*scale));base.height=Math.max(1,Math.round(photo.height*scale));
      const ctx=base.getContext('2d',{willReadFrequently:true});ctx.drawImage(photo.image,0,0,base.width,base.height);
      input=ctx.getImageData(0,0,base.width,base.height);base.width=base.height=1;
      filename=file.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,55)||'VEIL';
      process();
    });
    const run=button('重新提取',process);
    controls(source,button('导入素材图',()=>fileInput.click(),'button primary'),run);
    source.append(fileInput,status,canvas);
    const modeVisibility=()=>{
      for(const input of [rows,cols,autoGrid])input.parentElement.hidden=mode.value!=='grid';
      join.parentElement.hidden=mode.value!=='components';
    };
    mode.onchange=()=>{modeVisibility();if(input)process();};
    modeVisibility();
    body.append(source,settings,review);
    actions.append(button('返回素材库',()=>showLibrary('private')),button('关闭',closeDialog));
    showDialog('Smart Cut',body,actions);

    function process(){
      if(!input||current!==session)return;
      const {width,height,data}=input;
      const id=++renderGeneration;
      status.textContent='正在本机提取…';
      run.disabled=true;
      const get=(el,min,max)=>Math.min(max,Math.max(min,Math.round(Number(el.value)||0)));
      const options={mode:mode.value,background:background.value,tolerance:get(tolerance,0,120),
        softness:get(softness,0,120),edge:get(edge,0,6),invert:invert.checked,decontaminate:purify.checked,
        rows:get(rows,1,8),columns:get(cols,1,8),autoGrid:autoGrid.checked,join:get(join,0,80)};
      const finish=result=>{
        if(current!==session||id!==renderGeneration)return;
        run.disabled=false;work=new ImageData(result.data,width,height);
        boxes=result.boxes;selected.clear();
        const found=result.mode==='white'?'已识别白底':result.mode==='black'?'已识别黑底':'保留原背景或透明度';
        status.textContent=found+' · '+width+' × '+height+' px'+(boxes.length===1&&boxes[0].width>=width*.94&&options.mode==='components'?
          ' · 图像可能是单一区域，可改用网格或手动划分。':'');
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
        worker.onerror=()=>{
          worker?.terminate();worker=null;
          fallback();
        };
        const transferable=data.slice();
        worker.postMessage({id,data:transferable,width,height,options},[transferable.buffer]);
      }catch{fallback();}
    }

    function redraw(){
      canvas.hidden=false;canvas.width=work.width;canvas.height=work.height;
      const ctx=canvas.getContext('2d');ctx.putImageData(work,0,0);
      const weight=Math.max(1,work.width/420);
      boxes.forEach((box,i)=>{
        ctx.strokeStyle=selected.has(i)?'#e9b834':'#647ec3';ctx.lineWidth=weight*1.4;
        ctx.strokeRect(box.x,box.y,box.width,box.height);
        ctx.fillStyle='#171b27';ctx.fillRect(box.x,box.y,19*weight,18*weight);
        ctx.fillStyle='white';ctx.font=11*weight+'px sans-serif';ctx.fillText(String(i+1),box.x+2*weight,box.y+13*weight);
      });
      review.replaceChildren(el('p',boxes.length+' 个输出区域 · 选择结果后可调整或合并。'));
      const tiles=el('div',undefined,'cut-boxes');
      boxes.forEach((box,i)=>{
        const toggle=button('区域 '+(i+1),()=>{if(selected.has(i))selected.delete(i);else selected.add(i);redraw();},'choice');
        toggle.setAttribute('aria-pressed',String(selected.has(i)));tiles.append(toggle);
      });
      review.append(tiles);
      const indices=[...selected].sort((a,b)=>a-b),index=indices[0];
      if(indices.length===1){
        const change=el('div',undefined,'crop-fields');
        const box=boxes[index];
        for(const [name,label] of [['x','区域 X'],['y','区域 Y'],['width','区域宽'],['height','区域高']]){
          const n=field(change,label,number(box[name],name.length===1?0:1,Math.max(work.width,work.height)));
          n.onchange=()=>{boxes[index]=clampBox({...box,[name]:Number(n.value)},work.width,work.height);redraw();};
        }
        review.append(change);
      }
      const edit=(next)=>{
        boxes=next;selected.clear();redraw();
      };
      const create=button('新增区域',()=>edit([...boxes,{x:0,y:0,width:Math.max(1,work.width>>1),height:Math.max(1,work.height>>1)}]));
      create.disabled=boxes.length>=64;
      const merge=button('合并所选',()=>edit(boxes.filter((_,i)=>!selected.has(i)).concat(combineBoxes(indices.map(i=>boxes[i])))));
      merge.disabled=indices.length<2;
      const split=axis=>button(axis==='width'?'横向拆成两块':'纵向拆成两块',()=>{
        const a={...boxes[index]},b={...a},key=axis==='width'?'x':'y';
        a[axis]=Math.floor(b[axis]/2);b[key]+=a[axis];b[axis]-=a[axis];
        edit(boxes.flatMap((box,i)=>i===index?[a,b]:[box]));
      });
      const sx=split('width'),sy=split('height');
      sx.disabled=indices.length!==1||boxes[index]?.width<2||boxes.length>=64;
      sy.disabled=indices.length!==1||boxes[index]?.height<2||boxes.length>=64;
      const remove=button('移除误识别区域',()=>edit(boxes.filter((_,i)=>!selected.has(i))));
      remove.disabled=!indices.length;
      controls(review,create,merge,sx,sy,remove);
      const output=el('div',undefined,'dialog-buttons');
      for(const [kind,label] of [['zip','导出透明 PNG'],['library','保存到私人素材库'],['canvas','加入画布']]){
        const task=button(label,async()=>{
          const all=[...output.querySelectorAll('button')];
          all.forEach(btn=>btn.disabled=true);run.disabled=true;fileInput.disabled=true;
          try{
            const result=[];
            const target=indices.length?indices.map(i=>boxes[i]):boxes.slice(),snapshot=work;
            const crop=el('canvas');
            for(const [i,box] of target.entries()){
              if(current!==session)return;
              crop.width=box.width;crop.height=box.height;
              crop.getContext('2d').putImageData(snapshot,-box.x,-box.y);
              const blob=await encodeCanvas(crop,'image/png');
              result.push(new File([blob],filename+'-'+String(i+1).padStart(2,'0')+'.png',{type:'image/png'}));
            }
            crop.width=crop.height=1;
            if(current!==session||!result.length)return;
            if(kind==='zip'){
              if(result.length===1)downloadFile(result[0],result[0].name);
              else downloadFile(await zipImages(result.map(file=>[file.name,file])),'VEIL-Smart-Cut.zip');
            }else if(kind==='library'){
              const entries=[];
              for(const file of result)entries.push({file,preview:await preview(file)});
              await storeLibrary(entries);notice('已保存 '+entries.length+' 个私人素材。');
            }else{
              if(!active())openCanvas();
              closeDialog();await appendFiles(result);
            }
          }catch(error){report(error);}
          finally{all.forEach(btn=>btn.disabled=false);run.disabled=false;fileInput.disabled=false;}
        },kind==='library'?'button primary':'button secondary');
        task.disabled=!boxes.length;
        output.append(task);
      }
      review.append(output);
    }
  }
  return {showLibrary,showCut};
}
