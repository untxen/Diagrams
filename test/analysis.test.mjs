import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,impact,shortestPath} from '../docs/src/analysis.js'
import {edge,empty,layout,node,W} from '../docs/src/model.js'
import {height} from '../docs/src/draw.js'
import {createTemplate,templates} from '../docs/src/templates.js'

function diagram(ids,pairs){
  const d=empty()
  d.model.nodes=ids.map(id=>node('service',id,id))
  d.model.edges=pairs.map(([a,b],i)=>edge(a,b,'Via '+i,'data','e'+i))
  return layout(d)
}

test('directed paths minimize hops, preserve connection IDs and break ties in document order',()=>{
  const d=diagram(['a','b','c','d','e'],['ab','ac','ab','bd','de','ce','be','ba'])
  assert.deepEqual(shortestPath(d,'a','e'),{nodes:['a','b','e'],edges:['e0','e6']})
  assert.deepEqual(shortestPath(d,'b','b'),{nodes:['b'],edges:[]})
  assert.equal(shortestPath(d,'e','a'),null)
  d.model.edges.splice(0,1)
  assert.deepEqual(shortestPath(d,'a','e'),{nodes:['a','c','e'],edges:['e1','e5']})
  assert.deepEqual(shortestPath(d,'a','d'),{nodes:['a','b','d'],edges:['e2','e3']})
})

test('impact follows arrow direction and records each other module once at its closest distance',()=>{
  const d=diagram(['a','b','c','d','e','f'],['ab','bc','ca','bd','bd','dc','eb'])
  assert.deepEqual(impact(d,'b'),{
    upstream:[{id:'a',hops:1},{id:'e',hops:1},{id:'c',hops:2},{id:'d',hops:3}],
    downstream:[{id:'c',hops:1},{id:'d',hops:1},{id:'a',hops:2}]
  })
  assert.deepEqual(impact(d,'f'),{upstream:[],downstream:[]})
})

test('feedback groups separate cycles joined by a one-way bridge and combine intersecting cycles',()=>{
  const d=diagram(['a','b','c','d','e','f','g','h','i'],['ab','bc','ca','bd','db','de','ef','fg','gf','gh'])
  const {components,cycles,isolated}=analyze(d)
  assert.deepEqual(components,[['a','b','c','d','e','f','g','h'],['i']])
  assert.deepEqual(cycles,[['a','b','c','d'],['f','g']])
  assert.deepEqual(isolated,['i'])
})

test('notes and boundaries cannot be endpoints or isolated modules',()=>{
  const d=diagram(['a','b'],['ab'])
  d.model.nodes.push(node('boundary','A','scope'),node('note','B','note'))
  d.model.nodes[0].parent='scope'
  layout(d)
  for(const id of ['scope','note','e0','missing','constructor',null]){
    assert.throws(()=>shortestPath(d,'a',id),/module/)
    assert.throws(()=>shortestPath(d,id,'b'),/module/)
    assert.throws(()=>impact(d,id),/module/)
  }
  const report=analyze(d)
  assert.deepEqual(report.counts,{modules:2,connections:1,components:1,boundaries:1,notes:1})
  for(const field of ['isolated','cycles','duplicates','overlaps'])assert.deepEqual(report[field],[])
  const blank=analyze(empty())
  assert.equal(blank.counts.components,0)
  for(const v of Object.values(blank).filter(Array.isArray))assert.deepEqual(v,[])
})

test('duplicate names normalize Unicode, whitespace and case. A protocol can still lack a label',()=>{
  const d=diagram(['a','b','c','d'],['ab','bc','cd'])
  const labels=[' Café    API','CAFE\u0301 api','constructor','Constructor']
  d.model.nodes.forEach((n,i)=>n.label=labels[i])
  d.model.edges[0].label='   '
  d.model.edges[1].label=''
  d.model.edges[1].protocol='HTTPS'
  const {duplicates,unlabeled,suggestions}=analyze(d)
  assert.deepEqual(duplicates,[['a','b'],['c','d']])
  assert.deepEqual(unlabeled,['e0','e1'])
  assert.deepEqual(suggestions,[])
})

test('overlap groups use wrapped heights, include visible notes and ignore boxes that just touch',()=>{
  const d=diagram(['a','b','c','d'],[])
  d.model.nodes[0].detail='An extra line on this module increases its height.'
  d.model.nodes[1].type='note'
  const h=height(d.model.nodes[0])
  const xy=[[0,0],[0,h],[W-1,h],[2*W-1,h]]
  d.view.placements=xy.map(([x,y],i)=>({id:d.model.nodes[i].id,x,y,pinned:true}))
  assert.deepEqual(analyze(d).overlaps,[['b','c']])
  d.view.placements[1].y--
  assert.deepEqual(analyze(d).overlaps,[['a','b','c']])
})

test('C4 suggestions reflect the selected level and the fields on the live canvas',()=>{
  for(const kind of ['c4-context','c4-container','c4-component','c4-code']){
    const d=createTemplate(kind)
    assert.deepEqual(analyze(d).suggestions,[])
    const n=d.model.nodes.find(n=>n.parent||n.type==='system')
    n.detail=' '
    n.technology=''
    const tips=analyze(d).suggestions
    const codes=tips.map(t=>t.code)
    assert.ok(codes.includes(kind==='c4-code'?'members':'responsibility'))
    assert.equal(codes.includes('technology'),['c4-container','c4-component'].includes(kind))
    for(const tip of tips)assert.deepEqual(tip.ids,[n.id])
    for(const item of d.model.nodes)item.parent=''
    if(['c4-container','c4-component'].includes(kind))assert.ok(analyze(d).suggestions.some(t=>t.code==='boundary'))
    d.model.kind='architecture'
    assert.deepEqual(analyze(d).suggestions,[])
  }
})

test('queries on every reference diagram are serializable, read-only and use real arrows',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),snapshot=structuredClone(d)
    const report=analyze(d)
    assert.deepEqual(JSON.parse(JSON.stringify(report)),report)
    assert.deepEqual(report.overlaps,[],t.id)
    const source=d.model.edges[0].source
    const byId=new Map(d.model.edges.map(e=>[e.id,e]))
    for(const {id,hops} of impact(d,source).downstream){
      const {nodes,edges}=shortestPath(d,source,id)
      assert.equal(edges.length,hops,t.id)
      assert.equal(nodes.at(-1),id)
      for(const [i,key] of edges.entries()){
        assert.equal(byId.get(key).source,nodes[i])
        assert.equal(byId.get(key).target,nodes[i+1])
      }
    }
    assert.deepEqual(d,snapshot,t.id)
  }
})

test('a dense pile of modules stays one compact result at the document limits',()=>{
  const ids=Array.from({length:200},(_,i)=>'n'+i)
  const ring=ids.map((id,i)=>[id,ids[(i+1)%ids.length]])
  const d=diagram(ids,ring.concat(ring))
  for(const p of d.view.placements)p.x=p.y=0
  const report=analyze(d)
  for(const key of ['components','cycles','overlaps'])assert.deepEqual(report[key],[ids])
  assert.deepEqual(shortestPath(d,ids[0],ids.at(-1)).nodes,ids)
  assert.equal(impact(d,ids[0]).upstream.length,199)
})
