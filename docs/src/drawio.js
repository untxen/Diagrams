// Editable diagrams.net cells. The graph's labels, coordinates and terminals
// remain authoritative when someone edits the exported file in draw.io.
import {check,validate,kinds,types,links,shapes,themes,routes,W,height} from './model.js?v=0.6.0'
import {esc,geometry,ink,palettes} from './draw.js?v=0.6.0'
import {Graph,caption,decodeEntities} from './interop-core.js?v=0.6.0'

const limit=2*1024*1024
const sizeError='Use up to 2 MiB of draw.io XML, including the expanded first page.'
function bounded(text){
  check(typeof text==='string'&&text.length<=limit&&new TextEncoder().encode(text).length<=limit,sizeError)
  return text
}
const invalidXML=/[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]/u
function attrs(values){
  return Object.entries(values).filter(([,v])=>v!==undefined).map(([k,v])=>{
    check(!invalidXML.test(v),'Remove invalid XML characters before exporting to draw.io.')
    return ' '+k+'="'+esc(v).replace(/[\r\n\t]/g,c=>'&#'+c.charCodeAt(0)+';')+'"'
  }).join('')
}
const nativeShapes={
  hexagon:'shape=hexagon;perimeter=hexagonPerimeter2;',ellipse:'shape=ellipse;perimeter=ellipsePerimeter;',
  rectangle:'rounded=0;',pill:'rounded=1;arcSize=50;',decision:'shape=rhombus;perimeter=rhombusPerimeter;',
  store:'shape=cylinder3;boundedLbl=1;size=15;',note:'shape=note;size=20;',
  person:'shape=umlActor;verticalAlign=bottom;',component:'shape=component;',
  bucket:'shape=cube;size=12;',external:'rounded=1;dashed=1;'
}
const defaults={gateway:'hexagon',broker:'hexagon',start:'pill',end:'pill',class:'rectangle',interface:'rectangle',enum:'rectangle'}
function vertexStyle(n,p,theme,direction){
  const palette=palettes[theme],group=n.type==='boundary',blue=theme==='blueprint'
  const shape=p.shape&&p.shape!=='auto'?p.shape:defaults[n.type]||n.type
  const outline=blue?'#8cd5ff':ink(n.type,theme==='mono')
  const solid=shape==='system'
  const fill=solid?outline:blue?'#173558':shape==='note'?'#fff8d5':theme==='pastel'?'#e9e6ff':palette.paper
  let style=(nativeShapes[shape]||'rounded=1;arcSize=14;')+'whiteSpace=wrap;html=0;align=center;fontSize=14;'
  style+='fontFamily='+palette.font.split(',')[0]+';strokeWidth=1.6;'
  if(theme==='sketch')style+='sketch=1;'
  if(group){
    style+='container=1;collapsible=0;recursiveResize=0;verticalAlign=top;spacingTop=8;fontStyle=1;'
    if(shape==='hexagon'&&direction==='LR')style+='direction=north;'
    if(shape!=='hexagon')style+='dashed=1;'
    return style+'fillColor='+palette.boundary+';strokeColor='+palette.frame+';fontColor='+palette.heading+';'
  }
  return style+'fillColor='+fill+';strokeColor='+outline+';fontColor='+(solid&&!blue?'#ffffff':palette.caption)+';'
}
function edgeStyle(e,view){
  const palette=palettes[view.theme]
  const route=view.routing==='straight'?'edgeStyle=none;':view.routing==='orthogonal'?'edgeStyle=orthogonalEdgeStyle;rounded=0;':
    'edgeStyle=orthogonalEdgeStyle;curved=1;'
  return route+'html=0;endArrow=block;endFill=1;strokeWidth=2;fontSize=13;'+(e.type==='event'?'dashed=1;':'')+
    'strokeColor='+palette.wire+';fontColor='+palette.caption+';labelBackgroundColor='+palette.chip+';'
}

export function emitDrawio(d,{includeNotes=false}={}){
  validate(d)
  const {title,kind,nodes,edges}=d.model,v=d.view,boxes=geometry(d)
  check(nodes.length,'Add a node before exporting to draw.io.')
  const model=attrs({grid:1,gridSize:10,page:0,background:palettes[v.theme].paper,diagramVersion:1,
    diagramKind:kind,diagramDirection:v.direction,diagramTheme:v.theme,diagramRouting:v.routing})
  const out=['<mxfile host="app.diagrams.net" compressed="false">','  <diagram id="page1"'+attrs({name:title})+'>',
    '    <mxGraphModel'+model+'>','      <root>','        <mxCell id="0"/>','        <mxCell id="1" parent="0"/>']
  function cell(data,properties,geo,points=''){
    out.push('        <object'+attrs(data)+'>','          <mxCell'+attrs(properties)+'>',
      '            <mxGeometry'+attrs({...geo,as:'geometry'})+(points?'>'+points+'</mxGeometry>':'/>'),
      '          </mxCell>','        </object>')
  }
  // Group cells precede their members. The original model and placement
  // orders can differ from this paint order.
  const byID=new Map(nodes.map(n=>[n.id,n]))
  for(const n of [...nodes].sort((a,b)=>Number(b.type==='boundary')-Number(a.type==='boundary'))){
    const b=boxes.get(n.id),parent=boxes.get(n.parent),p=v.placements.find(p=>p.id===n.id)
    const group=n.type==='boundary'
    cell({id:n.id,label:n.label,diagramType:n.type,diagramTechnology:n.technology||undefined,
      diagramDetail:n.detail||undefined,diagramNotes:includeNotes===true?n.notes:undefined,
      diagramShape:p.shape,diagramPinned:p.pinned?1:0,diagramOrder:nodes.indexOf(n),diagramPosition:v.placements.indexOf(p),
      diagramX:group?p.x:undefined,diagramY:group?p.y:undefined},
      {vertex:1,parent:n.parent||'1',connectable:group||n.type==='note'?0:undefined,style:vertexStyle(n,p,v.theme,v.direction)},
      {x:b.x-(parent?.x||0),y:b.y-(parent?.y||0),width:b.w,height:b.h})
  }
  for(const e of edges){
    const a=boxes.get(e.source),b=boxes.get(e.target),group=byID.get(e.source).parent
    const parent=group&&group===byID.get(e.target).parent?boxes.get(group):null
    const peers=edges.filter(f=>f.source===e.source&&f.target===e.target||f.source===e.target&&f.target===e.source)
    const offset=(peers.indexOf(e)-(peers.length-1)/2)*48
    const vertical=Math.abs(a.y-b.y)>Math.abs(a.x-b.x)
    const x=(a.x+b.x+W)/2-(parent?.x||0)+(vertical?offset:0)
    const y=(a.y+b.y+(a.h+b.h)/2)/2-(parent?.y||0)+(vertical?0:offset)
    const points=offset?'<Array as="points"><mxPoint'+attrs({x,y})+'/></Array>':''
    cell({id:e.id,label:caption(e),diagramType:e.type,diagramProtocol:e.protocol||undefined,
      diagramProtocolOnly:!e.label&&e.protocol?1:undefined},
      {edge:1,parent:parent?.id||'1',source:e.source,target:e.target,style:edgeStyle(e,v)},{relative:1},points)
  }
  return bounded(out.concat('      </root>','    </mxGraphModel>','  </diagram>','</mxfile>','').join('\n'))
}

// A bounded data-only reader shared by browsers and Node. Never instantiate
// DOM elements, process DTDs or resolve named entities outside XML's five.
const malformed='Invalid draw.io XML. Check the tags and quoted attributes.'
function unescapeXML(text){
  const names={lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}
  return text.replace(/&(?:(lt|gt|amp|quot|apos);|#(x[\da-fA-F]{1,6}|\d{1,7});)?/g,(_,name,number)=>{
    if(name)return names[name]
    check(number,'Unsupported XML entity in the draw.io file.')
    const code=number[0]==='x'?parseInt(number.slice(1),16):Number(number)
    check(code<=0x10ffff&&!invalidXML.test(String.fromCodePoint(code)),malformed)
    return String.fromCodePoint(code)
  })
}
function xmlTree(text){
  text=text.trim().replace(/\r\n?/g,'\n')
  check(!invalidXML.test(text),malformed)
  const top={children:[],text:''},stack=[top]
  let i=0,count=0
  function take(re){
    re.lastIndex=i
    const match=re.exec(text)
    if(match)i=re.lastIndex
    return match
  }
  while(i<text.length){
    const parent=stack.at(-1)
    if(text[i]!=='<'){
      const end=text.indexOf('<',i),next=end<0?text.length:end
      parent.text+=unescapeXML(text.slice(i,next))
      i=next
    }else if(!i&&take(/<\?xml\s+[^<>?]*\?>/y))continue
    else if(text.startsWith('<!--',i)||text.startsWith('<![CDATA[',i)){
      const comment=text.startsWith('<!--',i),start=i+(comment?4:9)
      const end=text.indexOf(comment?'-->':']]>',start)
      check(end>=0,malformed)
      if(!comment)parent.text+=text.slice(start,end)
      i=end+3
    }else if(text.startsWith('</',i)){
      const end=take(/<\/([\w.:-]+)\s*>/y)
      check(end&&parent.tag===end[1],malformed)
      stack.pop()
    }else{
      check(!['!','?'].includes(text[i+1]),'XML declarations, DTDs and external entities are unsupported.')
      const start=take(/<([a-zA-Z_][\w.:-]*)/y)
      check(start,malformed)
      check(++count<=16000&&stack.length<=32,'The draw.io XML is too large or deeply nested.')
      const item={tag:start[1],a:Object.create(null),children:[],text:''}
      parent.children.push(item)
      let pair,attributes=0
      while((pair=take(/\s+([^\s=<>/"']+)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/y))){
        check(++attributes<=256&&!Object.hasOwn(item.a,pair[1]),malformed)
        item.a[pair[1]]=unescapeXML((pair[2]??pair[3]).replace(/[\n\t]/g,' '))
      }
      const end=take(/\s*(\/?)>/y)
      check(end,malformed)
      if(!end[1])stack.push(item)
    }
  }
  check(stack.length===1&&top.children.length===1&&!top.text.trim(),malformed)
  return top.children[0]
}

async function expand(data){
  let inflate
  try{inflate=new DecompressionStream('deflate-raw')}
  catch{throw Error('This browser cannot decompress draw.io files. Export uncompressed XML in draw.io.')}
  try{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    // Limit each push as well as total decoded bytes, even on highly
    // compressible input. Cancel the stream as soon as the cap is crossed.
    let offset=0,size=0,result=''
    const reader=new ReadableStream({pull(controller){
      if(offset>=bytes.length){controller.close();return}
      controller.enqueue(bytes.subarray(offset,offset+1024))
      offset+=1024
    }}).pipeThrough(inflate).getReader()
    const decoder=new TextDecoder('utf-8',{fatal:true})
    while(true){
      const {value,done}=await reader.read()
      if(done)return result+decoder.decode()
      size+=value.byteLength
      if(size>limit){await reader.cancel();throw Error(sizeError)}
      result+=decoder.decode(value,{stream:true})
    }
  }catch(error){
    if(error.message===sizeError)throw error
    throw Error('Cannot decompress the first draw.io page. Check the file or export uncompressed XML.')
  }
}
const child=(item,tag)=>item.children.find(c=>c.tag===tag)
async function firstPage(text,warnings){
  const file=xmlTree(bounded(text))
  if(file.tag==='mxGraphModel')return {model:file}
  const pages=file.tag==='diagram'?[file]:file.tag==='mxfile'?file.children.filter(p=>p.tag==='diagram'):[]
  check(pages.length,'Choose a draw.io file with a diagram or mxGraphModel.')
  if(pages.length>1)warnings.add('Only the first draw.io page was imported.')
  const page=pages[0],name=page.a.name
  if(page.children.length){
    check(page.children.length===1&&page.children[0].tag==='mxGraphModel','Expected an mxGraphModel on the first page.')
    return {name,model:page.children[0]}
  }
  let data=page.text.trim()
  check(data,'The first draw.io page is empty.')
  if(!/^[<%]/.test(data))data=(await expand(data)).trim()
  if(data.startsWith('%')){
    try{data=decodeURIComponent(data)}catch{throw Error('Invalid URL encoding on the first draw.io page.')}
  }
  return {name,model:xmlTree(bounded(data))}
}

const enabled=value=>value==='1'||value==='true'
const own=(values,key)=>Object.hasOwn(values,key)?key:undefined
function styles(text=''){
  const result=Object.create(null)
  let count=0
  for(const [part] of text.matchAll(/[^;]+/g)){
    check(++count<=256,'Too many properties in a draw.io style.')
    const equals=part.indexOf('=')
    if(equals>=0)result[part.slice(0,equals)]=part.slice(equals+1)
    else if(count===1)result.shape=part
  }
  return result
}
function plainLabel(text){
  // Extract text from HTML labels without handing the HTML to a browser.
  let start=0,out='',skip=''
  for(const match of text.matchAll(/<([^<>]*)>/g)){
    const tag=match[1].trim().split(/\s/,1)[0].toLowerCase().replace(/\/$/,'')
    if(!skip){
      out+=text.slice(start,match.index)
      if(['script','style','svg','iframe','object'].includes(tag))skip='/'+tag
      if(['br','div','p','li','tr'].includes(tag))out+=' '
    }else if(skip===tag)skip=''
    start=match.index+match[0].length
  }
  return decodeEntities(out+(skip?'':text.slice(start))).replace(/[\x00-\x1f\ufffe\uffff\s]+/g,' ').trim()
}
function number(value){
  const n=Number(value??0)
  check(Number.isFinite(n)&&Math.abs(n)<=1e7,'Invalid draw.io geometry. Check the positions and sizes.')
  return n
}
function readCells(model,warnings){
  const root=child(model,'root'),cells=new Map()
  check(model.tag==='mxGraphModel'&&root,'Choose an mxGraphModel with a root element.')
  for(const item of root.children){
    const raw=item.tag==='mxCell'?item:['object','UserObject'].includes(item.tag)?child(item,'mxCell'):null
    if(!raw){warnings.add('Unsupported draw.io objects were skipped.');continue}
    const a=raw.a,data=item.a,style=styles(a.style),geo=child(raw,'mxGeometry')
    const id=data.id??a.id
    check(id?.trim()&&id.length<=256&&!cells.has(id),'Missing, duplicate or invalid draw.io cell ID.')
    if(data.link||a.link||style.image||style.shape==='image')warnings.add('Links and images were omitted.')
    if(!data.diagramType&&(style.rotation||style.fillColor||style.fontFamily||style.strokeColor))
      warnings.add('Custom colors, fonts and rotations were simplified.')
    const label=data.label??a.value??data.value??''
    const shape=style.shape?.slice(style.shape.lastIndexOf('.')+1).toLowerCase()||''
    const vertex=enabled(a.vertex),edge=enabled(a.edge)
    check(!vertex||!edge,'A draw.io cell cannot be both a node and a connection.')
    cells.set(id,{id,a,data,geo,style,shape,vertex,edge,label:enabled(style.html)?plainLabel(label):label,
      container:shape==='group'||shape==='swimlane'||enabled(style.container)||data.diagramType==='boundary'})
  }
  // The XML order need not match the parent hierarchy. Resolve absolute
  // positions before flattening nested groups or converting IDs.
  function resolve(c,depth=0){
    if(c.ready)return
    check(!c.busy&&depth<=64,'Cyclic or deeply nested draw.io groups.')
    c.busy=true
    const parent=c.parent=cells.get(c.a.parent),g=c.geo?.a
    if(parent)resolve(parent,depth+1)
    else if(c.a.parent&&!['0','1'].includes(c.a.parent))warnings.add('Some parent groups were missing.')
    c.hidden=parent?.hidden||c.a.visible==='0'||c.a.visible==='false'
    if(c.hidden)warnings.add('Hidden layers and cells were skipped.')
    c.w=number(g?.width);c.h=number(g?.height)
    const relative=enabled(g?.relative)
    const offset=relative&&c.geo.children.find(p=>p.tag==='mxPoint'&&p.a.as==='offset')?.a
    c.x=(parent?.x||0)+number(g?.x)*(relative?parent?.w||0:1)+number(offset?.x)
    c.y=(parent?.y||0)+number(g?.y)*(relative?parent?.h||0:1)+number(offset?.y)
    if(c.vertex&&!c.hidden){
      if(parent?.edge){
        // Bound accumulation even when a connector has many child labels.
        parent.label=shortened([parent.label,c.label].filter(Boolean).join(' · '),283,warnings)
        c.edgeLabel=true
      }else if(parent?.vertex){
        if(relative&&!c.label&&c.w<=24&&c.h<=24){
          c.port=true
          warnings.add('Connections to ports were attached to their parent nodes.')
        }else parent.container=true
      }
    }
    c.ready=true
  }
  for(const c of cells.values())resolve(c)
  return cells
}
function nodeType(c,fallback,warnings){
  if(c.container)return 'boundary'
  if(own(types,c.data.diagramType))return c.data.diagramType
  switch(c.shape){
    case 'rhombus':case 'diamond':case 'decision':return 'decision'
    case 'cylinder':case 'cylinder3':case 'database':case 'datastore':return 'store'
    case 'umlactor':case 'actor':case 'person':return 'person'
    case 'component':return 'component'
    case 'note':case 'stickynote':case 'text':case 'callout':return 'note'
    case 'ellipse':case 'terminator':case 'start':case 'end':
      if(c.shape==='start'||/^start$/i.test(c.label))return 'start'
      if(c.shape==='end'||/^(end|stop|finish)$/i.test(c.label))return 'end'
      return fallback
    case '':case 'rectangle':case 'hexagon':case 'process':return fallback
    default:warnings.add('Some custom shapes were replaced with standard nodes.');return fallback
  }
}
function placementShape(c){
  const saved=own(shapes,c.data.diagramShape)
  let shape
  if(c.shape==='hexagon'||c.shape==='ellipse')shape=c.shape
  else if(c.shape==='terminator'||enabled(c.style.rounded)&&Number(c.style.arcSize)>=45)shape='pill'
  else if(c.shape==='rectangle'||c.style.rounded==='0'&&!c.shape)shape='rectangle'
  // Keep the distinction between automatic and explicitly chosen shapes,
  // while accepting a supported change made to the live draw.io style.
  if((!saved||saved==='auto')&&shape===defaults[c.data.diagramType])return saved
  return shape||saved
}
function shortened(value,max,warnings){
  if(value.length<=max)return value
  warnings.add('Long labels or properties were shortened to fit the editor.')
  return value.slice(0,max-1).replace(/[\ud800-\udbff]$/,'')+'…'
}
const order=value=>/^\d{1,3}$/.test(value)?Number(value):1000
export async function parseDrawio(text,options={}){
  const warnings=new Set(),{model,name}=await firstPage(text,warnings)
  const cells=readCells(model,warnings),meta=model.a
  const visible=[...cells.values()].filter(c=>!c.hidden)
  const vertices=visible.filter(c=>c.vertex&&!c.edgeLabel&&!c.port)
    .sort((a,b)=>order(a.data.diagramOrder)-order(b.data.diagramOrder))
  const edges=visible.filter(c=>c.edge)
  const flow=vertices.some(c=>['rhombus','diamond','decision','terminator'].includes(c.shape))
  const kind=own(kinds,meta.diagramKind)||(flow?'flow':'architecture')
  const fallback=options.title?.trim()
  const generic=meta.diagramVersion!=='1'&&fallback&&/^Page[- ]1$/i.test(name)
  const title=name?.trim()&&!generic?name:fallback||'Imported draw.io diagram'
  const graph=new Graph({},shortened(title,100,warnings),kind)
  if(meta.diagramDirection==='TB')graph.direction='TB'
  if(visible.filter(c=>!c.vertex&&!c.edge&&c.a.parent==='0').length>1)warnings.add('Visible layers were merged.')
  for(const c of vertices){
    const type=nodeType(c,kind==='flow'?'step':'service',warnings),data=c.data
    const parent=c.parent?.container&&c.parent.vertex?c.parent.id:''
    if(parent&&type==='boundary')warnings.add('Nested groups were flattened to one level.')
    if(!c.label.trim())warnings.add('Unnamed shapes were given default labels.')
    if(!c.geo)warnings.add('Missing positions were filled using automatic layout.')
    graph.add({id:c.id,type,parent:type==='boundary'?'':parent,
      label:shortened(c.label.trim()?c.label:types[type],80,warnings),
      technology:shortened(data.diagramTechnology||'',140,warnings),detail:shortened(data.diagramDetail||'',140,warnings),
      notes:shortened(data.diagramNotes||'',4000,warnings)})
  }
  const seen=new Set(),routing=new Set()
  function endpoint(id){
    const cell=cells.get(id)
    return cell?.port?cell.parent.id:id
  }
  for(const {a,data,style,geo,id,label} of edges){
    let source=endpoint(a.source),target=endpoint(a.target)
    if(![source,target].every(k=>graph.nodes.has(k)&&!['boundary','note'].includes(graph.nodes.get(k).type))){
      warnings.add('Connections without two supported endpoints were skipped.')
      continue
    }
    if(source===target){warnings.add('Self-connections were skipped.');continue}
    const start=style.startArrow&&style.startArrow!=='none',end=style.endArrow!=='none'
    if(start&&!end)[source,target]=[target,source]
    else if(start||!end)warnings.add('Two-way or undirected lines became single arrows.')
    const protocol=shortened(data.diagramProtocol||'',140,warnings)
    let value=label
    if(protocol&&label.endsWith(' · '+protocol))value=label.slice(0,-protocol.length-3)
    else if(enabled(data.diagramProtocolOnly)&&label===protocol)value=''
    value=shortened(value,140,warnings)
    const type=own(links,data.diagramType)||(enabled(style.dashed)?'event':kind==='flow'?'flow':'data')
    const key=JSON.stringify([source,target,type,value,protocol])
    if(seen.has(key)){warnings.add('Duplicate connections were merged.');continue}
    seen.add(key)
    graph.connect({source,target,id,type,label:value,protocol})
    routing.add(enabled(style.curved)?'curve':/orthogonal|elbow/i.test(style.edgeStyle)?'orthogonal':'straight')
    if(!data.diagramType&&geo&&child(geo,'Array'))warnings.add('Connection waypoints were recalculated.')
  }
  const {document}=graph.finish(),v=document.view
  v.theme=own(themes,meta.diagramTheme)||v.theme
  if(own(routes,meta.diagramRouting))v.routing=meta.diagramRouting
  else if(meta.diagramVersion!=='1'&&routing.size===1)v.routing=[...routing][0]
  if(routing.size>1)warnings.add('Mixed connection styles were simplified to a single routing mode.')
  const positions=new Map()
  for(const [i,c] of vertices.entries()){
    const p=v.placements[i],n=document.model.nodes[i],data=c.data
    if(data.diagramNotes==='')n.notes=''
    positions.set(p.id,order(data.diagramPosition))
    if(c.geo){
      // Populated boundaries derive their visual box from the members.
      // Restore the separate, unused anchor retained by our editor.
      const group=c.container&&vertices.some(v=>v.parent===c)
      p.x=Math.round(group&&data.diagramX!==undefined?number(data.diagramX):c.x)
      p.y=Math.round(group&&data.diagramY!==undefined?number(data.diagramY):c.y)
      check(Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000,'Move draw.io nodes within 100,000 units of the origin.')
      if(!c.container&&(c.w!==W||c.h!==height(n)))warnings.add('Shapes use the editor’s standard sizes. Use Arrange if nodes overlap.')
    }
    p.pinned=enabled(data.diagramPinned)||c.style.movable==='0'
    const shape=placementShape(c)
    if(shape)p.shape=shape
  }
  v.placements.sort((a,b)=>positions.get(a.id)-positions.get(b.id))
  return {document:validate(document),warnings:[...warnings]}
}
