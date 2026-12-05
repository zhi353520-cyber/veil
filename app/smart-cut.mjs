const bound=(value,min,max)=>Math.min(max,Math.max(min,value));
const area=box=>box.width*box.height;

function visitBorder(width,height,visit){
  for(let x=0;x<width;x++){visit(x);visit((height-1)*width+x);}
  for(let y=1;y<height-1;y++){visit(y*width);visit(y*width+width-1);}
}

function neighbors(index,width,length,visit){
  const x=index%width;
  if(x>0)visit(index-1);
  if(x<width-1)visit(index+1);
  if(index>=width)visit(index-width);
  if(index+width<length)visit(index+width);
}

export function estimateBackground(data,width,height){
  let light=0,dark=0,transparent=0,total=0;
  visitBorder(width,height,index=>{
    const i=4*index;
    total++;
    if(data[i+3]<32)transparent++;
    else if(Math.min(data[i],data[i+1],data[i+2])>=208)light++;
    else if(Math.max(data[i],data[i+1],data[i+2])<=47)dark++;
  });
  if(transparent>=total*.45)return 'existing';
  if(light>=total*.55)return 'white';
  if(dark>=total*.55)return 'black';
  return 'existing';
}

export function recoverAlpha(input,width,height,options={}){
  const {background='auto',tolerance=28,softness=16,edge=1,invert=false,decontaminate=true}=options;
  const data=new Uint8ClampedArray(input),length=width*height;
  const mode=background==='auto'?estimateBackground(data,width,height):background;
  if(mode==='existing'){
    if(invert)for(let i=3;i<data.length;i+=4)data[i]=255-data[i];
    return {data,mode,removed:0};
  }
  const target=mode==='white'?255:0;
  const distance=index=>{
    const i=index*4;return Math.max(Math.abs(data[i]-target),Math.abs(data[i+1]-target),Math.abs(data[i+2]-target));
  };
  const mask=new Uint8Array(length),queue=new Uint32Array(length);
  let head=0,tail=0;
  const enqueue=index=>{
    if(mask[index]||data[index*4+3]>8&&distance(index)>tolerance)return;
    mask[index]=1;queue[tail++]=index;
  };
  visitBorder(width,height,enqueue);
  while(head<tail)neighbors(queue[head++],width,length,enqueue);
  const removed=tail;
  const fringe=bound(Math.round(edge),0,6);
  for(let ring=1;ring<=fringe;ring++){
    const end=tail;
    const enqueueFringe=index=>{
      if(mask[index])return;
      mask[index]=ring+1;queue[tail++]=index;
    };
    while(head<end)neighbors(queue[head++],width,length,enqueueFringe);
    if(ring===1)for(let i=0;i<removed;i++)neighbors(queue[i],width,length,enqueueFringe);
  }
  for(let i=0;i<length;i++){
    const alpha=i*4+3;
    if(mask[i]===1)data[alpha]=0;
    else if(mask[i]>1&&softness>0&&data[alpha]){
      const coverage=bound((distance(i)-tolerance)/softness,0,1);
      if(decontaminate&&coverage>0&&coverage<1){
        for(let channel=alpha-3;channel<alpha;channel++){
          data[channel]=bound((data[channel]-target*(1-coverage))/coverage,0,255);
        }
      }
      data[alpha]*=coverage;
    }
    if(invert)data[alpha]=255-data[alpha];
  }
  return {data,mode,removed};
}

export function combineBoxes(boxes){
  if(!boxes.length)return null;
  const x=Math.min(...boxes.map(box=>box.x)),y=Math.min(...boxes.map(box=>box.y));
  return {x,y,width:Math.max(...boxes.map(box=>box.x+box.width))-x,height:Math.max(...boxes.map(box=>box.y+box.height))-y};
}

export function clampBox(box,width,height){
  const x=bound(Math.round(box.x),0,width-1),y=bound(Math.round(box.y),0,height-1);
  return {x,y,width:bound(Math.round(box.width),1,width-x),height:bound(Math.round(box.height),1,height-y)};
}

function related(a,b,gap){
  const dx=Math.max(a.x,b.x)-Math.min(a.x+a.width,b.x+b.width);
  const dy=Math.max(a.y,b.y)-Math.min(a.y+a.height,b.y+b.height);
  const sameBaseline=Math.abs(a.y+a.height-b.y-b.height)<Math.max(a.height,b.height)*.46;
  const similar= Math.min(a.height,b.height)>=Math.max(a.height,b.height)*.45;
  const letterPair=similar&&sameBaseline&&dy<0&&dx<=Math.min(gap,Math.max(a.height,b.height)*.36);
  const overlapOrAccent=dx<0&&dy<=Math.min(gap,Math.max(a.height,b.height)*.18);
  return letterPair||overlapOrAccent;
}

export function splitComponents(data,width,height,{minPixels=18,join=8,padding=2,max=48}={}){
  const length=width*height,seen=new Uint8Array(length),queue=new Uint32Array(length);
  const boxes=[];
  for(let i=0;i<length;i++){
    if(seen[i]||data[i*4+3]<36)continue;
    let head=0,tail=0,x1=width,y1=height,x2=0,y2=0;
    const add=index=>{
      if(seen[index]||data[index*4+3]<36)return;
      seen[index]=1;queue[tail++]=index;
    };
    add(i);
    while(head<tail){
      const index=queue[head++],x=index%width,y=Math.floor(index/width);
      x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);
      neighbors(index,width,length,add);
    }
    if(tail>=minPixels)boxes.push({x:x1,y:y1,width:x2-x1+1,height:y2-y1+1});
  }
  const regions=boxes.sort((a,b)=>area(b)-area(a)).slice(0,Math.max(max*4,max));
  for(let a=0;a<regions.length;a++){
    for(let b=a+1;b<regions.length;){
      if(join&&related(regions[a],regions[b],join)){
        regions[a]=combineBoxes([regions[a],regions[b]]);
        regions.splice(b,1);b=a+1;
      }else b++;
    }
  }
  return regions.sort((a,b)=>area(b)-area(a)).slice(0,max).map(box=>{
    const x=Math.max(0,box.x-padding),y=Math.max(0,box.y-padding);
    return {x,y,width:Math.min(width,box.x+box.width+padding)-x,height:Math.min(height,box.y+box.height+padding)-y};
  }).sort((a,b)=>Math.abs(a.y-b.y)<height*.045?a.x-b.x:a.y-b.y);
}

function gutters(data,width,height,count,axis){
  const length=axis===0?width:height,other=axis===0?height:width;
  const coverage=new Uint32Array(length);
  for(let i=0;i<length;i++){
    for(let j=0;j<other;j++){
      const index=axis===0?j*width+i:i*width+j;
      if(data[index*4+3]>50)coverage[i]++;
    }
  }
  const bounds=[0];
  for(let part=1;part<count;part++){
    const expected=Math.round(length*part/count),radius=Math.floor(length/count*.24);
    let best=expected,score=Infinity;
    for(let x=Math.max(1,expected-radius);x<Math.min(length-1,expected+radius+1);x++){
      const value=coverage[x]+Math.abs(expected-x)*.025;
      if(value<score){best=x;score=value;}
    }
    bounds.push(best);
  }
  bounds.push(length);
  return bounds;
}

export function gridBoxes(data,width,height,rows,columns,auto=false){
  const regular=(length,count)=>Array.from({length:count+1},(_,i)=>Math.round(length*i/count));
  const xs=auto?gutters(data,width,height,columns,0):regular(width,columns);
  const ys=auto?gutters(data,width,height,rows,1):regular(height,rows);
  const result=[];
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const w=xs[x+1]-xs[x],h=ys[y+1]-ys[y];
    if(w&&h)result.push({x:xs[x],y:ys[y],width:w,height:h});
  }
  return result;
}

export function extractRegions(input,width,height,{mode,rows,columns,autoGrid,join,...alpha}){
  const result=recoverAlpha(input,width,height,alpha);
  const boxes=mode==='grid'?gridBoxes(result.data,width,height,rows,columns,autoGrid):
    mode==='components'?splitComponents(result.data,width,height,{join,minPixels:Math.max(6,width*height/80000)}):
      [{x:0,y:0,width,height}];
  return {...result,boxes};
}
