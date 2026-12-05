const {chromium,webkit}=require('playwright');
(async()=>{
  const engine=process.argv[2]??'chromium';
  const local=new URL(process.argv[3]??'http://127.0.0.1:39481/');
  if(!['localhost','127.0.0.1'].includes(local.hostname))throw new Error('Use a loopback static test origin.');
  const browser=await (engine==='webkit'?webkit:chromium).launch({
    executablePath:engine==='webkit'?process.env.VEIL_WEBKIT:(process.env.VEIL_CHROMIUM??'/usr/bin/chromium'),
    args:engine==='webkit'?[]:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  try{
    const page=await browser.newPage();
    const outbound=[];
    await page.route('**/*',route=>{
      if(!route.request().url().startsWith(local.href)){
        outbound.push(route.request().url());return route.abort();
      }
      return route.continue();
    });
    page.on('pageerror',error=>console.error(error.message));
    await page.goto(new URL('segmenter-benchmark.html',local).href);
    await page.waitForFunction(()=>!!window.run);
    console.log(JSON.stringify({engine,samples:await page.evaluate(()=>window.run()),outbound},null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
