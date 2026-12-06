const KEYS=['stairs','lily','metal','rain','sense-portrait','sense-bag','sense-coffee','sense-rain'];
const samples=new Map();
export function studioSamples(keys=KEYS){
  return Promise.all([...new Set(keys)].filter(key=>KEYS.includes(key)).map(name=>{
    if(!samples.has(name)){
      const image=new Image();
      image.src=new URL('./assets/studio/'+name+'.webp',import.meta.url).href;
      samples.set(name,image.decode().then(()=>[name,{image,width:image.naturalWidth,height:image.naturalHeight}]).catch(()=>null));
    }
    return samples.get(name);
  })).then(entries=>new Map(entries.filter(Boolean)));
}
