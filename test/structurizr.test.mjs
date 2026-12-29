import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,createTemplate} from '../docs/src/templates.js'
import {example,validate,edge,node,empty,layout} from '../docs/src/model.js'
import {dslExample,readStructurizr as read,writeStructurizr as write} from '../docs/src/structurizr.js'

const wrap=source=>'workspace {\n  model {\n'+source+'\n  }\n}'
const cleanNodes=d=>d.model.nodes.map(({notes,...n})=>n).sort((a,b)=>a.id.localeCompare(b.id))

test('the starter creates an editable C4 container diagram with typed storage and working edges',()=>{
  const {document:d,warnings}=read(dslExample)
  assert.deepEqual(warnings,[])
  assert.equal(d.model.title,'Order processing')
  assert.equal(d.model.kind,'c4-container')
  assert.equal(d.model.nodes.find(n=>n.id==='orders').type,'boundary')
  assert.equal(d.model.nodes.find(n=>n.id==='db').type,'store')
  assert.equal(d.model.nodes.find(n=>n.id==='db').parent,'orders')
  assert.equal(d.model.nodes.find(n=>n.id==='payments').type,'external')
  assert.deepEqual(d.model.edges.map(e=>e.protocol),['HTTPS','JSON/HTTPS','HTTPS','SQL'])
  assert.deepEqual(cleanNodes(read(write(d).text).document),cleanNodes(d))
})

test('all four C4 levels produce scoped views, labels, tags and direction without implementation notes',()=>{
  const cases=[
    ['c4-context','systemContext n_atlas','n_customer = person'],
    ['c4-container','container n_atlas','n_db = container'],
    ['c4-component','component n_orders','n_http = component'],
    ['c4-code','component n_checkout','n_handler = component']
  ]
  for(const [id,view,declaration] of cases){
    const d=createTemplate(id)
    d.view.direction='TB'
    d.model.nodes[0].notes='PRIVATE-CANARY'
    const snapshot=structuredClone(d)
    const {text,warnings}=write(d)
    assert.ok(text.includes('\n        '+view+' "'),id)
    assert.ok(text.includes(declaration),id)
    assert.match(text,/include \*\n +autoLayout tb/)
    assert.doesNotMatch(text,/PRIVATE-CANARY/)
    assert.equal(warnings.some(w=>w.includes('tagged components')),id==='c4-code')
    const result=read(text).document
    assert.deepEqual(cleanNodes(result),cleanNodes(d),id)
    assert.deepEqual(result.model.edges,d.model.edges,id)
    assert.equal(result.view.direction,'TB')
    assert.deepEqual(d,snapshot)
  }
})

test('every starter preserves module identities, semantic types, messages and connections in static DSL',()=>{
  for(const t of templates){
    const d=createTemplate(t.id),out=write(d),copy=read(out.text).document
    validate(copy)
    assert.equal(copy.model.kind,d.model.kind,t.id)
    assert.equal(copy.model.title,d.model.title,t.id)
    assert.deepEqual(copy.model.edges,d.model.edges,t.id)
    assert.deepEqual(cleanNodes(copy).map(n=>[n.id,n.type]),cleanNodes(d).map(n=>[n.id,n.type]),t.id)
    assert.ok(copy.model.nodes.every(n=>n.notes===undefined),t.id)
    if(out.warnings.length===1)assert.deepEqual(cleanNodes(copy),cleanNodes(d),t.id)
  }
})

test('flat scopes, comments, implied sources, names, inline syntax and case-sensitive IDs survive parsing',()=>{
  const {document:d,warnings}=read(String.raw`workspace "Line // A" "Description" {
    !identifiers flat
    !impliedRelationships false
    model {
      # a nested service and an explicitly named relationship
      User=person "A {user} // -> \"visitor\"" {
        -> API "Browses" "TLS"
      }
      svc = softwareSystem "Store" {
        API = container "API" {
          technology "Java"
          description "https://example.test"
          -> api "Reads"
        }
        api = container "Database" {
          tags "Database" "Primary"
        }
      }
      admin = person "Admin" // another person
      review = admin -> API "Reviews" "HTTPS" "Sync"
    }
    views {
      container svc "UI" {
        include *
        autoLayout tb 220 140
      }
    }
  }`.replaceAll('\n','\r\n'))
  assert.equal(d.model.title,'Line // A')
  assert.equal(d.model.nodes[0].label,'A {user} // -> "visitor"')
  assert.equal(d.model.nodes.find(n=>n.id==='api').type,'store')
  const api=d.model.nodes.find(n=>n.label==='API')
  assert.notEqual(api.id,'api')
  assert.equal(api.technology,'Java')
  assert.equal(api.detail,'https://example.test')
  assert.equal(d.model.edges[0].target,api.id)
  assert.equal(d.model.edges[1].source,api.id)
  assert.equal(d.model.edges[2].id,'review')
  assert.equal(d.view.direction,'TB')
  assert.ok(warnings.some(w=>w.includes('explicit')))
})

test('nested systems project to one boundary level and preserve endpoints with children',()=>{
  const body=`u = person "Reader"
    library = softwareSystem "Library" {
      web = container "Web"
      api = container "API" {
        search = component "Lookup"
        cache = component "Index"
      }
    }
    u -> web "Visits"
    web -> search "Sends query"
    search -> cache "Searches"`
  const projected=read(wrap(body))
  assert.equal(projected.document.model.kind,'c4-component')
  const byId=(d,id)=>d.document.model.nodes.find(n=>n.id===id)
  assert.equal(byId(projected,'api').type,'boundary')
  assert.equal(byId(projected,'search').parent,'api')
  assert.equal(byId(projected,'web').parent,'library')
  assert.ok(projected.warnings.length)
  const promoted=read(wrap(body+'\nweb -> api "Health"'))
  assert.equal(byId(promoted,'api').type,'service')
  assert.equal(byId(promoted,'search').parent,'library')
  assert.equal(promoted.document.model.edges.at(-1).target,'api')
  const group=read(wrap('group "External services" {\n  s = softwareSystem "Service"\n}\nuser = person "Visitor"\nuser -> s'))
  assert.equal(group.document.model.nodes[0].type,'boundary')
  assert.equal(byId(group,'s').parent,group.document.model.nodes[0].id)
})

test('export keeps content inside strings and makes duplicate names and parallel messages unambiguous',()=>{
  const d=example('architecture')
  const [,a,b]=d.model.nodes
  a.label=b.label='Service'
  a.technology='Quoted "technology"'
  d.model.title='New" {\n!script javascript {\n} //'
  d.model.edges[0].label='\x24{variable}\n!include path'
  for(const t of ['data','uses','command'])d.model.edges.push(edge(a.id,b.id,'',t))
  const {text,warnings}=write(d)
  assert.doesNotMatch(text,/^\s*!|\x24\{/m)
  assert.match(text,/Service \(2\)/)
  assert.equal(read(text).document.model.edges.length,d.model.edges.length)
  assert.ok(warnings.some(w=>w.includes('Parallel')))
  const person=empty()
  person.model.nodes=[node('person','A','a'),node('person','B','b')]
  person.model.edges=[edge('a','b')]
  assert.throws(()=>write(layout(person)),/people/)
})

test('encoded element and relationship IDs round-trip regardless of underscore or hyphen placement',()=>{
  const d=empty('Identifier handling','c4-code')
  const ids=['a','a-b','a_hb','a__hb','n_a_b','n_a-b','z'+'-'.repeat(47)]
  d.model.nodes=ids.map(id=>node('class',id,id))
  d.model.edges=ids.slice(1).map((id,i)=>edge(ids[i],id,'References','uses',i?'edge-'+i:'n_a'))
  const source=write(layout(d)).text
  assert.ok(source.includes('n_a_hb = component "a-b"'))
  const result=read(source).document
  assert.deepEqual(cleanNodes(result),cleanNodes(d))
  assert.deepEqual(result.model.edges,d.model.edges)
})

test('the node and relationship limit can be exported along with two generated C4 scopes',()=>{
  const d=empty('Maximal code view','c4-code')
  d.model.nodes=Array.from({length:200},(_,i)=>node('class','Class '+i,'c'+i))
  d.view.placements=d.model.nodes.map(({id},i)=>({id,x:(i%20)*240,y:Math.floor(i/20)*160,pinned:false}))
  d.model.edges=Array.from({length:400},(_,i)=>edge('c'+(i%200),'c'+((i+1)%200),'Action '+i,'command','e'+i))
  const {document:copy}=read(write(d).text)
  assert.deepEqual(cleanNodes(copy),cleanNodes(d))
  assert.deepEqual(copy.model.edges,d.model.edges)
})

test('unknown scopes, executable directives, remote loading and invalid relationships fail with useful diagnostics',()=>{
  const bad=[
    '!include https://example.test/workspace.dsl','!script javascript {','!plugin com.example.Sample',
    '!identifiers hierarchical','!ref catalog {','a = container "Orphan"','a = component "Orphan"',
    'a = softwareSystem "Missing','a = person "One"\na = person "Two"',
    'a = person "User"\na -> b','a = person "User"\na -> a',
    'a = person "User"\na -> b "Link" "One" "Two" "Extra"',
    's = softwareSystem "Unclosed" {','s = softwareSystem "Bad \x24{variable}"',
    'a = person "User" { url "https://example.test" }','a = system "Unknown type"'
  ]
  for(const s of bad)assert.throws(()=>read(wrap(s)),/Line \d+/,s)
  assert.throws(()=>read('workspace extends "base.dsl" {\n}'),/standalone/)
  assert.throws(()=>read(dslExample.replace('include *','!include file')),/disabled/)
  assert.throws(()=>read(wrap('a = person "A"\n}\nviews {\n !script javascript {')),/disabled/)
  assert.throws(()=>read('x'.repeat(2*1024*1024+1)),/2 MiB/)
  assert.throws(()=>read(wrap(Array.from({length:201},(_,i)=>'n'+i+' = person "User '+i+'"').join('\n'))),/200/)
  assert.throws(()=>read(wrap('a = person "A"\nb = softwareSystem "B"\n'+Array.from({length:401},(_,i)=>'a -> b "Label '+i+'"').join('\n'))),/400/)
})
