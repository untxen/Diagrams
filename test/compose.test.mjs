import test from 'node:test'
import assert from 'node:assert/strict'
import {readCompose,readKubernetes,composeExample,kubeExample} from '../docs/src/compose.js'
import {validate} from '../docs/src/model.js'
import {vector,geometry} from '../docs/src/draw.js'
import {parseSource,emitSource} from '../docs/src/interop.js'
import {shortestPath} from '../docs/src/analysis.js'
import {pathsFor} from '../docs/src/explore.js'
import {routesFor,sequenceSource} from '../docs/src/playback.js'

const find=(d,label)=>d.model.nodes.find(n=>n.label===label)
const wire=(d,from,to)=>d.model.edges.find(e=>e.source===find(d,from).id&&e.target===find(d,to).id)
const clean=result=>assert.doesNotMatch(JSON.stringify(result),/NEVER_RECORD|private\.invalid|127\.0\.0\.1/)
const asJSON=x=>JSON.stringify(x)

test('both deployment starters produce editable diagrams and note-preserving Markdown',()=>{
  for(const [read,source] of [[readCompose,composeExample],[readKubernetes,kubeExample]]){
    const {document:d,warnings}=read('\ufeff'+source.replaceAll('\n','\r\n'),{title:'Inventory',direction:'TB'})
    validate(d)
    assert.equal(d.model.title,'Inventory')
    assert.equal(d.view.direction,'TB')
    assert.deepEqual(warnings,[])
    assert.ok(d.model.nodes.every(n=>n.notes))
    assert.doesNotMatch(vector(d),/undefined|NaN|<script/)
    const spec=emitSource('markdown',d,{includeNotes:true})
    assert.deepEqual(parseSource('markdown',spec.text).document.model,d.model)
    assert.notEqual(d.id,read(source).document.id)
  }
})

test('guided routes follow real arrows and exclude network membership',()=>{
  const compose=readCompose(composeExample).document,kube=readKubernetes(kubeExample).document
  for(const [doc,expected] of [
    [compose,['edge','catalog','database','records']],
    [kube,['storefront','catalog','catalog-api','book-covers']]
  ]){
    const paths=pathsFor(doc)
    assert.deepEqual(paths[0].steps.map(n=>n.label),expected)
    assert.ok(paths.every(p=>p.edges.every(e=>e.label!=='Joins')))
    const first=routesFor(doc).find(r=>r.label===paths[0].label)
    assert.match(sequenceSource(doc,first),/^sequenceDiagram/)
  }
  const prefix='worker-with-a-lengthy-resource-name-'
  const services=Object.fromEntries(Array.from({length:10},(_,i)=>[prefix+i,{image:'nginx',depends_on:['queue']}]))
  const many=readCompose(asJSON({services:{...services,queue:{image:'rabbitmq'}}})).document
  const labels=pathsFor(many).map(p=>p.label)
  assert.equal(labels.length,8)
  assert.equal(new Set(labels).size,8)
  assert.ok(labels.every(l=>l.length<=80))
  const adjacent=readCompose('services: {a: {image: redis, networks: [net]}, b: {image: nginx, networks: [net]}}').document
  assert.deepEqual(pathsFor(adjacent),[])
  const cycle=readCompose('services: {a: {depends_on: [b]}, b: {depends_on: [a]}}').document
  assert.deepEqual(pathsFor(cycle),[])
})

test('Compose retains aliases, conditions and memberships without inventing calls',()=>{
  const {document:d}=readCompose(composeExample)
  assert.equal(d.model.title,'Compose · video-library')
  assert.equal(find(d,'database').type,'store')
  assert.equal(find(d,'edge').detail,'8080 → 80/TCP')
  assert.match(find(d,'catalog').notes,/aliases api/)
  assert.equal(wire(d,'edge','catalog').protocol,'service_started')
  assert.equal(wire(d,'catalog','database').protocol,'service_healthy')
  assert.equal(wire(d,'catalog','cache').protocol,'service_started')
  assert.equal(wire(d,'catalog','public').label,'Joins')
  assert.equal(wire(d,'catalog','private').label,'Joins')
  assert.equal(wire(d,'database','records').label,'Mounts')
  assert.equal(wire(d,'database','cache'),undefined)
  assert.equal(wire(d,'edge','private'),undefined)
})

test('Compose handles long and short syntax with indentationless lists, quoting, comments and aliases',()=>{
  const source=`services:
  runner:
    build: .
    ports:
    - "127.0.0.1:8080:80" # host address omitted
    - target: 53
      published: '8053'
      protocol: udp
    depends_on:
      migrate: {condition: service_completed_successfully}
      optional: {required: false}
    volumes:
      - type: volume
        source: catalog
        target: /NEVER_RECORD
        read_only: true
      - catalog:/data:ro
    links:
    - migrate:prepare
  'migrate':
    image: 'private.invalid:5000/group/example:7.1'
    network_mode: service:runner
volumes:
  catalog: {external: true}`
  const result=readCompose(source)
  clean(result)
  const {document:d}=result
  assert.equal(find(d,'migrate').technology,'example:7.1')
  assert.equal(find(d,'optional').type,'external')
  assert.equal(find(d,'catalog').detail,'External volume')
  assert.equal(find(d,'runner').detail,'8080 → 80/TCP, 8053 → 53/UDP')
  assert.equal(wire(d,'runner','migrate').protocol,'service_completed_successfully')
  assert.match(wire(d,'runner','optional').label,/Optional/)
  assert.equal(wire(d,'migrate','runner').label,'Shares network stack')
  assert.equal(d.model.edges.filter(e=>e.label==='Mounts read-only').length,1)
  assert.ok(d.model.edges.some(e=>e.label==='Link as prepare'))
  assert.match(result.warnings.join(' '),/Undeclared service/)
})

test('Compose never copies secrets, host paths, build details or interpolation defaults into model or warnings',()=>{
  const hidden='NEVER_RECORD'
  const result=readCompose(asJSON({include:['https://private.invalid/'+hidden],services:{
    api:{image:'redis:7',environment:{TOKEN:hidden},env_file:[hidden],command:['echo',hidden],
      healthcheck:{test:['CMD',hidden]},secrets:[hidden],build:{context:hidden,args:{key:hidden}},
      volumes:['C:/'+hidden+':/data','/host/'+hidden+':/opt','./'+hidden+':/cache',{type:'bind',source:hidden,target:'/data'}],
      ports:['${PORT:-'+hidden+'}:80',{target:80,published:8080,host_ip:'127.0.0.1'}],
      depends_on:['${SERVICE:-'+hidden+'}']},
    worker:{image:'user:'+hidden+'@private.invalid/example',extends:{file:hidden}},
    job:{image:'example:${TAG:-'+hidden+'}'}
  }}))
  clean(result)
  assert.equal(result.document.model.nodes.length,3)
  assert.equal(find(result.document,'api').detail,'8080 → 80/TCP')
  assert.match(result.warnings.join(' '),/Includes were skipped/)
  assert.match(result.warnings.join(' '),/omitted/)
  assert.match(result.warnings.join(' '),/Variables are never expanded/)
})

test('block scalars and unused settings cannot inject new service declarations',()=>{
  const result=readCompose(`services:
  worker:
    image: redis
    environment:
      TOKEN: "NEVER_RECORD # quoted"
      MESSAGE: 'don''t split this # text'
    command: |-
      services:
        NEVER_RECORD:
          image: NEVER_RECORD
      ---
      *alias
  cache: {image: redis:7}
`)
  clean(result)
  assert.equal(result.document.model.nodes.length,2)
  assert.match(result.warnings.join(' '),/Multiline/)
})

test('Kubernetes follows actual Ingress, Service selector and claim references',()=>{
  const {document:d}=readKubernetes(kubeExample)
  const trace=shortestPath(d,find(d,'storefront').id,find(d,'book-covers').id)
  assert.equal(trace.edges.length,3)
  assert.equal(wire(d,'storefront','catalog').protocol,'80')
  assert.equal(find(d,'catalog').detail,'80 → 8080/TCP')
  assert.equal(find(d,'catalog-api').detail,'3 replicas · catalog:2')
  assert.equal(find(d,'book-covers').detail,'20Gi requested')
})

test('Kubernetes selectors match every pod label in the correct namespace and ignore private fields',()=>{
  const deployment=(namespace,id,labels)=>({kind:'Deployment',metadata:{name:id,namespace,labels:{app:'book',release:'blue'}},
    spec:{template:{metadata:{labels},spec:{containers:[{image:'nginx',env:[{name:'KEY',value:'NEVER_RECORD'}]}]}}}})
  const labels={app:'book',release:'blue'}
  const result=readKubernetes(asJSON({kind:'List',items:[
    {kind:'Secret',metadata:{name:'NEVER_RECORD'},data:{key:'NEVER_RECORD'}},
    {kind:'Service',metadata:{name:'orders',namespace:'alpha',annotations:{private:'NEVER_RECORD'}},
      spec:{selector:labels,ports:[{port:80,targetPort:'web'}]}},
    deployment('alpha','current',{...labels,extra:'yes'}),
    deployment('alpha','other-release',{app:'book',release:'green'}),
    deployment('beta','other-namespace',labels),
    {kind:'ConfigMap',data:{config:'NEVER_RECORD'}}
  ]}))
  clean(result)
  const {document:d}=result
  assert.equal(d.model.edges.length,1)
  assert.equal(wire(d,'orders','current').label,'Selects pods')
  assert.equal(find(d,'orders').detail,'80 → web/TCP')
  assert.equal(d.model.nodes.filter(n=>n.type==='boundary').length,2)
  const boxes=geometry(d)
  for(const n of d.model.nodes)if(n.parent){
    const b=boxes.get(n.id),p=boxes.get(n.parent)
    assert.ok(b.x>p.x&&b.y>p.y+32&&b.x+b.w<p.x+p.w&&b.y+b.h<p.y+p.h)
  }
})

test('external and selectorless Services neither expose DNS targets nor imply pod routing',()=>{
  const result=readKubernetes(asJSON([
    {kind:'Service',metadata:{name:'outside'},spec:{type:'ExternalName',externalName:'private.invalid'}},
    {kind:'Service',metadata:{name:'manual'},spec:{selector:{}}},
    {kind:'Pod',metadata:{name:'pod',labels:{app:'test'}},spec:{containers:[{image:'redis'}]}}
  ]))
  clean(result)
  assert.equal(result.document.model.edges.length,0)
  assert.match(find(result.document,'outside').notes,/DNS alias/)
  assert.match(find(result.document,'manual').notes,/no pod selector/)
})

test('Kubernetes maps missing claims, StatefulSet claim templates and legacy Ingress backends',()=>{
  const result=readKubernetes(asJSON([
    {kind:'Ingress',metadata:{name:'public'},spec:{backend:{serviceName:'backend',servicePort:'http'}}},
    {kind:'Service',metadata:{name:'backend'},spec:{selector:{role:'front'}}},
    {kind:'StatefulSet',metadata:{name:'front'},spec:{
      template:{metadata:{labels:{role:'front'}},spec:{containers:[{image:'postgres:16'}],
        volumes:[{persistentVolumeClaim:{claimName:'shared',readOnly:true}},{secret:{secretName:'NEVER_RECORD'}}]}},
      volumeClaimTemplates:[{metadata:{name:'db-data'}}]}}
  ]))
  clean(result)
  const {document:d}=result
  assert.equal(wire(d,'public','backend').protocol,'http')
  assert.equal(wire(d,'front','db-data').label,'Creates claims')
  assert.equal(wire(d,'front','shared').label,'Claims read-only')
  assert.equal(find(d,'shared').type,'external')
  assert.match(result.warnings.join(' '),/external resources/)
})

test('static readers bound inputs, reject unsafe YAML features and keep error text free of supplied values',()=>{
  const cases=[
    ['',/manifest/],
    ['services:\n  web: &shared {image: nginx}',/anchors/],
    ['services:\n  web: *shared',/aliases/],
    ['services:\n  web: !read NEVER_RECORD',/Tags/],
    ['services:\n  web:\n    image: nginx\n    image: NEVER_RECORD',/duplicate/],
    ['services:\n\tweb: {image: redis}',/spaces/],
    ['services:\n  app: {image: NEVER_RECORD',/brackets/],
    ['services:\n  app:\n    image: redis\n      ports: [80]',/indentation/],
    ['services:\n  app:\n    ports: '+('['.repeat(60))+(']'.repeat(60)),/nesting/],
    ['services: {web: {image: nginx}}\n---\nservices: {}',/one Compose file/],
    ['{NEVER_RECORD',/JSON/],
    ['#'.repeat(2097153),/2 MiB/]
  ]
  for(const [source,expected] of cases)assert.throws(()=>readCompose(source),error=>{
    assert.doesNotMatch(error.message,/NEVER_RECORD/)
    return expected.test(error.message)
  })
  const many=Object.fromEntries(Array.from({length:201},(_,i)=>['web'+i,{image:'nginx'}]))
  assert.throws(()=>readCompose(asJSON({services:many})),/200 nodes/)
  const ports=Object.keys(many).slice(0,22)
  const dense=Object.fromEntries(ports.map(id=>[id,{image:'nginx',depends_on:ports.filter(k=>k!==id)}]))
  assert.throws(()=>readCompose(asJSON({services:dense})),/400 connections/)
  assert.throws(()=>readKubernetes('kind: Secret\ndata: {token: NEVER_RECORD}'),/Ingress/)
  assert.throws(()=>readKubernetes(kubeExample+'\n---\n'+kubeExample),/repeated/)
})
