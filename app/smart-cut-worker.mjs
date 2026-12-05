import {extractRegions} from './smart-cut.mjs';

self.addEventListener('message',event=>{
  const {id,data,width,height,options}=event.data;
  try{
    const result=extractRegions(data,width,height,options);
    self.postMessage({id,result},[result.data.buffer]);
  }catch(error){
    self.postMessage({id,error:error instanceof Error?error.message:String(error)});
  }
});
