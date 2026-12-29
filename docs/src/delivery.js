import {kinds,links,types,validate} from './model.js?v=0.4.0'
import {vector} from './draw.js?v=0.4.0'
import {pathsFor} from './explore.js?v=0.4.0'
import {makePNG,rasterize,pngBlob} from './transfer.js?v=0.4.0'
import {clean} from './delivery-layout.js?v=0.4.0'
import {word,powerPoint} from './delivery-office.js?v=0.4.0'
import {pdf} from './delivery-pdf.js?v=0.4.0'
import {html} from './delivery-html.js?v=0.4.0'
export {zip} from './delivery-zip.js?v=0.4.0'

const sources={current:'Current view',saved:'Saved view',reference:'Reference example'}
const count=(n,label)=>n+' '+label+(n===1?'':'s')
const line=s=>clean(s).replace(/\s+/g,' ').trim()
const different=(a,b)=>a.toLowerCase()===b.toLowerCase()?'':a

// Keep references to the original graph out of the output. Only an explicit opt-in
// adds the notes field to the material passed to any of the four writers.
function content({document:d,title,level,source},index,{includeDetails=true,includeNotes=false}){
  const {model:{kind,nodes,edges}}=validate(d)
  const id='view-'+(index+1)
  const name=new Map(nodes.map(n=>[n.id,line(n.label)]))
  const sections=[]
  function section(key,caption,schema,rows){
    if(!rows.length)return
    // Drop empty columns, distributing their space to the remaining ones.
    const active=schema.map((_,i)=>i).filter(i=>rows.some(row=>row.values[i]))
    const total=active.reduce((sum,i)=>sum+schema[i][1],0)
    const columns=active.map(i=>({title:schema[i][0],fraction:schema[i][1]/total}))
    const items=rows.map(({values,node,targets})=>({
      node, cells:active.map(i=>({text:values[i]||'',target:targets?.[i]}))
    }))
    sections.push({id:id+'-'+key,key,caption,columns,items})
  }
  if(includeDetails){
    section('paths','Guided paths',[['Guided path',29],['Steps in order',71]],
      pathsFor(d).map(path=>({values:[line(path.label),path.steps.map(n=>name.get(n.id)).join(' → ')]})))
    section('modules','Modules',[['Module',24],['Type',16],['Technology',18],['Boundary',17],['Description',25]],
      nodes.filter(n=>n.type!=='boundary'||!nodes.some(m=>m.parent===n.id)).map(n=>({
        node:n.id,values:[name.get(n.id),types[n.type],different(line(n.technology),types[n.type]),name.get(n.parent),line(n.detail)]
      })))
    section('connections','Connections',[['From',23],['To',23],['Type',12],['Action',25],['Protocol',17]],
      edges.map(e=>({targets:[e.source,e.target],values:[
        name.get(e.source),name.get(e.target),links[e.type],line(e.label),different(line(e.protocol),line(e.label))
      ]})))
  }
  if(includeNotes===true){
    section('notes','Module notes',[['Module',23],['Notes',77]],nodes.filter(n=>n.notes?.trim()).map(n=>({
      values:[name.get(n.id),clean(n.notes).replace(/\r\n?/g,'\n').trim()]
    })))
  }
  const label=Number.isInteger(level)&&level>0?'L'+level:''
  const family=kinds[kind]
  const boundaries=nodes.filter(n=>n.type==='boundary').length
  const summary=[count(nodes.length-boundaries,'module'),
    boundaries&&boundaries+(boundaries===1?' boundary':' boundaries'),count(edges.length,'connection')].filter(Boolean).join('   ·   ')
  const svg=clean(vector(d,{marker:id+'-tip'}))
  const box=svg.match(/\bviewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number)
  if(box?.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0)throw Error('Invalid diagram dimensions')
  return {
    id,index,svg,box,sections,label,summary,empty:!nodes.length,
    title:line(title||'')||line(d.model.title),
    kind:[label,family].filter(Boolean).join('   /   '),
    source:Object.hasOwn(sources,source)?sources[source]:sources.current
  }
}

// Keep the full SVG in Office, with a bounded PNG for older readers. Resize the
// SVG viewport *before* decode so even an extremely wide canvas can be exported.
function sizedSVG({svg,box:[,,w,h]}){
  const scale=Math.min(3,4096/Math.max(w,h),Math.sqrt(6000000/(w*h)))
  const width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale))
  const sized=svg.replace(/^<svg [^>]+>/,tag=>tag.replace(/\bwidth="[^"]+"/,'width="'+width+'"')
    .replace(/\bheight="[^"]+"/,'height="'+height+'"'))
  return sized
}
async function preview(page){
  const png=await makePNG(sizedSVG(page),1)
  return new Uint8Array(await png.arrayBuffer())
}

/** Export the supplied views, in order. Progress counts views, starting at zero. */
export async function publish(format,views,options={}){
  const writers={html,pptx:powerPoint,docx:word,pdf}
  if(!Object.hasOwn(writers,format))throw Error('Unknown publication format')
  if(!Array.isArray(views)||!views.length)throw Error('Choose a view to export')
  const pages=views.map((view,i)=>content(view,i,options))
  options.onProgress?.(0,pages.length)
  for(const [i,page] of pages.entries()){
    if(format==='pptx'||format==='docx')page.png=await preview(page)
    options.onProgress?.(i+1,pages.length)
  }
  return writers[format](pages)
}

// Third-party charts rely on browser style resolution. Rasterize the same
// sanitized SVG shown in the studio so the Office and PDF colors agree.
export async function publishChart(format,{svg,title,kind,theme='default'}){
  const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
  const w=Number(root.getAttribute('width')),h=Number(root.getAttribute('height'))
  if(![w,h].every(n=>Number.isFinite(n)&&n>0))throw Error('Missing chart size.')
  const box=[0,0,w,h],view={
    id:'view-1',index:0,box,sections:[],label:'',summary:'Mermaid   ·   '+theme+' theme',
    title:line(title)||'Diagram',kind:line(kind),source:'Mermaid studio',empty:false
  }
  const canvas=await rasterize(sizedSVG({svg,box}),1,theme==='dark'?'#222832':'white')
  try{
    if(format==='pdf'){
      const w=canvas.width,h=canvas.height,pixels=new Uint8Array(3*w*h)
      const data=canvas.getContext('2d').getImageData(0,0,w,h).data
      for(let i=0,j=0;i<data.length;i+=4){
        pixels[j++]=data[i];pixels[j++]=data[i+1];pixels[j++]=data[i+2]
      }
      view.raster={w,h,pixels}
      return pdf([view])
    }
    if(!['docx','pptx'].includes(format))throw Error('Unknown chart export format.')
    view.png=new Uint8Array(await (await pngBlob(canvas)).arrayBuffer())
    return format==='docx'?word([view]):powerPoint([view])
  }finally{canvas.width=canvas.height=0}
}
