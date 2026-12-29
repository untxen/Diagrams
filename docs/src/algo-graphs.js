import {check, step, esc, colors as c} from './algo-core.js?v=0.5.0'

const field=(key,label,value,hint)=>({key,label,value,hint})
const example=(name,values)=>({name,values})
const start=field('start','Start vertex','A')
const goal=field('goal','Goal vertex','F')
const edges=(value,directed=false,weights='')=>field('edges',
  (directed?'Directed':'Undirected')+' edges',value,
  (weights?`AB:4 means ${directed?'A to B':'A and B'} with ${weights}.`:directed?'AB means A to B.':'AB connects A and B.')+
  ' Separate up to 12 edges with spaces. Add isolated vertices as single letters.')
const graphLegend=[['Current',c.purple],['Waiting',c.blue],['Inspect',c.orange],['Kept',c.teal]]
const palette=[c.blue,c.teal,c.purple,'#9b486c','#b25318','#38723c','#6a52a5','#40536e']
const initial=(nodes,value)=>Object.fromEntries(nodes.map(v=>[v,typeof value==='function'?value(v):value]))
const finite=Number.isFinite
const fmt=x=>x===Infinity?'∞':x===-Infinity?'−∞':x??'—'
const route=nodes=>nodes.join(' → ')
const strip=(name,items)=>({name,items})

function parse(raw,{directed=false,weighted=false,min=0,limit=8,flow=false,matrix=false}={}){
  const words=String(raw).toUpperCase().trim().split(/[\s,]+/)
  const vertices=new Set(),list=[],ids=new Set()
  for(const word of words){
    const match=/^([A-Z])([A-Z])?(?::(-?\d{1,2}))?$/.exec(word)
    check(match,weighted?'Use edges such as AB:4 BC:3.':'Use edges such as AB BC or a single letter.')
    const [,a,b,weight]=match
    vertices.add(a)
    if(!b){
      check(weight===undefined,'Give each weighted edge two endpoints.')
      continue
    }
    check(a!==b,'Choose two different vertices for each edge.')
    check(weighted?weight!==undefined&&Number(weight)>=min:weight===undefined,
      weighted?`Use weights from ${min} to 99 on every edge.`:'Enter pairs of letters without weights.')
    check(!ids.has(a+b)&&((directed&&!flow)||!ids.has(b+a)),'Enter each connection only once.')
    vertices.add(b)
    ids.add(a+b)
    list.push({a,b,id:a+b,w:weighted?Number(weight):1})
  }
  check(vertices.size>=2&&vertices.size<=limit,`Use 2 to ${limit} vertices named with single letters.`)
  check(list.length<=12,'Use at most 12 edges.')
  const nodes=[...vertices].sort(),adj=initial(nodes,()=>[])
  for(const e of list){
    adj[e.a].push(e)
    if(!directed)adj[e.b].push({...e,a:e.b,b:e.a})
  }
  const graph={nodes,edges:list,directed,weighted}
  arrange(graph,matrix,flow)
  return {graph,nodes,list,adj}
}

function vertex(graph,raw,role='Start'){
  const name=String(raw).trim().toUpperCase()
  check(graph.nodes.includes(name),`${role} must be a vertex in the graph.`)
  return name
}

// A stable layout is computed once per input, before any steps are captured.
// Swap vertices to favor short, uncrossed edges and left-to-right arrows.
const layouts={
  2:[[90,170],[457,170]],
  3:[[64,239],[276,57],[481,239]],
  4:[[60,167],[272,51],[272,281],[486,167]],
  5:[[62,162],[215,49],[220,282],[440,76],[462,258]],
  6:[[55,167],[188,55],[188,281],[359,55],[359,281],[492,167]],
  7:[[55,167],[185,53],[178,282],[273,165],[359,48],[364,285],[493,167]],
  8:[[54,106],[58,235],[195,48],[196,283],[351,48],[351,283],[490,106],[483,235]]
}
const dist=([a,b],[x,y])=>Math.hypot(x-a,y-b)
const side=([a,b],[x,y],[p,q])=>(x-a)*(q-b)-(y-b)*(p-a)
const crosses=(a,b,p,q)=>side(a,b,p)*side(a,b,q)<0&&side(p,q,a)*side(p,q,b)<0
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x))
function distanceToLink(p,a,b){
  const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/dist(a,b)**2
  return dist(p,mix(a,b,Math.max(0,Math.min(1,t))))
}

function arrange(graph,matrix,flow){
  const {nodes,edges,directed,weighted}=graph,slots=layouts[nodes.length]
  const pos=initial(nodes,n=>{const [x,y]=slots[nodes.indexOf(n)];return [matrix?Math.round(34+x*.67):x,y]})
  function cost(){
    let total=0
    for(const [i,e] of edges.entries()){
      const a=pos[e.a],b=pos[e.b]
      total+=dist(a,b)+(directed?Math.max(0,a[0]-b[0])*.65:0)
      for(const v of nodes)if(v!==e.a&&v!==e.b)total+=Math.max(0,49-distanceToLink(pos[v],a,b))*100
      for(let j=0;j<i;j++){
        const f=edges[j]
        if(crosses(a,b,pos[f.a],pos[f.b]))total+=335
      }
    }
    return total
  }
  let best=cost()
  for(let pass=0;pass<4;pass++){
    let changed=false
    for(const [i,a] of nodes.entries())for(const b of nodes.slice(i+1)){
      const hold=pos[a]
      pos[a]=pos[b]
      pos[b]=hold
      const next=cost()
      if(next<best-.01){best=next;changed=true}
      else{pos[b]=pos[a];pos[a]=hold}
    }
    if(!changed)break
  }
  graph.pos=pos
  const labels=[]
  for(const e of edges){
    const a=pos[e.a],b=pos[e.b],len=dist(a,b)
    const offset=edges.some(f=>e.id===f.b+f.a)?10:0
    const unit=[(b[0]-a[0])/len,(b[1]-a[1])/len]
    const point=(t,k=0)=>[a[0]+unit[0]*t-unit[1]*(offset+k),a[1]+unit[1]*t+unit[0]*(offset+k)].map(Math.round)
    const gap=Math.sqrt(26**2-offset**2)
    e.ends=[point(gap),point(len-gap)]
    if(!weighted)continue
    let min=Infinity
    for(const fraction of [.5,.4,.6,.3,.7])for(const shift of [offset?13:0,16,-16,27,-27]){
      const p=point(len*fraction,shift)
      const width=flow?30:18
      if(p[0]<width+10||p[0]>(matrix?393:536)-width||p[1]<22||p[1]>311)continue
      let score=Math.abs(fraction-.5)*100+Math.abs(shift)
      for(const v of nodes)score+=Math.max(0,width+28-dist(p,pos[v]))*120
      for(const q of labels)if(Math.abs(p[0]-q[0])<2*width&&Math.abs(p[1]-q[1])<26)score+=1e4
      for(const f of edges)if(f!==e)score+=Math.max(0,17-distanceToLink(p,pos[f.a],pos[f.b]))*8
      if(score<min){min=score;e.label=p}
    }
    e.label??=point(len/2)
    labels.push(e.label)
  }
}

function recorder(graph,view){
  const frames=[]
  function emit(line,title,text,stats,changes={}){
    step(frames,title,text,line,stats,{graph,...view(),...changes})
  }
  return {frames,emit}
}

const mark=(x,y,text,fill=c.ink,size=16,anchor='middle',weight=650)=>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="central" font-size="${size}" font-weight="${weight}">${esc(fmt(text))}</text>`
const box=(x,y,w,h,fill='#fff',stroke=c.line,r=10)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`

function drawStrip({name,items}){
  const pitch=Math.min(56,590/Math.max(1,items.length)),used=new Set()
  return box(16,338,768,48)+mark(32,362,name,c.muted,15,'start')+
    (items.length?items.map((item,i)=>{
      const tag=used.has(item)?`again-${i}`:item
      used.add(item)
      return `<g data-move="slot-${esc(tag)}" transform="translate(${Math.round(181+pitch*i)} 362)">
        ${box(-21,-16,42,32,'#eeebff','#d6cff8',8)}${mark(0,0,item,'#4e37b8')}</g>`
    }).join(''):mark(177,362,'Empty',c.muted,15,'start',500))
}

function drawPanel(s){
  const {graph:{nodes},columns,table,focus}=s
  const yStep=252/nodes.length
  const headers=['Node',...columns],xs=columns.length===2?[577,654,735]:[584,691]
  return box(544,17,240,302)+headers.map((v,i)=>mark(xs[i],43,v,c.muted,14)).join('')+
    nodes.map((v,i)=>{
      const y=Math.round(58+(i+.5)*yStep)
      return box(551,y-15,226,30,focus===v?'#eeebff':i%2?'#f3f6fc':'#fff','none',7)+
        [v,...table[v]].map((value,j)=>mark(xs[j],y,value,focus===v?c.purple:c.ink,16)).join('')
    }).join('')
}

function drawMatrix({graph:{nodes},matrix,via,pair=[]}){
  const stride=47,yStep=36
  const x=i=>610+(i-(nodes.length-1)/2)*stride,y=i=>192+(i-(nodes.length-1)/2)*yStep
  return box(398,17,386,302)+mark(591,43,'Distance from row to column',c.muted,15)+
    nodes.map((a,i)=>mark(x(i),y(0)-yStep,a,a===via?c.purple:c.muted)+mark(x(0)-stride,y(i),a,a===via?c.purple:c.muted)+
      nodes.map((b,j)=>{
        const on=a===pair[0]&&b===pair[1]
        return box(x(j)-22,y(i)-16,44,32,on?c.teal:a===via||b===via?'#eeebff':'#f3f6fc','none',6)+
          mark(x(j),y(i),matrix[a][b],on?'white':c.ink,15)
      }).join('')
    ).join('')
}

function draw({state:s}){
  const {graph:g,focus,active=[],accepted=[],done=[],frontier=[],groups={},selected=[],backward=[]}=s
  const wires=[],labels=[]
  for(const e of g.edges){
    const on=active.includes(e.id),kept=accepted.includes(e.id)
    const color=on?c.orange:kept?c.teal:'#93a5c1'
    const rev=s.reverse||backward.includes(e.id)
    const [[a,b],[x,y]]=rev?[e.ends[1],e.ends[0]]:e.ends
    const arrow=g.directed?`<path transform="translate(${x} ${y}) rotate(${Math.atan2(y-b,x-a)*180/Math.PI})" d="M1 0L-11 -6V6Z" fill="${color}"/>`:''
    const wire=`<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="${color}" stroke-width="${on?4:kept?3.5:2.5}"${backward.includes(e.id)?' stroke-dasharray="6 4"':''}/>${arrow}`
    if(on)wires.push(wire)
    else wires.unshift(wire)
    if(g.weighted){
      const [lx,ly]=e.label,width=s.flows?54:32,value=s.flows?`${s.flows[e.id]}/${e.w}`:e.w
      labels.push(box(lx-width/2,ly-11,width,22,on?'#fff5ea':'#fff',color,6)+mark(lx,ly,value,on?'#9d450c':c.ink,14))
    }
  }
  const vertices=g.nodes.map(v=>{
    const [x,y]=g.pos[v],chosen=selected.includes(v)
    const fill=groups[v]!=null?palette[groups[v]%palette.length]:chosen||done.includes(v)?c.teal:frontier.includes(v)?c.blue:'#fff'
    return `<g transform="translate(${x} ${y})">
      <circle r="21" fill="${fill}" stroke="${fill==='#fff'?'#7890b4':fill}" stroke-width="2"/>
      ${mark(0,0,v,fill==='#fff'?c.ink:'white',19)}</g>`
  }).join('')
  const cursor=focus?`<g data-move="focus" transform="translate(${g.pos[focus].join(' ')})"><circle r="25" fill="none" stroke="${c.purple}" stroke-width="3"/><path d="M-6 -38H6L0 -29Z" fill="${c.purple}"/></g>`:''
  return wires.join('')+labels.join('')+vertices+cursor+(s.matrix?drawMatrix(s):drawPanel(s))+drawStrip(s.strip)
}

function traverse(input,dfs){
  const {graph,nodes,adj}=parse(input.edges),first=vertex(graph,input.start)
  const parent={},depth={[first]:0},discovered=new Set([first]),order=[],work=[first],accepted=[]
  let head=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['Depth','Parent'],table:initial(nodes,v=>[depth[v],parent[v]]),
    done:order,frontier:work.slice(head),accepted,strip:strip(dfs?'Call stack':'Queue',work.slice(head))
  }))
  const stats=()=>({Visited:order.length,Discovered:discovered.size,[dfs?'Stack':'Queue']:work.length-head})
  emit(0,`Start at ${first}`,dfs?'Explore one branch fully before returning to try its siblings. The current call is at the right of the stack.':
    'The front of the queue is on the left. Append newly reached vertices on the right, one level at a time.',stats(),{focus:first})
  function visit(v){
    order.push(v)
    emit(1,`Visit ${v}`,dfs?`Mark ${v} before descending. An edge back to a known vertex cannot start another call.`:
      `Remove ${v} from the queue. Its shortest unweighted distance from ${first} is ${depth[v]}.`,stats(),{focus:v})
    for(const {b,id} of adj[v]){
      if(discovered.has(b))continue
      parent[b]=v
      depth[b]=depth[v]+1
      discovered.add(b)
      work.push(b)
      accepted.push(id)
      emit(2,dfs?`Descend to ${b}`:`Enqueue ${b}`,
        `${b} is new. Store ${v} as its parent and set its depth to ${depth[b]}. ${dfs?'Leave the current call on the stack.':'Mark it now to avoid queuing it twice.'}`,
        stats(),{focus:v,active:[id]})
      if(dfs)visit(b)
    }
    if(dfs){
      work.pop()
      emit(3,`Return from ${v}`,work.length?`No unvisited neighbors remain. Resume the call for ${work.at(-1)}.`:
        'The root call has no more neighbors to explore.',stats(),{focus:v})
    }
  }
  if(dfs)visit(first)
  else while(head<work.length)visit(work[head++])
  emit(4,'Traversal complete',`Visited ${order.length} of ${nodes.length} vertices. ${order.length===nodes.length?'Every vertex is reachable.':'The remaining vertices are outside the starting component.'}`,
    stats(),{strip:strip('Visit order',order),order})
  return frames
}

function directedCycle(input){
  const {graph,nodes,adj}=parse(input.edges,{directed:true})
  const stack=[],finished=[],status=initial(nodes,'New')
  let cycle=[]
  const {frames,emit}=recorder(graph,()=>({
    columns:['DFS state'],table:initial(nodes,v=>[status[v]]),done:finished,frontier:stack,strip:strip('Call stack',stack)
  }))
  const stats=()=>({Active:stack.length,Finished:finished.length})
  emit(0,'Check all components','A directed cycle closes when an edge reaches a vertex still on the active call stack.',stats())
  function visit(v){
    status[v]='Active'
    stack.push(v)
    emit(1,`Enter ${v}`,'Keep the call active until every outgoing edge has been checked.',stats(),{focus:v})
    for(const {b,id} of adj[v]){
      if(status[b]==='Active'){
        cycle=stack.slice(stack.indexOf(b)).concat(b)
        return true
      }
      const fresh=status[b]==='New'
      emit(3,`Inspect ${v} → ${b}`,fresh?`${b} has not been visited. Explore it before returning to ${v}.`:
        `${b} has already finished. This edge does not return to the active path.`,stats(),{focus:v,active:[id]})
      if(fresh&&visit(b))return true
    }
    stack.pop()
    finished.push(v)
    status[v]='Finished'
    emit(4,`Finish ${v}`,'Remove this vertex from the active stack. All paths out of it have been checked.',stats(),{focus:v})
    return false
  }
  for(const node of nodes)if(status[node]==='New'&&visit(node))break
  emit(cycle.length?2:5,cycle.length?'Directed cycle found':'The graph is acyclic',cycle.length
    ?`${route(cycle)} returns to an active ancestor. These arrows form a cycle.`:'All calls finished without an edge back to an active ancestor.',
    stats(),{cycle,active:cycle.slice(1).map((v,i)=>cycle[i]+v),strip:strip(cycle.length?'Cycle':'Finish order',cycle.length?cycle:finished)})
  return frames
}

function bipartite(input){
  const {graph,nodes,adj}=parse(input.edges)
  const groups={},parent={},queue=[]
  let head=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['Group','Parent'],table:initial(nodes,v=>[groups[v]==null?'—':groups[v]+1,parent[v]]),
    groups,strip:strip('Queue',queue.slice(head))
  }))
  const stats=()=>({Assigned:queue.length,Waiting:queue.length-head})
  emit(0,'Try two groups','Every edge must join opposite groups. Start a new breadth-first search in each unassigned component.',stats())
  for(const start of nodes){
    if(groups[start]!=null)continue
    groups[start]=0
    queue.push(start)
    emit(1,`Seed group 1 with ${start}`,'The first choice is arbitrary. All further assignments in this component follow from it.',stats(),{focus:start})
    while(head<queue.length){
      const v=queue[head++]
      for(const {b,id} of adj[v]){
        if(groups[b]==null){
          groups[b]=1-groups[v]
          parent[b]=v
          queue.push(b)
          emit(2,`Assign ${b} to group ${groups[b]+1}`,
            `${v} belongs to group ${groups[v]+1}, so its neighbor ${b} must join the other group.`,stats(),{focus:b,active:[id]})
        }else if(groups[b]===groups[v]){
          emit(3,`Conflict on ${v} – ${b}`,`Both endpoints belong to group ${groups[b]+1}. Their paths to a common ancestor plus this edge form an odd cycle. A two-group split is impossible.`,
            stats(),{active:[id],focus:v,bipartite:false,strip:strip('Conflict',[v,b])})
          return frames
        }
      }
    }
  }
  emit(4,'Two groups work','Every edge has endpoints in different groups. Isolated vertices can belong to either group.',stats(),
    {bipartite:true,strip:strip('Group 1',nodes.filter(v=>groups[v]===0))})
  return frames
}

function topological(input){
  const {graph,nodes,list,adj}=parse(input.edges,{directed:true})
  const incoming=initial(nodes,0)
  for(const {b} of list)incoming[b]++
  const work=nodes.filter(v=>incoming[v]===0),order=[],accepted=[]
  let head=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['In','Order'],table:initial(nodes,v=>[incoming[v],order.includes(v)?order.indexOf(v)+1:null]),
    frontier:work.slice(head),done:order,accepted,strip:strip('Ready queue',work.slice(head))
  }))
  const stats=()=>({Ready:work.length-head,Placed:order.length,Left:nodes.length-order.length})
  emit(0,'Count prerequisites','Each incoming arrow is an unfinished prerequisite. Queue only vertices with zero incoming arrows.',stats())
  while(head<work.length){
    const v=work[head++]
    order.push(v)
    emit(1,`Schedule ${v}`,`All prerequisites for ${v} are complete. Place it in position ${order.length}.`,stats(),{focus:v})
    for(const {b,id} of adj[v]){
      incoming[b]--
      accepted.push(id)
      if(!incoming[b])work.push(b)
      emit(2,`Release ${v} → ${b}`,incoming[b]?`${b} still has ${incoming[b]} unfinished prerequisites.`:
        `The last prerequisite for ${b} is complete. Add it to the ready queue.`,stats(),{focus:b,active:[id]})
    }
  }
  const valid=order.length===nodes.length
  emit(valid?4:3,valid?'A valid order':'Blocked by a cycle',
    valid?'Every dependency points from an earlier position to a later one. Other orders may also work.':
      'The ready queue is empty while work remains. The remaining graph contains a cycle, so no complete order exists.',
    stats(),{valid,order,strip:strip(valid?'Order':'Partial order',order)})
  return frames
}

function components(input){
  const {graph,nodes,list,adj}=parse(input.edges,{directed:true})
  const incoming=initial(nodes,()=>[]),seen=new Set(),finish=[],groups={},members=[]
  for(const e of list)incoming[e.b].push({...e,b:e.a})
  let reverse=false
  const {frames,emit}=recorder(graph,()=>({
    columns:['Finish','Group'],table:initial(nodes,v=>[finish.includes(v)?finish.indexOf(v)+1:null,groups[v]==null?null:groups[v]+1]),
    reverse,groups,done:reverse?[]:finish,frontier:reverse?[]:[...seen],strip:strip('Finish order',finish)
  }))
  const stats=()=>({Pass:reverse?2:1,Visited:seen.size,Groups:members.length})
  emit(0,'Start the first pass','Strongly connected vertices can reach each other in both directions. Record when each depth-first call finishes.',stats())
  function visit(v,edge){
    seen.add(v)
    if(reverse){
      groups[v]=members.length-1
      members.at(-1).push(v)
    }
    emit(reverse?4:1,reverse?`Group ${members.length} gains ${v}`:`Enter ${v}`,reverse?
      'Following the reversed arrows reaches unassigned vertices in this same strongly connected component.':
      'Explore all outgoing paths before recording a finish position.',stats(),{focus:v,active:edge?[edge]:[]})
    for(const {b,id} of (reverse?incoming:adj)[v])if(!seen.has(b))visit(b,id)
    if(!reverse){
      finish.push(v)
      emit(2,`Finish ${v}`,`The outgoing paths are complete. ${v} takes finish position ${finish.length}.`,stats(),{focus:v})
    }
  }
  for(const v of nodes)if(!seen.has(v))visit(v)
  reverse=true
  seen.clear()
  emit(3,'Reverse every arrow','Read the finish order from right to left. Start a new group at each vertex that still lacks an assignment.',stats())
  for(const v of [...finish].reverse()){
    if(seen.has(v))continue
    members.push([])
    visit(v)
  }
  reverse=false
  emit(5,`${members.length} strong ${members.length===1?'component':'components'}`,
    'The original arrows are back. Vertices of the same color can reach one another. Cross-group arrows cannot form a cycle.',
    {Passes:2,Groups:members.length},{members,accepted:list.filter(e=>groups[e.a]===groups[e.b]).map(e=>e.id)})
  return frames
}

function cuts(input,bridges){
  const {graph,nodes,adj}=parse(input.edges)
  const disc={},low={},found=new Set(),done=[],stack=[]
  let clock=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['Seen','Low'],table:initial(nodes,v=>[disc[v],low[v]]),done:bridges?done:[],frontier:stack,
    selected:bridges?[]:[...found],accepted:bridges?[...found]:[],strip:strip('Call stack',stack)
  }))
  const stats=()=>({Seen:clock,Found:found.size})
  emit(0,bridges?'Find critical edges':'Find critical vertices',
    'Seen is the discovery time. Low is the earliest discovery reachable by descending the search tree and taking at most one edge back.',stats())
  function visit(v,parent){
    disc[v]=low[v]=++clock
    stack.push(v)
    let children=0
    emit(1,`Discover ${v}`,`Set both numbers to ${clock}. Ignore the undirected edge back to the immediate parent.`,stats(),{focus:v})
    for(const {b,id} of adj[v]){
      if(b===parent)continue
      if(!disc[b]){
        children++
        visit(b,v)
        low[v]=Math.min(low[v],low[b])
        const cut=bridges?low[b]>disc[v]:parent!=null&&low[b]>=disc[v]
        if(cut)found.add(bridges?id:v)
        const note=bridges?cut?`${low[b]} > ${disc[v]}. The subtree has no way around this edge.`:
          `${low[b]} ≤ ${disc[v]}. The subtree can return without this edge.`:parent==null?
          'The root uses a separate test after all its children finish.':cut?
          `${low[b]} ≥ ${disc[v]}. Removing ${v} disconnects this branch from its ancestors.`:
          `${low[b]} < ${disc[v]}. A path goes above ${v} without using it.`
        emit(3,`Return from ${b} to ${v}`,`Update low(${v}) to ${low[v]}. ${note}`,stats(),{focus:v,active:[id]})
      }else if(disc[b]<disc[v]){
        low[v]=Math.min(low[v],disc[b])
        emit(2,`Back edge to ${b}`,`The edge from ${v} reaches discovery ${disc[b]}. Keep the earlier value, ${low[v]}.`,stats(),{focus:v,active:[id]})
      }
    }
    if(!bridges&&parent==null){
      if(children>1)found.add(v)
      emit(4,`Test root ${v}`,`${v} has ${children} DFS ${children===1?'child':'children'}. ${children>1?'Removing it separates those branches.':'There are too few branches to split.'}`,
        stats(),{focus:v})
    }
    done.push(v)
    stack.pop()
  }
  for(const v of nodes)if(!disc[v])visit(v,null)
  const items=[...found]
  emit(5,bridges?'Bridge check complete':'Cut vertex check complete',
    items.length?`Removing any listed ${bridges?'edge':'vertex'} alone increases the number of connected components.`:
    `No single ${bridges?'edge':'vertex'} can increase the component count.`,
    stats(),{found:items,strip:strip(bridges?'Bridges':'Cut vertices',items)})
  return frames
}

function forest(input,weighted){
  const {graph,nodes,list}=parse(input.edges,{weighted})
  const sorted=weighted?[...list].sort((a,b)=>a.w-b.w):list
  const parent=initial(nodes,v=>v),size=initial(nodes,1),accepted=[]
  let total=0,count=nodes.length
  const {frames,emit}=recorder(graph,()=>({
    columns:['Parent','Size'],table:initial(nodes,v=>[parent[v],v===parent[v]?size[v]:'—']),
    accepted,strip:strip('Forest edges',accepted)
  }))
  const stats=()=>({Groups:count,Edges:accepted.length,...weighted?{Weight:total}:{}})
  function find(v){
    let root=v
    while(parent[root]!==root)root=parent[root]
    const path=[]
    while(parent[v]!==root){
      path.push(v)
      const next=parent[v]
      parent[v]=root
      v=next
    }
    if(path.length)emit(2,'Compress the path',`Link ${path.join(', ')} directly to representative ${root}. Later lookups skip the intermediate parents.`,
      stats(),{focus:root,selected:path})
    return root
  }
  emit(0,'Start with singleton sets',weighted?'Sort edges by weight, preserving the input order for ties. A connection is safe only when it joins different sets.':
    'Every vertex initially points to itself. Only a representative stores the size of its entire set.',stats())
  for(const {a,b,id,w} of sorted){
    emit(1,weighted?`Try ${a} – ${b} at cost ${w}`:`Check ${a} and ${b}`,
      'Follow parent links from both endpoints to find their set representatives.',stats(),{active:[id]})
    let u=find(a),v=find(b)
    if(u===v){
      emit(3,`Skip ${a} – ${b}`,`Both endpoints already lead to ${u}. Adding this edge to the forest would form a cycle.`,stats(),{focus:u,active:[id]})
      continue
    }
    if(size[u]<size[v])[u,v]=[v,u]
    parent[v]=u
    size[u]+=size[v]
    count--
    accepted.push(id)
    total+=w
    emit(4,`Merge ${v} into ${u}`,`Attach the smaller set to the larger one. ${u} now represents ${size[u]} vertices.`,
      stats(),{focus:u,selected:[v]})
  }
  const groups=initial(nodes,v=>nodes.indexOf(find(v)))
  emit(5,weighted?count===1?'Minimum spanning tree':'Minimum spanning forest':'All sets resolved',
    weighted?`The forest uses ${accepted.length} edges at total cost ${total}. ${count===1?'All vertices are connected.':'Each disconnected component gets a separate tree.'}`:
    'The final lookup flattens every path. Vertices of the same color share a representative.',
    stats(),{groups,parent,total,count})
  return frames
}

function pathTo(parent,target){
  const path=[]
  for(let at=target;at;at=parent[at])path.push(at)
  return path.reverse()
}

function grow(input,prim){
  const {graph,nodes,adj}=parse(input.edges,{weighted:true})
  const first=vertex(graph,input.start),goal=prim?null:vertex(graph,input.goal,'Goal')
  const cost=initial(nodes,Infinity),parent={},link={},done=new Set(),accepted=[]
  let total=0,count=0
  cost[first]=0
  const waiting=()=>nodes.filter(v=>finite(cost[v])&&!done.has(v)).sort((a,b)=>cost[a]-cost[b])
  const {frames,emit}=recorder(graph,()=>({
    columns:[prim?'Edge':'Dist','From'],table:initial(nodes,v=>[cost[v],parent[v]]),
    done:[...done],frontier:waiting(),accepted,strip:strip('Next by cost',waiting())
  }))
  const stats=()=>prim?{Included:done.size,Trees:count,Weight:total}:{Settled:done.size,Waiting:waiting().length,Goal:goal}
  emit(0,`Begin at ${first}`,prim?'Use zero to select the first vertex. Each later score is the cheapest single edge into the growing tree.':
    'The start has distance zero. Other distances begin at infinity. A settled distance is final because all edge weights are nonnegative.',stats())
  while(done.size<nodes.length){
    let v
    for(const n of nodes)if(!done.has(n)&&(!v||cost[n]<cost[v]))v=n
    if(!finite(cost[v])){
      if(!prim)break
      cost[v]=0
      emit(1,`Start a tree at ${v}`,'There is no crossing edge to another vertex. Restart in the next disconnected component.',stats(),{focus:v})
    }
    done.add(v)
    if(link[v])accepted.push(link[v])
    else count++
    if(prim)total+=cost[v]
    emit(1,prim?`Include ${v}`:`Settle ${v}`,prim?
      parent[v]?`The lightest available edge connects ${parent[v]} to ${v} for ${cost[v]}. Add it to the forest.`:'A new tree starts without adding an edge.':
      `The smallest unfinished distance is ${cost[v]}. No later detour can make the distance to ${v} smaller.`,stats(),{focus:v})
    for(const {b,id,w} of adj[v]){
      if(done.has(b))continue
      const next=(prim?0:cost[v])+w,old=cost[b],better=next<old
      if(better){
        parent[b]=v
        link[b]=id
        cost[b]=next
      }
      emit(better?3:2,better?`Improve ${b}`:`Keep ${b} unchanged`,
        `${prim?`The edge costs ${w}`:`The route costs ${cost[v]} + ${w} = ${next}`}. ${better?`This beats ${fmt(old)}, so record ${v} as parent.`:`The current best is already ${old}.`}`,
        stats(),{focus:v,active:[id]})
    }
  }
  if(prim){
    emit(4,count===1?'Minimum spanning tree':'Minimum spanning forest',
      `${accepted.length} connections cost ${total} in total. ${count>1?'No edge joins the remaining components.':'The tree reaches every vertex without a cycle.'}`,
      stats(),{count,total,strip:strip('Tree edges',accepted)})
  }else{
    const path=finite(cost[goal])?pathTo(parent,goal):[]
    emit(4,path.length?`Shortest distance · ${cost[goal]}`:'Goal unreachable',path.length?
      `Follow the parents backward from ${goal} and reverse the result to get ${route(path)}.`:
      `No path from ${first} reaches ${goal}. Its distance remains infinite.`,
      {...stats(),Cost:fmt(cost[goal])},{cost,path,accepted:path.slice(1).map(v=>link[v]),strip:strip('Shortest path',path)})
  }
  return frames
}

function bellman(input){
  const {graph,nodes,list,adj}=parse(input.edges,{directed:true,weighted:true,min:-99})
  const first=vertex(graph,input.start)
  const cost=initial(nodes,Infinity),parent={}
  cost[first]=0
  let pass=0,updates=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['Dist','From'],table:initial(nodes,v=>[cost[v],parent[v]]),done:nodes.filter(v=>finite(cost[v])),
    accepted:Object.entries(parent).map(([v,u])=>u+v),strip:strip('Scan order',list.map(e=>e.id))
  }))
  const stats=()=>({Pass:pass,Updates:updates})
  emit(0,`Set ${first} to zero`,`Negative weights can improve an earlier estimate. Scan all reachable edges up to ${nodes.length-1} times.`,stats())
  for(let i=1;i<nodes.length;i++){
    pass=i
    updates=0
    emit(1,`Pass ${i}`,'Use the latest distance at each tail. An unreachable tail cannot improve its neighbor.',stats())
    for(const {a,b,id,w} of list){
      if(!finite(cost[a]))continue
      const old=cost[b],next=cost[a]+w,better=next<old
      if(better){
        cost[b]=next
        parent[b]=a
        updates++
      }
      emit(2,better?`Improve ${b} via ${a}`:`Keep ${b} at ${old}`,
        `${cost[a]} ${w<0?'−':'+'} ${Math.abs(w)} = ${next}. ${better?`This beats ${fmt(old)}. Update the distance and parent.`:'This route does not reduce the distance.'}`,
        stats(),{focus:b,active:[id]})
    }
    if(!updates){
      emit(3,'Stop early','No value changed during this entire pass. Another scan cannot produce a better distance.',stats())
      break
    }
  }
  // An improvable edge after V − 1 passes identifies a target affected
  // by a reachable negative cycle. Exactly its downstream region is unbounded.
  const seeds=list.filter(e=>cost[e.a]+e.w<cost[e.b])
  const affected=new Set(seeds.map(e=>e.b))
  if(affected.size){
    emit(4,'A reachable negative cycle','Another relaxation is possible after all simple paths have been covered. Mark affected vertices and follow their outgoing edges.',
      stats(),{active:seeds.map(e=>e.id)})
    for(const v of affected){
      cost[v]=-Infinity
      delete parent[v]
      for(const {b} of adj[v])affected.add(b)
    }
  }
  const bad=[...affected]
  emit(5,bad.length?'Some distances are unbounded':'Shortest distances settled',bad.length?
    'A reachable negative cycle can be repeated to reduce the cost without bound. Only vertices reachable from such a cycle receive −∞.':
    'No reachable edge can improve the final distances. An infinite entry means the vertex is unreachable from the start.',
    {Passes:pass,Unbounded:bad.length},{cost,bad,frontier:bad,strip:strip(bad.length?'Unbounded':'Reachable',bad.length?bad:nodes.filter(v=>finite(cost[v])))})
  return frames
}

function floyd(input){
  const {graph,nodes,list}=parse(input.edges,{directed:true,weighted:true,limit:7,matrix:true})
  const matrix=initial(nodes,a=>initial(nodes,b=>a===b?0:Infinity))
  const next=initial(nodes,()=>({}))
  for(const {a,b,w} of list){
    matrix[a][b]=w
    next[a][b]=b
  }
  let updates=0
  const {frames,emit}=recorder(graph,()=>({matrix,strip:strip('Via order',nodes)}))
  emit(0,'Initialize all pairs','Read each distance from row to column. Direct edges supply initial costs. Staying at the same vertex costs zero.',{Vertices:nodes.length,Updates:0})
  for(const k of nodes){
    emit(1,`Allow ${k} as a stop`,`Try entering ${k} through the highlighted column and leaving through its row. Keep earlier intermediate vertices available.`,
      {Via:k,Updates:updates},{focus:k,via:k})
    for(const a of nodes)for(const b of nodes){
      const cost=matrix[a][k]+matrix[k][b],old=matrix[a][b]
      if(cost>=old)continue
      matrix[a][b]=cost
      next[a][b]=next[a][k]
      updates++
      // Other rows in this k pass may not yet know the shortcut. Trace
      // the two legs separately using the completed row and column.
      const path=[a]
      for(const stop of [k,b])while(path.at(-1)!==stop)path.push(next[path.at(-1)][stop])
      emit(3,`Improve ${a} → ${b}`,`Going through ${k} costs ${matrix[a][k]} + ${matrix[k][b]} = ${cost}. Replace ${fmt(old)} in row ${a}, column ${b}.`,
        {Via:k,Updates:updates},{focus:k,via:k,pair:[a,b],active:path.slice(1).map((v,i)=>path[i]+v),strip:strip('Better route',path)})
    }
  }
  emit(4,'All pairs complete','Every vertex has been considered as a possible intermediate stop. Infinite cells are pairs with no directed path.',
    {Vertices:nodes.length,Updates:updates})
  return frames
}

function maxFlow(input){
  const {graph,nodes,list}=parse(input.edges,{directed:true,weighted:true,min:1,flow:true})
  const source=vertex(graph,input.start,'Source'),sink=vertex(graph,input.goal,'Sink')
  check(source!==sink,'Use different source and sink vertices.')
  const flows=initial(list.map(e=>e.id),0),residual=initial(nodes,()=>[])
  for(const {a,b,id,w} of list){
    residual[a].push({a,b,id,sign:1,room:()=>w-flows[id]})
    residual[b].push({a:b,b:a,id,sign:-1,room:()=>flows[id]})
  }
  let value=0,rounds=0
  const {frames,emit}=recorder(graph,()=>({
    columns:['In','Out'],table:initial(nodes,v=>[0,1].map(i=>list.reduce((n,e)=>n+(v===(i?e.a:e.b)?flows[e.id]:0),0))),
    flows,accepted:list.filter(e=>flows[e.id]>0).map(e=>e.id),strip:strip('Route',[])
  }))
  const stats=()=>({Flow:value,Augments:rounds})
  emit(0,'Start with zero flow',`Each arrow shows flow over capacity. Search from ${source} to ${sink} through unused capacity, including reverse steps that cancel earlier flow.`,stats())
  while(true){
    const queue=[source],parent={[source]:null}
    for(let i=0;i<queue.length&&!Object.hasOwn(parent,sink);i++){
      for(const e of residual[queue[i]])if(e.room()>0&&!Object.hasOwn(parent,e.b)){
        parent[e.b]=e
        queue.push(e.b)
      }
    }
    if(!parent[sink]){
      const cut=list.filter(e=>queue.includes(e.a)&&!queue.includes(e.b))
      const capacity=cut.reduce((sum,e)=>sum+e.w,0)
      emit(4,`Maximum flow · ${value}`,
        `No residual route reaches ${sink}. The highlighted cut has capacity ${capacity}, matching the flow and proving it is maximal.`,
        {...stats(),Cut:capacity},{value,capacity,active:cut.map(e=>e.id),done:queue,strip:strip('Source side',queue)})
      return frames
    }
    const routeEdges=[]
    for(let e=parent[sink];e;e=parent[e.a])routeEdges.unshift(e)
    const amount=Math.min(...routeEdges.map(e=>e.room()))
    const path=[source,...routeEdges.map(e=>e.b)],active=routeEdges.map(e=>e.id)
    const backward=routeEdges.filter(e=>e.sign===-1).map(e=>e.id)
    const row=strip('Route',path)
    emit(1,'Find a residual route',`Breadth-first search finds ${route(path)}. ${backward.length?'Dashed arrows run backward to cancel earlier flow.':'Every step has unused forward capacity.'}`,
      stats(),{active,backward,strip:row})
    emit(2,`Bottleneck · ${amount}`,`The available amounts are ${routeEdges.map(e=>e.room()).join(', ')}. The smallest limits this entire route.`,
      {...stats(),Add:amount},{active:routeEdges.filter(e=>e.room()===amount).map(e=>e.id),backward,strip:row})
    for(const e of routeEdges)flows[e.id]+=amount*e.sign
    value+=amount
    rounds++
    emit(3,`Increase flow to ${value}`,`Send ${amount} along the route, subtracting it on any backward steps. Each intermediate vertex still sends exactly what it receives.`,
      stats(),{strip:row})
  }
}

function gridMap(raw){
  const rows=String(raw).toUpperCase().trim().split(/[\/\s]+/)
  const h=rows.length,w=rows[0].length
  check(h>=3&&h<=9&&w>=3&&w<=12&&rows.every(row=>row.length===w),'Use 3–9 rows, each 3–12 cells wide. Separate rows with a slash.')
  const cells=rows.join('')
  check(/^[SG.#]+$/.test(cells)&&cells.split('S').length===2&&cells.split('G').length===2,
    'Use one S and one G. Only dots for open cells and # for walls are allowed elsewhere.')
  return {h,w,cells,start:cells.indexOf('S'),goal:cells.indexOf('G')}
}
const cellName=(v,w)=>String.fromCharCode(65+v%w)+(1+Math.floor(v/w))
const manhattan=(v,g,w)=>Math.abs(v%w-g%w)+Math.abs(Math.floor(v/w)-Math.floor(g/w))

function grid(input,mode){
  const map=gridMap(input.grid),{h,w,cells,start,goal}=map
  const frames=[],distances={[start]:0},parent={},closed=new Set(),open=new Set([start])
  const heuristic=v=>manhattan(v,goal,w)
  const score=v=>mode==='bfs'?distances[v]:mode==='greedy'?heuristic(v):distances[v]+heuristic(v)
  const name=v=>cellName(v,w)
  function emit(line,title,text,focus,path=[]){
    step(frames,title,text,line,{Expanded:closed.size,Waiting:open.size,Steps:distances[focus]??'—'},
      {map,focus,distances,path,closed:[...closed],open:[...open],score:focus==null?null:score(focus),mode})
  }
  emit(0,`From ${name(start)} to ${name(goal)}`,mode==='bfs'?
    'Each move costs one. Use a first-in, first-out queue to explore every reachable cell at a given distance before going farther.':
    mode==='greedy'?'Choose the open cell closest to G by Manhattan distance. Ignoring the cost so far can produce a detour.':
    'Add the distance already traveled to the horizontal and vertical steps still needed. This lower bound ignores walls.',start)
  const queue=[start]
  let head=0
  while(open.size){
    let current
    if(mode==='bfs')current=queue[head++]
    else for(const v of open)if(current==null||score(v)<score(current)||
      score(v)===score(current)&&heuristic(v)<heuristic(current))current=v
    open.delete(current)
    closed.add(current)
    emit(1,`Explore ${name(current)}`,mode==='bfs'?`Take the oldest waiting cell. Its distance is ${distances[current]} moves.`:
      mode==='greedy'?`This waiting cell has the smallest remaining estimate, ${heuristic(current)}. Its cost so far does not affect the choice.`:
      `Choose the smallest score, ${distances[current]} + ${heuristic(current)} = ${score(current)}. Ties favor a smaller remaining estimate.`,current)
    if(current===goal){
      const path=[]
      for(let v=goal;v!=null;v=parent[v])path.push(v)
      path.reverse()
      emit(4,`${mode==='greedy'?'Route':'Shortest path'} · ${path.length-1} moves`,mode==='greedy'?
        'Follow parent links back to S. Greedy search reaches the goal but offers no shortest-path guarantee.':
        'Read the parent links backward from G to S and reverse the route. No walk with fewer moves reaches G.',goal,path)
      return frames
    }
    const x=current%w,y=Math.floor(current/w),added=[]
    for(const [a,b] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
      const v=b*w+a,cost=distances[current]+1
      if(a<0||b<0||a>=w||b>=h||cells[v]==='#'||closed.has(v)||cost>=(distances[v]??Infinity))continue
      distances[v]=cost
      parent[v]=current
      if(mode==='bfs')queue.push(v)
      open.add(v)
      added.push(name(v))
    }
    emit(3,added.length?'Update the frontier':'No better neighbors',added.length?
      `Reach ${added.join(', ')} in ${distances[current]+1} moves. Mark ${name(current)} as the previous cell for each.`:
      'Every neighboring cell is blocked, outside the board or already reachable at least as cheaply.',current)
  }
  emit(5,'Goal unreachable','The frontier is empty. Walls separate S from G, so no sequence of horizontal and vertical moves can connect them.',null)
  return frames
}

function drawGrid({state:s}){
  const {map:{w,h,cells,goal,start},focus,distances,closed,open,path,mode}=s
  const size=Math.floor(Math.min(510/w,330/h,72))
  const pos=i=>[289+size*(i%w-(w-1)/2),211+size*(Math.floor(i/w)-(h-1)/2)]
  const board=[...cells].map((cell,i)=>{
    const [x,y]=pos(i)
    const wall=cell==='#',terminal=i===start||i===goal
    const fill=wall?'#354560':path.includes(i)?c.teal:terminal?'#e6e1ff':closed.includes(i)?'#d5f2e9':open.includes(i)?'#d7e8ff':'#fff'
    const ink=path.includes(i)?'white':terminal?'#5538b3':open.includes(i)?'#235aaf':'#12655a'
    return box(x-size/2+2,y-size/2+2,size-4,size-4,fill,wall?'#354560':terminal?c.purple:open.includes(i)?c.blue:c.line,6)+
      (terminal||distances[i]!=null?mark(x,y,terminal?cell:distances[i],ink,terminal?20:16):'')+
      (i<w?mark(x,y-size/2-13,cellName(i,w)[0],c.muted,14):'')+
      (i%w===0?mark(x-size/2-14,y,1+Math.floor(i/w),c.muted,14):'')
  }).join('')
  const cursor=focus==null?'':`<g data-move="cursor" transform="translate(${pos(focus).join(' ')})">${box(-size/2+2,-size/2+2,size-4,size-4,'none',c.purple,6).replace('<rect ','<rect stroke-width="3" ')}</g>`
  const info=[['Cell',focus==null?null:cellName(focus,w)],['Moves so far',distances[focus]],
    ['Manhattan',focus==null?null:manhattan(focus,goal,w)],
    [mode==='bfs'?'Queue size':mode==='greedy'?'Priority · h':'Priority · g + h',mode==='bfs'?open.length:s.score],
    ['Route length',path.length?path.length-1:null]]
  const connection=path.length?`<polyline points="${path.map(i=>pos(i).join(',')).join(' ')}" fill="none" stroke="${c.teal}" stroke-width="7"/>`:''
  return connection+board+cursor+box(570,24,211,352)+info.map(([k,v],i)=>
    mark(676,52+i*69,k,c.muted,15)+mark(676,76+i*69,v,i===3?c.purple:c.ink,20)).join('')
}

const graph={category:'Graphs',level:'Intermediate',time:'O(V + E)',space:'O(V)',legend:graphLegend,draw}
const paths={...graph,category:'Pathfinding'}
const advanced={...graph,level:'Advanced'}
const small='AB AC BD BE CE CF EF'
const weighted='AB:4 AC:2 BC:1 BD:5 CD:8 CE:10 DE:2 DF:6 EF:3'
const weights=edges(weighted,false,'cost 0–99')
const connected=[example('Chain',{edges:'AB BC CD DE EF'}),example('Disconnected',{edges:'AB AC BC DE F'})]
const spanning=[example('Equal costs',{edges:'AB:1 AC:1 BC:1 BD:1 CD:1'}),example('Disconnected',{edges:'AB:3 BC:5 AC:2 DE:1 F'})]
const cutExamples=[example('Cycle',{edges:'AB BC CD DA'}),example('Star',{edges:'AB AC AD AE AF'})]
const dag='AB AC BD CD CE DF EF'
const directedExamples=[example('Acyclic',{edges:dag}),example('Cycle and tail',{edges:'AB BC CA CD DE'})]

function cutLesson(bridges){
  return {...advanced,id:bridges?'graph-bridges':'articulation-points',name:bridges?'Bridge detection':'Articulation points',
    summary:bridges?'Find connections whose removal splits a component.':'Find the vertices that hold a graph together.',
    why:bridges?'A branch that cannot return to its parent or higher by another edge depends on its incoming tree edge. Compare discovery times and low values during one depth-first traversal.':
      'A non-root vertex is critical when a child cannot reach a strict ancestor without it. A search root is critical only when it has multiple DFS children.',
    tags:'Tarjan low link discovery DFS connectivity network cuts '+(bridges?'critical edges':'cut vertex'),
    fields:[edges('AB BC CA CD DE EF FD DG')],examples:cutExamples,
    code:['start DFS at each unseen vertex','  seen[v] ← low[v] ← next time','  back edge: low[v] ← min(low[v], seen[u])',
      bridges?'  after child u: merge low, test low[u] > seen[v]':'  merge low, test low[u] ≥ seen[v] for non-root',
      bridges?'  return low[v]':'  for a root: test child count > 1',bridges?'return all bridges':'return all cut vertices'],
    run:input=>cuts(input,bridges)}
}

function gridLesson(mode,id,name,summary,why){
  const fifo=mode==='bfs',astar=mode==='astar'
  return {...paths,id,name,level:fifo?'Beginner':'Intermediate',time:fifo?'O(V + E)':'O(V² + E)',space:'O(V)',
    draw:drawGrid,summary,why,tags:'grid maze shortest path frontier routing navigation '+(fifo?'breadth first BFS':astar?'A* heuristic Manhattan':'greedy heuristic'),
    legend:[['Current',c.purple],['Waiting',c.blue],['Explored','#a1d9c8'],['Route',c.teal],['Wall','#354560']],
    fields:[field('grid','Grid rows','S..#..../.#.#.##./.#...#../.###.#G./.....#../.##.....',
      'Separate rows with /. Use S for start, G for goal, # for a wall and . for open space. 3–9 rows of 3–12 cells.')],
    examples:[example('Open field',{grid:'S....../......./......./......G'}),example('No route',{grid:'S..#../...#../...#.G'}),
      example('Greedy detour',{grid:'S..#...#/#..#..../...#..../..#...#./....##.G'})],
    code:['put S in open with cost 0',fifo?'take the oldest cell from open':astar?'take minimum g + Manhattan to G':'take minimum Manhattan to G',
      'if current = G: reconstruct the route','improve open neighbors, then repeat','return route through parent links','if open empties: no route'],
    run:input=>grid(input,mode)}
}

export const algorithms=[
  {...graph,id:'graph-bfs',name:'Breadth-first search',level:'Beginner',tags:'BFS graph traversal queue shortest unweighted',
    summary:'Expand one level at a time and record the shortest hop counts.',
    why:'A first-in, first-out queue visits vertices in order of distance from the start. First discovery gives the shortest path when each edge costs one.',
    fields:[edges(small),start],examples:connected,
    code:['enqueue start, mark seen','dequeue and visit the front vertex','  mark new neighbors and enqueue them','repeat until the queue is empty','return visit order and depths'],
    run:input=>traverse(input,false)},
  {...graph,id:'graph-dfs',name:'Depth-first search',level:'Beginner',tags:'DFS graph traversal recursion stack backtracking',
    summary:'Follow one branch deeply and backtrack when it ends.',
    why:'A stack remembers where to resume after each branch. This exploration order is useful for reachability, but a first visit can take a longer route than necessary.',
    fields:[edges(small),start],examples:connected,
    code:['call DFS(start)','  visit current vertex','  for each new neighbor: call DFS','  return to parent','return visit order and depths'],
    run:input=>traverse(input,true)},
  {...graph,id:'directed-cycle',name:'Directed cycle detection',tags:'DFS circular dependencies graph back edge',
    summary:'Spot an arrow that returns to the active recursion stack.',
    why:'An edge to an active ancestor closes a directed walk. Tracking finished vertices separately avoids false alarms when two branches share a dependency.',
    fields:[edges('AB BC CD DB CE EF',true)],examples:directedExamples,
    code:['start DFS from each new vertex','  mark active and push onto stack','  active neighbor: return cycle','  visit new neighbors, skip finished','  pop and mark finished','return acyclic'],run:directedCycle},
  {...graph,id:'bipartite-check',name:'Bipartite coloring',tags:'BFS graph two color odd cycle bipartition',
    summary:'Assign each endpoint of an edge to a different group.',
    why:'A connected component has a valid two-coloring exactly when it contains no odd cycle. Breadth-first search propagates one arbitrary starting choice through the component.',
    legend:[['Group 1',c.blue],['Group 2',c.teal],['Current',c.purple],['Inspect',c.orange]],
    fields:[edges('AB AC BD CD CE DF EF')],examples:[example('Odd cycle',{edges:'AB BC CD DE EA'}),example('Separate pairs',{edges:'AB CD EF G'})],
    code:['start BFS in each uncolored component','  put the start in group 1','  color each new neighbor oppositely','  same group on edge: return false','return true'],run:bipartite},
  {...graph,id:'topological-sort',name:'Topological sort',tags:'DAG directed acyclic graph Kahn dependencies ordering planning',
    summary:'Schedule tasks only when every prerequisite is complete.',
    why:'Kahn’s algorithm tracks how many unfinished dependencies point to each task. A queue of ready tasks gives a valid order or exposes a cycle when work remains blocked.',
    fields:[edges(dag,true)],examples:[example('Multiple starts',{edges:'AC BC BD CE DE'}),example('Blocked cycle',{edges:'AB BC CD DB DE'})],
    code:['queue all vertices with indegree 0','take a ready vertex, append to order','  decrement successors, queue new zeros','if any work remains: report cycle','return order'],run:topological},
  {...advanced,id:'strong-components',name:'Strongly connected components',tags:'SCC Kosaraju directed graph DFS transpose finish order',
    summary:'Reverse arrows between two depth-first passes to recover mutual reachability.',
    why:'The first pass puts a source component last in finish order. Starting there after reversal confines the next search to that component, and repeating partitions the graph.',
    space:'O(V + E)',fields:[edges('AB BC CA CD DE ED EF FG GF',true)],examples:directedExamples,
    code:['start a DFS forest','  explore unvisited outgoing neighbors','  append vertex on return','reverse arrows and scan finish order backward','  each new DFS assigns one group','return all groups'],run:components},
  cutLesson(true),cutLesson(false),
  {...graph,id:'union-find',name:'Union–find',time:'O((V + E) α(V))',tags:'DSU disjoint sets path compression weighted union connectivity',
    summary:'Join sets by size and compress the parent paths used to find them.',
    why:'Represent each component by a root. Linking smaller trees below larger ones and flattening lookup paths makes each operation almost constant on average, with α denoting the inverse Ackermann function.',
    fields:[edges('AB CD AC EF GH EG AE DH')],examples:connected,
    code:['make one set per vertex','for each pair: find both roots','  shorten paths to each root','  skip if the roots match','  attach smaller root to larger','find every representative and return sets'],
    run:input=>forest(input,false)},
  {...graph,id:'kruskal',name:'Kruskal’s spanning tree',time:'O(V + E log E)',space:'O(V + E)',tags:'MST minimum spanning forest weighted greedy union find DSU',
    summary:'Try the cheapest edges first and skip those that form a cycle.',
    why:'A disjoint-set structure identifies whether an edge joins two separate components. Sorting the edges dominates the work and yields a minimum spanning forest even on disconnected inputs.',
    fields:[weights],examples:spanning,
    code:['make singleton sets, sort by cost','for each edge: find endpoint roots','  compress paths to roots','  if already connected: skip','  join sets and keep the edge','return forest and total cost'],
    run:input=>forest(input,true)},
  {...graph,id:'prim',name:'Prim’s spanning tree',time:'O(V² + E)',tags:'MST minimum spanning forest weighted greedy cut',
    summary:'Grow a tree along its cheapest crossing edge.',
    why:'Every step chooses a lightest connection into the unfinished region. This version scans vertex costs directly and restarts in each disconnected component.',
    fields:[weights,start],examples:spanning,
    code:['key[start] ← 0, others ← ∞','include minimum key, restart if ∞','  inspect neighbors outside the tree','  keep each cheaper crossing edge','return forest and total cost'],
    run:input=>grow(input,true)},
  {...advanced,id:'edmonds-karp',name:'Maximum flow',time:'O(V E²)',space:'O(V + E)',tags:'Edmonds Karp Ford Fulkerson capacity network residual min cut routing',
    summary:'Push flow along short residual routes and certify the final minimum cut.',
    why:'Breadth-first search finds an augmenting route with the fewest steps. Backward residual edges let later routes undo an earlier choice. At termination a cut certifies that no larger flow is possible.',
    fields:[edges('AB:6 AC:4 BD:4 BE:2 CE:5 DE:2 DF:3 EF:6',true,'capacity 1–99'),field('start','Source','A'),field('goal','Sink','F')],
    examples:[example('Undo an earlier choice',{edges:'AB:1 AC:1 BD:1 BE:1 CD:1 DF:1 EF:1'}),example('No connection',{edges:'AB:3 BC:4 DF:2'})],
    code:['set each edge flow to 0','find a residual route with BFS','  amount ← smallest residual on route','  send forward or cancel backward, repeat','return flow and source-side cut'],run:maxFlow},
  {...paths,id:'dijkstra',name:'Dijkstra’s shortest path',time:'O(V² + E)',tags:'weighted graph routing nonnegative single source relaxation',
    summary:'Settle the closest remaining vertex and improve neighboring routes.',
    why:'A nonnegative detour cannot beat the smallest unsettled distance. This version scans the vertex table for that minimum and keeps parents to reconstruct the route.',
    fields:[weights,start,goal],examples:[example('Zero-cost edge',{edges:'AB:0 AC:5 BC:1 CF:4 AF:6'}),example('Unreachable',{edges:'AB:4 BC:3 EF:1'})],
    code:['distance[start] ← 0, others ← ∞','settle the nearest unsettled vertex','  try distance[v] + edge cost','  if shorter: update distance and parent','return distances and goal path'],
    run:input=>grow(input,false)},
  {...paths,id:'bellman-ford',name:'Bellman–Ford',level:'Advanced',time:'O(V E)',tags:'negative weights directed graph shortest path negative cycle',
    summary:'Repeat edge relaxations and identify distances with no finite minimum.',
    why:'A simple shortest path uses at most V − 1 edges. If a reachable edge can still improve a distance after that many passes, a negative cycle can drive some costs down forever.',
    fields:[edges('BC:3 CD:-2 DA:1 AB:4 AC:5 BD:4 DE:2 CE:3',true,'cost −99 to 99'),start],
    examples:[example('Negative cycle',{edges:'AB:1 BC:-3 CB:1 CD:2 AE:7'}),example('Unreachable cycle',{edges:'AB:2 BC:4 DE:-3 ED:1'})],
    code:['distance[start] ← 0, others ← ∞','repeat up to V − 1 passes','  relax each reachable directed edge','  stop if no distance changed','mark improvable targets and descendants','return distances with affected entries −∞'],run:bellman},
  {...paths,id:'floyd-warshall',name:'Floyd–Warshall',level:'Advanced',time:'O(V³)',space:'O(V²)',tags:'matrix all pairs shortest paths dynamic programming directed graph',
    summary:'Watch a distance matrix improve as more intermediate stops become available.',
    why:'For each possible stop k, a shortest route either skips k or combines a route into k with one out of k. The full matrix answers every pair query after cubic preprocessing.',
    fields:[edges('AB:3 AC:9 BC:2 BD:7 CD:1 DE:4 EA:6 EC:2',true,'cost 0–99, up to 7 vertices')],
    examples:[example('One way',{edges:'AB:1 BC:2 CD:3 DE:4'}),example('Direct or via',{edges:'AB:1 AC:7 BC:3 CA:2'})],
    code:['load edge costs, diagonal 0, others ∞','for each intermediate vertex k','  for each ordered pair i, j','    D[i,j] ← min(D[i,j], D[i,k] + D[k,j])','return matrix D'],run:floyd},
  gridLesson('astar','a-star','A* pathfinding','Balance actual cost with a lower bound on the remaining moves.',
    'On this four-way grid, Manhattan distance never overestimates the remaining steps. A* can focus toward the goal while preserving optimality. This example scans the open set for the lowest score.'),
  gridLesson('bfs','grid-bfs','Grid breadth-first search','Find a shortest route through walls using a growing wave of cells.',
    'Each cell is a vertex and every legal move costs one. A queue expands cells in increasing distance, so the first visit to the goal is optimal.'),
  gridLesson('greedy','greedy-best-first','Greedy best-first search','Head toward the goal using only its estimated distance.',
    'Greedy search scans for the smallest Manhattan distance without accounting for the path already taken. It can reach the goal quickly or follow a tempting but expensive detour.')
]
