import {contrast,blendColor,softImage,coverImage,DEFAULT_COLORS} from './chroma.mjs';
const TAU=Math.PI*2;
function ellipse(ctx,x,y,rx,ry=rx){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);ctx.fill();
}
function round(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));
}
function text(ctx,value,x,y,max,size,face='Veil Sans',align='left'){
  ctx.font=size+'px "'+face+'", sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.fillText(value,x,y,max);
}
function path(ctx,points){
  ctx.beginPath();
  for(const [i,[x,y]] of points.entries())if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  ctx.stroke();
}

export function glassSurface(ctx,w,h,options={}){
  const {opacity=.57,blur=.55,tint='#e2d3c8',radius=.08}=options;
  // Read a small copy of the already rendered canvas behind the panel, including photos and decorations.
  const transform=ctx.getTransform();
  const center=transform.transformPoint({x:0,y:0});
  const factor=Math.max(Math.hypot(transform.a,transform.b),Math.hypot(transform.c,transform.d));
  const extent=Math.ceil(Math.hypot(w,h)*factor/2)+3;
  const left=Math.max(0,Math.floor(center.x-extent)),top=Math.max(0,Math.floor(center.y-extent));
  const width=Math.min(ctx.canvas.width-left,2*extent),height=Math.min(ctx.canvas.height-top,2*extent);
  ctx.save();
  round(ctx,-w/2,-h/2,w,h,Math.min(w,h)*radius);
  ctx.clip();
  if(blur>0&&width>0&&height>0){
    const fragment=document.createElement('canvas'),scale=Math.min(1,280/Math.max(width,height));
    fragment.width=Math.max(1,Math.round(width*scale));fragment.height=Math.max(1,Math.round(height*scale));
    fragment.getContext('2d').drawImage(ctx.canvas,left,top,width,height,0,0,fragment.width,fragment.height);
    const soft=softImage(fragment,fragment.width,fragment.height,blur*.67);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    ctx.drawImage(soft,left,top,width,height);ctx.restore();
  }
  const glaze=ctx.createLinearGradient(-w/2,-h/2,w/2,h/2);
  const alpha=value=>Math.round(255*Math.min(1,value*opacity)).toString(16).padStart(2,'0');
  glaze.addColorStop(0,blendColor(tint,'#ffffff',.53)+alpha(.94));
  glaze.addColorStop(.54,tint+alpha(.66));glaze.addColorStop(1,blendColor(tint,'#ffffff',.25)+alpha(1));
  ctx.fillStyle=glaze;ctx.fillRect(-w/2,-h/2,w,h);ctx.restore();
  ctx.strokeStyle='#f8f5ef8c';ctx.lineWidth=Math.max(1,Math.min(w,h)*.007);
  round(ctx,-w/2,-h/2,w,h,Math.min(w,h)*radius);ctx.stroke();
}

export function drawPalette(ctx,layer,w,h,colors=DEFAULT_COLORS){
  if(layer.variant==='gradient')return;
  if(!colors.length)colors=DEFAULT_COLORS;
  const type=layer.variant??'glass',n=colors.length;
  const tall=['editorial','archive'].includes(type);
  const flat=type==='ribbon';
  const glass=['glass','floating'].includes(type);
  const base=layer.tint??colors[0];
  if(glass)glassSurface(ctx,w,h,{opacity:layer.glassOpacity??.55,blur:layer.glassBlur??.62,tint:base,radius:type==='floating'?.23:.09});
  else if(type==='editorial'||type==='poster'){
    ctx.fillStyle=blendColor(base,'#ffffff',.49);ctx.fillRect(-w/2,-h/2,w,h);
  }
  const cols=tall?1:flat?n:Math.min(n,n<=4?n:Math.ceil(n/2)),rows=Math.ceil(n/cols);
  const xStep=w*(tall?.82:.90)/cols,yStep=h*(tall?.88:.81)/rows;
  for(const [index,color] of colors.entries()){
    const x=(index%cols-(cols-1)/2)*xStep,y=(Math.floor(index/cols)-(rows-1)/2)*yStep;
    const box=Math.min(xStep*(flat?1:.59),yStep*(flat?.72:glass?.76:.70));
    ctx.fillStyle=color;
    const square=layer.swatchShape==='square'||['squares','ribbon','editorial','archive'].includes(type)&&layer.swatchShape!=='circle';
    if(square){
      if(flat)ctx.fillRect(x-xStep/2,y-h*.31,xStep+.5,h*.56);
      else ctx.fillRect(x-(tall?w*.38:box/2),y-box/2,tall?w*.47:box,box);
    }else ellipse(ctx,x,y-(layer.showHex===false?0:box*.16),box*.48);
    if(layer.showHex===false)continue;
    const ink=layer.ink??contrast(blendColor(base,'#ffffff',glass?.24:.48));
    ctx.fillStyle=flat?contrast(color):ink;
    const labelSize=Math.max(4,Math.min(xStep*.14,yStep*.245));
    text(ctx,color.toUpperCase(),tall?w*.13:x,tall?y:flat?y:y+box*.58,tall?w*.38:xStep*.94,labelSize,
      'Veil Mono',tall?'left':'center');
  }
}

function ornament(ctx){
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    for(let branch=0;branch<3;branch++){
      const shift=branch*8;
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(-34,-13+shift,9,-30+shift,4,-47+shift);
      ctx.bezierCurveTo(2,-56+shift,-15,-38+shift,-7,-33+shift);
      ctx.bezierCurveTo(4,-29+shift,7,-43+shift,-2,-39+shift);ctx.stroke();
    }
    ctx.restore();
  }
}
function trail(ctx,kind,points){
  if(kind==='dotFree'&&points?.length){
    for(let i=0;i<points.length-1;i++){
      const a=points[i],b=points[i+1],count=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])*22));
      for(let step=0;step<count;step++)ellipse(ctx,(a[0]+(b[0]-a[0])*step/count)*100,(a[1]+(b[1]-a[1])*step/count)*100,1.7);
    }
    return;
  }
  for(let i=0;i<24;i++){
    const t=i/24*TAU;
    const heart=kind==='dotHeart',curve=kind==='dotCurve'||kind==='dotFree';
    const x=heart?2.55*Math.sin(t)**3*16:curve?(i-11.5)*3.8:Math.cos(t)*41;
    const y=heart?-2.63*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-7:curve?Math.sin(t)*33:Math.sin(t)*41;
    ellipse(ctx,x,y,heart?2.65:curve?1.35+(i*5%8)*.22:2.1);
  }
}
export function drawComponent(ctx,layer,w,h,photo){
  const kind=layer.component,ink=layer.ink??'#f6f4ee',caption=layer.caption??'';
  if(['glass','calendar','weather','eye','bubble','lock','menu','message'].includes(kind)){
    glassSurface(ctx,w,h,{blur:layer.glassBlur??.57,opacity:layer.glassOpacity??.61,tint:layer.tint??'#ddd9d4',radius:.15});
  }
  ctx.scale(w/100,h/100);
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.60;
  if(kind==='frame'||kind==='frames'||kind==='viewfinder'){
    ctx.strokeRect(-46,-46,92,92);
    if(kind==='frames')ctx.strokeRect(-50,-42,92,92);
    if(kind==='viewfinder'){
      for(const [x,y] of [[-11,-14],[11,-14],[11,14],[-11,14]]){
        path(ctx,[[x*.68,y],[x,y],[x,y*.70]]);
      }
      text(ctx,caption,-42,39,82,4,'Veil Mono');
    }
  }else if(kind.startsWith('dot'))trail(ctx,kind,layer.points);
  else if(kind==='lights'){
    const radii=[1.2,1.8,2.6,4,5.8,3.6,2.6,5.9,7.4,6.1,4.2,2.7,1.8,1.2];
    radii.forEach((r,i)=>{
      ctx.save();ctx.globalAlpha*=.56+(i%3)*.13;
      ellipse(ctx,Math.sin(i*.53)*24-i*.5,-46+i*7.3,r);ctx.restore();
    });
  }else if(kind==='flourish')ornament(ctx);
  else if(kind==='staff'){
    ctx.lineWidth=.30;
    for(let y=-16;y<=16;y+=8)path(ctx,[[-48,y],[48,y]]);
    const notes=[[0,8],[13,-9],[21,-1],[34,12],[42,-10],[-13,0],[-27,12],[-37,-4]];
    for(const [i,[x,y]] of notes.entries()){
      ellipse(ctx,x,y,2.8,2.7);path(ctx,[[x+2.6,y],[x+2.6,y-21],[x+6.6,y-12]]);
      if(i===3)path(ctx,[[x+2.6,y-17],[x+6.8,y-8]]);
    }
  }else if(kind==='animal'){
    ctx.beginPath();ctx.moveTo(-38,8);ctx.quadraticCurveTo(-48,-14,-36,-23);
    ctx.lineTo(-33,-36);ctx.lineTo(-20,-25);ctx.lineTo(-8,-35);ctx.lineTo(-7,-15);
    ctx.bezierCurveTo(9,-25,23,-15,31,-7);ctx.bezierCurveTo(46,-26,34,-33,41,-42);
    ctx.bezierCurveTo(53,-42,48,-10,37,-1);ctx.bezierCurveTo(39,15,30,14,29,36);
    ctx.lineTo(22,36);ctx.lineTo(20,14);ctx.lineTo(4,16);ctx.lineTo(0,36);ctx.lineTo(-9,36);
    ctx.lineTo(-8,14);ctx.lineTo(-22,16);ctx.lineTo(-24,36);ctx.lineTo(-34,36);ctx.lineTo(-31,12);
    ctx.closePath();ctx.fill();ctx.clip();
    ctx.fillStyle='#d4cdd17b';
    for(let y=-34;y<39;y+=12)for(let x=-40;x<44;x+=12)ellipse(ctx,x+(y%2)*3,y,2.7);
  }else if(kind==='annotation'){
    path(ctx,[[-46,-30],[-18,14],[40,14]]);ellipse(ctx,-46,-30,1.6);ellipse(ctx,40,14,1.1);
    text(ctx,caption,-13,1,59,8,'Veil Serif');
  }else if(kind==='slab'){
    ctx.fillRect(-49,-49,98,98);
  }else if(kind==='index'){
    path(ctx,[[-46,-40],[46,-40]]);text(ctx,caption,0,6,90,10,'Veil Mono','center');
  }else{
    const light=['glass','weather','menu','message','calendar','bubble','eye','lock'].includes(kind);
    if(!light){
      round(ctx,-48,-47,96,94,5);ctx.fillStyle='#f3efeae8';ctx.fill();
      ctx.strokeStyle='#423e4366';ctx.stroke();ctx.fillStyle=ink;
    }else ctx.fillStyle=layer.ink&&layer.ink!=='#f8f6f0'?ink:'#302932';
    if(kind==='calendar'){
      text(ctx,caption,-39,-28,78,9,'Veil Mono');
      for(let i=0;i<28;i++)text(ctx,String(i+1),-35+i%7*11,-7+Math.floor(i/7)*12,10,6,'Veil Mono');
    }else if(kind==='lock'){
      text(ctx,caption||'21:36',0,-20,74,24,'Veil Serif','center');
      text(ctx,'quiet hours',0,10,90,8,'Veil Mono','center');
    }else if(kind==='menu'){
      ['Archive','Save image','Add to moodboard'].forEach((item,i)=>{
        text(ctx,item,-34,-23+i*24,68,7);path(ctx,[[-36,-12+i*24],[37,-12+i*24]]);
      });
    }else if(kind==='profile'||kind==='window'){
      text(ctx,caption||(kind==='profile'?'studio journal':'LOCAL ARCHIVE'),-40,-31,81,8,'Veil Mono');
      path(ctx,[[-46,-22],[46,-22]]);
      for(let i=0;i<3;i++){
        if(photo){
          ctx.save();round(ctx,-40+i*28,-8,22,24,3);ctx.clip();coverImage(ctx,photo.image,-40+i*28,-8,22,24);ctx.restore();
        }else ctx.strokeRect(-40+i*28,-8,22,24);
      }
      text(ctx,'PHOTO NOTES',-39,32,75,5,'Veil Mono');
    }else if(kind==='ticket'){
      text(ctx,caption||'TICKET / 06',-36,-26,74,10,'Veil Mono');
      text(ctx,'STUDIO JOURNAL',-36,-7,72,6,'Veil Mono');
      ctx.setLineDash([2,2]);path(ctx,[[-42,15],[42,15]]);ctx.setLineDash([]);
      for(let i=0;i<16;i++){ctx.fillRect(-34+i*4,23,i%3?1:2,13);}
    }else if(kind==='bubble'){
      if(photo){
        ctx.save();round(ctx,-30,-33,60,60,24);ctx.clip();coverImage(ctx,photo.image,-30,-33,60,60);ctx.restore();
      }
      ctx.fillStyle='#f8f2e8d4';ellipse(ctx,-34,37,6);ellipse(ctx,-46,47,3.3);
    }else if(kind==='eye'){
      ctx.beginPath();ctx.moveTo(-39,-2);ctx.quadraticCurveTo(-26,-25,-13,-2);ctx.quadraticCurveTo(-26,21,-39,-2);ctx.stroke();
      ellipse(ctx,-26,-2,3.4);text(ctx,caption,-5,-2,48,9,'Veil Sans');
    }else if(kind==='weather'){
      text(ctx,caption||'12°  /  Light rain',0,-6,83,15,'Veil Serif','center');
      text(ctx,'WEATHER JOURNAL',0,20,78,6,'Veil Mono','center');
    }else text(ctx,caption,0,0,85,12,'Veil Serif','center');
  }
}
