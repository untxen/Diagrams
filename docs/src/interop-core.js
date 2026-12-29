import {empty,node,edge,types,kinds,links,check} from './model.js?v=0.4.0'
import {layoutSource} from './interop-layout.js?v=0.4.0'

export function expect(ok,line,message){
  if(!ok)throw Error((line?'Line '+line+' — ':'')+message)
}

const key=s=>s.toLowerCase().replace(/[\s·_-]/g,'')
function enumValue(items,value,line,description){
  const wanted=key(value)
  const found=Object.keys(items).find(k=>key(k)===wanted||key(items[k])===wanted)
  expect(found,line,'Unknown '+description+'. Use '+Object.keys(items).join(', ')+'.')
  return found
}
const aliases=new Map([['group','boundary'],['db','store'],['api','service'],['user','person']])
export const nodeType=(type,line)=>aliases.get(key(type))||enumValue(types,type,line,'node type')
export function direction(value,line){
  const dir=value.toUpperCase()
  expect(['LR','TB','TD'].includes(dir),line,'Choose LR, TD or TB for the diagram direction.')
  return dir==='TD'?'TB':dir
}

// Keep valid IDs when possible. References are resolved by the original,
// case-sensitive ID before converting to the editor's shorter alphabet.
function makeIDs(){
  const used=new Set()
  return (value,prefix)=>{
    let base=value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]+/g,'_')
    if(!/^[a-z]/.test(base))base=prefix+'_'+base
    let id=base.slice(0,48),i=1
    while(used.has(id)){
      const suffix='_'+(++i)
      id=base.slice(0,48-suffix.length)+suffix
    }
    used.add(id)
    return id
  }
}

function field(value,line,name,max=140,required=false){
  expect(!required||value.trim(),line,'Add a '+name+'.')
  expect(value.length<=max,line,'Use up to '+max+' characters for the '+name+'.')
  expect(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value),line,'Remove control characters from the '+name+'.')
  return value
}

// Intermediate records only carry explicit model fields. Neither source
// metadata nor a previous document's revision, identity or view is trusted.
export class Graph {
  constructor(options,defaultTitle,defaultKind='architecture'){
    this.title=options.title||defaultTitle
    this.kind=options.kind||defaultKind
    this.direction=options.direction||'LR'
    this.warnings=new Set()
    this.keepBlankNotes=options.keepBlankNotes===true
    this.nodes=new Map()
    this.edges=[]
  }
  add(record){
    const {id,line}=record
    field(id,line,'node ID',256,true)
    expect(!this.nodes.has(id),line,'Duplicate node ID. Give each node and group a unique ID.')
    expect(this.nodes.size<200,line,'A diagram can contain up to 200 nodes, including groups.')
    this.nodes.set(id,record)
    return record
  }
  connect(record){
    expect(this.edges.length<400,record.line,'A diagram can contain up to 400 connections.')
    this.edges.push(record)
  }
  finish(){
    check(this.nodes.size,'No nodes found. Add at least one node.')
    const doc=empty(field(this.title,this.titleLine,'diagram title',100,true),
      enumValue(kinds,this.kind,this.kindLine,'diagram kind'))
    doc.view.direction=direction(this.direction,this.directionLine)
    const newID=makeIDs(),ids=new Map()
    // Reserve already-valid IDs before e.g. "API" takes the name "api".
    const valid=n=>/^[a-z][a-z0-9_-]{0,47}$/.test(n.alias||n.id)
    for(const n of [...this.nodes.values()].sort((a,b)=>valid(b)-valid(a)))ids.set(n.id,newID(n.alias||n.id,'n'))
    for(const {id,type,label,detail='',technology='',parent='',notes,line} of this.nodes.values()){
      const t=type?nodeType(type,line):doc.model.kind==='flow'?'step':'service'
      const item=node(t,field(label??id,line,'node label',80,true),ids.get(id))
      item.technology=field(technology,line,'technology')
      item.detail=field(detail,line,'detail')
      if(notes||this.keepBlankNotes&&notes!==undefined)item.notes=field(notes,line,'node notes',4000)
      if(parent){
        expect(t!=='boundary',line,'Nested groups are unsupported. Use one level of boundaries.')
        expect(ids.has(parent),line,'Unknown group. Use the ID of a boundary in the nodes table.')
        item.parent=ids.get(parent)
      }
      doc.model.nodes.push(item)
    }
    const resolved=new Map(doc.model.nodes.map(n=>[n.id,n]))
    for(const n of this.nodes.values())if(n.parent){
      expect(resolved.get(ids.get(n.parent)).type==='boundary',n.line,'The group must refer to a boundary.')
    }
    const seen=new Set(),edgeIDs=new Map()
    for(const {id,line} of this.edges)if(id){
      field(id,line,'connection ID',256,true)
      expect(!edgeIDs.has(id)&&!ids.has(id),line,'Duplicate ID. Give each connection a unique ID.')
      edgeIDs.set(id,newID(id,'e'))
    }
    for(const {source,target,id,type,label='',protocol='',line} of this.edges){
      const from=ids.get(source),to=ids.get(target)
      expect(from&&to,line,'Unknown endpoint. Use node IDs in both From and To.')
      expect(from!==to,line,'Self-connections are unsupported. Choose two different nodes.')
      expect([from,to].every(k=>!['note','boundary'].includes(resolved.get(k).type)),line,
        'Connect two nodes. Groups and notes cannot be endpoints.')
      const t=type?enumValue(links,type,line,'connection type'):doc.model.kind==='flow'?'flow':'data'
      const item=edge(from,to,field(label,line,'connection label'),t,edgeIDs.get(id)||newID('e'+doc.model.edges.length,'e'))
      item.protocol=field(protocol,line,'protocol')
      const signature=JSON.stringify([from,to,t,label,protocol])
      expect(!seen.has(signature),line,'Duplicate connection. Change its label, type or protocol.')
      seen.add(signature)
      doc.model.edges.push(item)
    }
    return {document:layoutSource(doc),warnings:[...this.warnings]}
  }
}

export function caption(e){
  return [e.label,e.protocol.toLowerCase()===e.label.toLowerCase()?'':e.protocol].filter(Boolean).join(' · ')
}

export function decodeEntities(text,mermaid=false){
  const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',vert:'|'}
  const pattern=mermaid?/&?#(x[\da-f]{1,6}|\d{1,7}|[a-z]{2,6});|&(amp|lt|gt|quot|apos|nbsp|vert);/gi:/&#(x[\da-f]{1,6}|\d{1,7});|&(amp|lt|gt|quot|apos|nbsp|vert);/gi
  return text.replace(pattern,(token,number,name)=>{
    if(name||/^[a-z]{2}/i.test(number)&&!/^x/i.test(number))return named[(name||number).toLowerCase()]??token
    const code=/^x/i.test(number)?parseInt(number.slice(1),16):Number(number)
    return code>=0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):token
  })
}
