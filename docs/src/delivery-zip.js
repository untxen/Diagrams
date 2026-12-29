// OPC packages use ZIP. Store each part once, without a separate archive-sized buffer.
const encoder=new TextEncoder()
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let b=0;b<8;b++)i=i&1?(i>>>1)^0xedb88320:i>>>1
  return i
})
function crc32(data){
  let crc=-1
  for(let i=0;i<data.length;i++)crc=crcTable[(crc^data[i])&255]^(crc>>>8)
  return (crc^-1)>>>0
}
function header(size){
  const view=new DataView(new ArrayBuffer(size))
  return {
    data:view.buffer,
    short:(offset,n)=>view.setUint16(offset,n,true),
    long:(offset,n)=>view.setUint32(offset,n,true)
  }
}

// entries can be a Map or any iterable of [relative path, UTF-8 string | Uint8Array].
export function zip(entries,mime='application/zip'){
  const files=[],directory=[],names=new Set()
  let offset=0,size=0
  for(const [path,value] of entries){
    if(typeof path!=='string'||/[\\:\0]/.test(path)||path.split('/').some(s=>!s||s==='.'||s==='..')||names.has(path))
      throw Error('Invalid or duplicate archive path')
    names.add(path)
    const name=encoder.encode(path)
    const data=typeof value==='string'?encoder.encode(value):value
    if(!(data instanceof Uint8Array))throw Error('Use text or binary data for each archive entry')
    const n=data.byteLength
    size+=46+name.length
    if(name.length>65535||names.size>=65535||offset+30+name.length+n+size+22>=0xffffffff)
      throw Error('Archive too large. Export fewer views at once.')
    const crc=crc32(data)
    const local=header(30),central=header(46)
    local.long(0,0x04034b50)
    central.long(0,0x02014b50)
    central.short(4,20)
    central.long(42,offset)
    for(const [part,i] of [[local,4],[central,6]]){
      part.short(i,20)
      part.short(i+2,0x800) // UTF-8 filenames
      part.short(i+8,33) // 1980-01-01, minimum DOS date
      part.long(i+10,crc)
      part.long(i+14,n)
      part.long(i+18,n)
      part.short(i+22,name.length)
    }
    files.push(local.data,name,data)
    directory.push(central.data,name)
    offset+=30+name.length+n
  }
  const end=header(22)
  end.long(0,0x06054b50)
  end.short(8,names.size)
  end.short(10,names.size)
  end.long(12,size)
  end.long(16,offset)
  return new Blob([...files,...directory,end.data],{type:mime})
}

// The workspace backup reader accepts only this writer's stored UTF-8 parts.
// It never extracts paths to disk, inflates entries or follows external links.
export function readZip(buffer){
  const view=new DataView(buffer),files=new Map(),utf8=new TextDecoder('utf-8',{fatal:true})
  const short=i=>view.getUint16(i,true),long=i=>view.getUint32(i,true)
  const check=ok=>{if(!ok)throw Error('Use an unmodified ZIP backup created by Diagrams.')}
  const end=view.byteLength-22
  check(end>0&&end<32*1024*1024&&long(end)===0x06054b50)
  const size=short(end+10),boundary=long(end+16)
  check(size&&size<=10000&&boundary+long(end+12)===end)
  let cursor=0,directory=boundary
  for(let i=0;i<size;i++){
    check(cursor+30<=boundary&&directory+46<=end&&long(cursor)===0x04034b50&&long(directory)===0x02014b50)
    check(short(cursor+6)===0x800&&!short(cursor+8)&&!short(cursor+28)&&long(directory+42)===cursor)
    const n=long(cursor+18),len=short(cursor+26),start=cursor+30+len
    check(n===long(cursor+22)&&start+n<=boundary&&directory+46+len<=end&&len===short(directory+28))
    const path=utf8.decode(new Uint8Array(buffer,cursor+30,len))
    check(!files.has(path)&&!/[\\:\0]/.test(path)&&path.split('/').every(s=>s&&s!=='.'&&s!=='..'))
    check(path===utf8.decode(new Uint8Array(buffer,directory+46,len)))
    const data=new Uint8Array(buffer,start,n)
    check(crc32(data)===long(cursor+14)&&long(cursor+14)===long(directory+16))
    files.set(path,utf8.decode(data))
    cursor=start+n;directory+=46+len
  }
  check(cursor===boundary&&directory===end)
  return files
}
