import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate} from '../docs/src/templates.js'
import {validate,edge,example} from '../docs/src/model.js'
import {saveWalk} from '../docs/src/walks.js'
import {pathsFor,missingNotes} from '../docs/src/explore.js'
import {fragment,insertOnEdge} from '../docs/src/editing.js'
import {routesFor,sequenceSource,animatedSVG} from '../docs/src/playback.js'
import {comparison} from '../docs/src/workspace.js'
import {parseSource,emitSource} from '../docs/src/interop.js'
import {parseData,editSpecification} from '../docs/src/transfer.js'

test('inserting a module preserves route order, existing positions, metadata and the original document',()=>{
  const d=createTemplate('youtube-storage')
  const original=structuredClone(d)
  const prior=pathsFor(d)[0],edge=prior.edges[2]
  const {document:next,selection:[id]}=insertOnEdge(d,edge.id,{type:'queue',label:'Ingest buffer',message:'Deliver'})
  const flow=pathsFor(next).find(p=>p.label===prior.label)
  assert.equal(flow.edges.length,prior.edges.length+1)
  assert.equal(flow.edges[2].id,edge.id)
  assert.equal(flow.edges[2].protocol,edge.protocol)
  assert.equal(flow.edges[2].target,id)
  assert.equal(flow.edges[3].source,id)
  assert.equal(flow.edges[3].target,edge.target)
  assert.equal(flow.edges[3].label,'Deliver')
  assert.deepEqual(next.view.placements.slice(0,-1),d.view.placements)
  assert.deepEqual(d,original)
  assert.throws(()=>insertOnEdge(d,edge.id,{type:'note',label:'x',message:''}))
})
test('old documents can fill missing starter notes without replacing blank or custom fields',()=>{
  const d=createTemplate('electron'),nodes=d.model.nodes.filter(n=>n.type!=='boundary')
  const note=nodes[0].notes
  delete nodes[0].notes
  nodes[1].notes=''
  nodes[2].notes='My edits'
  delete nodes[3].notes;nodes[3].label='Custom component'
  assert.deepEqual([...missingNotes(d)],[[nodes[0].id,note]])
  assert.equal(nodes[0].notes,undefined)
})

test('custom paths keep exact messages through cycles, clipboard selections, saved JSON and playback',()=>{
  const base=example('architecture')
  const e=base.model.edges[0]
  base.model.edges.push(edge(e.source,e.target,'Special request','command','special'),edge(e.target,e.source,'Receipt','event','reply'))
  const next=saveWalk(base,-1,'   Payment   ',['special','reply',e.id])
  assert.equal(base.view.walks,undefined)
  assert.deepEqual(comparison(base,next).settings,['guided paths'])
  const copy=parseData(JSON.stringify(next)).document
  const path=pathsFor(copy)[0]
  assert.equal(path.label,'Payment')
  assert.deepEqual(path.steps.map(n=>n.id),[e.source,e.target,e.source,e.target])
  assert.equal(routesFor(copy).find(p=>p.label==='Payment').edges[0].id,'special')
  assert.match(sequenceSource(copy,path),/Special request\n.*Receipt/)
  assert.equal(animatedSVG(copy,path).match(/<animateMotion/g).length,3)
  assert.equal(fragment(copy,[e.source]).view.walks,undefined)
  assert.deepEqual(fragment(copy,[e.source,e.target]).view.walks,copy.view.walks)
  assert.equal(saveWalk(copy,0,'Retry',['special']).view.walks[0].label,'Retry')
  assert.throws(()=>saveWalk(copy,-1,'payment',['special']),/different/)
  for(const ids of [['special','special'],['missing'],[],new Array(101).fill('special')])
    assert.throws(()=>saveWalk(base,-1,'New',ids))
})

test('custom paths survive ordinary spec edits and only invalidated paths disappear',()=>{
  const d=createTemplate('rag')
  const p=pathsFor(d)[0]
  assert.ok(p.edges.length>=2)
  assert.throws(()=>saveWalk(d,-1,p.label,[p.edges[0].id]),/different/)
  const saved=saveWalk(saveWalk(d,-1,'First',[p.edges[0].id]),-1,'Second',[p.edges[1].id])
  const text=emitSource('markdown',saved,{preview:false}).text
  assert.ok(!text.includes('\x60\x60\x60mermaid'))
  const parsed=parseSource('markdown',text).document
  assert.deepEqual(editSpecification(saved,parsed).next.view.walks,saved.view.walks)
  parsed.model.edges=parsed.model.edges.filter(e=>e.id!==p.edges[0].id)
  const updated=editSpecification(saved,parsed).next
  assert.deepEqual(updated.view.walks,[saved.view.walks[1]])
  assert.equal(saved.view.walks.length,2)
  assert.throws(()=>validate({...saved,view:{...saved.view,walks:[null]}}))
})
