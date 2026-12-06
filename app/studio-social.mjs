import {makeExtraLayer} from './collage.mjs';
import {makeLayer,DEFAULT_COLLAGE} from './model.mjs';
import {makePlayer,gridPlan,independentCell} from './creative.mjs';

export const SOCIAL={
  single:['单图 · 杂志页',1,'independent','#e3d9cd'],
  strip:['三图 · 连续横幅',3,'continuous','#2c2930'],
  triptych:['三图 · 独立三联',3,'independent','#e3ddd3'],
  diary:['四图 · 生活记录',4,'independent','#d1c0b2'],
  dump:['六图 · Photo Dump',6,'independent','#ddd4ca'],
  panorama:['九格 · 连续拼贴',9,'continuous','#d6cbd3'],
  gallery:['九格 · 独立作品',9,'independent','#d3cfce'],
  mixed:['混合 · 图文与音乐',6,'independent','#d7c7b7']
};

const text=(caption,ink)=>({...makeExtraLayer('text',caption),font:'杂志衬线',ink,fontSize:.18});
const photo=(sample,props,preview)=>({...makeLayer(preview?sample:null,0),placeholder:true,...props});
export function createSocial(edit,style,preview=false){
  const recipe=SOCIAL[style];
  if(!recipe)return;
  const [,count,mode,bg]=recipe;
  const plan=gridPlan(count,1);
  Object.assign(edit,{bg,ratio:count===1?'4:5':'自定义',customWidth:plan.width,customHeight:plan.height,
    grid:{count,mode,style,order:Array.from({length:count},(_,i)=>i+1)}});
  const samples=['sense-coffee','sense-bag','sense-rain','sense-portrait'];
  const ink=style==='strip'?'#f7eee7':'#3c3238';
  const art=(component,props)=>({...makeExtraLayer('component',''),component,ink,...props});
  if(style==='single'){
    edit.layers=[photo(samples[0],{x:.5,y:.46,scale:.82,window:[4,5],rounding:.025},preview),
      {...text('An ordinary day',ink),x:.5,y:.89,scale:.73},
      art('index',{x:.78,y:.18,scale:.32,window:[4,1],caption:'FIG. 01'})];
    return;
  }
  if(mode==='continuous'){
    const main=photo(style==='strip'?samples[2]:samples[3],{x:.50,y:.50,scale:plan.width>plan.height?3:1.01,window:[plan.width,plan.height],crop:.03},preview);
    edit.layers=[main,{...text(style==='strip'?'Fragments of a night':'Patterns of a day','#f4efe9'),x:.51,y:.73,scale:1.35,angle:-5,font:'手写'},
      art('frames',{x:.51,y:.50,scale:style==='strip'?2.72:.91,ink:'#f1ece6',window:[plan.width,plan.height]}),
      art('lights',{x:.80,y:.56,scale:1.02,ink:'#f1ece6',window:[1,1]})];
    if(style==='panorama')edit.layers.push(photo(samples[1],{x:.26,y:.32,scale:.37,window:[4,3],frame:.025,angle:-7,linked:true},preview));
    return;
  }
  edit.layers=plan.regions.flatMap(({index})=>{
    const cell=String(index),variant=(index-1)%5;
    if(style==='mixed'&&[2,5].includes(index))
      return index===2?[{...makePlayer('mini'),cell,scale:.88,y:.5,...(preview?{cover:samples[0]}:{})}]:
        [{...text('Things worth keeping.',ink),cell,x:.5,y:.5,scale:.87,font:'手写'},
          art('ticket',{cell,x:.55,y:.69,scale:.38,window:[4,3],caption:'LOCAL / 06'})];
    const contents=[photo(samples[(index-1)%samples.length],{cell,x:variant%2?.53:.5,y:variant%2?.44:.48,
      scale:[.86,.64,.78,.94,.69][variant],window:[[1,1],[3,4],[5,4],[1,1],[5,3]][variant],
      frame:variant===3?.045:0,angle:variant===3?5:0,rounding:variant===4?.03:0},preview)];
    contents.push({...text(style==='dump'?['Open late','Quiet things','Out of focus','06 DEC','Corner table','After rain'][index-1]??'':String(index).padStart(2,'0')+' / Daily Notes',ink),
      cell,x:.5,y:.88,scale:.66,font:variant===1?'手写':'杂志衬线'});
    if(variant===2)contents.push(art('annotation',{cell,x:.64,y:.64,scale:.58,window:[3,2],ink:'#f7f4ea',caption:'detail'}));
    return contents;
  });
}

export function renderSocialCell(canvas,edit,assets,region,plan,exporting,renderTo,renderSlice){
  if(edit.grid.mode==='continuous')renderSlice(canvas,edit,assets,plan,region,{exporting});
  else{
    const cell=independentCell(edit,region.index,edit.grid.count);
    // The document still supplies the primary image to linked components on individual tiles.
    cell.socialSource=edit.layers.find(layer=>!layer.kind&&layer.asset)?.asset;
    renderTo(canvas,{type:'collage',edit:cell},assets,region.width,region.height,{exporting});
  }
}

export function socialPreview(style){
  const edit=structuredClone(DEFAULT_COLLAGE);createSocial(edit,style,true);return edit;
}
