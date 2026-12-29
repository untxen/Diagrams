import test from 'node:test'
import assert from 'node:assert/strict'
import {blank,dayKey,makeNote,validateVault,validSource,indexVault,related,scan,rename,toggleTask,findNotes,makeGraph,
  graphDiagram,diagramNotes,linkNotes,backup,markdown,importedVault,importMarkdown,mergeVault,reconcileVault,sampleVault,sourceId,maxBody} from '../docs/src/brain-model.js'
import {openStore,session} from '../docs/src/brain-store.js'
import {layout} from '../docs/src/brain-graph.js'
import {markdownView} from '../docs/src/brain-view.js'
import {empty,edge,node,validate} from '../docs/src/model.js'
import {createTemplate,lookup,templates} from '../docs/src/templates.js'
import {byId} from '../docs/src/algo-catalog.js'
import {readLink,shareLink} from '../docs/src/algo-player.js'
import {readZip,zip} from '../docs/src/delivery-zip.js'

const add=(v,title,body='',props={})=>{
  const n=makeNote(v,{title,body,...props})
  v.notes.push(n)
  return n
}
const bin=s=>new TextEncoder().encode(s).buffer
const source={kind:'diagram',title:'Ingest',id:'d1',node:'n2'}

test('daily pages use the local date. Titles resolve across case, whitespace and unicode normalization',()=>{
  const v=blank()
  assert.equal(dayKey(new Date(2026,1,1,23,59)),'2026-02-01')
  const a=add(v,'Resumé'),b=add(v,'Other','[[RESUME\u0301|here]] and [[Resumé]]')
  assert.equal(add(v,'RESUMÉ').title,'RESUMÉ (2)')
  assert.deepEqual(indexVault(v).backlinks.get(a.id),[b])
  assert.equal(add(v,' A   Page ').title,'A Page')
  assert.equal(add(v,'A page').title,'A page (2)')
  validateVault(v)
})

test('links, nested tags and task indexes ignore code and aliases',()=>{
  const body=['[[One|#alias]] #Пример #Math/Tree #math/tree (\x60#n\x60)','- [ ] Read [[one]]','* [X] Done',
    '\x60[[not a link]]\x60','\x60\x60\x60js','- [ ] [[code]] #ignored','\x60\x60\x60'].join('\n')
  const {links,tags,tasks}=scan(body)
  assert.deepEqual([...links.keys()],['one'])
  assert.deepEqual([...tags],['пример','math/tree'])
  assert.deepEqual(tasks.map(t=>[t.line,t.done]),[[1,false],[2,true]])
  const n=makeNote(blank(),{body})
  toggleTask(n,1,50)
  assert.equal(n.updated,50)
  assert.ok(scan(n.body).tasks.every(t=>t.done))
  toggleTask(n,1)
  assert.equal(n.body,body)
  assert.throws(()=>toggleTask(n,5))
})

test('rename rewrites incoming links and retains aliases, code and connections in Trash',()=>{
  const v=blank(),a=add(v,'A'),b=add(v,'B','[[a|alias]] [[A]] \x60[[A]]\x60'),trash=add(v,'C','[[A]]')
  trash.deleted=100
  assert.deepEqual(indexVault(v).backlinks.get(a.id),[b])
  rename(v,a.id,'Source store',42)
  assert.equal(b.body,'[[Source store|alias]] [[Source store]] \x60[[A]]\x60')
  assert.equal(trash.body,'[[Source store]]')
  assert.equal(b.updated,42)
  const prior=structuredClone(v)
  assert.throws(()=>rename(v,a.id,'c'))
  assert.deepEqual(v,prior)
  b.body='[[Source store]]'.padEnd(maxBody,'a')
  assert.throws(()=>rename(v,a.id,'A longer source name'))
  assert.equal(a.title,'Source store')
  assert.equal(b.body.length,maxBody)
})

test('combined search, tasks, suggestions and reference lookup omit deleted notes',()=>{
  const v=blank()
  const a=add(v,'Origin','- [ ] Test cache #video',{book:'Projects',star:true,sources:[source]})
  const b=add(v,'Player','origin #video'),c=add(v,'Viewer','',{sources:[source]})
  add(v,'Fetching','[[Origin]] #video')
  const old=add(v,'Previous','- [ ] origin #video')
  old.deleted=1
  const idx=indexVault(v)
  assert.deepEqual(findNotes(idx,'is:task #video is:starred IN:projeCTS Ingest'),[a])
  assert.deepEqual(related(idx,a).map(x=>x.note),[b,c])
  assert.equal(idx.resources.get(sourceId(source)).length,2)
  assert.equal(idx.tasks.length,1)
  toggleTask(a,0)
  assert.equal(findNotes(indexVault(v),'is:task').length,0)
})

test('graph links edit the source note and cannot duplicate links or disappear into a code block',()=>{
  const v=blank(),a=add(v,'First'),b=add(v,'Second')
  linkNotes(indexVault(v),a.id,b.id)
  assert.equal(a.body,'[[Second]]')
  assert.deepEqual(indexVault(v).backlinks.get(b.id),[a])
  assert.throws(()=>linkNotes(indexVault(v),a.id,b.id))
  assert.throws(()=>linkNotes(indexVault(v),a.id,a.id))
  b.body='\x60\x60\x60\nexample'
  assert.throws(()=>linkNotes(indexVault(v),b.id,a.id))
  b.deleted=1
  const graph=makeGraph(indexVault(v))
  assert.equal(graph.nodes.find(v=>v.kind==='missing').title,b.title)
  assert.equal(graph.edges.length,1)
})

test('diagram extraction preserves direction, repeated labels and node identity, including partial selections',()=>{
  const d=empty('Pipeline')
  const a=node('service','Upload'),b=node('store','Upload')
  a.notes='Implementation details'
  d.model.nodes.push(a,b)
  d.model.edges.push(edge(a.id,b.id,'Persist'))
  d.view.placements=[a,b].map(({id},i)=>({id,x:i*220,y:0,pinned:false}))
  const original=structuredClone(d)
  const v=diagramNotes(d,[],'New book')
  const [x,y]=v.notes
  assert.equal(y.title,'Upload (2)')
  assert.match(x.body,/Implementation details/)
  assert.match(x.body,/\[\[Upload \(2\)\]\] · Persist/)
  assert.deepEqual(indexVault(v).backlinks.get(y.id),[x])
  assert.equal(x.sources[0].node,a.id)
  assert.equal(y.sources[0].id,d.id)
  const some=diagramNotes(d,[a.id])
  assert.equal(some.notes.length,1)
  assert.equal(scan(some.notes[0].body).links.size,0)
  assert.match(some.notes[0].body,/Upload · Persist/)
  assert.deepEqual(d,original)
})

test('every template can become a collection with valid references to its original nodes',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),v=diagramNotes(d)
    assert.equal(v.notes.length,d.model.nodes.length,t.id)
    assert.deepEqual(v.notes.map(n=>n.sources[0].node),d.model.nodes.map(n=>n.id),t.id)
  }
})

test('example library references resolve, graph filters and focus produce closed subsets',()=>{
  const v=validateVault(sampleVault()),idx=indexVault(v)
  for(const r of v.notes.flatMap(n=>n.sources))assert.ok(r.kind==='template'?lookup(r.id):byId.has(r.id))
  const g=makeGraph(idx)
  assert.equal(g.nodes.length,7)
  assert.equal(g.edges.length,8)
  const focused=makeGraph(idx,[],{center:v.notes[0].id,includeSources:false})
  assert.equal(focused.nodes.length,4)
  assert.ok(focused.nodes.every(n=>n.kind==='note'))
  const limited=makeGraph(idx,idx.active,{limit:3})
  assert.ok(limited.truncated)
  assert.equal(limited.nodes.length,3)
  for(const graph of [g,limited,focused,makeGraph(idx,findNotes(idx,'#video'))]){
    assert.deepEqual(layout(graph),layout(graph))
    const d=validate(graphDiagram(graph,layout(graph)))
    assert.equal(d.model.nodes.length,graph.nodes.length)
    assert.equal(d.model.edges.length,graph.edges.length)
  }
})

test('graph diagram output contains labels without note bodies, saved algorithm values or private identifiers',()=>{
  const v=blank(),run='?algorithm=binary-search&step=2#input=private-example'
  const a=add(v,'Binary search','private-body\n[[Other]]',{sources:[{kind:'algorithm',title:'Try it',run,id:'binary-search'}]})
  add(v,'Other')
  const d=graphDiagram(makeGraph(indexVault(v)))
  assert.doesNotMatch(JSON.stringify(d),/private-|algorithm=/)
  assert.ok(!JSON.stringify(d).includes(a.id))
  assert.equal(d.model.nodes.length,3)
  assert.equal(d.model.edges.length,2)
})

test('lesson references retain both runs, custom values and the selected step',()=>{
  const u='https://example.test/algorithms.html?algorithm=quick-sort&compare=merge-sort&step=4#values=2%2C5%2C3'
  const {trace,second,index}=readLink(u,byId)
  const url=new URL(shareLink(u,trace,second,index))
  const src={kind:'algorithm',title:'Comparing sorts',id:trace.lesson.id,run:url.search+url.hash}
  assert.ok(validSource(src))
  const v=blank()
  add(v,'Comparison','',{sources:[src]})
  const run=importedVault(bin(JSON.stringify(v))).notes[0].sources[0].run
  assert.equal(run,src.run)
  assert.equal(readLink(new URL(run,u),byId).index,3)
  assert.ok(run.includes('compare=merge-sort'))
  assert.ok(run.includes('#values='))
})

test('backup validation rejects invalid metadata, malformed links, executable destinations and duplicate IDs',()=>{
  const v=blank(),a=add(v,'A')
  for(const r of [{...source,id:'../../'}, {...source,external:'x'}, {...source,kind:'template'},
    {kind:'algorithm',title:'Foo',id:'foo',run:'https://example.test/'},{kind:'algorithm',id:'x',title:'x',run:'?algorithm=z'},
    {kind:'algorithm',id:'x',title:'x',run:'?algorithm=x&target=https://example.test'}])assert.equal(validSource(r),false)
  for(const data of [{...v,extension:true},{...v,notes:[a,{...a,title:'B'}]},{...v,notes:[{...a,sources:[source,source]}]},
    {...v,notes:[{...a,body:'a'.repeat(maxBody+1)}]},{...v,notes:[{...a,title:'[[test]]'}]}])
    assert.throws(()=>importedVault(bin(JSON.stringify(data))))
})

test('Markdown renderer escapes markup, attributes and unsafe schemes without hiding safe links',()=>{
  const v=blank(),a=add(v,'Safety','## <img src=x>\n- [ ] "a" [[New" note]]\n[x](javascript:alert)\n[site](https://example.com)\n<script>bad</script>')
  const html=markdownView(a,indexVault(v))
  assert.doesNotMatch(html,/<img|<script|href="javascript:|aria-label=""a"/i)
  assert.match(html,/href="https:\/\/example.com"/)
  assert.match(html,/noopener noreferrer/)
  assert.match(html,/&lt;img/)
})

test('Markdown import reads the heading, handles BOM and CRLF, and rewrites colliding cycles on merge',()=>{
  const v=blank()
  add(v,'Input','existing')
  const incoming=importMarkdown([{name:'1.md',text:'\uFEFF# Input\r\n\r\n[[Second]]'},{name:'Second.txt',text:'[[input|See]] \x60[[Input]]\x60'}],'Study')
  const {vault,added}=mergeVault(v,incoming)
  assert.equal(added,2)
  assert.equal(v.notes.length,1)
  assert.equal(vault.notes[1].title,'Input (2)')
  assert.equal(vault.notes[1].body,'[[Second]]')
  assert.equal(vault.notes[2].body,'[[Input (2)|See]] \x60[[Input]]\x60')
  assert.equal(vault.notes[2].book,'Study')
  assert.equal(mergeVault(vault,structuredClone(vault)).added,0)
  assert.equal(incoming.notes[0].title,'Input')
})

test('ZIP and JSON round trip notes, custom books, sources and Trash. Markdown is for active notes',async()=>{
  const v=blank()
  v.books.push('Project/Docs')
  const a=add(v,'..//résumé','Text [[Second]]',{book:'Project/Docs',sources:[source]})
  add(v,'Second','secret').deleted=1
  const buf=await backup(v).arrayBuffer()
  const files=readZip(buf)
  assert.equal(files.size,2)
  assert.ok([...files.values()].includes(markdown(a)))
  assert.ok(![...files.keys()].some(s=>s.split('/').includes('..')))
  assert.deepEqual(importedVault(buf,true),v)
  assert.deepEqual(importedVault(bin(files.get('second-brain.json'))),v)
  const bad=await zip([['unrelated.md','Hello']]).arrayBuffer()
  assert.throws(()=>importedVault(bad,true))
  new Uint8Array(buf)[54]^=1
  assert.throws(()=>importedVault(buf,true))
})

test('practice is isolated and stale saves fail without discarding either version',async()=>{
  const store=await openStore(true),v=await store.read()
  add(v,'Decision','first')
  await store.write(v)
  const left=session(store,await store.read()),right=session(store,await store.read())
  left.data.notes[0].body='local'
  right.data.notes[0].body='other'
  left.dirty();right.dirty()
  await left.flush()
  await assert.rejects(right.flush(),{conflict:true})
  assert.ok(right.unsaved&&right.error.conflict)
  const {vault}=mergeVault(await store.read(),right.data)
  right.replace(vault)
  await right.flush()
  assert.deepEqual((await store.read()).notes.map(n=>n.body),['local','other'])
  assert.equal(right.unsaved,false)
  assert.equal((await (await openStore(true)).read()).notes.length,0)
})

test('edits made during an in-flight write are saved in order',async()=>{
  const v=blank(),n=add(v,'First'),saved=[]
  const store={async write(snapshot){saved.push([snapshot.version,snapshot.notes[0].body]);return snapshot.version+1}}
  const db=session(store,v)
  db.dirty()
  const pending=db.flush()
  n.body='second'
  db.dirty()
  await Promise.all([pending,db.flush()])
  assert.deepEqual(saved,[[0,''],[1,'second']])
  assert.equal(db.unsaved,false)
  assert.equal(db.data.version,2)
})

test('unwritten links collect mentions once per referring note and resolve automatically',()=>{
  const v=blank()
  const first=add(v,'A','[[Cache]] and [[cache|again]]'),second=add(v,'B','[[Cache]]'),lone=add(v,'C')
  const idx=indexVault(v)
  assert.deepEqual(idx.missing.get('cache').mentions,[first,second])
  assert.deepEqual(findNotes(idx,'is:unlinked'),[lone])
  assert.deepEqual(findNotes(idx,'is:missing'),[first,second])
  const page=add(v,'Cache')
  const after=indexVault(v)
  assert.equal(after.missing.size,0)
  assert.deepEqual(after.backlinks.get(page.id),[first,second])
})

test('cross-tab reconciliation keeps independent changes and never revives a stale unchanged copy',()=>{
  const base=blank()
  for(const name of ['Network','Storage','Processor','Discarded'])add(base,name)
  const local=structuredClone(base),remote=structuredClone(base)
  remote.notes[0].body='remote edit'
  local.notes[1].body='local edit'
  local.notes[2].body='my version'
  remote.notes[2].body='their version'
  remote.notes.pop()
  remote.version=3
  const {vault,updated,added}=reconcileVault(base,remote,local)
  assert.equal(updated,1)
  assert.equal(added,1)
  assert.equal(vault.version,3)
  assert.deepEqual(vault.notes.map(n=>n.body).sort(),['local edit','my version','remote edit','their version'])
  assert.equal(vault.notes.filter(n=>n.title==='Storage').length,1)
  assert.equal(vault.notes.find(n=>n.title==='Processor (2)').body,'my version')
})

test('a notebook replacement during a save inherits the new version',async()=>{
  const store=await openStore(true),v=await store.read()
  add(v,'Saved note')
  const db=session(store,v)
  db.dirty()
  const pending=db.flush()
  const next=structuredClone(v)
  next.books.push('Design')
  db.replace(next)
  await Promise.all([pending,db.flush()])
  assert.equal(db.base.version,2)
  assert.deepEqual((await store.read()).books,next.books)
})
