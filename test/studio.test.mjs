import test from 'node:test'
import assert from 'node:assert/strict'
import {createTemplate,orient,arrange,templates,searchTemplates} from '../docs/src/templates.js'
import {example,validate,empty,node,edge} from '../docs/src/model.js'
import {parseSource,emitSource} from '../docs/src/interop.js'
import {asSVG,readSVG,viewsFor,parseData,encodeBundle,fileName,editSpecification} from '../docs/src/transfer.js'
import {routesFor,sequenceSource,animatedSVG} from '../docs/src/playback.js'
import {comparison} from '../docs/src/workspace.js'
import {scene,geometry} from '../docs/src/draw.js'
import {parseImport,importFormats} from '../docs/src/source-import.js'
import {chartFor} from '../docs/src/mermaid-studio.js'
import {charts} from '../docs/src/charts.js'
import {patch} from './sample.mjs'

test('Markdown spec review preserves identities, untouched notes, pins, shapes and exact coordinates',()=>{
  for(const t of templates){
    const d=createTemplate(t.id)
    const parsed=parseSource('markdown',emitSource('markdown',d).text).document
    const reviewed=editSpecification(d,parsed)
    assert.deepEqual(reviewed.counts,{added:0,modified:0,removed:0},t.id)
    assert.deepEqual(reviewed.next.model,d.model,t.id)
    assert.equal(reviewed.next.templateId,t.id)
  }
  const d=createTemplate('hexagonal'),p=d.view.placements[0]
  Object.assign(p,{pinned:true,shape:'hexagon',x:-731,y:54})
  const base=structuredClone(d)
  const parsed=parseSource('markdown',emitSource('markdown',d).text).document
  parsed.model.nodes[0].label='New domain'
  const {next,counts}=editSpecification(d,parsed)
  assert.deepEqual(d,base)
  assert.deepEqual(counts,{added:0,modified:1,removed:0})
  assert.equal(next.model.nodes[0].label,'New domain')
  assert.deepEqual(next.view.placements.find(n=>n.id===p.id),p)
})

test('multi-level exports use saved siblings from the current series only, never unrelated copies',()=>{
  const d=createTemplate('youtube')
  const saved=createTemplate('youtube-storage')
  saved.model.title='Private upload store'
  const entries=[{seriesId:'other',templateId:'youtube-storage',id:'other-doc'},{seriesId:'set',templateId:'youtube-storage',id:saved.id}]
  const load=id=>{assert.equal(id,saved.id);return saved}
  const views=viewsFor(d,'set',entries,load,true)
  assert.deepEqual(views.map(v=>v.source),['reference','current','saved','reference'])
  assert.deepEqual(views.map(v=>v.level),[1,2,3,4])
  assert.equal(views[2].title,'Private upload store')
  const encoded=encodeBundle(views)
  const {documents,document}=parseData(encoded)
  assert.strictEqual(document,documents[1])
  assert.notEqual(document.id,d.id)
  assert.deepEqual(document.model,d.model)
  assert.equal(documents[2].model.title,saved.model.title)
  const broken=JSON.parse(encoded)
  broken.documents[1]=saved
  assert.throws(()=>parseData(JSON.stringify(broken)))
  assert.deepEqual(viewsFor(d,'set',entries,load),[views[1]])
})
test('SVG metadata is explicit, never executable and round-trips exact graph contents',()=>{
  const d=createTemplate('hexagonal')
  d.model.nodes[0].notes='Private &amp; text <script>1</script> &lt; </metadata> $&'
  d.model.title='Architecture & design <test>'
  assert.doesNotMatch(asSVG(d),/metadata|Private|<script>/)
  const svg=asSVG(d,{embed:true})
  assert.match(svg,/id="diagrams-v1"/)
  assert.doesNotMatch(svg,/<script>/)
  const result=readSVG(svg).document
  assert.notEqual(result.id,d.id)
  assert.deepEqual(result.model,d.model)
  assert.deepEqual(result.view,d.view)
  assert.throws(()=>readSVG('<svg onload="bad"></svg>'))
  assert.throws(()=>readSVG('<svg><metadata id="diagrams-v1"><foreignObject/></metadata></svg>'))
  assert.equal(fileName('..<>/','png'),'Diagram.png')
  assert.equal(fileName('C4 ②/../Test','svg'),'C4 ②..Test.svg')
})
test('pasted proposals require a separate acceptance and observe selection scope',()=>{
  const base=example()
  const result=parseData(JSON.stringify(patch),base,['bus'])
  assert.equal(result.proposal.next.model.nodes.length,6)
  assert.equal(base.model.nodes.length,5)
  assert.throws(()=>parseData(JSON.stringify(patch),base,['plc']))
  assert.notEqual(parseData(JSON.stringify(base),base).document.id,base.id)
})
test('flow player uses the current graph and all animation paths follow actual connectors',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),routes=routesFor(d)
    if(!d.model.edges.length){assert.equal(routes.length,0);continue}
    const all=routes[0]
    assert.equal(all.parallel,true)
    assert.equal(all.edges.length,d.model.edges.length)
    const anim=animatedSVG(d,all)
    const wires=[...anim.matchAll(/<path d="([^"]+)"[^>]*marker-end=/g)].map(m=>m[1])
    const paths=[...anim.matchAll(/<animateMotion path="([^"]+)"/g)].map(m=>m[1])
    assert.deepEqual(paths,wires,t.id)
    assert.doesNotMatch(anim,/NaN|undefined|<script/)
    for(const route of routes.filter(r=>!r.parallel)){
      for(let i=1;i<route.edges.length;i++)assert.equal(route.edges[i-1].target,route.edges[i].source)
      assert.match(sequenceSource(d,route),/^sequenceDiagram/)
    }
  }
  const d=example()
  assert.equal(routesFor(d,['plc','gw','bus'],'A to C')[0].label,'A to C')
  assert.notEqual(routesFor(d,['bus','plc'],'No path')[0].label,'No path')
})
test('all Mermaid families have editable sources, meaningful names and syntax links',()=>{
  assert.equal(charts.length,40)
  assert.equal(new Set(charts.map(c=>c.id)).size,charts.length)
  assert.equal(new Set(charts.map(c=>c.url)).size,34)
  for(const c of charts){
    assert.match(c.url,/^https:\/\/mermaid\.js\.org\/syntax\//)
    assert.ok(c.source&&c.name&&c.tip)
    assert.equal(chartFor(c.source).url,c.url)
  }
})
test('comparing against a starter detects layout and styling edits independently',()=>{
  const before=example(),after=structuredClone(before)
  after.view.placements[0].shape='hexagon'
  after.view.theme='sketch'
  after.model.nodes[2].notes='New detail'
  const diff=comparison(before,after)
  assert.equal(diff.modified.length,1)
  assert.equal(diff.moved[0].id,before.model.nodes[0].id)
  assert.deepEqual(diff.settings,['theme'])
})
test('elbows bypass a module between source and destination and remain in bounds',()=>{
  const d=empty()
  for(let i=0;i<3;i++){
    const id='n'+i
    d.model.nodes.push(node('component','Module '+i,id))
    d.view.placements.push({id,x:i*350,y:0,pinned:false})
  }
  d.model.edges.push(edge('n0','n2','Send'))
  d.view.routing='orthogonal'
  const path=scene(validate(d)).match(/<path d="([^"]+)"[^>]*marker-end=/)[1]
  assert.match(path,/L/)
  const mid=geometry(d).get('n1')
  const points=[...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m=>m.slice(1).map(Number))
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i]
    assert.ok(x===u||y===v)
    if(y===v&&Math.min(x,u)<mid.x+mid.w&&Math.max(x,u)>mid.x)assert.ok(y<mid.y||y>mid.y+mid.h)
  }
})
test('hexagonal boundaries are editable in templates, copied diagrams and custom layouts',()=>{
  const d=createTemplate('hexagonal')
  assert.equal(geometry(d).get('core').shape,'hexagon')
  const core=d.view.placements.find(p=>p.id==='core')
  core.shape='ellipse'
  assert.equal(geometry(arrange(d)).get('core').shape,'ellipse')
  delete d.templateId
  assert.equal(geometry(orient(d,'TB')).get('core').shape,'ellipse')
  d.view.placements[0].shape='untrusted'
  assert.throws(()=>validate(d))
})
test('VS Code manifests expose activation and entry points without storing arbitrary package data',()=>{
  const manifest=JSON.parse(importFormats.find(f=>f.id==='manifest').example)
  manifest.scripts={start:'private command'}
  manifest.dependencies.untrusted='https://invalid.example/private'
  const {document}=parseImport('manifest',JSON.stringify(manifest))
  assert.ok(document.model.nodes.some(n=>n.label==='Extension host'))
  assert.ok(document.model.edges.some(e=>e.label==='onCommand'))
  assert.doesNotMatch(JSON.stringify(document),/private command|invalid\.example/)
  assert.equal(searchTemplates('RAG')[0].id,'rag')
  assert.ok(searchTemplates('Visual Studio Code').some(t=>t.id==='vscode-extensions'))
})
