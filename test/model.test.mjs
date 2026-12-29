import test from 'node:test'
import assert from 'node:assert/strict'
import {chain,empty,example,layout,propose,kinds,validate} from '../docs/src/model.js'
import {vector} from '../docs/src/draw.js'
import {argsFor,makePrompt} from '../provider.mjs'
import {patch} from './sample.mjs'

test('all profiles create valid, serializable documents',()=>{
  for(const kind of Object.keys(kinds)){
    const d=example(kind)
    assert.deepEqual(validate(JSON.parse(JSON.stringify(d))),d)
    assert.ok(vector(d).startsWith('<svg'))
    const saved=structuredClone(d)
    assert.deepEqual(layout(d),saved)
  }
})
test('chain merges names across lines, and escapes SVG labels',()=>{
  const d=chain('Web -> API -> Data; App → API → Data')
  assert.equal(d.model.nodes.length,4)
  assert.equal(d.model.edges.length,3)
  d.model.nodes[0].label='<script>alert(1)</script>'
  const v=vector(d)
  assert.ok(v.includes('&lt;script&gt;'))
  assert.ok(!v.includes('<script>'))
  assert.throws(()=>chain('Web'))
  assert.throws(()=>chain('x -> x'))
})
test('patch adds a branch without moving an existing node',()=>{
  const original=example()
  const {next}=propose(original,patch,['bus'])
  assert.equal(next.model.nodes.length,6)
  assert.equal(next.model.edges.length,5)
  assert.deepEqual(next.view.placements.slice(0,5),original.view.placements)
  assert.equal(original.model.nodes.length,5)
  assert.throws(()=>propose(original,patch,['plc']))
  assert.throws(()=>propose(next,patch,['bus']))
})
test('malformed changes fail atomically',()=>{
  const d=example(), snapshot=JSON.stringify(d)
  for(const bad of [{extra:'hidden'},{removeNodes:['plc']},{removeNodes:['hist']},{removeEdges:['missing']},{outcome:'clarify'},{putNodes:[]},{title:''},{kind:'flow'},{putEdges:[{...patch.putEdges[0],source:'oops'}]}]){
    assert.throws(()=>propose(d,{...patch,...bad}))
    assert.equal(JSON.stringify(d),snapshot)
  }
  assert.throws(()=>validate({...d,revision:-1}))
  assert.throws(()=>validate({...d,schemaVersion:'9'}))
})
test('empty canvas generation and ambiguity',()=>{
  const d=example('flow')
  const create={...patch,kind:'flow',title:d.model.title,putNodes:d.model.nodes,putEdges:d.model.edges}
  assert.deepEqual(propose(empty(),create).next.model,d.model)
  const clarify={...patch,outcome:'clarify',question:'Where?',title:'',putNodes:[],putEdges:[]}
  assert.equal(propose(d,clarify).question,'Where?')
})
test('only allowlisted provider commands, data is transmitted as text',()=>{
  assert.throws(()=>argsFor('unknown'))
  const prompt='An example with "quotes" and <tags>'
  const input=makePrompt({document:example(),selection:[],prompt})
  assert.equal(JSON.parse(input.split('\n').at(-1)).request,prompt)
  for(const id of ['codex','claude'])assert.equal(argsFor(id).includes(prompt),false)
  assert.ok(argsFor('codex').includes('read-only'))
  assert.ok(argsFor('claude').includes('--restricted'))
})
