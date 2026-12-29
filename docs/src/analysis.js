// Read-only queries on a validated document. Results contain IDs, never document
// objects or notes, so the same queries can be used by the editor and MCP.
import {geometry} from './draw.js?v=0.6.0'

export const isModule=n=>n.type!=='note'&&n.type!=='boundary'

function graph({model}){
  const index=new Map()
  for(const n of model.nodes)if(isModule(n))index.set(n.id,{incoming:[],outgoing:[]})
  for(const e of model.edges){
    index.get(e.source).outgoing.push(e)
    index.get(e.target).incoming.push(e)
  }
  return index
}

function requireModule(index,id){
  if(!index.has(id))throw Error('Choose an existing module. Notes and boundaries cannot be endpoints.')
}

// Breadth first, in document order. Marking a module on discovery also picks
// one stable connection when several arrows join the same pair of modules.
function walk(index,start,reverse=false){
  const queue=[start],seen=new Map([[start,{hops:0}]])
  for(let i=0;i<queue.length;i++){
    const previous=queue[i],node=index.get(previous)
    for(const edge of reverse?node.incoming:node.outgoing){
      const id=reverse?edge.source:edge.target
      if(seen.has(id))continue
      seen.set(id,{hops:seen.get(previous).hops+1,previous,edge:edge.id})
      queue.push(id)
    }
  }
  return seen
}

/** Directed shortest path by number of arrows, or null if unreachable. */
export function shortestPath(d,from,to){
  const index=graph(d)
  requireModule(index,from)
  requireModule(index,to)
  const seen=walk(index,from)
  if(!seen.has(to))return null
  const nodes=[to],edges=[]
  while(nodes.at(-1)!==from){
    const {edge,previous}=seen.get(nodes.at(-1))
    edges.push(edge)
    nodes.push(previous)
  }
  return {nodes:nodes.reverse(),edges:edges.reverse()}
}

/** Minimum distances along incoming and outgoing arrows, excluding the origin. */
export function impact(d,id){
  const index=graph(d)
  requireModule(index,id)
  const reach=reverse=>[...walk(index,id,reverse)].slice(1).map(([id,{hops}])=>({id,hops}))
  return {upstream:reach(true),downstream:reach(false)}
}

function groups(ids,key){
  const result=new Map()
  for(const id of ids){
    const k=key(id)
    if(!result.has(k))result.set(k,[])
    result.get(k).push(id)
  }
  return [...result.values()]
}
const multiple=g=>g.length>1

// Disjoint sets keep a pile of overlapping boxes compact even when every pair
// intersects. Likewise, connected groups ignore arrow direction.
function partition(ids){
  const parent=new Map(ids.map(id=>[id,id]))
  function root(id){
    if(parent.get(id)!==id)parent.set(id,root(parent.get(id)))
    return parent.get(id)
  }
  return {join:(a,b)=>parent.set(root(a),root(b)),list:()=>groups(ids,root)}
}

function overlaps(d){
  const boxes=[...geometry(d).values()].filter(b=>b.type!=='boundary')
  const sets=partition(boxes.map(b=>b.id))
  for(let i=0;i<boxes.length;i++){
    const a=boxes[i]
    for(let j=0;j<i;j++){
      const b=boxes[j]
      if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)sets.join(a.id,b.id)
    }
  }
  return sets.list().filter(multiple)
}

// Kosaraju's two passes find maximal sets of mutually reachable modules without
// enumerating individual cycles. Present each group in stable document order.
function cycles(index){
  const seen=new Set(),order=[],component=new Map()
  function forward(id){
    if(seen.has(id))return
    seen.add(id)
    for(const e of index.get(id).outgoing)forward(e.target)
    order.push(id)
  }
  function backward(id,root){
    if(component.has(id))return
    component.set(id,root)
    for(const e of index.get(id).incoming)backward(e.source,root)
  }
  for(const id of index.keys())forward(id)
  for(const id of order.reverse())backward(id,id)
  return groups(index.keys(),id=>component.get(id)).filter(multiple)
}

// C4 guidance is scoped to the current view. An external system need not
// expose its implementation, and a context view need not specify technologies.
function c4Suggestions(kind,modules){
  if(!kind.startsWith('c4-')||!modules.length)return []
  const tips=[]
  function suggest(code,message,items){
    if(items&&!items.length)return
    tips.push({code,message,ids:items?.map(n=>n.id)||[]})
  }
  const internals=modules.filter(n=>!['person','system','external'].includes(n.type))
  let scope=modules
  if(kind==='c4-context'){
    if(!modules.some(n=>n.type==='system'))suggest('system','Identify the software system in focus with a System node.')
    suggest('context','Consider showing these implementation details in a lower-level view.',internals)
  }else if(kind==='c4-code'){
    scope=modules.filter(n=>['class','interface','enum'].includes(n.type))
    if(!scope.length)suggest('code','Use classes, interfaces or enumerations to show how the component works.')
    suggest('members','Add key operations or fields to the canvas caption.',scope.filter(n=>!n.detail.trim()))
    return tips
  }else{
    const containers=kind==='c4-container'
    scope=containers?internals:internals.filter(n=>n.type==='component')
    if(!scope.length)suggest('scope',containers?'Show the applications and data stores inside the system.':'Identify the components inside the container.')
    else if(!scope.some(n=>n.parent))suggest('boundary',containers?'Group the containers inside a software system boundary.':'Group components inside their container boundary.',scope)
    suggest('technology','Name the main technology in the Technology or category field.',scope.filter(n=>!n.technology.trim()))
  }
  suggest('responsibility','Use a short canvas caption to describe each role or responsibility.',scope.filter(n=>!n.detail.trim()))
  return tips
}

/** Architecture observations. A group can be intentional, including a cycle. */
export function analyze(d){
  const {nodes,edges,kind}=d.model,modules=nodes.filter(isModule),index=graph(d)
  const sets=partition([...index.keys()])
  for(const e of edges)sets.join(e.source,e.target)
  const components=sets.list()
  const names=groups(modules,n=>n.label.normalize().trim().replace(/\s+/g,' ').toLowerCase())
  return {
    counts:{modules:modules.length,connections:edges.length,boundaries:nodes.filter(n=>n.type==='boundary').length,
      notes:nodes.filter(n=>n.type==='note').length,components:components.length},
    components,cycles:cycles(index),
    isolated:components.filter(g=>g.length===1).flat(),
    duplicates:names.filter(multiple).map(g=>g.map(n=>n.id)),
    unlabeled:edges.filter(e=>!e.label.trim()).map(e=>e.id),
    overlaps:overlaps(d),
    suggestions:c4Suggestions(kind,modules)
  }
}
