import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate,orient,searchTemplates,templateInfo} from '../docs/src/templates.js'
import {validate} from '../docs/src/model.js'
import {geometry,scene} from '../docs/src/draw.js'
import {pathsFor} from '../docs/src/explore.js'

const hosts=[
  ['nwjs','NW.js CommonJS','picker request read file validate parse swatches'],
  ['neutralino','Neutralinojs WebSocket','tree api bridge scan result response order list'],
  ['cef','Chromium Embedded Framework','send receive catalog return reply pending preview'],
  ['cefsharp','CefSharp WPF','plot post event dispatch sample'],
  ['photino','Photino.NET C#','change send handler scale answer reply accept amounts'],
  ['pywebview','pywebview Python','call method csv mean result check chart'],
  ['webkitgtk','WebKitGTK Linux','view start page commit finish content']
]

test('web host examples are searchable, annotated and linked to primary documentation',()=>{
  const notes=new Set()
  for(const [id,query] of hosts){
    const t=templateInfo(id),d=validate(createTemplate(id))
    assert.ok(searchTemplates(query,'Desktop').some(t=>t.id===id),query)
    assert.ok(t.sources.length)
    for(const [title,url] of t.sources){
      assert.ok(title.trim())
      assert.equal(new URL(url).protocol,'https:')
    }
    for(const n of d.model.nodes){
      assert.ok(n.notes?.length>=70,id+' / '+n.id)
      assert.ok(!notes.has(n.notes),n.notes)
      notes.add(n.notes)
    }
  }
})

test('guided paths follow each host API and explain all arrows, including recovery branches',()=>{
  for(const [id,,sequence] of hosts){
    const d=createTemplate(id),paths=pathsFor(d)
    assert.ok(paths.length>=2,id)
    assert.ok(paths[0].steps.map(n=>n.id).join(' ').includes(sequence),id)
    assert.deepEqual(new Set(paths.flatMap(p=>p.edges.map(e=>e.id))),new Set(d.model.edges.map(e=>e.id)),id)
    assert.equal(new Set(paths.map(p=>p.label)).size,paths.length)
    assert.ok(paths.every(p=>p.edges.length>=2))
  }
  const doc=createTemplate('webkitgtk')
  const steps=pathsFor(doc).map(p=>p.steps.map(n=>n.id))
  assert.ok(steps.some(p=>p.includes('failure')&&p.includes('finish')&&p.at(-1)==='retry'))
  assert.ok(steps.some(p=>p.includes('exit')&&!p.includes('finish')&&p.at(-1)==='retry'))
  const cef=pathsFor(createTemplate('cef'))
  assert.ok(cef.some(p=>p.steps.map(n=>n.id).join(' ')==='return reply pending discard'))
})

test('host boundaries exclude unrelated components in both orientations',()=>{
  for(const [id] of hosts)for(const direction of ['LR','TB']){
    const d=orient(createTemplate(id),direction),boxes=geometry(d)
    for(const group of d.model.nodes.filter(n=>n.type==='boundary')){
      const a=boxes.get(group.id)
      assert.ok(d.model.nodes.some(n=>n.parent===group.id))
      for(const n of d.model.nodes.filter(n=>n.id!==group.id)){
        const b=boxes.get(n.id)
        const inside=a.x<b.x&&b.x+b.w<a.x+a.w&&a.y<b.y&&b.y+b.h<a.y+a.h
        const outside=a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y
        assert.ok(n.parent===group.id?inside:outside,[id,direction,group.id,n.id].join(' / '))
      }
    }
    assert.doesNotMatch(scene(d),/NaN|undefined/)
  }
})
