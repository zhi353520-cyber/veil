const database=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(new Error('此浏览器无法保存本地草稿。'));return;}
  const request=indexedDB.open('veil-projects',1);
  request.onupgradeneeded=()=>{
    request.result.createObjectStore('projects',{keyPath:'id'});
    request.result.createObjectStore('assets',{keyPath:'id'});
    request.result.createObjectStore('settings');
  };
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('请关闭旧版本以打开草稿。'));
});
database.catch(()=>{});

async function read(store,key) {
  const db=await database;
  return new Promise((resolve,reject)=>{
    const table=db.transaction(store).objectStore(store);
    const requests=key===undefined?table.getAll():table.get(key);
    requests.onsuccess=()=>resolve(requests.result);
    requests.onerror=()=>reject(requests.error);
  });
}
async function write(stores,apply) {
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,'readwrite');
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error);
    try{apply(tx);}catch(error){tx.abort();reject(error);}
  });
}
function asBlob(value) {
  return value?.bytes instanceof ArrayBuffer ? new Blob([value.bytes],{type:value.type}) : value;
}
export async function listProjects() {
  const projects=await read('projects');
  return projects.map(project=>({...project,thumb:asBlob(project.thumb)}));
}
export async function fetchAsset(id) {
  const asset=await read('assets',id);
  return asset?{...asset,file:asBlob(asset.file)}:asset;
}
export const readSetting=key=>read('settings',key);
export const writeSetting=(key,value)=>write(['settings'],tx=>tx.objectStore('settings').put(value,key));
function writeProject(project,assets) {
  return write(['projects','assets'],tx=>{
    tx.objectStore('projects').put(project);
    for(const asset of assets) tx.objectStore('assets').put(asset);
  });
}
let usePortableBytes=false;
async function storeBytes(blob) {
  return {type:blob.type,bytes:await blob.arrayBuffer()};
}
export async function saveProject(project,assets) {
  if(!usePortableBytes){
    try{
      await writeProject(project,assets);
      return;
    }catch(error){
      if(error?.name!=='UnknownError'||!/Blob|File/i.test(error.message))throw error;
    }
  }
  // Some WebKit environments cannot persist their temporary Blob backing files.
  // The same transaction stores a byte-for-byte copy and keeps the schema compatible.
  const snapshot=project.thumb?{...project,thumb:await storeBytes(project.thumb)}:project;
  const files=[];
  for(const asset of assets)files.push({...asset,file:await storeBytes(asset.file)});
  await writeProject(snapshot,files);
  usePortableBytes=true;
}
export function removeProject(project) {
  return write(['projects','assets'],tx=>{
    tx.objectStore('projects').delete(project.id);
    for(const id of project.assets) tx.objectStore('assets').delete(id);
  });
}
