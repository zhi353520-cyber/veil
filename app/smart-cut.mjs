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
  const {background='auto',tolerance=28,softness=16,edge=1,invert=false,decontaminate=true,details=false}=options;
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
  if(details){
    // A close matte color in small enclosed holes can be removed without erasing large, light subject details.
    const visited=new Uint8Array(length),hole=new Uint32Array(length);
    const ceiling=Math.max(10,Math.min(2400,Math.floor(length*.0045)));
    for(let start=0;start<length;start++){
      if(mask[start]||visited[start]||distance(start)>Math.min(15,tolerance))continue;
      let scan=0,end=0;
      const take=index=>{
        if(mask[index]||visited[index]||distance(index)>Math.min(15,tolerance))return;
        visited[index]=1;hole[end++]=index;
      };
      take(start);while(scan<end)neighbors(hole[scan++],width,length,take);
      if(end<=ceiling)for(let j=0;j<end;j++){mask[hole[j]]=1;queue[tail++]=hole[j];}
    }
    head=tail;
  }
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
  const overlapX=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
  const overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
  if(overlapX>0&&overlapY>0&&overlapX*overlapY>=Math.min(area(a),area(b))*.42)return true;
  const height=Math.max(a.height,b.height);
  const narrow=a.width/a.height<.87&&b.width/b.height<.87;
  const similar=Math.min(a.height,b.height)>height*.51;
  const baseline=Math.abs(a.y+a.height-b.y-b.height)<height*.19;
  const letterPair=narrow&&similar&&baseline&&overlapY>height*.43&&-overlapX<=Math.min(gap,height*.21);
  const accent=overlapX>Math.min(a.width,b.width)*.5&&Math.min(a.height,b.height)<height*.34&&-overlapY<=Math.min(gap,height*.25);
  return letterPair||accent;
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
  const parents=regions.map((_,index)=>index);
  function root(index){
    while(parents[index]!==index)index=parents[index];
    return index;
  }
  if(join>0)for(let a=0;a<regions.length;a++){
    for(let b=a+1;b<regions.length;b++){
      if(related(regions[a],regions[b],join))parents[root(b)]=root(a);
    }
  }
  const groups=new Map();
  for(const [index,region] of regions.entries()){
    const key=root(index),group=groups.get(key)??[];
    group.push(region);groups.set(key,group);
  }
  const joined=[...groups.values()].map(combineBoxes);
  return joined.sort((a,b)=>area(b)-area(a)).slice(0,max).map(box=>{
    let left=Math.max(0,box.x-padding),top=Math.max(0,box.y-padding);
    let right=Math.min(width,box.x+box.width+padding),bottom=Math.min(height,box.y+box.height+padding);
    for(const neighbor of joined){
      const nx=neighbor.x+neighbor.width,ny=neighbor.y+neighbor.height;
      if(neighbor.y<box.y+box.height&&ny>box.y){
        if(nx<=box.x)left=Math.max(left,Math.ceil((nx+box.x)/2));
        if(neighbor.x>=box.x+box.width)right=Math.min(right,Math.ceil((neighbor.x+box.x+box.width)/2));
      }
      if(neighbor.x<box.x+box.width&&nx>box.x){
        if(ny<=box.y)top=Math.max(top,Math.ceil((ny+box.y)/2));
        if(neighbor.y>=box.y+box.height)bottom=Math.min(bottom,Math.ceil((neighbor.y+box.y+box.height)/2));
      }
    }
    return {x:left,y:top,width:right-left,height:bottom-top};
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

export function trimAlpha(data,width,box,padding=2){
  const right=box.x+box.width,bottom=box.y+box.height;
  let x0=right,y0=bottom,x1=box.x-1,y1=box.y-1;
  for(let y=box.y;y<bottom;y++)for(let x=box.x;x<right;x++){
    if(data[(y*width+x)*4+3]<=4)continue;
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x0>x1)return null;
  const x=Math.max(box.x,x0-padding),y=Math.max(box.y,y0-padding);
  return {x,y,width:Math.min(right,x1+1+padding)-x,height:Math.min(bottom,y1+1+padding)-y};
}

export function extractRegions(input,width,height,{mode,rows,columns,autoGrid,join,...alpha}){
  const result=recoverAlpha(input,width,height,alpha);
  const boxes=mode==='grid'?gridBoxes(result.data,width,height,rows,columns,autoGrid):
    mode==='components'?splitComponents(result.data,width,height,{join,minPixels:Math.max(6,width*height/80000)}):
      [{x:0,y:0,width,height}];
  return {...result,boxes};
}

export function brushPixels(work,original,x,y,radius,mode,patch,box={x:0,y:0,width:work.width,height:work.height}){
  const {width,height,data}=work;
  const extent=Math.ceil(radius);
  for(let row=Math.max(box.y,Math.floor(y)-extent);row<Math.min(height,box.y+box.height,Math.ceil(y)+extent+1);row++){
    for(let col=Math.max(box.x,Math.floor(x)-extent);col<Math.min(width,box.x+box.width,Math.ceil(x)+extent+1);col++){
      const distance=Math.hypot(col-x,row-y);
      if(distance>radius)continue;
      const offset=(row*width+col)*4;
      if(!patch.has(offset))patch.set(offset,data.slice(offset,offset+4));
      const weight=Math.min(1,(1-distance/radius)*3);
      const alpha=patch.get(offset)[3];
      if(mode==='restore'){
        for(let j=0;j<3;j++)data[offset+j]=original.data[offset+j];
        data[offset+3]=alpha+(original.data[offset+3]-alpha)*weight;
      }else data[offset+3]=Math.min(data[offset+3],alpha*(1-weight));
    }
  }
}

export function clearMatteAt(work,box,x,y,tolerance=12){
  const {width,data}=work;
  const limit=box.width*box.height;
  const local=(row,col)=>row*box.width+col;
  const actual=index=>(box.y+Math.floor(index/box.width))*width+box.x+index%box.width;
  const initial=local(bound(Math.floor(y)-box.y,0,box.height-1),bound(Math.floor(x)-box.x,0,box.width-1));
  const target=data.slice(actual(initial)*4,actual(initial)*4+4);
  const low=Math.min(...target.slice(0,3)),high=Math.max(...target.slice(0,3));
  if(target[3]<10||high-low>42||high>85&&low<175)return null;
  const queue=new Uint32Array(limit),seen=new Uint8Array(limit);let end=0,head=0;
  const tryAdd=index=>{
    if(seen[index])return;
    seen[index]=1;
    const at=actual(index)*4;
    if(data[at+3]<10||[0,1,2].some(i=>Math.abs(data[at+i]-target[i])>tolerance))return;
    queue[end++]=index;
  };
  tryAdd(initial);
  while(head<end&&end<Math.min(limit*.78,145000))neighbors(queue[head++],box.width,limit,tryAdd);
  if(head<end||!end)return null;
  const patch=new Map();
  for(let i=0;i<end;i++){
    const at=actual(queue[i])*4;
    patch.set(at,data.slice(at,at+4));data[at+3]=0;
  }
  return patch;
}
