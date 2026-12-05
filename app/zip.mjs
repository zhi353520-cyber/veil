const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=i&1?0xedb88320^(i>>>1):i>>>1;
  return i>>>0;
});

export async function zipImages(files){
  const local=[],directory=[];
  let offset=0,centralSize=0;
  for(const [name,blob] of files){
    const filename=new TextEncoder().encode(name);
    let crc=0xffffffff;
    for(const byte of new Uint8Array(await blob.arrayBuffer()))crc=crcTable[(crc^byte)&255]^(crc>>>8);
    crc=(crc^0xffffffff)>>>0;
    const header=new Uint8Array(30+filename.length),entry=new Uint8Array(46+filename.length);
    const a=new DataView(header.buffer),b=new DataView(entry.buffer);
    a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true);a.setUint16(6,0x800,true);a.setUint16(12,0x21,true);
    b.setUint32(0,0x02014b50,true);b.setUint16(4,20,true);b.setUint16(6,20,true);b.setUint16(8,0x800,true);b.setUint16(14,0x21,true);
    for(const [view,at] of [[a,14],[b,16]]){
      view.setUint32(at,crc,true);view.setUint32(at+4,blob.size,true);view.setUint32(at+8,blob.size,true);
      view.setUint16(at+12,filename.length,true);
    }
    b.setUint32(42,offset,true);header.set(filename,30);entry.set(filename,46);
    local.push(header,blob);directory.push(entry);offset+=header.length+blob.size;centralSize+=entry.length;
    if(offset+centralSize>0xffffffff)throw new Error('批量导出超过 ZIP 容量上限。');
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
  end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
  return new Blob([...local,...directory,end.buffer],{type:'application/zip'});
}
