import test from 'node:test'
import assert from 'node:assert/strict'
import {charts} from '../docs/src/charts.js'
import {chartForm,addChartItem} from '../docs/src/chart-fields.js'
import {parseSource} from '../docs/src/interop.js'

const chart=id=>charts.find(c=>c.id===id)
const add=(id,values={},source=chart(id).source)=>addChartItem(chart(id),source,values)
const field=(id,name,source)=>chartForm(chart(id),source).fields.find(f=>f.name===name)

test('every studio starter has a repeatable, non-destructive add form',()=>{
  for(const starter of charts){
    const original=structuredClone(starter)
    const {fields,label}=chartForm(starter)
    assert.match(label,/^Add /)
    assert.ok(fields.length>0&&fields.length<=8,starter.id)
    assert.equal(fields.length,new Set(fields.map(f=>f.name)).size)
    const values=Object.fromEntries(fields.map(f=>[f.name,f.value]))
    const next=addChartItem(starter,starter.source,values)
    assert.equal(next,addChartItem(starter))
    assert.ok(next.length>starter.source.length,starter.id)
    assert.ok(addChartItem(starter,next).length>next.length)
    assert.doesNotMatch(next,/undefined|NaN|\[object Object\]/)
    assert.deepEqual(starter,original)
    const commented='%% Original design\r\n'+starter.source.replaceAll('\n','\r\n')+'\r\n%% Keep this comment\r\n'
    const inserted=addChartItem(starter,commented)
    assert.ok(inserted.includes('%% Original design\r\n'))
    assert.ok(inserted.includes('%% Keep this comment\r\n'))
    assert.doesNotMatch(inserted,/(?<!\r)\n/)
    if(starter.id!=='json'){
      const old=commented.split('\r\n'),updated=inserted.split('\r\n')
      let i=0
      for(const row of updated)if(row===old[i])i++
      assert.equal(i,old.length,starter.id)
    }
  }
})

test('Gantt date, status, duration, dependency, milestone and section controls use actual task IDs',()=>{
  assert.equal(field('gantt','start').type,'date')
  assert.deepEqual(field('gantt','after').options.map(o=>o[0]),['','ingest','check','ui','test','ship'])
  const first=add('gantt',{section:'Index',name:'Review sample',start:'2027-01-11',status:'active',duration:5,unit:'h'})
  assert.match(first,/Review sample :active, task1, 2027-01-11, 5h\n  section Application/)
  assert.ok(field('gantt','after',first).options.some(([k,v])=>k==='task1'&&v==='After Review sample'))
  const second=add('gantt',{section:'Release',name:'Approve',after:'task1',status:'milestone',duration:0},first)
  assert.match(second,/section Release\n  Approve :milestone, task2, after task1, 0d$/)
  assert.throws(()=>add('gantt',{after:'unknown'}),/valid option/)
  assert.throws(()=>add('gantt',{start:'2027-02-29'}),/valid start date/)
  assert.throws(()=>add('gantt',{duration:-1}),/whole number/)
  assert.throws(()=>add('gantt',{},'gantt\n  dateFormat DD-MM-YYYY'),/dateFormat/)
})

test('millisecond intervals advance from the last timestamp and reject midnight rollover',()=>{
  assert.equal(field('timing','start').type,'time')
  assert.equal(field('timing','section').value,'API')
  const first=add('timing',{name:'Flush',duration:950})
  assert.ok(first.startsWith(chart('timing').source))
  assert.match(first,/Flush :interval1, 09:00:00\.245, 09:00:01\.195$/)
  assert.match(add('timing',{duration:5},first),/09:00:01\.195, 09:00:01\.200$/)
  assert.match(add('timing',{start:'12:00',duration:20}),/12:00:00\.000, 12:00:00\.020/)
  assert.throws(()=>add('timing',{duration:1.5}),/whole number/)
  assert.throws(()=>add('timing',{start:'23:59:59.999',duration:1}),/single day/)
  assert.throws(()=>add('timing',{start:'100:80:78'}),/clock time/)
})

test('planning helpers insert into the selected section, column, actor and swimlane',()=>{
  const timeline=add('timeline',{section:'Pilot',period:'January',name:'Run interviews'})
  assert.match(timeline,/Collect issues\n +: Run interviews\n    February/)
  assert.match(add('timeline',{section:'Operations',period:'August',name:'Expand'}),/section Operations\n    August : Expand$/)
  assert.match(add('journey',{section:'Build',name:'Test',actor:'QA',score:4}),/Test: 4: QA\n  section Review/)
  assert.throws(()=>add('journey',{score:7}),/1 and 5/)
  const card=add('kanban',{column:'In progress',name:'Collect logs'})
  assert.match(card,/    card1\[Collect logs\]\n  done\[Shipped\]/)
  assert.match(add('kanban',{column:'Blocked',name:'Wait for QA'},card),/column1\[Blocked\]\n    card2\[Wait for QA\]$/)
  const swim=add('swimlane',{lane:'Product',name:'Sign off',from:'verify'})
  assert.match(swim,/    step1\["Sign off"\]\n  end\n  subgraph Engineering/)
  assert.match(swim,/verify --> step1$/)
})

test('flowchart actions remain compatible with canvas import and escape punctuation',()=>{
  for(const type of ['flow','activity']){
    const from=type==='flow'?'B':'valid'
    const source=add(type,{from,name:'Send "receipt" [v2]',condition:'A | B',shape:'decision'})
    assert.match(source,/\|".*#124;.*"\| step1\{/)
    const graph=parseSource('mermaid',source).document.model
    assert.equal(graph.nodes.at(-1).type,'decision')
    assert.equal(graph.nodes.at(-1).label,'Send "receipt" [v2]')
    assert.equal(graph.edges.at(-1).label,'A | B')
  }
})

test('messages, transitions, classes and entity relationships support existing and new identifiers',()=>{
  assert.match(add('sequence',{from:'UI',to:'Author',name:'Result',arrow:'-->>'}),/UI-->>Author: Result$/)
  assert.match(add('state',{from:'Failed',to:'[*]',trigger:'terminate'}),/Failed --> \[\*\] : terminate$/)
  assert.match(add('class',{name:'Handler',from:'Plugin',method:'apply()',relation:'<|..'}),/\+apply\(\)\n  \}\n  Plugin <\|\.\. Handler/)
  assert.match(add('er',{name:'CLICK',from:'AD',cardinality:'||--o{',relation:'receives'}),/int ad_id FK\n  \}\n  AD \|\|--o\{ CLICK : "receives"/)
  assert.throws(()=>add('class',{name:'Plugin'}),/unused name/)
  assert.throws(()=>add('sequence',{to:'invalid actor'}),/name starting/)
})

test('data helpers enforce numeric domains, series lengths, unique keys, and acyclic Sankey flows',()=>{
  assert.match(add('pie',{name:'Drafts',value:.5}),/"Drafts" : 0\.5$/)
  assert.throws(()=>add('pie',{name:'Search'}),/new category/)
  assert.throws(()=>add('pie',{value:0}),/number/)
  assert.match(add('xy',{kind:'bar',values:'10, 2.5, 1, 0, 3'}),/bar \[10, 2.5, 1, 0, 3\]$/)
  assert.throws(()=>add('xy',{values:'1, 2'}),/5 numbers/)
  assert.throws(()=>add('radar',{values:'1, NaN, 3, 5'}),/4 numbers/)
  assert.throws(()=>add('quadrant',{x:1.2}),/0 and 1/)
  assert.throws(()=>add('sankey',{from:'Play',to:'Visitors'}),/cycle/)
  assert.match(add('packet',{bits:2,name:'Version'}),/96-97: "Version"$/)
  const result=add('json',{key:'payload',value:'A "quote" and slash \\'})
  const parsed=JSON.parse(result.slice(result.indexOf('{')))
  assert.equal(parsed.payload,'A "quote" and slash \\')
  assert.equal(parsed.search.vector,true)
  assert.throws(()=>add('json',{key:'search'}),/new key/)
})

test('controls reject syntax injection, mismatched source, unsupported options and oversized edits',()=>{
  assert.throws(()=>add('timeline',{name:'Text\n  section New'}),/single line/)
  assert.throws(()=>add('kanban',{name:'Finish] %%{init: config}'}),/single line/)
  assert.throws(()=>add('sequence',{name:'<script>example()</script>'}),/markup/)
  assert.throws(()=>add('activity',{shape:'evil'}),/valid option/)
  assert.throws(()=>add('journey',{},'flowchart LR\nA-->B'),/matching/)
  assert.throws(()=>add('flow',{},'graph TB\n%%'+' '.repeat(49990)),/50,000/)
})
