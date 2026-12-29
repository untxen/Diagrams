import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,createTemplate,orient,searchTemplates,templateInfo} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {geometry,vector} from '../docs/src/draw.js'
import {validate} from '../docs/src/model.js'

const series=[
  ['checkout-saga','transactional-outbox','idempotent-consumer','queue-recovery'],
  ['requirements-traceability','gitops-delivery','canary-rollout','distributed-tracing'],
  ['live-streaming','encoder-failover']
]
const workflows=[...series.flat(),'event-sourcing','projection-rebuild','offline-sync','plugin-upgrade',
  'circuit-breaker','model-gateway','agent-evaluation','tool-approval']

test('workflow levels and engineering searches resolve to editable examples',()=>{
  for(const family of series)for(const [i,id] of family.entries()){
    const info=templateInfo(id)
    assert.equal(info.level,i+1)
    assert.deepEqual(info.levels.map(l=>l.id),family)
  }
  for(const [query,id] of [
    ['saga compensation','checkout-saga'],['outbox relay','transactional-outbox'],
    ['dead letter queue','queue-recovery'],['SDD traceability','requirements-traceability'],
    ['GitOps drift','gitops-delivery'],['feature flag rollback','canary-rollout'],
    ['live captions','live-streaming'],['event sourcing','event-sourcing'],
    ['offline conflict','offline-sync'],['plugin rollback','plugin-upgrade'],
    ['model gateway','model-gateway'],['coding agent evaluation','agent-evaluation']
  ])assert.ok(searchTemplates(query,'Workflows').some(t=>t.id===id),query)
})

test('workflow notes stay off the canvas and every connection belongs to a named walk',()=>{
  for(const id of workflows){
    const info=templateInfo(id),d=validate(createTemplate(id)),svg=vector(d)
    assert.equal(info.category,'Workflows')
    const paths=pathsFor(d)
    assert.ok(paths.length>=2,id)
    assert.deepEqual(paths.map(p=>[p.label,p.steps.map(s=>s.id).join(' ')]),info.paths,id)
    const visited=new Set(paths.flatMap(p=>p.steps)),covered=new Set(paths.flatMap(p=>p.edges))
    for(const n of d.model.nodes){
      assert.ok(n.notes?.length>=60,id+' / '+n.id)
      assert.ok(!svg.includes(n.notes),id+' / '+n.id)
      if(n.type!=='boundary')assert.ok(visited.has(n),id+' / '+n.id)
    }
    for(const e of d.model.edges){
      assert.ok(e.label.trim(),id+' / '+e.id)
      assert.ok(covered.has(e),id+' / '+e.id)
    }
  }
})

test('recovery paths enforce the worked examples’ ordering and stay attached to live arrows',()=>{
  const trace=(id,start,end)=>pathsFor(createTemplate(id)).find(p=>p.steps[0].id===start&&p.steps.at(-1).id===end).steps.map(n=>n.id)
  const cancel=trace('checkout-saga','order','failed')
  assert.ok(cancel.includes('release')&&!cancel.includes('capture'))
  const replay=trace('idempotent-consumer','saved','done')
  assert.ok(replay.includes('retry')&&replay.includes('seen')&&!replay.includes('ticket'))
  const retry=trace('encoder-failover','write','watch')
  assert.equal(retry.filter(s=>s==='write').length,2)
  assert.ok(retry.indexOf('advance')>retry.lastIndexOf('check'))
  const d=createTemplate('tool-approval')
  d.model.edges=d.model.edges.filter(e=>e.source!=='human'||e.target!=='grant')
  const remaining=pathsFor(d)
  assert.ok(remaining.some(p=>p.steps.at(-1).id==='preview'))
  assert.ok(!remaining.some(p=>p.steps.some(n=>n.id==='publish')))
})

const separate=(a,b)=>a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y
test('workflow groups enclose only their members in both reading directions',()=>{
  for(const id of workflows)for(const direction of ['LR','TB']){
    const d=orient(createTemplate(id),direction),boxes=geometry(d)
    for(const g of d.model.nodes.filter(n=>n.type==='boundary')){
      assert.ok(d.model.nodes.some(n=>n.parent===g.id),id+' / '+g.id)
      for(const n of d.model.nodes.filter(n=>n.id!==g.id&&n.parent!==g.id))
        assert.ok(separate(boxes.get(g.id),boxes.get(n.id)),[id,direction,g.id,n.id].join(' / '))
    }
  }
})

test('any single workflow node can stay pinned through rotation and arrangement',()=>{
  for(const id of workflows){
    const base=createTemplate(id)
    for(const n of base.model.nodes.filter(n=>n.type!=='boundary')){
      const d=structuredClone(base)
      const pin=d.view.placements.find(p=>p.id===n.id)
      pin.pinned=true
      const saved={...pin}
      arrange(orient(d,'TB'))
      assert.deepEqual(d.view.placements.find(p=>p.id===n.id),saved)
      const boxes=[...geometry(d).values()].filter(b=>b.type!=='boundary')
      for(const [i,b] of boxes.entries())for(const other of boxes.slice(i+1))
        assert.ok(separate(b,other),[id,n.id,b.id,other.id].join(' / '))
    }
  }
})
