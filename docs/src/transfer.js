import {validate,check,uid,chain,propose,changes} from './model.js?v=0.6.0'
import {vector,esc} from './draw.js?v=0.6.0'
import {createTemplate,lookup} from './templates.js?v=0.6.0'

export const maxBytes=2*1024*1024
export const copyDocument=d=>validate({...structuredClone(d),id:uid('d'),revision:0})
export function viewsFor(d,series,index,load,all=false){
  const t=lookup(d.templateId)
  const current={document:d,title:d.model.title,source:'current',level:t?.level||null}
  if(!all||!t?.levels)return [current]
  return t.levels.map(({id},i)=>{
    if(id===t.id)return current
    const saved=index.find(item=>item.seriesId===series&&item.templateId===id)
    const other=saved?load(saved.id):createTemplate(id)
    check(other.templateId===id,'This level no longer matches the original template.')
    return {document:other,title:other.model.title,source:saved?'saved':'reference',level:i+1}
  })
}
export function encodeBundle(views){
  return JSON.stringify({format:'diagrams.levels/v1',active:views.findIndex(v=>v.source==='current'),documents:views.map(v=>validate(v.document))},null,2)
}
// Spec edits match IDs. Existing layout, implementation notes, pins and
// template links belong to the canvas and survive an ordinary text edit.
export function editSpecification(base,parsed){
  const next=structuredClone(validate(parsed))
  const prior=new Map(base.model.nodes.map(n=>[n.id,n]))
  for(const n of next.model.nodes){
    const old=prior.get(n.id)
    if(n.notes===undefined&&old?.notes!==undefined)n.notes=old.notes
    if(n.notes===''&&old?.notes===undefined)delete n.notes
  }
  const {added,modified,removed}=changes(base,next)
  const put=[...added,...modified],model=next.model
  const assumptions=[]
  if(base.view.direction!==next.view.direction)assumptions.push('Change direction to '+(next.view.direction==='TB'?'top to bottom':'left to right'))
  if(base.model.title!==model.title)assumptions.push('Rename to '+model.title)
  const proposal=propose(base,{outcome:'change',question:'',title:model.title,kind:model.kind,direction:next.view.direction,
    putNodes:put.filter(n=>!n.source),putEdges:put.filter(n=>n.source),removeNodes:removed.filter(n=>!n.source).map(n=>n.id),
    removeEdges:removed.filter(n=>n.source).map(n=>n.id),assumptions})
  return {...proposal,counts:{added:added.length,modified:modified.length,removed:removed.length}}
}

export function parseData(text,current,selection=[]){
  const bytes=new Blob([text]).size
  check(bytes<=maxBytes*10,'This file exceeds 20 MiB.')
  const data=JSON.parse(text.replace(/^\uFEFF/,''))
  if(data?.format==='diagrams.levels/v1'){
    const {documents,active}=data
    check(Array.isArray(documents)&&documents.length>1&&documents.length<=10&&Number.isInteger(active)&&active>=0&&active<documents.length,'Invalid set of levels.')
    const copies=documents.map(copyDocument)
    const levels=lookup(copies[active].templateId)?.levels
    check(levels&&levels.length===copies.length&&levels.every((l,i)=>l.id===copies[i].templateId),'This set must contain all levels of one template, in order.')
    return {document:copies[active],documents:copies,warnings:[]}
  }
  // Valid non-Latin implementation notes can exceed the proposal size limit.
  if(data?.schemaVersion)return {document:copyDocument(validate(data)),warnings:[]}
  check(bytes<=maxBytes,'Proposals have a 2 MiB limit.')
  const proposal=propose(current,data,selection)
  return {document:proposal.next||current,proposal,warnings:proposal.question?[proposal.question]:proposal.assumptions||[]}
}

export function asSVG(d,{embed=false,...options}={}){
  const svg=vector(d,options)
  if(!embed)return svg
  // Only this inert payload is ever imported. No arbitrary XML or SVG is mounted.
  const xml='<metadata id="diagrams-v1">'+esc(JSON.stringify(validate(d)))+'</metadata>'
  return svg.replace('</title>',()=>'</title>'+xml)
}
export function readSVG(text){
  check(new Blob([text]).size<=maxBytes*5,'Editable SVG files must be under 10 MiB.')
  const match=/<metadata id="diagrams-v1">([^<]+)<\/metadata>/.exec(text)
  check(match,'Select an SVG exported with “Embed editable diagram” enabled.')
  const raw=match[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&apos;',"'").replaceAll('&quot;','"').replaceAll('&amp;','&')
  return {document:copyDocument(validate(JSON.parse(raw))),warnings:[]}
}
export function parseArrows(text,title){
  return {document:chain(text,title||'New workflow'),warnings:[]}
}
export function fileName(name,ext){
  const safe=name.replace(/[^\p{L}\p{N} _.-]/gu,'').trim().replace(/^\.+|\.+$/g,'')||'Diagram'
  return safe+'.'+ext
}
export function saveBlob(blob,name,ext){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=fileName(name,ext)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export async function rasterize(svg,scale=2,background){
  check([1,2,3,4].includes(scale),'Unsupported image scale.')
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
  const img=new Image()
  try{
    img.src=url
    await img.decode()
    const width=img.naturalWidth*scale,height=img.naturalHeight*scale
    check(width*height<=32000000&&Math.max(width,height)<=16000,'Image too large. Try a smaller scale, a selection or SVG.')
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d')
    check(ctx,'This browser cannot create a bitmap.')
    if(background){ctx.fillStyle=background;ctx.fillRect(0,0,width,height)}
    ctx.drawImage(img,0,0,width,height)
    return canvas
  }finally{URL.revokeObjectURL(url)}
}
export async function pngBlob(canvas){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  check(blob,'Could not render the diagram.')
  return blob
}
export async function makePNG(svg,scale=2,background){
  return pngBlob(await rasterize(svg,scale,background))
}
