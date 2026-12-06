import test from 'node:test';
import assert from 'node:assert/strict';
import {stackBlocks,replaceStack,moveStack,moveStackTo,combineStack,transformStack} from '../app/layer-stack.mjs';

const block=(...ids)=>stackBlocks(ids.map(id=>({id})));
const order=blocks=>blocks.map(item=>item.key).join('');
test('stack step, endpoints and drag retain the relative order of selected blocks',()=>{
  const layers=block('a','b','c','d','e');
  const selected=new Set(['a','c']);
  assert.equal(order(moveStack([],selected,'up')),'');
  assert.equal(order(moveStack(layers,selected,'up')),'badce');
  assert.equal(order(moveStack(layers,selected,'down')),'acbde');
  assert.equal(order(moveStack(layers,selected,'top')),'bdeac');
  assert.equal(order(moveStack(layers,selected,'bottom')),'acbde');
  assert.equal(order(moveStackTo(layers,'a','d')),'bcdae');
});
test('group and merge preserve originals, internal order and other social cells',()=>{
  const layers=[{id:'a'},{id:'outside',cell:'2'},{id:'b',asset:'photo'},{id:'c',kind:'player'}];
  const scope=new Set(['a','b','c']);
  const picked=new Set(['a','c']);
  const next=combineStack(stackBlocks(layers,layer=>scope.has(layer.id)),picked,'g',false);
  const result=replaceStack(layers,scope,next);
  assert.deepEqual(result.map(layer=>layer.id),['b','outside','a','c']);
  assert.equal(result[0].asset,'photo');
  const main=stackBlocks(result,layer=>scope.has(layer.id));
  assert.deepEqual(main.map(entry=>entry.key),['b','g']);
  assert.deepEqual(combineStack(main,new Set(['g']),'merged',true).slice(1).map(item=>item.merged),[true,true]);
  assert.ok(layers.every(layer=>!layer.group));
});
test('whole-group transforms honor portrait canvas aspect and retain group spacing',()=>{
  const layers=[{x:.2,y:.5,scale:.35,angle:0},{x:.8,y:.5,scale:.2,angle:30}];
  const [first,second]=transformStack(layers,[.5,.5],[.6,.45],.5,Math.PI/2,400,800);
  assert.ok(Math.abs(first.x-.6)<1e-8&&Math.abs(first.y-.375)<1e-8&&Math.abs(second.y-.525)<1e-8);
  assert.deepEqual([first.scale,first.angle,second.scale,second.angle],[.175,90,.1,120]);
});
