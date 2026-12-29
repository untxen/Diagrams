import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {createBridge,dispatch} from '../mcp.mjs'
import {example} from '../docs/src/model.js'
import {patch} from './sample.mjs'
import {createTemplate} from '../docs/src/templates.js'

async function start(t,options={}){
  const bridge=createBridge({port:0,...options})
  t.after(()=>bridge.close())
  const {port,pin}=await bridge.call('diagram_pair')
  const request=async(route,body={},token='',origin='https://untxen.github.io')=>{
    const r=await fetch('http://127.0.0.1:'+port+'/api/'+route,{
      method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)
    })
    return {status:r.status,...await r.json()}
  }
  return {bridge,request,pin}
}
test('real child process negotiates stdio, lists tools and creates a graph',async t=>{
  const p=spawn(process.execPath,['mcp.mjs'],{stdio:['pipe','pipe','inherit']})
  t.after(()=>p.kill())
  const replies=createInterface({input:p.stdout})[Symbol.asyncIterator]()
  async function send(id,method,params={}){
    p.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')
    return JSON.parse((await replies.next()).value).result
  }
  const hello=await send(1,'initialize',{protocolVersion:'2025-11-25'})
  assert.ok(hello.capabilities.tools)
  assert.equal(hello.serverInfo.version,'0.4.0')
  assert.deepEqual((await send(2,'tools/list')).tools.map(t=>t.name).sort(),[
    'diagram_analyze','diagram_chart','diagram_create','diagram_emit','diagram_import','diagram_pair',
    'diagram_propose','diagram_read','diagram_status','diagram_template','diagram_templates'
  ])
  const r=await send(3,'tools/call',{name:'diagram_create',arguments:{source:'App -> API'}})
  assert.equal(JSON.parse(r.content[0].text).model.nodes.length,2)
  p.stdin.end()
})
test('origin allowlist, single use PIN, explicit sharing, cancellation of access',async t=>{
  const {bridge,request,pin}=await start(t)
  assert.equal((await request('connect',{code:pin},'','https://invalid.example')).status,403)
  const {key}=await request('connect',{code:pin})
  assert.ok(key)
  assert.equal((await request('connect',{code:pin})).status,403)
  assert.equal((await request('sync')).status,401)
  await assert.rejects(bridge.call('diagram_read'))
  assert.equal((await request('ask',{provider:'codex'},key)).status,403)
  const document=example()
  await request('sync',{document,selection:['bus']},key)
  assert.deepEqual((await bridge.call('diagram_read')).document,document)
  await request('sync',{share:false},key)
  await assert.rejects(bridge.call('diagram_read'))
  await request('disconnect',{},key)
  assert.equal((await request('sync',{},key)).status,401)
})
test('propose over MCP, preview via HTTP, reject stale revisions, acknowledge',async t=>{
  const {bridge,request,pin}=await start(t)
  const {key}=await request('connect',{code:pin}), document=example()
  const submit=()=>bridge.call('diagram_propose',{documentId:document.id,baseRevision:document.revision,proposal:patch})
  await request('sync',{document,selection:[]},key)
  assert.equal((await submit()).status,'pending')
  await assert.rejects(submit())
  document.revision++
  assert.equal((await request('sync',{document,selection:[]},key)).status,'stale')
  await submit()
  const r=await request('sync',{},key)
  assert.deepEqual(r.pending.proposal,patch)
  await request('sync',{ticket:r.pending.ticket,status:'accepted'},key)
  assert.equal((await bridge.call('diagram_status')).status,'accepted')
  const fail=await dispatch({id:9,jsonrpc:'2.0',method:'tools/call',params:{name:'wrong'}},bridge)
  assert.equal(fail.error.code,-32602)
})
test('both provider routes with simulated model responses',async t=>{
  const {request,pin}=await start(t,{enableAI:true,detect:async()=>'ready',ask:async()=>patch})
  const {key}=await request('connect',{code:pin})
  const caps=await request('capabilities',{},key)
  assert.deepEqual(caps.providers,['codex','claude'])
  for(const provider of caps.providers){
    const r=await request('ask',{provider,document:example(),prompt:'Add a historian',selection:[]},key)
    assert.deepEqual(r.proposal,patch)
  }
  assert.equal((await request('ask',{provider:'other'},key)).status,403)
})
test('discovery distinguishes a signed-out CLI from a usable provider',async t=>{
  const {request,pin}=await start(t,{enableAI:true,detect:async n=>n==='codex'?'ready':'login'})
  const {key}=await request('connect',{code:pin})
  const caps=await request('capabilities',{},key)
  assert.deepEqual(caps.providers,['codex'])
  assert.deepEqual(caps.states,{codex:'ready',claude:'login'})
})
test('MCP reads the edited template and withdraws access when sharing ends',async t=>{
  const {bridge,request,pin}=await start(t)
  const {key}=await request('connect',{code:pin}), document=createTemplate('youtube')
  document.model.title='Our streaming service'
  await request('sync',{document,selection:['api']},key)
  const live=await bridge.call('diagram_read')
  assert.equal(live.document.model.title,document.model.title)
  assert.equal(live.template.author,'YouTube')
  assert.deepEqual(live.selection,['api'])
  await request('sync',{share:false},key)
  await assert.rejects(bridge.call('diagram_read'))
})
