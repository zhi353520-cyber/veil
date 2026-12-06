const KEYS=['stairs','lily','metal','rain','sense-portrait','sense-bag','sense-coffee','sense-rain'];
let samples;
export function studioSamples(){
  samples??=Promise.all(KEYS.map(async name=>{
    const image=new Image();
    image.src=new URL('./assets/studio/'+name+'.webp',import.meta.url).href;
    try{await image.decode();return [name,{image,width:image.naturalWidth,height:image.naturalHeight}];}
    catch{return null;}
  })).then(entries=>new Map(entries.filter(Boolean)));
  return samples;
}
