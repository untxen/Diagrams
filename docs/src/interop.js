// Local, synchronous text interchange. Source text is parsed as data only.
import {validate,check,types} from './model.js?v=0.5.0'
import {caption} from './interop-core.js?v=0.5.0'
import {readMermaid,writeMermaid} from './interop-mermaid.js?v=0.5.0'
import {dslExample,readStructurizr,writeStructurizr} from './structurizr.js?v=0.5.0'
import {readMarkdown,writeMarkdown,readDelimited,writeDelimited} from './interop-tables.js?v=0.5.0'
export {layoutSource} from './interop-layout.js?v=0.5.0'

const flowExample=[
  'flowchart LR',
  '  visitor([Customer]) --> cart[Submit order]',
  '  subgraph checkout [Checkout]',
  '    cart --> stock{In stock?}',
  '    stock -->|Yes| orders[(Orders)]',
  '    stock -->|No| wait[Wait list]',
  '  end',
  '  orders -.->|Order placed| email[Send receipt]'
].join('\n')
const specExample=[
  '# Order processing','','**Kind** architecture  ','**Direction** LR','',
  '## Nodes','',
  '| ID | Type | Label | Group | Technology | Detail |',
  '| --- | --- | --- | --- | --- | --- |',
  '| shop | boundary | Checkout | | | |',
  '| buyer | person | Customer | | | |',
  '| api | service | Orders API | shop | Node.js | Validates orders |',
  '| db | store | Orders | shop | PostgreSQL | |',
  '| events | queue | Order events | shop | Kafka | |',
  '| mail | service | Receipts | | | Sends a confirmation |','',
  '## Connections','',
  '| From | To | Label | Type | Protocol |',
  '| --- | --- | --- | --- | --- |',
  '| buyer | api | Place order | uses | HTTPS |',
  '| api | db | Save | data | SQL |',
  '| api | events | Order placed | event | |',
  '| events | mail | Deliver | event | |'
].join('\n')
const edgeExample=[
  'source,target,label,type,protocol,source_label,target_label,source_type,target_type',
  'buyer,api,Place order,uses,HTTPS,Customer,Orders API,person,service',
  'api,db,Save,data,SQL,Orders API,Orders,service,store',
  'api,mail,Order placed,event,AMQP,Orders API,Receipts,service,service'
].join('\n')
const edgeHelp='Use source and target IDs. Optional columns include label, type, protocol, source_label and target_label. Leave target empty for a standalone source with a label or type.'
function format(id,label,extension,mime,help,example=''){
  return {id,label,extension,mime,help,example,canImport:!!example,canExport:true,supportsNotes:id==='markdown'}
}
export const sourceFormats=[
  format('mermaid','Mermaid','mmd','text/plain',
    'Use flowchart or graph with LR, TD or TB, labeled arrows and one level of subgraphs. Links, actions and configuration blocks are unsupported.',flowExample),
  format('markdown','Markdown specification','md','text/markdown',
    'Edit Nodes and Connections tables using IDs. A boundary node defines a group. Tables take priority over the Mermaid preview. A single Mermaid fence also works.',specExample),
  format('csv','CSV edge list','csv','text/csv',edgeHelp,edgeExample),
  format('tsv','TSV edge list','tsv','text/tab-separated-values',edgeHelp,edgeExample.replaceAll(',','\t')),
  format('structurizr','Structurizr DSL · C4','dsl','text/plain',
    'Use a static model with flat IDs and one declaration per line. Nested scopes are simplified. Scripts and includes are unsupported.',dslExample),
  format('dot','Graphviz DOT','dot','text/vnd.graphviz',
    'Export a directed graph with labeled clusters, shapes, protocols and dashed event connections.'),
  format('plantuml','PlantUML','puml','text/plain',
    'Export a PlantUML component diagram with packages, actors, stores and labeled connections.')
]

function limited(text,message){
  const max=2*1024*1024
  check(typeof text==='string','Use plain text for diagram source.')
  check(text.length<=max&&new TextEncoder().encode(text).length<=max,message)
}

export function parseSource(format,text,options={}){
  check(sourceFormats.some(f=>f.id===format&&f.canImport),'Choose Mermaid, Markdown, Structurizr DSL, CSV or TSV for import.')
  limited(text,'Maximum source size is 2 MiB.')
  text=text.replace(/^\ufeff/,'')
  check(text.trim(),'Enter some diagram source.')
  if(format==='structurizr')return readStructurizr(text,options)
  if(format==='csv'||format==='tsv')return readDelimited(text,options,format==='csv'?',':'\t')
  text=text.replace(/\r\n?/g,'\n')
  if(format==='mermaid'&&!/^[ \t]*(?:\x60{3,}|~{3,})[ \t]*mermaid\b/im.test(text))return readMermaid(text,options)
  return readMarkdown(text,options,format==='mermaid')
}

export function emitSource(format,doc,{includeNotes=false,preview=true}={}){
  const info=sourceFormats.find(f=>f.id===format&&f.canExport)
  check(info,'Unknown export format.')
  validate(doc)
  check(doc.model.nodes.length,'Add a node before exporting diagram source.')
  const warnings=[]
  let text
  if(format==='markdown')text=writeMarkdown(doc,includeNotes===true,preview)
  else if(format==='mermaid'){
    text=writeMermaid(doc)
    warnings.push('Use Markdown tables to keep technologies, details and exact connection types when importing again.')
  }else if(format==='csv'||format==='tsv'){
    text=writeDelimited(doc,format==='csv'?',':'\t')
    warnings.push('The edge list omits the diagram title, kind and layout. Standalone nodes have an empty target.')
  }else if(format==='structurizr'){
    const result=writeStructurizr(doc)
    text=result.text
    warnings.push(...result.warnings)
  }else text=format==='dot'?writeDot(doc):writePlant(doc)
  if(!info.supportsNotes&&includeNotes===true)warnings.push('Only Markdown can include node notes.')
  limited(text,'Export exceeds 2 MiB. Omit long notes or reduce the diagram size.')
  return {text,mime:info.mime,extension:info.extension,warnings}
}

const description=n=>[n.label,n.technology||types[n.type],n.detail].filter(Boolean).join('\n')
const dotString=s=>'"'+s.replaceAll('\\','\\\\').replaceAll('"','\\"').replace(/\r\n?|[\n\u0085\u2028\u2029]/g,'\\n')+'"'
const dotShapes={person:'ellipse',store:'cylinder',bucket:'cylinder',queue:'box3d',component:'component',note:'note',
  decision:'diamond',gateway:'hexagon',broker:'hexagon',start:'oval',end:'oval',boundary:'folder'}
function writeDot(doc){
  const {title,nodes,edges}=doc.model,ids=new Map(nodes.map((n,i)=>[n.id,'n'+i]))
  const out=['digraph architecture {',
    '  graph [rankdir='+doc.view.direction+', label='+dotString(title)+', labelloc=t, fontname="Arial", nodesep=0.5, ranksep=0.8];',
    '  node [fontname="Arial", shape=box, style=filled, fillcolor="#f4f7ff", color="#435679"];',
    '  edge [fontname="Arial", fontsize=11, color="#627390"];']
  function leaf(n,pad){
    out.push(pad+ids.get(n.id)+' [shape='+(dotShapes[n.type]||'box')+', label='+dotString(description(n))+'];')
  }
  for(const n of nodes)if(!n.parent){
    const children=nodes.filter(c=>c.parent===n.id)
    if(!children.length){leaf(n,'  ');continue}
    out.push('  subgraph cluster_'+ids.get(n.id)+' {','    label='+dotString(n.label)+';','    color="#97aac9";')
    for(const c of children)leaf(c,'    ')
    out.push('  }')
  }
  for(const e of edges){
    const style=e.type==='event'?'dashed':e.type==='command'?'bold':'solid'
    out.push('  '+ids.get(e.source)+' -> '+ids.get(e.target)+' [style='+style+', label='+dotString(caption(e))+'];')
  }
  return out.concat('}','').join('\n')
}

// Keep all input on the current line. PlantUML unicode escapes also keep
// preprocessor commands, links, Creole tags and image embeds inert.
function plantString(text){
  return text.replace(/\r\n?/g,'\n').replace(/[^\p{L}\p{M}\p{N} ,().-]/gu,
    c=>c==='\n'?'\\n':'<U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')+'>')
}
const plantShapes={person:'actor',store:'database',bucket:'storage',queue:'queue',component:'component',
  interface:'interface',external:'cloud',device:'node',boundary:'package'}
function writePlant(doc){
  const {title,nodes,edges}=doc.model,ids=new Map(nodes.map((n,i)=>[n.id,'n'+i]))
  const out=['@startuml','title '+plantString(title),
    doc.view.direction==='LR'?'left to right direction':'top to bottom direction',
    'skinparam shadowing false','skinparam packageStyle rectangle']
  function leaf(n,pad){
    out.push(pad+(plantShapes[n.type]||'rectangle')+' "'+plantString(description(n))+'" as '+ids.get(n.id))
  }
  for(const n of nodes)if(!n.parent){
    const children=nodes.filter(c=>c.parent===n.id)
    if(!children.length){leaf(n,'');continue}
    out.push('package "'+plantString(n.label)+'" as '+ids.get(n.id)+' {')
    for(const c of children)leaf(c,'  ')
    out.push('}')
  }
  for(const e of edges){
    const label=plantString(caption(e))
    out.push(ids.get(e.source)+(e.type==='event'?' ..> ':' --> ')+ids.get(e.target)+(label?' : '+label:''))
  }
  return out.concat('@enduml','').join('\n')
}
