// Stack order is back to front. Group membership stays on each layer, so an
// older reader can still render grouped drafts in their serialized order.
export function stackBlocks(layers,include=()=>true){
  const blocks=[];
  for(const layer of layers.filter(include)){
    if(layer.group&&blocks.at(-1)?.key===layer.group)blocks.at(-1).layers.push(layer);
    else blocks.push({key:layer.group??layer.id,layers:[layer]});
  }
  return blocks;
}

export function replaceStack(layers,scope,ordered){
  let index=0;
  return layers.map(layer=>scope.has(layer.id)?ordered[index++]:layer);
}

export function moveStack(layers,keys,direction){
  const picked=layers.filter(item=>keys.has(item.key));
  const other=layers.filter(item=>!keys.has(item.key));
  if(direction==='top')return [...other,...picked];
  if(direction==='bottom')return [...picked,...other];
  const ordered=[...layers];
  const up=direction==='up';
  const start=up?ordered.length-2:1,step=up?-1:1;
  for(let i=start;i>=0&&i<ordered.length;i+=step){
    const neighbor=i-step;
    if(keys.has(ordered[i].key)&&!keys.has(ordered[neighbor].key))
      [ordered[i],ordered[neighbor]]=[ordered[neighbor],ordered[i]];
  }
  return ordered;
}

export function moveStackTo(layers,key,destination){
  const from=layers.findIndex(item=>item.key===key);
  const to=layers.findIndex(item=>item.key===destination);
  if(from<0||to<0||from===to)return layers;
  const ordered=[...layers];
  ordered.splice(to,0,...ordered.splice(from,1));
  return ordered;
}

export function stackCenter(layers){
  return ['x','y'].map(axis=>{
    const positions=layers.map(layer=>layer[axis]);
    return (Math.min(...positions)+Math.max(...positions))/2;
  });
}

export function transformStack(layers,[fromX,fromY],[toX,toY],factor,radians,width,height){
  const cos=Math.cos(radians),sin=Math.sin(radians);
  for(const layer of layers){
    const x=(layer.x-fromX)*width,y=(layer.y-fromY)*height;
    layer.x=toX+factor*(x*cos-y*sin)/width;
    layer.y=toY+factor*(x*sin+y*cos)/height;
    layer.scale*=factor;
    layer.angle=((layer.angle+radians*180/Math.PI+180)%360+360)%360-180;
  }
  return layers;
}

export function combineStack(blocks,keys,group,merged){
  const members=blocks.filter(block=>keys.has(block.key)).flatMap(block=>block.layers);
  const last=blocks.findLastIndex(block=>keys.has(block.key));
  const picked=members.map(layer=>({...layer,group,merged,blockName:'',
    mergeOpacity:1,mergeBlend:'source-over'}));
  return blocks.flatMap((block,index)=>index===last?picked:keys.has(block.key)?[]:block.layers);
}

export function stackBounds(layers,width,height,dimensions){
  const bounds=layers.map(layer=>{
    const [w,h]=dimensions(layer),angle=layer.angle*Math.PI/180;
    const cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
    const dx=(w*cos+h*sin)/2,dy=(w*sin+h*cos)/2;
    return [layer.x*width-dx,layer.y*height-dy,layer.x*width+dx,layer.y*height+dy];
  });
  return [
    Math.min(...bounds.map(box=>box[0])),Math.min(...bounds.map(box=>box[1])),
    Math.max(...bounds.map(box=>box[2])),Math.max(...bounds.map(box=>box[3]))
  ];
}
