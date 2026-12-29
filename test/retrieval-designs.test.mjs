import test from 'node:test'
import assert from 'node:assert/strict'
import {addRetrievalDesigns} from '../docs/src/retrieval-designs.js'
import {createTemplate,lookup,orient,searchTemplates} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {analyze,shortestPath} from '../docs/src/analysis.js'
import {geometry} from '../docs/src/draw.js'
import {emitSource,parseSource} from '../docs/src/interop.js'
import {editSpecification} from '../docs/src/transfer.js'

const families=addRetrievalDesigns(()=>{})
const ids=families.flat().map(([id])=>id)
const nodeMap=d=>Object.fromEntries(d.model.nodes.map(n=>[n.id,n]))
const pathIds=d=>pathsFor(d).map(p=>p.steps.map(n=>n.id))

test('the two linked Iris systems are discoverable from either end of each walkthrough',()=>{
  assert.deepEqual(families.map(f=>f.length),[4,4])
  assert.equal(new Set(ids).size,8)
  for(const rows of families){
    const levels=rows.map(([id,name])=>({id,name}))
    for(const [index,[id]] of rows.entries()){
      assert.equal(lookup(id).level,index+1)
      assert.deepEqual(lookup(id).levels,levels)
    }
  }
  for(const [query,id] of [['GraphRAG','graph-rag'],['vector shortlist','graph-rag-query'],
    ['ECMP','rack-fabric'],['out-of-band','rack-provisioning'],['election','rack-recovery']]){
    assert.ok(searchTemplates(query,lookup(id).category).some(t=>t.id===id),query)
  }
})

test('all Iris nodes have distinct notes and all edges play on named paths in either layout',()=>{
  const notes=new Set()
  for(const id of ids){
    const d=createTemplate(id)
    for(const n of d.model.nodes){
      assert.ok(n.notes?.trim()&&!notes.has(n.notes),id+' / '+n.id)
      notes.add(n.notes)
    }
    for(const direction of ['LR','TB']){
      orient(d,direction)
      const report=analyze(d)
      assert.equal(report.counts.components,1,id)
      assert.deepEqual(report.overlaps,[],id)
      assert.deepEqual(report.unlabeled,[],id)
      const paths=pathsFor(d)
      assert.ok(paths.length>=2,id)
      assert.equal(new Set(paths.map(p=>p.label)).size,paths.length)
      assert.deepEqual(new Set(paths.flatMap(p=>p.edges)),new Set(d.model.edges),id)
      const boxes=geometry(d)
      for(const group of d.model.nodes.filter(n=>n.type==='boundary')){
        const a=boxes.get(group.id)
        for(const n of d.model.nodes.filter(n=>n.id!==group.id&&n.parent!==group.id)){
          const b=boxes.get(n.id)
          assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,id+' '+direction+' '+group.id+' '+n.id)
        }
      }
    }
    const spec=emitSource('markdown',d,{includeNotes:true,preview:false})
    const parsed=parseSource('markdown',spec.text,{keepBlankNotes:true})
    assert.deepEqual(editSpecification(d,parsed.document).counts,{added:0,modified:0,removed:0})
  }
})

test('the graph supplies a directory citation absent from the vector shortlist',()=>{
  const query=createTemplate('graph-rag-query'),q=nodeMap(query)
  assert.ok(q.ann.detail.includes('D17')&&!q.ann.detail.includes('D21'))
  assert.match(q.queue.detail,/D17 §4/)
  assert.match(q.team.detail,/D21 §2/)
  assert.deepEqual(shortestPath(query,'seed','owner').nodes,['seed','queue','team','owner'])
  assert.deepEqual(shortestPath(query,'owner','context').nodes,['owner','join','context'])
  assert.deepEqual(shortestPath(query,'guide','context').nodes,['guide','join','context'])
  const build=nodeMap(createTemplate('graph-rag-build'))
  assert.ok(q.owner.detail.includes('D21 v8')&&build.manifest.detail.includes('D21 v8'))
  assert.ok(q.guide.detail.includes('D17 v3')&&build.manifest.detail.includes('D17 v3'))
  const answers=pathIds(createTemplate('graph-rag-grounding'))
  assert.ok(answers.filter(keys=>keys.at(-1)==='answer').every(keys=>keys.includes('gate')))
  assert.ok(answers.some(keys=>keys.includes('gate')&&keys.at(-1)==='fallback'))
  assert.ok(answers.some(keys=>keys.includes('fallback')&&keys.at(-1)==='refresh'))
})

test('every rack leaf has a route to both spines and no route needs the other spine',()=>{
  const fabric=createTemplate('rack-fabric'),paths=pathIds(fabric)
  for(const spine of ['s1','s2']){
    assert.ok(fabric.model.edges.some(e=>e.source==='leaf'&&e.target===spine))
    for(const dst of ['bc','cc']){
      assert.ok(paths.some(keys=>keys.includes('leaf')&&keys.includes(spine)&&keys.at(-1)===dst))
    }
    const degraded=structuredClone(fabric)
    degraded.model.edges=degraded.model.edges.filter(e=>e.target!==spine&&e.source!==spine)
    for(const dst of ['bc','cc'])assert.ok(shortestPath(degraded,'leader',dst))
  }
})

test('replication, hardware admission and recovery preserve separate decisions',()=>{
  const write=createTemplate('rack-cluster'),recovery=createTemplate('rack-recovery')
  for(const ack of ['ackb','ackc']){
    assert.deepEqual(shortestPath(write,ack,'receipt').nodes,[ack,'majority','apply','receipt'])
  }
  const provisioning=pathIds(createTemplate('rack-provisioning'))
  assert.ok(provisioning.some(ids=>ids.includes('switch')&&ids.includes('bmc')&&ids.includes('install')))
  assert.ok(provisioning.some(ids=>ids.includes('nic')&&ids.includes('peers')&&ids.at(-1)==='blocked'))
  assert.equal(nodeMap(write).receipt.detail,nodeMap(recovery).retry.detail)
  assert.deepEqual(shortestPath(recovery,'retry','receipt').nodes,['retry','router','result','receipt'])
  assert.deepEqual(shortestPath(recovery,'leader','promote').nodes,['leader','learner','copy','promote'])
  assert.deepEqual(shortestPath(recovery,'lost','pause').nodes,['lost','timer','vote','pause'])
})
