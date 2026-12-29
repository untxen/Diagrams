import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {templates,createTemplate,lookup} from '../docs/src/templates.js'
import {charts} from '../docs/src/charts.js'
import {pathsFor} from '../docs/src/explore.js'
import {galleryResults} from '../docs/src/library.js'
import {collectionZip,starters} from '../docs/src/collection.js'
import {readZip} from '../docs/src/delivery-zip.js'
import {parseData} from '../docs/src/transfer.js'

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')

test('each versioned browser import resolves in the deployed docs folder',async()=>{
  const pkg=JSON.parse(await read('package.json'))
  const assets=await readdir(new URL('../docs/',import.meta.url))
  const modules=await readdir(new URL('../docs/src/',import.meta.url))
  for(const name of modules.filter(s=>s.endsWith('.js'))){
    const src=await read('docs/src/'+name)
    for(const [,path,version] of src.matchAll(/(?:from |import\()['"]\.\/([\w-]+\.js)(?:\?v=([^'"]+))?['"]/g)){
      assert.ok(modules.includes(path),name+' → '+path)
      assert.equal(version,pkg.version,name+' → '+path)
    }
  }
  for(const html of ['index.html','mermaid-frame.html','algorithms.html']){
    for(const [,path,version] of (await read('docs/'+html)).matchAll(/(?:href|src)="([\w./-]+\.(?:js|css))\?v=([^"]+)"/g)){
      assert.ok(path.startsWith('src/')?modules.includes(path.slice(4)):assets.includes(path),path)
      assert.equal(version,pkg.version,path)
    }
  }
})

test('the published guide cites current examples, chart starters, levels and path counts',async()=>{
  const text=await read('README.md')
  const docs=templates.map(t=>createTemplate(t.id))
  const modules=docs.flatMap(d=>d.model.nodes).filter(n=>n.type!=='boundary')
  assert.ok(modules.every(n=>n.notes?.trim()))
  assert.ok(docs.every(d=>pathsFor(d).length>0))
  const stats=[[docs.length,'editable canvas diagrams'],[templates.filter(t=>t.level===1).length,'sets of linked levels'],
    [docs.flatMap(pathsFor).length,'guided paths'],[charts.length,'Mermaid starters'],[modules.length,'non-boundary modules']]
  for(const [count,label] of stats)assert.ok(text.includes(count.toLocaleString('en-US')+' '+label),label)
  for(const [,url] of text.matchAll(/\((https:\/\/untxen.github.io\/Diagrams\/\?[^)]+)\)/g)){
    const p=new URL(url).searchParams
    if(p.has('template'))assert.ok(lookup(p.get('template')),url)
    if(p.has('chart'))assert.ok(charts.some(c=>c.id===p.get('chart')),url)
    if(p.has('flow'))assert.ok(pathsFor(createTemplate(p.get('template')))[Number(p.get('flow'))-1],url)
  }
})

test('offline gallery contains the filtered set, safe index, valid documents, guides and chart source',async()=>{
  const mine=createTemplate('rag')
  mine.model.title='</a><script>alert()</script>'
  mine.model.nodes[0].notes='My local note'
  const desktop=galleryResults({favorites:[],personal:[mine]},{category:'Desktop'})
  const group=[...desktop,{chart:charts[0]},{document:mine}]
  const entries=readZip(await (await collectionZip(group)).arrayBuffer())
  assert.equal(starters().length,charts.length+templates.length)
  const index=entries.get('index.html')
  assert.ok(index.includes('Desktop'))
  assert.doesNotMatch(index,/<script>|My local note|youtube\.diagram/)
  assert.equal([...entries.keys()].filter(k=>k.endsWith('.json')).length,desktop.length+1)
  for(const [,url] of index.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(!/^#|^https:/.test(url))assert.ok(entries.has(url),url)
  }
  for(const [name,text] of entries){
    if(name.endsWith('.json'))assert.ok(parseData(text).document)
    if(name.endsWith('.html'))assert.doesNotMatch(text,/<script>/)
  }
})
