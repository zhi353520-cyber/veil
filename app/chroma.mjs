const sampled=new WeakMap(),blurred=new WeakMap();
export const PALETTES={
  glass:'磨砂玻璃六色',circles:'圆形色卡',squares:'方形色卡',ribbon:'横向色带',
  editorial:'杂志色彩研究',poster:'极简色卡海报',floating:'悬浮透明色卡',
  together:'多照片配色',gradient:'全画布配色渐变',archive:'摄影色彩档案'
};
export const DEFAULT_COLORS=['#e6d8cc','#ba9d86','#a87959','#6d4d40','#6b6e78','#272329'];
const hex=rgb=>'#'+rgb.map(channel=>Math.round(channel).toString(16).padStart(2,'0')).join('');
const rgb=value=>value.slice(1).match(/../g).map(channel=>parseInt(channel,16));
const brightness=([r,g,b])=>.2126*r+.7152*g+.0722*b;
const distance=(a,b)=>Math.hypot((a[0]-b[0])*.88,(a[1]-b[1])*1.15,(a[2]-b[2])*.91);
export function contrast(color){
  const luminance=rgb(color).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return (.2126*luminance[0]+.7152*luminance[1]+.0722*luminance[2])>.179?'#181617':'#f9f7f1';
}
export function paletteFromPixels(pixels,limit=6){
  const groups=new Map();
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<160)continue;
    const channels=[pixels[i],pixels[i+1],pixels[i+2]];
    const key=channels.map(n=>n>>4).join(',');
    const bucket=groups.get(key)??[0,0,0,0];
    for(let c=0;c<3;c++)bucket[c]+=channels[c];
    bucket[3]++;groups.set(key,bucket);
  }
  const bins=[...groups.values()].filter(bucket=>bucket[3]>1||groups.size<12)
    .map(([r,g,b,n])=>({rgb:[r/n,g/n,b/n],weight:n}));
  bins.sort((a,b)=>b.weight-a.weight);
  const chosen=[];
  for(const threshold of [43,28]){
    while(chosen.length<limit){
      let best,score=0;
      for(const bin of bins){
        const gap=chosen.length?Math.min(...chosen.map(color=>distance(color,bin.rgb))):110;
        if(gap<threshold)continue;
        const merit=bin.weight**.62*Math.min(gap,115)**.72;
        if(merit>score){score=merit;best=bin;}
      }
      if(!best)break;
      const close=bins.filter(bin=>distance(bin.rgb,best.rgb)<threshold*.56);
      const size=close.reduce((total,bin)=>total+bin.weight,0);
      chosen.push(best.rgb.map((_,i)=>close.reduce((sum,bin)=>sum+bin.rgb[i]*bin.weight,0)/size));
    }
  }
  return chosen.sort((a,b)=>brightness(b)-brightness(a)).map(hex);
}

function thumbnail(image,width,height,maxEdge){
  const scale=Math.min(1,maxEdge/Math.max(width,height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas;
}
function pixels(photo){
  if(!sampled.has(photo.image)){
    const canvas=thumbnail(photo.image,photo.width,photo.height,96);
    sampled.set(photo.image,canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data);
  }
  return sampled.get(photo.image);
}
export function colorsFor(photos,count=6){
  const inputs=[...new Set(photos.filter(Boolean))].slice(0,4);
  if(!inputs.length)return DEFAULT_COLORS.slice(0,count);
  const data=inputs.map(pixels);
  const all=new Uint8ClampedArray(data.reduce((total,item)=>total+item.length,0));
  let offset=0;for(const source of data){all.set(source,offset);offset+=source.length;}
  return paletteFromPixels(all,count);
}
export function sampleColor(photo,x,y){
  const canvas=thumbnail(photo.image,photo.width,photo.height,512);
  return hex(Array.from(canvas.getContext('2d').getImageData(
    Math.min(canvas.width-1,Math.max(0,Math.floor(x*canvas.width))),
    Math.min(canvas.height-1,Math.max(0,Math.floor(y*canvas.height))),1,1).data.slice(0,3)));
}

function blurPass(source,target,width,height,radius,horizontal){
  const lines=horizontal?height:width,length=horizontal?width:height;
  const step=horizontal?4:4*width,advance=horizontal?4*width:4;
  const divisor=radius*2+1;
  for(let line=0;line<lines;line++){
    const base=line*advance;
    for(let channel=0;channel<4;channel++){
      const start=base+channel;
      let value=0;
      for(let k=-radius;k<=radius;k++)value+=source[start+Math.max(0,Math.min(length-1,k))*step];
      for(let i=0;i<length;i++){
        target[start+i*step]=value/divisor;
        value+=source[start+Math.min(length-1,i+radius+1)*step]-source[start+Math.max(0,i-radius)*step];
      }
    }
  }
}
export function softImage(image,width,height,intensity){
  const level=Math.round(intensity*30);
  if(!level)return image;
  let versions=blurred.get(image);
  if(!versions){versions=new Map();blurred.set(image,versions);}
  if(versions.has(level))return versions.get(level);
  const canvas=thumbnail(image,width,height,420),ctx=canvas.getContext('2d');
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  const other=new Uint8ClampedArray(pixels.data.length),r=Math.max(1,level);
  for(let pass=0;pass<3;pass++){
    blurPass(pixels.data,other,canvas.width,canvas.height,r,true);
    blurPass(other,pixels.data,canvas.width,canvas.height,r,false);
  }
  ctx.putImageData(pixels,0,0);
  if(versions.size>=4)versions.delete(versions.keys().next().value);
  versions.set(level,canvas);return canvas;
}
export function coverImage(ctx,image,x,y,w,h){
  const scale=Math.max(w/image.width,h/image.height),dw=image.width*scale,dh=image.height*scale;
  ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
export function blendColor(a,b,mix){
  const right=rgb(b);return hex(rgb(a).map((value,i)=>value*(1-mix)+right[i]*mix));
}
