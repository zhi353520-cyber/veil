import {makeLayer} from './model.mjs';
import {makeExtraLayer} from './collage.mjs';

export const PLAYERS = {
  modern:'现代播放器', pocket:'复古随身播放器', cd:'CD 唱片', vinyl:'黑胶唱片',
  glass:'透明悬浮播放器', minimal:'极简音乐卡片', mp3:'复古 MP3'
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
}));

const SLOTS={
  'off-center':[[.39,.45,.68,-3,3,4],[.77,.73,.31,8,4,5]],
  pair:[[.66,.36,.56,3,4,5],[.35,.69,.49,-7,3,4]],
  scattered:[[.30,.34,.39,-12,1,1],[.69,.50,.51,9,4,5],[.33,.73,.34,4,4,3]],
  strips:[[.5,.29,.82,-2,16,7],[.48,.56,.76,2,16,8],[.58,.75,.51,-1,16,8]],
  windows:[[.40,.38,.55,-3,4,3],[.63,.60,.62,5,4,3],[.33,.74,.29,-4,1,1]],
  cover:[[.50,.48,.75,0,4,5]],
  diptych:[[.27,.46,.43,0,3,4],[.73,.52,.39,0,3,4]],
  floating:[[.46,.42,.65,-5,3,4],[.76,.72,.33,12,1,1]],
  contact:[[.24,.34,.33,0,1,1],[.59,.34,.33,0,1,1],[.38,.67,.33,0,1,1],[.73,.67,.33,0,1,1]],
  music:[[.51,.41,.55,-8,1,1]],
  cinema:[[.5,.46,.94,0,21,9]],
  grid:Array.from({length:9},(_,i)=>[(i%3+.5)/3,(Math.floor(i/3)+.5)/3,.315,0,1,1])
};
const framing={xerox:'撕纸',disc:'透明玻璃',tape:'胶带',film:'胶片边框',lace:'边框',interface:'边框'};

export function makePlayer(style='modern'){
  return {...makeExtraLayer('player',''),style,scale:.73,window:[1.5,1],
    player:{title:'Untitled track',artist:'Artist',progress:.36,duration:'3:48',ink:'#262930',background:'#e2e2e4'}};
}

export function designCollage(edit,family,design){
  const old=edit.layers.filter(layer=>!layer.templatePart || (!layer.kind&&layer.asset) || layer.locked);
  const slots=SLOTS[design.structure];
  const candidates=old.filter(layer=>!layer.kind&&layer.asset&&!layer.locked);
  const used=new Set(candidates.slice(0,slots.length).map(layer=>layer.id));
  const photos=slots.map(([x,y,scale,angle,w,h],index)=>({
    ...(candidates[index]??makeLayer(null,index)),x,y,scale,angle,window:[w,h],placeholder:true,templatePart:true,
    material:framing[family.motif]??'无',frame:family.motif==='tape'?.036:0,
    shape:family.motif==='xerox'?'torn':family.motif==='pearl'&&index===1?'ellipse':'rect'
  }));
  if(old.length-used.size+photos.length+4>32)return false;
  edit.bg=family.bg;
  edit.template=design.id;
  const art={...makeExtraLayer('motif',''),motif:family.motif,ink:family.ink,tint:family.accent,
    scale:.97,window:[1,1],variant:design.id.endsWith('-2')?1:0,templatePart:true};
  const lead={...makeExtraLayer('text',family.label),ink:family.ink,font:'杂志衬线',fontSize:.16,scale:.84,
    x:design.structure==='off-center'?.45:.50,y:.10,templatePart:true,align:design.structure==='off-center'?'left':'center'};
  const caption={...makeExtraLayer('text',design.title),ink:family.ink,font:'简洁无衬线',fontSize:.10,
    scale:.64,x:.50,y:.90,tracking:.07,templatePart:true};
  const additions=[lead,caption];
  if(family.id==='playing'){
    const player=makePlayer(design.structure==='music'?'vinyl':'glass');
    additions.unshift({...player,scale:.78,y:.71,templatePart:true});
  }
  if(design.structure==='grid'){
    edit.ratio='1:1';
    edit.grid={count:9,mode:'continuous'};
    additions.length=0;
  }
  edit.layers=[art,...photos,...additions,...old.filter(layer=>!used.has(layer.id))];
  return true;
}

export function customTemplate(edit){
  const template=structuredClone(edit);
  delete template.template;
  for(const layer of template.layers){
    delete layer.asset;
    delete layer.cover;
    layer.locked=false;
    if(!layer.kind)layer.placeholder=true;
  }
  return template;
}

export function applyCustomTemplate(edit,template){
  const photos=edit.layers.filter(layer=>!layer.kind&&layer.asset&&!layer.locked);
  const preserved=edit.layers.filter(layer=>!layer.templatePart || layer.locked || (!layer.kind&&layer.asset));
  const used=new Set();
  let index=0;
  const layers=template.layers.map(restored=>{
    const layer={...structuredClone(restored),id:crypto.randomUUID(),templatePart:true};
    if(!layer.kind && photos[index]){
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
