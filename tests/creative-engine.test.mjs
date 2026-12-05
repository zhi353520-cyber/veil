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

test('all 28 templates have distinct pairs and preserve imported and locked photos',()=>{
  assert.equal(FAMILIES.length,14);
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
    assert.notDeepEqual(...signatures);
  }
  assert.equal(ids.size,28);
  assert.equal(Object.keys(PLAYERS).length,7);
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
