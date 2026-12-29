import test from 'node:test'
import assert from 'node:assert/strict'
import {validate} from '../docs/src/model.js'
import {geometry,vector} from '../docs/src/draw.js'
import {importFormats,parseImport,parseProject} from '../docs/src/source-import.js'
import {emitSource,parseSource} from '../docs/src/interop.js'

const openAPI=spec=>parseImport('openapi',JSON.stringify({openapi:'3.1.0',...spec}))
const sql=text=>parseImport('sql',text)
const modules=text=>parseImport('modules',text)
const find=(d,name)=>d.model.nodes.find(n=>n.label===name)
function edge(d,from,to){
  return d.model.edges.find(e=>e.source===find(d,from)?.id&&e.target===find(d,to)?.id)
}

test('all local source examples produce editable diagrams and can be saved as Markdown specs',()=>{
  assert.deepEqual(importFormats.map(f=>f.id),['openapi','modules','manifest','sql','compose','kubernetes'])
  for(const f of importFormats){
    assert.ok(f.canImport&&!f.canExport&&f.extension&&f.mime&&f.help)
    const {document:d,warnings}=parseImport(f.id,f.example)
    validate(d)
    assert.deepEqual(warnings,[])
    assert.ok(d.model.nodes.length>=3&&d.model.edges.length>=2)
    assert.doesNotMatch(vector(d),/undefined|NaN|<script/)
    const spec=emitSource('markdown',d,{includeNotes:true})
    assert.deepEqual(parseSource('markdown',spec.text).document.model,d.model)
    const boxes=geometry(d)
    for(const n of d.model.nodes)if(n.parent){
      const b=boxes.get(n.id),p=boxes.get(n.parent)
      assert.ok(b.x>p.x&&b.y>p.y+32&&b.x+b.w<p.x+p.w&&b.y+b.h<p.y+p.h)
    }
    const copy=parseImport(f.id,f.example,{title:'Selected',direction:'TB'}).document
    assert.equal(copy.model.title,'Selected')
    assert.equal(copy.view.direction,'TB')
    assert.notEqual(copy.id,d.id)
  }
})

test('OpenAPI resolves local path, parameter, request, media and response references with escaped pointer tokens',()=>{
  const ref=$ref=>({$ref:'#/components/'+$ref})
  const media=schema=>({content:{'application/json':{schema}}})
  const {document:d,warnings}=openAPI({
    info:{title:'Dispatch API',version:'2.0'},servers:[{url:'https://private.invalid/?key=NEVER_SHOW'}],
    paths:{'/orders/{id}':ref('pathItems/order')},
    components:{
      pathItems:{order:{
        parameters:[ref('parameters/owner')],
        post:{operationId:'createOrder',summary:'Place an order',tags:['Sales','Shipping'],
          requestBody:ref('requestBodies/create'),responses:{201:ref('responses/saved')}}
      }},
      parameters:{owner:{schema:ref('schemas/Customer')}},
      requestBodies:{create:media({allOf:[ref('schemas/Line~1item'),ref('schemas/Offer~0A')]})},
      responses:{saved:media({type:'array',items:ref('schemas/Order')})},
      schemas:{
        'Line/item':{type:'object',properties:{description:{type:'string',example:'NEVER_SHOW'}}},
        'Offer~A':{type:'object',properties:{discount:{type:'number'}}},
        Order:{properties:{buyer:ref('schemas/Customer'),next:ref('schemas/Order')}},
        Customer:{required:['name'],properties:{name:{type:'string'},orders:{type:'array',items:ref('schemas/Order')}}}
      }
    }
  })
  const op='POST /orders/{id}'
  assert.equal(d.model.title,'Dispatch API')
  assert.equal(find(d,op).technology,'createOrder')
  assert.equal(find(d,op).parent,find(d,'Sales').id)
  assert.equal(edge(d,'Dispatch API',op).protocol,'HTTP')
  assert.equal(edge(d,op,'Order').label,'Response 201')
  assert.equal(edge(d,op,'Customer').label,'Parameter')
  assert.equal(edge(d,op,'Line/item').label,'Request')
  assert.equal(edge(d,op,'Offer~A').label,'Request')
  assert.ok(edge(d,'Order','Customer')&&edge(d,'Customer','Order'))
  assert.match(find(d,'Customer').notes,/name · string · required/)
  assert.match(warnings.join(' '),/first tag/)
  assert.match(warnings.join(' '),/Self-references/)
  assert.doesNotMatch(JSON.stringify({d,warnings}),/NEVER_SHOW|private\.invalid/)
})

test('OpenAPI rejects other versions and explains unresolved, external and circular references',()=>{
  const result=openAPI({
    paths:{'/bad':{$ref:'#/paths/~1bad'},'/other':{$ref:'https://private.invalid/secret'}},
    components:{schemas:{Order:{allOf:[{$ref:'#/components/schemas/missing'},{$ref:'#/__proto__'}]}}}
  })
  assert.equal(result.document.model.nodes.length,1)
  assert.match(result.warnings.join(' '),/External/)
  assert.match(result.warnings.join(' '),/circular/i)
  assert.match(result.warnings.join(' '),/resolved/)
  assert.doesNotMatch(JSON.stringify(result),/private\.invalid/)
  assert.throws(()=>openAPI({swagger:'2.0',openapi:undefined}),/OpenAPI 3/)
  assert.throws(()=>openAPI({paths:{}}),/No HTTP operations/)
  assert.throws(()=>parseImport('openapi','{"NEVER_SHOW": }'),e=>/JSON/.test(e.message)&&!e.message.includes('NEVER_SHOW'))
  assert.throws(()=>openAPI({components:{schemas:Object.fromEntries(Array.from({length:201},(_,i)=>['A'+i,{}]))}}),/200/)
})

test('module graphs resolve relative imports, type imports, extension remapping, directories and package names',()=>{
  const files=[
    {name:'src\\main.ts',text:[
      'import type { Order } from "./order.js"',
      'import { create,', '  submit } from "./order"',
      'const tools = require("./tools")',
      'const report = await import("./reports/lazy")',
      'import "@scope/events/client"',
      'export * from "./events"',
      'export { default as logger } from "node:fs/promises"'
    ].join('\n')},
    {name:'src/order.ts',text:'export type Order = { id: string }'},
    {name:'src/events.ts',text:'export * from "@scope/events/sender"'},
    {name:'src/tools/index.mjs',text:'export * from "../events"'},
    {name:'src/reports/lazy.tsx',text:'const mod = require("../order")'},
    {name:'src/reports/module.css',text:'NEVER_SHOW'}
  ]
  const before=structuredClone(files)
  const {document:d,warnings}=parseProject(files)
  assert.equal(d.model.kind,'c4-code')
  assert.equal(find(d,'main.ts').parent,find(d,'src').id)
  assert.equal(find(d,'lazy.tsx').parent,find(d,'src/reports').id)
  assert.equal(edge(d,'main.ts','order.ts').label,'Types · Imports')
  assert.equal(edge(d,'main.ts','index.mjs').label,'Requires')
  assert.equal(edge(d,'main.ts','lazy.tsx').label,'Loads')
  assert.equal(edge(d,'main.ts','events.ts').label,'Re-exports')
  assert.ok(edge(d,'index.mjs','events.ts'))
  assert.ok(edge(d,'lazy.tsx','order.ts'))
  assert.equal(d.model.nodes.filter(n=>n.label==='@scope/events').length,1)
  assert.equal(find(d,'node:fs/promises').technology,'Node.js')
  assert.match(warnings.join(' '),/Only JavaScript/)
  assert.doesNotMatch(JSON.stringify(d),/NEVER_SHOW/)
  assert.deepEqual(files,before)
})

test('module scans skip comments, strings, regexes, dynamic code, URLs and traversal',()=>{
  const {document:d,warnings}=modules([
    '// File: index.ts','// require("DO_NOT_LOAD")','/* export * from "SECRET" */',
    'const s = "import x from \'SECRET\'"',
    'const t = \x60template \x24{"require(\'SECRET\')"}\x60',
    'const r = /require("SECRET")/',
    'module.require("SECRET")',
    'import("https://example.invalid/SECRET")',
    'import(\x60./views/\x24{name}\x60)',
    'import("./" + variable)',
    'import "../SECRET"',
    'throw new Error("DO_NOT_LOAD")',
    'import "./util"; const x = require("react/jsx-runtime");',
    '// File: util.js','export const id=1'
  ].join('\r\n'))
  assert.equal(d.model.edges.length,2)
  assert.ok(edge(d,'index.ts','util.js')&&edge(d,'index.ts','react'))
  assert.match(warnings.join(' '),/Computed/)
  assert.match(warnings.join(' '),/relative imports/)
  assert.match(warnings.join(' '),/URLs/)
  assert.doesNotMatch(JSON.stringify({d,warnings}),/DO_NOT_LOAD|SECRET|example\.invalid/)
})

test('SQL recognizes quoted and qualified identifiers, composite keys, inline keys, and ALTER constraints',()=>{
  const {document:d,warnings}=sql([
    'CREATE SCHEMA sales;',
    'CREATE TABLE sales.lines (',
    '  order_id bigint, sku bigint, count int NOT NULL,',
    '  unit_price numeric(10, 2) DEFAULT 0 CHECK (unit_price > 0),',
    '  CONSTRAINT pk PRIMARY KEY(order_id, sku),',
    '  FOREIGN KEY (order_id, sku) REFERENCES sales.catalog(order_id, sku)',
    ');',
    'ALTER TABLE ONLY sales.lines ADD CONSTRAINT fk FOREIGN KEY (order_id) REFERENCES sales."Order" (id);',
    'CREATE TABLE IF NOT EXISTS sales."Order" (id bigint PRIMARY KEY, buyer integer REFERENCES people.customers);',
    'CREATE TABLE sales.catalog (order_id bigint, sku bigint, PRIMARY KEY (order_id, sku));',
    'CREATE TABLE people.customers (id integer PRIMARY KEY, "Display ""name""" text);',
    'ALTER TABLE sales.catalog ADD COLUMN "buyer, id" bigint REFERENCES people.customers(id);'
  ].join('\n'))
  assert.deepEqual(warnings,[])
  assert.equal(find(d,'Order').parent,find(d,'sales').id)
  assert.equal(find(d,'customers').parent,find(d,'people').id)
  assert.equal(find(d,'Order').type,'store')
  assert.match(find(d,'lines').detail,/PK order_id, sku/)
  assert.match(find(d,'lines').notes,/count · int · required/)
  assert.match(find(d,'customers').notes,/Display "name"/)
  assert.equal(edge(d,'lines','catalog').label,'order_id, sku → order_id, sku')
  assert.equal(edge(d,'lines','Order').label,'order_id → id')
  assert.equal(edge(d,'Order','customers').label,'buyer → id')
  assert.equal(edge(d,'catalog','customers').label,'buyer, id → id')
  assert.equal(d.model.edges.length,4)
})

test('SQL treats comments, defaults, inserts and procedural bodies as data and warns on partial schemas',()=>{
  const {document:d,warnings}=sql([
    '/* ignored /* CREATE TABLE secrets(id int); */ */',
    "CREATE FUNCTION secret() RETURNS void AS $body$ CREATE TABLE SECRET(id int); $body$ LANGUAGE SQL;",
    "CREATE TABLE tree (id int PRIMARY KEY, parent int REFERENCES tree(id),",
    " name varchar(100) default 'SECRET; CREATE TABLE secrets(a int);',",
    ' owner_id int REFERENCES owners(id)); -- ignored',
    "INSERT INTO tree(name) VALUES ('SECRET');",
    'ALTER TABLE tree ADD COLUMN valid boolean, DROP COLUMN name;'
  ].join('\n'))
  assert.equal(d.model.nodes.length,2)
  assert.equal(find(d,'owners').type,'external')
  assert.equal(d.model.edges.length,1)
  assert.match(find(d,'tree').notes,/parent → tree/)
  assert.match(warnings.join(' '),/Self-references/)
  assert.match(warnings.join(' '),/external nodes/)
  assert.match(warnings.join(' '),/Only ADD clauses/)
  assert.doesNotMatch(JSON.stringify({d,warnings}),/secret/i)
})

test('limits and malformed inputs fail early without disclosing source contents',()=>{
  for(const f of importFormats)assert.throws(()=>parseImport(f.id,'é'.repeat(1024*1024+1)),/2 MiB/)
  assert.throws(()=>parseProject([{name:'a.ts',text:' '.repeat(2*1024*1024)},{name:'b.ts',text:'abc'}]),/2 MiB/)
  assert.throws(()=>parseProject([{name:'C:\\private\\index.ts',text:''}]),/relative/)
  assert.throws(()=>parseProject([{name:'../index.ts',text:''}]),/relative/)
  assert.throws(()=>parseProject([{name:'a.ts',text:''},{name:'./a.ts',text:''}]),/Duplicate/)
  assert.throws(()=>parseProject(Array.from({length:201},(_,i)=>({name:i+'.js',text:''}))),/200/)
  assert.throws(()=>modules('// File: example.json\n{}'),/Select JavaScript/)
  assert.throws(()=>sql('SELECT id FROM people;'),/No table/)
  assert.throws(()=>sql('CREATE TABLE x(id int;'),/Close the column/)
  assert.throws(()=>sql('CREATE TABLE x(id int, id bigint);'),/Duplicate column/)
  assert.throws(()=>sql('CREATE TABLE x(id integer); CREATE TABLE x(id integer);'),/Duplicate CREATE/)
  assert.throws(()=>sql('CREATE TABLE x(id int, FOREIGN KEY (id) REFERENCES y(a,b));'),/same number/)
  assert.throws(()=>sql('CREATE TABLE x(id integer);\n/* unfinished'),/Line 2/)
  assert.throws(()=>sql('CREATE TABLE x(id integer);\nALTER TABLE x ADD FOREIGN KEY (id);'),/Line 2.*REFERENCES/)
})
