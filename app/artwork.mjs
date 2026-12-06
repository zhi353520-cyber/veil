import {STUDIO_ART,drawStudioArt} from './studio-stock.mjs';
const TAU=Math.PI*2;
const sets=[
  ['银饰','chain',['双列短链','细长编链','垂弧手链','交错银链','大号扣环','双弧项链']],
  ['银饰','gem',['马眼切割','方形主石','六芒切面','盾形切割','水滴坠饰','多面簇钻']],
  ['羽翼与花','wing',['展翼','左折羽翼','右折羽翼','单片长羽','交叠羽冠','弧形双翅']],
  ['羽翼与花','flower',['六瓣百合','双生百合','垂首花苞','珠光花瓣','花茎剪影','三花小束']],
  ['羽翼与花','pearl',['单圈珠环','双圈珠链','新月珠链','散落珍珠','垂落珠串','珍珠蝴蝶结']],
  ['布纹与纸','lace',['椭圆蕾丝','双层织边','波点薄纱','斜纹斑马','横幅蕾丝','折角蕾丝']],
  ['布纹与纸','paper',['毛边信纸','横纹手账','撕角票据','半透明胶带','灰银标签','负片胶卷']],
  ['数码与胶片','disc',['虹彩光盘','半透备用盘','黑胶唱片','迷你光盘','双叠圆盘','唱片标签']],
  ['数码与胶片','device',['便携耳机','掌上数码相机','随身音响','磁带盒','数码显示屏','复古取景器']],
  ['符号与纹理','symbol',['睫毛剪影','斜织蜘蛛网','对称蝴蝶','流光十字','轨道星群','叠影黑星']],
  ['符号与纹理','print',['重影字样','扫描标题','签名波纹','打印日期','复印网点','错版编号']],
  ['银饰','metalwork',['银铸花坠','珍珠别针','雕花十字']],
  ['布纹与纸','atelier',['刺绣织片','压花玻璃','扫描叠纸','纤维胶带']],
  ['数码与胶片','pressing',['透明唱片盒','网点银盘']]
];
export const ARTWORK=sets.flatMap(([category,type,names])=>names.map((name,variant)=>({id:type+'-'+variant,name,category,type,variant}))).concat(STUDIO_ART);
const assets=new Map(ARTWORK.map(item=>[item.id,item]));
const silver=['#22232c','#9293a0','#f9f8ff','#a2a4b6','#f4f6fc','#555762'];

function metal(ctx,w,h,tint){
  const gradient=ctx.createLinearGradient(-w,-h,w,h);
  silver.forEach((color,i)=>gradient.addColorStop(i/(silver.length-1),i===3&&tint?tint:color));
  return gradient;
}
function ellipse(ctx,x,y,w,h,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,TAU);
}
function coords(count,rx,ry,angle=-Math.PI/2){
  return Array.from({length:count},(_,i)=>[Math.cos(angle+i*TAU/count)*rx,Math.sin(angle+i*TAU/count)*ry]);
}
function polygon(ctx,points){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
}
function drawChain(ctx,v,tint){
  const rings=[12,16,11,14,5,21][v];
  for(let i=0;i<rings;i++){
    const t=i/(rings-1),x=(t-.5)*86;
    const y=[Math.sin(t*Math.PI)*12,Math.sin(t*TAU)*13,Math.cos(x/19)*24,Math.sin(t*TAU*.72)*24,Math.sin(t*TAU)*4,Math.sin(t*TAU*1.1)*23][v];
    const length=(v===4?12:v===1?4:6),depth=(i%2?1.6:3.6)+(v===4?2:0);
    const angle=i%2?.16:-.26;ellipse(ctx,x,y,length,depth,angle);
    ctx.lineWidth=2.8;ctx.strokeStyle='#23232f';ctx.stroke();
    ctx.lineWidth=1.75;ctx.strokeStyle=metal(ctx,45,14,tint);ctx.stroke();
    ctx.lineWidth=.36;ctx.strokeStyle='#fff9';ellipse(ctx,x-.2,y-.75,length,depth,angle);ctx.stroke();
    ctx.lineWidth=.30;ctx.strokeStyle='#15111a99';ellipse(ctx,x+.1,y+.7,length*.88,depth*.88,angle);ctx.stroke();
    const shineX=x+length*.56,shineY=y-depth*.84;
    ellipse(ctx,shineX,shineY,v===4?1:.43,.35,-.3);ctx.fillStyle='#ffffffe8';ctx.fill();
  }
}
function drawGem(ctx,v,tint){
  const outer=coords([8,4,6,5,12,9][v],v===0?21:35,v===3?30:39,v===1?Math.PI/4:-Math.PI/2);
  if(v===4)outer.forEach((point,i)=>point[0]*=.67+(1-i/12)*.39);
  const inner=outer.map(([x,y])=>[x*.55,y*.52]);
  for(const [i,point] of outer.entries()){
    const j=(i+1)%outer.length;
    polygon(ctx,[point,outer[j],inner[j],inner[i]]);
    ctx.fillStyle=metal(ctx,(i%3-1)*25+4,(i%5-2)*14+3,tint);ctx.fill();
    ctx.strokeStyle='#f8f7ffb3';ctx.lineWidth=.36;ctx.stroke();
    polygon(ctx,[inner[i],inner[j],[v-3,5-v]]);
    ctx.fillStyle=silver[(i+2)%silver.length];ctx.globalAlpha*=.72;ctx.fill();ctx.globalAlpha/=.72;ctx.stroke();
  }
}
function drawWing(ctx,v,tint){
  const sides=v===1||v===3?[-1]:v===2?[1]:[-1,1];
  for(const side of sides){
    for(let i=10;i>=0;i--){
      ctx.save();ctx.scale(side,1);
      ctx.translate(4+i*2.8,-24+i*3.05);
      ctx.rotate(.93+i*.113+(v===4?.5:0));
      const length=(37-i*1.3)*(v===3?1.32:1),width=4.6-i*.21;
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-width,-6,-width*1.4,-length*.7,0,-length);
      ctx.bezierCurveTo(width*.85,-length*.67,width,-9,0,0);
      const g=ctx.createLinearGradient(-width,0,width,0);
      g.addColorStop(0,tint??'#9392ad');g.addColorStop(.46,'#fbf8ff');g.addColorStop(1,'#b1aabd');
      ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#5d506770';ctx.lineWidth=.35;ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-2);ctx.quadraticCurveTo(-width*.37,-length*.56,0,-length+2);ctx.stroke();
      for(let vein=3;vein<length*.78;vein+=2){
        ctx.beginPath();ctx.moveTo(-.4,-vein);ctx.lineTo(-width*.72,-vein-3);
        ctx.moveTo(.1,-vein);ctx.lineTo(width*.64,-vein-2.5);
        ctx.lineWidth=.19;ctx.strokeStyle='#756c843f';ctx.stroke();
      }
      ctx.restore();
    }
  }
}
function drawFlower(ctx,v,tint){
  const blooms=v===1?[[-20,3,.76],[16,-12,.81]]:v===5?[[-17,3,.67],[15,-13,.70],[23,21,.48]]:[[v===4?4:0,-5,v===2?.63:1]];
  for(const [x,y,scale] of blooms){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.strokeStyle=tint??'#77767a';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(1,4);ctx.quadraticCurveTo(12,17,-9,48);ctx.stroke();
    for(let i=0;i<(v===2?4:6);i++){
      ctx.rotate(TAU/(v===2?4:6));
      const l=24+(i*5)%12;
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-11,-8,-12,-l*.81,0,-l);ctx.bezierCurveTo(10,-l*.87,11,-9,0,0);
      const g=ctx.createLinearGradient(-7,-l,6,1);
      g.addColorStop(0,'#fdfbf9');g.addColorStop(.56,tint??'#efe6df');g.addColorStop(1,'#968397');
      ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#9d849470';ctx.lineWidth=.42;ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-2);ctx.quadraticCurveTo(-4,-l*.52,0,-l+2);ctx.stroke();
    }
    for(const [sx,sy] of coords(7,5,5)){
      ctx.beginPath();ctx.arc(sx,sy,1.65,0,TAU);ctx.fillStyle='#b99459';ctx.fill();
    }
    ctx.restore();
  }
}
function drawPearl(ctx,v,tint){
  const layout=[coords(24,35,30),[...coords(23,38,28),...coords(17,29,21)],
    coords(32,33,30).slice(3,24),coords(6,18,16).concat(coords(9,37,31)),
    Array.from({length:17},(_,i)=>[(i%3-1)*14,Math.floor(i/3)*11-30+i%3*5]),
    coords(13,20,13).map(([x,y])=>[x-19,y]).concat(coords(13,20,13).map(([x,y])=>[x+19,y]))][v];
  layout.forEach(([x,y],i)=>{
    const radius=2.9+(i*5%11)*.12;
    const grad=ctx.createRadialGradient(x-1.1,y-1.5,.14,x,y,radius);
    grad.addColorStop(0,'#fff');grad.addColorStop(.35,'#f3edf2');grad.addColorStop(.78,tint??'#c0b6cb');grad.addColorStop(1,'#756877');
    ellipse(ctx,x,y,radius,radius);ctx.fillStyle=grad;ctx.fill();
    ellipse(ctx,x-.9,y-1.3,radius*.24,radius*.17,-.31);ctx.fillStyle='#fffe';ctx.fill();
  });
}
function drawLace(ctx,v,tint){
  ctx.strokeStyle=tint??'#9a8598';ctx.lineWidth=.62;
  const pts=v===4?Array.from({length:16},(_,i)=>[-43+i*5.7,i%2*4]):coords(v===1?36:24,40,v===5?22:33);
  if(v===2||v===3){
    ctx.save();ellipse(ctx,0,0,44,36,v===3?.31:0);ctx.clip();
    ctx.fillStyle=tint??'#5e5365';
    for(let y=-39;y<44;y+=6)for(let x=-45;x<48;x+=6){
      if(v===2){
        ellipse(ctx,x+y%3,y,.91,.92);ctx.fill();
      }else{
        ctx.beginPath();ctx.moveTo(x-4,y);ctx.bezierCurveTo(x+10,y-11,x+10,y+1,x+1,y+4);
        ctx.lineWidth=.8+(x+48)%2.8;ctx.stroke();
      }
    }
    ctx.restore();
  }
  for(const [i,[x,y]] of pts.entries()){
    const a=(i/pts.length)*TAU;
    for(let j=0;j<3;j++){
      ellipse(ctx,x+Math.cos(a+j*.4)*j,y+Math.sin(a+j*.4)*j,3.4,5+j*.6,a+j*.34);ctx.stroke();
    }
  }
}
function drawPaper(ctx,v,tint){
  const w=v===3?45:39,h=v===3?12:v===5?22:31;
  const edge=Array.from({length:24},(_,i)=>[-w+2*w*i/23,-h+((i*7)%11)*.49]);
  polygon(ctx,edge.concat(edge.slice().reverse().map(([x,y])=>[x,-y])));
  const g=ctx.createLinearGradient(-w,-h,w,h);
  g.addColorStop(0,v===5?'#221e24':tint??'#d8d0c9');
  g.addColorStop(.48,v===5?'#61545a':v===3?'#eabc817d':'#f3ece6');
  g.addColorStop(1,v===5?'#1e1c21':v===3?'#d5a97499':'#bbb3b3');
  ctx.fillStyle=g;ctx.fill();ctx.save();ctx.clip();
  for(let i=0;i<1330;i++){
    const x=((i*83.44)%2)*w-w,y=((i*61.71)%2)*h-h;
    ctx.fillStyle=i%3?'#fff1':'#28212819';ctx.fillRect(x,y,.18+i%6*.12,.26);
  }
  if(v===1||v===2)for(let y=-20;y<h;y+=5){ctx.fillStyle='#554c4c28';ctx.fillRect(-w,y,2*w,.34);}
  if(v===5)for(let x=-36;x<38;x+=7)for(const y of [-17,15]){
    ctx.fillStyle='#f1e8d0';ctx.fillRect(x,y,4,2.5);
  }
  ctx.restore();
}
function drawDisc(ctx,v,tint){
  const centers=v===4?[[-14,4,28],[18,-10,25]]:[[0,0,v===3?29:41]];
  for(const [x,y,r] of centers){
    ctx.save();ctx.translate(x,y);
    const gradient=ctx.createConicGradient?.(.87,0,0)??ctx.createLinearGradient(-r,-r,r,r);
    [tint??'#d7d9e2','#f7f8ff','#a6aece','#dfb3d3','#adced0',tint??'#d7d9e2'].forEach((c,i)=>gradient.addColorStop(i/5,c));
    ellipse(ctx,0,0,r,r);ellipseHole(ctx,r*.085);
    ctx.fillStyle=v===2?'#29252e':v===5?'#b5a4a7':gradient;ctx.fill('evenodd');
    ctx.strokeStyle=v===2?'#d7bdd04f':'#615f7a38';ctx.lineWidth=.31;
    for(let j=7;j<r;j+=.85){ellipse(ctx,0,0,j,j);ctx.stroke();}
    ellipse(ctx,0,0,r*.28,r*.28);ctx.stroke();
    ctx.restore();
  }
}
function ellipseHole(ctx,r){
  ctx.moveTo(r,0);ctx.arc(0,0,r,0,TAU);
}
function device(ctx,v,tint){
  ctx.strokeStyle=tint??'#5d606f';
  if(v===0){
    ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-27,22);ctx.bezierCurveTo(-44,-42,42,-48,30,22);ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle='#eeeafa';ctx.stroke();
    for(const x of [-31,31]){
      ellipse(ctx,x,20,9,15,x/130);ctx.fillStyle=metal(ctx,33,20,tint);ctx.fill();ctx.stroke();
    }
    return;
  }
  ctx.beginPath();ctx.roundRect(-42,-27,84,54,v===3?4:10);
  ctx.fillStyle=metal(ctx,28,41,tint);ctx.fill();ctx.stroke();
  if(v===1||v===5){
    for(let i=0;i<7;i++){
      ellipse(ctx,8,1,21-i*2.3,21-i*2.3);ctx.fillStyle=silver[(i+2)%6];ctx.fill();ctx.stroke();
    }
    ctx.fillStyle='#222432';ctx.fillRect(-31,-16,15,6);
  }else {
    ctx.beginPath();ctx.roundRect(-29,-18,58,v===4?28:18,4);
    ctx.fillStyle=v===3?'#26252b':'#849b8b';ctx.fill();ctx.stroke();
    if(v===3)for(const x of [-17,17]){ellipse(ctx,x,-9,7,7);ctx.fillStyle='#dce1d9';ctx.fill();ctx.stroke();}
    else {
      ctx.font='8px Veil Mono, monospace';ctx.fillStyle='#23352e';ctx.fillText(v===4?'00:03:48':'▸  VÉIL.',-25,-7);
    }
    for(let x=-27;x<32;x+=9){ellipse(ctx,x,18,2.3,2.3);ctx.stroke();}
  }
}
function symbol(ctx,v,tint){
  ctx.strokeStyle=tint??'#26242d';ctx.fillStyle=ctx.strokeStyle;
  if(v===0){
    ctx.beginPath();ctx.moveTo(-41,3);ctx.quadraticCurveTo(1,-40,41,3);ctx.quadraticCurveTo(0,35,-41,3);ctx.stroke();
    ellipse(ctx,0,1,13,13);ctx.stroke();ellipse(ctx,0,1,7,7);ctx.fill();
    for(let i=-6;i<=6;i++){
      ctx.beginPath();ctx.moveTo(i*6,-15+i*i*.46);ctx.quadraticCurveTo(i*6+4,-21+i*i*.43,i*6+5,-28+i*i*.41);ctx.stroke();
    }
  }else if(v===1){
    const points=coords(11,43,40,.32);
    for(const [x,y] of points){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();}
    for(let level=1;level<7;level++){
      const factor=level/7;ctx.beginPath();
      points.forEach(([x,y],i)=>{
        const [prevX,prevY]=points[(i+points.length-1)%points.length];
        if(!i)ctx.moveTo(prevX*factor,prevY*factor);
        ctx.quadraticCurveTo((x+prevX)*factor*.40,(y+prevY)*factor*.43,x*factor,y*factor);
      });
      ctx.stroke();
    }
  }else if(v===2){
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      ctx.beginPath();ctx.moveTo(1,0);ctx.bezierCurveTo(12,-32,38,-46,41,-27);
      ctx.bezierCurveTo(47,-10,20,-4,25,1);ctx.bezierCurveTo(39,30,11,43,1,0);
      ctx.fillStyle=metal(ctx,25,32,tint);ctx.fill();ctx.stroke();
      for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(2,0);ctx.quadraticCurveTo(20,i*4-14,32,i*8-31);ctx.stroke();}
      ctx.restore();
    }
  }else {
    const n=v===3?4:v===4?6:5;
    for(let j=0;j<(v===3?3:5);j++){
      const points=coords(n*2,39-j*5,42-j*6).map(([x,y],i)=>[x*(i%2?.19:1)+j*1.1,y*(i%2?.29:1)]);
      polygon(ctx,points);ctx.stroke();
    }
  }
}
function print(ctx,v,tint){
  ctx.strokeStyle=tint??'#40303b';ctx.fillStyle=ctx.strokeStyle;
  if(v===2){
    for(let offset=0;offset<5;offset++){
      ctx.beginPath();ctx.moveTo(-43,15+offset);
      for(let j=-43;j<39;j+=11)ctx.quadraticCurveTo(j+8,-28+((j*13)%29),j+12,11-Math.sin(j)*15);
      ctx.stroke();
    }
    return;
  }
  ctx.font=(v===1?'21px Veil Gothic, serif':'18px Veil Mono, monospace');
  ctx.textAlign='center';ctx.textBaseline='middle';
  const value=['DOUBLE','ARCHIVE','','08:24:06','PRINT','NO. 150'][v];
  for(let line=-24;line<26;line++){
    ctx.save();ctx.beginPath();ctx.rect(-45,line,90,1);ctx.clip();
    ctx.fillText(value,Math.sin(line*.9+v)*v+(line%5===0?4:0),v===3?2:-3,90);
    ctx.restore();
  }
  for(let i=0;i<120;i++){
    ctx.globalAlpha=.20;ctx.fillRect(i*31.81%86-43,i*19.51%55-27,.45+i%4*.27,.38);
  }
}

function metalwork(ctx,v,tint){
  const color=metal(ctx,22,37,tint??'#a2989d');
  ctx.strokeStyle='#534d55';
  if(v===1){
    ctx.lineWidth=2.9;ellipse(ctx,0,8,35,17,-.36);ctx.stroke();
    ctx.lineWidth=1.95;ctx.strokeStyle=color;ctx.stroke();
    for(let i=0;i<13;i++){
      const x=-34+i*5.4,y=9+Math.sin(i*.41)*13;
      const pearl=ctx.createRadialGradient(x-1,y-1,.3,x,y,3.6);
      ['#fff','#eee6e8','#b4a3ad','#665b66'].forEach((c,j)=>pearl.addColorStop(j/3,c));
      ellipse(ctx,x,y,3.55,3.1,-.3);ctx.fillStyle=pearl;ctx.fill();
    }
    return;
  }
  ctx.fillStyle=color;
  const lobes=v===0?6:4;
  for(let i=0;i<lobes;i++){
    ctx.save();ctx.rotate((i*TAU)/lobes);
    const length=v===0?33:i===2?39:29;
    ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,2);
    ctx.bezierCurveTo(-8,-length*.40,-17,-length*.81,-7,-length*.92);
    ctx.bezierCurveTo(-6,-length*1.12,7,-length*1.10,7,-length*.92);
    ctx.bezierCurveTo(18,-length*.86,8,-length*.29,4,2);ctx.closePath();
    ctx.fill();ctx.stroke();
    for(let j=-4;j<=4;j+=2){
      ctx.beginPath();ctx.moveTo(j*.57,-5);ctx.quadraticCurveTo(j*2,-length*.68,j*.76,-length*.91);
      ctx.lineWidth=.42;ctx.strokeStyle=j%4===0?'#ffffffa9':'#574c6280';ctx.stroke();
    }
    ctx.restore();
  }
  ellipse(ctx,0,0,6,6);ctx.fillStyle='#c1ad9e';ctx.fill();ctx.stroke();
  ellipse(ctx,-1,-1,2.3,2.1);ctx.fillStyle='#fff';ctx.fill();
}
function atelier(ctx,v,tint){
  if(v===0){
    ctx.strokeStyle=tint??'#a8999a';ctx.lineWidth=.38;
    for(let row=0;row<5;row++){
      for(let col=0;col<4;col++){
        const x=-36+col*24+(row%2?2:0),y=-36+row*17;
        ctx.save();ctx.translate(x,y);
        for(let j=0;j<6;j++){
          ctx.rotate(TAU/6);ellipse(ctx,0,-4,1.9,4.7);ctx.stroke();
          ellipse(ctx,0,-4,1.1,3.8);ctx.stroke();
        }
        ctx.beginPath();ctx.moveTo(-11,2);ctx.quadraticCurveTo(0,17,11,2);ctx.stroke();
        for(let dx=-8;dx<12;dx+=3){ctx.beginPath();ctx.moveTo(dx,5);ctx.lineTo(dx+2,9);ctx.stroke();}
        ctx.restore();
      }
    }
    return;
  }
  if(v===1){
    const sheen=ctx.createLinearGradient(-30,-39,37,36);
    ['#e9e7f07a','#f7f0f0b3',tint?tint+'68':'#c3b6ce5f','#faebe93c','#fff9'].forEach((color,index)=>sheen.addColorStop(index/4,color));
    ctx.beginPath();ctx.roundRect(-39,-33,78,66,9);ctx.fillStyle=sheen;ctx.fill();ctx.strokeStyle='#c6bcc7c9';ctx.stroke();
    ctx.save();ctx.clip();
    for(let i=0;i<32;i++){
      ctx.beginPath();ctx.moveTo(-44+i*3.3,39);ctx.bezierCurveTo(-29+i*1.7,1,-38+i*4,-7,-44+i*3, -39);
      ctx.lineWidth=i%5===0?.9:.42;ctx.strokeStyle=i%2?'#ffffffb0':'#a99eb582';ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if(v===2){
    ctx.save();ctx.rotate(-.11);drawPaper(ctx,0,tint);ctx.rotate(.25);ctx.scale(.84,.84);drawPaper(ctx,1,tint);ctx.restore();
    ctx.strokeStyle='#37323353';
    for(let y=-25;y<28;y+=2){ctx.beginPath();ctx.moveTo(-27,y);ctx.lineTo(33,y+.35*Math.sin(y));ctx.lineWidth=.35;ctx.stroke();}
  }else{
    ctx.save();ctx.rotate(-.25);drawPaper(ctx,3,tint);ctx.restore();
    ctx.strokeStyle='#f8f0e985';
    for(let i=0;i<45;i++){
      const y=i*.53-12;ctx.beginPath();ctx.moveTo(-39,y+10);ctx.quadraticCurveTo(3,y-2,40,y-10);
      ctx.lineWidth=.24;ctx.stroke();
    }
  }
}
function pressing(ctx,v,tint){
  if(v===0){
    ctx.beginPath();ctx.roundRect(-43,-41,86,82,4);ctx.fillStyle='#e4e3e767';ctx.fill();ctx.strokeStyle='#a5a3a7';ctx.stroke();
    ctx.strokeRect(-40,-38,80,76);
    for(const x of [-39,36])for(const y of [-31,22])ctx.strokeRect(x,y,4,8);
  }
  ctx.save();ctx.scale(.88,.88);drawDisc(ctx,v===0?1:0,tint);ctx.restore();
  ctx.fillStyle='#f5f2efdb';
  for(let y=-26;y<=27;y+=5)for(let x=-29;x<=29;x+=5){
    if(Math.hypot(x,y)<33&&Math.hypot(x,y)>9){
      ellipse(ctx,x+(Math.abs(y)%2)*1.5,y,v===0?.77:.51,v===0?.77:.51);ctx.fill();
    }
  }
}
const renderers={chain:drawChain,gem:drawGem,wing:drawWing,flower:drawFlower,pearl:drawPearl,lace:drawLace,
  paper:drawPaper,disc:drawDisc,device,symbol,print,metalwork,atelier,pressing};
export function drawArtwork(ctx,id,w,h,tint,pixel){
  const item=assets.get(id);
  if(!item)return;
  if(item.type==='raster'){drawStudioArt(ctx,item,w,h,tint,pixel);return;}
  const scale=Math.min(w,h)/100;
  ctx.save();ctx.scale(scale,scale);ctx.lineWidth=.85;
  renderers[item.type](ctx,item.variant,tint);
  ctx.restore();
}
