import assert from 'node:assert/strict'
import test from 'node:test'
import {rackPlan,readPlan,changeDevice,rackStats,rackSVG,deviceMap} from '../docs/src/rack-lab.js'
import {validate} from '../docs/src/model.js'
import {analyze} from '../docs/src/analysis.js'

const chassis=(u,size=1,id='host')=>({id,name:'New server',kind:'compute',u,size,links:[]})

test('Rack presets match their 42U examples, with expansion room and the R28 management reservation',()=>{
  const a=rackPlan('R12'),b=rackPlan('R28')
  const locations=plan=>plan.devices.map(d=>[d.id,d.u,d.size])
  assert.deepEqual(locations(a),[['tora',42,1],['torb',41,1],['mgmt',40,1],['compute',38,2],['storage',36,2],['shelf',32,4]])
  assert.deepEqual(locations(b),[['tor',42,1],['mgmt',41,1],['api',39,2],['a',31,8],['b',23,8],['cache',21,2]])
  assert.deepEqual(rackStats(a),{used:11,held:0,free:31,largest:31,gaps:[{u:1,size:31}]})
  assert.deepEqual(rackStats(b),{used:21,held:1,free:20,largest:20,gaps:[{u:1,size:20}]})
  assert.throws(()=>changeDevice(b,null,chassis(41)),/overlap/)
  assert.deepEqual(rackStats(rackPlan('custom')),{used:0,held:0,free:42,largest:42,gaps:[{u:1,size:42}]})
})

test('A placement uses inclusive unit ranges and must fit one continuous opening',()=>{
  const plan=changeDevice(rackPlan('R12'),null,chassis(12,5))
  assert.deepEqual(rackStats(plan),{used:16,held:0,free:26,largest:15,gaps:[{u:17,size:15},{u:1,size:11}]})
  const taken=new Set(plan.devices.flatMap(d=>Array.from({length:d.size},(_,i)=>d.u+i)))
  for(let u=1;u<=42;u++)for(let size=1;size<=43-u;size++){
    const fits=Array.from({length:size},(_,i)=>u+i).every(slot=>!taken.has(slot))
    const add=()=>changeDevice(plan,null,chassis(u,size,'other'))
    if(fits)assert.equal(rackStats(add()).free,26-size)
    else assert.throws(add,/overlap/)
  }
  for(const [u,size] of [[0,1],[42,2],[5,0],[4.5,2],[1,1.5],[1,43],[1,-1]]){
    assert.throws(()=>changeDevice(plan,null,chassis(u,size,'other')),/whole units/)
  }
  assert.equal(rackStats(plan).free,26)
})

test('A move can reuse its own occupied slots. Deleting or reserving removes related links without changing the prior plan',()=>{
  const rack=rackPlan()
  const shelf=rack.devices.find(d=>d.id==='shelf')
  const moved=changeDevice(rack,'shelf',{...shelf,u:31})
  assert.equal(shelf.u,32)
  assert.deepEqual(rackStats(moved).gaps,[{u:35,size:1},{u:1,size:30}])
  const old=moved.devices.find(d=>d.id==='storage')
  const held=changeDevice(moved,'storage',{...old,kind:'reserve'})
  assert.equal(rackStats(held).held,2)
  assert.equal(held.devices.find(d=>d.id==='storage').links.length,0)
  assert.equal(held.devices.find(d=>d.id==='shelf').links.length,0)
  assert.deepEqual(shelf.links,['storage'])
  const removed=changeDevice(moved,'storage',null)
  assert.equal(rackStats(removed).free,33)
  assert.deepEqual(removed.devices.find(d=>d.id==='shelf').links,[])
  assert.deepEqual(readPlan(JSON.parse(JSON.stringify(moved))),moved)
})

test('Plan import checks IDs, links, positions, types and bounds before editing',()=>{
  const p=rackPlan('custom')
  const row=chassis(1)
  for(const bad of [{id:'123'},{id:'missing target'},{kind:'prototype'},{kind:'constructor'},{name:'  '},
    {name:'a'.repeat(33)},{name:'\uFFFF'},{links:['ghost']},{links:['host']},{links:undefined}]){
    assert.throws(()=>readPlan({...p,devices:[{...row,...bad}]}))
  }
  assert.throws(()=>readPlan({...p,devices:[row,{...row,u:2}]}),/duplicate/)
  assert.throws(()=>readPlan({...p,rack:'fake'}),/42U/)
  assert.throws(()=>readPlan({...p,format:'other'}),/42U/)
  assert.throws(()=>readPlan(null),/42U/)
  const full=Array.from({length:42},(_,i)=>chassis(i+1,1,'row'+i))
  assert.equal(rackStats(readPlan({...p,devices:full})).largest,0)
  assert.throws(()=>readPlan({...p,devices:full.map(d=>({...d,links:full.filter(t=>d!==t).map(t=>t.id)}))}),/400/)
})

test('Exported rack elevations are self-contained and escaped. Interactive previews have a hit target for every unit',()=>{
  const plan=changeDevice(rackPlan(),null,{...chassis(1),name:'A & B <front> "GPU" 🗄'})
  const saved=rackSVG(plan),interactive=rackSVG(plan,'host',true)
  assert.match(saved,/A &amp; B &lt;front&gt; &quot;GPU&quot; 🗄/)
  assert.doesNotMatch(saved,/<front>|data-device|data-slot|data-ghost|<script/)
  assert.match(saved,/U2–31 · 30U available/)
  assert.equal((interactive.match(/data-slot="/g)||[]).length,42)
  assert.match(interactive,/data-device="host"/)
  assert.match(interactive,/data-ghost/)
})

test('The native device map is a new, editable diagram with explicit traffic links, positions and notes',()=>{
  for(const rack of ['R12','R28']){
    const plan=rackPlan(rack),copy=structuredClone(plan)
    const map=validate(deviceMap(plan)),find=id=>map.model.nodes.find(n=>n.id===id)
    assert.notEqual(map.id,deviceMap(plan).id)
    assert.equal(map.model.nodes.length,rack==='R12'?6:5)
    assert.equal(map.model.edges.length,rack==='R12'?6:5)
    const report=analyze(map)
    assert.deepEqual(report.unlabeled,[])
    assert.deepEqual(report.overlaps,[])
    for(const d of plan.devices){
      if(d.kind==='reserve')assert.equal(find(d.id),undefined)
      else{
        assert.ok(find(d.id).technology.startsWith('U'+d.u))
        assert.ok(find(d.id).notes.includes(rack))
        assert.deepEqual(map.model.edges.filter(e=>e.source===d.id).map(e=>e.target),d.links)
      }
    }
    assert.deepEqual(plan,copy)
  }
  assert.throws(()=>deviceMap(rackPlan('custom')),/Add a device/)
  const single=deviceMap(changeDevice(rackPlan('custom'),null,chassis(1,42)))
  assert.equal(single.model.nodes[0].technology,'U1–42 · 42U')
})
