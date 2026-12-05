export const COLOR = [
  ['exposure','曝光',-2,2,.05],['brightness','亮度',-.4,.4,.01],['contrast','对比度',-.6,.6,.01],
  ['highlights','高光',-1,1,.01],['shadows','阴影',-1,1,.01],['white','白色色阶',-.5,.5,.01],
  ['black','黑色色阶',-.4,.4,.01],['saturation','饱和度',-1,1,.01],['vibrance','自然饱和度',-1,1,.01],
  ['temperature','色温',-1,1,.01],['tint','色调',-1,1,.01],['clarity','清晰度',-1,1,.01],
  ['sharp','锐化',0,1,.01],['fade','褪色',0,1,.01]
];
export const FILTERS = {
  '清新自然':{brightness:.035,contrast:.04,vibrance:.20,shadows:.08},
  '冷调':{temperature:-.36,saturation:-.12,contrast:.12},
  '暖调':{temperature:.38,highlights:-.12,vibrance:.10},
  '法式电影':{temperature:.21,saturation:-.22,fade:.17,contrast:.22,shadows:.17},
  '日系通透':{brightness:.08,contrast:-.15,saturation:-.12,shadows:.16,temperature:-.10},
  '杂志质感':{contrast:.29,clarity:.22,sharp:.18,temperature:-.12},
  '低饱和':{saturation:-.58,contrast:.06},
  '黑白':{saturation:-1,contrast:.20},
  '胶片':{temperature:.19,fade:.24,contrast:.16,grain:.23,vignette:.25},
  'Y2K':{tint:.36,vibrance:.39,contrast:.16,glow:.22,temperature:-.27}
};
export const TEXTURE = [
  ['grain','胶片颗粒'],['vignette','暗角'],['soft','柔焦'],['glow','光晕'],['leak','漏光'],['paper','纸张纹理']
];
export const RATIOS = ['1:1','3:4','4:5','9:16','16:9'];
export const DEFAULT_PHOTO = {
  flip:false, turn:0, angle:0, ratio:'原始', zoom:1, cropX:0,cropY:0,vertical:0,horizontal:0,
  profile:null, correction:1, filter:'原始', filterMix:1, color:{}, texture:{},
  hsl:{band:0,hue:0,sat:0,light:0}, curve:{}, split:{}, local:{}, portrait:{style:'关闭',strength:.65}, correctionState:'unknown'
};
export const DEFAULT_COLLAGE = {ratio:'4:5',customWidth:4,customHeight:5,bg:'#f5f4f0',layers:[]};
export const clamp = (x, min, max) => Math.max(min,Math.min(max,x));
export function ratioValue(ratio) {
  const [a,b] = ratio.split(':').map(Number);
  return a/b;
}
export function sizeAtRatio(w,h,ratio) {
  if (w/h > ratio) w=h*ratio;
  else h=w/ratio;
  return [Math.max(1,Math.round(w)),Math.max(1,Math.round(h))];
}
export function makeLayer(asset, index) {
  return {id:crypto.randomUUID(),asset,x:.47+(index%4)*.042,y:.46+(index%4)*.048,scale:.65,angle:0,opacity:1,crop:0,frame:0,shape:'rect',blend:'source-over',locked:false};
}
export function collageSize(edit) {
  const ratio = edit.ratio === '自定义' ? edit.customWidth/edit.customHeight : ratioValue(edit.ratio);
  return sizeAtRatio(2600,2600,ratio);
}
export function photoPlan(w,h,edit) {
  const quarter = Math.abs(edit.turn)%2;
  const ow = quarter?h:w;
  const oh = quarter?w:h;
  const [outW,outH] = edit.ratio === '原始' ? [ow,oh] : sizeAtRatio(ow,oh,ratioValue(edit.ratio));
  const radians = (edit.turn*90+edit.angle)*Math.PI/180;
  const c=Math.cos(radians),s=Math.sin(radians);
  const extentX=Math.abs(c)*outW+Math.abs(s)*outH;
  const extentY=Math.abs(s)*outW+Math.abs(c)*outH;
  const safe = Math.min(1,w/extentX,h/extentY)/edit.zoom;
  const centerX = edit.cropX * Math.max(0,w-extentX*safe)/(2*w);
  const centerY = edit.cropY * Math.max(0,h-extentY*safe)/(2*h);
  return { width:outW,height:outH,basis:[c*outW/w,s*outH/w,-s*outW/h,c*outH/h].map(v=>v*safe),center:[.5+centerX,.5+centerY] };
}
export function validateCalibration(input,w,h) {
  const {schema,projection,state,width,height,k1,k2,cx,cy} = input ?? {};
  if (schema!==1 || projection!=='brown-radial' || state!=='uncorrected' || width!==w || height!==h ||
      ![k1,k2,cx,cy].every(Number.isFinite) || Math.abs(k1)>1 || Math.abs(k2)>1 ||
      cx<0 || cx>1 || cy<0 || cy>1) {
    throw new Error('校准文件格式、未校正声明或像素尺寸不匹配。');
  }
  const radius = Math.hypot(Math.max(cx,1-cx)*w,Math.max(cy,1-cy)*h)/Math.hypot(w,h);
  const maxQ=radius*radius;
  const vertex=k2>0 ? clamp(-3*k1/(10*k2),0,maxQ) : 0;
  if ([0,maxQ,vertex].some(q=>1+3*k1*q+5*k2*q*q<=0)) throw new Error('校准参数会使径向映射折叠。');
  return {schema,projection,state,width,height,k1,k2,cx,cy};
}
export function radialPoint(x,y,profile,amount) {
  const dx=x-profile.cx,dy=y-profile.cy;
  const diagonal=Math.hypot(profile.width,profile.height);
  const q=((dx*profile.width)**2+(dy*profile.height)**2)/(diagonal**2);
  const factor=1+amount*(profile.k1*q+profile.k2*q*q);
  return [profile.cx+dx*factor,profile.cy+dy*factor];
}
export function effectiveColor(edit) {
  const preset=FILTERS[edit.filter] || {};
  return Object.fromEntries([...COLOR,...TEXTURE].map(([key,,min=0,max=1])=>[
    key,clamp(edit.texture[key]??((edit.color[key]??0)+(preset[key]??0)*edit.filterMix),min,max)
  ]));
}
