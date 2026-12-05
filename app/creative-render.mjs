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

export function drawPlayer(ctx,layer,cover,w,h){
  const info=layer.player??{},ink=info.ink??'#262930',bg=info.background??'#e2e2e4';
  const genre=layer.style??'modern';
  ctx.scale(w/100,h/64);
  ctx.strokeStyle=ink;ctx.lineWidth=.38;
  const disc=genre==='cd'||genre==='vinyl',compact=genre==='mp3'||genre==='pocket',minimal=genre==='minimal';
  let labelX=compact?-26:-43,labelY=compact?-15:minimal?-12:disc?10:0,captionWidth=compact?50:86;
  if(genre!=='minimal'){
    panelPath(ctx,compact?-32:-49,-31,compact?64:98,62,genre==='glass'?10:compact?9:4);
    const metal=ctx.createLinearGradient(-40,-31,35,33);
    metal.addColorStop(0,genre==='glass'?'#ffffffbc':bg);
    metal.addColorStop(.42,genre==='glass'?bg+'65':bg);
    metal.addColorStop(1,genre==='glass'?'#b4becc72':bg);
    ctx.fillStyle=metal;ctx.fill();ctx.stroke();
  }
  if(disc){
    ctx.save();ctx.translate(genre==='vinyl'?17:4,-11);
    if(genre==='cd'){
      const discColor=ctx.createConicGradient?.(.1,0,0)??ctx.createLinearGradient(-18,0,18,0);
      ['#e2eaef','#a7afc3','#eccee5','#bcdcd9','#f7f5f3','#e2eaef'].forEach((color,i)=>discColor.addColorStop(i/5,color));
      circle(ctx,0,0,17,discColor);
    }else circle(ctx,0,0,17,'#202127');
    ctx.strokeStyle=genre==='cd'?'#72728865':'#65667190';
    for(let i=5;i<17;i+=1.05)circle(ctx,0,0,i);
    if(cover)drawCover(ctx,cover,-4,-4,8,ink,bg);
    else circle(ctx,0,0,3.5,bg);
    circle(ctx,0,0,1.4,ink);
    ctx.restore();
    if(genre==='vinyl')drawCover(ctx,cover,-43,-25,26,ink,bg);
  }else if(compact){
    panelPath(ctx,-27,-24,54,28,3);ctx.fillStyle=genre==='mp3'?'#bfd1b2':'#edf1f5';ctx.fill();ctx.stroke();
    if(genre==='pocket'){
      circle(ctx,0,17,9.5);circle(ctx,0,17,5.2);line(ctx,-2,17,4,.45);
    }else {
      for(const x of [-15,0,15])circle(ctx,x,17,x===0?7:4);
    }
    if(cover)drawCover(ctx,cover,14,-20,10,ink,bg);
    captionWidth=cover?36:50;
  }else if(!minimal){
    drawCover(ctx,cover,-43,-23,26,ink,bg);
    labelX=-11;labelY=-14;captionWidth=53;
    ctx.globalAlpha=.42;
    for(let i=0;i<28;i++){
      const amplitude=1+Math.sin(i*.76)**2*(3+i%4);
      ctx.beginPath();ctx.moveTo(labelX+i*1.76,11-amplitude/2);ctx.lineTo(labelX+i*1.76,11+amplitude/2);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }else if(cover){
    drawCover(ctx,cover,-43,-22,24,ink,bg);labelX=-13;captionWidth=56;
  }
  ctx.fillStyle=ink;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.font=(compact?'5.4':'7.5')+'px Veil Serif, Songti SC, serif';
  ctx.fillText(info.title??'',labelX,labelY,captionWidth);
  ctx.font=(compact?'3.6':'4.2')+'px Veil Sans, PingFang SC, sans-serif';
  ctx.fillText(info.artist??'',labelX,labelY+7,captionWidth);
  const y=compact?0:21,left=compact?-25:-42,length=compact?50:84;
  ctx.globalAlpha=.32;line(ctx,left,y,length,.55);ctx.globalAlpha=1;
  const position=left+length*(info.progress??0);
  line(ctx,left,y,position-left,.85);circle(ctx,position,y,1.1,ink);
  if(!compact){
    ctx.font='3.6px Veil Mono, monospace';ctx.fillText(info.duration??'',35,27,9);
    circle(ctx,0,27,2.9);ctx.beginPath();ctx.moveTo(-.6,25.8);ctx.lineTo(1.1,27);ctx.lineTo(-.6,28.2);ctx.fill();
  } else {
    ctx.font='2.7px Veil Mono, monospace';ctx.fillText(info.duration??'',16,25,9);
  }
}
