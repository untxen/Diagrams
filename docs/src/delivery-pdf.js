import {color,layout,measure} from './delivery-layout.js?v=0.5.0'
import {diagram,numbers,rgb} from './delivery-svg.js?v=0.5.0'

// Keep PDF syntax ASCII, so object offsets count bytes even with Unicode labels.
function unicode(s){
  let hex='FEFF'
  for(let i=0;i<s.length;i++)hex+=s.charCodeAt(i).toString(16).padStart(4,'0')
  return '<'+hex+'>'
}
const ansi='€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'
// Draw arrows and common math marks directly. Several PDF readers ship no
// Symbol substitute. Coordinates are normalized to a one-em character box.
const marks={
  '→':'.07 -.32 m .91 -.32 l .65 -.56 m .91 -.32 l .65 -.08 l',
  '←':'.93 -.32 m .09 -.32 l .35 -.56 m .09 -.32 l .35 -.08 l',
  '≤':'.86 -.63 m .14 -.39 l .86 -.16 l .14 0 m .86 0 l',
  '≥':'.14 -.63 m .86 -.39 l .14 -.16 l .14 0 m .86 0 l',
  '−':'.09 -.32 m .91 -.32 l',
  '≠':'.1 -.43 m .9 -.43 l .1 -.2 m .9 -.2 l .3 -.05 m .7 -.6 l'
}
const superscript='⁰¹²³⁴⁵⁶⁷⁸⁹'
function encoded(s){
  let out=''
  for(const ch of s){
    let c=ch.codePointAt(0)
    if(c>255||c>=127&&c<160){
      c=ansi.indexOf(ch)
      if(c===-1)return null
      c+=128
    }
    out+=c<32||c>126?'\\'+c.toString(8).padStart(3,'0'):/[()\\]/.test(ch)?'\\'+ch:ch
  }
  return out
}
const reference=id=>id+' 0 R'
const len=p=>typeof p==='string'?p.length:p.byteLength
function file(){
  const objects=[null],bitmaps=[]
  function add(data){
    objects.push([data])
    return objects.length-1
  }
  function stream(bytes,params=''){
    if(typeof CompressionStream==='function'&&bytes.byteLength>=8192)bitmaps.push([objects.length,params])
    objects.push([`<< /Length ${len(bytes)} ${params} >>\nstream\n`,bytes,'\nendstream'])
    return objects.length-1
  }
  // Compact a page's Unicode masks before moving on to the next page.
  async function compact(){
    for(const [id,params] of bitmaps){
      const source=new Blob([objects[id][1]]).stream()
      const compressed=source.pipeThrough(new CompressionStream('deflate'))
      const bytes=await new Response(compressed).arrayBuffer()
      objects[id]=[`<< /Length ${bytes.byteLength} ${params} /Filter /FlateDecode >>\nstream\n`,bytes,'\nendstream']
    }
    bitmaps.length=0
  }
  function finish(root,info){
    const header='%PDF-1.7\n'
    const parts=[header,new Uint8Array([37,226,227,207,211,10])]
    let offset=header.length+6
    let xref=`xref\n0 ${objects.length}\n0000000000 65535 f \n`
    for(let i=1;i<objects.length;i++){
      xref+=String(offset).padStart(10,'0')+' 00000 n \n'
      for(const part of [i+' 0 obj\n',...objects[i],'\nendobj\n']){
        offset+=len(part)
        parts.push(part)
      }
    }
    parts.push(xref,`trailer\n<< /Size ${objects.length} /Root ${reference(root)} /Info ${reference(info)} >>\nstartxref\n${offset}\n%%EOF\n`)
    return new Blob(parts,{type:'application/pdf'})
  }
  return {add,stream,compact,finish,set:(id,data)=>{objects[id]=[data]}}
}

// Use browser shaping for runs the built-in fonts cannot represent. A high
// resolution stencil preserves transparency on dark diagrams. Keep color
// and alpha separately for emoji, which may have a solid silhouette.
function stencil(text,bold,mono,ink){
  const canvas=document.createElement('canvas')
  const font=`${bold?'bold ':''}56px ${mono?'Consolas':'Arial'},"Microsoft YaHei","Yu Gothic","Malgun Gothic","Noto Sans CJK SC","PingFang SC","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`
  try{
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.font=font
    const width=Math.max(1,Math.min(4096,Math.ceil(ctx.measureText(text).width)))
    const w=width+16,h=100
    canvas.width=w
    canvas.height=h
    ctx.font=font
    const colorGlyph=/\p{Extended_Pictographic}/u.test(text)
    if(colorGlyph)ctx.fillStyle=/^[a-f0-9]{6}$/i.test(ink)?'#'+ink:ink
    ctx.fillText(text,8,68,width)
    const rgba=ctx.getImageData(0,0,w,h).data
    if(colorGlyph){
      const pixels=new Uint8Array(3*w*h),opacity=new Uint8Array(w*h)
      for(let i=0;i<opacity.length;i++){
        pixels[i*3]=rgba[i*4]
        pixels[i*3+1]=rgba[i*4+1]
        pixels[i*3+2]=rgba[i*4+2]
        opacity[i]=rgba[i*4+3]
      }
      return {w,h,width,pixels,opacity}
    }
    const stride=Math.ceil(w/8),bytes=new Uint8Array(stride*h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(rgba[(y*w+x)*4+3]>95)bytes[y*stride+(x>>3)]|=128>>(x%8)
    }
    return {w,h,width,bytes}
  }finally{canvas.width=canvas.height=0}
}
// Some PDF readers ignore ActualText. Give each shaped run an invisible
// selection span with an explicit Unicode map for copy, search and indexing.
function unicodeMap(strings){
  return `/CIDInit /ProcSet findresource begin
12 dict begin begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Diagrams-UCS def /CMapType 2 def
1 begincodespacerange
<00> <ff>
endcodespacerange
${strings.length} beginbfchar
${strings.map((s,i)=>'<'+(33+i).toString(16)+'> <'+unicode(s).slice(5)).join('\n')}
endbfchar
endcmap CMapName currentdict /CMap defineresource pop end end`
}
function resources(doc){
  const masks=new Map(),states=new Map(),maps=[]
  function alpha(fill,stroke){
    if(fill===1&&stroke===1)return ''
    const key=fill+' '+stroke
    if(!states.has(key)){
      const id=doc.add(`<< /Type /ExtGState /ca ${fill} /CA ${stroke} >>`)
      states.set(key,{name:'G'+id,id})
    }
    return '/'+states.get(key).name+' gs'
  }
  function fallback(s,bold,mono,ink){
    const key=JSON.stringify([bold,mono,ink,s])
    if(!masks.has(key)){
      const {w,h,width,bytes,pixels,opacity}=stencil(s,bold,mono,ink)
      const image=`/Type /XObject /Subtype /Image /Width ${w} /Height ${h}`
      let id
      if(pixels){
        const mask=doc.stream(opacity,image+' /ColorSpace /DeviceGray /BitsPerComponent 8')
        id=doc.stream(pixels,image+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask '+reference(mask))
      }else id=doc.stream(bytes,image+' /ImageMask true /BitsPerComponent 1 /Decode [1 0]')
      if(!maps.length||maps.at(-1).length===90)maps.push([])
      const index=maps.at(-1).push(s)+32
      masks.set(key,{w,h,width,id,name:'I'+id,font:'U'+maps.length,code:index.toString(16),advance:measure(String.fromCharCode(index),1)})
    }
    return masks.get(key)
  }
  function text(s,x,y,size,ink,bold=false,anchor='start',target=0,mono=false){
    if(!s)return ''
    const font=(mono?'C':'H')+(bold?'B':'')
    const runs=[]
    let natural=0,mask
    for(const word of s.split(/([→←≤≥−≠⁰¹²³⁴⁵⁶⁷⁸⁹])/u)){
      if(!word)continue
      const mark=word.length===1?marks[word]:null,sup=word.length===1?superscript.indexOf(word):-1
      const code=mark?' ':sup>=0?String(sup):encoded(word)
      if(code===null){
        mask=fallback(s,bold,mono,ink)
        natural=mask.width*size/56
        break
      }
      const width=mark?(word==='→'||word==='←'?1:.61)*size:sup>=0?.4*size:
        mono?.6*word.length*size:measure(word,size,bold)
      runs.push({code,x:natural,sup:sup>=0,mark,width})
      natural+=width
    }
    const length=target||natural,scale=length/natural
    const start=x-(anchor==='middle'?length/2:anchor==='end'?length:0)
    const out=['q',rgb(ink),'rg']
    if(mask){
      const sx=length/mask.width,sy=size/56
      out.push('/Span << /ActualText',unicode(s),'>> BDC BT /'+mask.font,size,'Tf 3 Tr',
        numbers(length/(mask.advance*size),0,0,-1,start,y),'Tm <'+mask.code+'> Tj ET',
        numbers(mask.w*sx,0,0,-mask.h*sy,start-8*sx,y+32*sy),'cm /'+mask.name,'Do EMC')
    }else{
      const actual=runs.length>1||runs[0].sup||runs[0].mark
      if(actual)out.push('/Span << /ActualText',unicode(s),'>> BDC')
      out.push('BT')
      for(const run of runs){
        out.push('/'+font,run.sup?size*.68:size,'Tf',
          numbers(scale,0,0,-1,start+run.x*scale,y-(run.sup?size*.36:0)),'Tm ('+run.code+') Tj')
        if(run.mark)out.push('ET q',rgb(ink),'RG',numbers(run.width*scale,0,0,size,start+run.x*scale,y),
          'cm .08 w 1 J 1 j',run.mark,'S Q BT')
      }
      out.push('ET')
      if(actual)out.push('EMC')
    }
    out.push('Q')
    return out.join(' ')
  }
  function dictionary(){
    const names={H:'Helvetica',HB:'Helvetica-Bold',C:'Courier',CB:'Courier-Bold'}
    const fonts=Object.entries(names).map(([key,name])=>
      `/${key} << /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`).join(' ')
    const extra=maps.map((strings,i)=>`/U${i+1} << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /ToUnicode ${reference(doc.stream(unicodeMap(strings)))} >>`).join(' ')
    const entries=map=>[...map.values()].map(({name,id})=>'/'+name+' '+reference(id)).join(' ')
    return `<< /Font << ${fonts} ${extra} >> /ExtGState << ${entries(states)} >> /XObject << ${entries(masks)} >> >>`
  }
  function bitmap({pixels,w,h},{x,y,w:width,h:height}){
    const id=doc.stream(pixels,`/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8`)
    masks.set(id,{name:'I'+id,id})
    return 'q '+numbers(width,0,0,-height,x,y+height)+' cm /I'+id+' Do Q'
  }
  return {alpha,text,dictionary,bitmap}
}

const rect=(x,y,w,h,ink)=>rgb(ink)+' rg '+numbers(x,y,w,h)+' re f'
function render(page,frame,{text,alpha,bitmap}){
  const {w,h,margin:m,space,body,leading,pad,heading}=frame
  const {view,size}=page
  const out=[`1 0 0 -1 0 ${h} cm`,rect(m,0,56,4,color.accent),
    text(view.kind.toUpperCase(),m,27,11,color.accent,true),
    text(page.meta.toUpperCase(),w-m,27,10.5,color.muted,true,'end'),
    ...page.title.map((line,i)=>text(line,m,34+size+i*size*1.18,size,color.ink,true))]
  if(page.image){
    if(view.empty)out.push(text('Empty diagram',w/2,h/2,14,color.muted,false,'middle'))
    else if(view.raster)out.push(bitmap(view.raster,page.image))
    else out.push(diagram(view,page.image,text,alpha))
  }
  for(const table of page.tables||[]){
    out.push(rect(m,table.y,space,heading,color.shade))
    let x=m+pad
    for(const column of table.columns){
      out.push(text(column.title.toUpperCase(),x,table.y+18,10.5,color.accent,true))
      x+=column.width
    }
    for(const row of table.rows){
      if(row.shade)out.push(rect(m,row.y,space,row.h,color.stripe))
      x=m+pad
      for(const [i,cell] of row.cells.entries()){
        for(const [j,line] of cell.entries())out.push(text(line,x,row.y+6+body+j*leading,body,color.ink,i===0))
        x+=table.columns[i].width
      }
    }
  }
  out.push(rect(m,h-40,space,.8,color.rule),text(view.summary,m,h-19,11,color.muted),
    text(page.number,w-m,h-19,11,color.ink,true,'end'))
  if(page.link)out.push(text(page.link,w-m-105,h-19,11,color.accent,true,'end'))
  return out.join('\n')
}

export async function pdf(views){
  const {pages,frame}=layout(views,true)
  const doc=file(),assets=resources(doc)
  const tree=doc.add(),resourceId=doc.add(),outline=doc.add()
  const ids=pages.map(()=>doc.add()),bookmarks=views.map(()=>doc.add())
  const info=doc.add(`<< /Title ${unicode(views[0].title)} /Creator (Diagrams) /Subject (Architecture brief) >>`)
  const root=doc.add(`<< /Type /Catalog /Pages ${reference(tree)} /Outlines ${reference(outline)} /Lang (en-US) >>`)
  const dest=i=>`[${reference(ids[i])} /Fit]`
  for(const [i,page] of pages.entries()){
    const stream=doc.stream(render(page,frame,assets))
    await doc.compact()
    const end=frame.w-frame.margin-100
    const link=page.link?`/Annots [<< /Type /Annot /Subtype /Link /Rect [${end-175} 10 ${end} 34] /Border [0 0 0] /Dest ${dest(page.jump)} >>]`:''
    doc.set(ids[i],`<< /Type /Page /Parent ${reference(tree)} /Contents ${reference(stream)} ${link} >>`)
  }
  for(const [i,view] of views.entries()){
    const title=[view.label,view.title].filter(Boolean).join(' · ')
    const prev=i?'/Prev '+reference(bookmarks[i-1]):''
    const next=i<views.length-1?'/Next '+reference(bookmarks[i+1]):''
    doc.set(bookmarks[i],`<< /Title ${unicode(title)} /Parent ${reference(outline)} ${prev} ${next} /Dest ${dest(i)} >>`)
  }
  doc.set(outline,`<< /Type /Outlines /First ${reference(bookmarks[0])} /Last ${reference(bookmarks.at(-1))} /Count ${views.length} >>`)
  doc.set(resourceId,assets.dictionary())
  doc.set(tree,`<< /Type /Pages /Count ${ids.length} /Kids [${ids.map(reference).join(' ')}]
    /MediaBox [0 0 ${frame.w} ${frame.h}] /Resources ${reference(resourceId)} >>`)
  return doc.finish(root,info)
}
