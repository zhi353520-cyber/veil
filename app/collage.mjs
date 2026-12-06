import {clamp} from './model.mjs';

export const FONTS = {
  '简洁无衬线': 'Veil Sans, PingFang SC, -apple-system, sans-serif',
  '杂志衬线': 'Veil Serif, Songti SC, Georgia, serif',
  '等宽': 'Veil Mono, ui-monospace, monospace',
  '哥特': 'Veil Gothic, Songti SC, Georgia, serif',
  '手写': 'Veil Script, Kaiti SC, cursive',
  '复古数码': 'Veil Mono, PingFang SC, ui-monospace, monospace'
};
export const MATERIALS = ['无', '撕纸', '胶带', '边框', '透明玻璃', '胶片边框'];

export const COLLAGE_TEMPLATES = {
  '清新精致': {bg:'#f0f2ea', scale:.69, angle:3, material:'无', positions:[[.47,.35],[.53,.68],[.46,.88]]},
  '极简杂志': {bg:'#eae8e3', scale:.67, angle:0, material:'无', positions:[[.38,.35],[.65,.67],[.38,.85]]},
  '时尚编辑': {bg:'#e9e9e6', scale:.78, angle:0, material:'边框', positions:[[.42,.31],[.67,.63],[.36,.83]]},
  '法式浪漫': {bg:'#ebdede', scale:.63, angle:7, material:'撕纸', positions:[[.43,.35],[.61,.65],[.41,.85]]},
  '银色透明玻璃': {bg:'#dce4ef', scale:.69, angle:3, material:'透明玻璃', positions:[[.44,.32],[.55,.67],[.43,.87]]},
  '黑白艺术': {bg:'#262a30', scale:.66, angle:0, material:'边框', positions:[[.46,.31],[.58,.65],[.43,.84]]},
  '拍立得': {bg:'#dce0ea', scale:.57, angle:8, frame:.055, material:'无', positions:[[.42,.36],[.60,.65],[.42,.85]]},
  '复古胶片': {bg:'#bdb2a1', scale:.62, angle:5, material:'胶带', positions:[[.42,.32],[.56,.64],[.48,.86]]},
  'Y2K': {bg:'#e0d7f2', scale:.69, angle:11, material:'透明玻璃', positions:[[.43,.32],[.63,.65],[.41,.86]]}
};

export function applyTemplate(edit, name) {
  const style = COLLAGE_TEMPLATES[name];
  edit.bg = style.bg;
  edit.template = name;
  const photos = edit.layers.filter(layer => !layer.kind);
  const portrait = edit.ratio === '9:16' ||
    (edit.ratio === '自定义' && edit.customWidth / edit.customHeight < .7);
  photos.forEach((layer, i) => {
    if (layer.locked||layer.group) return;
    const count = photos.length;
    const scale = count > 3 ? Math.min(style.scale, .78 / Math.ceil(Math.sqrt(count)/2 + 1)) : style.scale;
    let x = .5, y = .5;
    if (count > 1 && count <= 3) {
      [x, y] = style.positions[i];
      if (count === 2 && !portrait) y = .5 + (y-.5)*.65;
    } else if (count > 3) {
      const cols = Math.ceil(Math.sqrt(count * (portrait ? .66 : 1)));
      const rows = Math.ceil(count / cols);
      x = (i % cols + .5) / cols; y = (Math.floor(i / cols) + .5) / rows;
    }
    Object.assign(layer, {x, y, scale, angle:i%2?-style.angle:style.angle, frame:style.frame??0, material:style.material});
  });
}

export function makeExtraLayer(kind, value) {
  return {id:crypto.randomUUID(), kind, x:.5, y:.5, scale:.58, angle:0, opacity:1,
    frame:0, crop:0, shape:'rect', blend:'source-over', locked:false,
    ...(kind==='text'?{text:value,font:'杂志衬线',ink:'#2f3845',align:'center',fontSize:.16}:{material:value})};
}

export function layerDimensions(layer, photo, width, height) {
  const bound = Math.min(width,height) * layer.scale;
  if (layer.kind==='text') return [bound,bound*.67];
  if (layer.kind==='material') return [bound,bound*(layer.material==='胶带'?.24:.64)];
  if (layer.window) {
    const [w,h]=layer.window;
    return [bound*w/Math.max(w,h),bound*h/Math.max(w,h)];
  }
  if (!photo) return [bound,bound*.78];
  return [bound*Math.min(1,photo.width/photo.height),bound*Math.min(1,photo.height/photo.width)];
}

export function layerCoordinates(layer, photo, width, height, x, y) {
  const [w,h] = layerDimensions(layer, photo, width, height);
  const angle = layer.angle*Math.PI/180;
  const dx = (x-layer.x)*width, dy = (y-layer.y)*height;
  return [(dx*Math.cos(angle)+dy*Math.sin(angle))/w, (-dx*Math.sin(angle)+dy*Math.cos(angle))/h];
}

export function polygonContains(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length-1; i < points.length; j = i++) {
    const [ax,ay] = points[i], [bx,by] = points[j];
    if ((ay > y) !== (by > y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside = !inside;
  }
  return inside;
}

export function validMask(points) {
  if (points.length < 3) return false;
  const xs=points.map(point=>point[0]), ys=points.map(point=>point[1]);
  const area=points.reduce((sum,[x,y],i)=>{
    const [nextX,nextY]=points[(i+1)%points.length];
    return sum+x*nextY-y*nextX;
  },0);
  return Math.max(...xs)-Math.min(...xs)>.04 && Math.max(...ys)-Math.min(...ys)>.04 && Math.abs(area)>.006;
}

export function maskPoint(layer, photo, width, height, x, y) {
  return layerCoordinates(layer,photo,width,height,x,y).map(value=>clamp(value,-.5,.5));
}

export function photoWindow(layer,width,height,windowWidth,windowHeight){
  const zoom=1-clamp(layer.crop??0,0,.95)*.9;
  const ratio=windowWidth/windowHeight;
  const w=Math.min(width,height*ratio)*zoom,h=Math.min(height,width/ratio)*zoom;
  return [(width-w)*(1+(layer.cropX??0))/2,(height-h)*(1+(layer.cropY??0))/2,w,h];
}

function layerExtents(layer,photo,width,height){
  const [w,h]=layerDimensions(layer,photo,width,height);
  const angle=layer.angle*Math.PI/180,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
  return [(w*cos+h*sin)/(2*width),(w*sin+h*cos)/(2*height)];
}

export function snapLayer(layer,layers,assets,width,height,x,y,toleranceX,toleranceY){
  const offsets=layerExtents(layer,assets.get(layer.asset),width,height);
  const targets=[[0,.5,1],[0,.5,1]];
  for(const neighbor of layers){
    if(neighbor.id===layer.id||neighbor.hidden)continue;
    const [w,h]=layerExtents(neighbor,assets.get(neighbor.asset),width,height);
    targets[0].push(neighbor.x-w,neighbor.x,neighbor.x+w);
    targets[1].push(neighbor.y-h,neighbor.y,neighbor.y+h);
  }
  return [x,y].map((position,axis)=>{
    let distance=[toleranceX,toleranceY][axis],guide=null,aligned=position;
    for(const target of targets[axis]){
      for(const edge of [-offsets[axis],0,offsets[axis]]){
        const delta=target-position-edge;
        if(Math.abs(delta)>distance)continue;
        distance=Math.abs(delta);guide=target;aligned=position+delta;
      }
    }
    return {position:aligned,guide};
  });
}
