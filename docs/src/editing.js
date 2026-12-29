import {check,empty,node,edge,uid,validate,keepConnectedWalks,separate} from './model.js?v=0.6.0'
import {pathsFor} from './explore.js?v=0.6.0'
import {geometry,bounds} from './draw.js?v=0.6.0'

// Keep the incoming edge ID and its protocol. Paths can refer to each edge
// more than once, for example when retrying a request after a queue timeout.
export function insertOnEdge(d,id,{type,label,message}){
  const next=structuredClone(d)
  const before=next.model.edges.find(e=>e.id===id)
  check(before,'Select one connection to insert a module.')
  check(next.model.nodes.length<200&&next.model.edges.length<400,'No room for another module and connection.')
  const nodeAt=id=>next.model.nodes.find(n=>n.id===id)
  const pos=id=>next.view.placements.find(p=>p.id===id)
  const from=nodeAt(before.source),to=nodeAt(before.target)
  const a=pos(from.id),b=pos(to.id)
  const added=node(type,label.trim())
  if(from.parent===to.parent)added.parent=from.parent
  const after=edge(added.id,to.id,message.trim(),before.type)
  before.target=added.id
  next.model.nodes.push(added)
  next.model.edges.push(after)
  next.view.placements.push({id:added.id,x:Math.round((a.x+b.x)/2),y:Math.round((a.y+b.y)/2),pinned:false})
  // A starter path normally follows adjacent module IDs. Give a path its
  // own copy when editing its topology so it can also follow the new hop.
  for(const path of pathsFor(d)){
    if(path.custom!==undefined||!path.edges.some(e=>e.id===id))continue
    next.view.walks??=[]
    if(next.view.walks.length<24)next.view.walks.push({label:path.label,edges:path.edges.map(e=>e.id)})
  }
  for(const path of next.view.walks||[]){
    path.edges=path.edges.flatMap(key=>key===id?[id,after.id]:[key])
    check(path.edges.length<=100,'Shorten the path “'+path.label+'” before inserting this step.')
  }
  validate(next)
  separate(next,new Set(d.view.placements.map(p=>p.id)))
  return {document:next,selection:[added.id]}
}

export function selectedNodes(d,selection){
  const keep=new Set(selection)
  for(const n of d.model.nodes)if(n.parent&&keep.has(n.parent))keep.add(n.id)
  return d.model.nodes.filter(n=>keep.has(n.id))
}

// A fragment is a standalone document. A copied boundary owns its children.
// An explicitly selected wire also brings its endpoints along for the ride.
export function fragment(d,selection){
  const chosen=new Set(selection)
  for(const e of d.model.edges)if(chosen.has(e.id)){chosen.add(e.source);chosen.add(e.target)}
  const nodes=selectedNodes(d,chosen),ids=new Set(nodes.map(n=>n.id))
  check(ids.size,'Select nodes or connections first.')
  const out=empty(d.model.title,d.model.kind)
  out.model.nodes=nodes.map(n=>({...n,parent:ids.has(n.parent)?n.parent:''}))
  out.model.edges=d.model.edges.filter(e=>ids.has(e.source)&&ids.has(e.target)).map(e=>({...e}))
  out.view={...d.view,placements:d.view.placements.filter(p=>ids.has(p.id)).map(p=>({...p}))}
  return validate(keepConnectedWalks(out))
}

export function paste(base,clip){
  const d=structuredClone(base)
  check(clip?.model.nodes.length,'Copy a selection first.')
  check(d.model.nodes.length+clip.model.nodes.length<=200&&d.model.edges.length+clip.model.edges.length<=400,'The pasted selection would exceed the diagram size limit.')
  const ids=new Map(clip.model.nodes.map(n=>[n.id,uid()]))
  const occupied=[...geometry(base).values()],moving=[...geometry(clip).values()]
  const b=bounds(moving,0)
  const conflicts=(dx,dy)=>moving.some(a=>occupied.some(p=>
    a.x+dx<p.x+p.w+20&&a.x+a.w+dx>p.x-20&&a.y+dy<p.y+p.h+20&&a.y+a.h+dy>p.y-20))
  const positions=[[0,0],[32,b.h+48],[b.w+48,32],[-b.w-48,32],[32,-b.h-48]]
  const all=bounds(occupied,0)
  positions.push([0,all.y+all.h-b.y+48],[all.x+all.w-b.x+48,0],[0,all.y-b.y-b.h-48],[all.x-b.x-b.w-48,0])
  const shift=positions.find(([x,y])=>Math.max(Math.abs(x+b.x),Math.abs(y+b.y),Math.abs(x+b.x+b.w),Math.abs(y+b.y+b.h))<100000&&!conflicts(x,y))
  check(shift,'No space for the selection. Move it closer to the center first.')
  for(const n of clip.model.nodes)d.model.nodes.push({...n,id:ids.get(n.id),parent:ids.get(n.parent)||''})
  for(const e of clip.model.edges)d.model.edges.push({...e,id:uid('e'),source:ids.get(e.source),target:ids.get(e.target)})
  for(const p of clip.view.placements)d.view.placements.push({...p,id:ids.get(p.id),x:Math.round(p.x+shift[0]),y:Math.round(p.y+shift[1]),pinned:false})
  return {document:validate(d),selection:[...ids.values()]}
}

export function group(d,selection,label){
  const items=d.model.nodes.filter(n=>selection.includes(n.id))
  check(items.length&&!items.some(n=>n.type==='boundary'),'Select one or more nodes without a boundary.')
  const b=node('boundary',label.trim()),g=geometry(d)
  const rect=bounds(items.map(n=>g.get(n.id)),26)
  d.model.nodes.push(b)
  d.view.placements.push({id:b.id,x:Math.round(rect.x),y:Math.round(rect.y),pinned:false})
  for(const n of items)n.parent=b.id
  validate(d)
  return [b.id]
}

export function ungroup(d,selection){
  const boundaries=d.model.nodes.filter(n=>n.type==='boundary'&&selection.includes(n.id)).map(n=>n.id)
  const released=[]
  for(const n of d.model.nodes){
    if(n.parent&&(boundaries.includes(n.parent)||selection.includes(n.id))){
      n.parent='';released.push(n.id)
    }
  }
  check(boundaries.length||released.length,'Select a boundary or a member first.')
  d.model.nodes=d.model.nodes.filter(n=>!boundaries.includes(n.id))
  d.view.placements=d.view.placements.filter(p=>!boundaries.includes(p.id))
  validate(d)
  return released
}

// Move each selected boundary and its members as a single unit, preserving offsets.
export function align(d,selection,mode){
  const boxes=geometry(d)
  const units=d.model.nodes.filter(n=>selection.includes(n.id)&&!selection.includes(n.parent)).map(n=>boxes.get(n.id))
  const distribute=mode.startsWith('space-')
  check(units.length>=(distribute?3:2),distribute?'Select at least three items.':'Select at least two items.')
  const axis=['left','center','right','space-x'].includes(mode)?'x':'y',size=axis==='x'?'w':'h'
  const ratio=({left:0,top:0,center:.5,middle:.5,right:1,bottom:1})[mode]
  check(Number.isFinite(ratio)||mode==='space-x'||mode==='space-y','Unknown alignment')
  const span=bounds(units,0)
  const gap=Math.max(24,(span[size]-units.reduce((s,u)=>s+u[size],0))/(units.length-1))
  let cursor=span[axis]
  const delta=new Map()
  for(const u of units.sort((a,b)=>a[axis]-b[axis])){
    const target=distribute?cursor:span[axis]+(span[size]-u[size])*ratio
    delta.set(u.id,Math.round(target-u[axis]))
    cursor+=u[size]+gap
  }
  const parents=new Map(d.model.nodes.map(n=>[n.id,n.parent]))
  for(const p of d.view.placements)p[axis]+=delta.get(p.id)??delta.get(parents.get(p.id))??0
  return validate(d)
}

export function setPins(d,selection,pin){
  const ids=new Set(selectedNodes(d,selection).map(n=>n.id))
  check(ids.size,'Select nodes to pin or unpin.')
  for(const p of d.view.placements)if(ids.has(p.id))p.pinned=pin
  return validate(d)
}

export function selectedBounds(d,ids,pad=32){
  const selected=new Set(ids)
  for(const e of d.model.edges)if(selected.has(e.id)){selected.add(e.source);selected.add(e.target)}
  const boxes=[...geometry(d).values()].filter(b=>selected.has(b.id))
  return bounds(boxes.length?boxes:geometry(d).values(),pad)
}
