const stores=['palette','background','player','border','effect','typography','layout'];
const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
const plain=value=>value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const numberBetween=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;

const numericKeys=new Set(['x','y','scale','angle','opacity','frame','crop','cropX','cropY','stroke','shadow','rounding','blur','innerAngle',
  'fontSize','stretchX','stretchY','tracking','lineHeight','skew','warp','echo','textStroke','glassBlur','glassOpacity','variant','count','progress',
  'mergeOpacity','textScale','offset','strength','width','gap','feather','direction','at','customWidth','customHeight']);
const charKeys=new Set(['kind','name','label','blockName','group','mergeBlend','text','font','align','shape','material','blend','ink','tint','strokeColor','coverWash','artwork','component','caption',
  'style','title','artist','elapsed','duration','album','background','gradient','clock','mode','color','type','ratio','bg','swatchShape','finish','motif','cell']);
const boolKeys=new Set(['locked','hidden','flipX','flipY','linked','templatePart','placeholder','volume','controls','paused','customBackground','customInk',
  'showHex','pixel','snap','merged']);
const bounded={mergeOpacity:[0,1],scale:[.08,3.5],opacity:[0,1],rounding:[0,.26],blur:[0,1],feather:[0,.75],glassOpacity:[0,1],
  glassBlur:[0,1],width:[0,.14],gap:[0,.12],strength:[0,1],at:[0,1],crop:[0,.95],progress:[0,1],textScale:[.5,1.7],
  customWidth:[1,100],customHeight:[1,100],x:[-1,2],y:[-1,2],count:[1,9],stretchX:[.4,2],stretchY:[.4,2]};
const nestedKeys=new Set(['player','background','border','effect','grid']);
const arrays=new Set(['window','mask','points','stops','colors','layers','order']);

function safeDesign(object,depth=0){
  if(!plain(object)||depth>4)throw new Error('构图预设格式无效。');
  const clean={};
  for(const [key,value] of Object.entries(object)){
    if((numericKeys.has(key)||key==='variant')&&numberBetween(value,-200,16384)){
      const [min,max]=bounded[key]??[-200,16384];clean[key]=Math.min(max,Math.max(min,value));
    }
    else if((charKeys.has(key)||key==='variant')&&typeof value==='string'&&value.length<=160)clean[key]=value;
    else if(boolKeys.has(key)&&typeof value==='boolean')clean[key]=value;
    else if(nestedKeys.has(key)&&plain(value))clean[key]=safeDesign(value,depth+1);
    else if(arrays.has(key)&&Array.isArray(value)&&value.length<=128){
      clean[key]=value.flatMap(val=>{
        if(plain(val))return [safeDesign(val,depth+1)];
        if(Array.isArray(val)&&val.length===2&&val.every(num=>numberBetween(num,-2,16384)))return [val.slice()];
        if(numberBetween(val,-2,16384)||validColor(val))return [val];
        return [];
      });
    }
  }
  if(clean.group&&!/^[0-9a-f-]{36}$/i.test(clean.group))delete clean.group;
  if(clean.mergeBlend&&!['source-over','multiply','screen','overlay','soft-light'].includes(clean.mergeBlend))delete clean.mergeBlend;
  if(clean.window&&!(clean.window.length===2&&clean.window.every(item=>numberBetween(item,.01,100))))delete clean.window;
  if(clean.grid){
    if(![1,2,3,4,6,9].includes(clean.grid.count))delete clean.grid;
    else if(clean.grid.order?.length!==clean.grid.count||new Set(clean.grid.order).size!==clean.grid.count||
      clean.grid.order.some(pos=>!Number.isInteger(pos)||pos<1||pos>clean.grid.count))delete clean.grid.order;
  }
  if(typeof clean.component==='string'&&!/^[a-zA-Z]+$/.test(clean.component))delete clean.component;
  if(clean.layers?.length>32)throw new Error('模板最多包含 32 层。');
  // URLs, file IDs, HTML and custom code do not belong in a portable design.
  if(clean.kind==='player'&&typeof clean.background==='string'&&!validColor(clean.background))delete clean.background;
  return clean;
}
export function makeCollectible(kind,name,data,group='我的收藏'){
  if(!stores.includes(kind)||typeof name!=='string'||!name.trim()||typeof group!=='string'||!group.trim())throw new Error('收藏信息不完整。');
  const payload=kind==='palette'?(Array.isArray(data)?data:[]).filter(validColor).slice(0,8):safeDesign(data);
  if(kind==='palette'&&!payload.length)throw new Error('没有可收藏的颜色。');
  return {kind,name:name.trim().slice(0,55),group:group.trim().slice(0,45),data:payload};
}

async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
export async function bundleAesthetics(collection,library){
  if(!Array.isArray(collection)||collection.length>220)throw new Error('单个工作室包最多保存 220 条收藏。');
  const value=JSON.stringify({collection,library});
  return JSON.stringify({format:'VEIL.STUDIO',version:1,sha256:await digest(value),value});
}
export async function readAesthetics(text){
  if(text.length>72*1024*1024)throw new Error('工作室包超过 72 MB。可分批保存。');
  const file=JSON.parse(text);
  if(file?.format!=='VEIL.STUDIO'||file.version!==1||typeof file.value!=='string'||await digest(file.value)!==file.sha256)
    throw new Error('文件格式不受支持，或完整性校验失败。');
  const {collection,library}=JSON.parse(file.value);
  if(!Array.isArray(collection)||collection.length>220||typeof library!=='string')throw new Error('无效的工作室包。');
  if(collection.some(item=>!plain(item)))throw new Error('素材包收藏记录不正确。');
  return {collection:collection.map(item=>makeCollectible(item.kind,item.name,item.data,item.group)),library};
}
