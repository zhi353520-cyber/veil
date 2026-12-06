import {STUDIO_FAMILIES,STUDIO_SCENES,COMPONENTS} from './studio-scenes.mjs';
import {ARTWORK} from './artwork.mjs';
import {SCENES} from './creative-scenes.mjs';
import {makeLayer} from './model.mjs';
import {makeExtraLayer} from './collage.mjs';

export const PLAYERS = {
  modern:'现代播放器', pocket:'复古随身播放器', cd:'CD 唱片', vinyl:'黑胶唱片',
  glass:'透明悬浮播放器', minimal:'极简音乐卡片', mp3:'复古 MP3',
  native:'Native Now Playing',adaptive:'Adaptive Music',floating:'Floating Glass',mini:'Mini Player',
  lock:'Lock Screen',album:'Album Poster',editorial:'Editorial Music',digital:'Digital Music'
};

// Each editorial preset pairs two different compositions and a distinct decorative treatment.
export const FAMILIES = [
  ['swag','SWAG','#18191b','#ebedf2','#aeb4c1','chrome','off-center','pair','夜幕银饰','斑马剪报'],
  ['grunge','GRUNGE','#d5d1c7','#252123','#96756d','xerox','scattered','strips','复印拼贴','撕裂版面'],
  ['y2k','Y2K','#dce3e8','#28283d','#aca8d8','disc','windows','cover','桌面窗口','光盘封面'],
  ['angelcore','ANGELCORE','#eee8e3','#68565c','#d6bdba','botanical','cover','diptych','羽翼来信','百合对页'],
  ['ethereal','ETHEREAL','#e2e0e6','#554f68','#a49bb8','pearl','floating','cover','珠光花瓣','雾中肖像'],
  ['archive','SOFT ARCHIVE','#e8dddb','#654f57','#b59098','lace','pair','scattered','纸盒来信','蕾丝散页'],
  ['editorial','EDITORIAL','#e9e5dc','#2d2a27','#957f70','folio','off-center','diptych','偏轴封面','杂志对页'],
  ['dump','PHOTO DUMP','#dedacf','#554d40','#b69965','tape','scattered','contact','口袋碎片','接触印样'],
  ['playing','NOW PLAYING','#d4d7da','#292e36','#9c87a3','record','music','floating','午夜唱片','透明曲单'],
  ['diary','DIGITAL DIARY','#dce3d8','#3b4a3b','#8a9c88','timestamp','windows','pair','数字日记','日期剪贴'],
  ['cyber','CYBER WINDOW','#292b38','#eef0ff','#807eb9','interface','windows','strips','对话窗口','多屏浏览'],
  ['cinema','CINEMA','#242120','#f2ebe0','#d9a584','film','strips','cinema','胶片分镜','宽银幕字幕'],
  ['minimal','MINIMAL','#eeeae4','#36302e','#b2a299','line','cover','off-center','静物一页','留白一角'],
  ['social','SOCIAL GRID','#e2dfda','#4e463f','#a88d78','folio','grid','contact','连续九格','主题印样']
].map(([id,label,bg,ink,accent,motif,first,second,title1,title2])=>({
  id,label,bg,ink,accent,motif,designs:[{id:id+'-1',structure:first,title:title1},{id:id+'-2',structure:second,title:title2}]
})).concat(STUDIO_FAMILIES);

export function makePlayer(style='modern'){
  const window=style==='mini'||style==='floating'?[2.65,1]:['native','lock','adaptive','album','editorial','digital'].includes(style)?[4,5]:[1.5,1];
  return {...makeExtraLayer('player',''),style,scale:.83,window,
    player:{title:'Silver Hours',artist:'VÉIL. Studio',elapsed:'1:22',progress:.36,duration:'3:48',ink:'#262930',background:'#e2e2e4'}};
}

export function designCollage(edit,family,design,{preview=false}={}){
  const recipe=STUDIO_SCENES[design.id]??SCENES[design.id];
  if(!recipe||!family.designs.some(item=>item.id===design.id))return false;
  const [ratio,bg,specs]=recipe;
  const old=edit.layers.filter(layer=>layer.group || !layer.templatePart || (!layer.kind&&layer.asset) || layer.locked);
  const candidates=old.filter(layer=>!layer.kind&&layer.asset&&!layer.locked&&!layer.group);
  const used=new Set();
  let photoIndex=0;
  const layers=specs.map(spec=>{
    const {type,size,sample,player,...props}=spec;
    let layer;
    if(type==='photo'){
      const current=spec.linked?null:candidates[photoIndex];
      layer=current??makeLayer(null,photoIndex);
      if(current)used.add(current.id);
      if(!spec.linked)photoIndex++;
      layer={...layer,placeholder:true,shape:'rect',material:'无',frame:0,mask:null};
      if(preview)layer.asset=sample;
    }else if(type==='player'){
      layer=makePlayer(player);
      if(preview)layer.cover=sample;
    }else{
      layer=makeExtraLayer(type,spec.text??'');
      if(type==='artwork')layer.name=ARTWORK.find(item=>item.id===spec.artwork)?.name??'装饰素材';
      if(type==='component')layer.name=COMPONENTS[spec.component]??'设计组件';
    }
    return {...layer,...props,scale:size,templatePart:true};
  });
  const remaining=old.filter(layer=>!used.has(layer.id));
  if(layers.length+remaining.length>32)return false;
  edit.bg=bg;edit.ratio=ratio;edit.template=design.id;
  delete edit.background;
  if(design.id==='ins-palette')edit.background={mode:'auto',soft:true};
  if(design.id==='sense-social')edit.grid={count:9,mode:'continuous'};
  if(family.id==='social')edit.grid={count:9,mode:design.id==='social-1'?'continuous':'independent'};
  edit.layers=[...layers,...remaining];
  return true;
}

export function customTemplate(edit){
  const template=structuredClone(edit);
  delete template.template;
  for(const layer of template.layers){
    delete layer.asset;
    delete layer.cover;
    delete layer.maskAsset;
    if(layer.effect)delete layer.effect.secondary;
    layer.locked=false;
    if(!layer.kind)layer.placeholder=true;
  }
  return template;
}

export function applyCustomTemplate(edit,template){
  const photos=edit.layers.filter(layer=>!layer.kind&&layer.asset&&!layer.locked&&!layer.group);
  const preserved=edit.layers.filter(layer=>layer.group || !layer.templatePart || layer.locked || (!layer.kind&&layer.asset));
  const used=new Set();
  let index=0;
  const groups=new Map();
  const layers=template.layers.map(restored=>{
    const layer={...structuredClone(restored),id:crypto.randomUUID(),templatePart:true};
    if(layer.group){
      if(!groups.has(layer.group))groups.set(layer.group,crypto.randomUUID());
      layer.group=groups.get(layer.group);
    }
    if(!layer.kind && !layer.linked && photos[index]){
      layer.asset=photos[index].asset;
      used.add(photos[index++].id);
    }
    return layer;
  });
  const remaining=preserved.filter(layer=>!used.has(layer.id));
  if(remaining.length+layers.length>32)return false;
  Object.assign(edit,structuredClone(template),{layers:[...layers,...remaining]});
  return true;
}

const GRID_SHAPES={1:[1,1],2:[2,1],3:[3,1],4:[2,2],6:[3,2],9:[3,3]};
export function gridPlan(count,edge){
  const [cols,rows]=GRID_SHAPES[count]??GRID_SHAPES[1];
  return {width:cols*edge,height:rows*edge,regions:Array.from({length:cols*rows},(_,i)=>({
    index:i+1,x:i%cols*edge,y:Math.floor(i/cols)*edge,width:edge,height:edge
  }))};
}

export function independentCell(edit,index,count){
  return {...edit,layers:edit.layers.filter(layer=>{
    if(layer.cell)return Number(layer.cell)===index;
    if(layer.kind==='motif')return true;
    const [cols,rows]=GRID_SHAPES[count];
    const position=Math.max(0,Math.min(cols-1,Math.floor(layer.x*cols)))+cols*Math.max(0,Math.min(rows-1,Math.floor(layer.y*rows)));
    return position+1===index;
  }).map(layer=>{
    const [cols,rows]=GRID_SHAPES[count];
    if(layer.kind==='motif'||layer.cell)return layer;
    return {...layer,x:layer.x*cols-(index-1)%cols,y:layer.y*rows-Math.floor((index-1)/cols),
      scale:Math.min(1.35,layer.scale*Math.min(rows,cols))};
  })};
}

export function primaryPhoto(edit,assets){
  const layers=edit.layers.filter(layer=>!layer.kind&&layer.asset&&assets.has(layer.asset));
  return assets.get((layers.find(layer=>!layer.linked)??layers[0])?.asset)??assets.get(edit.layers.find(layer=>layer.cover)?.cover);
}
