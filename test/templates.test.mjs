import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {templates,createTemplate,searchTemplates,orient,arrange,lookup,templateInfo} from '../docs/src/templates.js'
import {validate,extend,kinds,types,propose} from '../docs/src/model.js'
import {pathsFor,relatedExamples} from '../docs/src/explore.js'
import {patch} from './sample.mjs'
import {geometry,scene,vector} from '../docs/src/draw.js'
import {createBridge} from '../mcp.mjs'
import {makePrompt} from '../provider.mjs'

test('all template copies are independent, editable and recognized by Copilot',()=>{
  assert.equal(templates.length,new Set(templates.map(t=>t.id)).size)
  for(const t of templates){
    const d=createTemplate(t.id),original=createTemplate(t.id)
    assert.notEqual(d.id,original.id)
    d.model.title='Edited '+t.id
    assert.notEqual(d.model.title,original.model.title)
    const document=validate(JSON.parse(JSON.stringify(d)))
    const selected=d.model.nodes.find(n=>n.type!=='boundary')
    const prompt=makePrompt({document,selection:[selected.id],prompt:'Add a database'})
    const context=JSON.parse(prompt.split('\n').at(-1))
    assert.equal(context.template.id,t.id)
    assert.equal(context.model.title,d.model.title)
    assert.deepEqual(context.selection,[selected.id])
    assert.doesNotMatch(vector(d),/NaN|undefined|<script/)
  }
})
test('library search indexes technologies, categories, brands and aliases',()=>{
  for(const [term,id] of [['YouTube','youtube'],['Twitter','twitter'],['Facebook','facebook'],['WPF','winui'],
    ['Azure Kubernetes','aks'],['transformers','transformer'],['SwiGLU','llama'],['RAG','rag'],['harness','harness'],
    ['SDD','spec-kit'],['Mixture of experts','mixtral'],['MQTT','factory']]){
    assert.ok(searchTemplates(term).some(t=>t.id===id),term)
  }
  assert.equal(searchTemplates('','C4').length,4)
  assert.ok(searchTemplates('Microsoft','Desktop').some(t=>t.id==='winui'))
  assert.equal(searchTemplates('Facebook','Streaming').length,0)
})
test('local extensions preserve template identity, boundaries and every previous position',()=>{
  const base=createTemplate('youtube')
  const result=extend(base,'Playback API → Redis')
  assert.equal(result.next.templateId,'youtube')
  assert.deepEqual(result.next.view.placements.slice(0,base.model.nodes.length),base.view.placements)
  assert.equal(result.next.model.nodes.at(-1).type,'store')
  assert.equal(result.next.model.edges.at(-1).source,'api')
  assert.throws(()=>extend(base,'Unknown → Redis'))
  assert.throws(()=>extend(base,'Playback API → Redis',['viewer']))
  assert.throws(()=>extend(createTemplate('facebook'),'Graph client → Redis'))
  assert.equal(extend(createTemplate('facebook'),'Graph client → Redis',['appa']).next.model.edges.at(-1).source,'appa')
})
test('schemas match the supported node types and all four C4 levels',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../docs/src/'+name+'.schema.json',import.meta.url)))
  const doc=read('document'),ai=read('ai-output')
  assert.ok(doc.properties.templateId&&!doc.required.includes('templateId'))
  assert.deepEqual(doc.properties.model.properties.kind.enum,Object.keys(kinds))
  assert.deepEqual(ai.properties.kind.enum,Object.keys(kinds))
  assert.deepEqual(ai.properties.putNodes.items.properties.type.enum,Object.keys(types))
  assert.deepEqual(doc.properties.model.properties.nodes.items.properties.type.enum,Object.keys(types))
})
test('MCP can browse and instantiate reference designs offline without pairing',async t=>{
  const bridge=createBridge()
  t.after(()=>bridge.close())
  const list=await bridge.call('diagram_templates',{query:'streaming'})
  assert.ok(list.some(t=>t.id==='youtube'&&t.url.endsWith('?template=youtube')))
  const all=await bridge.call('diagram_templates')
  for(const entry of all){
    const {template,document}=await bridge.call('diagram_template',{id:entry.id})
    assert.equal(template.id,validate(document).templateId)
    assert.equal(document.model.kind,entry.kind)
  }
  await assert.rejects(bridge.call('diagram_template',{id:'nonexistent'}))
  await assert.rejects(bridge.call('diagram_read'))
})
test('connections do not repeat identical protocol and label text',()=>{
  const d=createTemplate('plant')
  d.model.edges[1].protocol='MQTT'
  assert.doesNotMatch(vector(d),/MQTT · MQTT/)
})
test('guided paths follow real edges and disappear if their route is removed',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),paths=pathsFor(d)
    assert.ok(paths.length,t.id)
    for(const p of paths){
      assert.equal(p.steps.length,p.edges.length+1)
      assert.ok(p.edges.length)
      for(const [i,e] of p.edges.entries()){
        assert.equal(e.source,p.steps[i].id)
        assert.equal(e.target,p.steps[i+1].id)
      }
    }
    for(const n of d.model.nodes)assert.ok(relatedExamples(n,t.id).every(r=>r&&r.id!==t.id))
  }
  const game=createTemplate('game')
  const path=pathsFor(game)[0]
  game.model.edges=game.model.edges.filter(e=>e.id!==path.edges[0].id)
  assert.ok(!pathsFor(game).some(p=>p.label===path.label))
  assert.ok(pathsFor(game).some(p=>p.label==='Hear a landing'))
})
test('level navigation and public references resolve from every tier',()=>{
  for(const t of templates){
    const info=templateInfo(t.id)
    for(const [title,url] of info.sources){
      assert.ok(title)
      assert.equal(new URL(url).protocol,'https:')
    }
    if(!info.levels)continue
    assert.equal(info.levels[info.level-1].id,t.id)
    for(const [i,l] of info.levels.entries()){
      assert.equal(lookup(l.id).level,i+1)
      assert.deepEqual(templateInfo(l.id).levels,info.levels)
    }
  }
  for(const key of ['youtube','twitter','facebook','netflix','advertising'])assert.equal(lookup(key).levels.length,4)
  for(const key of ['elasticsearch','databricks','data-factory','chatgpt','gmail','google-maps'])assert.equal(lookup(key).levels.length,3)
})
test('service filters, named applications and file formats are indexed',()=>{
  for(const [term,id] of [['AWS storage','s3'],['Google Cloud analytics','bigquery'],['Azure messaging','service-bus'],
    ['Delta Lake','databricks-delta'],['Snowflake','snowflake'],['Elasticsearch','elastic-search'],['Kubernetes','kubernetes'],
    ['Gmail','gmail'],['Google Maps','google-maps'],['3d editor','editor-3d'],['hexagonal','hexagonal'],['microkernel','microkernel-os'],
    ['Claude','chatgpt'],['local ai','local-ai'],['ad groups','ad-campaign'],['XLSX','xlsx-detail'],['DOCX','docx'],['GLB','glb']]){
    assert.ok(searchTemplates(term).some(t=>t.id===id),term)
  }
  const cloud=searchTemplates('','Cloud')
  assert.ok(cloud.length>=60)
  assert.ok(cloud.every(t=>t.provider&&t.workload&&t.sources.length))
})
test('hidden canvas notes round-trip through JSON and proposals without appearing in exports',()=>{
  const base=createTemplate('youtube')
  const n=base.model.nodes.find(n=>n.id==='original')
  assert.equal(n.type,'bucket')
  assert.equal(base.model.nodes.find(n=>n.id==='db').type,'store')
  assert.match(n.notes,/PostgreSQL/)
  const apply=item=>propose(base,{...patch,title:base.model.title,kind:base.model.kind,putNodes:[item],putEdges:[]},[n.id]).next
  const read=d=>d.model.nodes.find(o=>o.id===n.id).notes
  const notes='Storage policy\n<script>never render this</script>'
  const revised=apply({...n,notes})
  assert.equal(read(validate(JSON.parse(JSON.stringify(revised)))),notes)
  assert.doesNotMatch(vector(revised),/Storage policy|never render this/)
  const {notes:prior,...unannotated}=n
  assert.equal(read(apply({...unannotated,label:'New source'})),prior)
  assert.equal(read(apply({...n,notes:null})),prior)
  assert.equal(read(apply({...n,notes:''})),'')
  assert.throws(()=>apply({...n,notes:'x'.repeat(4001)}))
  assert.throws(()=>apply({...n,notes:42}))
  assert.equal(read(base),prior)
})
function overlaps(d) {
  const b=geometry(d)
  const taken=d.model.nodes.map(n=>{
    const box=b.get(n.id)
    return n.type==='boundary'?{x:box.x+(box.headerX??15),y:box.y+9,w:Math.min(box.headerW??box.w,n.label.length*8.6),h:22,id:n.label}:box
  })
  const rects=[...scene(d).matchAll(/<rect data-caption="" x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="7"/g)]
  const labels=d.model.edges.filter(e=>e.label||e.protocol)
  assert.equal(rects.length,labels.length)
  const conflicts=[]
  for(const [i,r] of rects.entries()){
    const [x,y,w,h]=r.slice(1).map(Number)
    const e=labels[i]
    for(const other of taken)if(other.x<x+w&&x<other.x+other.w&&other.y<y+h&&y<other.y+other.h)conflicts.push([e.label,other.id])
    taken.push({x,y,w,h,id:e.label})
  }
  return conflicts
}

test('example captions avoid unrelated nodes, other labels and group headers',()=>{
  for(const t of templates)for(const direction of ['LR','TB']){
    assert.deepEqual(overlaps(orient(createTemplate(t.id),direction)),[],t.id+' '+direction)
  }
})
test('switching directions preserves graph data, separates nodes and keeps manual pins',()=>{
  assert.equal(searchTemplates('','Design patterns').length,23)
  for(const t of templates){
    const d=createTemplate(t.id),m=structuredClone(d.model)
    for(const direction of ['TB','LR']){
      orient(d,direction)
      assert.equal(d.view.direction,direction)
      assert.deepEqual(d.model,m)
      const boxes=[...geometry(d).values()].filter(b=>b.type!=='boundary')
      for(const [i,b] of boxes.entries())for(const c of boxes.slice(i+1))
        assert.ok(b.x+b.w<=c.x||b.x>=c.x+c.w||b.y+b.h<=c.y||b.y>=c.y+c.h,t.id+' '+direction)
    }
    const pin=d.view.placements.find(p=>d.model.nodes.some(n=>n.id===p.id&&n.type!=='boundary'))
    pin.pinned=true
    const saved={...pin}
    arrange(orient(d,'TB'))
    assert.deepEqual(d.view.placements.find(p=>p.id===pin.id),saved)
  }
})
test('initial connection routes avoid unrelated nodes across the library',()=>{
  for(const t of templates)for(const direction of ['LR','TB']){
    const d=orient(createTemplate(t.id),direction),g=geometry(d)
    const paths=[...scene(d).matchAll(/<path d="M([0-9 .-]+) C([0-9 ,.-]+)"/g)]
    assert.equal(paths.length,d.model.edges.length)
    for(const [i,m] of paths.entries()){
      const e=d.model.edges[i],c=(m[1]+' '+m[2]).split(/[, ]/).map(Number)
      const bezier=(t,i,u=1-t)=>u**3*c[i]+3*t*u*u*c[i+2]+3*t*t*u*c[i+4]+t**3*c[i+6]
      for(const n of d.model.nodes){
        if(n.type==='boundary'||n.id===e.source||n.id===e.target)continue
        const box=g.get(n.id)
        for(let t=0;t<1;t+=.01){
          const x=bezier(t,0),y=bezier(t,1)
          assert.ok(x<box.x-2||x>box.x+box.w+2||y<box.y-2||y>box.y+box.h+2,d.templateId+' / '+e.id+' / '+n.id)
        }
      }
    }
  }
})
