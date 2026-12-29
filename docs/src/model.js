// Canonical graph, independent from SVG, transport and model providers.
export const kinds = {ot:'Industrial',architecture:'Architecture',flow:'Flowchart','c4-context':'C4 · Context','c4-container':'C4 · Containers','c4-component':'C4 · Components','c4-code':'C4 · Code'}
export const types = {
  controller:'PLC', gateway:'Gateway', broker:'Broker', scada:'SCADA', twin:'Digital twin',
  device:'Device', client:'Client', service:'Service', store:'Database', bucket:'Object storage',
  queue:'Queue', person:'Person', system:'System', external:'External system', boundary:'Boundary',
  component:'Component',class:'Class',interface:'Interface',enum:'Enumeration',
  start:'Start', end:'End', step:'Process', decision:'Decision', note:'Note'
}
export const links = {flow:'Flow', uses:'Usage', data:'Data', event:'Event', command:'Command'}
export const W=184, H=94
export const themes={technical:'Technical',sketch:'Sketch',mono:'Monochrome',blueprint:'Blueprint',pastel:'Pastel'}
export const shapes={auto:'By node type',hexagon:'Hexagon',ellipse:'Ellipse',rectangle:'Rectangle',pill:'Capsule'}
export const routes={curve:'Curved',orthogonal:'Elbow',straight:'Direct'}
export function wrap(s,max){
  const out=[]
  let t=s.trim()
  while(t.length>max){
    const space=t.lastIndexOf(' ',max), i=space>max/2?space:max
    out.push(t.slice(0,i)); t=t.slice(i).trim()
  }
  return [...out,t]
}
export const details=n=>n.detail?wrap(n.detail,23):[]
export function height(n){
  const head=n.type==='person'?(n.technology&&n.technology!=='Person'?118:100):
    ({decision:114,store:108,bucket:108,twin:104,scada:100,queue:100})[n.type]||H
  const code=['class','interface','enum'].includes(n.type)
  return head+(wrap(n.label,18).length-1)*19+Math.max(0,details(n).length-(code?1:0))*16
}
export const uid=(prefix='n')=>prefix+crypto.randomUUID().slice(0,10)
export const node=(type,label,id=uid())=>({id,type,label,detail:'',technology:'',parent:''})
export const edge=(source,target,label='',type='data',id=uid('e'))=>({id,source,target,type,label,protocol:''})
export const empty=(title='Untitled',kind='architecture')=>({
  schemaVersion:'1.0',id:uid('d'),revision:0,model:{title,kind,nodes:[],edges:[]},
  view:{theme:'technical',direction:'LR',placements:[]}
})
export function check(condition,message='Invalid document') {if(!condition)throw Error(message)}
const ident=s=>typeof s==='string' && /^[a-z][a-z0-9_-]{0,47}$/.test(s)
const str=(s,max=140,min=0)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)
const shape=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(o,k))
const list=(x,n)=>Array.isArray(x)&&x.length<=n
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const match=(n,items)=>items.find(i=>i.id===n)
// A custom path is an ordered walk over specific connections. Keeping edge
// IDs distinguishes two messages sent between the same pair of modules.
function follows(walk,edges){
  let last
  for(const id of walk.edges){
    const edge=edges.get(id)
    if(!edge||last&&edge.source!==last)return false
    last=edge.target
  }
  return !!last
}
export function keepConnectedWalks(d){
  if(d.view.walks){
    const edges=new Map(d.model.edges.map(e=>[e.id,e]))
    const valid=d.view.walks.filter(w=>follows(w,edges))
    if(valid.length)d.view.walks=valid
    else delete d.view.walks
  }
  return d
}
export function validate(d,view=true){
  const tagged=d!=null&&Object.hasOwn(d,'templateId')
  check(shape(d,'schemaVersion id revision model view'+(tagged?' templateId':''))&&(!tagged||ident(d.templateId))&&d.schemaVersion==='1.0'&&ident(d.id)&&Number.isSafeInteger(d.revision)&&d.revision>=0,'Unsupported file or version')
  const m=d.model,v=d.view
  check(shape(m,'kind title nodes edges')&&str(m.title,100,1)&&has(kinds,m.kind),'Check the diagram title and type')
  check(list(m.nodes,200)&&list(m.edges,400),'A diagram can contain up to 200 nodes and 400 connections')
  check(shape(v,'theme direction placements'+(v&&Object.hasOwn(v,'routing')?' routing':'')+(v&&Object.hasOwn(v,'walks')?' walks':''))&&has(themes,v.theme)&&(!Object.hasOwn(v,'routing')||has(routes,v.routing))&&['LR','TB'].includes(v.direction),'Unsupported view')
  const all=[...m.nodes,...m.edges].map(n=>n?.id)
  check(all.every(ident)&&new Set(all).size===all.length,'Duplicate or invalid ID')
  for(const n of m.nodes){
    const annotated=n!=null&&Object.hasOwn(n,'notes')
    check(shape(n,'id type label detail technology parent'+(annotated?' notes':''))&&has(types,n.type)&&str(n.label,80,1)&&str(n.detail)&&str(n.technology),'Check the node details')
    if(annotated)check(typeof n.notes==='string'&&n.notes.length<=4000&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(n.notes),'Use up to 4,000 characters for node notes')
    check(n.parent===''||(n.type!=='boundary'&&match(n.parent,m.nodes)?.type==='boundary'),'Invalid group')
  }
  const seen=new Set()
  for(const e of m.edges){
    check(shape(e,'id source target type label protocol')&&has(links,e.type)&&str(e.label)&&str(e.protocol),'Invalid connection')
    check(e.source!==e.target&&[e.source,e.target].every(k=>m.nodes.some(n=>n.id===k&&!['boundary','note'].includes(n.type))),'Check both ends of the connection')
    const key=JSON.stringify([e.source,e.target,e.type,e.label,e.protocol])
    check(!seen.has(key),'This connection already exists');seen.add(key)
  }
  if(Object.hasOwn(v,'walks')){
    check(list(v.walks,24),'Save up to 24 paths on a diagram.')
    const edges=new Map(m.edges.map(e=>[e.id,e])),names=new Set()
    for(const w of v.walks){
      check(shape(w,'label edges')&&str(w.label,80,1)&&list(w.edges,100)&&w.edges.every(ident)&&follows(w,edges),'Each saved path needs a name and a connected sequence of 1–100 arrows.')
      const key=w.label.trim().toLowerCase()
      check(!names.has(key),'This path name is already in use.')
      names.add(key)
    }
  }
  if(view){
    const p=v.placements
    check(list(p,200)&&p.length===m.nodes.length&&new Set(p.map(n=>n.id)).size===p.length,'Missing node positions')
    for(const n of p)check(shape(n,'id x y pinned'+(n&&Object.hasOwn(n,'shape')?' shape':''))&&(!Object.hasOwn(n,'shape')||has(shapes,n.shape))&&match(n.id,m.nodes)&&typeof n.pinned==='boolean'&&[n.x,n.y].every(x=>Number.isInteger(x)&&Math.abs(x)<=100000),'Invalid position')
  }
  return d
}
export function free(placements,x=0,y=0){
  x=Math.round(x);y=Math.round(y)
  while(placements.some(p=>Math.abs(p.x-x)<W+24&&Math.abs(p.y-y)<H+28))y+=H+46
  return {x,y}
}
// Preserve authored positions, resolving collisions against fixed items first.
// Boundaries take their shape from their children and must not repel them.
export function separate(d,fixed=new Set()){
  const nodes=new Map(d.model.nodes.map(n=>[n.id,n]))
  const occupied=[],horizontal=d.view.direction==='LR'
  const locked=p=>p.pinned||fixed.has(p.id)
  const positions=d.view.placements.filter(p=>nodes.get(p.id)?.type!=='boundary')
  for(const p of positions.sort((a,b)=>Number(locked(b))-Number(locked(a)))){
    const h=height(nodes.get(p.id))
    const blocked=(x,y)=>occupied.some(q=>Math.abs(x-q.x)<W+12&&y+h+12>q.y&&q.y+q.h+12>y)
    if(!locked(p)&&blocked(p.x,p.y)){
      const coords=occupied.flatMap(q=>horizontal?[q.y+q.h+32,q.y-h-32]:[q.x+W+36,q.x-W-36])
      const axis=horizontal?'y':'x'
      const move=coords.sort((a,b)=>Math.abs(p[axis]-a)-Math.abs(p[axis]-b))
        .find(v=>Math.abs(v)<=100000&&!blocked(horizontal?p.x:v,horizontal?v:p.y))
      check(move!==undefined,'Move this group closer to the center of the canvas.')
      p[axis]=move
    }
    occupied.push({...p,h})
  }
  return validate(d)
}
export function rotateLayout(d,direction){
  check(['LR','TB'].includes(direction),'Unsupported layout direction')
  if(d.view.direction===direction)return d
  d.view.direction=direction
  d.view.placements=d.view.placements.map(p=>p.pinned?p:{...p,x:Math.round(p.y*352/248),y:Math.round(p.x*248/352)})
  return separate(d)
}
// Stable ranks even for cyclic graphs. Only newly added nodes are placed in incremental mode.
export function layout(d,incremental=false){
  validate(d,false)
  const {nodes,edges}=d.model, v=d.view, prev=v.placements
  const ids=nodes.map(n=>n.id)
  const rich=nodes.some(n=>n.detail||n.label.length>18)
  const column=rich?352:294, pitch=rich?242:160
  const col=new Map(ids.map(id=>[id,0])), pending=new Set(ids)
  while(pending.size){
    const roots=[...pending].filter(id=>!edges.some(e=>e.target===id&&pending.has(e.source)))
    if(!roots.length)roots.push(pending.values().next().value)
    for(const id of roots){
      pending.delete(id)
      for(const e of edges)if(e.source===id&&pending.has(e.target))col.set(e.target,Math.max(col.get(id)+1,col.get(e.target)))
    }
  }
  const result=prev.filter(p=>ids.includes(p.id)&&(p.pinned||incremental))
  const lr=v.direction==='LR'
  for(const id of ids){
    if(match(id,result))continue
    const c=col.get(id), group=ids.filter(k=>col.get(k)===c)
    const row=group.indexOf(id)-(group.length-1)/2
    let x=lr?c*column:row*260, y=lr?row*pitch:c*(pitch+24)
    if(incremental){
      const e=edges.find(e=>e.target===id&&match(e.source,result))
      if(e){const a=match(e.source,result);x=a.x+(lr?column:0); y=a.y+(lr?0:pitch+24)}
    }
    if(rich)while(result.some(p=>Math.abs(p.x-x)<W+24&&Math.abs(p.y-y)<205))y+=pitch
    const custom=match(id,prev)?.shape
    result.push({id,...free(result,x,y),pinned:false,...(custom?{shape:custom}:{})})
  }
  v.placements=result
  return separate(d,incremental?new Set(prev.map(p=>p.id)):new Set())
}
function update(items,put,remove){
  check(remove.every(id=>match(id,items)),'The item you want to delete no longer exists')
  const map=new Map(items.filter(n=>!remove.includes(n.id)).map(n=>[n.id,n]))
  for(const n of put)map.set(n.id,n)
  return [...map.values()]
}
export function propose(base,p,selection=[]){
  validate(base)
  check(shape(p,'outcome question title kind direction putNodes putEdges removeNodes removeEdges assumptions')&&['change','clarify'].includes(p.outcome)&&has(kinds,p.kind)&&['LR','TB'].includes(p.direction)&&str(p.question,240)&&str(p.title,100)&&list(p.assumptions,5)&&p.assumptions.every(s=>str(s,240)),'Unsupported response')
  check(list(p.putNodes,200)&&list(p.putEdges,400)&&list(p.removeNodes,200)&&list(p.removeEdges,400),'Proposal too large')
  const put=[...p.putNodes,...p.putEdges].map(n=>n.id),rm=[...p.removeNodes,...p.removeEdges],ops=[...put,...rm]
  check(ops.every(ident)&&ops.length===new Set(ops).size,'Conflicting operations')
  if(p.outcome==='clarify'){
    check(!ops.length&&!p.title&&!p.assumptions.length&&p.question.trim(),'Invalid clarification')
    return {question:p.question}
  }
  const next=structuredClone(base),m=next.model
  check(!p.question&&p.title.trim()&&(!m.nodes.length?p.putNodes.length>0:m.kind===p.kind),'Incompatible diagram type or title')
  if(selection.length){
    const prior=[...m.nodes,...m.edges].map(n=>n.id)
    check(selection.every(id=>prior.includes(id))&&m.title===p.title&&next.view.direction===p.direction,'Check the selection')
    const allowed=new Set([...selection,...put.filter(id=>!prior.includes(id))])
    check(ops.every(id=>allowed.has(id)),'This change affects items outside the selection')
    const reached=new Set(selection)
    for(const e of p.putEdges){
      const old=match(e.id,m.edges)
      check((allowed.has(e.source)||old?.source===e.source)&&(allowed.has(e.target)||old?.target===e.target),'The connection goes outside the selection')
    }
    for(const n of p.putNodes)check(!n.parent||allowed.has(n.parent)||match(n.id,m.nodes)?.parent===n.parent,'Group outside the selection')
    for(let i=0;i<=p.putNodes.length;i++)for(const e of p.putEdges)if(reached.has(e.source)||reached.has(e.target)){reached.add(e.source);reached.add(e.target)}
    check(p.putNodes.every(n=>reached.has(n.id)),'Connect new nodes to the selection')
  }
  // Older clients omit notes. The strict provider schema uses null for unchanged notes.
  m.nodes=update(m.nodes,p.putNodes.map(n=>{
    if(n.notes!=null)return n
    const {notes,...next}=n,old=match(n.id,m.nodes)
    if(old?.notes!==undefined)next.notes=old.notes
    return next
  }),p.removeNodes)
  m.edges=update(m.edges,p.putEdges,p.removeEdges)
  keepConnectedWalks(next)
  m.title=p.title;m.kind=p.kind
  const rotate=next.view.direction!==p.direction&&base.model.nodes.length
  if(!rotate)next.view.direction=p.direction
  layout(next,!!base.model.nodes.length)
  if(rotate)rotateLayout(next,p.direction)
  return {next,assumptions:p.assumptions}
}
export function changes(a,b){
  const before=[...a.model.nodes,...a.model.edges], after=[...b.model.nodes,...b.model.edges]
  const added=after.filter(n=>!match(n.id,before)),removed=before.filter(n=>!match(n.id,after))
  // Node and edge records contain only primitive values. JSON key order is irrelevant.
  const modified=after.filter(n=>{
    const old=match(n.id,before)
    return old&&(Object.keys(old).length!==Object.keys(n).length||Object.keys(n).some(k=>n[k]!==old[k]))
  })
  return {added,removed,modified}
}
export function example(kind='ot'){
  const d=empty(({ot:'Plant telemetry',flow:'Order validation',architecture:'Web platform','c4-context':'Order system','c4-container':'Order system containers'})[kind],kind)
  const add=(id,t,name,tech='',parent='')=>d.model.nodes.push({...node(t,name,id),technology:tech,parent})
  const wire=(a,b,name,t='data')=>d.model.edges.push(edge(a,b,name,t,'e'+d.model.edges.length))
  if(kind==='ot'){
    add('plc','controller','PLC','Control'); add('gw','gateway','Gateway','Edge')
    add('bus','broker','MQTT broker','Messaging'); add('scada','scada','SCADA','Monitoring');add('twin','twin','Digital twin','Simulation')
    wire('plc','gw','OPC UA');wire('gw','bus','MQTT','event');wire('bus','scada','MQTT','event');wire('bus','twin','MQTT','event')
  }else if(kind==='flow'){
    add('in','start','Order received');add('check','decision','In stock?');add('yes','end','Ship order');add('no','end','On hold')
    wire('in','check','','flow');wire('check','yes','Yes','flow');wire('check','no','No','flow')
  }else if(kind==='c4-context'){
    add('user','person','Customer');add('app','system','Orders');add('pay','external','Payment gateway')
    wire('user','app','Orders','uses');wire('app','pay','Charges','uses')
  }else{
    const c=kind==='c4-container'?'scope':''
    if(c)add(c,'boundary','Orders')
    add('user','person','Customer');add('web','client','Web app','React',c)
    add('api','service','Orders API','.NET',c);add('db','store','Orders','PostgreSQL',c)
    wire('user','web','Visits','uses');wire('web','api','HTTPS','uses');wire('api','db','SQL')
  }
  return layout(d)
}
function infer(s){
  if(/object stor(age|e)|blob stor(age|e)|\bbucket\b|\bs3\b/i.test(s))return 'bucket'
  const rules=[[/^plc\b/i,'controller'],[/gateway/i,'gateway'],[/mqtt|broker/i,'broker'],[/scada/i,'scada'],[/digital twin|twin/i,'twin'],[/sql|database|data store|historian|redis|^db$/i,'store'],[/queue/i,'queue'],[/client|app|web/i,'client'],[/person|user|customer/i,'person']]
  return rules.find(([r])=>r.test(s))?.[1]||'service'
}
// Deterministic shorthand, available without any assistant or network connection.
export function chain(source,title='New diagram'){
  check(typeof source==='string'&&source.length<=4000,'Text is too long')
  const d=empty(title), ids=new Map()
  for(const line of source.split(/[;\n]+/).filter(s=>s.trim())){
    const labels=line.split(/\s*(?:->|→)\s*/).map(s=>s.trim())
    check(labels.length>=2&&labels.every(Boolean),'Use arrows, such as Web → API → Database')
    let prev
    for(const name of labels){
      const k=name.toLowerCase()
      if(!ids.has(k)){
        const n=node(infer(name),name,'n'+ids.size)
        ids.set(k,n.id); d.model.nodes.push(n)
      }
      const id=ids.get(k)
      if(prev&&!d.model.edges.some(e=>e.source===prev&&e.target===id))d.model.edges.push(edge(prev,id,'','data','e'+d.model.edges.length))
      prev=id
    }
  }
  check(ids.size,'Enter a sequence')
  return layout(d)
}

// Extend a graph by reusing named nodes. Ambiguous labels require a selection.
export function extend(base,source,selection=[]){
  const fragment=chain(source),ids=new Map(),putNodes=[],putEdges=[]
  for(const n of fragment.model.nodes){
    let matches=base.model.nodes.filter(old=>old.label.toLowerCase()===n.label.toLowerCase())
    if(matches.length>1)matches=matches.filter(m=>selection.includes(m.id))
    check(matches.length<=1,'Select one matching node first')
    if(!matches.length){
      check(!base.model.nodes.some(o=>o.label.toLowerCase()===n.label.toLowerCase()),'Select one matching node first')
      const created={...n,id:uid()}
      putNodes.push(created);ids.set(n.id,created.id)
    }else ids.set(n.id,matches[0].id)
  }
  check(putNodes.length<ids.size,'Include a node from this diagram, using its exact name')
  for(const e of fragment.model.edges){
    const source=ids.get(e.source), target=ids.get(e.target)
    if(!base.model.edges.some(o=>o.source===source&&o.target===target))
      putEdges.push(edge(source,target,'',base.model.kind==='flow'?'flow':'data'))
  }
  check(putEdges.length,'These connections already exist')
  return propose(base,{outcome:'change',question:'',title:base.model.title,kind:base.model.kind,
    direction:base.view.direction,putNodes,putEdges,removeNodes:[],removeEdges:[],assumptions:[]},selection)
}
