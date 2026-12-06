const LIMIT=24*1024*1024;
const BACKUP_LIMIT=96*1024*1024;
export const IMAGE_TYPES=['image/png','image/jpeg','image/webp'];
let connection;
function database(){
  connection??=new Promise((resolve,reject)=>{
    const open=indexedDB.open('veil-library',1);
    open.onupgradeneeded=()=>{
      const db=open.result;
      db.createObjectStore('items',{keyPath:'id'});
      db.createObjectStore('bytes');
      db.createObjectStore('collections',{keyPath:'id'});
    };
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  }).catch(error=>{connection=null;throw error;});
  return connection;
}

async function read(table,key){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const store=db.transaction(table).objectStore(table);
    const request=key===undefined?store.getAll():store.get(key);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

async function write(tables,run){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(tables,'readwrite');
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??new Error('素材保存中断。'));
    try{run(tx);}catch(error){tx.abort();reject(error);}
  });
}

export const listLibrary=()=>read('items');
export const listCollections=()=>read('collections');
export const putCollection=entry=>write(['collections'],tx=>tx.objectStore('collections').put(entry));
export const updateLibraryItem=(id,updates)=>write(['items'],tx=>{
  const items=tx.objectStore('items'),request=items.get(id);
  request.onsuccess=()=>{if(request.result)items.put({...request.result,...updates,id});};
});

export async function storeLibrary(entries,collection=''){
  const records=[];
  for(const {file,preview} of entries){
    if(!IMAGE_TYPES.includes(file.type)||!file.size||file.size>LIMIT)throw new Error('素材须为 24 MB 以内的 PNG、JPEG 或 WebP。');
    const id=crypto.randomUUID();
    records.push([{id,name:file.name,mime:file.type,size:file.size,collection,added:Date.now(),
      preview:preview?await preview.arrayBuffer():null,previewType:preview?.type??''},await file.arrayBuffer()]);
  }
  await write(['items','bytes'],tx=>{
    for(const [entry,bytes] of records){
      tx.objectStore('items').add(entry);tx.objectStore('bytes').add(bytes,entry.id);
    }
  });
  return records.map(([entry])=>entry);
}

export async function libraryFile(entry){
  const bytes=await read('bytes',entry.id);
  if(!bytes)throw new Error('本机找不到此素材的图像数据。');
  const extension=entry.name.match(/\.[^.]+$/)?.[0]??'';
  return new File([bytes],entry.displayName?entry.displayName+extension:entry.name,{type:entry.mime});
}

export function removeCollection(id){
  return write(['collections','items'],tx=>{
    tx.objectStore('collections').delete(id);
    const cursor=tx.objectStore('items').openCursor();
    cursor.onsuccess=()=>{
      const row=cursor.result;
      if(!row)return;
      if(row.value.collection===id)row.update({...row.value,collection:''});
      row.continue();
    };
  });
}

export function removeLibraryItems(ids){
  return write(['items','bytes','collections'],tx=>{
    for(const id of ids){
      tx.objectStore('items').delete(id);tx.objectStore('bytes').delete(id);
    }
    const selected=new Set(ids),cursor=tx.objectStore('collections').openCursor();
    cursor.onsuccess=()=>{
      const row=cursor.result;
      if(!row)return;
      if(selected.has(row.value.cover))row.update({...row.value,cover:''});
      row.continue();
    };
  });
}

function base64(bytes){
  const input=new Uint8Array(bytes);
  let text='';
  for(let i=0;i<input.length;i+=16384)text+=String.fromCharCode(...input.subarray(i,i+16384));
  return btoa(text);
}

function unbase64(value,max){
  if(typeof value!=='string'||value.length>Math.ceil(max/3)*4)throw new Error('素材备份中的图像无效或过大。');
  return Uint8Array.from(atob(value),char=>char.charCodeAt(0)).buffer;
}

export async function backupLibrary(collection){
  const [allItems,allCollections]=await Promise.all([listLibrary(),listCollections()]);
  const entries=collection===undefined?allItems:allItems.filter(entry=>entry.collection===collection);
  const collections=collection===undefined?allCollections:allCollections.filter(entry=>entry.id===collection);
  if(entries.reduce((sum,item)=>sum+item.size+(item.preview?.byteLength??0),0)*4/3>BACKUP_LIMIT*.98){
    throw new Error('素材库超过当前单文件备份的 96 MB 上限。');
  }
  const items=[];
  for(const entry of entries){
    const bytes=await read('bytes',entry.id);
    if(!bytes)throw new Error('素材库记录不完整，无法生成备份。');
    items.push({...entry,preview:entry.preview?base64(entry.preview):null,bytes:base64(bytes)});
  }
  return new Blob([JSON.stringify({format:'veil-library',version:1,collections,items})],{type:'application/json'});
}
const signature=buffer=>new Uint8Array(buffer,0,Math.min(12,buffer.byteLength));
function validRaster(buffer,mime){
  const bytes=signature(buffer);
  if(mime==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((value,i)=>bytes[i]===value);
  if(mime==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  return String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8))==='WEBP';
}
async function fingerprint(data){
  const hash=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(hash),value=>value.toString(16).padStart(2,'0')).join('');
}
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);

export async function restoreLibrary(file){
  if(file.size>BACKUP_LIMIT)throw new Error('素材库备份不得超过 96 MB。');
  const source=JSON.parse(await file.text());
  if(source?.format!=='veil-library'||source.version!==1||!Array.isArray(source.items)||!Array.isArray(source.collections)||source.items.length>1200||source.collections.length>220){
    throw new Error('无法识别此素材库备份。');
  }
  const [items,collections]=await Promise.all([listLibrary(),listCollections()]);
  const knownItems=new Set(items.map(item=>item.id)),knownCollections=new Set(collections.map(item=>item.id));
  const incomingCollections=[];
  for(const item of source.collections){
    if(!validId(item?.id)||typeof item.name!=='string')throw new Error('备份包含无效素材合集。');
    if(knownCollections.has(item.id))continue;
    knownCollections.add(item.id);
    incomingCollections.push({id:item.id,name:item.name.slice(0,60),cover:validId(item.cover)?item.cover:''});
  }
  const incoming=[],fingerprints=new Set();
  const sizes=new Set(source.items.map(item=>item?.size));
  for(const entry of items.filter(item=>sizes.has(item.size))){
    const data=await read('bytes',entry.id);
    if(data)fingerprints.add(await fingerprint(data));
  }
  for(const entry of source.items){
    if(!validId(entry?.id)||typeof entry.name!=='string'||!IMAGE_TYPES.includes(entry.mime))throw new Error('备份包含无效素材。');
    if(knownItems.has(entry.id))continue;
    const bytes=unbase64(entry.bytes,LIMIT);
    if(!bytes.byteLength||bytes.byteLength>LIMIT||!validRaster(bytes,entry.mime))throw new Error('备份包含无效图像。');
    const hash=await fingerprint(bytes);
    if(fingerprints.has(hash))continue;
    fingerprints.add(hash);
    const preview=entry.preview&&entry.previewType==='image/png'?unbase64(entry.preview,256*1024):null;
    if(preview&&!validRaster(preview,'image/png'))throw new Error('备份包含无效缩略图。');
    knownItems.add(entry.id);
    incoming.push([{id:entry.id,name:entry.name.slice(0,160),mime:entry.mime,size:bytes.byteLength,
      collection:knownCollections.has(entry.collection)?entry.collection:'',added:Number(entry.added)||Date.now(),
      favorite:entry.favorite===true,tags:Array.isArray(entry.tags)?entry.tags.filter(value=>typeof value==='string').slice(0,12).map(tag=>tag.slice(0,32)):[],displayName:typeof entry.displayName==='string'?entry.displayName.slice(0,65):undefined,
      preview,previewType:'image/png'},bytes]);
  }
  await write(['collections','items','bytes'],tx=>{
    for(const entry of incomingCollections)tx.objectStore('collections').add(entry);
    for(const [entry,bytes] of incoming){
      tx.objectStore('items').add(entry);tx.objectStore('bytes').add(bytes,entry.id);
    }
  });
  return incoming.length;
}
