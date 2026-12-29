import test from 'node:test'
import assert from 'node:assert/strict'
import {addRetrieval} from '../docs/src/retrieval.js'
import {createTemplate,lookup,orient,searchTemplates} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {geometry} from '../docs/src/draw.js'

const ids=[]
const series=addRetrieval(id=>ids.push(id))
const item=(id,node)=>createTemplate(id).model.nodes.find(n=>n.id===node)
test('retrieval and infrastructure examples are discoverable and link to their level families',()=>{
  assert.equal(new Set(ids).size,15)
  for(const family of series){
    const expected=family.map(([id,name])=>({id,name}))
    for(const [id] of family)assert.deepEqual(lookup(id).levels,expected)
  }
  for(const id of ['pgvector','qdrant','milvus','pinecone','weaviate']){
    assert.ok(searchTemplates(id,'Retrieval').some(t=>t.id===id))
    assert.ok(lookup(id).sources.length)
  }
  assert.ok(searchTemplates('GPU rack','Infrastructure').some(t=>t.id==='inference-rack'))
  assert.equal(lookup('rag').levels[0].id,'rag')
})
test('each example explains every node, covers every wire and keeps boundaries distinct in both orientations',()=>{
  for(const id of ids){
    const d=createTemplate(id),paths=pathsFor(d)
    assert.ok(paths.length>=2,id)
    assert.equal(new Set(paths.flatMap(p=>p.edges.map(e=>e.id))).size,d.model.edges.length,id)
    for(const n of d.model.nodes)assert.ok(n.notes?.trim(),id+' '+n.id)
    for(const direction of ['LR','TB']){
      const boxes=geometry(orient(d,direction))
      for(const group of d.model.nodes.filter(n=>n.type==='boundary')){
        const a=boxes.get(group.id)
        for(const n of d.model.nodes.filter(n=>n.id!==group.id&&n.parent!==group.id)){
          const b=boxes.get(n.id)
          assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,id+' '+direction+' '+group.id+' '+n.id)
        }
      }
    }
  }
})
test('reciprocal rank fusion uses the displayed text and vector lists',()=>{
  const scores=new Map()
  for(const name of ['words','dense']){
    const order=item('rag-hybrid',name).detail.split(', ')
    order.forEach((id,i)=>scores.set(id,(scores.get(id)||0)+1/(61+i)))
  }
  const ranked=[...scores].sort((a,b)=>b[1]-a[1])
  assert.equal(item('rag-hybrid','results').detail,ranked.map(([id])=>id).join(', '))
  for(const [,score] of ranked)assert.ok(item('rag-hybrid','scores').notes.includes(score.toFixed(5)))
})
test('the same vector fixture explains exact search, graph traversal and a missed IVF neighbor',()=>{
  const distances={}
  for(const name of ['abc','def']){
    const text=item('vector-db',name).detail
    for(const [,id,x,y] of text.matchAll(/([A-F]) \((\d+),(\d+)\)/g)){
      const distance=(x-4)**2+(y-3)**2
      distances[id]=distance
      assert.ok(item('vector-db','d'+name).detail.includes(id+' = '+distance))
      assert.equal(item('hnsw',id.toLowerCase()).detail,'Distance² = '+distance)
    }
  }
  const sorted=Object.keys(distances).sort((a,b)=>distances[a]-distances[b])
  assert.deepEqual(sorted,['C','D','E','B','F','A'])
  assert.equal(item('ivf','merge').detail,sorted.join(', '))
  assert.match(item('ivf','fast').detail,/1\/2/)
  assert.equal(item('pgvector','baseline').detail,sorted.slice(0,2).join(' and '))
})
test('the two rack routes use different network equipment and serving replicas',()=>{
  for(const id of ['server-rack','inference-rack'])assert.deepEqual(lookup(id).sources,[])
  const [a,b]=pathsFor(createTemplate('server-rack')).map(p=>p.steps.map(n=>n.id))
  assert.deepEqual(a.filter(id=>b.includes(id)),['compute'])
  const [first,second]=pathsFor(createTemplate('inference-rack'))
  assert.equal(first.steps.find(n=>n.type==='device').id,'gpu0')
  assert.equal(second.steps.find(n=>n.type==='device').id,'gpu1')
})
