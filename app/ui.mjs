import {BORDERS,BORDER_STOCK,EFFECTS} from './studio-photo.mjs';
import {makeCollectible,bundleAesthetics,readAesthetics} from './aesthetics.mjs';
import {backupLibrary,restoreLibrary,listCollections} from './library.mjs';
import {COMPONENTS} from './studio-scenes.mjs';
import {PALETTES,colorsFor,sampleColor} from './chroma.mjs';
import {PACKS,prepareStudioArt,onStudioArtLoaded,studioArt} from './studio-stock.mjs';
import {SOCIAL,createSocial,renderSocialCell,socialPreview} from './studio-social.mjs';
import {ARTWORK} from './artwork.mjs';
import {studioSamples} from './studio-samples.mjs';
import {createLibraryUI} from './library-ui.mjs';
import {FAMILIES,PLAYERS,makePlayer,primaryPhoto,designCollage,customTemplate,applyCustomTemplate,gridPlan,independentCell} from './creative.mjs';
import {zipImages} from './zip.mjs';
import {watchUpdates} from './updates.mjs';
import {COLOR,FILTERS,TEXTURE,RATIOS,DEFAULT_PHOTO,DEFAULT_COLLAGE,clamp,makeLayer,validateCalibration} from './model.mjs';
import {describeCapture,matchesCameraIdentity,matchCalibration,validateCatalog} from './calibration.mjs';
import {COLLAGE_TEMPLATES,FONTS,MATERIALS,applyTemplate,layerCoordinates,layerDimensions,makeExtraLayer,maskPoint,polygonContains,validMask,snapLayer} from './collage.mjs';
import {setupCamera} from './camera.mjs';
import {analyzePortrait} from './portrait.mjs';
import {attachCaptureMetadata,decodePhoto,encodeCanvas} from './image.mjs';
import {renderTo,outputSize,releaseRenderer,renderCollageSlice,drawLayerThumb} from './render.mjs';
import {combineStack,moveStack,moveStackTo,replaceStack,stackBlocks,stackBounds,stackCenter,transformStack} from './layer-stack.mjs';
import {listProjects,fetchAsset,saveProject,removeProject,readSetting,writeSetting} from './store.mjs';

const $=id=>document.getElementById(id);
const copy=value=>structuredClone(value);
const creativeFonts=Promise.all(['Veil Gothic','Veil Script','Veil Serif','Veil Mono']
  .map(name=>document.fonts.load('16px "'+name+'"').catch(()=>[])));
const icons={
  import:'<path d="M12 16V4m-4 4 4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  diagonal:'<path d="M6 18 18 6M8 6h10v10"/>',
  collage:'<rect x="3" y="4" width="10" height="12" rx="2"/><path d="M16 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.7 2.4-2 .9-2.1-.8L2.5 8l1.8 1.7v3L2.5 15l1.7 2.5 2.2-.7 1.9 1 .7 2.6h4l.7-2.6 1.9-1 2.2.7 1.7-2.5-1.8-2.3v-3L19.5 8l-1.7-2.5-2.1.8-2-.9L13 3Z" transform="translate(1)"/>',
  picture:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.4"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  back:'<path d="m14 5-7 7 7 7"/>',undo:'<path d="M5 13V6m0 7h7m-7 0c3-5 13-6 14 1a5 5 0 0 1-5 5"/>',
  redo:'<path d="M19 13V6m0 7h-7m7 0c-3-5-13-6-14 1a5 5 0 0 0 5 5"/>',
  history:'<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6m2-4v5l3 2"/>',
  save:'<path d="M12 4v12m-4-4 4 4 4-4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  fit:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  hold:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2"/>',
  compare:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 3v18m-5-9h2m6 0h2"/>',
  mirror:'<path d="M12 3v18M9 6l-6 12h6zm6 0 6 12h-6z"/>',
  face:'<circle cx="12" cy="11" r="7"/><path d="M9 10h.1m5.9 0h.1M9 14q3 2 6 0"/>',
  color:'<path d="M5 4v16m7-16v16m7-16v16"/><circle cx="5" cy="9" r="2" fill="white"/><circle cx="12" cy="14" r="2" fill="white"/><circle cx="19" cy="8" r="2" fill="white"/>',
  filter:'<circle cx="12" cy="8" r="5"/><circle cx="8" cy="15" r="5"/><circle cx="16" cy="15" r="5"/>',
  texture:'<path d="M4 6h16M4 12h16M4 18h16m-11-12 3 6-3 6m6-12-3 6 3 6"/>',
  fullscreen:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 9l6 6m0-6-6 6"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  crop:'<path d="M7 3v14h14M3 7h14v14"/>',trash:'<path d="M5 7h14M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
for(const span of document.querySelectorAll('[data-icon]')) span.innerHTML=icon(span.dataset.icon);
for(const id of ['settings','back','undo','redo','history','fit','hold','compare','fullscreen']) $(id).innerHTML=icon(id);

function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function button(label,action,cls='button secondary'){
  const node=el('button',label,cls); node.type='button';node.onclick=action;return node;
}
function choice(label,value,action){
  const node=button(label,action,'choice');node.setAttribute('aria-pressed',String(value));return node;
}
function report(error){notice(error instanceof Error?error.message:String(error));}
let toastTimer;
function notice(text){
  if($('dialog').open){$('dialog-status').textContent=text;return;}
  $('toast').textContent=text;$('toast').hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4500);
}
function showDialog(title,body,actions,layout=''){
  $('dialog').dataset.layout=layout;
  $('dialog').scrollTop=0;
  const message=el('p',undefined,'dialog-status');
  message.id='dialog-status';message.setAttribute('role','status');
  $('dialog-content').replaceChildren(el('h2',title),body,actions,message);
  if(!$('dialog').open) $('dialog').showModal();
}
function closeDialog(){$('dialog').close();}

let project=null,assets=new Map(),originalFiles=new Map(),recentURLs=[],tab='mirror',selected=null,band=0;
let undo=[],redo=[],saveQueue=Promise.resolve(true),paintId=0,loading=false;
let view={zoom:1,x:0,y:0,compare:false,hold:false};
const photoPicker=$('photo-picker');
const dialogActions=()=>el('div',undefined,'dialog-buttons');
const isPhoto=()=>project?.type==='photo';
const stage=$('stage');
const portraitJobs=new WeakMap();
let catalog=[],savedTemplates=[];
let advancedCalibration=false,pickerPending=false;
let originalKey='';
let maskLayer=null,replaceLayerID=null;
const openLayerSections=new Set(),pickedLayers=new Set(),expandedGroups=new Set();
let multiLayers=false,layerStackScroll=0,stackDrag;
const layerBlendModes=[['source-over','正常'],['multiply','正片叠底'],['screen','滤色'],['overlay','叠加'],['soft-light','柔光']];
let panelOpen=true,filterScroll=0,templateScroll=0,curveChannel='master';
const filterThumbnails=new WeakMap();

async function showHome(){
  document.body.classList.remove('editing');
  $('workbench').hidden=true;$('home').hidden=false;
  for(const url of recentURLs) URL.revokeObjectURL(url);
  recentURLs=[];
  const list=$('recent-list');
  list.replaceChildren();
  $('recent-count').textContent='';
  let projects;
  try{projects=(await listProjects()).sort((a,b)=>b.updated-a.updated);}
  catch {list.append(el('p','当前浏览器无法读取本地草稿。','recent-empty'));return;}
  $('recent-count').textContent=projects.length?projects.length+' 个本地草稿':'';
  if(!projects.length){
    const empty=el('div',undefined,'recent-empty'), marker=el('span');
    marker.innerHTML=icon('picture');
    empty.append(marker,el('span','暂无草稿。导入照片后，编辑会自动保存至此设备。'));list.append(empty);return;
  }
  const grid=el('div',undefined,'recent-grid');
  for(const draft of projects){
    const card=el('div',undefined,'recent-card');
    const open=button('',()=>loadProject(draft),'recent-open');
    if(draft.thumb){
      const img=el('img');img.alt='';img.src=URL.createObjectURL(draft.thumb);recentURLs.push(img.src);open.append(img);
    } else {
      const marker=el('span',undefined,'recent-icon');marker.innerHTML=icon(draft.type==='photo'?'picture':'collage');open.append(marker);
    }
    const caption=el('span');
    caption.append(el('strong',draft.name),el('small',new Date(draft.updated).toLocaleDateString('zh-CN')));open.append(caption);
    const remove=button('',()=>{
      const actions=dialogActions();
      actions.append(button('取消',closeDialog),button('删除草稿',async()=>{
        try{await removeProject(draft);closeDialog();await showHome();notice('本地草稿已删除。');}catch(error){report(error);}
      },'button primary'));
      showDialog('删除草稿',el('p','将删除本应用内的草稿和导入副本。'),actions);
    },'icon-button');
    remove.setAttribute('aria-label','删除草稿 '+draft.name);remove.innerHTML=icon('trash');
    card.append(open,remove);grid.append(card);
  }
  list.append(grid);
}

function setSaveState(text){$('save-state').textContent=text;}
function persist(){
  if(!project) return Promise.resolve(true);
  project.updated=Date.now();
  project.undo=undo;
  project.redo=redo;
  const snapshot=copy(project), files=[...originalFiles.values()];
  setSaveState('正在保存…');
  saveQueue=saveQueue.catch(()=>{}).then(async()=>{
    try{
      await saveProject(snapshot,files);
      if(project?.id===snapshot.id){
        for(const file of files) originalFiles.delete(file.id);
        setSaveState('草稿已保存');
      }
      return true;
    }catch{
      setSaveState('草稿保存失败');
      notice('草稿保存失败。请导出图片或释放本地存储空间后再试。');
      return false;
    }
  });
  return saveQueue;
}
function newProject(type,name){
  return {id:crypto.randomUUID(),type,name,edit:copy(type==='photo'?DEFAULT_PHOTO:DEFAULT_COLLAGE),assets:[],updated:Date.now()};
}
async function loadProject(draft){
  if(loading||project) return;
  loading=true;
  const decoded=new Map();
  try{
    for(const id of draft.assets){
      const item=await fetchAsset(id);
      if(!item) throw new Error('草稿中的照片副本已丢失。');
      const photo={...await decodePhoto(item.file),name:item.name};
      if(draft.type==='photo'&&id===draft.asset&&!draft.captureFacing)await offerCalibration(item.file,photo);
      decoded.set(id,photo);
    }
    project=draft;assets=decoded;
    undo=draft.undo??[];redo=draft.redo??[];
    startEditor();setSaveState('草稿已保存');
  }catch(error){report(error);}
  finally{loading=false;}
}
function startEditor(){
  socialCell=1;
  document.body.classList.add('editing');
  $('workbench').classList.toggle('collaging',!isPhoto());
  openLayerSections.clear();expandedGroups.clear();pickedLayers.clear();
  multiLayers=false;layerStackScroll=0;
  $('home').hidden=true;$('workbench').hidden=false;window.scrollTo(0,0);
  $('project-name').textContent=project.name;
  tab=isPhoto()?'mirror':'layers';selected=project.edit.layers?.find(layer=>!layer.kind&&!layer.hidden)?.id??project.edit.layers?.at(-1)?.id??null;
  const initialLayer=project.edit.layers?.find(layer=>layer.id===selected);
  if(initialLayer?.merged)selected=initialLayer.group;
  else if(initialLayer?.group)expandedGroups.add(initialLayer.group);
  band=0;
  filterScroll=templateScroll=0;curveChannel='master';advancedCalibration=false;
  view={zoom:1,x:0,y:0,compare:false,hold:false};resetComparison();
  setFullscreen(false);
  setPanelOpen(true);
  originalKey='';
  sync(true);queuePaint();restorePortrait();
}
function resetComparison(){
  $('hold').hidden=!isPhoto();
  $('compare').hidden=!isPhoto();
  $('compare').setAttribute('aria-pressed','false');
  $('comparison').hidden=true;
}
async function leaveEditor(){
  if(!project||loading) return;
  if(!await saveQueue){
    const actions=dialogActions();
    actions.append(button('继续编辑',closeDialog),button('重试保存',async()=>{if(await persist()){closeDialog();await finishLeaving();}}),button('离开草稿',async()=>{closeDialog();await finishLeaving();},'button primary'));
    showDialog('草稿保存失败',el('p','离开可能丢失尚未保存的编辑。'),actions);return;
  }
  await finishLeaving();
}
async function finishLeaving(){
  stackDrag?.();stopMask();pointers.clear();gesture=null;
  project=null;assets.clear();originalFiles.clear();undo=[];redo=[];saveQueue=Promise.resolve(true);
  releaseRenderer();
  for(const id of ['preview','original']){$(id).width=1;$(id).height=1;}
  await showHome();
  updates.whenIdle();
}
$('brand').onclick=leaveEditor;$('back').onclick=leaveEditor;

function choosePhotos(multiple,layerID=null){
  replaceLayerID=layerID;
  pickerPending=true;photoPicker.multiple=multiple;photoPicker.value='';photoPicker.click();
}
photoPicker.addEventListener('cancel',()=>{pickerPending=false;replaceLayerID=null;updates.whenIdle();});
const openCamera=setupCamera((file,flip,facing)=>importPhotos([file],{flip,facing}));
$('import').onclick=()=>{
  if(loading||project)return;
  const actions=dialogActions();
  actions.append(button('取消',closeDialog),button('打开相机',()=>{closeDialog();openCamera();}),
    button('从相册选择',()=>{closeDialog();choosePhotos(false);},'button primary'));
  showDialog('导入照片',el('p','选择一张本地照片，或直接拍摄。'),actions);
};
$('collage').onclick=()=>{
  if(loading||project) return;
  project=newProject('collage','自由拼贴');
  startEditor();persist();
};
async function thumbnail(decoded){
  const canvas=el('canvas');canvas.width=92;canvas.height=92;
  const scale=Math.max(92/decoded.width,92/decoded.height),w=decoded.width*scale,h=decoded.height*scale;
  canvas.getContext('2d').drawImage(decoded.image,(92-w)/2,(92-h)/2,w,h);
  return encodeCanvas(canvas,'image/jpeg',.78);
}
photoPicker.onchange=()=>{
  pickerPending=false;
  const layerID=replaceLayerID;replaceLayerID=null;
  return importPhotos(Array.from(photoPicker.files),null,layerID);
};
async function importPhotos(files,capture,layerID){
  if(loading||!files.length) return;
  loading=true;
  const collage=project?.type==='collage';
  const replaced=collage&&layerID?project.edit.layers.find(layer=>layer.id===layerID&&!layer.kind&&!layer.locked):null;
  const count=replaced?Math.min(1,12-project.assets.length):collage?Math.min(12-project.assets.length,32-project.edit.layers.length+project.edit.layers.filter(layer=>layer.placeholder&&!layer.kind&&!layer.asset&&!layer.locked&&!layer.linked).length,files.length):1;
  if(count<files.length) notice('每个拼贴最多 12 张原片、32 个图层。');
  const before=collage?copy(project.edit):null;
  try{
    for (const file of files.slice(0,count)){
      try{
        const decoded={...await decodePhoto(file),name:file.name};
        const thumb=!project?.thumb?await thumbnail(decoded):null;
        if(!project) project=newProject('photo',file.name);
        const id=crypto.randomUUID();
        assets.set(id,decoded);originalFiles.set(id,{id,file,name:file.name});
        project.assets.push(id);
        if(thumb) project.thumb=thumb;
        if(collage){
          const slot=replaced??project.edit.layers.find(layer=>(!isolatedSocialCell(project.edit)||layer.cell===String(socialCell))&&layer.placeholder&&!layer.kind&&!layer.asset&&!layer.locked&&!layer.linked);
          const layer=slot??makeLayer(id,project.edit.layers.length);
          if(slot){slot.asset=id;}else project.edit.layers.push(layer);
          selected=layer.id;
        }else{
          project.asset=id;
          if(capture){
            project.captureFacing=capture.facing;
            project.edit.flip=capture.flip;
          }else{
            await offerCalibration(file,decoded);
          }
        }
      }catch(error){report(error);}
    }
    if(collage){
      if(project.edit.template&&COLLAGE_TEMPLATES[project.edit.template]){
        const templated=copy(project.edit);
        const existing=new Set(before.layers.map(layer=>layer.id));
        applyTemplate(templated,project.edit.template);
        project.edit.layers=project.edit.layers.map((layer,index)=>existing.has(layer.id)?layer:templated.layers[index]);
      }
      if(JSON.stringify(before)!==JSON.stringify(project.edit))record(before,'导入拼贴照片');
    }
    else if(project){startEditor();persist();}
  }finally{loading=false;updates.whenIdle();}
};

async function offerCalibration(file,photo){
  await catalogReady;
  try{photo.opticalCandidate=await matchCalibration(file,photo,catalog);}
  catch{photo.opticalCheckFailed=true;}
}

function isolatedSocialCell(edit){
  return edit.grid?.style&&edit.grid.count>1&&edit.grid.mode==='independent';
}
function record(before,label,rerenderPanel=true){
  if(isolatedSocialCell(project.edit)){
    const previous=new Set(before.layers?.map(layer=>layer.id));
    for(const layer of project.edit.layers)if(!layer.cell&&!previous.has(layer.id))layer.cell=String(socialCell);
  }
  if(JSON.stringify(before)===JSON.stringify(project.edit)) return;
  undo.push({edit:before,label});
  if(undo.length>35) undo.shift();
  redo=[];if(rerenderPanel)sync();else syncHistory();
  queuePaint();persist();
}
function action(label,update){
  const before=copy(project.edit);
  update(project.edit);
  record(before,label);
}
function syncHistory(){
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('history').disabled=!undo.length&&!redo.length;
}
function step(from,to){
  if(!from.length) return;
  stopMask();
  const entry=from.pop();
  to.push({edit:copy(project.edit),label:entry.label});
  project.edit=entry.edit;socialCell=Math.min(socialCell,project.edit.grid?.count??1);sync();queuePaint();persist();restorePortrait();
}
$('undo').onclick=()=>step(undo,redo);
$('redo').onclick=()=>step(redo,undo);
$('history').onclick=()=>{
  const actions=dialogActions();actions.append(button('关闭',closeDialog));
  const body=el('div');
  if(undo.length){
    const list=el('ol');for(const item of [...undo].reverse())list.append(el('li',item.label));
    body.append(list);
  }else body.append(el('p','当前状态没有已应用的编辑。'));
  if(redo.length)body.append(el('p','可以重做 '+redo.length+' 项。'));
  showDialog('编辑历史',body,actions);
};

function queuePaint(){if(!paintId)paintId=requestAnimationFrame(paint);}
function paint(){
  paintId=0;if(!project) return;
  try{
    const saveProject=isolatedSocialCell(project.edit)?{...project,edit:{...independentCell(project.edit,socialCell,project.edit.grid.count),
      ratio:'1:1',socialSource:project.edit.layers.find(layer=>!layer.kind&&layer.asset)?.asset}}:project;
    const [w,h]=outputSize(saveProject,assets);
    const scale=Math.min(1,stage.clientWidth/w,stage.clientHeight/h)*Math.min(2,devicePixelRatio);
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
    renderTo($('preview'),saveProject,assets,width,height);
    $('preview').style.width=width/Math.min(2,devicePixelRatio)+'px';
    $('preview').style.height=height/Math.min(2,devicePixelRatio)+'px';
    if(view.hold||view.compare){
      const key=project.id+':'+width+':'+height;
      if(view.compare==='optical'&&!view.hold){
        const withoutCorrection={...project,edit:{...project.edit,profile:null}};
        renderTo($('original'),withoutCorrection,assets,width,height);
        originalKey='';
      }else if(originalKey!==key){
        renderTo($('original'),project,assets,width,height,{original:true});
        originalKey=key;
      }
      $('original').style.width=$('preview').style.width;
      $('original').style.height=$('preview').style.height;
    }
    $('dimensions').textContent=w+' × '+h+' px';
    $('empty-canvas').hidden=isPhoto()||project.edit.layers.length>0;
    updateView();
  }catch(error){report(error);}
}
function locateSelection(){
  const mark=$('selection-frame');
  const layers=project?.edit.layers?.filter(item=>!item.hidden&&visibleLayer(item)&&
    (item.id===selected||item.group&&item.group===selected))??[];
  const [layer]=layers;
  mark.hidden=!layer||!!maskLayer||$('workbench').classList.contains('fullscreen');
  if(mark.hidden)return;
  const box=$('preview').getBoundingClientRect(),base=stage.getBoundingClientRect();
  if(layers.length>1){
    const [left,top,right,bottom]=stackBounds(layers,box.width,box.height,
      item=>layerDimensions(item,assets.get(item.asset),box.width,box.height));
    mark.style.cssText='left:'+(box.left-base.left+left)+'px;top:'+(box.top-base.top+top)+
      'px;width:'+(right-left)+'px;height:'+(bottom-top)+'px';
    mark.dataset.locked=String(layers.some(item=>item.locked));
    return;
  }
  const [w,h]=layerDimensions(layer,assets.get(layer.asset),box.width,box.height);
  mark.style.cssText='left:'+(box.left-base.left+layer.x*box.width-w/2)+'px;top:'+(box.top-base.top+layer.y*box.height-h/2)+
    'px;width:'+w+'px;height:'+h+'px;transform:rotate('+layer.angle+'deg)';
  mark.dataset.locked=String(layer.locked);
}
function updateView(){
  const transform='translate('+view.x+'px,'+view.y+'px) scale('+view.zoom+')';
  for(const id of ['preview','original'])$(id).style.transform=transform;
  const original=$('original');
  original.hidden=!view.hold&&!view.compare;
  const fraction=Number($('comparison').value);
  original.style.clipPath=view.hold?'none':'inset(0 '+(100-fraction)+'% 0 0)';
  $('compare-line').hidden=!view.compare||view.hold;
  locateSelection();
  if(view.compare){
    const rect=$('preview').getBoundingClientRect();
    $('compare-line').style.left=(rect.left-stage.getBoundingClientRect().left+rect.width*fraction/100)+'px';
  }
}
new ResizeObserver(queuePaint).observe(stage);
function setFullscreen(active){
  $('workbench').classList.toggle('fullscreen',active);
  $('fullscreen').setAttribute('aria-pressed',String(active));
  $('fullscreen').setAttribute('aria-label',active?'退出全屏预览':'全屏预览');
  queuePaint();
}
$('fullscreen').onclick=()=>setFullscreen(!$('workbench').classList.contains('fullscreen'));
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&project&&!$('dialog').open)setFullscreen(false);
});
function setPanelOpen(open){
  panelOpen=open;
  $('workbench').classList.toggle('panel-closed',!open);
  const toggle=$('panel-toggle');
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'收起参数面板':'展开参数面板');
  toggle.innerHTML=icon('chevron');
  toggle.firstChild.style.transform=open?'':'rotate(180deg)';
}
$('panel-toggle').onclick=()=>setPanelOpen(!panelOpen);
$('fit').onclick=()=>{Object.assign(view,{zoom:1,x:0,y:0});updateView();};
$('hold').onpointerdown=e=>{$('hold').setPointerCapture(e.pointerId);view.hold=true;queuePaint();};
for(const event of ['pointerup','pointercancel','lostpointercapture','blur']) $('hold')['on'+event]=()=>{view.hold=false;if(view.compare==='optical')queuePaint();else updateView();};
$('hold').onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();view.hold=true;queuePaint();}};
$('hold').onkeyup=e=>{if(e.code==='Space'||e.code==='Enter'){view.hold=false;updateView();}};
function toggleComparison(mode){
  view.compare=view.compare===mode?false:mode;
  $('comparison').hidden=!view.compare;
  $('compare').setAttribute('aria-pressed',String(view.compare==='original'));
  $('comparison').setAttribute('aria-label',view.compare==='optical'?'拖动分隔线对比光学校正':'拖动分隔线对比原图');
  queuePaint();
}
$('compare').onclick=()=>{toggleComparison('original');if(tab==='mirror')sync();};
$('comparison').oninput=updateView;

function controls(parent,...nodes){const line=el('div',undefined,'controls');line.append(...nodes);parent.append(line);return line;}
function section(parent,title){
  const node=el('section');if(title)node.append(el('h3',title));parent.append(node);return node;
}
function heading(parent,english,chinese){
  parent.append(el('h2',english),el('p',chinese));
}
function put(object,key,value){object[key]=value;}
function slider(parent,label,value,min,max,step,update){
  const wrap=el('label',undefined,'range'),row=el('span'),output=el('output'),input=el('input');
  input.type='range';input.setAttribute('aria-label',label);input.min=min;input.max=max;input.step=step;input.value=value;
  const display=()=>{output.value=Number(input.value).toFixed(step>=1?0:2);};
  display();row.append(el('b',label),output);wrap.append(row,input);parent.append(wrap);
  let before;
  input.oninput=()=>{
    before??=copy(project.edit);
    update(Number(input.value));
    display();queuePaint();
  };
  input.onchange=()=>{
    if(!before) return;
    record(before,label,false);
    before=null;
  };
}
function photoSlider(parent,key,label,min,max,step){
  slider(parent,label,project.edit[key],min,max,step,value=>put(project.edit,key,value));
}
function groupSlider(parent,group,key,label,min,max,step=.01,fallback=0){
  slider(parent,label,project.edit[group][key]??fallback,min,max,step,value=>put(project.edit[group],key,value));
}
function field(parent,label,input){
  const wrap=el('label',undefined,'field');input.setAttribute('aria-label',label);wrap.append(el('span',label),input);parent.append(wrap);return input;
}
function select(options,value){
  const input=el('select');
  for(const [id,label] of options){
    const option=el('option',label);option.value=id;input.append(option);
  }
  input.value=value;return input;
}
function number(value,min,max){
  const input=el('input');input.type='number';input.value=value;input.min=min;input.max=max;input.step=1;return input;
}
function sync(resetScroll=false){
  stackDrag?.();
  if(view.compare==='optical'&&!project.edit.profile)toggleComparison('optical');
  syncHistory();
  const options=isPhoto()?[
    ['mirror','镜像'],['face','人像'],['color','调色'],['filter','滤镜'],['texture','质感'],['crop','裁剪']
  ]:[['add','添加','import'],['layers','图层','collage'],['layout','画布','crop']];
  const tabScroll=$('tabs').scrollLeft;
  $('tabs').replaceChildren(...options.map(([id,label,glyph])=>{
    const item=button('',()=>{const changed=tab!==id;if(changed)stopMask();tab=id;setPanelOpen(true);sync(changed);},'tab');
    item.setAttribute('role','tab');item.setAttribute('aria-selected',String(tab===id));
    item.innerHTML=icon(glyph||id);item.append(el('span',label));return item;
  }));
  $('workbench').classList.toggle('stack-editing',tab==='layers');
  $('tabs').setAttribute('role','tablist');
  $('tabs').scrollLeft=tabScroll;
  const panel=$('panel'),panelScroll=resetScroll?0:panel.scrollTop;
  panel.replaceChildren();
  const draw={mirror:mirrorPanel,face:facePanel,color:colorPanel,filter:filterPanel,texture:texturePanel,crop:cropPanel,layers:layersPanel,layout:layoutPanel,add:addPanel};
  draw[tab](panel,project.edit);
  panel.scrollTop=panelScroll;
}
function mirrorPanel(panel,edit){
  heading(panel,'TRUE MIRROR','镜像还原');
  controls(panel,choice('原始方向',!edit.flip,()=>action('原始方向',e=>e.flip=false)),
    choice('水平镜像',edit.flip,()=>action('水平镜像',e=>e.flip=true)));
  const restoreLabel=edit.profile?'镜像并恢复校正强度':'一键镜像';
  controls(panel,button(restoreLabel,()=>action(restoreLabel,e=>{e.flip=true;e.correction=1;})),
    button('重置全部',()=>action('重置全部',()=>{
      project.edit=copy(DEFAULT_PHOTO);
      if(edit.correctionState==='corrected')project.edit.correctionState='corrected';
    })));
  const optical=section(panel,'光学校正');
  const decoded=assets.get(project.asset),m=decoded.metadata;
  const captured=project.captureFacing==='user'?'前置':project.captureFacing==='environment'?'后置':null;
  const camera=describeCapture(m,captured);
  const correctionState=edit.correctionState??(edit.profile?'uncorrected':'unknown');
  const corrected=correctionState==='corrected';
  const candidate=decoded.opticalCandidate;
  const status=corrected?'照片标记为系统已校正，光学校正已停用。':
    edit.profile?.verification==='catalog'?'已应用核验校准。来源：'+edit.profile.source:
    edit.profile?'已应用手动确认的校准。':
    candidate?'已匹配可靠的校准，可一键校正。':
    decoded.opticalCheckFailed?'无法核对校准，已保留原片。':
    '缺少可靠校准参数，已保留原片。';
  optical.append(el('p',status));
  if(!corrected&&candidate&&!edit.profile)controls(optical,
    button('一键光学校正',()=>action('光学校正',e=>{
      e.profile=candidate;e.correction=1;e.correctionState='uncorrected';
    }),'button primary'));
  if(!corrected&&edit.profile){
    controls(optical,choice('校正前后对比',view.compare==='optical',()=>{
      toggleComparison('optical');
      optical.querySelector('button[aria-pressed]')?.setAttribute('aria-pressed',String(view.compare==='optical'));
    }),button('移除校准',()=>action('移除校准',e=>e.profile=null)));
    photoSlider(optical,'correction','校正强度',0,1,.01);
  }
  if(correctionState==='unknown'&&!candidate)optical.append(el('p',camera.mayBeSystemCorrected?
    '原片的系统校正状态未知，可能已由相机处理。':
    '原片的系统校正状态未知。'));
  const advanced=el('details');
  advanced.open=advancedCalibration;
  advanced.append(el('summary','高级校准设置'));
  advanced.ontoggle=()=>{if(advanced.isConnected)advancedCalibration=advanced.open;};
  const provenance=select([['unknown','未知'],['corrected','已由系统校正'],['uncorrected','已确认未校正']],correctionState);
  field(advanced,'原片校正状态',provenance).onchange=()=>action('标记原片校正状态',e=>{
    e.correctionState=provenance.value;
    if(e.correctionState!=='uncorrected')e.profile=null;
  });
  if(!corrected)controls(advanced,button('导入校准参数',()=>{
    $('calibration-picker').value='';$('calibration-picker').click();
  }));
  optical.append(advanced);
  optical.append(el('p','光学校正处理镜头畸变。镜像只翻转左右，透视可在裁剪中单独调整。'));
  optical.append(el('p','单张照片无法完整恢复三维观感。'));
  controls(optical,button('手动透视',()=>{tab='crop';sync(true);$('perspective-section').scrollIntoView({block:'nearest'});}));
  const info=section(panel,'照片信息');
  const pairs=[
    ['设备',camera.device||m.model||m.make||'未知'],['镜头',m.lens||'未知'],
    ['镜头类别',camera.lensType||'未知'],['前置 / 后置',camera.facing||'未知'],
    ['焦距',m.focal>0?m.focal+' mm':'未知'],['等效焦距',m.equivalent>0?m.equivalent+' mm':'未知'],
    ['光圈',m.aperture>0?'ƒ/'+m.aperture:'未知'],['尺寸',decoded.width+' × '+decoded.height],
    ['拍摄模式',camera.mode],['文件格式',camera.format||'未知'],
    ['EXIF 方向',m.orientation?(m.orientation+(camera.indicatesMirrored?'（含镜像）':'')):'未知'],
    ['数字变焦',m.digitalZoom>0?m.digitalZoom+'×':'未知'],['软件',m.software||'未知']
  ];
  const list=el('dl',undefined,'meta');for(const [label,value] of pairs)list.append(el('dt',label),el('dd',value));
  info.append(list);
}
$('calibration-picker').onchange=async()=>{
  const file=$('calibration-picker').files[0];
  if(!file||!isPhoto()||project.edit.correctionState==='corrected')return;
  const target=project;
  try{
    if(file.size>16384)throw new Error('校准文件不得超过 16 KB。');
    const spec=JSON.parse(await file.text());
    if(project!==target)return;
    const img=assets.get(project.asset);
    const profile=validateCalibration(spec,img.width,img.height);
    const identity=spec.camera;
    if(identity&&!matchesCameraIdentity(img.metadata,identity))throw new Error('校准文件的设备、镜头或方向与照片不匹配。');
    const actions=dialogActions();
    actions.append(button('取消',closeDialog),button('应用校准',()=>{
      action('导入光学校准',e=>{e.profile=profile;e.correction=1;e.correctionState='uncorrected';});closeDialog();
    },'button primary'));
    showDialog('确认校准来源',el('p','请确认原片未经镜头校正，且标定对应同一镜头、拍摄管线、裁切、方向和尺寸。来源不明时可取消。'),actions);
  }catch(error){report(error);}
};
async function ensurePortrait(){
  const decoded=assets.get(project.asset);
  if(decoded.portrait)return decoded.portrait;
  if(!portraitJobs.has(decoded)){
    const pending=analyzePortrait(decoded).then(result=>{decoded.portrait=result;return result;})
      .finally(()=>portraitJobs.delete(decoded));
    portraitJobs.set(decoded,pending);
  }
  return portraitJobs.get(decoded);
}
function restorePortrait(){
  if(!isPhoto()||!project.edit.portrait||project.edit.portrait.style==='关闭')return;
  const target=project;
  void ensurePortrait().then(()=>{
    if(project===target){queuePaint();if(tab==='face')sync();}
  }).catch(()=>{if(project===target)notice('人像遮罩恢复失败，可在人像面板重试。');});
}
function facePanel(panel,edit){
  heading(panel,'FACE ARCHITECTURE','自然人像');
  const decoded=assets.get(project.asset),selectedStyle=edit.portrait?.style??'关闭';
  panel.append(el('p',decoded.portrait?.length?
    '本机已生成 '+decoded.portrait.length+' 个局部遮罩。眼部、眉毛、嘴唇及高反差细节受到保护。':
    decoded.portrait?'照片中没有识别到足够清晰的面部。':
    '选择风格后，在此设备识别面部关键点。关键点只用于当次编辑，不写入草稿。'));
  const styles=['关闭','自然','立体光影','柔和'];
  controls(panel,...styles.map(style=>choice(style,style===selectedStyle,async()=>{
    const target=project;
    if(style!=='关闭'){
      const buttons=[...panel.querySelectorAll('.choice')];
      buttons.forEach(item=>item.disabled=true);
      const note=el('p','正在本机识别…');panel.append(note);
      try{
        if(!(await ensurePortrait()).length){if(project===target&&tab==='face')sync();return;}
      }catch{
        if(project===target)notice('本机识别无法启动，可重试或使用手动局部调色。');
        return;
      }finally{
        buttons.forEach(item=>item.disabled=false);
        note.remove();
      }
    }
    if(project===target)action('人像 · '+style,e=>e.portrait={style,strength:e.portrait?.strength??.65});
  })));
  if(selectedStyle!=='关闭')slider(panel,'人像强度',edit.portrait.strength,0,1,.01,value=>edit.portrait.strength=value);
  controls(panel,button('打开局部调色',()=>{tab='color';sync(true);$('local-section').scrollIntoView({block:'nearest'});}));
}
let presets=[];
function filterPanel(panel,edit){
  heading(panel,'FILTERS','摄影滤镜');
  const rail=el('div',undefined,'tile-rail');
  rail.setAttribute('aria-label','滤镜缩略图');
  const source=assets.get(project.asset),target=project,sourceID=target.asset;
  let thumbnails=filterThumbnails.get(source);
  if(!thumbnails){thumbnails=new Map();filterThumbnails.set(source,thumbnails);}
  for(const name of ['原始',...Object.keys(FILTERS)]){
    const item=choice(name,edit.filter===name,()=>action('滤镜 · '+name,e=>e.filter=name));
    const canvas=el('canvas');
    canvas.setAttribute('aria-hidden','true');
    item.classList.add('tile-choice');
    item.prepend(canvas);
    rail.append(item);
    const draw=()=>{
      if(!canvas.isConnected||project!==target)return;
      try{
        let preview=thumbnails.get(name);
        if(!preview){
          const scale=120/Math.max(source.width,source.height);
          preview=el('canvas');
          renderTo(preview,{type:'photo',asset:sourceID,edit:{...DEFAULT_PHOTO,filter:name}},assets,
            Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
          thumbnails.set(name,preview);
        }
        canvas.width=preview.width;canvas.height=preview.height;
        canvas.getContext('2d').drawImage(preview,0,0);
      }catch{canvas.hidden=true;}
    };
    if(thumbnails.has(name))queueMicrotask(draw);
    else if(globalThis.requestIdleCallback)requestIdleCallback(draw,{timeout:650});
    else requestAnimationFrame(draw);
  }
  panel.append(rail);rail.scrollLeft=filterScroll;
  rail.onscroll=()=>filterScroll=rail.scrollLeft;
  photoSlider(panel,'filterMix','滤镜强度',0,1,.01);
  const custom=section(panel,'个人预设');
  const settings=['filter','filterMix','color','hsl','curve','split'];
  controls(custom,button('保存当前调色',()=>{
    const body=el('div'),input=el('input');input.type='text';input.maxLength=28;field(body,'名称',input);
    const buttons=dialogActions();
    buttons.append(button('取消',closeDialog),button('保存',async()=>{
      const name=input.value.trim();
      if(!name){notice('请输入预设名称。');return;}
      const preset={name,data:Object.fromEntries(settings.map(key=>[key,copy(project.edit[key])]))};
      const next=[...presets.filter(item=>item.name!==name),preset].slice(-30);
      try{await writeSetting('presets',next);presets=next;closeDialog();sync();}catch(error){report(error);}
    },'button primary'));
    showDialog('保存调色预设',body,buttons);input.focus();
  }));
  if(!presets.length)custom.append(el('p','暂无个人预设。'));
  for(const preset of presets)controls(custom,
    button(preset.name,()=>action('应用预设 · '+preset.name,e=>Object.assign(e,copy(preset.data)))),
    button('移除',async()=>{
      const next=presets.filter(item=>item!==preset);
      try{await writeSetting('presets',next);presets=next;sync();}catch(error){report(error);}
    }));
}
function texturePanel(panel){
  heading(panel,'TEXTURE LAB','质感实验室');
  const preset=FILTERS[project.edit.filter]||{};
  for(const [key,label] of TEXTURE){
    const baseline=(preset[key]??0)*project.edit.filterMix;
    slider(panel,label,project.edit.texture[key]??baseline,0,1,.01,value=>put(project.edit.texture,key,value));
  }
  controls(panel,button('关闭全部质感',()=>action('关闭全部质感',e=>{
    e.texture=Object.fromEntries(TEXTURE.map(([key])=>[key,0]));
  })),button('恢复滤镜质感',()=>action('恢复滤镜质感',e=>e.texture={})));
}
function colorPanel(panel,edit){
  heading(panel,'COLOR LAB','专业调色');
  const basic=section(panel,'基础调色');
  for(const [key,label,min,max,step] of COLOR)groupSlider(basic,'color',key,label,min,max,step);
  const hsl=section(panel,'HSL 色彩');
  const colors=['红','黄','绿','青','蓝','品红'];
  controls(hsl,...colors.map((label,i)=>choice(label,i===band,()=>{band=i;sync();})));
  const selectedBand=band, channel=edit.hsl.adjustments?.[selectedBand]||{};
  for(const [key,label,min,max] of [['hue','色相',-.25,.25],['sat','饱和度',-.6,.6],['light','明度',-.4,.4]]){
    slider(hsl,label,channel[key]??0,min,max,.01,value=>{
      edit.hsl.adjustments??={};edit.hsl.adjustments[selectedBand]??={};edit.hsl.adjustments[selectedBand][key]=value;
    });
  }
  const curve=section(panel,'RGB 曲线');
  const channels=[['master','主曲线'],['red','红色'],['green','绿色'],['blue','蓝色']];
  controls(curve,...channels.map(([key,label])=>choice(label,curveChannel===key,()=>{curveChannel=key;sync();})));
  const current=curveChannel;
  const curveSVG=document.createElementNS('http://www.w3.org/2000/svg','svg');
  curveSVG.setAttribute('viewBox','0 0 192 90');
  curveSVG.setAttribute('preserveAspectRatio','none');
  curveSVG.setAttribute('aria-hidden','true');
  curveSVG.classList.add('curve-plot');
  const curveLine=document.createElementNS(curveSVG.namespaceURI,'polyline');
  curveSVG.append(curveLine);curve.append(curveSVG);
  function updateCurve(){
    const points=edit.curve.points??{}, offsets=points[current]??{}, master=points.master??{};
    const additive=current==='master'?{}:master;
    const shadow=clamp(.25+(offsets.shadow??0)+(additive.shadow??0),.02,.49);
    const highlight=clamp(.75+(offsets.highlight??0)+(additive.highlight??0),.51,.98);
    const gamma=2**(-(edit.curve[current]??0)-(current==='master'?0:edit.curve.master??0));
    const values=[[0,0],[.25,shadow],[.5,.5],[.75,highlight],[1,1]];
    curveLine.setAttribute('points',Array.from({length:41},(_,i)=>{
      const x=i/40,t=x**gamma,index=Math.min(3,Math.floor(t*4));
      const y=values[index][1]+(values[index+1][1]-values[index][1])*(t*4-index);
      return (x*188+2)+','+(88-y*86);
    }).join(' '));
  }
  updateCurve();
  slider(curve,'中间调',edit.curve[current]??0,-1.5,1.5,.01,value=>{edit.curve[current]=value;updateCurve();});
  for(const [key,label] of [['shadow','阴影控制点'],['highlight','高光控制点']]){
    slider(curve,label,edit.curve.points?.[current]?.[key]??0,-.22,.22,.01,value=>{
      edit.curve.points??={};edit.curve.points[current]??={};edit.curve.points[current][key]=value;updateCurve();
    });
  }
  const split=section(panel,'分离色调');
  groupSlider(split,'split','shadowHue','阴影色相',0,1,.01,.60);
  groupSlider(split,'split','shadow','阴影色调强度',0,1);
  groupSlider(split,'split','lightHue','高光色相',0,1,.01,.10);
  groupSlider(split,'split','light','高光色调强度',0,1);
  const local=section(panel,'局部调色 · 羽化曝光');local.id='local-section';
  groupSlider(local,'local','exposure','局部曝光',-1.5,1.5);
  groupSlider(local,'local','x','水平位置',0,1,.01,.50);
  groupSlider(local,'local','y','垂直位置',0,1,.01,.48);
  groupSlider(local,'local','radius','影响范围',.05,.8,.01,.29);
  controls(local,button('重置调色',()=>action('重置调色',e=>{e.color={};e.hsl={};e.curve={};e.split={};e.local={};})));
}
function cropPanel(panel,edit){
  heading(panel,'CROP','构图与透视');
  controls(panel,button('向左旋转',()=>action('向左旋转',e=>e.turn=(e.turn-1)%4)),button('向右旋转',()=>action('向右旋转',e=>e.turn=(e.turn+1)%4)),button('翻转',()=>action('水平翻转',e=>e.flip=!e.flip)));
  controls(panel,...['原始',...RATIOS].map(r=>choice(r,edit.ratio===r,()=>action('裁剪 · '+r,e=>e.ratio=r))));
  for(const [key,label,min,max,step] of [
    ['angle','微调旋转',-45,45,1],['zoom','裁剪缩放',1,3,.01],['cropX','水平裁剪位置',-1,1,.01],['cropY','垂直裁剪位置',-1,1,.01]
  ])photoSlider(panel,key,label,min,max,step);
  const perspective=section(panel,'手动透视');perspective.id='perspective-section';
  photoSlider(perspective,'horizontal','手动水平透视',-.7,.7,.01);
  photoSlider(perspective,'vertical','手动垂直透视',-.7,.7,.01);
  perspective.append(el('p','透视控件调整整张图像。超出边界的区域为透明，JPEG 导出时填白。'));
}
function createCreative(name,configure){
  if(loading||project)return;
  project=newProject('collage',name);
  configure(project.edit);
  closeDialog();startEditor();persist();
}

function downloadFile(blob,name){
  const url=URL.createObjectURL(blob),link=el('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

const templateEntries=FAMILIES.flatMap(family=>family.designs.map(design=>({family,design})));
let templateFavorites=[],templateRecent=[];
const previewScenes=new Map();

function sampleCanvas(entry,size=320){
  const canvas=el('canvas');
  canvas.setAttribute('aria-hidden','true');
  const draw=sample=>{
    let edit=previewScenes.get(entry.design.id);
    if(!edit){
      edit=copy(DEFAULT_COLLAGE);
      designCollage(edit,entry.family,entry.design,{preview:true});previewScenes.set(entry.design.id,edit);
    }
    const [w,h]=outputSize({type:'collage',edit},sample),scale=size/Math.max(w,h);
    if(canvas.isConnected)renderTo(canvas,{type:'collage',edit},sample,Math.round(w*scale),Math.round(h*scale),{placeholder:true});
  };
  let edit=previewScenes.get(entry.design.id);
  if(!edit){
    edit=copy(DEFAULT_COLLAGE);designCollage(edit,entry.family,entry.design,{preview:true});previewScenes.set(entry.design.id,edit);
  }
  Promise.all([studioSamples(edit.layers.flatMap(layer=>[layer.asset,layer.cover])),creativeFonts,prepareStudioArt(edit)])
    .then(([sample])=>draw(sample)).catch(report);
  return canvas;
}

function useCreative(entry){
  const {family,design}=entry;
  if(!project){
    createCreative(design.title,edit=>designCollage(edit,family,design));
  }else{
    if(!designCollage(copy(project.edit),family,design)){notice('图层空间不足。请减少图层后应用。');return;}
    action('应用创意模板 · '+design.title,edit=>{
      designCollage(edit,family,design);selected=edit.layers.find(layer=>!layer.kind)?.id??null;
    });
    closeDialog();
  }
  templateRecent=[design.id,...templateRecent.filter(id=>id!==design.id)].slice(0,18);
  void writeSetting('creative-recent',templateRecent).catch(report);
}

function templateDetail(entry,back){
  const {design,family}=entry;
  const body=el('div',undefined,'template-detail'),actions=dialogActions();
  body.append(sampleCanvas(entry,680),el('p',family.label,'studio-eyebrow'),
    el('p','此处为示例成品。使用模板后，可把照片、文字和装饰换成自己的内容。'));
  const favorite=button('',async()=>{
    const next=templateFavorites.includes(design.id)?templateFavorites.filter(id=>id!==design.id):[...templateFavorites,design.id];
    favorite.disabled=true;
    try{await writeSetting('creative-favorites',next);templateFavorites=next;state();}
    catch(error){report(error);}
    finally{favorite.disabled=false;}
  });
  const state=()=>{
    const liked=templateFavorites.includes(design.id);
    favorite.textContent=liked?'已收藏':'收藏模板';favorite.setAttribute('aria-pressed',String(liked));
  };
  state();
  actions.append(button('返回图库',back),favorite,button('使用模板',()=>useCreative(entry),'button primary'));
  showDialog(design.title,body,actions,'gallery');
}

function showCreative(initial='featured'){
  const body=el('div',undefined,'creative-catalog'),actions=dialogActions(),gallery=el('div',undefined,'creative-gallery');
  const categories=el('div',undefined,'category-rail');
  categories.setAttribute('aria-label','模板风格');
  let current=initial,limit=8;
  const search=el('input');search.type='search';search.placeholder='搜索模板';search.setAttribute('aria-label','搜索模板');search.className='library-search';
  search.oninput=()=>draw();
  body.append(search,categories,gallery);
  const tabs=[['featured','精选'],['favorites','收藏'],['recent','最近使用'],...FAMILIES.map(f=>[f.id,f.label])];
  function draw(){
    gallery.replaceChildren();
    for(const btn of categories.children)btn.setAttribute('aria-pressed',String(btn.dataset.category===current));
    const entries=current==='featured'?templateEntries:
      current==='favorites'?templateEntries.filter(item=>templateFavorites.includes(item.design.id)):
      current==='recent'?templateRecent.map(id=>templateEntries.find(item=>item.design.id===id)).filter(Boolean):
      templateEntries.filter(item=>item.family.id===current);
    const query=search.value.trim().toLowerCase();
    const visible=(query?templateEntries.filter(item=>(item.family.label+' '+item.design.title).toLowerCase().includes(query)):entries);
    for(const entry of visible.slice(0,limit)){
      const tile=button('',()=>templateDetail(entry,()=>showCreative(current)),'creative-preview gallery-card');
      tile.setAttribute('aria-label',entry.design.title);
      tile.append(sampleCanvas(entry),el('span',entry.design.title),el('small',entry.family.label));gallery.append(tile);
    }
    if(!visible.length)gallery.append(el('p',current==='favorites'?'还没有收藏模板。':'使用过的模板会显示在这里。'));
    if(visible.length>limit)gallery.append(button('查看更多模板',()=>{limit+=8;draw();}));
  }
  for(const [id,label] of tabs){
    const chip=choice(label,id===current,()=>{current=id;limit=8;draw();});
    chip.dataset.category=id;categories.append(chip);
  }
  const personal=el('div',undefined,'dialog-buttons');
  if(savedTemplates.length){
    const saved=field(body,'我的模板',select(savedTemplates.map(entry=>[entry.id,entry.name]),savedTemplates[0].id));
    personal.append(button('使用我的模板',()=>{
      const entry=savedTemplates.find(item=>item.id===saved.value);
      if(!project)createCreative(entry.name,e=>applyCustomTemplate(e,entry.edit));
      else{
        if(!applyCustomTemplate(copy(project.edit),entry.edit)){notice('图层空间不足。');return;}
        action('使用个人模板',e=>{applyCustomTemplate(e,entry.edit);selected=e.layers.at(-1)?.id??null;});
        closeDialog();
      }
    }));
  }
  if(project)personal.append(button('保存当前为模板',()=>{
    const save=el('div'),name=field(save,'模板名称',el('input')),buttons=dialogActions();
    name.value=project.name;name.maxLength=40;
    buttons.append(button('返回模板',()=>showCreative(current)),button('保存模板',async()=>{
      if(!name.value.trim()){notice('请输入模板名称。');return;}
      const next=[...savedTemplates,{id:crypto.randomUUID(),name:name.value.trim(),edit:customTemplate(project.edit)}];
      try{
        await writeSetting('creative-templates',next);savedTemplates=next;showCreative(current);notice('模板已保存在本机。');
      }catch(error){report(error);}
    },'button primary'));
    showDialog('保存个人模板',save,buttons);
  }));
  body.append(personal);
  actions.append(button('关闭',closeDialog));
  showDialog('创意模板',body,actions,'gallery');
  draw();
  categories.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}

function homeInspiration(){
  for(const id of ['ins-palette','sense-floating','sense-social','sense-dream']){
    const entry=templateEntries.find(item=>item.design.id===id);
    const tile=button('',()=>templateDetail(entry,()=>showCreative()),'gallery-card');
    tile.setAttribute('aria-label','灵感 · '+entry.design.title);
    tile.append(sampleCanvas(entry,380),el('span',entry.design.title));
    $('inspiration-rail').append(tile);
  }
}

function showPlayers(){
  const body=el('div',undefined,'creative-gallery'),actions=dialogActions();
  for(const [kind,label] of Object.entries(PLAYERS)){
    const preview=el('canvas');
    preview.setAttribute('aria-hidden','true');
    const layer={...makePlayer(kind),scale:.94};
    const edit={...DEFAULT_COLLAGE,bg:'#f1f0ed',layers:[layer]};
    layer.cover=kind==='pocket'||kind==='glass'?'rain':'metal';
    Promise.all([studioSamples(),creativeFonts]).then(([sample])=>{
      if(preview.isConnected)renderTo(preview,{type:'collage',edit},sample,290,240);
    }).catch(report);
    const tile=button(label,()=>{
      if(!project)createCreative(label,e=>{
        e.ratio=kind==='cd'||kind==='vinyl'?'1:1':'4:5';
        e.bg=kind==='vinyl'?'#aaa29e':kind==='glass'?'#9fa6af':'#e8e4db';
        e.layers=[{...makePlayer(kind),scale:.90}];
      });
      else {
        if(project.edit.layers.length>=32){notice('图层空间不足。');return;}
        tab='layers';
        action('添加音乐播放器',e=>{const player=makePlayer(kind);e.layers.push(player);selected=player.id;});
        closeDialog();
      }
    },'choice creative-preview');
    tile.prepend(preview);body.append(tile);
  }
  actions.append(button('关闭',closeDialog));
  showDialog('音乐播放器设计',body,actions,'gallery');
}

let socialCell=1,aestheticCache=[];
function selectTheme(value){
  if(!['auto','light','dark'].includes(value))return;
  document.documentElement.dataset.theme=value;
}
async function loadAesthetics(){
  aestheticCache=await readSetting('studio-aesthetics')??[];
  return aestheticCache;
}
function collect(kind,data,label){
  const body=el('div'),actions=dialogActions();
  const title=field(body,'预设名称',el('input'));title.value=label;title.maxLength=55;
  const group=field(body,'私人集合',el('input'));group.placeholder='例如 Silver';group.value='我的收藏';group.maxLength=45;
  actions.append(button('取消',closeDialog),button('保存到收藏夹',async()=>{
    try{
      const item=makeCollectible(kind,title.value,data,group.value);
      const all=await loadAesthetics();
      const next=[...all.filter(entry=>entry.kind!==kind||entry.name!==item.name||entry.group!==item.group),{...item,id:crypto.randomUUID()}];
      await writeSetting('studio-aesthetics',next);aestheticCache=next;closeDialog();notice('已保存到私人审美。');
    }catch(error){report(error);}
  },'button primary'));
  showDialog('保存私人预设',body,actions);
}
function applyCollectible(item){
  if(!project){createCreative(item.name,()=>{});}
  if(isPhoto())return;
  const data=copy(item.data);
  closeDialog();
  if(item.kind==='palette'){
    addStudio('palette',{...makeExtraLayer('palette',''),name:item.name,variant:'glass',window:[2.7,1],colors:data,y:.76},'应用收藏配色');return;
  }
  if(item.kind==='player'){
    delete data.cover;addStudio('player',data,'应用收藏播放器');return;
  }
  if(item.kind==='layout'){
    action('应用收藏构图',edit=>{if(!applyCustomTemplate(edit,data))notice('图层数量超过当前画布上限。');});return;
  }
  if(item.kind==='background'){
    action('应用收藏背景',edit=>Object.assign(edit,data));return;
  }
  const layer=project.edit.layers.find(layer=>layer.id===selected);
  if(!layer){notice('先选择一个图层。');return;}
  if(item.kind==='typography'&&layer.kind!=='text'){notice('先选择文字图层。');return;}
  if(item.kind==='typography')action('应用文字样式',()=>Object.assign(layer,data));
  else action('应用收藏样式',()=>layer[item.kind]=data);
}
async function showAesthetics(){
  try{
    const entries=await loadAesthetics(),body=el('div'),actions=dialogActions(),list=el('div',undefined,'aesthetic-list');
    const categories=el('div',undefined,'category-rail');body.append(categories,list);
    const groups=['全部',...new Set(entries.map(item=>item.group))];
    function draw(group){
      list.replaceChildren();
      for(const item of entries.filter(item=>group==='全部'||item.group===group)){
        const row=el('div',undefined,'aesthetic-row');
        if(item.kind==='palette'){
          const strip=el('div',undefined,'aesthetic-colors');
          for(const color of item.data){const swatch=el('i');swatch.style.backgroundColor=color;strip.append(swatch);}
          row.append(strip);
        }
        row.append(button(item.name,()=>applyCollectible(item),'choice'),button('移除',async()=>{
          try{
            const next=(await loadAesthetics()).filter(entry=>entry.id!==item.id);
            await writeSetting('studio-aesthetics',next);await showAesthetics();
          }catch(error){report(error);}
        },'text-link'));
        list.append(row);
      }
      if(!list.children.length)list.append(el('p','在编辑画布时收藏配色、背景、边框、效果或完整构图。'));
    }
    for(const group of groups)categories.append(button(group,()=>draw(group),'choice'));
    draw('全部');
    const importFile=el('input');importFile.type='file';importFile.accept='.veil,application/json';importFile.hidden=true;
    importFile.onchange=async()=>{
      try{
        const file=importFile.files[0];if(!file)return;
        if(file.size>72*1024*1024)throw new Error('工作室包超过 72 MB。');
        const pack=await readAesthetics(await file.text());
        const added=await restoreLibrary(new Blob([pack.library],{type:'application/json'}));
        const next=await loadAesthetics();
        for(const entry of pack.collection){
          if(!next.some(value=>value.name===entry.name&&value.group===entry.group&&value.kind===entry.kind&&JSON.stringify(value.data)===JSON.stringify(entry.data)))
            next.push({...entry,id:crypto.randomUUID()});
        }
        await writeSetting('studio-aesthetics',next);await showAesthetics();notice('素材包已打开，新增 '+added+' 个素材。');
      }catch(error){report(error);}
    };
    body.append(importFile);controls(body,button('喜欢的模板',()=>showCreative('favorites')),
      button('我的素材合集',()=>library.showLibrary('private')));
    if(project?.type==='collage')controls(body,button('收藏完整构图',()=>collect('layout',customTemplate(project.edit),project.name)));
    const collection=field(body,'随包分享的素材',select([['none','只包含审美预设'],['all','全部私人素材'],
      ...(await listCollections()).map(item=>[item.id,item.name])],'none'));
    controls(body,button('导入工作室包',()=>importFile.click()),button('导出工作室包',async()=>{
      try{
        const libraryContents=collection.value==='none'?JSON.stringify({format:'veil-library',version:1,items:[],collections:[]}):
          await (await backupLibrary(collection.value==='all'?undefined:collection.value)).text();
        const raw=await bundleAesthetics(entries.map(item=>makeCollectible(item.kind,item.name,item.data,item.group)),libraryContents);
        const blob=new File([raw],'VEIL-Studio.veil',{type:'application/json'});
        if(blob.size>72*1024*1024)throw new Error('工作室包超过 72 MB。');
        const ready=dialogActions();
        ready.append(button('返回',()=>showAesthetics()),button('下载素材包',()=>downloadFile(blob,blob.name),'button primary'));
        if(navigator.canShare?.({files:[blob]}))ready.append(button('分享文件',()=>navigator.share({files:[blob]}).catch(error=>{if(error.name!=='AbortError')report(error);})));
        showDialog('工作室包已生成',el('p','素材包已保存所选范围。可下载后通过系统文件分享发送。'),ready);
      }catch(error){report(error);}
    }));
    actions.append(button('关闭',closeDialog));showDialog('MY AESTHETICS · 私人审美',body,actions,'gallery');
  }catch(error){report(error);}
}

function showSocialStart(){
  const body=el('div',undefined,'creative-gallery'),actions=dialogActions();
  for(const [id,[label,count]] of Object.entries(SOCIAL)){
    const tile=button(label,()=>createCreative(label,edit=>{createSocial(edit,id);socialCell=1;}),'gallery-card');
    const canvas=el('canvas');tile.prepend(canvas);body.append(tile);
    Promise.all([creativeFonts,studioSamples()]).then(([,sample])=>{
      if(!canvas.isConnected)return;
      const edit=socialPreview(id);
      if(count===1)renderTo(canvas,{type:'collage',edit},sample,160,200);
      else drawSocialBoard(canvas,edit,sample,85);
    }).catch(report);
  }
  actions.append(button('关闭',closeDialog));
  showDialog('朋友圈 · 独立创作',body,actions,'gallery');
}
function socialRegions(edit,edge){
  if(edit.grid.count!==1||!edit.grid.style)return gridPlan(edit.grid.count,edge);
  const [fullW,fullH]=outputSize({type:'collage',edit},assets);
  const width=Math.max(1,Math.round(edge*fullW/Math.max(fullW,fullH))),height=Math.max(1,Math.round(edge*fullH/Math.max(fullW,fullH)));
  return {width,height,regions:[{x:0,y:0,width,height,index:1}]};
}
function drawSocialBoard(canvas,edit,sample,edge){
  const plan=socialRegions(edit,edge),tile=document.createElement('canvas');
  canvas.width=plan.width;canvas.height=plan.height;
  const ctx=canvas.getContext('2d'),order=edit.grid.order??plan.regions.map(part=>part.index);
  for(const [i,index] of order.entries()){
    const region=plan.regions[index-1],position=plan.regions[i];
    renderSocialCell(tile,edit,sample,region,plan,false,renderTo,renderCollageSlice);
    ctx.drawImage(tile,position.x,position.y);
  }
}
function showSocialProof(){
  const body=el('div'),actions=dialogActions(),board=el('div',undefined,'social-proof');
  const grid=project.edit.grid;
  const count=grid.count,selectedOrder=grid.order??Array.from({length:count},(_,i)=>i+1);
  let proofSelection=socialCell;
  const explain=el('p',count+' 张配图 · 点击配图调整或改变发布顺序。');
  function draw(){
    board.replaceChildren();
    board.style.setProperty('--proof-cols',count===1?1:count===2||count===4?2:3);
    const plan=socialRegions(project.edit,360);
    const order=grid.order??selectedOrder;
    for(const [position,index] of order.entries()){
      const region=plan.regions[index-1],canvas=el('canvas');
      renderSocialCell(canvas,project.edit,assets,region,plan,false,renderTo,renderCollageSlice);
      const tile=choice(String(position+1).padStart(2,'0'),proofSelection===index,()=>{proofSelection=index;draw();});
      tile.setAttribute('aria-label','配图 '+(position+1));tile.prepend(canvas);board.append(tile);
    }
  }
  const swap=delta=>{
    const order=(grid.order??selectedOrder).slice(),index=order.indexOf(proofSelection),to=index+delta;
    if(to<0||to>=order.length)return;
    [order[index],order[to]]=[order[to],order[index]];
    action('改变配图顺序',()=>grid.order=order);draw();
  };
  body.append(explain,board);
  controls(body,button('向前移',()=>swap(-1)),button('向后移',()=>swap(1)),
    button('编辑所选配图',()=>{socialCell=proofSelection;closeDialog();sync(true);queuePaint();}));
  actions.append(button('关闭',closeDialog),button('输出配图',showGridExport,'button primary'));
  showDialog('朋友圈发布预览',body,actions,'gallery');draw();
}

function showGrid(){
  const body=el('div'),actions=dialogActions(),current=project?.edit.grid??{count:9,mode:'continuous'};
  const count=field(body,'配图数量',select([1,2,3,4,6,9].map(n=>[String(n),String(n)+' 张']),String(current.count)));
  const mode=field(body,'排版方式',select([['continuous','连续画布'],['independent','独立主题配图']],current.mode));
  body.append(el('p','连续画布会按阅读顺序切分，文字和素材可跨格。独立配图按图层位置或指定格号分组。'));
  const apply=edit=>{
    edit.grid={count:Number(count.value),mode:mode.value};
    const plan=gridPlan(edit.grid.count,1);
    edit.ratio='自定义';edit.customWidth=plan.width;edit.customHeight=plan.height;
  };
  actions.append(button('关闭',closeDialog),button(project?'应用排版':'创建朋友圈画布',()=>{
    if(!project)createCreative('朋友圈设计',apply);
    else {action('设置朋友圈排版',apply);closeDialog();}
  },'button primary'));
  showDialog('朋友圈设计',body,actions);
}

function showGridExport(){
  const body=el('div'),actions=dialogActions(),target=project;
  const count=target.edit.grid.count,mode=target.edit.grid.mode;
  const edge=field(body,'单格边长（像素）',number(1080,128,2048));
  body.append(el('p',count+' 张 PNG，按从左到右、从上到下的顺序编号。'));
  const generate=button('生成编号图片',async()=>{
    const size=Number(edge.value);
    if(!Number.isInteger(size)||size<128||size>2048){notice('请输入 128 至 2048 的整数边长。');return;}
    generate.disabled=true;
    const canvas=el('canvas'),files=[],plan=socialRegions(target.edit,size);
    try{
      await Promise.all([creativeFonts,prepareStudioArt(target.edit)]);
      const order=target.edit.grid.order??plan.regions.map(region=>region.index);
      for(const [position,index] of order.entries()){
        const region=plan.regions[index-1];
        notice('正在生成 '+(position+1)+' / '+count);
        renderSocialCell(canvas,target.edit,assets,region,plan,true,renderTo,renderCollageSlice);
        files.push(['VEIL-'+String(position+1).padStart(2,'0')+'.png',await encodeCanvas(canvas,'image/png')]);
      }
      const zip=files.length===1?files[0][1]:await zipImages(files);
      if(!$('dialog').open||project!==target)return;
      const done=dialogActions(),filename=files.length===1?files[0][0]:'VEIL-朋友圈配图.zip';
      done.append(button('关闭',closeDialog),button(files.length===1?'下载图片':'下载配图 ZIP',()=>downloadFile(zip,filename),'button primary'));
      showDialog('朋友圈配图已生成',el('p',count+' 张 · '+size+' × '+size+' px'),done);
    }catch(error){report(error);}
    finally{canvas.width=1;canvas.height=1;generate.disabled=false;}
  },'button primary');
  actions.append(button('关闭',closeDialog),generate);
  showDialog('批量导出朋友圈配图',body,actions);
}

for(const [id,handler] of [['creative-templates',()=>showCreative()],['creative-inspiration',()=>showCreative()],
  ['creative-grid',showSocialStart],['creative-player',showPlayers]])$(id).onclick=()=>{if(!loading&&!project)handler();};

const library=createLibraryUI({el,button,field,select,number,controls,notice,report,showDialog,closeDialog,
  dialogActions,downloadFile,active:()=>!!project,openCanvas:()=>createCreative('素材画布',()=>{}),
  appendFiles:importPhotos,readSetting,writeSetting,packExample:id=>{
    const entry=templateEntries.find(item=>item.design.id===id);
    if(entry)templateDetail(entry,()=>library.showLibrary());
  },onClose:callback=>$('dialog').addEventListener('close',callback),
  appendStock:items=>{
    const available=32-project.edit.layers.length;
    if(!available){notice('当前画布图层已满。');return;}
    tab='layers';
    action('添加内置素材',edit=>{
      for(const item of items.slice(0,available)){
        const layer={...makeExtraLayer('artwork',''),artwork:item.id,name:item.name,window:[1,1],
          scale:.38,x:.41+edit.layers.length%4*.077,y:.43+edit.layers.length%4*.063};
        edit.layers.push(layer);selected=layer.id;
      }
    });
  }});
$('creative-library').onclick=()=>{if(!loading&&!project)library.showLibrary('private');};
function addStudio(kind,properties,label){
  if(!project||isPhoto()||project.edit.layers.length>=32){notice('当前画布没有可用图层位置。');return;}
  action(label,edit=>{
    const layer={...makeExtraLayer(kind,''),...properties};
    edit.layers.push(layer);selected=layer.id;tab='layers';
  });
}
function showComponents(){
  const body=el('div',undefined,'component-catalog'),actions=dialogActions();
  for(const [component,label] of Object.entries(COMPONENTS)){
    const layer={...makeExtraLayer('component',''),component,window:[1,1],ink:'#f8f4e9',caption:component==='weather'?'12° · Light rain':'Studio notes',scale:.81};
    const canvas=el('canvas'),tile=button(label,()=>{
      addStudio('component',{component,name:label,window:['staff','annotation','eye','index','message'].includes(component)?[3,1]:[1,1],ink:'#f8f4e9',caption:layer.caption},label);
      closeDialog();
    },'gallery-card');
    tile.prepend(canvas);body.append(tile);
    renderTo(canvas,{type:'collage',edit:{bg:'#777379',layers:[layer]}},new Map(),112,112);
  }
  actions.append(button('关闭',closeDialog));showDialog('SENSE 组件',body,actions,'gallery');
}

function colorField(parent,label,value,change){
  const input=el('input');input.type='color';input.value=value??'#c1adac';
  field(parent,label,input).onchange=()=>change(input.value);
  return input;
}
function openChroma(){
  if(!project){showCreative('ins');return;}
  if(project.edit.layers.length>=32){notice('当前画布没有可用图层位置。');return;}
  addStudio('palette',{name:'CHROMA.',variant:'glass',scale:.84,window:[2.7,1],x:.5,y:.78,count:6,glassBlur:.62,glassOpacity:.55},'添加 CHROMA. 色卡');
}
function setChromaVariant(layer,variant){
  layer.variant=variant;
  layer.window=['archive','editorial'].includes(variant)?[3,5]:variant==='ribbon'?[4,1]:[2.7,1];
  if(variant==='gradient')project.edit.background={mode:'auto'};
}
function paletteControls(form,layer){
  const getColors=()=>{
    const photos=layer.variant==='together'?project.edit.layers.map(l=>assets.get(l.asset)):[primaryPhoto(project.edit,assets)];
    return layer.colors??colorsFor(photos,layer.count??6);
  };
  const layout=field(form,'色卡款式',select(Object.entries(PALETTES),layer.variant));
  layout.onchange=()=>action('色卡款式',()=>setChromaVariant(layer,layout.value));
  const numberInput=field(form,'色卡数量',number(layer.count??6,4,8));
  numberInput.onchange=()=>action('调整色卡数量',()=>{layer.count=clamp(Number(numberInput.value)||6,4,8);delete layer.colors;});
  const swatches=el('div',undefined,'color-swatches');form.append(swatches);
  for(const [index,color] of getColors().entries()){
    const swatch=el('div');
    colorField(swatch,'色卡 '+(index+1),color,value=>action('更换色卡颜色',()=>{layer.colors=getColors().slice();layer.colors[index]=value;}));
    swatch.append(el('small',color.toUpperCase()));
    if(index>0)swatch.append(button('←',()=>action('色卡排序',()=>{
      layer.colors=getColors().slice();[layer.colors[index-1],layer.colors[index]]=[layer.colors[index],layer.colors[index-1]];
    }),'choice'));
    swatches.append(swatch);
  }
  controls(form,button('自动取色',()=>action('自动取色',()=>delete layer.colors)),
    button('从照片取色',()=>pickColor(layer)),button('收藏配色',()=>collect('palette',getColors().slice(),'CHROMA. 配色')),
    choice('显示色值',layer.showHex!==false,()=>action('色值显示',()=>layer.showHex=layer.showHex===false)));
  const shape=field(form,'色卡形状',select([['auto','随样式'],['circle','圆形'],['square','方形']],layer.swatchShape??'auto'));
  shape.onchange=()=>action('色卡形状',()=>layer.swatchShape=shape.value);
  slider(form,'磨砂透明度',layer.glassOpacity??.55,.10,.94,.01,value=>layer.glassOpacity=value);
  slider(form,'玻璃模糊',layer.glassBlur??.62,0,1,.01,value=>layer.glassBlur=value);
}
function pickColor(layer){
  const source=primaryPhoto(project.edit,assets);
  if(!source){notice('先导入照片，再点选取色。');return;}
  const body=el('div'),actions=dialogActions(),canvas=el('canvas',undefined,'eyedropper-image');
  const size=Math.min(1,550/Math.max(source.width,source.height));
  canvas.width=Math.round(source.width*size);canvas.height=Math.round(source.height*size);
  canvas.getContext('2d').drawImage(source.image,0,0,canvas.width,canvas.height);
  canvas.onclick=event=>{
    const r=canvas.getBoundingClientRect(),color=sampleColor(source,(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);
    action('照片取色',()=>{const colors=layer.colors??colorsFor([source],layer.count??6);layer.colors=[color,...colors.filter(item=>item!==color)].slice(0,layer.count??6);});
    closeDialog();
  };
  body.append(el('p','点选照片中要提取的颜色。'),canvas);
  actions.append(button('取消',closeDialog));showDialog('取色',body,actions,'gallery');
}
function backgroundControls(parent,edit){
  const more=el('details');more.open=openLayerSections.has('背景');
  more.append(el('summary','背景与渐变'));parent.append(more);
  more.ontoggle=()=>{if(more.isConnected){if(more.open)openLayerSections.add('背景');else openLayerSections.delete('背景');}};
  const bg=edit.background??{mode:'solid'};
  const update=(label,change)=>action(label,()=>{edit.background??={mode:'solid'};change(edit.background);});
  const mode=field(more,'背景样式',select([['solid','纯色'],['linear','线性渐变'],['radial','径向渐变'],['mesh','网格渐变'],['soft','柔光渐变'],['auto','照片配色渐变'],['photo','模糊照片'],['transparent','透明'],['texture','纹理背景']],bg.mode));
  mode.onchange=()=>update('画布背景',item=>{item.mode=mode.value;});
  if(['linear','radial','mesh','soft'].includes(bg.mode)){
    const stops=bg.stops??[{color:edit.bg,at:0},{color:'#8b818e',at:1}];
    const write=(index,key,value)=>update('渐变色标',item=>{item.stops=structuredClone(stops);item.stops[index][key]=value;});
    stops.forEach((stop,index)=>{
      colorField(more,'色标 '+(index+1),stop.color,value=>write(index,'color',value));
      const offset=field(more,'色标位置 '+(index+1),number(Math.round(stop.at*100),0,100));
      offset.onchange=()=>write(index,'at',clamp(Number(offset.value),0,100)/100);
    });
    controls(more,button('添加色标',()=>update('添加色标',item=>{item.stops=[...stops,{color:'#b3a19e',at:.5}].slice(0,8);})),
      button('移除末尾色标',()=>update('移除色标',item=>{if(stops.length>2)item.stops=stops.slice(0,-1);})));
  }
  if(bg.mode==='texture'){
    const material=field(more,'背景纹理',select([['atelier-2','扫描叠纸'],['studio-xerox','石墨扫描'],['studio-letter','手写信'],['studio-nacre','母贝'],['studio-zebra','斑马纹']],bg.artwork??'atelier-2'));
    material.onchange=()=>update('背景纹理',item=>item.artwork=material.value);
  }
  if(['linear','auto'].includes(bg.mode))slider(more,'渐变方向',bg.angle??55,0,360,1,value=>{edit.background.angle=value;});
  if(bg.mode==='photo')slider(more,'照片背景模糊',bg.blur??.55,0,1,.01,value=>{edit.background.blur=value;});
  if(bg.mode!=='transparent'&&bg.mode!=='solid')slider(more,'背景透明度',bg.opacity??1,0,1,.01,value=>{edit.background.opacity=value;});
  controls(more,button('收藏背景',()=>collect('background',{bg:edit.bg,background:copy(edit.background)},'背景预设')));
}

function choosePhotoEffects(layer){
  const body=el('div'),actions=dialogActions();
  const effect=layer.effect??{type:'',strength:.42};
  const selector=field(body,'创意效果',select([['','无'],...Object.entries(EFFECTS)],effect.type));
  selector.onchange=()=>action('创意照片效果',()=>layer.effect={...(layer.effect??effect),type:selector.value});
  const secondary=field(body,'叠加照片',select([['','使用当前照片'],...[...assets].map(([id,item])=>[id,item.name])],effect.secondary??''));
  secondary.onchange=()=>action('叠加照片',()=>{layer.effect??={type:'double',strength:.42};layer.effect.secondary=secondary.value;});
  slider(body,'效果强度',effect.strength,0,1,.01,value=>{layer.effect??={type:selector.value};layer.effect.strength=value;});
  actions.append(button('关闭',closeDialog),button('收藏效果',()=>collect('effect',layer.effect??effect,EFFECTS[layer.effect?.type]??'创意效果')));
  showDialog('创意照片效果',body,actions);
}
function borderControls(parent,layer){
  const details=el('details');details.open=openLayerSections.has('创意边框');
  details.append(el('summary','创意边框'));parent.append(details);
  details.ontoggle=()=>{if(details.isConnected){if(details.open)openLayerSections.add('创意边框');else openLayerSections.delete('创意边框');}};
  const style=field(details,'边框样式',select([['','无'],...Object.entries(BORDERS)],layer.border?.type??''));
  style.onchange=()=>action('创意边框',()=>{layer.border={...layer.border,type:style.value,artwork:BORDER_STOCK[style.value]};});
  if(!layer.border?.type)return;
  colorField(details,'边框颜色',layer.border.color,value=>action('边框颜色',()=>layer.border.color=value));
  if(BORDER_STOCK[layer.border.type])colorField(details,'边框纹理色调',layer.border.tint,value=>action('边框纹理色调',()=>layer.border.tint=value));
  for(const [key,label,value,max] of [['width','边框宽度',.048,.14],['gap','边框留缝',.016,.12],
    ['rounding','边框圆角',.018,.25],['opacity','边框透明度',1,1],['shadow','边框阴影',0,.07]])
    slider(details,label,layer.border[key]??value,0,max,.005,next=>layer.border[key]=next);
  controls(details,button('收藏边框',()=>collect('border',copy(layer.border),BORDERS[layer.border.type])));
}
async function importMask(file,layer){
  if(!file||file.type!=='image/png'||file.size>16*1024*1024){notice('请选择 16 MB 以内的透明 PNG。');return;}
  const target=project;
  try{
    const photo={...await decodePhoto(file),name:file.name},id=crypto.randomUUID();
    if(project!==target||!target.edit.layers.includes(layer))return;
    assets.set(id,photo);originalFiles.set(id,{id,file,name:file.name});target.assets.push(id);
    action('导入 PNG 蒙版',()=>{layer.maskAsset=id;layer.shape='raster';});
  }catch(error){report(error);}
}
function resizeStudio(edit,ratio){
  if(edit.ratio===ratio)return;
  const old=outputSize({type:'collage',edit},assets);
  edit.ratio=ratio;
  const next=outputSize({type:'collage',edit},assets);
  if(!edit.template?.match(/^(sense|ins)-/)||edit.grid?.style)return;
  const view=Math.min(next[0]/next[1],next[1]/next[0]);
  const prior=Math.min(old[0]/old[1],old[1]/old[0]);
  const fit=Math.min(1,Math.sqrt(view/prior));
  for(const layer of edit.layers){
    if(!layer.templatePart||layer.locked)continue;
    if(layer.blur&&layer.scale>=1&&layer.window){
      layer.window=[next[0]/Math.min(...next),next[1]/Math.min(...next)];
      layer.scale=Math.max(...layer.window);
    }else{
      layer.x=.5+(layer.x-.5)*Math.min(1,next[0]/next[1]/(old[0]/old[1]));
      layer.y=.5+(layer.y-.5)*Math.min(1,next[1]/next[0]/(old[1]/old[0]));
      layer.scale*=fit;
    }
  }
}
function layoutPanel(panel,edit){
  heading(panel,edit.grid?.style?'SOCIAL STUDIO':'COLLAGE STUDIO',edit.grid?.style?'朋友圈画布':'拼贴画布');
  controls(panel,...[...RATIOS,'自定义'].map(r=>choice(r,edit.ratio===r,()=>action('画布比例 · '+r,e=>resizeStudio(e,r)))));
  if(edit.ratio==='自定义')for(const [key,label] of [['customWidth','比例宽'],['customHeight','比例高']]){
    const input=field(panel,label,number(edit[key],1,100));
    input.onchange=()=>action(label,e=>e[key]=clamp(Math.round(Number(input.value)),1,100));
  }
  const fill=el('input');fill.type='color';fill.value=edit.bg;
  field(panel,'背景颜色',fill);
  fill.onchange=()=>action('背景颜色',e=>e.bg=fill.value);
  backgroundControls(panel,edit);
  controls(panel,choice('对齐吸附',edit.snap!==false,()=>action('对齐吸附',e=>e.snap=e.snap===false)));
  controls(panel,button('创意模板',()=>showCreative()),button('朋友圈排版',showGrid));
  if(edit.grid)controls(panel,button('朋友圈发布预览',showSocialProof),button('批量导出配图',showGridExport));
  if(edit.grid?.style&&edit.grid.mode==='independent'&&edit.grid.count>1){
    const selector=field(panel,'正在编辑的配图',select(Array.from({length:edit.grid.count},(_,i)=>[String(i+1),'配图 '+(i+1)]),String(socialCell)));
    selector.onchange=()=>{socialCell=Number(selector.value);sync(true);queuePaint();};
  }
  const templates=section(panel,'可编辑模板');
  const rail=el('div',undefined,'tile-rail');
  const previewRatio=edit.ratio==='自定义'?edit.customWidth/edit.customHeight:edit.ratio.split(':').reduce((w,h)=>w/h);
  const width=Math.max(1,Math.round(152*Math.min(1,previewRatio)));
  const height=Math.max(1,Math.round(152/Math.max(1,previewRatio)));
  for(const name of Object.keys(COLLAGE_TEMPLATES)){
    const tile=choice(name,edit.template===name,()=>action('模板 · '+name,e=>applyTemplate(e,name)));
    const canvas=el('canvas');
    canvas.setAttribute('aria-hidden','true');
    tile.classList.add('tile-choice','template');
    const preview=copy(edit);
    if(!preview.layers.length){
      preview.layers.push(makeLayer(null,0),makeLayer(null,1));
    }
    applyTemplate(preview,name);
    renderTo(canvas,{type:'collage',edit:preview},assets,width,height,{placeholder:true});
    tile.prepend(canvas);
    rail.append(tile);
  }
  templates.append(rail);rail.scrollLeft=templateScroll;
  rail.onscroll=()=>templateScroll=rail.scrollLeft;
}
function addLayer(kind,value){
  if(project.edit.layers.length>=32){notice('最多可编辑 32 个图层。');return;}
  tab='layers';
  action(kind==='text'?'添加文字':'添加素材 · '+value,edit=>{
    const layer=makeExtraLayer(kind,value);
    edit.layers.push(layer);selected=layer.id;
  });
  if(kind==='text')$('layer-text')?.focus({preventScroll:true});
}
function updateLayer(label,update){
  stopMask();
  action(label,update);
}
function addPanel(panel){
  panel.append(el('h3','添加到画布'));
  controls(panel,button('添加照片',()=>choosePhotos(true),'button primary'),button('添加文字',()=>addLayer('text','文字')));
  controls(panel,button('音乐播放器',showPlayers),button('素材库',()=>library.showLibrary()));
  controls(panel,button('SENSE 组件',showComponents),button('CHROMA.',openChroma),button('私人审美',showAesthetics));
  const stock=select(MATERIALS.slice(1).map(name=>[name,name]),'透明玻璃');
  stock.setAttribute('aria-label','素材类型');
  controls(panel,stock,button('添加素材',()=>addLayer('material',stock.value)));
}
function visibleLayer(layer){
  return !isolatedSocialCell(project.edit)||layer.cell===String(socialCell);
}
function layerName(layer){
  return layer.label??(layer.kind==='text'?layer.text||'文字':layer.kind==='material'?layer.material:
    layer.kind==='player'?PLAYERS[layer.style]:layer.kind==='motif'?'版面装饰':
    ['artwork','component','palette'].includes(layer.kind)?layer.name??COMPONENTS[layer.component]??'CHROMA.':
    assets.get(layer.asset)?.name??'照片占位');
}
function blockName(block){
  const first=block.layers[0];
  return first.group===block.key?(first.blockName||(first.merged?'合并图层':'图层组')):layerName(first);
}
function pickStack(key){
  stopMask();
  selected=key;
  if(multiLayers){
    const layer=project.edit.layers.find(item=>item.id===key), group=layer?.group;
    const inGroup=[...pickedLayers].every(id=>project.edit.layers.some(item=>item.id===id&&item.group===group));
    if(group&&!inGroup)pickedLayers.clear();
    if(!group)for(const id of pickedLayers){
      if(project.edit.layers.some(item=>item.id===id&&item.group))pickedLayers.delete(id);
    }
    if(pickedLayers.has(key))pickedLayers.delete(key);
    else pickedLayers.add(key);
  }
  sync();queuePaint();
}
function stackAction(label,change){
  stopMask();
  action(label,change);
}
function renameStack(block){
  const current=blockName(block),body=el('div'),name=el('input');
  name.maxLength=64;name.value=current;
  field(body,'图层名称',name);
  const actions=dialogActions(),save=()=>{
    const value=name.value.trim();if(!value){notice('请输入图层名称。');return;}
    closeDialog();stackAction('重命名图层',()=>{
      for(const layer of block.layers){
        if(layer.group===block.key)layer.blockName=value;else layer.label=value;
      }
    });
  };
  actions.append(button('取消',closeDialog),button('保存名称',save,'button primary'));
  name.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();save();}};
  showDialog('重命名',body,actions);name.focus();name.select();
}
function installStackDrag(list,thumb,block,context){
  let skipClick=false;
  thumb.onclick=()=>{if(!skipClick)pickStack(block.key);};
  thumb.oncontextmenu=event=>event.preventDefault();
  thumb.onpointerdown=event=>{
    skipClick=false;
    if(event.button!==0||stackDrag||context.blocks.length<2||block.layers.some(layer=>layer.locked))return;
    event.stopPropagation();
    const target=project,scope=new Set(context.blocks.flatMap(item=>item.layers.map(layer=>layer.id)));
    const origin=project.edit.layers,before=copy(project.edit);
    let active=false,frame,x=event.clientX,y=event.clientY,destination;
    thumb.setPointerCapture(event.pointerId);
    const timer=setTimeout(()=>{
      active=true;skipClick=true;list.dataset.sorting='true';
      thumb.closest('.stack-row').classList.add('dragged');
      frame=requestAnimationFrame(tick);
    },event.pointerType==='mouse'?240:350);
    function tick(){
      const rect=list.getBoundingClientRect();
      if(y<rect.top+24)list.scrollTop-=9;
      else if(y>rect.bottom-24)list.scrollTop+=9;
      const row=document.elementFromPoint(x,y)?.closest('.stack-row');
      const key=context.child?row?.dataset.child:row?.dataset.block;
      if(key&&key!==destination&&context.blocks.some(item=>item.key===key)){
        destination=key;
        list.querySelector('.drop-target')?.classList.remove('drop-target');
        row.classList.toggle('drop-target',key!==block.key);
        target.edit.layers=replaceStack(origin,scope,moveStackTo(context.blocks,block.key,key).flatMap(item=>item.layers));
        queuePaint();
      }
      frame=requestAnimationFrame(tick);
    }
    function move(e){
      if(e.pointerId!==event.pointerId)return;
      x=e.clientX;y=e.clientY;
      if(!active&&Math.hypot(x-event.clientX,y-event.clientY)>12)finish(false);
    }
    function end(e){if(e.pointerId===event.pointerId)finish(e.type==='pointerup');}
    function finish(commit){
      clearTimeout(timer);cancelAnimationFrame(frame);
      thumb.onpointermove=thumb.onpointerup=thumb.onpointercancel=thumb.onlostpointercapture=null;
      list.removeAttribute('data-sorting');stackDrag=null;
      thumb.closest('.stack-row')?.classList.remove('dragged');
      list.querySelector('.drop-target')?.classList.remove('drop-target');
      if(!active||project!==target)return;
      if(!commit){target.edit.layers=origin;queuePaint();return;}
      record(before,'拖动排序');
    }
    stackDrag=()=>finish(false);
    thumb.onpointermove=move;thumb.onpointerup=thumb.onpointercancel=thumb.onlostpointercapture=end;
  };
}
function drawStackLayer(list,block,context,child=false){
  const layer=block.layers[0],group=layer.group===block.key, name=blockName(block);
  const row=el('div',undefined,'stack-row');
  row.dataset.block=layer.group??layer.id;if(child)row.dataset.child=layer.id;
  if(child)row.classList.add('stack-child');
  const thumb=el('canvas',undefined,'stack-thumb');thumb.width=thumb.height=84;
  thumb.setAttribute('aria-label','缩略图 · '+name);
  row.append(thumb);
  const selectLayer=choice(name,multiLayers?pickedLayers.has(block.key):selected===block.key,()=>pickStack(block.key));
  selectLayer.classList.add('stack-name');selectLayer.title=name;
  row.append(selectLayer);
  const hidden=block.layers.every(item=>item.hidden),locked=block.layers.some(item=>item.locked);
  row.classList.toggle('stack-hidden',hidden);
  if(group&&!layer.merged){
    const expanded=expandedGroups.has(block.key);
    const fold=button(expanded?'−':'+',()=>{if(expanded)expandedGroups.delete(block.key);else expandedGroups.add(block.key);sync();},'stack-icon');
    fold.setAttribute('aria-label',(expanded?'收起':'展开')+'图层组 '+name);
    fold.setAttribute('aria-expanded',String(expanded));
    row.append(fold);
  }
  const flag=button('',()=>stackAction('切换图层可见性',()=>{
    for(const item of block.layers)item.hidden=!hidden;
  }),'stack-icon');
  flag.innerHTML=icon('hold');
  if(hidden)flag.firstElementChild.insertAdjacentHTML('beforeend','<path d="m4 4 16 16"/>');
  flag.setAttribute('aria-label',(hidden?'显示':'隐藏')+' '+name);row.append(flag);
  const lock=button('',()=>stackAction('切换图层锁定',()=>{
    for(const item of block.layers)item.locked=!locked;
  }),'stack-icon');
  lock.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9" rx="2"/>'+
    (locked?'<path d="M9 11V7a3 3 0 0 1 6 0v4"/>':'<path d="M9 11V7a3 3 0 0 1 5.7-1.3"/>')+'</svg>';
  lock.setAttribute('aria-label',(locked?'解锁':'锁定')+' '+name);row.append(lock);
  list.append(row);
  const target=project;
  // Only the list's tiny raster previews use this path. The real canvas is independent.
  const paintThumbnail=()=>{
    if(project===target&&thumb.isConnected)drawLayerThumb(thumb,project.edit,assets,block.layers);
  };
  void Promise.all([creativeFonts,prepareStudioArt({layers:block.layers})]).then(paintThumbnail);
  requestAnimationFrame(paintThumbnail);
  installStackDrag(list,thumb,block,context);
  if(group&&!layer.merged&&expandedGroups.has(block.key)){
    const children=block.layers.map(item=>({key:item.id,layers:[item]}));
    for(const item of [...children].reverse())drawStackLayer(list,item,{blocks:children,child:true},true);
  }
}
function layerStackPanel(panel,edit){
  const heading=el('div',undefined,'stack-heading');
  heading.append(el('h2','图层'));
  const multiple=choice('多选',multiLayers,()=>{
    multiLayers=!multiLayers;pickedLayers.clear();
    if(multiLayers&&selected)pickedLayers.add(selected);
    sync();
  });
  heading.append(multiple);panel.append(heading);
  const blocks=stackBlocks(edit.layers,visibleLayer);
  if(!blocks.length)return null;
  if(!multiLayers&&!blocks.some(block=>block.key===selected)&&!edit.layers.some(layer=>visibleLayer(layer)&&
    layer.id===selected&&!layer.merged))selected=blocks.at(-1).key;
  const list=el('div',undefined,'layer-stack');
  list.setAttribute('aria-label','图层叠放顺序，顶层在前');panel.append(list);
  list.scrollTop=0;list.onscroll=()=>layerStackScroll=list.scrollTop;
  for(const block of [...blocks].reverse())drawStackLayer(list,block,{blocks});
  list.scrollTop=layerStackScroll;
  const keys=multiLayers?pickedLayers:new Set([selected]);
  const selectedBlocks=blocks.filter(block=>keys.has(block.key));
  const subLayer=edit.layers.find(layer=>visibleLayer(layer)&&layer.id===selected);
  const children=subLayer?.group&&!subLayer.merged&&keys.has(subLayer.id)?edit.layers.filter(layer=>layer.group===subLayer.group&&visibleLayer(layer)):null;
  const orderScope=children?children.map(layer=>({key:layer.id,layers:[layer]})):blocks;
  const targets=children?orderScope.filter(block=>keys.has(block.key)):selectedBlocks;
  const layers=targets.flatMap(block=>block.layers);
  if(!layers.length)return null;
  const group=targets.length===1&&!children&&layers[0].group;
  const setScope=new Set(orderScope.flatMap(block=>block.layers.map(layer=>layer.id)));
  const locked=layers.some(layer=>layer.locked);
  const command=(label,callback,disabled=false)=>{
    const node=button(label,callback,'choice');node.disabled=disabled;return node;
  };
  const order=controls(panel,...[['上移','up'],['下移','down'],['置顶','top'],['置底','bottom']].map(([label,direction])=>{
    const next=moveStack(orderScope,keys,direction);
    return command(label,()=>stackAction(label+'图层',e=>{
      e.layers=replaceStack(e.layers,setScope,next.flatMap(block=>block.layers));
    }),locked||next.every((block,index)=>block===orderScope[index]));
  }));
  order.classList.add('stack-tools');
  const single=targets.length===1;
  const plain=layers.every(layer=>!layer.merged);
  const mergeable=layers.every(layer=>!layer.merged||
    (layer.mergeOpacity??1)===1&&(layer.mergeBlend??'source-over')==='source-over');
  function combine(merged){
    const scope=new Set(blocks.flatMap(block=>block.layers.map(layer=>layer.id)));
    const id=crypto.randomUUID();
    const next=combineStack(blocks,keys,id,merged);
    stackAction(merged?'合并图层':'编组图层',e=>{
      e.layers=replaceStack(e.layers,scope,next);selected=id;multiLayers=false;pickedLayers.clear();
      if(!merged)expandedGroups.add(id);
    });
  }
  const mergeAllowed=selectedBlocks.length>=2||group&&!layers[0].merged;
  const contiguous=selectedBlocks.length<2||blocks.indexOf(selectedBlocks.at(-1))-blocks.indexOf(selectedBlocks[0])+1===selectedBlocks.length;
  const managing=controls(panel,
    command('重命名',()=>renameStack(targets[0]),!single||locked),
    command('复制',()=>stackAction('复制图层',e=>{
      const newGroups=new Map(),ids=layers.map(layer=>layer.id);
      const replicas=layers.map(layer=>{
        const source=copy(layer);source.id=crypto.randomUUID();
        source.x+=.035;source.y+=.035;
        if(children){delete source.group;delete source.blockName;}
        else if(layer.group){if(!newGroups.has(layer.group))newGroups.set(layer.group,crypto.randomUUID());source.group=newGroups.get(layer.group);}
        return source;
      });
      const last=e.layers.findLastIndex(layer=>ids.includes(layer.id)||children&&layer.group===subLayer.group);
      e.layers.splice(last+1,0,...replicas);selected=replicas.at(-1).group??replicas.at(-1).id;
      pickedLayers.clear();multiLayers=false;
    }),locked||edit.layers.length+layers.length>32),
    command('删除',()=>stackAction('删除图层',e=>{
      const discard=new Set(layers);e.layers=e.layers.filter(layer=>!discard.has(layer));
      selected=null;pickedLayers.clear();multiLayers=false;
    }),locked));
  managing.classList.add('stack-tools');
  if(multiLayers||group){
    const batch=controls(panel,
      command('锁定选中',()=>stackAction('锁定选中图层',()=>{for(const layer of layers)layer.locked=true;}),layers.every(layer=>layer.locked)),
      command('解锁选中',()=>stackAction('解锁选中图层',()=>{for(const layer of layers)layer.locked=false;}),!locked),
      command('隐藏选中',()=>stackAction('隐藏选中图层',()=>{for(const layer of layers)layer.hidden=true;}),layers.every(layer=>layer.hidden)),
      command('显示选中',()=>stackAction('显示选中图层',()=>{for(const layer of layers)layer.hidden=false;}),layers.every(layer=>!layer.hidden)));
    batch.classList.add('stack-tools');
    const combining=controls(panel,
      command('编组',()=>combine(false),locked||!plain||selectedBlocks.length<2),
      command('解除编组',()=>stackAction('解除编组',()=>{
        for(const layer of layers){delete layer.group;delete layer.blockName;}
        selected=layers.at(-1).id;multiLayers=false;pickedLayers.clear();
      }),locked||!plain||!group),
      command('合并选中',()=>{
        if(contiguous){combine(true);return;}
        const actions=dialogActions();
        actions.append(button('取消',closeDialog),button('确认合并',()=>{closeDialog();combine(true);},'button primary'));
        showDialog('合并图层',el('p','合并结果放在所选图层的最高位置，夹在中间的未选图层会留在下方。可撤销。'),actions);
      },locked||!mergeable||!mergeAllowed||layers.some(layer=>layer.hidden)));
    combining.classList.add('stack-tools');
    if(mergeAllowed&&!mergeable)panel.append(el('p','合并前，请将已有合并图层的整体透明度与混合模式恢复为默认。','stack-help'));
  }
  if(group&&!locked){
    const details=el('details');details.open=openLayerSections.has('整组变换');
    details.append(el('summary',layers[0].merged?'合并图层属性':'整组变换'));
    details.ontoggle=()=>{if(details.isConnected){if(details.open)openLayerSections.add('整组变换');else openLayerSections.delete('整组变换');}};
    panel.append(details);
    const [cx,cy]=stackCenter(layers),size=$('preview');
    const [w,h]=size.width>1?[size.width,size.height]:outputSize(project,assets);
    const center=(axis,value)=>{
      const point=stackCenter(layers),next=[...point];next[axis]=value;
      transformStack(layers,point,next,1,0,w,h);
    };
    slider(details,'整组水平位置',cx,-1,2,.01,value=>center(0,value));
    slider(details,'整组垂直位置',cy,-1,2,.01,value=>center(1,value));
    let scale=1,angle=0;
    slider(details,'整组缩放',scale,.25,2,.01,value=>{
      const point=stackCenter(layers);transformStack(layers,point,point,value/scale,0,w,h);scale=value;
    });
    slider(details,'整组旋转',angle,-180,180,1,value=>{
      const point=stackCenter(layers);transformStack(layers,point,point,1,(value-angle)*Math.PI/180,w,h);angle=value;
    });
    if(layers[0].merged){
      slider(details,'合并图层透明度',layers[0].mergeOpacity??1,0,1,.01,value=>{
        for(const layer of layers)layer.mergeOpacity=value;
      });
      field(details,'合并图层混合模式',select(layerBlendModes,layers[0].mergeBlend??'source-over')).onchange=event=>
        stackAction('合并图层混合模式',()=>{for(const layer of layers)layer.mergeBlend=event.target.value;});
    }
  }
  return layers.length===1&&!group&&!multiLayers?layers[0]:null;
}
function layersPanel(panel,edit){
  const more=(title,parent)=>{
    const details=el('details');details.open=openLayerSections.has(title);
    details.append(el('summary',title));parent.append(details);
    details.ontoggle=()=>{if(details.isConnected){if(details.open)openLayerSections.add(title);else openLayerSections.delete(title);}};
    return details;
  };
  controls(panel,button('添加照片',()=>choosePhotos(true),'button primary'),
    button('添加文字',()=>addLayer('text','文字')),button('音乐播放器',showPlayers),button('素材库',()=>library.showLibrary()));
  const layer=layerStackPanel(panel,edit);
  if(!layer||layer.locked)return;
  let actions=section(panel);
  if(!layer.kind){
    controls(actions,button('替换照片',()=>choosePhotos(false,layer.id)),
      choice('水平镜像图层',!!layer.flipX,()=>updateLayer('水平镜像图层',()=>layer.flipX=!layer.flipX)));
  }
  const form=actions;
  actions=more('高级参数',actions);
  field(actions,'混合模式',select(layerBlendModes,layer.blend)).onchange=e=>updateLayer('混合模式',()=>layer.blend=e.target.value);
  if(edit.grid?.mode==='independent'&&!layer.group)field(actions,'指定朋友圈格号',select([['','按图层位置'],
    ...Array.from({length:edit.grid.count},(_,i)=>[String(i+1),'第 '+(i+1)+' 格'])],layer.cell??'')).onchange=e=>
      updateLayer('指定朋友圈格号',()=>layer.cell=e.target.value);
  if(layer.kind==='palette')paletteControls(form,layer);
  if(layer.kind==='component'){
    const caption=el('input');caption.value=layer.caption??'';caption.maxLength=80;
    field(form,'组件文字',caption).onchange=()=>action('编辑组件文字',()=>layer.caption=caption.value);
    colorField(actions,'组件颜色',layer.ink,value=>action('组件颜色',()=>layer.ink=value));
    colorField(actions,'玻璃色调',layer.tint,value=>action('玻璃色调',()=>layer.tint=value));
    if(layer.component==='dotFree'){
      controls(form,button('在画布画圆点路径',()=>{
        maskLayer=layer.id;stage.classList.add('drawing-mask');sync();
      }));
      const trace=el('input');trace.placeholder='-0.4,0 0,-0.3 0.4,0';trace.value=layer.points?.map(point=>point.join(',')).join(' ')??'';
      field(actions,'路径坐标',trace).onchange=()=>{
        const points=trace.value.trim().split(/\s+/).slice(0,80).map(pair=>pair.split(',').map(Number))
          .filter(pair=>pair.length===2&&pair.every(Number.isFinite)).map(pair=>pair.map(value=>clamp(value,-.5,.5)));
        if(points.length>1)action('编辑圆点路径',()=>layer.points=points);
      };
    }
  }
  if(layer.kind&&layer.kind!=='text')controls(actions,choice('水平翻转组件',!!layer.flipX,()=>action('翻转组件',()=>layer.flipX=!layer.flipX)),
    choice('垂直翻转组件',!!layer.flipY,()=>action('翻转组件',()=>layer.flipY=!layer.flipY)));
  if(layer.kind==='player'){
    const player=layer.player;
    field(actions,'播放器样式',select(Object.entries(PLAYERS),layer.style)).onchange=e=>updateLayer('播放器样式',()=>{layer.style=e.target.value;layer.window=makePlayer(layer.style).window;});
    for(const [key,label] of [['title','歌曲名称'],['artist','歌手名称'],['elapsed','播放时间'],['duration','歌曲时长'],['album','专辑名称']]){
      const input=el('input');input.value=player[key]??'';input.maxLength=75;
      field(form,label,input).onchange=()=>updateLayer(label,()=>player[key]=input.value);
    }
    for(const [key,label] of [['ink','播放器文字颜色'],['background','播放器背景颜色']]){
      const input=el('input');input.type='color';input.value=player[key];
      field(actions,label,input).onchange=()=>updateLayer(label,()=>{player[key]=input.value;player[key==='ink'?'customInk':'customBackground']=true;});
    }
    colorField(actions,'播放器渐变颜色',player.gradient,value=>updateLayer('播放器渐变',()=>player.gradient=value));
    slider(actions,'播放器背景模糊',player.blur??.60,0,1,.01,value=>player.blur=value);
    slider(actions,'播放器文字大小',player.textScale??1,.60,1.5,.01,value=>player.textScale=value);
    controls(actions,choice('显示音量条',player.volume!==false,()=>action('音量条',()=>player.volume=player.volume===false)),
      choice('显示播放器控制键',player.controls!==false,()=>action('控制键',()=>player.controls=player.controls===false)),
      choice('显示暂停图标',player.paused===false,()=>action('播放状态',()=>player.paused=player.paused!==false)),
      button('收藏播放器',()=>collect('player',copy(layer),'播放器 · '+PLAYERS[layer.style])));
    slider(actions,'播放进度',player.progress,0,1,.01,value=>player.progress=value);
    field(form,'照片封面',select([['','原创默认纹样'],...[...assets].map(([id,photo])=>[id,photo.name])],layer.cover??'')).onchange=e=>
      updateLayer('更换播放器封面',()=>layer.cover=e.target.value);
    const cover=el('input');cover.type='file';cover.accept='image/*';
    field(form,'导入本地封面',cover).onchange=async()=>{
      const file=cover.files[0];
      if(!file||loading)return;
      if(project.assets.length>=12){notice('当前画布已达到 12 张照片的上限。');return;}
      const target=project;loading=true;
      try{
        const decoded={...await decodePhoto(file),name:file.name};
        if(project!==target)return;
        const id=crypto.randomUUID();assets.set(id,decoded);
        originalFiles.set(id,{id,file,name:file.name});target.assets.push(id);
        action('导入播放器封面',()=>layer.cover=id);
      }catch(error){report(error);}
      finally{loading=false;updates.whenIdle();}
    };
  }else if(layer.kind==='text'){
    const input=el('textarea');input.value=layer.text;input.maxLength=120;input.id='layer-text';
    field(form,'图层文字',input).onchange=()=>{
      const before=copy(edit);
      layer.text=input.value;
      record(before,'编辑文字',false);
      const row=panel.querySelector('.stack-row:has(.stack-name[aria-pressed=true])');
      if(row){
        row.querySelector('.stack-name').textContent=layerName(layer);
        drawLayerThumb(row.querySelector('canvas'),edit,assets,[layer]);
      }
    };
    field(actions,'字体',select(Object.keys(FONTS).map(name=>[name,name]),layer.font)).onchange=e=>
      updateLayer('选择字体',()=>layer.font=e.target.value);
    field(actions,'对齐',select([['left','左对齐'],['center','居中'],['right','右对齐']],layer.align)).onchange=e=>
      updateLayer('文字对齐',()=>layer.align=e.target.value);
    const ink=el('input');ink.type='color';ink.value=layer.ink;
    field(actions,'文字颜色',ink).onchange=()=>updateLayer('文字颜色',()=>layer.ink=ink.value);
    controls(actions,button('收藏字体搭配',()=>collect('typography',{kind:'text',font:layer.font,fontSize:layer.fontSize,
      tracking:layer.tracking,lineHeight:layer.lineHeight,ink:layer.ink,align:layer.align},'文字 · '+layer.font)));
    slider(actions,'文字大小',layer.fontSize,.06,.40,.01,value=>layer.fontSize=value);
    for(const [key,label,min,max,value] of [['stretchX','文字横向拉伸',.4,2,1],['stretchY','文字纵向拉伸',.4,2,1],
      ['tracking','字间距',-.06,.40,0],['lineHeight','行间距',.65,2,1.13],['skew','倾斜',-.7,.7,0],
      ['warp','弯曲',-.8,.8,0],['echo','文字重影',0,.25,0],['textStroke','文字描边',0,.13,0]])
      slider(actions,label,layer[key]??value,min,max,.01,next=>layer[key]=next);
    field(actions,'文字质地',select([['plain','纯色'],['metal','金属'],['scan','扫描纹理']],layer.finish??'plain')).onchange=e=>
      updateLayer('改变文字质地',()=>layer.finish=e.target.value);
    const outline=el('input');outline.type='color';outline.value=layer.strokeColor??'#f7f3ec';
    field(actions,'文字描边颜色',outline).onchange=()=>updateLayer('文字描边颜色',()=>layer.strokeColor=outline.value);
  }else if(!layer.kind||layer.kind==='material'){
    const materials=layer.kind==='material'?MATERIALS.slice(1):MATERIALS;
    field(actions,layer.kind==='material'?'素材':'照片装饰',select(materials.map(name=>[name,name]),layer.material??'无')).onchange=e=>
      updateLayer('选择材质',()=>layer.material=e.target.value);
  }
  if(layer.kind==='artwork'||layer.kind==='motif'){
    const replacer=select([['','选择其他素材'],...ARTWORK.map(item=>[item.id,item.name])],layer.artwork??'');
    field(actions,'替换装饰',replacer).onchange=()=>{
      const item=ARTWORK.find(entry=>entry.id===replacer.value);
      if(item)updateLayer('替换装饰',()=>Object.assign(layer,{kind:'artwork',artwork:item.id,name:item.name,window:[1,1]}));
    };
    const tint=el('input');tint.type='color';tint.value=layer.tint??'#a8a7b1';
    field(actions,'素材颜色',tint).onchange=()=>updateLayer('素材变色',()=>layer.tint=tint.value);
    if(layer.kind==='artwork'&&layer.tint)controls(actions,button('恢复原色',()=>updateLayer('恢复素材原色',()=>delete layer.tint)));
  }
  if(!layer.kind){
    if(layer.linked)controls(form,choice('随主照片联动',true,()=>action('解除照片联动',()=>{
      const source=primaryPhoto(edit,assets);
      layer.asset=[...assets].find(([,photo])=>photo===source)?.[0]??null;layer.linked=false;
    })));
    slider(actions,'照片模糊',layer.blur??0,0,1,.01,value=>layer.blur=value);
    slider(actions,'照片内部旋转',layer.innerAngle??0,-45,45,1,value=>layer.innerAngle=value);
    controls(form,button('创意效果',()=>choosePhotoEffects(layer)));
    borderControls(form,layer);
    field(actions,'遮罩',select([['rect','矩形'],['circle','圆形'],['ellipse','椭圆'],['heart','心形'],['star','星形'],
      ['geometric','不规则几何'],['wave','波浪'],['torn','撕纸边缘'],...(layer.mask?[['polygon','手绘']]:[]),
      ...(layer.maskAsset?[['raster','透明 PNG 蒙版']]:[])],layer.shape)).onchange=e=>
      updateLayer('图层遮罩',()=>layer.shape=e.target.value);
    controls(actions,button(maskLayer===layer.id?'取消绘制':'绘制自由遮罩',()=>{
      if(maskLayer){stopMask();sync();return;}
      maskLayer=layer.id;stage.classList.add('drawing-mask');
      sync();
    }));
    const maskFile=el('input');maskFile.type='file';maskFile.accept='image/png';maskFile.hidden=true;actions.append(maskFile);
    maskFile.onchange=()=>importMask(maskFile.files[0],layer);
    controls(actions,button('导入透明 PNG 蒙版',()=>maskFile.click()));
    slider(actions,'蒙版边缘羽化',layer.feather??0,0,.75,.01,value=>layer.feather=value);
    slider(actions,'照片圆角',layer.rounding??0,0,.26,.01,value=>layer.rounding=value);
    if(maskLayer===layer.id)actions.append(el('p','在照片上拖动，沿要保留的区域画一圈后松手。'));
    controls(actions,choice('垂直镜像图层',!!layer.flipY,()=>updateLayer('垂直镜像图层',()=>layer.flipY=!layer.flipY)));
    slider(actions,'居中裁剪',layer.crop,0,.95,.01,value=>layer.crop=value);
    slider(actions,'裁剪横向',layer.cropX??0,-1,1,.02,value=>layer.cropX=value);
    slider(actions,'裁剪纵向',layer.cropY??0,-1,1,.02,value=>layer.cropY=value);
    slider(actions,'描边粗细',layer.stroke??0,0,.12,.005,value=>layer.stroke=value);
    const outline=el('input');outline.type='color';outline.value=layer.strokeColor??'#f7f3ec';
    field(actions,'描边颜色',outline).onchange=()=>updateLayer('描边颜色',()=>layer.strokeColor=outline.value);
    slider(actions,'拍立得边框',layer.frame,0,.14,.005,value=>layer.frame=value);
  }
  slider(actions,'图层阴影',layer.shadow??0,0,.08,.005,value=>layer.shadow=value);
  for(const [key,label,min,max,increment] of [
    ['x','水平位置',-1,2,.01],['y','垂直位置',-1,2,.01],['scale','缩放',.08,2,.01],
    ['angle','旋转',-180,180,1],['opacity','透明度',0,1,.01]
  ])slider(actions,label,layer[key],min,max,increment,value=>layer[key]=value);
}
Promise.all(['Veil Sans','Veil Serif','Veil Mono'].map(font=>document.fonts.load('16px "'+font+'"')))
  .then(queuePaint).catch(()=>{});

const pointers=new Map();
let gesture;
function stagePoint(event){
  const rect=$('preview').getBoundingClientRect();
  return [(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height];
}
function measure(){
  const [a,b]=[...pointers.values()];
  if(!b)return null;
  return {distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),
    angle:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX),
    clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2};
}
function stopMask(){
  maskLayer=null;stage.classList.remove('drawing-mask');$('mask-guide').setAttribute('hidden','');
}
function drawMaskGuide(){
  const svg=$('mask-guide');
  const rect=stage.getBoundingClientRect();
  svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
  svg.firstElementChild.setAttribute('points',gesture.screen.map(([x,y])=>(x-rect.left)+','+(y-rect.top)).join(' '));
  svg.removeAttribute('hidden');
}
function addMaskPoint(event){
  const last=gesture.screen.at(-1);
  if(last&&Math.hypot(event.clientX-last[0],event.clientY-last[1])<3)return;
  if(gesture.points.length>=160){
    gesture.points=gesture.points.filter((_,i)=>!(i%2));
    gesture.screen=gesture.screen.filter((_,i)=>!(i%2));
  }
  const canvas=$('preview'),layer=gesture.layer;
  gesture.points.push(maskPoint(layer,assets.get(layer.asset),canvas.width,canvas.height,...stagePoint(event)));
  gesture.screen.push([event.clientX,event.clientY]);
  drawMaskGuide();
}
function setComparison(event){$('comparison').value=clamp(stagePoint(event)[0]*100,0,100);updateView();}
stage.onpointerdown=event=>{
  if(!project||loading||event.button!==0||pointers.size>=2||(maskLayer&&pointers.size))return;
  stage.setPointerCapture(event.pointerId);pointers.set(event.pointerId,event);
  if(pointers.size===2){
    $('snap-x').hidden=$('snap-y').hidden=true;
    const start=measure();
    if(gesture?.type==='group'){
      Object.assign(gesture,{type:'group-pinch',start,startPoint:stagePoint(start),initial:copy(gesture.layers)});
    }else if(gesture?.type==='layer'){
      const g=gesture;
      Object.assign(g,{type:'layer-pinch',start,startPoint:stagePoint(start),initialX:g.layer.x,
        initialY:g.layer.y,initialScale:g.layer.scale,initialAngle:g.layer.angle});
    }else gesture={type:'pinch',start,zoom:view.zoom,x:view.x,y:view.y};
    return;
  }
  if(pointers.size!==1)return;
  if(maskLayer){
    const layer=project.edit.layers.find(item=>item.id===maskLayer&&!item.locked);
    if(layer){gesture={type:'mask',layer,points:[],screen:[]};addMaskPoint(event);return;}
    stopMask();
  }
  if(view.compare){gesture={type:'compare'};setComparison(event);return;}
  const [x,y]=stagePoint(event);
  if(!isPhoto()&&x>=0&&x<=1&&y>=0&&y<=1){
    const canvas=$('preview'),edit=project.edit;
    const hit=[...edit.layers].reverse().find(layer=>{
      if(layer.hidden||isolatedSocialCell(edit)&&layer.cell!==String(socialCell))return false;
      const [px,py]=layerCoordinates(layer,assets.get(layer.asset),canvas.width,canvas.height,x,y);
      if(layer.kind==='component'&&['frames','frame','lights','viewfinder','flourish','dotHeart','dotCurve','dotCircle'].includes(layer.component)){
        if(!pointers.size||selected===layer.id)return Math.abs(px)<=.5&&Math.abs(py)<=.5;
        return Math.max(Math.abs(px),Math.abs(py))>.40&&Math.abs(px)<=.5&&Math.abs(py)<=.5;
      }
      if(layer.shape==='ellipse')return px*px+py*py<=.25;
      if(layer.shape==='polygon'&&layer.mask)return polygonContains(layer.mask,px,py);
      return Math.abs(px)<=.5&&Math.abs(py)<=.5;
    });
    if(hit){
      const group=hit.group&&(hit.merged||selected===hit.group||!expandedGroups.has(hit.group));
      const members=group?edit.layers.filter(layer=>layer.group===hit.group&&visibleLayer(layer)):[];
      selected=group?hit.group:hit.id;multiLayers=false;pickedLayers.clear();queuePaint();
      if(group&&members.every(layer=>!layer.locked)){
        gesture={type:'group',layers:members,initial:copy(members),before:copy(edit),startPoint:[x,y]};
        return;
      }
      if(group)return;
      if(!hit.locked){gesture={type:'layer',layer:hit,before:copy(edit),x,y,initialX:hit.x,initialY:hit.y};return;}
    }
  }
  if(view.zoom>1)gesture={type:'pan',pointerX:event.clientX,pointerY:event.clientY,x:view.x,y:view.y};
};
stage.onpointermove=event=>{
  if(!gesture||!pointers.has(event.pointerId))return;
  pointers.set(event.pointerId,event);
  const g=gesture;
  if(g.type==='mask'&&maskLayer)addMaskPoint(event);
  if(g.type==='compare')setComparison(event);
  if(g.type==='group'||g.type==='group-pinch'){
    const pinch=g.type==='group-pinch',point=pinch?measure():event;
    if(!point)return;
    const canvas=$('preview');
    const factor=pinch?clamp(point.distance/Math.max(1,g.start.distance),.15,5):1;
    const angle=pinch?point.angle-g.start.angle:0;
    const layers=transformStack(copy(g.initial),g.startPoint,stagePoint(point),factor,angle,canvas.width,canvas.height);
    layers.forEach((layer,index)=>Object.assign(g.layers[index],layer));
    queuePaint();
  }
  if(g.type==='layer'){
    const [x,y]=stagePoint(event);
    const proposed=[clamp(g.initialX+x-g.x,-1,2),clamp(g.initialY+y-g.y,-1,2)];
    if(project.edit.snap===false){
      [g.layer.x,g.layer.y]=proposed;
    }else{
      const canvas=$('preview'),bounds=canvas.getBoundingClientRect();
      const [horizontal,vertical]=snapLayer(g.layer,project.edit.layers,assets,canvas.width,canvas.height,
        ...proposed,6/bounds.width,6/bounds.height);
      g.layer.x=horizontal.position;g.layer.y=vertical.position;
      showSnapGuides(horizontal.guide,vertical.guide,bounds);
    }
    queuePaint();
  }
  if(g.type==='layer-pinch'){
    const m=measure();if(!m)return;
    const canvas=$('preview'),[x,y]=stagePoint(m),scale=clamp(g.initialScale*m.distance/Math.max(1,g.start.distance),.08,2);
    const factor=scale/g.initialScale,rotation=m.angle-g.start.angle;
    const dx=(g.initialX-g.startPoint[0])*canvas.width,dy=(g.initialY-g.startPoint[1])*canvas.height;
    g.layer.x=clamp(x+factor*(dx*Math.cos(rotation)-dy*Math.sin(rotation))/canvas.width,-1,2);
    g.layer.y=clamp(y+factor*(dx*Math.sin(rotation)+dy*Math.cos(rotation))/canvas.height,-1,2);
    g.layer.angle=((g.initialAngle+rotation*180/Math.PI+540)%360)-180;
    g.layer.scale=scale;queuePaint();
  }
  if(g.type==='pinch'){
    const m=measure();if(!m)return;
    const rect=stage.getBoundingClientRect();
    view.zoom=clamp(g.zoom*m.distance/Math.max(1,g.start.distance),1,6);
    const factor=view.zoom/g.zoom;
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    view.x=view.zoom===1?0:m.clientX-cx-(g.start.clientX-cx-g.x)*factor;
    view.y=view.zoom===1?0:m.clientY-cy-(g.start.clientY-cy-g.y)*factor;
    updateView();
  }
  if(g.type==='pan'){
    view.x=g.x+event.clientX-g.pointerX;view.y=g.y+event.clientY-g.pointerY;updateView();
  }
};
function showSnapGuides(x,y,bounds){
  const rect=stage.getBoundingClientRect();
  const lines=[$('snap-x'),$('snap-y')];
  for(const [axis,value] of [x,y].entries()){
    const line=lines[axis];
    line.hidden=value===null;
    if(value===null)continue;
    line.style.left=(bounds.left-rect.left+(axis?0:value*bounds.width))+'px';
    line.style.top=(bounds.top-rect.top+(axis?value*bounds.height:0))+'px';
    line.style.width=axis?bounds.width+'px':'1px';
    line.style.height=axis?'1px':bounds.height+'px';
  }
}
function releasePointer(event){
  if(!pointers.delete(event.pointerId))return;
  const g=gesture;gesture=null;
  $('snap-x').hidden=$('snap-y').hidden=true;
  if(g?.type==='group'||g?.type==='group-pinch'){
    record(g.before,g.type==='group'?'移动整组':'缩放及旋转整组');
  }else if(g?.type==='layer'||g?.type==='layer-pinch'){
    record(g.before,g.type==='layer'?'移动图层':'缩放及旋转图层',false);
    sync();
  }else if(!isPhoto()&&project&&event.type==='pointerup'&&!pointers.size){sync();}
  if(g?.type==='mask'&&maskLayer){
    stopMask();
    if(event.type==='pointerup'&&g.layer.kind==='component'&&g.layer.component==='dotFree'&&g.points.length>=2){
      const stride=Math.max(1,Math.ceil(g.points.length/80));
      action('绘制圆点轨迹',()=>g.layer.points=g.points.filter((_,index)=>index%stride===0));
    }else if(event.type==='pointerup'&&validMask(g.points)){
      action('绘制手绘遮罩',()=>{g.layer.shape='polygon';g.layer.mask=g.points;});
    }else{
      sync();
      if(event.type==='pointerup')notice('请围绕要保留的区域绘制更完整的轮廓。');
    }
  }
}
stage.onpointerup=releasePointer;stage.onpointercancel=releasePointer;stage.onlostpointercapture=releasePointer;

$('export').onclick=()=>{
  if(loading||!project)return;
  const target=project;
  const [w,h]=outputSize(project,assets);
  const body=el('div');
  body.append(el('p','当前输出尺寸 '+w+' × '+h+' px'));
  const format=field(body,'格式',select([['image/jpeg','JPEG'],['image/png','PNG']],'image/jpeg'));
  const size=field(body,'尺寸',select([['original',isPhoto()?'原像素尺寸':'默认画布尺寸'],['custom','自定义长边']],'original'));
  const edge=field(body,'长边（像素）',number(Math.max(w,h),1,16384));
  edge.parentElement.hidden=true;
  const quality=field(body,'JPEG 质量',number(95,1,100));
  const keep=el('input');keep.type='checkbox';field(body,'保留基本拍摄信息',keep);
  keep.parentElement.hidden=!isPhoto();
  body.append(el('p','默认移除拍摄元数据。仅 JPEG 可选择保留机型、镜头及焦距，始终移除地理位置。'));
  size.onchange=()=>edge.parentElement.hidden=size.value==='original';
  format.onchange=()=>{
    quality.parentElement.hidden=format.value!=='image/jpeg';
    keep.parentElement.hidden=!isPhoto()||format.value!=='image/jpeg';
  };
  const actions=dialogActions();
  const render=button('生成图片',async()=>{
    const length=Number(edge.value);
    if(size.value==='custom'&&(!Number.isInteger(length)||length<1||length>16384)){notice('请输入 1 到 16384 的整数像素值。');return;}
    const factor=size.value==='original'?1:length/Math.max(w,h);
    const width=Math.max(1,Math.round(w*factor)),height=Math.max(1,Math.round(h*factor));
    if(width*height>40_000_000||Math.max(width,height)>16384){notice('请求超出当前版本的 4000 万像素或边长限制。');return;}
    const type=format.value;
    const rate=Number(quality.value);
    if(type==='image/jpeg'&&(!Number.isInteger(rate)||rate<1||rate>100)){notice('JPEG 质量应为 1 至 100 的整数。');return;}
    render.disabled=true;render.textContent='正在生成…';
    const canvas=el('canvas');
    try{
      if(isPhoto()&&target.edit.portrait?.style&&target.edit.portrait.style!=='关闭'){
        await ensurePortrait();
        if(project!==target||!$('dialog').open)return;
      }
      if(target.type==='collage')await Promise.all([creativeFonts,prepareStudioArt(target.edit)]);
      renderTo(canvas,target,assets,width,height,{exporting:true,opaque:type==='image/jpeg'});
      if(target.type==='photo')releaseRenderer();
      let blob=await encodeCanvas(canvas,type,rate/100);
      if(type==='image/jpeg'&&keep.checked&&target.type==='photo')blob=attachCaptureMetadata(blob,assets.get(target.asset).metadata);
      if(!$('dialog').open||project!==target)return;
      const filename='VEIL-'+new Date().toISOString().replace(/[:.]/g,'-')+(type==='image/png'?'.png':'.jpg');
      const file=new File([blob],filename,{type});
      const done=dialogActions();
      done.append(button('关闭',closeDialog),button('下载图片',()=>{
        const url=URL.createObjectURL(file),link=el('a');link.href=url;link.download=file.name;
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      },'button primary'));
      if(navigator.canShare?.({files:[file]}))done.append(button('系统分享',async()=>{
        try{await navigator.share({files:[file]});}catch(error){if(error.name!=='AbortError')report(error);}
      }));
      showDialog('图片已生成',el('p',width+' × '+height+' px · '+(type==='image/png'?'PNG':'JPEG')+' · '+(blob.size/1024).toFixed(0)+' KB'),done);
    }catch(error){report(error);}
    finally{canvas.width=1;canvas.height=1;releaseRenderer();render.disabled=false;render.textContent='生成图片';}
  },'button primary');
  actions.append(button('取消',closeDialog),render);
  showDialog('导出图片',body,actions);
};

const appVersion=document.querySelector('meta[name=veil-release]').content;
let offlineStatus='正在准备离线缓存';
$('settings').onclick=()=>{
  const body=el('div'),actions=dialogActions();
  const status=el('p','VÉIL. V'+appVersion+' · '+offlineStatus);
  const theme=field(body,'界面外观',select([['auto','跟随系统'],['light','浅色'],['dark','深色']],document.documentElement.dataset.theme??'auto'));
  theme.onchange=()=>{selectTheme(theme.value);writeSetting('studio-theme',theme.value).catch(report);};
  status.id='offline-status';status.setAttribute('role','status');
  body.append(status);
  controls(body,button('检查更新',()=>void updates.check(true)));
  body.append(el('p','照片、编辑参数以及草稿均留在此浏览器中。使用本地可读取的相册照片进行离线编辑。'));
  body.append(el('p','iPhone 可在 Safari 的分享菜单选择「添加到主屏幕」。请在主屏幕版本中确认离线缓存已就绪。'));
  if(navigator.storage?.persist)controls(body,button('申请持久存储',async()=>{
    try{notice(await navigator.storage.persist()?'已获得持久存储。':'浏览器未授予持久存储。');}catch(error){report(error);}
  }));
  const calibration=el('details');
  calibration.append(el('summary','高级校准设置'));
  controls(calibration,button('导入核验校准库',()=>{$('catalog-picker').value='';$('catalog-picker').click();}));
  calibration.append(el('p',catalog.length?'本机校准库有 '+catalog.length+' 份档案。身份和原片指纹完全匹配后可一键校正。':'当前未内置通过实机验证的 iPhone 镜头档案。'));
  body.append(calibration);
  actions.append(button('关闭',closeDialog));
  showDialog('设置',body,actions);
};
$('catalog-picker').onchange=async()=>{
  const file=$('catalog-picker').files[0];
  if(!file)return;
  try{
    if(file.size>512*1024)throw new Error('校准库不得超过 512 KB。');
    const next=validateCatalog(JSON.parse(await file.text()));
    await writeSetting('calibration-catalog',next);
    catalog=next;
    notice('本机校准库已保存，下次导入照片时自动核对。');
  }catch(error){report(error);}
};
const updates=watchUpdates(appVersion,
  ()=>!project&&!loading&&!pickerPending&&!$('dialog').open&&!$('camera-dialog').open,
  status=>{
    offlineStatus=status;
    if($('offline-status'))$('offline-status').textContent='VÉIL. V'+appVersion+' · '+status;
  });
for(const id of ['dialog','camera-dialog'])$(id).addEventListener('close',()=>updates.whenIdle());
const catalogReady=readSetting('calibration-catalog').then(value=>{catalog=value??[];}).catch(()=>{});
readSetting('creative-favorites').then(value=>{templateFavorites=value??[];}).catch(()=>{});
readSetting('creative-recent').then(value=>{templateRecent=value??[];}).catch(()=>{});
readSetting('creative-templates').then(value=>{savedTemplates=value??[];}).catch(()=>{});
readSetting('presets').then(value=>{presets=value??[];}).catch(()=>{});
$('creative-aesthetics').onclick=()=>showAesthetics();
readSetting('studio-theme').then(value=>selectTheme(value??'auto')).catch(()=>{});
onStudioArtLoaded(queuePaint);
showHome();
homeInspiration();
