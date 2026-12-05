import {validateCalibration} from './model.mjs';

const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
const hashPattern = /^[a-f0-9]{64}$/;
const presentText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1024;
const validOrientation = value => Number.isInteger(value) && value >= 1 && value <= 8;

export function identifyCamera(metadata) {
  const lens = normalize(metadata.lens);
  const equivalent = metadata.equivalent;
  const optical = /ultra[ -]?wide|超广角/.test(lens) ? '超广角' :
    /telephoto|长焦/.test(lens) ? '长焦' :
    /\bwide(?: angle)?\b|广角/.test(lens) ? '广角' : null;
  const equivalentClass = equivalent > 0 && equivalent <= 18 ? '超广角视角' :
    equivalent >= 55 ? '长焦视角' : equivalent > 18 && equivalent <= 38 ? '广角视角' : null;
  return {
    facing: /\bfront\b|truedepth|前置/.test(lens) ? '前置' :
      /\b(back|rear)\b|后置/.test(lens) ? '后置' : null,
    lensType: optical ?? (equivalentClass ? equivalentClass + '（按等效焦距推断）' : null)
  };
}

const priorityModels=new Map([
  ['iphone 18 pro','iPhone 18 Pro'],
  ['iphone 15 pro max','iPhone 15 Pro Max']
]);
// Published Adobe lens identifiers, corroborated by Apple's camera layouts.
// These reference values identify a lens only. They are not distortion data.
const lensIdentities={
  'iPhone 18 Pro':[
    [2.7,1.9,'前置','前置摄像头'],[2.2,2.2,'后置','超广角'],
    [6.9,1.5,'后置','主摄'],[16.9,2.8,'后置','长焦']
  ],
  'iPhone 15 Pro Max':[
    [2.69,1.9,'前置','前置摄像头'],[2.22,2.2,'后置','超广角'],
    [6.86,1.78,'后置','主摄'],[15.66,2.8,'后置','长焦']
  ]
};
const scenes={1:'风景（EXIF）',2:'人像场景（EXIF）',3:'夜景场景（EXIF）'};

export function describeCapture(metadata,facingOverride){
  const known=identifyCamera(metadata);
  const apple=normalize(metadata.make)==='apple';
  const device=apple?priorityModels.get(normalize(metadata.model)):undefined;
  const facingHint=known.facing??facingOverride??null;
  const lensNumbers=normalize(metadata.lens).match(/([0-9.]+)\s*mm\s+f\s*\/\s*([0-9.]+)\s*$/);
  const focal=lensNumbers?Number(lensNumbers[1]):metadata.focal;
  const aperture=lensNumbers?Number(lensNumbers[2]):metadata.aperture;
  const reference=lensIdentities[device]?.find(([length,stop,side])=>
    length===focal&&stop===aperture&&(!facingHint||side===facingHint)
  );
  const facing=facingHint??reference?.[2]??null;
  const digitalZoom=Number.isFinite(metadata.digitalZoom)&&metadata.digitalZoom>1;
  const format=metadata.format??null;
  const mode=facingOverride?'VEIL. 应用内相机':
    (Number.isInteger(metadata.scene)?scenes[metadata.scene]:null)??(digitalZoom?'数字变焦（EXIF）':'未知');
  return {...known,lensType:reference?.[3]??known.lensType,device,facing,format,mode,
    indicatesMirrored:[2,4,5,7].includes(metadata.orientation),
    mayBeSystemCorrected:apple||Boolean(facingOverride)};
}

const optionalIdentity={
  format:value=>['JPEG','HEIF','PNG','DNG','TIFF'].includes(value),
  equivalent:value=>Number.isFinite(value)&&value>0,
  aperture:value=>Number.isFinite(value)&&value>0,
  digitalZoom:value=>Number.isFinite(value)&&value>=0,
  scene:value=>Number.isInteger(value)&&value>=0&&value<=3,
  customRendered:value=>Number.isInteger(value)&&value>=0&&value<=65535
};

export function matchesCameraIdentity(metadata,camera){
  return ['make','model','lens','focal','orientation',...Object.keys(optionalIdentity)].every(key=>{
    if(camera[key]===undefined)return true;
    return ['make','model','lens','format'].includes(key)?
      normalize(metadata[key])===normalize(camera[key]):metadata[key]===camera[key];
  });
}

// Release registry. Add only measured records with independent validation and file-level provenance.
const bundledProfiles=[];

export function validateCatalog(input) {
  if (input?.schema !== 1 || !Array.isArray(input.profiles) || input.profiles.length > 64) {
    throw new Error('校准库格式不符，或超过 64 个档案。');
  }
  const hashes = new Set();
  return input.profiles.map(item => {
    const camera = item?.camera;
    const evidence = item?.evidence;
    const originals = item?.uncorrectedSHA256;
    if (![camera?.make, camera?.model, camera?.lens, evidence?.source, evidence?.capturePipeline].every(presentText) ||
        !Number.isFinite(camera.focal) || camera.focal <= 0 || !validOrientation(camera.orientation) ||
        !Number.isInteger(item.width) || !Number.isInteger(item.height) || item.width <= 0 || item.height <= 0 ||
        !Number.isInteger(evidence.holdoutCount) || evidence.holdoutCount < 2 ||
        !Number.isFinite(evidence.beforeRmsPx) || !Number.isFinite(evidence.afterRmsPx) ||
        evidence.afterRmsPx < 0 || evidence.beforeRmsPx <= evidence.afterRmsPx ||
        !Array.isArray(originals) || originals.length < 1 || originals.length > 256) {
      throw new Error('校准库需要设备、镜头、拍摄管线、独立样本误差与已确认未校正的原片指纹。');
    }
    const mode={};
    for(const [key,valid] of Object.entries(optionalIdentity)){
      if(camera[key]===undefined)continue;
      if(!valid(camera[key]))throw new Error('校准库含无效的拍摄模式字段。');
      mode[key]=camera[key];
    }
    for (const hash of originals) {
      if (typeof hash !== 'string' || !hashPattern.test(hash) || hashes.has(hash)) {
        throw new Error('校准库包含无效或重复的 SHA-256 指纹。');
      }
      hashes.add(hash);
    }
    return {
      ...validateCalibration(item, item.width, item.height),
      camera: {make: camera.make, model: camera.model, lens: camera.lens, focal: camera.focal, orientation: camera.orientation,...mode},
      evidence: {source: evidence.source, capturePipeline: evidence.capturePipeline,
        holdoutCount: evidence.holdoutCount, beforeRmsPx: evidence.beforeRmsPx, afterRmsPx: evidence.afterRmsPx},
      uncorrectedSHA256: [...originals]
    };
  });
}

export async function matchCalibration(file, decoded, catalog, digest = async blob => {
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}) {
  const {metadata, width, height} = decoded;
  const candidates = [...bundledProfiles,...catalog].filter(item =>
    item.width===width&&item.height===height&&matchesCameraIdentity(metadata,item.camera)
  );
  if (!candidates.length) return null;
  const fingerprint = await digest(file);
  const matches=candidates.filter(item=>item.uncorrectedSHA256.includes(fingerprint));
  if(matches.length!==1)return null;
  const [match]=matches;
  return {...validateCalibration(match, width, height), source: match.evidence.source,
    pipeline: match.evidence.capturePipeline, verification: 'catalog'};
}
