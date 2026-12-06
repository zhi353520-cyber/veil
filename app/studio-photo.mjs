import {drawArtwork} from './artwork.mjs';
const TAU=Math.PI*2;

export const BORDERS={
  torn:'自然撕纸',lace:'镂空蕾丝',pearl:'珍珠',chain:'银饰链条',feather:'银白长羽',instant:'拍立得',
  film:'摄影胶片',magazine:'旧杂志',sketch:'手写线条',glass:'薄玻璃',acrylic:'透明亚克力',
  stamp:'复古邮票',scrap:'错位拼贴',print:'立体相纸',minimal:'极简细线'
};
export const BORDER_STOCK={lace:'studio-lace',pearl:'studio-pearls',chain:'studio-chain',feather:'studio-feather',
  magazine:'studio-newspaper',acrylic:'studio-acrylic',scrap:'studio-letter'};
export const EFFECTS={
  soft:'柔焦',halo:'梦幻光晕',glass:'磨砂玻璃',ccd:'复古数码相机',grain:'胶片颗粒',xerox:'黑白复印',
  halftone:'印刷网点',prism:'色差',glitch:'轻微故障',double:'双重曝光',ghost:'透明叠影',
  spotlight:'局部光影',flash:'闪光灯氛围',laser:'镭射反光',matte:'柔和雾面',paper:'纸张印刷'
};

function star(ctx,n,point){
  for(let i=0;i<n;i++){
    const [x,y]=point(i);
    if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  }
  ctx.closePath();
}

export function creativeOutline(ctx,shape,w,h){
  if(shape==='star'){
    star(ctx,10,i=>{const a=i*TAU/10-Math.PI/2,r=i%2?.24:.49;return [Math.cos(a)*w*r,Math.sin(a)*h*r];});
  }else if(shape==='heart'){
    ctx.moveTo(0,h*.45);ctx.bezierCurveTo(-w*.71,h*.01,-w*.51,-h*.64,0,-h*.27);
    ctx.bezierCurveTo(w*.51,-h*.64,w*.71,h*.01,0,h*.45);ctx.closePath();
  }else if(shape==='geometric'){
    star(ctx,7,i=>{const a=i*TAU/7-.69,r=[.51,.45,.49,.46,.49,.43,.50][i];return [Math.cos(a)*w*r,Math.sin(a)*h*r];});
  }else if(shape==='wave'){
    const profile=Array.from({length:33},(_,i)=>[(i/32-.5)*w,Math.sin(i/32*TAU*3)*h*.035]);
    for(const [i,[x,y]] of profile.entries())i?ctx.lineTo(x,-h*.46+y):ctx.moveTo(x,-h*.46+y);
    for(const [x,y] of profile.reverse())ctx.lineTo(x,h*.46-y);
    ctx.closePath();
  }else if(shape==='circle')ctx.ellipse(0,0,Math.min(w,h)/2,Math.min(w,h)/2,0,0,TAU);
  else return false;
  return true;
}

function rectPath(ctx,x,y,w,h,radius){
  const r=Math.min(radius,w/2,h/2);
  if(r>0)ctx.roundRect(x,y,w,h,r);
  else ctx.rect(x,y,w,h);
}
function paperEdge(ctx,w,h,padding){
  const x=w/2+padding,y=h/2+padding;
  const top=Array.from({length:34},(_,i)=>[-x+i/33*x*2,-y+((i*41)%19)/18*padding*.33]);
  const bottom=top.map(([a,b],i)=>[a,-b+((i*7)%9)/9*padding*.22]).reverse();
  star(ctx,68,i=>i<34?top[i]:bottom[i-34]);
}
export function drawBorder(ctx,layer,w,h,foreground){
  const props=layer.border,type=props?.type;
  if(!type||!BORDERS[type])return;
  const stock=props.artwork??BORDER_STOCK[type],base=Math.min(w,h);
  const width=Math.max(1,base*(props.width??.048)),gap=base*(props.gap??.016);
  const ink=props.color??(type==='film'?'#2c292d':'#ded5ce');
  const r=base*(props.rounding??.018),offset=width+gap;
  const outerX=-w/2-offset,outerY=-h/2-offset,outerW=w+offset*2,outerH=h+offset*2+(type==='instant'?offset*.9:0);
  ctx.save();ctx.globalAlpha*=(props.opacity??1);
  if(foreground){
    if(['sketch','minimal','glass','acrylic','print','stamp','film'].includes(type)){
      ctx.strokeStyle=ink;ctx.lineWidth=Math.max(.6,width*(type==='minimal'?.16:.19));
      ctx.beginPath();rectPath(ctx,outerX,outerY,outerW,outerH,r);ctx.stroke();
      if(type==='glass'||type==='acrylic'){
        ctx.strokeStyle='#ffffff9d';ctx.beginPath();rectPath(ctx,outerX+width*.35,outerY+width*.35,outerW-width*.70,outerH-width*.70,r);ctx.stroke();
      }
      if(type==='sketch'){
        ctx.beginPath();ctx.moveTo(outerX-width*.1,outerY+width*.24);
        ctx.bezierCurveTo(0,outerY-width*.38,outerX+outerW*.86,outerY+width*.24,outerX+outerW+width*.24,outerY);
        ctx.stroke();
      }
    }
    ctx.restore();return;
  }
  ctx.beginPath();
  if(type==='torn'||type==='scrap')paperEdge(ctx,w,h,width+gap);
  else rectPath(ctx,outerX,outerY,outerW,outerH,r);
  rectPath(ctx,-w/2-gap,-h/2-gap,w+2*gap,h+2*gap,r);
  ctx.clip('evenodd');
  if(!['minimal','sketch','pearl','chain','feather','lace'].includes(type)){
    if(props.shadow){ctx.shadowBlur=base*props.shadow;ctx.shadowColor='#2e272a88';ctx.shadowOffsetY=width*.25;}
    ctx.fillStyle=type==='glass'?ink+'6b':ink;ctx.fillRect(outerX,outerY,outerW,outerH);
  }
  if(stock){
    ctx.shadowColor='transparent';
    const pitch=width*(type==='chain'?4:type==='lace'?3.3:3.8);
    for(const direction of [0,1,2,3]){
      ctx.save();ctx.rotate(direction*Math.PI/2);
      const length=direction%2?h:w,other=direction%2?w:h;
      const count=Math.min(50,Math.ceil(length/pitch));
      for(let i=0;i<count;i++){
        ctx.save();ctx.translate((i+.5)*length/count-length/2,-other/2-gap-width*.45);
        drawArtwork(ctx,stock,length/count*1.4,width*(type==='feather'?3.3:2.4),props.tint);ctx.restore();
      }
      ctx.restore();
    }
  }
  if(type==='stamp'||type==='film'){
    ctx.fillStyle=type==='stamp'?'#a3999470':'#e6ddd4';
    const pitch=width*(type==='stamp'?1.3:1.8);
    for(let x=outerX+pitch/2;x<outerX+outerW-pitch*.25;x+=pitch){
      if(type==='stamp'){ctx.beginPath();ctx.arc(x,outerY,width*.31,0,TAU);ctx.fill();}
      else for(const y of [outerY+width*.18,outerY+outerH-width*.46])ctx.fillRect(x,y,width*.55,width*.27);
    }
  }
  ctx.restore();
}
const random=i=>((Math.imul(i,73856093)^9371627)>>>0)/4294967295;
export function photoEffect(ctx,layer,input,source,w,h){
  const type=layer.effect?.type,strength=layer.effect?.strength??0;
  if(!type||strength<=0)return;
  function wash(fill,alpha=1){
    ctx.globalAlpha*=strength*alpha;ctx.fillStyle=fill;ctx.fillRect(-w/2,-h/2,w,h);
  }
  function light(stops,x,y,r){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([offset,color])=>gradient.addColorStop(offset,color));return gradient;
  }
  ctx.save();
  if(type==='double'||type==='ghost'||type==='prism'||type==='glitch'){
    const [sx,sy,sw,sh]=source;
    ctx.globalAlpha*=strength*(type==='ghost'?.26:.45);
    ctx.globalCompositeOperation=type==='double'||type==='prism'?'screen':'source-over';
    const second=type==='double'?input.secondary??input.image:input.image;
    if(type==='prism'){
      ctx.translate(w*.022*strength,-h*.018*strength);ctx.drawImage(second,sx,sy,sw,sh,-w/2,-h/2,w,h);
      ctx.globalCompositeOperation='multiply';wash('#adabc5',.48);
    }else if(type==='glitch'){
      for(let i=0;i<8;i++){
        const row=(i*.137+.035)%1,depth=.014+i%3*.008;
        ctx.drawImage(second,sx,sy+sh*row,sw,sh*depth,-w/2+(i%2?-1:1)*w*.035*strength,-h/2+h*row,w,h*depth);
      }
    }else{
      if(input.secondary&&second===input.secondary)ctx.drawImage(second,-w*.38,-h*.51,w,h);
      else ctx.drawImage(second,sx,sy,sw,sh,-w*.44,-h*.46,w*.97,h);
    }
  }else if(['halo','spotlight','flash','laser','matte','glass','soft'].includes(type)){
    let color;
    const radius=Math.max(w,h);
    if(type==='laser'){
      const sheen=ctx.createLinearGradient(-w/2,-h/3,w/2,h/3);
      ['#ffbada85','#eedcfb2b','#aad7f288','#f5efb52b','#f7f1ff6b'].forEach((tone,i)=>sheen.addColorStop(i/4,tone));color=sheen;
    }else if(type==='halo'||type==='flash'){
      color=light([[0,'#fff9e4b6'],[.40,'#fff2ed50'],[1,'#fff0']],-.24*w,-.29*h,radius*.92);
    }else if(type==='spotlight'){
      color=light([[0,'#fff5ed36'],[.46,'#fff0'],[1,'#171426b2']],w*.17,-h*.21,radius*.89);
    }else color=type==='matte'?'#d4c0b95f':type==='glass'?'#dbdce65e':'#f0ddcd22';
    wash(color);
  }else{
    if(type==='ccd'||type==='paper')wash(type==='ccd'?'#8b9cb657':'#a978634d',.7);
    if(type==='halftone'||type==='xerox'){
      ctx.fillStyle=type==='xerox'?'#211e3097':'#332f4077';ctx.globalAlpha*=strength*.63;
      const step=Math.max(1.5,Math.min(w,h)*.017);
      for(let y=-h/2;y<h/2;y+=step)for(let x=-w/2;x<w/2;x+=step){
        ctx.beginPath();ctx.arc(x+(Math.round(y/step)%2)*step*.40,y,step*.18,0,TAU);ctx.fill();
      }
    }else{
      ctx.globalAlpha*=strength;
      for(let i=0;i<2800;i++){
        const px=random(i*3),py=random(i*3+1),light=random(i*3+2);
        ctx.fillStyle=light>.55?'#fff7ee53':'#18132349';
        const size=Math.min(w,h)*(.001+light*.003);
        ctx.fillRect(px*w-w/2,py*h-h/2,size,type==='paper'?size*.44:size);
      }
    }
  }ctx.restore();
}
