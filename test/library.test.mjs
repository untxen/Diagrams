import test from 'node:test'
import assert from 'node:assert/strict'
import {templateStore,galleryResults} from '../docs/src/library.js'
import {charts} from '../docs/src/charts.js'
import {copyDocument,parseData} from '../docs/src/transfer.js'
import {createTemplate} from '../docs/src/templates.js'
import {pathsFor} from '../docs/src/explore.js'
import {example,validate} from '../docs/src/model.js'

function memory(){
  const data=new Map()
  return {read:key=>data.get(key)??null,set(key,value){data.set(key,value);return true}}
}

test('personal templates snapshot the live document and each use creates a fresh revision',()=>{
  const store=templateStore(memory())
  const current=createTemplate('vscode')
  current.revision=9
  current.view.placements[0].shape='hexagon'
  current.view.routing='orthogonal'
  current.model.nodes[0].notes='A user annotation'
  const original=structuredClone(current)
  const [saved]=store.save(current,'  Desktop <draft>  ').personal
  assert.deepEqual(current,original)
  assert.equal(saved.model.title,'Desktop <draft>')
  assert.notEqual(saved.id,current.id)
  assert.equal(saved.revision,0)
  assert.equal(saved.templateId,'vscode')
  assert.deepEqual(saved.view,current.view)
  assert.ok(pathsFor(saved).length)
  const a=copyDocument(saved),b=copyDocument(saved)
  assert.equal(new Set([current.id,saved.id,a.id,b.id]).size,4)
  a.model.nodes[0].notes='A change'
  b.view.placements[0].shape='ellipse'
  current.model.title='New work'
  assert.deepEqual(store.read().personal[0],saved)
  assert.equal(saved.model.nodes[0].notes,'A user annotation')
  const restored=parseData(JSON.stringify(saved)).document
  assert.deepEqual(validate(restored).model,saved.model)
  assert.notEqual(restored.id,saved.id)
})

test('favorites distinguish built-in and Mermaid IDs and separate saved personal copies',()=>{
  const storage=memory(),store=templateStore(storage)
  const [copy]=store.save(createTemplate('flow'),'Flowchart').personal
  const other=templateStore(storage)
  other.toggle('diagrams:flow')
  store.toggle('mermaid:flow')
  other.toggle('personal:'+copy.id)
  const favorites=category=>galleryResults(store.read(),{source:'favorites',category}).map(t=>t.key)
  assert.deepEqual(favorites(),['personal:'+copy.id,'mermaid:flow','diagrams:flow'])
  assert.deepEqual(favorites('Mermaid'),['mermaid:flow'])
  assert.deepEqual(favorites('My templates'),['personal:'+copy.id])
  store.remove(copy.id)
  assert.deepEqual(favorites(),['mermaid:flow','diagrams:flow'])
  assert.throws(()=>other.toggle('personal:'+copy.id),/removed/)
  other.toggle('mermaid:flow')
  assert.deepEqual(favorites(),['diagrams:flow'])
  assert.equal(store.read().personal.length,0)
})

test('personal search covers names, notes, technology, connections and diagram type',()=>{
  const store=templateStore(memory()),plant=example('ot')
  plant.model.nodes[0].notes='Système nord'
  plant.model.edges[0].protocol='SAMPLE-44'
  store.save(plant,'Plant systems')
  store.save(example('flow'),'Order processing')
  const search=(query,category)=>galleryResults(store.read(),{source:'personal',query,category}).map(t=>t.title)
  assert.deepEqual(search('SYSTÈME PLC sample-44','Industrial'),['Plant systems'])
  assert.deepEqual(search('flowchart order'),['Order processing'])
  assert.deepEqual(search('Plant','Flowchart'),[])
  assert.deepEqual(search(''),['Order processing','Plant systems'])
})

test('Mermaid categories expose every starter once and preserve native cloud filtering',()=>{
  const data=templateStore(memory()).read()
  const list=category=>galleryResults(data,{source:'mermaid',category})
  const categories=[...new Set(charts.map(c=>c.category))]
  assert.equal(list().length,charts.length)
  assert.equal(new Set(categories.flatMap(list).map(t=>t.key)).size,charts.length)
  for(const category of categories)for(const item of list(category)){
    assert.equal(item.chart.category,category)
    assert.deepEqual(item.chart,charts.find(c=>c.id===item.chart.id))
  }
  assert.ok(galleryResults(data,{source:'mermaid',query:'sequence'}).some(t=>t.chart.id==='sequence'))
  const cloud=galleryResults(data,{category:'Cloud',provider:'AWS',workload:'Storage'})
  assert.ok(cloud.some(t=>t.template.id==='s3'))
  assert.ok(cloud.every(t=>t.template.provider==='AWS'&&t.template.workload==='Storage'))
})

test('invalid input, corrupt storage and quota failures do not replace saved templates',()=>{
  const storage=memory(),store=templateStore(storage)
  const saved=store.save(example(),'Original')
  assert.throws(()=>store.save(example(),'  '),/name/)
  assert.throws(()=>store.save(example(),'x'.repeat(101)))
  storage.set=()=>false
  assert.throws(()=>store.remove(saved.personal[0].id),/storage/)
  assert.throws(()=>store.toggle('mermaid:flow'),/storage/)
  assert.throws(()=>store.save(example(),'Failed'),/storage/)
  assert.deepEqual(store.read(),saved)
  for(const raw of ['{','null','{}','{"personal":[{}],"favorites":[]}']){
    const corrupt=templateStore({read:()=>raw,set:()=>assert.fail('Must preserve original data')})
    assert.throws(()=>corrupt.save(example(),'Original'),/stored data/)
  }
})
