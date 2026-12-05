function versionOf(worker){
  return new Promise(resolve=>{
    if(!worker){resolve(null);return;}
    const channel=new MessageChannel();
    const timer=setTimeout(()=>finish(null),1200);
    function finish(value){
      clearTimeout(timer);channel.port1.close();resolve(value);
    }
    channel.port1.onmessage=event=>finish(event.data);
    try{worker.postMessage({type:'veil:version'},[channel.port2]);}
    catch{finish(null);}
  });
}

export function watchUpdates(version,canRefresh,onStatus){
  const sw=navigator.serviceWorker;
  if(!sw){
    onStatus('此页面无法注册离线缓存');
    return {check:()=>{},whenIdle:()=>{}};
  }

  let registration, installedVersion, checking=false, lastCheck=0, reloading=false;
  function whenIdle(){
    if(!canRefresh()||document.visibilityState!=='visible'||reloading)return;
    if(installedVersion&&installedVersion!==version){
      reloading=true;
      location.reload();
      return;
    }
    registration?.waiting?.postMessage({type:'veil:activate-when-idle'});
  }
  async function syncController(){
    const controller=sw.controller;
    if(!controller)return;
    const activeVersion=await versionOf(controller);
    if(controller!==sw.controller)return;
    if(!activeVersion){
      if(registration?.active===controller)onStatus('正在检查离线资源版本');
      return;
    }
    installedVersion=activeVersion;
    onStatus(installedVersion===version?'离线缓存已就绪':'新版已就绪，退出编辑后更新');
    whenIdle();
  }
  async function check(force=false){
    if(!registration||!navigator.onLine||checking||(!force&&Date.now()-lastCheck<30_000))return;
    checking=true;
    lastCheck=Date.now();
    try{await registration.update();}
    catch{/* Cached editing remains available when checking the server fails. */}
    finally{checking=false;whenIdle();}
  }

  sw.addEventListener('message',event=>{
    if(event.data?.type==='veil:may-update')event.ports[0]?.postMessage(canRefresh());
  });
  sw.addEventListener('controllerchange',()=>void syncController());
  sw.register('./sw.js',{updateViaCache:'none'}).then(result=>{
    registration=result;
    function observeInstall(){
      const pending=registration.installing;
      if(!pending)return;
      pending.addEventListener('statechange',()=>{
        if(pending.state==='installed'&&sw.controller){
          onStatus('新版已下载，退出编辑后更新');
          whenIdle();
        }
        if(pending.state==='redundant'&&!sw.controller)onStatus('离线缓存准备失败');
      });
    }
    registration.addEventListener('updatefound',observeInstall);
    observeInstall();
    whenIdle();
    void syncController();
    void check();
  }).catch(()=>onStatus('离线缓存准备失败'));
  window.addEventListener('online',()=>void check(true));
  window.addEventListener('pageshow',()=>void check());
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){whenIdle();void check();}
  });
  return {check,whenIdle};
}
