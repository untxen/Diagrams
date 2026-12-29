import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {defaults, esc, integer, nums, step} from '../docs/src/algo-core.js'
import {lessons,byId,featured,categories,findLessons} from '../docs/src/algo-catalog.js'
import {paths} from '../docs/src/algo-paths.js'
import {runTrace,pairedTrace,comparable,readLink,shareLink,frameAt,lastIndex} from '../docs/src/algo-player.js'
import {illustration,traceJSON,replayHTML} from '../docs/src/algo-export.js'

const base='https://example.test/Diagrams/algorithms.html?practice'
const get=(id,change)=>runTrace(byId.get(id),change)
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')

test('each example computes independent, narrated SVG steps with matching pseudocode',()=>{
  assert.equal(lessons.length,byId.size)
  assert.ok(lessons.length>=182)
  for(const a of lessons) {
    assert.match(a.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.ok(['Beginner','Intermediate','Advanced'].includes(a.level),a.id)
    for(const key of ['name','why','category','summary','time','space','tags'])assert.ok(a[key]?.trim(),a.id+' '+key)
    assert.ok(a.examples.length>=2&&a.legend.length&&a.fields.length,a.id)
    assert.equal(new Set(a.fields.map(f=>f.key)).size,a.fields.length)
    for(const ex of [{},...a.examples]) {
      const trace=runTrace(a,ex.values)
      const {frames}=trace
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      assert.ok(Object.keys(ex.values||{}).every(k=>Object.hasOwn(trace.input,k)),a.id+' preset')
      for(const [i,f] of frames.entries()) {
        const label=`${a.id} · ${ex.name||'default'} · ${i+1}`
        assert.ok(f.title?.trim()&&f.text?.trim(),label)
        assert.ok(Number.isInteger(f.line)&&a.code[f.line],label)
        assert.ok(Object.keys(f.stats).length,label)
        const svg=a.draw(f,'test')
        assert.match(svg,/<(text|path|circle|g|rect)\b/,label)
        assert.doesNotMatch(svg,/\bNaN\b|undefined/,label)
        assert.doesNotMatch(svg,/<script\b|<foreignObject\b|\son\w+=|javascript:|<svg\b/i,label)
      }
    }
  }
})

test('filters match terms, difficulty, bookmarks, unviewed work and recent order',()=>{
  assert.ok(findLessons({query:'red black'}).some(a=>a.id==='red-black-insert'))
  assert.ok(findLessons({query:'bresenham line'}).some(a=>a.id==='bresenham-line'))
  assert.equal(findLessons({category:'Sorting'}).length,19)
  assert.equal(findLessons({level:'Advanced',collection:'starred',starred:['binary-search','red-black-insert']})[0].id,'red-black-insert')
  assert.equal(findLessons({collection:'unseen',viewed:['binary-search']}).length,lessons.length-1)
  assert.deepEqual(findLessons({collection:'recent',recent:['hanoi','not-real','fabrik']}).map(a=>a.id),['hanoi','fabrik'])
  for(const a of lessons)assert.ok(findLessons({query:a.id}).includes(a),a.id)
  assert.ok(featured.length>=6)
})

test('every guided learning path has a valid order and a prompt for each step',()=>{
  assert.equal(paths.length,new Set(paths.map(p=>p.id)).size)
  for(const path of paths){
    assert.ok(path.items.length>=3)
    const seen=new Set()
    for(const [id,prompt] of path.items) {
      assert.ok(byId.has(id)&&!seen.has(id)&&prompt.length>25,path.id+' '+id)
      seen.add(id)
    }
  }
})

test('comparisons share inputs, accept different step counts and hold the final pose',()=>{
  let pairs=0
  for(const a of lessons)for(const b of lessons) {
    if(!comparable(a,b))continue
    assert.ok(comparable(b,a))
    const primary=runTrace(a),secondary=pairedTrace(primary,b)
    const common=Object.keys(primary.input).filter(k=>Object.hasOwn(secondary.input,k))
    assert.ok(common.length>0,a.id+' and '+b.id)
    for(const k of common)assert.equal(secondary.input[k],primary.input[k])
    const max=lastIndex(primary,secondary)
    assert.equal(frameAt(primary,max),primary.frames.at(-1))
    assert.equal(frameAt(secondary,max),secondary.frames.at(-1))
    if(a.id<b.id)pairs++
  }
  assert.ok(pairs>=250)
  assert.throws(()=>pairedTrace(get('ccd'),byId.get('binary-search')))
  assert.throws(()=>pairedTrace(get('quick-sort'),byId.get('quick-sort')))
  assert.throws(()=>pairedTrace(get('linear-search',{values:'8, 1, 4'}),byId.get('binary-search')),/ascending/)
})

test('a shared link rebuilds the exact trace and keeps custom inputs in the fragment',()=>{
  for(const id of ['inverse-kinematics','red-black-insert','bresenham-line','a-star','kmp','merge-sort','fabrik']) {
    const trace=get(id,byId.get(id).examples[0].values)
    const second=pairedTrace(trace,byId.get({'merge-sort':'quick-sort','fabrik':'ccd'}[id]))
    const index=Math.min(8,lastIndex(trace,second))
    const url=shareLink(base,trace,second,index)
    assert.ok(!new URL(url).search.includes('practice'))
    const saved=readLink(url,byId)
    assert.deepEqual(saved.trace,trace)
    assert.deepEqual(saved.second,second)
    assert.equal(saved.index,index)
    for(const {key} of trace.lesson.fields)assert.equal(new URL(url).searchParams.has(key),false)
  }
  const link=base+'&algorithm=binary-search'
  assert.equal(readLink(link+'&step=-100',byId).index,0)
  assert.equal(readLink(link+'&step=9999',byId).index,get('binary-search').frames.length-1)
  for(const extra of ['&algorithm=unexpected','&algorithm=binary-search&compare=bogus','&algorithm=ccd#x=1%0a','&algorithm=binary-search#values=%3csvg%3e','&algorithm=ccd#x='+'9'.repeat(700)]) {
    assert.throws(()=>readLink(base+extra,byId),extra.slice(0,40))
  }
})

test('shared parsing rejects partial and oversized values and snapshots keep their own state',()=>{
  assert.deepEqual(nums(' 1,  2 -3 +4 '),[1,2,-3,4])
  assert.deepEqual(nums('',0),[])
  for(const raw of ['10,',',3','3,,4','4.1','2 3a','0x10','1e3','1 '.repeat(17)])assert.throws(()=>nums(raw))
  assert.throws(()=>integer('NaN',0,3))
  const state={a:[1]},frames=[],stats={count:0}
  step(frames,'A','One',0,stats,state)
  state.a[0]=4;stats.count=1
  assert.deepEqual(frames[0].state.a,[1])
  assert.equal(frames[0].stats.count,0)
  assert.throws(()=>step(Array(1500),'B','Two',0,stats,state))
  assert.ok(Object.keys(defaults(byId.get('dijkstra'))).includes('edges'))
})

test('SVG, trace JSON and standalone replay preserve explanations and escape markup',()=>{
  const a=get('binary-search'),b=pairedTrace(a,byId.get('linear-search'))
  const sample='</script><script>unexpected()</script><a href="?">'
  a.frames[0].text=sample
  const svg=illustration(a,b,0)
  assert.ok(svg.includes(esc(sample))&&svg.includes('Linear search'))
  assert.doesNotMatch(svg,/<script|<foreignObject|onload=/i)
  const html=replayHTML(a,b,0)
  assert.equal(html.match(/<script\b/g).length,2)
  assert.equal(html.match(/<\/script>/g).length,2)
  assert.doesNotMatch(html,/<script src|<iframe|eval\(|fetch\(|localStorage|<script>unexpected/)
  const data=JSON.parse(html.match(/id="data">(.+?)<\/script>/s)[1])
  assert.equal(data[0].steps[0].text,sample)
  const json=JSON.parse(traceJSON(a,b,2))
  assert.equal(json.runs[0].frames[0].text,sample)
  assert.equal(json.index,2)
  assert.equal(json.runs.length,2)
  assert.ok(traceJSON(get('dijkstra'),null,0).includes('∞'))
})

test('editor and published lesson links resolve to the current catalog',async()=>{
  const editor=await read('docs/index.html')
  assert.ok(editor.includes('id="algorithms"')&&editor.includes('id="algorithmLab"'))
  const markdown=await read('README.md')
  for(const [n,label] of [[lessons.length,'playable algorithms'],[categories.length,'algorithm topics'],[paths.length,'learning paths'],
    [lessons.reduce((n,a)=>n+1+a.examples.length,0),'built-in inputs']]) assert.ok(markdown.includes(n+' '+label),label)
  for(const [,url] of markdown.matchAll(/\((https:\/\/untxen.github.io\/Diagrams\/algorithms.html[^)]*)\)/g)){
    const p=new URL(url).searchParams
    if(p.has('algorithm'))readLink(url,byId)
    if(p.has('path'))assert.ok(paths.some(route=>route.id===p.get('path')))
  }
})
