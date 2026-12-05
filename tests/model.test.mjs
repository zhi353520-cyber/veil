import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PHOTO,effectiveColor,photoPlan,radialPoint,validateCalibration} from '../app/model.mjs';
import {attachCaptureMetadata,readJPEGMetadata} from '../app/image.mjs';

const p={schema:1,projection:'brown-radial',state:'uncorrected',width:4000,height:3000,k1:-.28,k2:.03,cx:.5,cy:.5};
test('calibration requires uncorrected, dimension-matched, monotonic geometry',()=>{
  assert.deepEqual(validateCalibration(p,4000,3000),p);
  for(const profile of [{...p,state:'unknown'},{...p,width:40},{...p,k1:Infinity},
    {...p,k1:-1,k2:-1,cx:0,cy:0}]){
    assert.throws(()=>validateCalibration(profile,4000,3000));
  }
});
test('the identity amount and optical center are fixed; radial signs move backward samples',()=>{
  assert.deepEqual(radialPoint(0,0,p,0),[0,0]);
  assert.deepEqual(radialPoint(.5,.5,p,1),[.5,.5]);
  assert.ok(radialPoint(.9,.6,p,1)[0]<.9);
  assert.ok(radialPoint(.9,.6,{...p,k1:.28},1)[0]>.9);
});
test('cropping and quarter-turn preserve the expected pixel dimensions',()=>{
  const result=photoPlan(4000,3000,{...DEFAULT_PHOTO,turn:1,ratio:'4:5'});
  assert.deepEqual([result.width,result.height],[3000,3750]);
  assert.ok(Math.abs(result.basis[0])<1e-8);
});
test('a texture override can turn off inherited film grain',()=>{
  assert.equal(effectiveColor({...DEFAULT_PHOTO,filter:'胶片'}).grain,.23);
  assert.equal(effectiveColor({...DEFAULT_PHOTO,filter:'胶片',texture:{grain:0}}).grain,0);
  assert.equal(effectiveColor({...DEFAULT_PHOTO,filter:'清新自然'}).grain,0);
});
test('JPEG metadata is rebuilt from a whitelist and orientation is normalized',async()=>{
  const blob=new Blob([Uint8Array.of(255,216,255,217)],{type:'image/jpeg'});
  const result=attachCaptureMetadata(blob,{make:'Apple',model:'iPhone',focal:5.1,equivalent:26,lens:'Wide',orientation:6,GPSLatitude:45});
  const bytes=await result.arrayBuffer();
  assert.deepEqual(readJPEGMetadata(bytes),{make:'Apple',model:'iPhone',focal:5.1,equivalent:26,lens:'Wide',orientation:1});
  assert.ok(!Buffer.from(bytes).includes(Buffer.from('GPS')));
  assert.deepEqual(readJPEGMetadata(bytes.slice(0,14)),{});
});

test('bounded JPEG reader extracts EXIF aperture, scene and mirrored orientation',()=>{
  const tiff=Buffer.alloc(76);
  tiff.write('II',0,'ascii');
  tiff.writeUInt16LE(42,2);
  tiff.writeUInt32LE(8,4);
  function entry(offset,tag,type,value){
    tiff.writeUInt16LE(tag,offset);
    tiff.writeUInt16LE(type,offset+2);
    tiff.writeUInt32LE(1,offset+4);
    tiff.writeUInt32LE(value,offset+8);
  }
  tiff.writeUInt16LE(2,8);
  entry(10,0x0112,3,7);
  entry(22,0x8769,4,38);
  tiff.writeUInt16LE(2,38);
  entry(40,0x829d,5,68);
  entry(52,0xa406,3,2);
  tiff.writeUInt32LE(19,68);
  tiff.writeUInt32LE(10,72);
  const jpeg=Buffer.concat([Buffer.from([255,216,255,225,0,84,69,120,105,102,0,0]),tiff,Buffer.from([255,217])]);
  assert.deepEqual(readJPEGMetadata(Uint8Array.from(jpeg).buffer),{orientation:7,aperture:1.9,scene:2});
});
