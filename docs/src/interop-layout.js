import {W,validate} from './model.js?v=0.5.0'
import {height} from './draw.js?v=0.5.0'

// Lay out the contents of each boundary first. To the outer graph a boundary
// is a single box, including the header and padding used by draw.geometry().
export function layoutSource(doc){
  validate(doc,false)
  const {nodes,edges}=doc.model, horizontal=doc.view.direction==='LR'
  const byId=new Map(nodes.map(n=>[n.id,n]))
  const owner=id=>byId.get(id).parent||id
  const boxes=new Map()
  function group(parent){
    const members=nodes.filter(n=>n.parent===parent)
    const items=members.map(n=>{
      let box={id:n.id,w:W,h:height(n),x:0,y:0,children:[]}
      if(n.type==='boundary'&&nodes.some(m=>m.parent===n.id)){
        const inner=group(n.id)
        box={...box,w:inner.w+54,h:inner.h+77,children:inner.items}
      }
      boxes.set(n.id,box)
      return box
    })
    const index=new Map(items.map(b=>[b.id,b]))
    for(const b of items){b.next=new Set();b.prev=new Set()}
    for(const e of edges){
      const a=index.get(parent?e.source:owner(e.source)),b=index.get(parent?e.target:owner(e.target))
      if(a&&b&&a!==b){a.next.add(b);b.prev.add(a)}
    }
    // Pack disconnected components separately, including free-standing notes.
    const pending=new Set(items), parts=[]
    while(pending.size){
      const first=pending.values().next().value, connected=[first]
      pending.delete(first)
      for(const b of connected)for(const other of [...b.prev,...b.next]){
        if(pending.delete(other))connected.push(other)
      }
      parts.push(layer(connected,horizontal))
    }
    const width=Math.max(0,...parts.map(p=>p.w),
      Math.sqrt(parts.reduce((v,p)=>v+(p.w+104)*(p.h+90),0)*1.45))
    let x=0,y=0,w=0,rowHeight=0
    for(const part of parts){
      if(x&&x+part.w>width){y+=rowHeight+90;x=0;rowHeight=0}
      for(const b of part.items){b.x+=x;b.y+=y}
      w=Math.max(w,x+part.w);rowHeight=Math.max(rowHeight,part.h);x+=part.w+104
    }
    return {items,w,h:y+rowHeight}
  }
  const root=group('')
  for(const b of root.items)for(const c of b.children){c.x+=b.x+27;c.y+=b.y+50}
  doc.view.placements=nodes.map(({id})=>{
    const {x,y}=boxes.get(id)
    return {id,x:Math.round(x-root.w/2),y:Math.round(y-root.h/2),pinned:false}
  })
  return validate(doc)
}

function layer(items,horizontal){
  const pending=new Set(items),ranks=[]
  for(const b of items){b.rank=0;b.indegree=b.prev.size}
  while(pending.size){
    const roots=[...pending].filter(b=>!b.indegree)
    // Break a cycle at the node with the fewest outstanding dependencies.
    if(!roots.length)roots.push([...pending].sort((a,b)=>a.indegree-b.indegree||b.next.size-a.next.size)[0])
    for(const b of roots){
      pending.delete(b)
      ;(ranks[b.rank]??=[]).push(b)
      for(const to of b.next)if(pending.has(to)){
        to.rank=Math.max(to.rank,b.rank+1)
        to.indegree--
      }
    }
  }
  const along=horizontal?'w':'h', across=horizontal?'h':'w'
  const primary=horizontal?'x':'y', cross=horizontal?'y':'x'
  const gap=horizontal?84:92
  const span=Math.max(...ranks.map(rank=>rank.reduce((s,b)=>s+b[across]+gap,-gap)))
  let length=0
  for(const rank of ranks){
    const size=Math.max(...rank.map(b=>b[along]))
    let at=(span-rank.reduce((s,b)=>s+b[across]+gap,-gap))/2
    for(const b of rank){
      b[primary]=length+(size-b[along])/2
      b[cross]=at;at+=b[across]+gap
    }
    length+=size+(horizontal?176:114)
  }
  // Order each layer around its neighbours' centres, then remove overlaps
  // in both directions. A single child stays aligned with its parent.
  for(let pass=0;pass<4;pass++){
    const forward=pass%2===0
    for(const rank of forward?ranks:[...ranks].reverse()){
      for(const b of rank){
        const neighbours=[...(forward?b.prev:b.next)].filter(n=>forward?n.rank<b.rank:n.rank>b.rank)
        b.centre=neighbours.length
          ?neighbours.reduce((sum,n)=>sum+n[cross]+n[across]/2,0)/neighbours.length
          :b[cross]+b[across]/2
      }
      rank.sort((a,b)=>a.centre-b.centre)
      let start=0,end=span
      for(const b of rank){
        b[cross]=Math.max(start,b.centre-b[across]/2)
        start=b[cross]+b[across]+gap
      }
      for(const b of [...rank].reverse()){
        b[cross]=Math.min(b[cross],end-b[across])
        end=b[cross]-gap
      }
    }
  }
  return {items,[along]:length-(horizontal?176:114),[across]:span}
}
