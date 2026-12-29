// The notebook is kept separate from diagrams, model requests and shared sessions.
import {uid,check,empty,node,edge,separate,validate,types,links} from './model.js?v=0.6.0'
import {zip,readZip} from './delivery-zip.js?v=0.6.0'

export const format='diagrams.second-brain/v1'
export const standard=['Inbox','Projects','Areas','Resources','Daily','Archive']
export const key=value=>String(value).normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
export const sourceId=r=>r.kind+':'+r.id+(r.node?':'+r.node:'')+(r.run?':'+r.run:'')
export const blank=()=>({format,version:0,books:[...standard],notes:[]})
export const maxBody=120000
const clean=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)
const validName=(s,n=120)=>clean(s,n)&&s===s.trim()&&s!==''&&!/[\[\]|\r\n\t]/.test(s)
const safeId=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(s)
const date=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const titleFor=s=>String(s||'').replace(/[\[\]|\r\n\t]/g,' ').replace(/\s+/g,' ').slice(0,120).trim()||'Untitled note'
export function unique(name,used) {
  const title=titleFor(name)
  let next=title
  for(let n=2;used.has(key(next));n++)next=title.slice(0,108).trimEnd()+' ('+n+')'
  return next
}
export function makeNote(vault,{title='Untitled note',body='',book='Inbox',sources=[],star=false}={},time=Date.now()) {
  const used=new Set(vault.notes.map(n=>key(n.title)))
  return {id:uid('p'),title:unique(title,used),body,book,sources,star,created:time,updated:time,deleted:0}
}
export function validSource(r) {
  if(!r||!['diagram','algorithm','template'].includes(r.kind)||!safeId(r.id)||!clean(r.title,240)||!r.title.trim())return false
  if(r.node!==undefined&&(r.kind!=='diagram'||!safeId(r.node)))return false
  if(r.run!==undefined){
    if(r.kind!=='algorithm'||!clean(r.run,20000)||!r.run.startsWith('?')||/[\r\n]/.test(r.run))return false
    const params=new URLSearchParams(r.run.split('#')[0])
    if(params.get('algorithm')!==r.id||[...params.keys()].some(k=>!['algorithm','compare','step'].includes(k)))return false
  }
  return Object.keys(r).every(k=>['kind','title','id','node','run'].includes(k))
}
export function validateVault(data) {
  check(data?.format===format&&Number.isSafeInteger(data.version)&&data.version>=0&&Array.isArray(data.books)&&Array.isArray(data.notes),'Use a Second Brain backup created by Diagrams.')
  check(Object.keys(data).every(k=>['format','version','books','notes'].includes(k)),'Unsupported backup metadata.')
  check(data.books.length<=150&&data.books.every(s=>validName(s,48))&&standard.every(s=>data.books.includes(s))&&new Set(data.books.map(key)).size===data.books.length,'Check the notebook names.')
  check(data.notes.length<=5000,'This collection supports up to 5,000 notes.')
  const names=new Set(),ids=new Set()
  for(const n of data.notes) {
    check(n&&safeId(n.id)&&!ids.has(n.id),'Missing or duplicate note ID.')
    check(validName(n.title)&&!names.has(key(n.title)),'Use a unique note title of 1–120 characters without brackets or vertical bars.')
    check(data.books.includes(n.book)&&typeof n.star==='boolean'&&date(n.created)&&date(n.updated)&&date(n.deleted),'Invalid note details.')
    check(clean(n.body,maxBody),'A note can contain up to 120,000 characters of text.')
    check(Array.isArray(n.sources)&&n.sources.length<=100&&n.sources.every(validSource)&&new Set(n.sources.map(sourceId)).size===n.sources.length,'Check the attached links. Use up to 100 different sources per note.')
    check(Object.keys(n).every(k=>['id','title','book','body','star','sources','created','updated','deleted'].includes(k)),'Unsupported note metadata.')
    names.add(key(n.title));ids.add(n.id)
  }
  return data
}

const wiki=/\[\[([^\[\]|\n\r]{1,120})(?:\|([^\]\n\r]{1,160}))?\]\]/gu
const inline=/\x60[^\x60\n]*\x60/g
const tagPattern=/(?:^|[\s(])#([\p{L}\p{N}_][\p{L}\p{N}_/-]{0,59})/gu
export const taskPattern=/^(\s*[-*]\s+\[)([ xX])(\]\s+)(.*)$/
export function lines(body) {
  let fence=false
  return body.split('\n').map((raw,i)=>{
    const marker=/^\s*\x60\x60\x60/.test(raw)
    if(marker)fence=!fence
    return {raw,i,code:fence||marker,marker}
  })
}
function mapLinks(body,fn) {
  return lines(body).map(({raw,code})=>code?raw:raw.replace(/\x60[^\x60\n]*\x60|\[\[([^\[\]|\n\r]{1,120})(?:\|([^\]\n\r]{1,160}))?\]\]/gu,
    (match,title,label)=>title?fn(match,title.trim(),label):match)).join('\n')
}
export function scan(body) {
  const links=new Map(),tags=new Set(),tasks=[]
  for(const {raw,i,code} of lines(body)) {
    if(code)continue
    const text=raw.replace(inline,' ')
    const m=taskPattern.exec(raw)
    if(m)tasks.push({line:i,done:m[2]!==' ',text:m[4]})
    for(const [,title] of text.matchAll(wiki))if(title.trim())links.set(key(title),title.trim())
    for(const [,name] of text.replace(wiki,' ').matchAll(tagPattern))tags.add(key(name))
  }
  return {links,tags,tasks}
}
export function toggleTask(note,i,now=Date.now()) {
  const row=lines(note.body)[i]
  check(row&&!row.code&&taskPattern.test(row.raw),'The task changed. Open the note again.')
  const content=note.body.split('\n')
  content[i]=content[i].replace(taskPattern,(_,a,b,c,d)=>a+(b===' '?'x':' ')+c+d)
  note.body=content.join('\n')
  note.updated=now
}
export function rename(vault,id,title,now=Date.now()) {
  const item=vault.notes.find(n=>n.id===id)
  title=title.trim()
  check(item&&validName(title),'Use a title of 1–120 characters without brackets or vertical bars.')
  check(!vault.notes.some(n=>n.id!==id&&key(n.title)===key(title)),'That title is already used, possibly in Trash.')
  if(item.title===title)return
  const old=key(item.title)
  const updates=vault.notes.map(n=>mapLinks(n.body,(match,name,label)=>
    key(name)===old?'[['+title+(label?'|'+label:'')+']]':match))
  check(updates.every(body=>body.length<=maxBody),'Renaming would make a linked note too long.')
  item.title=title;item.updated=now
  vault.notes.forEach((n,i)=>{if(updates[i]!==n.body){n.body=updates[i];n.updated=now}})
}

export function indexVault(vault) {
  const active=vault.notes.filter(n=>!n.deleted).sort((a,b)=>b.updated-a.updated||a.title.localeCompare(b.title))
  const id=new Map(vault.notes.map(n=>[n.id,n]))
  const name=new Map(active.map(n=>[key(n.title),n]))
  const details=new Map(),backlinks=new Map(),missing=new Map(),tags=new Map(),resources=new Map(),tasks=[]
  const append=(map,k,n)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(n)}
  for(const note of active){
    const meta=scan(note.body)
    details.set(note.id,meta)
    for(const [k,title] of meta.links){
      if(!name.has(k)){
        if(!missing.has(k))missing.set(k,{title,mentions:[]})
        missing.get(k).mentions.push(note)
      }else if(name.get(k)!==note)append(backlinks,name.get(k).id,note)
    }
    for(const t of meta.tags)append(tags,t,note)
    for(const r of note.sources)append(resources,sourceId(r),note)
    for(const t of meta.tasks)tasks.push({...t,id:note.id})
  }
  return {active,id,name,details,backlinks,tags,resources,tasks,missing}
}
export function findNotes(index,query='',pool=index.active) {
  const queryKey=key(query),terms=queryKey.split(' ').filter(Boolean)
  if(!terms.length)return pool.slice()
  const match=n=>{
    const meta=index.details.get(n.id)
    const hay=key([n.title,n.book,n.body,...n.sources.map(s=>s.title)].join(' '))
    return terms.every(t=>t.startsWith('#')?meta?.tags.has(t.slice(1)):
      t.startsWith('in:')?key(n.book).includes(t.slice(3)):
      t==='is:unlinked'?!meta?.links.size&&!index.backlinks.has(n.id)&&!n.sources.length:
      t==='is:missing'?[...meta.links.keys()].some(k=>index.missing.has(k)):
      t==='is:starred'?n.star:t==='is:task'?meta?.tasks.some(x=>!x.done):hay.includes(t))
  }
  return pool.filter(match).sort((a,b)=>Number(key(b.title).includes(queryKey))-Number(key(a.title).includes(queryKey)))
}
export function related(index,note) {
  const own=index.details.get(note.id)
  const excluded=new Set([note,...index.backlinks.get(note.id)||[]])
  for(const k of own.links.keys())excluded.add(index.name.get(k))
  return index.active.filter(n=>!excluded.has(n)).map(n=>{
    const meta=index.details.get(n.id)
    const tags=[...meta.tags].filter(t=>own.tags.has(t))
    const shared=n.sources.some(s=>note.sources.some(r=>sourceId(r)===sourceId(s)))
    const mention=key(n.body).includes(key(note.title))||key(note.body).includes(key(n.title))
    return {note:n,score:tags.length+Number(shared)*2+Number(mention)*3,reason:mention?'Title mentioned':shared?'Shared reference':tags.map(t=>'#'+t).join(' ')}
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,5)
}

export function makeGraph(index,notes=index.active,{center='',includeSources=true,limit=110}={}) {
  const vertices=new Map(),edges=[],seen=new Set()
  let truncated=false
  function add(v){
    if(vertices.has(v.id))return true
    if(vertices.size>=limit){truncated=true;return false}
    vertices.set(v.id,v)
    return true
  }
  function connect(a,b) {
    const pair=a+'|'+b
    if(a===b||seen.has(pair)||!vertices.has(a)||!vertices.has(b))return
    if(edges.length>=390){truncated=true;return}
    seen.add(pair)
    edges.push({from:a,to:b})
  }
  let pool=notes
  if(center&&index.details.has(center)) {
    const focus=index.id.get(center), direct=[...index.details.get(center).links.keys()].map(k=>index.name.get(k))
    const neighbors=focus.sources.flatMap(s=>index.resources.get(sourceId(s))||[])
    pool=[...new Set([focus,...direct,...index.backlinks.get(center)||[],...neighbors].filter(Boolean))]
  }
  for(const note of pool)add({id:note.id,title:note.title,kind:'note',book:note.book,star:note.star})
  for(const n of pool) {
    if(!vertices.has(n.id))continue
    for(const [k,title] of index.details.get(n.id).links){
      const dest=index.name.get(k)
      if(dest)connect(n.id,dest.id)
      else if(add({id:'missing:'+k,title,kind:'missing'}))connect(n.id,'missing:'+k)
    }
    if(includeSources)for(const r of n.sources){
      const id=sourceId(r)
      if(add({id,title:r.title,kind:r.kind,source:r}))connect(n.id,id)
    }
  }
  return {nodes:[...vertices.values()],edges,truncated}
}

// Only the labels and links explicitly shown in the graph are copied to a
// new canvas. Private bodies, run inputs and the source notebooks stay out.
export function graphDiagram(graph,positions=new Map()) {
  check(graph.nodes.length,'Create a note first.')
  const doc=empty('Knowledge map')
  const ids=new Map()
  for(const [i,v] of graph.nodes.entries()) {
    const p=positions.get(v.id)||{x:(i%6)*240,y:Math.floor(i/6)*180}
    const n=node(({note:'component',missing:'external',diagram:'system',algorithm:'service',template:'system'})[v.kind],v.title.slice(0,80))
    n.technology=({note:'Note',missing:'Unwritten note',algorithm:'Algorithm',diagram:'Diagram',template:'Template'})[v.kind]
    ids.set(v.id,n.id)
    doc.model.nodes.push(n)
    doc.view.placements.push({id:n.id,x:Math.round(p.x*1.65),y:Math.round(p.y*1.65),pinned:false})
  }
  for(const {from,to} of graph.edges)doc.model.edges.push(edge(ids.get(from),ids.get(to),'','uses'))
  separate(doc)
  return validate(doc)
}

export function markdown(note) {
  const sources=note.sources.map(r=>{
    const location=r.kind==='algorithm'?'algorithms.html'+(r.run||'?algorithm='+r.id):
      r.kind==='template'?'?template='+r.id:'Diagram '+r.id+(r.node?' · node '+r.node:'')
    return '- '+r.title+' — '+location
  })
  return '# '+note.title+'\n\n'+note.body+(sources.length?'\n\n## Attached references\n\n'+sources.join('\n'):'')+'\n'
}
const filename=s=>s.replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').replace(/^\.+|[. ]+$/g,'')||'Note'
export function backup(vault) {
  const files=new Map([['second-brain.json',JSON.stringify(validateVault(vault))]])
  const used=new Set()
  for(const n of vault.notes) {
    if(n.deleted)continue
    const name=unique(filename(n.title),used)
    used.add(key(name))
    files.set('Notes/'+filename(n.book)+'/'+name+'.md',markdown(n))
  }
  const blob=zip(files)
  check(blob.size<32*1024*1024,'The Markdown archive is too large. Download the JSON backup instead.')
  return blob
}
export function importedVault(buffer,isZip) {
  const data=isZip?readZip(buffer).get('second-brain.json'):new TextDecoder('utf-8',{fatal:true}).decode(buffer)
  check(data,'This archive does not contain a Second Brain backup.')
  return validateVault(JSON.parse(data))
}
export function importMarkdown(files,book='Inbox') {
  const temp=blank()
  if(!temp.books.includes(book))temp.books.push(book)
  for(const {name,text} of files){
    const value=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
    const h=/^#\s+([^\n]+)(?:\n|$)/.exec(value)
    const title=h?h[1]:name.replace(/\.(?:md|txt|markdown)$/i,'')
    const body=h?value.slice(h[0].length).replace(/^\n/,''):value
    temp.notes.push(makeNote(temp,{title,body,book}))
  }
  return validateVault(temp)
}
// Imports are additive. Resolve titles as a set before rewriting any link,
// so both sides of a cycle point to the imported copies on a name clash.
export function mergeVault(vault,incoming) {
  validateVault(vault);validateVault(incoming)
  const next=structuredClone(vault)
  const names=new Set(next.notes.map(n=>key(n.title)))
  const ids=new Map(next.notes.map(n=>[n.id,n]))
  const books=new Map(next.books.map(s=>[key(s),s]))
  const redirects=new Map(),added=[]
  for(const s of incoming.books)if(!books.has(key(s))){books.set(key(s),s);next.books.push(s)}
  for(const n of incoming.notes){
    const old=ids.get(n.id)
    if(old&&JSON.stringify(old)===JSON.stringify(n))continue
    const title=unique(n.title,names)
    names.add(key(title))
    redirects.set(key(n.title),title)
    const copy={...structuredClone(n),id:old?uid('p'):n.id,title,book:books.get(key(n.book))}
    ids.set(copy.id,copy)
    added.push(copy)
  }
  for(const copy of added) {
    copy.body=mapLinks(copy.body,(raw,name,label)=>{
      const title=redirects.get(key(name))
      return title&&key(title)!==key(name)?'[['+title+(label?'|'+label:'')+']]':raw
    })
    next.notes.push(copy)
  }
  return {vault:validateVault(next),added:added.length,skipped:incoming.notes.length-added.length}
}

export const outlines=[
  ['Blank note','Inbox',''],
  ['Project','Projects','## Outcome\n\n## Next actions\n- [ ] Define the first milestone\n\n## Decisions\n\n## Related notes\n'],
  ['Architecture decision','Projects','## Context\n\n## Options considered\n\n## Decision\n\n## Consequences\n\n- [ ] Review the trade-offs\n\n#architecture #decision'],
  ['Meeting','Areas','## Participants\n\n## Discussion\n\n## Decisions\n\n## Actions\n- [ ] Follow up\n\n#meeting'],
  ['Reading notes','Resources','## Source\n\n## In my own words\n\n## Connections\n\n## Questions\n\n#reading'],
  ['Daily note','Daily','## Focus\n- [ ] Choose one priority\n\n## Notes\n\n## End of day\n']
]
export function sampleVault() {
  const data=blank()
  const ref=(kind,id,title)=>({kind,id,title})
  for(const [title,book,body,sources=[]] of [
    ['Build a video platform','Projects','## A design to explore\nA creator uploads a video. A viewer wants it to play immediately, even on a slow connection. Follow [[Video processing]] to see how those needs fit together.\n\n## Next steps\n- [ ] Sketch a first upload path\n- [ ] Compare two approaches to [[Edge caching]]\n\n#video #architecture',[ref('template','youtube-storage','Video upload and storage')]],
    ['Video processing','Resources','The original goes to object storage. A queue hands work to encoders. Each encoder produces a different bitrate.\n\nThe player chooses a rendition using [[Adaptive streaming]].\n\n#video #storage'],
    ['Adaptive streaming','Resources','## Keep playback smooth\nA manifest lists segments at several bitrates. The player can switch at a segment boundary when throughput changes.\n\nCould [[Edge caching]] reduce startup time?\n\n#video #performance'],
    ['Edge caching','Areas','Popular video segments can live near the viewer. When the cache is full, [[Eviction policies]] decide which ones to remove.\n\n- [ ] Measure startup latency on a cold cache\n\n#performance #architecture'],
    ['Eviction policies','Resources','## Least recently used\nKeep frequently revisited entries near the front. Remove the least recently used entry when capacity runs out.\n\nTry this with the linked algorithm and revisit [[Build a video platform]].\n\n#performance #algorithms',[ref('algorithm','lru-cache','LRU cache')]]
  ])data.notes.push(makeNote(data,{title,book,body,sources,star:book==='Projects'}))
  return data
}

// Build a separate import for preview. Resolve duplicate node labels before
// writing the connections, including edges between identically named nodes.
export function diagramNotes(doc,selection=[],book='Resources'){
  validate(doc)
  const {nodes,edges,title}=doc.model
  const chosen=nodes.filter(n=>!selection.length||selection.includes(n.id))
  check(chosen.length,'Choose a diagram that contains at least one node.')
  const temp=blank(),byNode=new Map(),lookup=new Map(nodes.map(n=>[n.id,n]))
  if(!temp.books.includes(book))temp.books.push(book)
  for(const n of chosen){
    const ref={kind:'diagram',id:doc.id,node:n.id,title:n.label+' · '+title}
    const note=makeNote(temp,{title:n.label,book,sources:[ref]})
    temp.notes.push(note)
    byNode.set(n.id,note)
  }
  for(const n of chosen){
    const out=edges.filter(e=>e.source===n.id).map(e=>{
      const to=byNode.get(e.target)
      const name=to?'[['+to.title+']]':lookup.get(e.target).label
      return '- '+[name,e.label||links[e.type],e.protocol].filter(Boolean).join(' · ')
    })
    byNode.get(n.id).body=[
      [types[n.type],n.technology,title].filter(Boolean).join(' · '),
      n.detail,n.notes,out.length?'## Outgoing connections\n'+out.join('\n'):'','#diagram'
    ].filter(Boolean).join('\n\n')
  }
  return validateVault(temp)
}

export function linkNotes(index,from,to,now=Date.now()){
  const a=index.id.get(from),b=index.id.get(to)
  check(a&&b&&a!==b&&!a.deleted&&!b.deleted,'Select two different active notes.')
  check(!scan(a.body).links.has(key(b.title)),'These notes are already linked in this direction.')
  const text=[a.body.trimEnd(),'[['+b.title+']]'].filter(Boolean).join('\n\n')
  check(text.length<=maxBody,'The note is too long to add this link.')
  check(scan(text).links.has(key(b.title)),'Close the code block at the end of the source note before adding a link.')
  a.body=text
  a.updated=now
}

// Keep independent edits in place. Only edits to the very same note need
// a second copy. A deleted or renamed note in the other tab should not
// reappear simply because this tab had an older copy of it.
export function reconcileVault(original,latest,local){
  validateVault(original);validateVault(latest);validateVault(local)
  const before=new Map(original.notes.map(n=>[n.id,JSON.stringify(n)]))
  const remote=new Map(latest.notes.map(n=>[n.id,JSON.stringify(n)]))
  const replace=new Set()
  const changed=local.notes.filter(n=>{
    const old=before.get(n.id),now=remote.get(n.id),value=JSON.stringify(n)
    if(value===old||value===now)return false
    if(old&&old===now)replace.add(n.id)
    return true
  })
  const kept=latest.notes.filter(n=>!replace.has(n.id))
  const result=mergeVault({...latest,notes:kept},{...local,notes:changed})
  return {...result,updated:replace.size,added:result.added-replace.size,skipped:local.notes.length-changed.length}
}
