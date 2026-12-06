import {drawStudioMusic,MUSIC_MODES} from './studio-music.mjs';
function line(ctx,x,y,w,width=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineWidth=width;ctx.stroke();
}

function circle(ctx,x,y,r,fill){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill();}else ctx.stroke();
}

export function drawMotif(ctx,layer,w,h){
  const variant=layer.variant??0,ink=layer.ink,tint=layer.tint;
  ctx.scale(w/100,h/100);
  ctx.lineWidth=.42;ctx.strokeStyle=ink;ctx.fillStyle=tint;
  if(layer.motif==='slab'||layer.motif==='vellum'||layer.motif==='window'||layer.motif==='rule'){
    drawStudioPanel(ctx,layer.motif,ink,tint);return;
  }
  const motif=layer.motif;
  if(['chrome','xerox','tape'].includes(motif)){
    const count=motif==='tape'?4:12;
    for(let i=0;i<count;i++){
      ctx.save();ctx.translate(((i*43+17)%93)-46,((i*67+13)%94)-48);
      ctx.rotate(((i*19)%37-18)/10);
      if(motif==='chrome'){
        const g=ctx.createLinearGradient(-7,-4,8,5);
        g.addColorStop(0,'#45474f');g.addColorStop(.25,'#eaeef4');g.addColorStop(.5,'#848793');g.addColorStop(.66,'#fbfcff');g.addColorStop(1,'#53545d');
        ctx.strokeStyle=g;ctx.lineWidth=variant?1.6:.9;
        if(variant){for(let a=0;a<3;a++)line(ctx,-11,-3+a*3,22-a*2,1.6);}
        else {ctx.beginPath();ctx.ellipse(0,0,8,3.7,0,0,Math.PI*2);ctx.stroke();}
      }else if(motif==='xerox'){
        ctx.globalAlpha=.20;
        for(let j=0;j<8;j++)line(ctx,-14+j%3,j*.63,8+(j*7)%20,.23+j%2*.30);
      }else {
        ctx.globalAlpha=.62;ctx.fillRect(-13,-2.8,26,5.6);
        ctx.globalAlpha=.25;
        for(let j=-12;j<13;j+=2)line(ctx,j,-2,.7,.32);
      }
      ctx.restore();
    }
  }else if(['botanical','pearl','lace'].includes(motif)){
    for(let i=0;i<(motif==='pearl'?37:18);i++){
      const t=i/(motif==='pearl'?36:17)*Math.PI*2;
      const x=Math.cos(t+variant*.3)*44,y=Math.sin(t)*45;
      ctx.save();ctx.translate(x,y);ctx.rotate(t+Math.PI/2);
      if(motif==='pearl'){
        const g=ctx.createRadialGradient(-.5,-.7,.1,0,0,2);
        g.addColorStop(0,'#fff');g.addColorStop(.5,tint);g.addColorStop(1,'#837d8a70');
        circle(ctx,0,0,1+i%3*.23,g);
      }else if(motif==='botanical'){
        ctx.globalAlpha=.72;
        for(let p=0;p<4;p++){
          ctx.rotate(.60);ctx.beginPath();ctx.moveTo(0,0);
          ctx.bezierCurveTo(-3,-2,-2,-7,0,-8);ctx.bezierCurveTo(2,-7,3,-2,0,0);ctx.fill();ctx.stroke();
        }
      }else{
        for(let p=-1;p<=1;p++){
          ctx.beginPath();ctx.ellipse(p*2,0,1.8,4.4,p*.4,0,Math.PI*2);ctx.stroke();
        }
        circle(ctx,0,0,.7,ink);
      }
      ctx.restore();
    }
  }else if(['disc','record'].includes(motif)){
    ctx.save();ctx.translate(variant?-25:22,variant?26:-23);
    const g=ctx.createConicGradient?.(.3,0,0)??ctx.createLinearGradient(-31,0,31,0);
    ['#f6f8fa',tint,'#767e90','#eef2f4',tint,'#f6f8fa'].forEach((color,i)=>g.addColorStop(i/5,color));
    circle(ctx,0,0,25,g);ctx.globalAlpha=.35;
    for(let r=9;r<25;r+=.85)circle(ctx,0,0,r);
    circle(ctx,0,0,3,ink);ctx.restore();
  }else{
    ctx.strokeRect(-47,-47,94,94);
    if(['interface','timestamp','film'].includes(motif)){
      const top=motif==='film'?-44:-43;
      line(ctx,-46,top+4,92,.45);
      for(let i=0;i<15;i++){
        if(motif==='film'){
          ctx.fillRect(-44+i*6,top,3.6,2);ctx.fillRect(-44+i*6,42,3.6,2);
        }else if(i<3)circle(ctx,-42+i*3,top,1,ink);
      }
      ctx.font='2.6px Veil Mono, monospace';ctx.fillStyle=ink;
      ctx.fillText(motif==='timestamp'?'LOCAL ARCHIVE  /  01':motif==='film'?'FRAME 01   ▸   VÉIL.':'VÉIL.  /  CREATIVE WINDOW',-43,motif==='film'?48:top+10);
    }else{
      ctx.globalAlpha=.50;
      for(const y of [variant?-38:-31,variant?40:35])line(ctx,-47,y,94,.30);
      if(motif==='folio'){
        ctx.font='2.3px Veil Mono, monospace';ctx.fillStyle=ink;
        ctx.fillText('VÉIL.   /   STUDIO EDITION',-45,45);
      }
    }
  }
}

function panelPath(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
}

function drawCover(ctx,image,x,y,size,ink,bg){
  ctx.save();panelPath(ctx,x,y,size,size,2);ctx.clip();
  if(image){
    const edge=Math.min(image.width,image.height);
    ctx.drawImage(image.image,(image.width-edge)/2,(image.height-edge)/2,edge,edge,x,y,size,size);
  }else{
    const gradient=ctx.createLinearGradient(x,y,x+size,y+size);
    gradient.addColorStop(0,bg);gradient.addColorStop(1,ink);
    ctx.fillStyle=gradient;ctx.fillRect(x,y,size,size);ctx.strokeStyle='#fff8';ctx.lineWidth=.28;
    for(let i=0;i<7;i++){
      ctx.beginPath();ctx.ellipse(x+size*.53,y+size*.49,size*(.12+i*.045),size*.13,-.74+i*.11,0,Math.PI*2);ctx.stroke();
    }
  }
  ctx.restore();
}

const controlsInk=(ctx,ink)=>{ctx.fillStyle=ink;ctx.strokeStyle=ink;ctx.lineWidth=.46;};
function playerText(ctx,text,x,y,size,width,font='Veil Sans',align='left'){
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=size+'px '+font+', sans-serif';
  if(text)ctx.fillText(text,x,y,width);
}
function times(ctx,info,ink,x,y,width){
  controlsInk(ctx,ink);ctx.globalAlpha*=.42;line(ctx,x,y,width,.40);ctx.globalAlpha/=.42;
  const played=width*(info.progress??0);
  line(ctx,x,y,played,.69);circle(ctx,x+played,y,1.1,ink);
  playerText(ctx,info.elapsed??'',x,y+3.9,2.4,width/3,'Veil Mono');
  playerText(ctx,info.duration??'',x+width,y+3.9,2.4,width/3,'Veil Mono','right');
}
function triangle(ctx,x,y,r,direction){
  ctx.beginPath();ctx.moveTo(x-direction*r*.6,y-r);ctx.lineTo(x+direction*r,y);
  ctx.lineTo(x-direction*r*.6,y+r);ctx.closePath();ctx.fill();
}
function transport(ctx,x,y,ink,bg,r=4){
  controlsInk(ctx,ink);
  for(const side of [-1,1]){
    const spot=x+side*(r+5);
    triangle(ctx,spot,y,1.35,side);
    ctx.fillRect(spot+side*1.8-.2,y-1.4,.4,2.8);
  }
  circle(ctx,x,y,r,ink);ctx.fillStyle=bg;triangle(ctx,x+.15,y,r*.45,1);
}
function card(ctx,x,y,w,h,r,bg,ink){
  panelPath(ctx,x,y,w,h,r);ctx.fillStyle=bg;ctx.fill();
  ctx.strokeStyle=ink;ctx.lineWidth=.5;ctx.stroke();
}
function discFace(ctx,x,y,r,ink,bg,cover,vinyl){
  ctx.save();ctx.translate(x,y);
  const color=vinyl?(ctx.createConicGradient?.(.3,0,0)??ctx.createLinearGradient(-r,-r,r,r)):
    (ctx.createConicGradient?.(1.1,0,0)??ctx.createLinearGradient(-r,-r,r,r));
  const stops=vinyl?['#141315','#4f4b50','#101013','#303033','#141315']:
    ['#6f747c','#d9dbe8','#fff','#b4c6c3','#d7aeca','#f8faf8','#6f747c'];
  stops.forEach((item,i)=>color.addColorStop(i/(stops.length-1),item));
  circle(ctx,0,0,r,color);
  ctx.strokeStyle=vinyl?'#c6c1c04f':'#555c6548';ctx.lineWidth=.19;
  for(let groove=r*.23;groove<r;groove+=.66)circle(ctx,0,0,groove);
  const label=r*(vinyl?.36:.48);
  circle(ctx,0,0,label,bg);
  if(cover){
    ctx.save();ctx.beginPath();ctx.arc(0,0,label,0,Math.PI*2);ctx.clip();
    drawCover(ctx,cover,-label,-label,2*label,ink,bg);ctx.restore();
  }
  circle(ctx,0,0,1.35,'#f6f4ef');
  ctx.restore();
}

export function drawPlayer(ctx,layer,cover,w,h){
  if(MUSIC_MODES.includes(layer.style)){drawStudioMusic(ctx,layer,cover,w,h);return;}
  const info=layer.player??{},ink=info.ink??'#232225',bg=info.background??'#e2e2e4',genre=layer.style??'modern';
  // Normalized coordinates so the same artwork is used at thumbnail and export resolution.
  ctx.scale(w/100,h/70);
  const side=(x,y,large,width)=>playerText(ctx,info.title,x,y,large,width,'Veil Serif');
  const artist=(x,y,width)=>playerText(ctx,info.artist,x,y,3.6,width);
  if(genre==='cd'){
    card(ctx,-48,-34,96,68,2,'#f5f5f3d9',ink);
    ctx.strokeStyle='#87878e';ctx.lineWidth=.32;
    ctx.strokeRect(-46,-32,92,64);ctx.strokeRect(-44,-29,87,58);
    for(const y of [-22,13])ctx.strokeRect(-47,y,2,8);
    discFace(ctx,17,-4,27,ink,bg,cover,false);
    ctx.fillStyle=bg;ctx.fillRect(-40,-26,34,45);drawCover(ctx,cover,-37,-24,27,ink,bg);
    ctx.fillStyle=ink;side(-37,11,5.6,27);artist(-37,16,27);times(ctx,info,ink,-36,24,27);
    return;
  }
  if(genre==='vinyl'){
    discFace(ctx,19,-5,27,ink,bg,cover,true);
    card(ctx,-47,-32,53,52,1,bg,'#424044');
    drawCover(ctx,cover,-44,-29,47,ink,bg);
    ctx.fillStyle=ink;side(-46,24,6.2,48);artist(-46,30,48);
    times(ctx,info,ink,11,26,32);return;
  }
  if(genre==='pocket'){
    const aluminum=ctx.createLinearGradient(-40,0,39,0);
    ['#86868a',bg,'#fcfaf7',bg,'#919195'].forEach((color,i)=>aluminum.addColorStop(i/4,color));
    card(ctx,-32,-34,64,68,6,aluminum,'#626265');
    card(ctx,-26,-28,52,32,2,'#242427','#565759');
    drawCover(ctx,cover,-23,-25,24,ink,bg);
    ctx.fillStyle='#f0ede7';side(4,-22,5,18);artist(4,-14,18);
    times(ctx,info,'#eeeae2',4,-6,18);
    circle(ctx,0,19,12,'#f6f5f0');circle(ctx,0,19,5.4,bg);
    ctx.fillStyle=ink;triangle(ctx,.1,19,1.6,1);
    playerText(ctx,'MENU',0,10,2.7,10,'Veil Mono','center');
    ctx.fillStyle='#888';triangle(ctx,-8.2,19,1,-1);triangle(ctx,8.2,19,1,1);
    return;
  }
  if(genre==='mp3'){
    card(ctx,-49,-24,98,48,15,bg,'#737273');
    const screen=ctx.createLinearGradient(-34,-19,11,19);
    screen.addColorStop(0,'#c7d3b7');screen.addColorStop(1,'#a8b49d');
    card(ctx,-40,-16,57,32,4,screen,'#454a41');
    if(cover)drawCover(ctx,cover,-37,-12,18,ink,bg);
    ctx.fillStyle='#272d25';
    const x=cover?-16:-36,width=cover?29:48;
    playerText(ctx,info.title,x,-8,3.5,width,'Veil Mono');playerText(ctx,info.artist,x,-2,2.8,width,'Veil Mono');
    times(ctx,info,'#363e31',x,6,width);
    circle(ctx,31,0,9,'#333335');circle(ctx,31,0,5.4,bg);ctx.fillStyle=ink;triangle(ctx,31,0,1.8,1);
    ctx.strokeStyle='#89858a';for(let i=-2;i<=2;i++)line(ctx,22+i*1.35,19,1,.50);
    return;
  }
  if(genre==='glass'){
    const glaze=ctx.createLinearGradient(-48,-22,48,25);
    glaze.addColorStop(0,'#ffffffdf');glaze.addColorStop(.40,bg+'db');glaze.addColorStop(.81,bg+'8c');glaze.addColorStop(1,'#d4d7dfcb');
    card(ctx,-48,-23,96,46,9,glaze,'#ffffffcb');
    ctx.strokeStyle='#ffffff8c';line(ctx,-35,-21,68,.45);
    drawCover(ctx,cover,-44,-18,36,ink,bg);
    ctx.fillStyle=ink;side(-4,-11,6.2,45);artist(-4,-3,43);
    times(ctx,info,ink,-4,8,37);transport(ctx,38,6,ink,bg,3.2);
    return;
  }
  if(genre==='minimal'){
    ctx.fillStyle=bg;ctx.fillRect(-49,-26,98,52);
    if(cover)drawCover(ctx,cover,-45,-22,37,ink,bg);
    ctx.fillStyle=ink;const x=cover?-3:-43;
    side(x,-13,8,43-x);artist(x,-4,43-x);times(ctx,info,ink,x,9,Math.min(60,43-x));
    ctx.fillStyle=ink;triangle(ctx,36,18,1.15,1);
    return;
  }
  card(ctx,-49,-33,98,66,3,bg,ink);
  drawCover(ctx,cover,-44,-27,43,ink,bg);
  ctx.fillStyle=ink;side(4,-15,7.4,40);artist(4,-5,41);
  times(ctx,info,ink,4,6,39);transport(ctx,24,22,ink,bg,4.6);
  ctx.strokeStyle=ink;line(ctx,-44,23,41,.35);
}

function drawStudioPanel(ctx,kind,ink,tint){
  if(kind==='rule'){line(ctx,-50,0,100,.8);return;}
  if(kind==='slab'){ctx.fillRect(-49,-49,98,98);ctx.strokeRect(-48,-48,96,96);return;}
  if(kind==='window'){
    ctx.fillRect(-48,-48,96,96);
    ctx.lineWidth=1.4;ctx.strokeRect(-48,-48,96,96);
    line(ctx,-47,-31,94,.9);
    for(let index=0;index<3;index++)circle(ctx,-41+index*6,-39,1.5,ink);
    ctx.font='4.5px Veil Mono,monospace';ctx.fillStyle=ink;ctx.fillText('VÉIL / IMAGE VIEWER',-17,-37);
    line(ctx,-41,43,37,.55);
    return;
  }
  const sheen=ctx.createLinearGradient(-48,-48,49,52);
  sheen.addColorStop(0,ink);sheen.addColorStop(.21,tint+'bf');sheen.addColorStop(.52,tint+'4d');sheen.addColorStop(1,ink+'cf');
  panelPath(ctx,-49,-47,98,94,4);
  ctx.fillStyle=sheen;ctx.fill();ctx.stroke();
  ctx.globalAlpha*=.53;
  ctx.strokeStyle=ink;panelPath(ctx,-47,-45,94,90,3);ctx.stroke();
  for(let i=0;i<170;i++){
    const x=i*83.31%88-44,y=i*62.17%85-42.5;
    ctx.fillRect(x,y,.21+i%5*.13,.27);
  }
}
