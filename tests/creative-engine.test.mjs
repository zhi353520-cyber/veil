import test from 'node:test';
import assert from 'node:assert/strict';
import {snapLayer,photoWindow} from '../app/collage.mjs';
import {makeLayer} from '../app/model.mjs';

test('off-center crop stays inside the source and preserves its output aspect',()=>{
  assert.deepEqual(photoWindow({crop:0,cropX:-1},120,60,50,50),[0,0,60,60]);
  assert.deepEqual(photoWindow({crop:0,cropX:1},120,60,50,50),[60,0,60,60]);
  const [x,y,w,h]=photoWindow({crop:.5,cropY:1},120,60,40,80);
  assert.ok(x>=0&&y>=0&&x+w<=120&&y+h<=60);
  assert.equal(w/h,.5);
});

test('alignment snaps to canvas centers and visible layer edges only',()=>{
  const moving=makeLayer(null,0), hidden={...makeLayer(null,1),hidden:true,x:.33};
  const res=snapLayer(moving,[moving,hidden],new Map(),500,625,.503,.499,.01,.01);
  assert.deepEqual(res,[{position:.5,guide:.5},{position:.5,guide:.5}]);
  assert.equal(snapLayer(moving,[hidden],new Map(),500,625,.332,.499,.003,.01)[0].guide,null);
});

import {FAMILIES,designCollage,customTemplate,applyCustomTemplate,gridPlan,independentCell,PLAYERS,makePlayer} from '../app/creative.mjs';
import {DEFAULT_COLLAGE} from '../app/model.mjs';
import {zipImages} from '../app/zip.mjs';

test('all 51 templates keep original layers and preserve imported and locked photos',()=>{
  assert.equal(FAMILIES.length,16);
  const ids=new Set();
  for(const family of FAMILIES){
    const signatures=[];
    for(const design of family.designs){
      const original=makeLayer('portrait',0),locked={...makeLayer('locked',1),locked:true};
      const edit={...structuredClone(DEFAULT_COLLAGE),layers:[original,locked]};
      assert.ok(designCollage(edit,family,design));ids.add(design.id);
      assert.ok(edit.layers.some(layer=>layer.asset==='portrait'));
      assert.deepEqual(edit.layers.find(layer=>layer.asset==='locked'),locked);
      signatures.push(edit.layers.filter(layer=>!layer.kind&&layer.templatePart).map(({x,y,angle})=>[x,y,angle]));
      assert.ok(customTemplate(edit).layers.every(layer=>!layer.asset&&!layer.cover));
      const target={...DEFAULT_COLLAGE,layers:[makeLayer('replacement',0)]};
      assert.ok(applyCustomTemplate(target,customTemplate(edit)));
      assert.equal(target.layers.filter(layer=>layer.asset==='replacement').length,1);
    }
    if(signatures.length===2)assert.notDeepEqual(...signatures);
  }
  assert.equal(ids.size,51);
  assert.equal(Object.keys(PLAYERS).length,15);
  assert.equal(makePlayer('cd').style,'cd');
});

test('social grid has numbered non-overlapping square regions and a well-formed ZIP directory',async()=>{
  for(const count of [1,2,3,4,6,9]){
    const plan=gridPlan(count,128);
    assert.equal(plan.width*plan.height,count*128*128);
    assert.deepEqual(plan.regions.map(region=>region.index),Array.from({length:count},(_,i)=>i+1));
  }
  const edit={layers:[{cell:'2',x:.5,y:.5},{x:.2,y:.2}]};
  assert.equal(independentCell(edit,2,2).layers.length,1);
  const zip=Buffer.from(await (await zipImages([['01.png',new Blob(['first'])],['02.png',new Blob(['second'])]])).arrayBuffer());
  assert.equal(zip.readUInt32LE(0),0x04034b50);
  assert.equal(zip.readUInt16LE(zip.length-12),2);
  assert.equal(zip.readUInt32LE(zip.readUInt32LE(zip.length-6)),0x02014b50);
});

import {recoverAlpha,splitComponents,gridBoxes} from '../app/smart-cut.mjs';
import {ARTWORK} from '../app/artwork.mjs';

test('edge-connected white is removed, enclosed white artwork and translucent rims are preserved',()=>{
  const width=40,height=30,data=new Uint8ClampedArray(width*height*4).fill(255);
  function rect(x,y,w,h,color){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set(color,4*(j*width+i));}
  rect(4,4,9,13,[30,36,40,255]);rect(6,7,5,4,[255,255,255,255]);rect(13,6,1,5,[210,212,209,128]);
  rect(23,8,9,11,[51,45,38,255]);
  const result=recoverAlpha(data,width,height,{background:'auto',tolerance:28,softness:32,edge:2});
  const alpha=(x,y)=>result.data[(y*width+x)*4+3];
  assert.equal(result.mode,'white');assert.equal(alpha(0,0),0);assert.equal(alpha(7,8),255);
  assert.ok(alpha(13,8)>0&&alpha(13,8)<128);
  assert.equal(splitComponents(result.data,width,height,{join:3}).length,2);
  assert.equal(gridBoxes(result.data,width,height,2,3,true).length,6);
  assert.equal(ARTWORK.length,102);
  assert.equal(new Set(ARTWORK.map(item=>item.id)).size,ARTWORK.length);
});

test('dark paper removal preserves an enclosed black detail',()=>{
  const w=24,h=24,data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const border=x===6||x===17||y===6||y===17;
    const ink=x>=6&&x<=17&&y>=6&&y<=17&&border?230:0;
    data.set([ink,ink,ink,255],(y*w+x)*4);
  }
  const result=recoverAlpha(data,w,h);
  assert.equal(result.mode,'black');
  assert.equal(result.data[3],0);assert.equal(result.data[(10*w+10)*4+3],255);
});

test('Smart Cut keeps neighboring full motifs separate while joining letter strokes',()=>{
  const width=100,height=50,data=new Uint8ClampedArray(width*height*4);
  function rect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data[(j*width+i)*4+3]=255;}
  rect(4,4,16,16);rect(22,4,16,16);
  rect(56,20,4,19);rect(62,20,4,19);rect(68,20,4,19);rect(69,16,2,3);
  const results=splitComponents(data,width,height,{join:8,minPixels:4});
  assert.equal(results.length,3);
  assert.ok(results[0].x+results[0].width<=results[1].x);
  assert.ok(results[2].width>=16);
});

import {paletteFromPixels,contrast} from '../app/chroma.mjs';
import {bundleAesthetics,readAesthetics,makeCollectible} from '../app/aesthetics.mjs';
import {createSocial,SOCIAL} from '../app/studio-social.mjs';
import {trimAlpha} from '../app/smart-cut.mjs';

test('automatically groups repeated colors and computes contrasting text',()=>{
  const data=new Uint8ClampedArray([230,215,200,255,232,216,199,255,19,16,24,255,20,17,23,255,
    64,126,151,255,66,125,151,255,171,82,104,255,172,81,105,255]);
  assert.deepEqual(paletteFromPixels(data,6),['#e7d8c8','#417e97','#ac5269','#141118']);
  assert.equal(contrast('#111111'),'#f9f7f1');assert.equal(contrast('#eeeeee'),'#181617');
});

test('portable studio pack rejects tampering and removes private file references',async()=>{
  const layer=makeCollectible('player','My record',{kind:'player',cover:'private-id',player:{title:'Record',progress:.55}},'Music');
  assert.equal(layer.data.cover,undefined);
  const json=await bundleAesthetics([layer],'{"format":"veil-library"}');
  assert.deepEqual((await readAesthetics(json)).collection,[layer]);
  await assert.rejects(()=>readAesthetics(json.replace('My record','Tampered record')),/完整性/);
});

test('independent social layouts have per-tile editable content and continuous overlays stay unassigned',()=>{
  for(const [id,[title,count,mode]] of Object.entries(SOCIAL)){
    const edit=structuredClone(DEFAULT_COLLAGE);createSocial(edit,id);
    assert.equal(edit.grid.count,count,title);
    if(mode==='independent'&&count>1){
      assert.equal(new Set(edit.layers.map(layer=>layer.cell)).size,count);
      assert.ok(edit.layers.length<=32);
    }
    if(mode==='continuous')assert.ok(edit.layers.every(layer=>!layer.cell));
  }
});

test('Smart Cut optionally removes small enclosed holes and crops only empty pixels',()=>{
  const width=45,height=45;
  const data=new Uint8ClampedArray(4*width*height).fill(255);
  for(let y=5;y<31;y++)for(let x=5;x<31;x++){
    if(x>14&&x<18&&y>14&&y<18)continue;
    data.fill(90,4*(y*width+x),4*(y*width+x)+3);
  }
  const mark=4*(16*width+16)+3;
  assert.equal(recoverAlpha(data,width,height).data[mark],255);
  const fixed=recoverAlpha(data,width,height,{details:true});
  assert.equal(fixed.data[mark],0);
  assert.deepEqual(trimAlpha(fixed.data,width,{x:0,y:0,width,height}),{x:3,y:3,width:30,height:30});
});
