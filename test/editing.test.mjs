import test from 'node:test'
import assert from 'node:assert/strict'
import {fragment,paste,selectedNodes,group,ungroup,align,setPins} from '../docs/src/editing.js'
import {propose,validate,themes,routes,example,edge} from '../docs/src/model.js'
import {orient,createTemplate,arrange,templates} from '../docs/src/templates.js'
import {geometry,vector} from '../docs/src/draw.js'
import {patch} from './sample.mjs'

const overlaps=d=>{
  const boxes=[...geometry(d).values()].filter(n=>n.type!=='boundary')
  return boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y))
}
test('every template can rotate and arrange around each single pinned node',()=>{
  let total=0
  for(const t of templates){
    const base=createTemplate(t.id)
    for(const n of base.model.nodes.filter(n=>n.type!=='boundary')){
      const d=structuredClone(base)
      const pin=d.view.placements.find(p=>p.id===n.id)
      pin.pinned=true
      const keep={...pin}
      for(const move of [()=>orient(d,'TB'),()=>arrange(d),()=>orient(d,'LR')]){
        move()
        assert.deepEqual(d.view.placements.find(p=>p.id===n.id),keep)
        assert.ok(!overlaps(d),t.id+' '+n.id)
        total++
      }
    }
  }
  assert.ok(total>1000)
})
test('Copilot direction edits move existing nodes, obey pins and keep the original immutable',()=>{
  const base=example()
  base.view.placements[1].pinned=true
  const snapshot=structuredClone(base)
  const {next}=propose(base,{...patch,direction:'TB',putNodes:[],putEdges:[]})
  assert.deepEqual(base,snapshot)
  assert.equal(next.view.direction,'TB')
  assert.notDeepEqual(next.view.placements,base.view.placements)
  assert.deepEqual(next.view.placements[1],base.view.placements[1])
  assert.equal(overlaps(next),false)
})
test('a clipboard fragment preserves nested content, wires and notes after the original is gone',()=>{
  const d=example('c4-container')
  d.model.nodes.find(n=>n.id==='web').notes='Use an edge cache'
  const clip=fragment(d,['scope'])
  assert.equal(clip.model.edges.length,2)
  assert.equal(selectedNodes(d,['scope']).length,4)
  assert.equal(fragment(d,['web']).model.nodes[0].parent,'')
  assert.equal(fragment(d,['e0']).model.nodes.length,2)
  const dup=paste(d,clip)
  assert.equal(overlaps(dup.document),false)
  d.model.nodes=[]
  const {document,selection}=paste(example(),clip)
  const group=document.model.nodes.find(n=>n.type==='boundary')
  const children=document.model.nodes.filter(n=>n.parent===group.id)
  assert.equal(children.length,3)
  assert.equal(children[0].notes,'Use an edge cache')
  assert.equal(selection.length,4)
  assert.equal(overlaps(document),false)
  validate(document)
})
test('boundaries move as units, group, pin and ungroup through edits',()=>{
  const d=example('c4-container')
  const ids=['web','api','db']
  const children=ungroup(d,['scope'])
  assert.deepEqual(children,ids)
  const [id]=group(d,ids,'Private')
  setPins(d,[id],true)
  assert.ok(d.view.placements.filter(p=>p.id!=='user').every(p=>p.pinned))
  align(d,[id,'user'],'top')
  assert.equal(geometry(d).get(id).y,geometry(d).get('user').y)
  ungroup(d,[id])
  align(d,ids,'space-x')
  align(d,ids,'middle')
  assert.equal(overlaps(d),false)
  validate(d)
})
test('distinct themes and routes separate opposing connections',()=>{
  const d=example()
  d.model.edges.push(edge('gw','plc','Write'))
  const variants=new Set()
  for(const theme of Object.keys(themes))for(const routing of Object.keys(routes)){
    Object.assign(d.view,{theme,routing})
    const svg=vector(validate(d))
    assert.ok(!svg.includes('NaN'))
    const paths=[...svg.matchAll(/<path d="([^"]+)" fill="none" stroke="[^"]+" stroke-width="2" marker-end/g)].map(m=>m[1])
    assert.equal(paths.length,d.model.edges.length)
    const lane=p=>p.split(' ')[routing==='orthogonal'?5:3]
    assert.notEqual(lane(paths[0]),lane(paths.at(-1)))
    variants.add(svg)
  }
  assert.equal(variants.size,Object.keys(themes).length*Object.keys(routes).length)
})
