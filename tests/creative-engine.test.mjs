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
