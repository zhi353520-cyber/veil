const VERSION='0.4.3';
const scope=new URL(self.registration.scope);
const CACHE_PREFIX='veil.assets.scope:'+scope.pathname+':';
const CACHE=CACHE_PREFIX+VERSION;
const APP=[
  "./",
  "./index.html",
  "./style.css",
  "./ui.mjs",
  "./version.json",
  "./updates.mjs",
  "./model.mjs",
  "./image.mjs",
  "./render.mjs",
  "./store.mjs",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./calibration.mjs",
  "./camera.mjs",
  "./collage.mjs",
  "./layer-stack.mjs",
  "./creative.mjs",
  "./creative-scenes.mjs",
  "./studio-samples.mjs",
  "./studio-scenes.mjs",
  "./studio-render.mjs",
  "./studio-stock.mjs",
  "./assets/objects/acrylic.webp",
  "./assets/objects/bag.webp",
  "./assets/objects/book.webp",
  "./assets/objects/bow.webp",
  "./assets/objects/cake.webp",
  "./assets/objects/camera.webp",
  "./assets/objects/chain.webp",
  "./assets/objects/coffee.webp",
  "./assets/objects/cross.webp",
  "./assets/objects/diamond.webp",
  "./assets/objects/disc.webp",
  "./assets/objects/exhibit.webp",
  "./assets/objects/feather.webp",
  "./assets/objects/glass.webp",
  "./assets/objects/headphones.webp",
  "./assets/objects/lace.webp",
  "./assets/objects/leather.webp",
  "./assets/objects/letter.webp",
  "./assets/objects/lily.webp",
  "./assets/objects/nacre.webp",
  "./assets/objects/newspaper.webp",
  "./assets/objects/pearls.webp",
  "./assets/objects/perfume.webp",
  "./assets/objects/silk.webp",
  "./assets/objects/wings.webp",
  "./assets/objects/xerox.webp",
  "./assets/objects/zebra.webp",
  "./chroma.mjs",
  "./studio-music.mjs",
  "./studio-photo.mjs",
  "./studio-social.mjs",
  "./aesthetics.mjs",
  "./assets/studio/sense-portrait.webp",
  "./assets/studio/sense-bag.webp",
  "./assets/studio/sense-coffee.webp",
  "./assets/studio/sense-rain.webp",
  "./assets/studio/stairs.webp",
  "./assets/studio/lily.webp",
  "./assets/studio/metal.webp",
  "./assets/studio/rain.webp",
  "./artwork.mjs",
  "./library.mjs",
  "./library-ui.mjs",
  "./smart-cut.mjs",
  "./smart-cut-worker.mjs",
  "./creative-render.mjs",
  "./zip.mjs",
  "./portrait.mjs",
  "./vendor/exifr.mjs",
  "./vendor/face-api.mjs",
  "./vendor/face/face_landmark_68_tiny_model-weights_manifest.json",
  "./vendor/face/face_landmark_68_tiny_model.bin",
  "./vendor/face/tiny_face_detector_model-weights_manifest.json",
  "./vendor/face/tiny_face_detector_model.bin",
  "./vendor/fonts/cormorant-garamond-italic.woff2",
  "./vendor/fonts/cormorant-garamond.woff2",
  "./vendor/fonts/ibm-plex-mono.woff2",
  "./vendor/fonts/inter.woff2",
  "./vendor/fonts/caveat.woff2",
  "./vendor/fonts/unifrakturmaguntia.woff2"
];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    const replacesLegacy=names.some(name=>name==='veil-v0.1-1'||name.startsWith('veil.assets.v0.2.'))&&
      !names.some(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE);
    const files=APP.map(path=>new Request(new URL(path,scope),{cache:'reload'}));
    const cache=await caches.open(CACHE);
    await cache.addAll(files);
    const release=await cache.match(new URL('./version.json',scope));
    if((await release?.json())?.version!==VERSION)throw new Error('Incomplete VEIL release');
    if(replacesLegacy)await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith(CACHE_PREFIX)&&name!==CACHE)await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

function askWindow(client){
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>finish(false),1200);
    function finish(answer){
      clearTimeout(timer);channel.port1.close();resolve(answer===true);
    }
    channel.port1.onmessage=event=>finish(event.data);
    try{client.postMessage({type:'veil:may-update'},[channel.port2]);}
    catch{finish(false);}
  });
}
self.addEventListener('message',event=>{
  if(event.data?.type==='veil:version')event.ports[0]?.postMessage(VERSION);
  if(event.data?.type==='veil:activate-when-idle')event.waitUntil((async()=>{
    const windows=(await self.clients.matchAll({type:'window',includeUncontrolled:true}))
      .filter(client=>client.url.startsWith(scope.href));
    if((await Promise.all(windows.map(askWindow))).every(Boolean))await self.skipWaiting();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==location.origin)return;
  if(!url.pathname.startsWith(scope.pathname))return;
  const path='./'+url.pathname.slice(scope.pathname.length);
  if(APP.includes(path)){
    event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreSearch:true}))
      .then(response=>response||fetch(event.request)));
  }
});
