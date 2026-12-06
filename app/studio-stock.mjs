export const PACKS=[
  {id:'swag',name:'SWAG / Y2K',note:'抛光银、黑革与闪光摄影',cover:'studio-chain',scene:'swag-1'},
  {id:'grunge',name:'DARK GRUNGE',note:'墨、旧刊与复印痕迹',cover:'studio-xerox',scene:'grunge-1'},
  {id:'angel',name:'ANGELCORE',note:'羽毛、百合与银白饰物',cover:'studio-wings',scene:'sense-angel'},
  {id:'ether',name:'ETHEREAL',note:'珍珠、虹彩与透光玻璃',cover:'studio-glass',scene:'ethereal-1'},
  {id:'archive',name:'SOFT ARCHIVE',note:'纤维、蕾丝、织物与旧信',cover:'studio-lace',scene:'archive-1'},
  {id:'diary',name:'DIGITAL DIARY',note:'便携相机、视窗与电子相册',cover:'studio-camera',scene:'sense-social'},
  {id:'editorial',name:'EDITORIAL',note:'展签、细线与印刷档案',cover:'studio-exhibit',scene:'ins-cover'},
  {id:'daily',name:'DAILY OBJECTS',note:'日常静物与生活碎片',cover:'studio-coffee',scene:'sense-object'}
];
const entries=[
  ['chain','抛光银链','swag','银饰 金属'],['cross','雕花古银十字','swag','银饰 珠宝'],
  ['diamond','多切面宝石','swag','钻石 透明'],['headphones','银色包耳耳机','swag diary','音响 电子'],
  ['leather','银钉黑革','swag grunge','皮革 铆钉'],['zebra','斑马纹织片','swag','动物纹 黑白'],
  ['newspaper','撕边旧刊','grunge editorial','报纸 撕纸'],['xerox','石墨扫描试片','grunge','印刷 复印 黑色'],
  ['wings','银白羽翼','angel','羽毛 翅膀'],['feather','长羽','angel ether','羽毛 白色'],['lily','白百合','angel ether daily','植物 花'],
  ['pearls','珍珠心形串','ether angel','珍珠 珠宝'],['lace','花瓣镂空蕾丝','archive','白色 蕾丝 织物'],
  ['bow','银纱蝴蝶结','archive ether','丝带 折射'],['disc','虹彩 CD','swag ether diary','光盘 金属'],
  ['camera','银色便携相机','diary','数码 摄影'],['perfume','烟色香水','daily','玻璃'],['book','随身诗集','daily editorial','纸张 书本'],
  ['bag','象牙白手袋','daily','皮革 饰品'],['coffee','冰咖啡','daily','杯 饮料'],['cake','草莓奶油切片','daily','甜品'],
  ['glass','手吹玻璃心','ether','半透明 水晶'],['silk','波点黑丝','archive','丝绸 波点'],
  ['letter','手写旧信','archive','纸张 手写'],['nacre','母贝碎片','ether','虹彩 贝母'],
  ['acrylic','压纹亚克力','ether','玻璃 透明'],['exhibit','展览索引卡','editorial','标签 杂志']
];
export const STUDIO_ART=entries.map(([source,name,packs,keywords])=>({id:'studio-'+source,source,name,packs:packs.split(' '),
  keywords,category:PACKS.find(pack=>pack.id===packs.split(' ')[0]).name,type:'raster'}));
const pictures=new Map();
let repaint=()=>{};
export function onStudioArtLoaded(run){repaint=run;}
export async function studioArt(item){
  if(!item?.source)return null;
  if(!pictures.has(item.source)){
    const image=new Image();
    image.src=new URL('./assets/objects/'+item.source+'.webp',import.meta.url).href;
    const entry={image,pending:image.decode().then(()=>{repaint();return image;}).catch(()=>null)};
    pictures.set(item.source,entry);
  }
  return pictures.get(item.source).pending;
}
export function drawStudioArt(ctx,item,w,h,tint,pixel){
  if(!pictures.has(item.source))void studioArt(item);
  const source=pictures.get(item.source).image;
  if(!source.complete||!source.naturalWidth)return;
  const ratio=Math.min(w/source.naturalWidth,h/source.naturalHeight);
  const width=source.naturalWidth*ratio,height=source.naturalHeight*ratio;
  if(!tint&&!pixel){ctx.drawImage(source,-width/2,-height/2,width,height);return;}
  const canvas=document.createElement('canvas');
  const maximum=pixel?58:Math.min(600,Math.max(source.naturalWidth,source.naturalHeight));
  const scale=maximum/Math.max(width,height);
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const buffer=canvas.getContext('2d');
  buffer.drawImage(source,0,0,canvas.width,canvas.height);
  if(tint){
    buffer.globalCompositeOperation='source-atop';
    buffer.globalAlpha=.39;buffer.fillStyle=tint;buffer.fillRect(0,0,canvas.width,canvas.height);
  }
  ctx.save();ctx.imageSmoothingEnabled=!pixel;ctx.drawImage(canvas,-width/2,-height/2,width,height);ctx.restore();
}

export async function prepareStudioArt(edit){
  const ids=edit.layers.flatMap(layer=>[layer.artwork,layer.border?.artwork]).filter(Boolean);
  if(edit.background?.artwork)ids.push(edit.background.artwork);
  await Promise.all([...new Set(ids)].map(id=>studioArt(STUDIO_ART.find(item=>item.id===id))));
}
