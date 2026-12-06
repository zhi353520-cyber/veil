import {stackBlocks,stackBounds} from './layer-stack.mjs';
import {creativeOutline,drawBorder,photoEffect} from './studio-photo.mjs';
import {drawComponent,drawPalette} from './studio-render.mjs';
import {colorsFor,softImage,coverImage,blendColor,contrast} from './chroma.mjs';
import {primaryPhoto} from './creative.mjs';
import {drawArtwork} from './artwork.mjs';
import {drawMotif,drawPlayer} from './creative-render.mjs';
import {FONTS,layerDimensions,photoWindow} from './collage.mjs';
import {collageSize,effectiveColor,photoPlan,DEFAULT_PHOTO} from './model.mjs';

const collageSources=new WeakMap();
function collageSource(photo) {
  if (Math.max(photo.width,photo.height)<=900) return photo.image;
  let source=collageSources.get(photo.image);
  if (!source) {
    const scale=900/Math.max(photo.width,photo.height);
    source=document.createElement('canvas');
    source.width=Math.max(1,Math.round(photo.width*scale));
    source.height=Math.max(1,Math.round(photo.height*scale));
    source.getContext('2d').drawImage(photo.image,0,0,source.width,source.height);
    collageSources.set(photo.image,source);
  }
  return source;
}

const vertex=`
attribute vec2 point;
varying vec2 uv;
void main() {
  gl_Position=vec4(point,0.,1.);
  uv=vec2(point.x+1.,1.-point.y)*.5;
}`;

const fragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec4 basis, radial, tone, levels, balance, detail, textureA, textureB, curve, split;
uniform vec2 center, tilt, lensScale, pixel, visualPixels;
uniform vec3 bands[6];
uniform vec4 localEdit, portraitTone, faceOval[3], faceLeft[3], faceRight[3], faceMouth[3];
uniform vec3 faceLift;
uniform float portraitContrast;
uniform vec4 curveShadows, curveHighlights;
uniform float flipped;
float luma(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
vec3 hueColor(float h){
  return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
}
vec3 toHSL(vec3 c){
  c=clamp(c,0.,1.);
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
  float d=hi-lo,l=(hi+lo)*.5,h=0.;
  if(d>.0001){
    if(hi==c.r) h=mod((c.g-c.b)/d,6.);
    else if(hi==c.g) h=(c.b-c.r)/d+2.;
    else h=(c.r-c.g)/d+4.;
  }
  return vec3(h/6.,d/max(.001,1.-abs(2.*l-1.)),l);
}
vec3 fromHSL(vec3 h){
  return h.z+(hueColor(h.x)-.5)*(1.-abs(2.*h.z-1.))*h.y;
}
float noise(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 blurAt(vec2 p,vec2 d){
  return (texture2D(photo,p+vec2(d.x,0.)).rgb+texture2D(photo,p-vec2(d.x,0.)).rgb+
          texture2D(photo,p+vec2(0.,d.y)).rgb+texture2D(photo,p-vec2(0.,d.y)).rgb)*.25;
}
float feather(vec2 p,vec4 area){
  return 1.-smoothstep(.55,1.,length((p-area.xy)/max(area.zw,.001)));
}
float toneCurve(float x,float shadows,float highlights){
  float shadowY=clamp(.25+shadows,.02,.49);
  float highlightY=clamp(.75+highlights,.51,.98);
  return x<.25 ? x*4.*shadowY :
    x<.5 ? mix(shadowY,.5,(x-.25)*4.) :
    x<.75 ? mix(.5,highlightY,(x-.5)*4.) : mix(highlightY,1.,(x-.75)*4.);
}
void main(){
  vec2 point=uv-.5;
  point.x*=flipped;
  point/=1.+dot(point,tilt);
  vec2 p=center+vec2(dot(basis.xy,point),dot(basis.zw,point));
  vec2 d=p-radial.zw;
  float q=dot(d*lensScale,d*lensScale);
  p+=d*(radial.x*q+radial.y*q*q);
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.){gl_FragColor=vec4(0.);return;}
  vec4 source=texture2D(photo,p);
  vec3 c=source.rgb;

  if(detail.x!=0.) c+=detail.x*(source.rgb-blurAt(p,pixel*2.))*.9;
  if(detail.y>0.) c+=detail.y*(source.rgb-blurAt(p,pixel))*.85;
  if(textureA.z>0.) c=mix(c,blurAt(p,pixel*5.),textureA.z*.55);
  if(textureA.w>0.) c+=max(blurAt(p,pixel*9.)-.57,0.)*textureA.w*.46;
  if(portraitTone.x>0.){
    float mask=0., protected=0., lift=0.;
    for(int i=0;i<3;i++){
      float oval=faceOval[i].z>0. ? feather(p,faceOval[i]) : 0.;
      float feature=max(feather(p,faceLeft[i]),max(feather(p,faceRight[i]),feather(p,faceMouth[i])));
      mask=max(mask,oval);
      protected=max(protected,oval*feature);
      lift=max(lift,oval*faceLift[i]);
    }
    float skin=mask*(1.-protected);
    float ySkin=clamp(luma(c),0.,1.);
    if(skin>.001){
      vec3 detailResidual=blurAt(p,pixel*.66)-source.rgb;
      float edge=1.-smoothstep(.018,.085,length(detailResidual));
      c+=clamp(detailResidual,-.018,.018)*skin*edge*portraitTone.y*portraitTone.x;
      c+=(vec3(luma(c))-c)*skin*portraitTone.z*portraitTone.x;
      c+=vec3(.054,.012,-.047)*skin*portraitTone.w*portraitTone.x;
    }
    c*=exp2(portraitTone.x*(lift*(1.-.66*protected)+portraitContrast*skin*(ySkin-.48)));
  }
  c*=exp2(tone.x);
  c+=tone.y;
  float y=clamp(luma(c),0.,1.);
  c+=(tone.w*pow(y,2.)*(1.-y)+levels.x*pow(1.-y,2.)*y)*1.5;
  c+=levels.y*y*y+levels.z*(1.-y)*(1.-y);
  c=(c-.5)*(1.+tone.z)+.5;
  c*=vec3(1.+balance.z*.24,1.-balance.w*.22,1.-balance.z*.24);
  c+=balance.w*vec3(.04,-.04,.04);
  float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  y=luma(c);
  c=mix(vec3(y),c,max(0.,1.+balance.x+balance.y*(1.-clamp(chroma,0.,1.))*.8));
  if(curve.x!=0.||curve.y!=0.||curve.z!=0.||curve.w!=0.)
    c=pow(clamp(c,0.,1.),exp2(-(curve.xyz+curve.w)));
  if(dot(abs(curveShadows)+abs(curveHighlights),vec4(1.))>0.){
    c=clamp(c,0.,1.);
    c=vec3(toneCurve(c.r,curveShadows.r+curveShadows.a,curveHighlights.r+curveHighlights.a),
      toneCurve(c.g,curveShadows.g+curveShadows.a,curveHighlights.g+curveHighlights.a),
      toneCurve(c.b,curveShadows.b+curveShadows.a,curveHighlights.b+curveHighlights.a));
  }
  vec3 hsl=toHSL(c), shift=vec3(0.);
  for(int i=0;i<6;i++){
    float distanceHue=abs(hsl.x-float(i)/6.);
    float weight=1.-smoothstep(0.,.18,min(distanceHue,1.-distanceHue));
    shift+=bands[i]*weight;
  }
  if(hsl.y>.004 && dot(abs(shift),vec3(1.))>.0001)
    c=fromHSL(vec3(fract(hsl.x+shift.x),clamp(hsl.y+shift.y,0.,1.),clamp(hsl.z+shift.z,0.,1.)));
  y=clamp(luma(c),0.,1.);
  c+=(hueColor(split.x)-.5)*split.y*pow(1.-y,2.)*.45;
  c+=(hueColor(split.z)-.5)*split.w*pow(y,2.)*.45;
  if(localEdit.w!=0.){
    float mask=1.-smoothstep(localEdit.z*.22,localEdit.z,length((uv-localEdit.xy)*vec2(1.,.84)));
    c*=exp2(mask*localEdit.w);
  }
  c=mix(c,c*.86+.12,detail.z);
  c*=1.-smoothstep(.12,.72,dot(uv-.5,uv-.5)*1.6)*textureA.y*.68;
  c+=vec3(1.,.51,.14)*pow(max(0.,1.-uv.x),5.)*textureB.x*.43;
  c+=(noise(floor(uv*visualPixels*.48))-.5)*textureA.x*.24;
  c+=(noise(floor(uv*visualPixels*vec2(.18,.42)))-.5)*textureB.y*.12;
  gl_FragColor=vec4(clamp(c,0.,1.),source.a);
}`;

class PhotoRenderer {
  constructor() {
    this.canvas=document.createElement('canvas');
    const gl=this.canvas.getContext('webgl',{preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:false,antialias:false});
    if (!gl) throw new Error('当前浏览器无法启动 WebGL 图像处理。');
    this.gl=gl;
    this.maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.maxViewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    this.program=gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(this.program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.program));
    gl.useProgram(this.program);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(this.program,'point');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    this.tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.locations=new Map();
  }

  render(decoded,edit,width,height,fullResolution) {
    const gl=this.gl, canvas=this.canvas;
    if (gl.isContextLost()) throw new Error('图像处理上下文已被系统释放。请重新打开应用。');
    const {image,width:w,height:h}=decoded;
    if (fullResolution && Math.max(w,h)>this.maxTexture) throw new Error('原图超出当前设备的纹理尺寸上限。');
    if (width>this.maxViewport[0]||height>this.maxViewport[1]) throw new Error('导出尺寸超出当前设备的图像上限。');
    const scale=fullResolution ? 1 : Math.min(1,1800/w,1800/h);
    if (this.image!==image || this.scale!==scale) {
      let upload=image;
      if (scale<1) {
        upload=document.createElement('canvas');
        upload.width=Math.max(1,Math.round(w*scale));upload.height=Math.max(1,Math.round(h*scale));
        upload.getContext('2d').drawImage(image,0,0,upload.width,upload.height);
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,upload);
      if(upload!==image)upload.width=upload.height=1;
      if (gl.getError()!==gl.NO_ERROR) throw new Error('当前设备没有足够资源读取这张照片。');
      this.image=image;this.scale=scale;
    }
    if (canvas.width!==width || canvas.height!==height){ canvas.width=width;canvas.height=height; }
    if (gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height) throw new Error('无法分配所选尺寸的图像缓冲区。');
    gl.viewport(0,0,width,height);
    const plan=photoPlan(w,h,edit), c=effectiveColor(edit);
    const lens=edit.correctionState==='corrected'?null:edit.profile, diag=Math.hypot(w,h);
    const curve=edit.curve, split=edit.split, local=edit.local, adjustments=edit.hsl.adjustments || {};
    const portraitStyles = {'自然':[.27,.12,.08], '立体光影':[.12,.28,-.04], '柔和':[.68,.16,.15]};
    const portraitStyle = portraitStyles[edit.portrait?.style];
    const faces = portraitStyle ? decoded.portrait ?? [] : [];
    const liftWeights = {'自然':1, '立体光影':1.3, '柔和':.9};
    const curveChannels = ['red','green','blue','master'];
    const uniforms={
      basis:plan.basis,center:plan.center,tilt:[edit.horizontal,edit.vertical],flipped:[edit.flip?-1:1],
      radial:lens?[lens.k1*edit.correction,lens.k2*edit.correction,lens.cx,lens.cy]:[0,0,.5,.5],
      lensScale:[w/diag,h/diag],pixel:[3/Math.min(1800,w),3/Math.min(1800,h)],visualPixels:[plan.width,plan.height],
      tone:[c.exposure,c.brightness,c.contrast,c.highlights],levels:[c.shadows,c.white,c.black,0],
      balance:[c.saturation,c.vibrance,c.temperature,c.tint],detail:[c.clarity,c.sharp,c.fade,0],
      textureA:[c.grain,c.vignette,c.soft,c.glow],textureB:[c.leak,c.paper,0,0],
      curve:[curve.red??0,curve.green??0,curve.blue??0,curve.master??0],
      curveShadows:curveChannels.map(channel=>curve.points?.[channel]?.shadow??0),
      curveHighlights:curveChannels.map(channel=>curve.points?.[channel]?.highlight??0),
      portraitTone:faces.length?[edit.portrait.strength,...portraitStyle]:[0,0,0,0],
      portraitContrast:[edit.portrait?.style==='立体光影'?.21:-.12],
      faceLift:Array.from({length:3},(_,i)=>(faces[i]?.lift??0)*(liftWeights[edit.portrait?.style]??1)),
      split:[split.shadowHue??.60,split.shadow??0,split.lightHue??.10,split.light??0],
      localEdit:[local.x??.50,local.y??.48,local.radius??.29,local.exposure??0]
    };
    for(const [name,value] of Object.entries(uniforms)){
      if(!this.locations.has(name)) this.locations.set(name,gl.getUniformLocation(this.program,name));
      gl['uniform'+value.length+'fv'](this.locations.get(name),value);
    }
    if(faces.length){
      for(const [name,index] of [['faceOval',-1],['faceLeft',0],['faceRight',1],['faceMouth',2]]){
        if(!this.locations.has(name)) this.locations.set(name,gl.getUniformLocation(this.program,name+'[0]'));
        gl.uniform4fv(this.locations.get(name),Array.from({length:3},(_,i)=>
          (index<0?faces[i]?.oval:faces[i]?.features[index])??[0,0,0,0]).flat());
      }
    }
    if(!this.locations.has('bands'))this.locations.set('bands',gl.getUniformLocation(this.program,'bands[0]'));
    gl.uniform3fv(this.locations.get('bands'),Array.from({length:6},(_,i)=>{
      const a=adjustments[i]||{};
      return [a.hue??0,a.sat??0,a.light??0];
    }).flat());
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(gl.getError()!==gl.NO_ERROR || gl.isContextLost()) throw new Error('图像渲染失败，设备资源可能已耗尽。');
    return canvas;
  }

  release() {
    this.image=null;
    if (this.gl.isContextLost()) return;
    const gl=this.gl;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    this.canvas.width=1;this.canvas.height=1;
  }
}

let renderer;
export function releaseRenderer() {
  renderer?.release();
  if(shadowCanvas)shadowCanvas.width=shadowCanvas.height=1;
}
export function outputSize(project,assets) {
  if (project.type==='collage') return collageSize(project.edit);
  const img=assets.get(project.asset);
  const plan=photoPlan(img.width,img.height,project.edit);
  return [plan.width,plan.height];
}

export const layerBox = layerDimensions;

function paperPath(ctx,w,h){
  const edge=Array.from({length:21},(_,i)=>[-w/2+w*i/20,((i*7%13)-6)*h*.007]);
  ctx.beginPath();
  edge.forEach(([x,y],i)=>i?ctx.lineTo(x,-h/2+y):ctx.moveTo(x,-h/2+y));
  edge.reverse().forEach(([x,y])=>ctx.lineTo(x,h/2-y));
  ctx.closePath();
}

function drawMaterial(ctx,material,w,h,decoration=false){
  if(material==='无'||!material)return;
  ctx.save();
  if(material==='撕纸'||material==='胶带'){
    if(decoration&&material==='胶带'){
      ctx.translate(w*.14,-h*.49);
      ctx.rotate(-.12);
      w*=.52;h*=.17;
    }
    paperPath(ctx,w,h);
    ctx.fillStyle=material==='撕纸'?'#faf6ed':'#dfc69aaa';
    ctx.fill();
  }else if(material==='边框'){
    ctx.lineWidth=Math.max(1,Math.min(w,h)*.02);
    ctx.strokeStyle='#faf8f4';
    ctx.strokeRect(-w/2,-h/2,w,h);
    ctx.strokeStyle='#6f798660';ctx.lineWidth*=.25;
    ctx.strokeRect(-w/2+ctx.lineWidth*4,-h/2+ctx.lineWidth*4,w-ctx.lineWidth*8,h-ctx.lineWidth*8);
  }else if(material==='胶片边框'){
    const band=Math.max(3,Math.min(w,h)*.055);
    ctx.fillStyle='#1e1c1b';
    ctx.fillRect(-w/2-band,-h/2-band,w+2*band,band);
    ctx.fillRect(-w/2-band,h/2,w+2*band,band);
    ctx.fillRect(-w/2-band,-h/2,band,h);
    ctx.fillRect(w/2,-h/2,band,h);
    ctx.fillStyle='#e5ded1';
    for(let x=-w/2+band*.4;x<w/2-band*.4;x+=band*1.42){
      for(const y of [-h/2-band*.7,h/2+band*.27]){
        ctx.beginPath();ctx.roundRect(x,y,band*.73,band*.4,band*.07);ctx.fill();
      }
    }
  }else if(material==='透明玻璃'){
    const sheen=ctx.createLinearGradient(-w/2,-h/2,w/2,h/2);
    sheen.addColorStop(0,'#ffffffb9');sheen.addColorStop(.17,'#e8f2ff60');
    sheen.addColorStop(.46,'#eff6ff15');sheen.addColorStop(.83,'#778ba044');sheen.addColorStop(1,'#ffffffbc');
    ctx.beginPath();
    ctx.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.11);
    ctx.fillStyle=sheen;ctx.fill();
    ctx.strokeStyle='#ffffffdc';ctx.lineWidth=Math.max(1,Math.min(w,h)*.016);ctx.stroke();
  }
  ctx.restore();
}

function drawText(ctx,layer,w,h){
  const fontSize=w*(layer.fontSize??.16);
  const lineHeight=fontSize*(layer.lineHeight??1.13);
  const tracking=(layer.tracking??0)*fontSize;
  ctx.font=fontSize+'px '+(FONTS[layer.font]??FONTS['简洁无衬线']);
  ctx.textAlign=layer.align??'center';
  ctx.textBaseline='middle';
  const align=ctx.textAlign;
  const ink=layer.ink??'#2f3845';
  const stretchX=layer.stretchX??1,stretchY=layer.stretchY??1;
  ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
  ctx.transform(stretchX,0,layer.skew??0,stretchY,0,0);
  const maxWidth=w/Math.max(1,stretchX),measure=text=>tracking?
    Array.from(text).reduce((sum,char)=>sum+ctx.measureText(char).width+tracking,0)-tracking:ctx.measureText(text).width;
  ctx.fillStyle=ink;
  if(layer.finish==='metal'){
    const metal=ctx.createLinearGradient(0,-fontSize,0,fontSize);
    ['#1a202c','#f7f7fc',ink,'#edf0f4','#343643'].forEach((color,index)=>metal.addColorStop(index/4,color));
    ctx.fillStyle=metal;
  }else if(layer.finish==='scan'){
    const scan=ctx.createLinearGradient(0,-h/2,0,h/2);
    for(let i=0;i<=64;i++)scan.addColorStop(i/64,i%4===0?ink+'56':ink);
    ctx.fillStyle=scan;
  }
  const lines=[];
  for(const paragraph of (layer.text??'').split('\n')){
    let line='';
    for(const character of paragraph){
      if(line&&measure(line+character)>maxWidth){
        const split=line.lastIndexOf(' ');
        if(split>0&&measure(line.slice(split+1)+character)<=maxWidth){
          lines.push(line.slice(0,split));line=line.slice(split+1);
        }else{
          lines.push(line.trimEnd());line='';
        }
      }
      if(line||character!==' ')line+=character;
    }
    lines.push(line);
  }
  const x=align==='left'?-maxWidth/2:align==='right'?maxWidth/2:0;
  const fill=ctx.fillStyle;
  function paint(text,px,py){
    if(layer.echo){
      ctx.fillStyle=ink+'70';ctx.fillText(text,px+fontSize*layer.echo,py+fontSize*layer.echo,maxWidth);ctx.fillStyle=fill;
    }
    if(layer.textStroke){
      ctx.lineWidth=fontSize*layer.textStroke;ctx.lineJoin='round';
      ctx.strokeStyle=layer.strokeColor??'#f7f3ec';ctx.strokeText(text,px,py,maxWidth);
    }
    ctx.fillText(text,px,py,maxWidth);
  }
  lines.forEach((line,index)=>{
    const y=(index-(lines.length-1)/2)*lineHeight;
    if(!tracking&&!layer.warp){ctx.textAlign=align;paint(line,x,y);return;}
    const chars=Array.from(line),width=measure(line);
    let position=align==='left'?x:align==='right'?x-width:x-width/2;
    ctx.textAlign='left';
    for(const [i,char] of chars.entries()){
      paint(char,position,y+Math.sin(i/Math.max(1,chars.length-1)*Math.PI)*fontSize*(layer.warp??0));
      position+=ctx.measureText(char).width+tracking;
    }
  });
}

function photoOutline(ctx,layer,w,h){
  if(layer.shape==='torn'){paperPath(ctx,w,h);return;}
  ctx.beginPath();
  if(creativeOutline(ctx,layer.shape,w,h))return;
  if(layer.shape==='ellipse')ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
  else if(layer.shape==='polygon'&&layer.mask?.length>=3){
    layer.mask.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));
    ctx.closePath();
  }else if(layer.rounding)ctx.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*layer.rounding);
  else ctx.rect(-w/2,-h/2,w,h);
}

let shadowCanvas;
function drawPhotoPixels(ctx,photo,layer,w,h,exporting,secondary){
  ctx.save();
  photoOutline(ctx,layer,w,h);ctx.clip('evenodd');
  ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1);
  if(photo){
    const decoded=exporting?photo.image:collageSource(photo);
    const effect=layer.effect?.type,strength=layer.effect?.strength??0;
    const blur=Math.max(layer.blur??0,(['soft','glass','halo'].includes(effect)?strength*(effect==='glass'?.46:.14):0));
    const input=blur?softImage(decoded,decoded.width,decoded.height,blur):decoded;
    const inputWidth=input.width,inputHeight=input.height;
    const [sx,sy,sw,sh]=photoWindow(layer,inputWidth,inputHeight,w,h);
    ctx.save();ctx.rotate((layer.innerAngle??0)*Math.PI/180);
    if(effect==='xerox'&&strength>0){
      const gray=monoImage(input);
      ctx.drawImage(input,sx,sy,sw,sh,-w/2,-h/2,w,h);
      const alpha=ctx.globalAlpha;ctx.globalAlpha*=strength;
      ctx.drawImage(gray,sx*gray.width/inputWidth,sy*gray.height/inputHeight,sw*gray.width/inputWidth,sh*gray.height/inputHeight,-w/2,-h/2,w,h);
      ctx.globalAlpha=alpha;
    }else ctx.drawImage(input,sx,sy,sw,sh,-w/2,-h/2,w,h);
    photoEffect(ctx,layer,{image:input,secondary},[sx,sy,sw,sh],w,h);
    ctx.restore();
    if(layer.coverWash){ctx.fillStyle=layer.coverWash;ctx.fillRect(-w/2,-h/2,w,h);}
  }else{
    ctx.fillStyle='#7c899a68';ctx.fillRect(-w/2,-h/2,w,h);
    ctx.fillStyle='#f8fbff8a';ctx.fillRect(-w*.31,h*.23,w*.62,Math.max(1,h*.015));
  }
  if(layer.material==='透明玻璃')drawMaterial(ctx,layer.material,w,h,true);
  ctx.restore();
}

const monochrome=new WeakMap();
function monoImage(source){
  if(monochrome.has(source))return monochrome.get(source);
  const gray=document.createElement('canvas'),scale=Math.min(1,1900/Math.max(source.width,source.height));
  gray.width=Math.max(1,Math.round(source.width*scale));gray.height=Math.max(1,Math.round(source.height*scale));
  const ctx=gray.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,gray.width,gray.height);
  const pixels=ctx.getImageData(0,0,gray.width,gray.height);
  for(let i=0;i<pixels.data.length;i+=4){
    const y=(.23*pixels.data[i]+.67*pixels.data[i+1]+.1*pixels.data[i+2]-128)*1.31+128;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=y;
  }
  ctx.putImageData(pixels,0,0);monochrome.set(source,gray);return gray;
}
function drawShadowedPhoto(ctx,photo,layer,w,h,exporting,mask,secondary){
  // Composite the existing alpha and irregular crop before the shadow is cast.
  // Shadow rendering uses an intermediate raster only when the effect is active.
  shadowCanvas??=document.createElement('canvas');
  const scale=Math.min(1,3072/Math.max(w,h));
  const width=Math.max(1,Math.ceil(w*scale)),height=Math.max(1,Math.ceil(h*scale));
  shadowCanvas.width=width;shadowCanvas.height=height;
  const buffer=shadowCanvas.getContext('2d');
  buffer.translate(width/2,height/2);
  drawPhotoPixels(buffer,photo,layer,width,height,exporting,secondary);
  if(mask){
    buffer.globalCompositeOperation='destination-in';buffer.drawImage(mask.image,-width/2,-height/2,width,height);
  }
  if(layer.feather>0){
    buffer.globalCompositeOperation='destination-in';
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.translate(width/2,height/2);
    photoOutline(ctx,layer,width*.971,height*.971);ctx.fill();
    const edge=softImage(canvas,width,height,layer.feather*.34);
    buffer.drawImage(edge,-width/2,-height/2,width,height);
  }
  ctx.drawImage(shadowCanvas,-w/2,-h/2,w,h);
}

function drawBackground(ctx,edit,primary,w,h){
  const background=edit.background;
  if(background?.mode==='transparent')return;
  ctx.save();
  const {mode='solid',angle=55,opacity=1}=background??{};
  ctx.globalAlpha*=opacity;
  const natural=mode==='auto'?colorsFor([primary],5):[];
  const tones=natural.length?natural:[edit.bg];
  if(mode==='photo'&&primary){
    ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    coverImage(ctx,softImage(primary.image,primary.width,primary.height,background.blur??.55),0,0,w,h);
    ctx.restore();
  }else if(['linear','radial','mesh','soft','auto'].includes(mode)){
    const values=mode==='auto'?Array.from(new Set([blendColor(tones[0],edit.bg,.29),...tones])).slice(0,5):
      (background.stops?.map(stop=>stop.color)??[edit.bg,'#86798e']);
    const positions=background.stops??[];
    if(mode==='mesh'||mode==='soft'){
      ctx.fillStyle=values[0];ctx.fillRect(0,0,w,h);
      values.slice(1).forEach((color,index)=>{
        const x=(index%2?.18:.82)*w,y=(index%3)*h*.46;
        const fill=ctx.createRadialGradient(x,y,0,x,y,Math.hypot(w,h)*(mode==='soft'?.64:.52));
        fill.addColorStop(0,color+(mode==='soft'?'90':'ed'));fill.addColorStop(1,color+'00');
        ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
      });
    }else{
      const radians=angle*Math.PI/180,cx=w/2,cy=h/2;
      const dx=Math.cos(radians)*cx,dy=Math.sin(radians)*cy;
      const fill=mode==='radial'?ctx.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(w,h)/2):ctx.createLinearGradient(cx-dx,cy-dy,cx+dx,cy+dy);
      values.forEach((color,index)=>fill.addColorStop(mode==='auto'?index/Math.max(1,values.length-1):positions[index]?.at??index/Math.max(1,values.length-1),color));
      ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
    }
  }else{
    ctx.fillStyle=edit.bg;ctx.fillRect(0,0,w,h);
    if(mode==='texture'){
      ctx.translate(w/2,h/2);drawArtwork(ctx,background.artwork??'atelier-2',w*1.22,h*1.22,background.tint);
    }
  }
  ctx.restore();
}

function drawCollage(ctx,edit,assets,width,height,{placeholder=false,exporting=false}={}){
  const primary=primaryPhoto(edit,assets)??assets.get(edit.socialSource);
  const photos=[...new Set(edit.layers.map(layer=>assets.get(layer.asset)).filter(Boolean))];
  drawBackground(ctx,edit,primary,width,height);
  for(const {layers} of stackBlocks(edit.layers)){
    const first=layers[0], opacity=first.merged?first.mergeOpacity??1:1;
    const blend=first.merged?first.mergeBlend??'source-over':'source-over';
    if(opacity===0)continue;
    const draw=target=>{
      for(const layer of layers)drawCollageLayer(target,layer,edit,assets,width,height,primary,photos,placeholder,exporting);
    };
    if(opacity===1&&blend==='source-over'){draw(ctx);continue;}
    const buffer=document.createElement('canvas');
    buffer.width=ctx.canvas.width;buffer.height=ctx.canvas.height;
    const local=buffer.getContext('2d');
    try{
      local.setTransform(ctx.getTransform());
      draw(local);
      ctx.save();
      ctx.resetTransform();ctx.globalAlpha=opacity;ctx.globalCompositeOperation=blend;
      ctx.drawImage(buffer,0,0);ctx.restore();
    }finally{buffer.width=buffer.height=1;}
  }
}

function drawCollageLayer(ctx,layer,edit,assets,width,height,primary,photos,placeholder,exporting){
  if(layer.hidden)return;
  const photo=assets.get(layer.asset)??(layer.linked?primary:undefined);
  if(!photo&&!layer.kind&&!placeholder&&(!layer.placeholder||exporting))return;
  const [w,h]=layerBox(layer,photo,width,height);
  ctx.save();
  ctx.translate(layer.x*width,layer.y*height);
  ctx.rotate(layer.angle*Math.PI/180);
  ctx.globalAlpha=layer.opacity;
  ctx.globalCompositeOperation=layer.blend;
  if(layer.shadow>0){
    const size=Math.min(width,height)*layer.shadow;
    ctx.shadowColor='#17141d98';ctx.shadowBlur=size*.85;ctx.shadowOffsetY=size*.32;
    ctx.shadowOffsetX=size*.10;
  }
  if(layer.kind)ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1);
  if(layer.kind==='palette'){
    const colors=layer.colors??colorsFor(layer.variant==='together'?photos:[photo??primary],layer.count??6);
    drawPalette(ctx,layer,w,h,colors);
  }else if(layer.kind==='component')drawComponent(ctx,layer,w,h,primary);
  else if(layer.kind==='text'){
    if(edit.background?.mode==='auto'&&edit.template==='ins-palette'&&layer.ink==='#fcf6eb'){
      const first=colorsFor([primary],6)[0];
      drawText(ctx,{...layer,ink:contrast(blendColor(first??edit.bg,edit.bg,.29))},w,h);
    }else drawText(ctx,layer,w,h);
  }
  else if(layer.kind==='artwork')drawArtwork(ctx,layer.artwork,w,h,layer.tint,layer.pixel);
  else if(layer.kind==='motif')drawMotif(ctx,layer,w,h);
  else if(layer.kind==='player')drawPlayer(ctx,layer,assets.get(layer.cover)??(layer.templatePart?primary:undefined),w,h);
  else if(layer.kind==='material')drawMaterial(ctx,layer.material,w,h);
  else {
    if(layer.frame>0){
      const border=Math.min(w,h)*layer.frame;
      ctx.fillStyle='#fdfbf6';
      ctx.fillRect(-w/2-border,-h/2-border,w+2*border,h+3*border);
    }
    if(layer.material==='撕纸')drawMaterial(ctx,'撕纸',w*1.13,h*1.12);
    drawBorder(ctx,layer,w,h,false);
    const alternate=assets.get(layer.effect?.secondary)?.image;
    const mask=layer.shape==='raster'?assets.get(layer.maskAsset):null;
    if(layer.shadow>0||mask||layer.feather>0)drawShadowedPhoto(ctx,photo,layer,w,h,exporting,mask,alternate);
    else drawPhotoPixels(ctx,photo,layer,w,h,exporting,alternate);
    drawBorder(ctx,layer,w,h,true);
    ctx.shadowColor='transparent';
    if(['胶带','边框','胶片边框'].includes(layer.material))drawMaterial(ctx,layer.material,w,h,true);
    if(layer.stroke>0){
      photoOutline(ctx,layer,w,h);ctx.strokeStyle=layer.strokeColor??'#f7f3ec';
      ctx.lineJoin='round';ctx.lineWidth=Math.min(w,h)*layer.stroke;ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawLayerThumb(canvas,edit,assets,layers){
  const ctx=canvas.getContext('2d');
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  const [width,height]=collageSize(edit);
  const primary=primaryPhoto(edit,assets)??assets.get(edit.socialSource);
  const photos=[...new Set(edit.layers.map(layer=>assets.get(layer.asset)).filter(Boolean))];
  const [left,top,right,bottom]=stackBounds(layers,width,height,
    layer=>layerBox(layer,assets.get(layer.asset)??(layer.linked?primary:undefined),width,height));
  const scale=Math.min((canvas.width-8)/Math.max(1,right-left),(canvas.height-8)/Math.max(1,bottom-top));
  ctx.translate((canvas.width-(right+left)*scale)/2,(canvas.height-(bottom+top)*scale)/2);
  for(const layer of layers)drawCollageLayer(ctx,{...layer,hidden:false,blend:'source-over'},
    edit,assets,width*scale,height*scale,primary,photos,true,false);
}

export function renderTo(canvas,project,assets,width,height,{original=false,exporting=false,opaque=false,placeholder=false}={}) {
  if (canvas.width!==width || canvas.height!==height) {canvas.width=width;canvas.height=height;}
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('无法创建图像画布。');
  ctx.clearRect(0,0,width,height);
  if(opaque){ctx.fillStyle='white';ctx.fillRect(0,0,width,height);}
  if (project.type==='collage') drawCollage(ctx,project.edit,assets,width,height,{placeholder,exporting});
  else {
    const photo=assets.get(project.asset);
    if(original){
      const scale=Math.min(width/photo.width,height/photo.height);
      const w=photo.width*scale,h=photo.height*scale;
      ctx.fillStyle='#d8dde6';ctx.fillRect(0,0,width,height);
      ctx.drawImage(photo.image,(width-w)/2,(height-h)/2,w,h);
    } else {
      renderer??=new PhotoRenderer();
      const gpu=renderer.render(photo,project.edit??DEFAULT_PHOTO,width,height,exporting);
      ctx.drawImage(gpu,0,0);
    }
  }
}

export function renderCollageSlice(canvas,edit,assets,plan,region,{exporting=true}={}){
  canvas.width=region.width;canvas.height=region.height;
  const ctx=canvas.getContext('2d');
  ctx.translate(-region.x,-region.y);
  drawCollage(ctx,edit,assets,plan.width,plan.height,{exporting});
}
