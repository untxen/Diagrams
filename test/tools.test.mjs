import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createBridge,dispatch,tools} from '../mcp.mjs'
import {sourceFormats} from '../docs/src/interop.js'
import {importFormats} from '../docs/src/source-import.js'
import {example,validate} from '../docs/src/model.js'

function offline(t){
  const unexpected=()=>assert.fail('The offline tools must not call a provider.')
  const bridge=createBridge({ask:unexpected,detect:unexpected,enableAI:true})
  t.after(()=>bridge.close())
  return bridge
}

test('MCP imports every inline format into editable documents without pairing',async t=>{
  const {call}=offline(t)
  const formats=tools.find(t=>t.name==='diagram_import').inputSchema.properties.format.enum
  const samples=[...sourceFormats,...importFormats].filter(f=>f.canImport)
  assert.deepEqual(formats,[...samples.map(f=>f.id),'drawio'])
  for(const {id:format,example:source} of samples){
    const {document,warnings}=await call('diagram_import',{source,format,title:'Review copy'})
    assert.equal(validate(document).model.title,'Review copy')
    assert.ok(document.model.edges.length>0,format)
    assert.deepEqual(warnings,[])
    const {text}=await call('diagram_emit',{format:'markdown',document,includeNotes:true})
    const copy=await call('diagram_import',{source:text,format:'markdown'})
    assert.deepEqual(copy.document.model,document.model)
    assert.notEqual(copy.document.id,document.id)
  }
  await assert.rejects(call('diagram_read'),/diagram_pair/)
})

test('MCP review and code export use the supplied graph without returning private notes by default',async t=>{
  const {call}=offline(t),document=example('architecture')
  document.model.nodes[0].notes='InternalRecord'
  const original=structuredClone(document)
  const request={document,from:'web',to:'db'}
  const report=await call('diagram_analyze',{...request,impact:'api'})
  assert.deepEqual(report.route,{nodes:['web','api','db'],edges:['e1','e2']})
  assert.deepEqual(report.impact,{id:'api',upstream:[{id:'web',hops:1},{id:'user',hops:2}],downstream:[{id:'db',hops:1}]})
  assert.equal((await call('diagram_analyze',{document,from:'db',to:'user'})).route,null)
  assert.doesNotMatch(JSON.stringify(report),/Customer|InternalRecord/)
  for(const format of [...sourceFormats.map(f=>f.id),'drawio','sequence']){
    const output=await call('diagram_emit',{document,format})
    assert.ok(output.mime&&output.extension&&output.text&&Array.isArray(output.warnings))
    assert.doesNotMatch(output.text,/InternalRecord/)
  }
  const sequence=await call('diagram_emit',{...request,format:'sequence'})
  assert.match(sequence.text,/^sequenceDiagram/)
  assert.doesNotMatch(sequence.text,/Customer/)
  assert.match((await call('diagram_emit',{document,format:'markdown',includeNotes:true})).text,/InternalRecord/)
  assert.deepEqual(document,original)
})

test('MCP rejects paths, invalid graphs, unsafe source, oversized imports and incomplete routes',async t=>{
  const bridge=offline(t),document=example()
  for(const [name,args] of [
    ['diagram_import',{format:'modules',source:'import "./other"',path:'./other.js'}],
    ['diagram_import',{format:'drawio',source:'<!DOCTYPE mxfile><mxfile/>'}],
    ['diagram_import',{format:'mermaid',source:'flowchart LR\nA-->B\nclick A "https://example.invalid"'}],
    ['diagram_import',{format:'csv',source:'é'.repeat(1024*1024+1)}],
    ['diagram_import',{format:'sql',source:{file:'example.sql'}}],
    ['diagram_analyze',{}],
    ['diagram_analyze',{document,from:'plc'}],
    ['diagram_analyze',{document,impact:'unknown'}],
    ['diagram_emit',{document,format:'markdown',includeNotes:'true'}],
    ['diagram_emit',{document,format:'mermaid',includeNotes:true}],
    ['diagram_emit',{document,format:'sequence',from:'bus',to:'plc'}],
    ['diagram_emit',{document:{...document,revision:-1},format:'dot'}]
  ]){
    const response=await dispatch({id:1,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:args}},bridge)
    assert.equal(response.result.isError,true,name)
    assert.ok(response.result.content[0].text.length<=300)
  }
})

function run(file,args,input='',code=0){
  const result=spawnSync(process.execPath,[file,...args],{cwd:new URL('../',import.meta.url),input,maxBuffer:8*1024*1024,timeout:15000})
  assert.ifError(result.error)
  assert.equal(result.status,code,result.stderr.toString())
  return {out:result.stdout.toString(),bytes:result.stdout,err:result.stderr.toString()}
}
const cli=(args,input,code)=>run('cli.mjs',args,input,code)

test('MCP stdio discards oversized lines, recovers after malformed requests and flushes the last frame',()=>{
  const request=JSON.stringify({jsonrpc:'2.0',id:5,method:'tools/call',params:{name:'diagram_import',arguments:{
    format:'mermaid',source:'flowchart LR\na[Café] --> b[Entry 🚪]'
  }}})
  const badId=JSON.stringify({jsonrpc:'2.0',id:{unexpected:true},method:'ping'})
  const notification=JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})
  const {out,err}=run('mcp.mjs',[],[' '.repeat(8*1024*1024+1),'{',badId,notification,request].join('\r\n'))
  assert.equal(err,'')
  const replies=out.trim().split('\n').map(line=>JSON.parse(line))
  assert.equal(replies.length,4)
  assert.equal(replies[0].error.code,-32600)
  assert.equal(replies[1].error.code,-32700)
  assert.equal(replies[2].id,null)
  assert.equal(replies[2].error.code,-32600)
  assert.equal(replies[3].id,5)
  const {document}=JSON.parse(replies[3].result.content[0].text)
  assert.deepEqual(document.model.nodes.map(n=>n.label),['Café','Entry 🚪'])
})

function workspace(t){
  const dir=mkdtempSync(join(tmpdir(),'diagrams-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return name=>join(dir,name)
}

test('MCP and CLI exchange editable draw.io XML with opt-in notes and manual positions',async t=>{
  const {call}=offline(t),document=example('c4-container'),file=workspace(t)
  document.model.nodes[1].notes='InternalRecord'
  document.view.placements[1].pinned=true
  const output=await call('diagram_emit',{format:'drawio',document,includeNotes:true})
  assert.equal(output.mime,'application/xml')
  assert.match(output.text,/diagramNotes="InternalRecord"/)
  writeFileSync(file('design.drawio'),output.text)
  const d=JSON.parse(cli(['convert',file('design.drawio')]).out)
  assert.deepEqual(d.model,document.model)
  assert.deepEqual(d.view,document.view)
  const {out}=cli(['convert','--to','drawio'],JSON.stringify(d))
  assert.doesNotMatch(out,/InternalRecord/)
  const copy=await call('diagram_import',{format:'drawio',source:out,title:'Clean copy'})
  assert.equal(copy.document.model.title,'Clean copy')
  assert.deepEqual(copy.document.view,document.view)
})

test('CLI discovers templates and converts files or UTF-8 streams with diagnostics only on stderr',t=>{
  const file=workspace(t)
  assert.ok(JSON.parse(cli(['templates','video','streaming']).out).some(t=>t.id==='youtube'))
  const spec=file('Web app.md')
  assert.equal(cli(['convert','--template','web','-o',spec]).out,'')
  assert.match(readFileSync(spec,'utf8'),/^# Web platform/)
  const d=JSON.parse(cli(['convert',spec]).out)
  assert.deepEqual(d.model,example('architecture').model)
  const openapi=importFormats.find(f=>f.id==='openapi').example
  const api=JSON.parse(cli(['convert','--from','openapi','-'],openapi).out)
  assert.equal(api.model.title,'Bookshop API')
  const manifest=importFormats.find(f=>f.id==='manifest').example
  const extension=JSON.parse(cli(['convert','--from','manifest'],manifest).out)
  assert.ok(extension.model.nodes.some(n=>n.label==='Extension host'))
  const {out,err}=cli(['convert','--from','arrows','--to','mermaid'],'\ufeffCafé -> Entry 🚪')
  assert.match(out,/^flowchart LR/)
  assert.match(out,/Café/)
  assert.match(out,/Entry 🚪/)
  assert.match(err,/Markdown/)
})

test('CLI analyzes only explicitly selected JS and TS files using relative names',t=>{
  const file=workspace(t)
  writeFileSync(file('start.ts'),'import "./api"; import "./missing"; throw Error("Never execute this")')
  writeFileSync(file('api.ts'),'export const ok=true')
  writeFileSync(file('missing.ts'),'export const skipped=true')
  const {out,err}=cli(['convert',file('start.ts'),file('api.ts')])
  const d=validate(JSON.parse(out))
  assert.deepEqual(d.model.nodes.map(n=>n.label),['start.ts','api.ts'])
  assert.equal(d.model.edges.length,1)
  assert.doesNotMatch(out,/diagrams-test-|Never execute|missing.ts/)
  assert.match(err,/Unresolved/)
})

test('CLI strict review distinguishes observations, unreachable routes and invalid data',()=>{
  const args=['analyze','--template','web','--strict']
  const ok=JSON.parse(cli([...args,'--route','user','db','--impact','api']).out)
  assert.deepEqual(ok.route.nodes,['user','web','api','db'])
  assert.equal(ok.impact.downstream[0].id,'db')
  assert.equal(JSON.parse(cli([...args,'--route','db','api'],'',2).out).route,null)
  const diagram=JSON.stringify(example('flow'))
  assert.deepEqual(JSON.parse(cli(['analyze','--strict'],diagram,2).out).unlabeled,['e0'])
  assert.deepEqual(JSON.parse(cli(['analyze'],diagram).out).unlabeled,['e0'])
  const warning=JSON.parse(cli(['analyze','--strict','--from','csv'],'a,b,Request',2).out)
  assert.match(warning.warnings[0],/header/)
  assert.deepEqual(warning.unlabeled,[])
  assert.match(cli(['analyze','--strict'],'{',1).err,/Invalid diagram JSON/)
  assert.match(cli(['convert','--from','csv'],'a'.repeat(2*1024*1024+1),1).err,/2 MiB/)
})

test('CLI exports SVG, sequences, HTML and binary PDF while keeping notes opt-in',t=>{
  const file=workspace(t),d=example('architecture')
  d.model.nodes[0].notes='PrivateRecord'
  const input=JSON.stringify(d)
  const svg=cli(['convert','--to','svg'],input).out
  assert.match(svg,/^<svg/)
  assert.doesNotMatch(svg,/PrivateRecord|animateMotion/)
  const route=['--route','api','db']
  const animation=cli(['convert','--to','animated-svg',...route],input).out
  assert.equal(animation.match(/<animateMotion/g).length,1)
  const sequence=cli(['convert','--to','sequence',...route],input).out
  assert.match(sequence,/^sequenceDiagram/)
  assert.doesNotMatch(sequence,/Customer/)
  assert.doesNotMatch(cli(['convert','--to','html'],input).out,/PrivateRecord/)
  assert.match(cli(['convert','--to','html','--notes'],input).out,/PrivateRecord/)
  const pdf=file('report.pdf')
  assert.equal(cli(['convert','-o',pdf],input).out,'')
  const bytes=readFileSync(pdf)
  assert.deepEqual(bytes,cli(['convert','--to','pdf'],input).bytes)
  assert.match(bytes.toString('latin1'),/^%PDF-1\.7[\s\S]+%%EOF\n$/)
  d.model.nodes[0].label='Entry 🚪'
  assert.match(cli(['convert','--to','pdf'],JSON.stringify(d),1).err,/browser fonts/)
})

test('CLI leaves inputs and existing output files intact on failures',t=>{
  const file=workspace(t),src=file('source.json'),dest=file('output.md')
  const input=JSON.stringify(example())
  writeFileSync(src,input)
  writeFileSync(dest,'Original file')
  assert.match(cli(['convert',src,'-o',src],'',1).err,/different/)
  assert.equal(readFileSync(src,'utf8'),input)
  assert.equal(cli(['convert','-o',dest],'{}',1).out,'')
  assert.equal(readFileSync(dest,'utf8'),'Original file')
  assert.match(cli(['convert','--to','png'],input,1).err,/--to/)
  assert.match(cli(['convert','--template','web',src],'',1).err,/--template/)
})

test('Mermaid tool reads and edits all chart families without opening local drafts',async t=>{
  const {call}=offline(t)
  const list=await call('diagram_chart',{})
  assert.equal(list.length,40)
  for(const {id} of list){
    const sample=await call('diagram_chart',{id})
    assert.ok(sample.form.fields.length&&sample.source)
  }
  const task=await call('diagram_chart',{id:'gantt',values:{name:'Review pilot',duration:'4',after:'check'}})
  assert.match(task.source,/Review pilot .*after check, 4d/)
  await assert.rejects(call('diagram_chart',{id:'gantt',values:{unknown:'ignored'}}))
  await assert.rejects(call('diagram_chart',{id:'gantt',source:'a'.repeat(50001)}))
})
