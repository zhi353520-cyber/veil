import assert from 'node:assert/strict';
import test from 'node:test';
import {describeCapture,identifyCamera,matchCalibration,validateCatalog} from '../app/calibration.mjs';
import {applyTemplate,COLLAGE_TEMPLATES,polygonContains,validMask} from '../app/collage.mjs';
import {DEFAULT_COLLAGE,makeLayer,radialPoint,validateCalibration} from '../app/model.mjs';

const hash='ab'.repeat(32);
const profile={
  schema:1,projection:'brown-radial',state:'uncorrected',width:512,height:384,
  k1:-.29,k2:.06,cx:.44,cy:.53,
  camera:{make:'Fixture camera',model:'Test rig',lens:'rear ultra wide',focal:2.2,orientation:1},
  evidence:{source:'Synthetic fixture',capturePipeline:'Synthetic grid',holdoutCount:3,beforeRmsPx:3.1,afterRmsPx:.3},
  uncorrectedSHA256:[hash]
};

test('automatic optical profile requires exact metadata, orientation, dimensions and uncorrected original fingerprint',async()=>{
  const catalog=validateCatalog({schema:1,profiles:[profile]});
  const decoded={width:512,height:384,metadata:{...profile.camera}};
  const calls=[];
  const digest=async file=>{calls.push(file);return hash;};
  const file={};
  const match=await matchCalibration(file,decoded,catalog,digest);
  assert.equal(match.verification,'catalog');
  assert.equal(match.k1,profile.k1);
  assert.deepEqual(calls,[file]);
  await assert.doesNotReject(()=>matchCalibration(file,{...decoded,metadata:{...decoded.metadata,model:' test   RIG '}},catalog,digest));
  for(const metadata of [{...decoded.metadata,orientation:6},{...decoded.metadata,focal:2.201},{...decoded.metadata,lens:undefined}]){
    assert.equal(await matchCalibration(file,{...decoded,metadata},catalog,digest),null);
  }
  assert.equal(await matchCalibration(file,{...decoded,width:513},catalog,digest),null);
  assert.equal(calls.length,2);
  assert.equal(await matchCalibration(file,decoded,catalog,async()=> 'cd'.repeat(32)),null);
  for(const bad of [
    {...profile,evidence:{...profile.evidence,afterRmsPx:5}},
    {...profile,uncorrectedSHA256:[hash,hash]},
    {...profile,state:'corrected'},
    {...profile,k1:-1,k2:-1,cx:0,cy:0}
  ])assert.throws(()=>validateCatalog({schema:1,profiles:[bad]}));
});

test('distortion keeps the optical center fixed and handles both signs and off-center axes',()=>{
  const data=validateCalibration(profile,512,384);
  assert.deepEqual(radialPoint(data.cx,data.cy,data,1),[data.cx,data.cy]);
  assert.deepEqual(radialPoint(.9,.83,data,0),[.9,.83]);
  assert.ok(radialPoint(.9,.83,data,1)[0]<.9);
  assert.ok(radialPoint(.9,.83,{...data,k1:.29},1)[1]>.83);
  assert.deepEqual(identifyCamera({lens:'Example back triple camera',equivalent:13}),
    {facing:'后置',lensType:'超广角视角（按等效焦距推断）'});
  assert.deepEqual(identifyCamera({make:'Apple',model:'iPhone',focal:2}),{facing:null,lensType:null});
});

test('collage templates keep original references, respect locked layers and support polygon masks',()=>{
  const edit={...DEFAULT_COLLAGE,ratio:'9:16',layers:[makeLayer('first',0),makeLayer('second',1)]};
  const locked=edit.layers[1];
  locked.locked=true;
  const original=structuredClone(locked);
  assert.equal(Object.keys(COLLAGE_TEMPLATES).length,9);
  for(const name of Object.keys(COLLAGE_TEMPLATES)){
    applyTemplate(edit,name);
    assert.deepEqual(edit.layers[1],original);
    assert.equal(edit.layers[0].asset,'first');
    assert.equal(edit.ratio,'9:16');
  }
  applyTemplate(edit,'清新精致');
  assert.equal(edit.layers[0].material,'无');
  const triangle=[[-.4,-.4],[.4,-.4],[0,.4]];
  assert.ok(validMask(triangle));
  assert.ok(polygonContains(triangle,0,0));
  assert.ok(!polygonContains(triangle,.4,.4));
  assert.ok(!validMask([[0,0],[.1,.1],[.4,.4]]));
});

test('exact capture mode is optional for old calibration libraries and enforced when supplied',async()=>{
  const defined={...profile,camera:{...profile.camera,format:'JPEG',aperture:2.2,scene:2,digitalZoom:1}};
  const catalog=validateCatalog({schema:1,profiles:[defined]});
  const photo={width:512,height:384,metadata:{...defined.camera}};
  const fingerprint=async()=>hash;
  assert.ok(await matchCalibration({},photo,catalog,fingerprint));
  for(const changes of [{format:'HEIF'},{scene:1},{aperture:2},{digitalZoom:2}]){
    assert.equal(await matchCalibration({},{...photo,metadata:{...photo.metadata,...changes}},catalog,fingerprint),null);
  }
  assert.equal(await matchCalibration({},photo,[...catalog,...catalog],fingerprint),null);
});

test('preferred Apple devices resolve camera labels without claiming a system correction state',()=>{
  const front=describeCapture({make:'Apple',model:' iPhone 18 Pro ',lens:'front TrueDepth camera',orientation:2,format:'HEIF',scene:2});
  assert.equal(front.device,'iPhone 18 Pro');
  assert.equal(front.facing,'前置');
  assert.equal(front.indicatesMirrored,true);
  assert.equal(front.mode,'人像场景（EXIF）');
  assert.equal(front.mayBeSystemCorrected,true);
  const rear=describeCapture({make:'Apple',model:'iPhone 15 Pro Max',lens:'back camera',equivalent:13,format:'JPEG',digitalZoom:2});
  assert.equal(rear.device,'iPhone 15 Pro Max');
  assert.equal(rear.facing,'后置');
  assert.match(rear.lensType,/视角/);
  assert.equal(rear.mode,'数字变焦（EXIF）');
  assert.equal(describeCapture({make:'Apple',model:'iPhone 15 Pro Max'}).mode,'未知');
  assert.equal(describeCapture({make:'Apple',model:'iPhone 18 Pro',lens:'back camera 6.9mm f/1.5'}).lensType,'主摄');
  assert.equal(describeCapture({make:'Apple',model:'iPhone 15 Pro Max',focal:15.66,aperture:2.8}).facing,'后置');
});
