import test from 'node:test'
import assert from 'node:assert/strict'
import {deflateRawSync} from 'node:zlib'
import {parseDrawio,emitDrawio} from '../docs/src/drawio.js'
import {edge,example,validate} from '../docs/src/model.js'
import {geometry,vector,esc} from '../docs/src/draw.js'
import {templates,createTemplate} from '../docs/src/templates.js'

const graph=body=>'<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>'+body+'</root></mxGraphModel>'
const page=body=>'<mxfile><diagram name="System &amp; data">'+body+'</diagram></mxfile>'
const packed=text=>deflateRawSync(text).toString('base64')
const node=(d,id)=>d.model.nodes.find(n=>n.id===id)
const point=(d,id)=>d.view.placements.find(p=>p.id===id)
const boxes='<mxCell id="a" parent="1" vertex="1" value="A"><mxGeometry x="-60" y="12" width="184" height="94" as="geometry"/></mxCell>'+
  '<mxCell id="b" parent="1" vertex="1" value="B"><mxGeometry x="270" y="12" width="184" height="94" as="geometry"/></mxCell>'

test('every template retains its model and view in a new editable document',async()=>{
  for(const t of templates){
    const orig=createTemplate(t.id),before=structuredClone(orig)
    const xml=emitDrawio(orig,{includeNotes:true})
    const {document,warnings}=await parseDrawio(xml)
    assert.deepEqual(document.model,orig.model,t.id)
    assert.deepEqual(document.view,orig.view,t.id)
    assert.deepEqual(warnings,[],t.id)
    assert.notEqual(document.id,orig.id)
    assert.equal(document.revision,0)
    assert.equal(document.templateId,undefined)
    assert.deepEqual(orig,before)
  }
})

test('native cells have relative group geometry, editable data, distinct parallel edges and opt-in notes',async()=>{
  const d=example('c4-container')
  d.model.title='Orders & "returns" 🛒'
  Object.assign(node(d,'api'),{label:"Buyer’s <API> 'A'\n🚀",detail:'\tRules & limits',notes:'private\r\nline two'})
  node(d,'db').notes=''
  Object.assign(d.view,{direction:'TB',theme:'blueprint',routing:'orthogonal'})
  Object.assign(point(d,'scope'),{shape:'hexagon',pinned:true})
  for(const [i,shape] of ['auto','ellipse','rectangle','pill'].entries())d.view.placements[i+1].shape=shape
  d.model.nodes.reverse()
  d.view.placements.unshift(d.view.placements.pop())
  d.model.edges.push({...edge('web','api','Run','command','run'),protocol:'HTTP'},
    {...edge('api','web','','event','publish'),protocol:'Kafka'},
    {...edge('api','web','TLS','data','same'),protocol:'tls'})
  const xml=emitDrawio(d),g=geometry(d),api=g.get('api'),group=g.get('scope')
  assert.match(xml,/^<mxfile [^>]+compressed="false"/)
  assert.match(xml,/shape=hexagon;[^"]+container=1;/)
  assert.match(xml,/label="Run · HTTP"/)
  assert.match(xml,/edge="1" parent="scope" source="web" target="api"/)
  assert.match(xml,/edge="1" parent="1" source="user" target="web"/)
  assert.match(xml,/dashed=1;/)
  assert.match(xml,/<Array as="points"><mxPoint /)
  assert.ok(xml.includes('<mxGeometry x="'+(api.x-group.x)+'" y="'+(api.y-group.y)+'" width="'+api.w+'" height="'+api.h+'"'))
  assert.doesNotMatch(xml,/private|diagramNotes|<API>|<svg|html=1/)
  assert.doesNotMatch(emitDrawio(d,{includeNotes:'false'}),/private|diagramNotes/)
  const without=(await parseDrawio(xml)).document
  assert.ok(without.model.nodes.every(n=>!Object.hasOwn(n,'notes')))
  const {document,warnings}=await parseDrawio(emitDrawio(d,{includeNotes:true}))
  assert.deepEqual(document.model,d.model)
  assert.deepEqual(document.view,d.view)
  assert.deepEqual(warnings,[])
})

test('draw.io edits to the visible label, shape, terminal and group position take effect on import',async()=>{
  const d=example('c4-container'),b=geometry(d).get('scope')
  point(d,'api').shape='ellipse'
  const xml=emitDrawio(d).replace('label="Orders API"','label="New API"')
    .replace('shape=ellipse;','shape=hexagon;')
    .replace('source="user" target="web"','source="user" target="db"')
    .replace('x="'+b.x+'" y="'+b.y+'"','x="'+(b.x+100)+'" y="'+(b.y-40)+'"')
  const {document}=await parseDrawio(xml)
  assert.equal(node(document,'api').label,'New API')
  assert.equal(point(document,'api').shape,'hexagon')
  assert.equal(document.model.edges[0].target,'db')
  for(const id of ['api','web','db']){
    assert.equal(point(document,id).x,point(d,id).x+100)
    assert.equal(point(document,id).y,point(d,id).y-40)
  }
})

test('foreign XML supports object wrappers, HTML text, nested groups, relative geometry and edge labels',async()=>{
  const body=[
    '<UserObject id="API" label="&lt;b&gt;Book&lt;/b&gt;&lt;br/&gt;A &amp;amp; B"><mxCell vertex="1" parent="lane" style="shape=hexagon;html=1;">',
    '<mxGeometry relative="1" x="0.5" y="0.25" width="120" height="60" as="geometry"><mxPoint x="-10" y="-3" as="offset"/></mxGeometry></mxCell></UserObject>',
    '<object id="api" label="Stock?"><mxCell vertex="1" parent="lane" style="rhombus;whiteSpace=wrap;"><mxGeometry x="420.25" y="25.9" as="geometry"/></mxCell></object>',
    '<mxCell id="lane" vertex="1" parent="outer" style="swimlane;" value="Shop"><mxGeometry x="25" y="10" width="600" height="400" as="geometry"/></mxCell>',
    '<mxCell id="outer" vertex="1" parent="1" value="Site" style="group;"><mxGeometry x="-60" y="50" width="700" height="600" as="geometry"/></mxCell>',
    '<mxCell id="2" vertex="1" parent="1" style="shape=cylinder3;" value="Data &#x1F4BE;"><mxGeometry x="870" y="90" as="geometry"/></mxCell>',
    '<mxCell id="caption" vertex="1" parent="arrow" value="Test" style="edgeLabel;html=1;"/>',
    '<mxCell id="arrow" edge="1" source="API" target="api" parent="lane" style="edgeStyle=orthogonalEdgeStyle;"/>',
    '<mxCell id="save" edge="1" source="2" target="api" style="dashed=1;startArrow=classic;endArrow=none;edgeStyle=orthogonalEdgeStyle;"/>'
  ].join('\n')
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<!-- sample -->'+page(graph(body))
  const {document:d,warnings}=await parseDrawio(xml)
  validate(d)
  assert.equal(d.model.title,'System & data')
  assert.equal(d.model.kind,'flow')
  assert.equal(d.view.routing,'orthogonal')
  const [book,stock,lane,outer,db]=d.model.nodes
  assert.equal(book.label,'Book A & B')
  assert.notEqual(book.id,'api')
  assert.equal(stock.id,'api')
  assert.equal(stock.type,'decision')
  assert.equal(book.parent,lane.id)
  assert.equal(lane.type,'boundary')
  assert.equal(lane.parent,'')
  assert.equal(outer.type,'boundary')
  assert.equal(db.type,'store')
  assert.equal(db.label,'Data 💾')
  assert.deepEqual(point(d,book.id),{id:book.id,x:255,y:157,pinned:false,shape:'hexagon'})
  assert.equal(point(d,stock.id).x,385)
  assert.equal(point(d,stock.id).y,86)
  assert.deepEqual(d.model.edges,[edge(book.id,stock.id,'Test','flow','arrow'),edge(stock.id,db.id,'','event','save')])
  assert.match(warnings.join(' '),/Nested groups/)
  assert.match(warnings.join(' '),/standard sizes/)
})

test('raw models, encoded XML, CDATA and raw DEFLATE pages import locally with the first page only',async()=>{
  const body=graph(boxes.replace('value="A"','value="90% – 日本語 &amp; 🧪"'))
  const raw=await parseDrawio(body,{title:'From filename'})
  assert.equal(raw.document.model.title,'From filename')
  const generic=await parseDrawio(page(body).replace('System &amp; data','Page-1'),{title:'From filename'})
  assert.equal(generic.document.model.title,'From filename')
  for(const content of [body,esc(body),'<![CDATA['+body+']]>',encodeURIComponent(body),packed(encodeURIComponent(body)),packed(body)]){
    const xml=page(content).replace('</mxfile>','<diagram>not compressed data</diagram></mxfile>')
    const {document:d,warnings}=await parseDrawio(xml)
    assert.equal(d.model.title,'System & data')
    assert.deepEqual(d.model.nodes,raw.document.model.nodes)
    assert.equal(d.model.nodes[0].label,'90% – 日本語 & 🧪')
    assert.deepEqual(d.view,raw.document.view)
    assert.deepEqual(warnings,['Only the first draw.io page was imported.'])
  }
})

test('ports resolve to the parent while unsupported connections, hidden layers and long labels yield warnings',async()=>{
  const body=boxes+[
    '<mxCell id="port" parent="a" vertex="1"><mxGeometry x="1" y="0.5" width="5" height="5" relative="1" as="geometry"/></mxCell>',
    '<mxCell id="hidden" parent="0" visible="0"/><mxCell id="ignored" parent="hidden" vertex="1" value="Secret"/>',
    '<mxCell id="e1" edge="1" source="port" target="b" value="'+('w'.repeat(79)+'🚦').repeat(2)+'"/>',
    '<mxCell id="e2" edge="1" source="b" target="ignored"/>',
    '<mxCell id="e3" edge="1" source="a" target="a"/>',
    '<mxCell id="e4" edge="1" source="b" target="a"/>',
    '<mxCell id="e5" edge="1" source="b" target="a"/>'
  ].join('')
  const {document,warnings}=await parseDrawio(graph(body))
  assert.equal(document.model.nodes.length,2)
  assert.equal(document.model.edges.length,2)
  assert.equal(document.model.edges[0].source,'a')
  assert.equal(document.model.edges[0].label.length,140)
  for(const text of ['ports','Hidden','endpoints','Self-connections','Duplicate','shortened'])assert.match(warnings.join(' '),new RegExp(text))
})

test('links, images, HTML actions, SVG and unknown XML attributes never become executable content',async()=>{
  const html='<script>danger()</script><svg onload="danger()"><title>secret</title></svg><a href="https://invalid.example/">Safe</a>'
  const body=boxes+
    '<object id="constructor" link="javascript:danger()" label="'+esc(html)+'" __proto__="bad"><mxCell parent="1" vertex="1" style="html=1;shape=image;image=https://invalid.example/img;"/></object>'+
    '<mxCell id="raw" vertex="1" value="&lt;img onerror=&quot;danger()&quot;&gt;" style="html=0;"/>'+
    '<svg onload="danger()"><image href="https://invalid.example/img"/></svg>'
  const {document,warnings}=await parseDrawio(graph(body))
  assert.equal(node(document,'constructor').label,'Safe')
  assert.equal(node(document,'raw').label,'<img onerror="danger()">')
  assert.doesNotMatch(JSON.stringify(document),/invalid\.example|javascript:|secret|__proto__/)
  assert.doesNotMatch(vector(document),/<img|<script|<image|<svg onload/)
  assert.doesNotMatch(emitDrawio(document),/<img|<script|<image|<svg|javascript:/)
  assert.match(warnings.join(' '),/Links and images/)
})

test('size limits apply before parsing and while decompressing',async()=>{
  const max=2*1024*1024
  await assert.rejects(parseDrawio(' '.repeat(max+1)),/2 MiB/)
  await assert.rejects(parseDrawio('é'.repeat(max/2+1)),/2 MiB/)
  await assert.rejects(parseDrawio(page(packed(' '.repeat(max+1)))),/2 MiB/)
  await assert.rejects(parseDrawio(page('not:base64')),/decompress/)
  await assert.rejects(parseDrawio(page(packed('%3C%zz'))),/encoding/)
})

test('invalid input fails safely with actionable errors',async()=>{
  for(const [xml,message] of [
    ['<!DOCTYPE file [<!ENTITY test SYSTEM "file:///x">]>'+graph(boxes),/DTD/],
    ['<?xml-stylesheet href="file:///x"?>'+graph(boxes),/declarations/],
    [graph(boxes.replace('value="A"','value="&unknown;"')),/entity/],
    [graph(boxes.replace('value="A"','value="&#xD800;"')),/Invalid/],
    [graph(boxes.replace('value="A"','value="a" value="B"')),/Invalid/],
    [graph(boxes).slice(0,-2),/Invalid/],
    ['<x>'.repeat(40)+'</x>'.repeat(40),/nested/],
    ['<svg/>',/draw.io file/],
    [graph(''),/No nodes/],
    [graph(boxes+boxes),/duplicate/],
    [graph(boxes.replace('x="-60"','x="Infinity"')),/geometry/],
    [graph(boxes.replace('x="-60"','x="-100001"')),/100,000/],
    [graph('<mxCell id="a" parent="b" vertex="1"/><mxCell id="b" parent="a" vertex="1"/>'),/Cyclic/],
    [graph(Array.from({length:201},(_,i)=>'<mxCell id="n'+i+'" vertex="1"/>').join('')),/200 nodes/],
    [graph(boxes+Array.from({length:401},(_,i)=>'<mxCell id="e'+i+'" value="'+i+'" edge="1" source="a" target="b"/>').join('')),/400 connections/]
  ])await assert.rejects(parseDrawio(xml),message)
})
