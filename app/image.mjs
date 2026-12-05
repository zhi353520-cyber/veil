import {parse as parseExif} from './vendor/exifr.mjs';

// Read a bounded JPEG APP1 TIFF header. All offsets remain relative to that TIFF.
export function readJPEGMetadata(buffer) {
  const bytes=new Uint8Array(buffer), view=new DataView(buffer);
  if (view.byteLength<4 || view.getUint16(0)!==0xffd8) return {};
  for (let p=2; p+4<=bytes.length && bytes[p]===255;) {
    const marker=bytes[p+1];
    if (marker===0xda || marker===0xd9) break;
    if (marker===255) { p++; continue; }
    const length=view.getUint16(p+2), end=p+2+length;
    if (length<2 || end>bytes.length) break;
    if (marker===225 && length>=14 && bytes.slice(p+4,p+10).join() === '69,120,105,102,0,0') {
      try { return readTIFF(new DataView(buffer,p+10,end-p-10)); }
      catch { return {}; }
    }
    p=end;
  }
  return {};
}
function readTIFF(view) {
  const magic=view.getUint16(0);
  if (magic!==0x4949 && magic!==0x4d4d) return {};
  const little=magic===0x4949, u16=p=>view.getUint16(p,little), u32=p=>view.getUint32(p,little);
  if (u16(2)!==42) return {};
  const tags={0x010f:'make',0x0110:'model',0x0112:'orientation',0x8769:'exif',0x920a:'focal',0xa405:'equivalent',0xa434:'lens',0x829d:'aperture',0xa406:'scene',0xa401:'customRendered',0xa404:'digitalZoom'};
  const result={};
  function directory(offset) {
    const count=u16(offset);
    if (offset+2+count*12>view.byteLength) return;
    for (let i=0;i<count;i++) {
      const p=offset+2+i*12, tag=tags[u16(p)], type=u16(p+2), n=u32(p+4);
      if (!tag || !n) continue;
      if (type===2 && n<=1024) {
        const start=n<=4?p+8:u32(p+8);
        if (start+n<=view.byteLength) result[tag]=new TextDecoder().decode(new Uint8Array(view.buffer,view.byteOffset+start,n)).split('\0')[0].trim();
      }
      if (type===3 && n===1) result[tag]=u16(p+8);
      if (type===4 && n===1) result[tag]=u32(p+8);
      if (type===5 && n===1) {
        const start=u32(p+8);
        if (start+8<=view.byteLength && u32(start+4)!==0) result[tag]=u32(start)/u32(start+4);
      }
    }
  }
  directory(u32(4));
  if (Number.isInteger(result.exif)) directory(result.exif);
  delete result.exif;
  return result;
}
function photoFormat(file,header){
  const bytes=new Uint8Array(header,0,Math.min(header.byteLength,48));
  if(bytes[0]===255&&bytes[1]===216)return 'JPEG';
  if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)return 'PNG';
  const headerText=String.fromCharCode(...bytes);
  if(headerText.slice(4,8)==='ftyp'&&/(heic|heix|hevc|hevx|mif1|msf1)/.test(headerText)&&!/(avif|avis)/.test(headerText))return 'HEIF';
  if(file.type==='image/heic'||file.type==='image/heif')return 'HEIF';
  if(/^image\//.test(file.type))return file.type.slice(6).toUpperCase();
  return null;
}
async function readPhotoMetadata(file, header) {
  const jpeg = header.byteLength >= 2 && new DataView(header).getUint16(0) === 0xffd8;
  const fallback = jpeg ? readJPEGMetadata(header) : {};
  fallback.format=photoFormat(file,header);
  try {
    const tags = await parseExif(file, {
      tiff: true, ifd0: true, exif: true, gps: false, iptc: false, xmp: false, icc: false,
      translateValues: false, reviveValues: false,
      pick: ['Make', 'Model', 'LensMake', 'LensModel', 'FocalLength', 'FocalLengthIn35mmFormat',
        'Orientation', 'DigitalZoomRatio', 'Software', 'ExposureTime', 'FNumber', 'ISO',
        'SceneCaptureType', 'CustomRendered', 'ExposureMode']
    });
    const fields = {Make:'make', Model:'model', LensMake:'lensMake', LensModel:'lens',
      FocalLength:'focal', FocalLengthIn35mmFormat:'equivalent', Orientation:'orientation',
      DigitalZoomRatio:'digitalZoom', Software:'software', ExposureTime:'exposureTime',
      FNumber:'aperture', ISO:'iso', SceneCaptureType:'scene', CustomRendered:'customRendered', ExposureMode:'exposureMode'};
    for (const [tag, field] of Object.entries(fields)) {
      const value = tags?.[tag];
      if (typeof value === 'string' && value.trim()) fallback[field] = value.trim().slice(0, 256);
      if (Number.isFinite(value)) fallback[field] = value;
    }
  } catch {
    // A valid image can have a missing, malformed or unsupported metadata block.
  }
  return fallback;
}
export async function decodePhoto(file) {
  // A DOM Image decodes with the browser's EXIF orientation applied.
  if (!file.size || file.size>100*1024*1024) throw new Error('请选择小于 100 MB 的照片。');
  if (file.type==='image/svg+xml' || /\.svgz?$/i.test(file.name ?? '')) throw new Error('请选择位图照片。');
  const header=await file.slice(0,256*1024).arrayBuffer();
  const url=URL.createObjectURL(file);
  const image=new Image();
  image.decoding='async';
  try {
    image.src=url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error();
    return {image,width:image.naturalWidth,height:image.naturalHeight,metadata:await readPhotoMetadata(file,header)};
  } catch { throw new Error('此浏览器无法读取该照片。请尝试 JPEG 或 PNG。'); }
  finally { URL.revokeObjectURL(url); }
}
export function encodeCanvas(canvas,type,quality) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if (!blob || blob.type!==type) reject(new Error('当前设备无法按所选尺寸或格式导出。'));
    else resolve(blob);
  },type,quality));
}

// Rebuild a short JPEG EXIF block from explicitly permitted tags. Orientation becomes 1.
export function attachCaptureMetadata(jpeg,source) {
  const str=new TextEncoder();
  const ascii=value=>[...str.encode(String(value).replace(/[^ -~]/g,'')) ,0];
  const top=[];
  const exif=[];
  if (source.make) top.push([0x010f,2,ascii(source.make)]);
  if (source.model) top.push([0x0110,2,ascii(source.model)]);
  top.push([0x0112,3,1]);
  if (Number.isFinite(source.focal)&&source.focal>0) exif.push([0x920a,5,source.focal]);
  if (Number.isInteger(source.equivalent)) exif.push([0xa405,3,source.equivalent]);
  if (source.lens) exif.push([0xa434,2,ascii(source.lens)]);
  const exifOffset=8+2+(top.length+(exif.length?1:0))*12+4;
  if (exif.length) top.push([0x8769,4,exifOffset]);
  let tail=exifOffset+(exif.length?2+exif.length*12+4:0);
  const tiff=new ArrayBuffer(tail+[...top,...exif].reduce((sum,[,type,v])=>sum+(type===2&&v.length>4?v.length:type===5?8:0),0));
  const view=new DataView(tiff), bytes=new Uint8Array(tiff);
  view.setUint16(0,0x4949); view.setUint16(2,42,true);view.setUint32(4,8,true);
  function write(offset,tags) {
    view.setUint16(offset,tags.length,true);
    tags.forEach(([id,type,value],index)=>{
      const p=offset+2+index*12;
      view.setUint16(p,id,true);view.setUint16(p+2,type,true);view.setUint32(p+4,type===2?value.length:1,true);
      if (type===2 && value.length<=4) bytes.set(value,p+8);
      else if (type===2) {view.setUint32(p+8,tail,true);bytes.set(value,tail);tail+=value.length;}
      else if (type===5) {view.setUint32(p+8,tail,true);view.setUint32(tail,Math.round(value*1000),true);view.setUint32(tail+4,1000,true);tail+=8;}
      else if (type===3) view.setUint16(p+8,value,true);
      else view.setUint32(p+8,value,true);
    });
  }
  write(8,top);
  if (exif.length) write(exifOffset,exif);
  const length=bytes.length+8;
  return new Blob([jpeg.slice(0,2),new Uint8Array([255,225,length>>8,length&255,69,120,105,102,0,0]),bytes,jpeg.slice(2)],{type:'image/jpeg'});
}
