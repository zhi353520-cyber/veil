import {colorsFor,contrast,blendColor,softImage,coverImage} from './chroma.mjs';
import {glassSurface} from './studio-render.mjs';
export const MUSIC_MODES=['native','adaptive','floating','mini','lock','album','editorial','digital'];

function label(ctx,text,x,y,size,width,style=''){
  ctx.font=style+size+'px "Veil Sans", sans-serif';
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(text,x,y,width);
}
function line(ctx,x,y,width,thickness=.34){
  ctx.lineWidth=thickness;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+width,y);ctx.stroke();
}
function image(ctx,cover,x,y,w,h,bg,round=4){
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,round);ctx.clip();
  ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);
  if(cover)coverImage(ctx,cover.image,x,y,w,h);
  else{
    const light=ctx.createLinearGradient(x,y,x+w,y+h);
    light.addColorStop(0,bg);light.addColorStop(.5,blendColor(bg,'#ffffff',.16));light.addColorStop(1,'#292931');
    ctx.fillStyle=light;ctx.fillRect(x,y,w,h);
    ctx.fillStyle='#eee7e3';label(ctx,'SILVER HOURS',x+w*.09,y+h*.88,w*.085,w*.85,'500 ');
  }
  ctx.restore();
}
function triangle(ctx,x,y,r,side=1){
  ctx.beginPath();ctx.moveTo(x-r*side*.7,y-r);ctx.lineTo(x+r*side,y);
  ctx.lineTo(x-r*side*.7,y+r);ctx.closePath();ctx.fill();
}
function transport(ctx,x,y,info,spacing=17,size=3){
  if(info.controls===false)return;
  triangle(ctx,x-spacing,y,size*.68,-1);triangle(ctx,x-spacing-size*.79,y,size*.68,-1);
  triangle(ctx,x+spacing,y,size*.68);triangle(ctx,x+spacing+size*.79,y,size*.68);
  if(info.paused===false){
    ctx.fillRect(x-size*.73,y-size,1.6*size/3,size*2);ctx.fillRect(x+size*.30,y-size,1.6*size/3,size*2);
  }else triangle(ctx,x,y,size);
}
function progress(ctx,info,x,y,w){
  ctx.save();ctx.globalAlpha*=.37;line(ctx,x,y,w,.68);ctx.restore();
  line(ctx,x,y,w*(info.progress??.33),.85);
  label(ctx,info.elapsed??'0:00',x,y+3.9,2.9,18);
  ctx.textAlign='right';ctx.font='2.9px "Veil Mono", monospace';ctx.fillText(info.duration??'',x+w,y+3.9,18);
}
function volume(ctx,x,y,w,info){
  if(info.volume===false)return;
  ctx.save();ctx.globalAlpha*=.45;line(ctx,x,y,w,.53);ctx.restore();line(ctx,x,y,w*.58,.78);
  ctx.beginPath();ctx.arc(x+w*.58,y,.85,0,2*Math.PI);ctx.fill();
}
export function drawStudioMusic(ctx,layer,cover,width,height){
  const info=layer.player??{},style=layer.style;
  const tones=colorsFor([cover],5);
  const adaptive=style==='adaptive'||style==='lock'||style==='native';
  const bg=info.customBackground?info.background:adaptive?(tones.at(-1)??'#25232c'):(info.background??'#e3ddd7');
  const second=info.gradient??(adaptive?(tones[Math.floor(tones.length/2)]??bg):bg);
  const ink=info.customInk?info.ink:contrast(bg);
  const tall=!['mini','floating'].includes(style);
  if(style==='floating')glassSurface(ctx,width,height,{blur:info.blur??.57,opacity:.60,tint:bg,radius:.24});
  const h=tall?125:40;
  ctx.scale(width/100,height/h);
  if(style!=='floating'){
    ctx.save();ctx.beginPath();ctx.roundRect(-49,-h/2+1,98,h-2,tall?4:7);ctx.clip();
    const gradient=ctx.createLinearGradient(-40,-h/2,43,h/2);
    gradient.addColorStop(0,second);gradient.addColorStop(1,bg);
    ctx.fillStyle=gradient;ctx.fillRect(-50,-h/2,100,h);
    if(cover&&adaptive){
      ctx.globalAlpha*=.31;coverImage(ctx,softImage(cover.image,cover.width,cover.height,info.blur??.70),-50,-h/2,100,h);
      ctx.fillStyle=bg;ctx.globalAlpha=.30;ctx.fillRect(-50,-h/2,100,h);
    }ctx.restore();
  }
  ctx.fillStyle=style==='floating'?(info.customInk?ink:'#28232b'):ink;ctx.strokeStyle=ctx.fillStyle;
  const font=info.textScale??1;
  if(!tall){
    const paint=ctx.fillStyle;
    image(ctx,cover,-44,-14,27,27,bg,4);ctx.fillStyle=paint;
    label(ctx,info.title,-12,-6,5.2*font,42,'600 ');label(ctx,info.artist,-12,1.6,3.32*font,40);
    if(info.controls!==false)triangle(ctx,38,-1.5,2.4);progress(ctx,info,-12,9.5,50);return;
  }
  const paint=ctx.fillStyle;
  if(style==='lock'){
    label(ctx,info.clock??'22:14',-20,-40,19.5,58,'600 ');
    label(ctx,info.album||'Sunday, 06 December',-20,-25,4.3,63);
    image(ctx,cover,-37,-16,27,27,bg,4);ctx.fillStyle=paint;
    label(ctx,info.title,-4,-6,7*font,42,'600 ');label(ctx,info.artist,-4,4,4*font,40);
    progress(ctx,info,-36,22,72);transport(ctx,0,38,info);volume(ctx,-23,49,46,info);return;
  }
  if(style==='album'||style==='editorial'){
    const side=style==='album'?76:64,x=style==='album'?-38:-37;
    image(ctx,cover,x,-48,side,side*.85,bg,style==='album'?1:0);ctx.fillStyle=paint;
    label(ctx,info.album||'THE LOCAL PRESSING',-37,27,3.9,75);
    label(ctx,info.title,-37,39,10.3*font,76,'600 ');label(ctx,info.artist,-37,48,3.6*font,73);
    progress(ctx,info,-37,54,72);return;
  }
  if(style==='digital'){
    ctx.strokeStyle=paint;ctx.lineWidth=.35;ctx.strokeRect(-42,-53,84,71);
    label(ctx,'LOCAL MEDIA / TRACK 01',-38,-47,3.6,72);
    image(ctx,cover,-36,-39,72,50,bg,0);ctx.fillStyle=paint;
    label(ctx,info.title,-41,25,7.3*font,76,'600 ');label(ctx,info.artist,-41,34,4.1*font,70);
    progress(ctx,info,-41,41,82);transport(ctx,0,53,info,19,2.7);return;
  }
  image(ctx,cover,-37,-53,74,68,bg,4.5);ctx.fillStyle=paint;
  label(ctx,info.title,-37,23,7.9*font,74,'600 ');
  label(ctx,[info.artist,info.album].filter(Boolean).join(' · '),-37,32,4.25*font,73);
  progress(ctx,info,-37,39,74);transport(ctx,0,51,info,18,3.15);volume(ctx,-29,59,58,info);
}
