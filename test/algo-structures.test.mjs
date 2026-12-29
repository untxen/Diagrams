import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-structures.js'
import {defaults} from '../docs/src/algo-core.js'

const lesson=id=>algorithms.find(a=>a.id===id)
const trace=(id,input={})=>lesson(id).run({...defaults(lesson(id)),...input})
const run=(id,input={})=>trace(id,input).at(-1).state

test('string and structure examples render with finite coordinates and distinct moving identities',()=>{
  assert.equal(algorithms.length,20)
  for(const a of algorithms) {
    for(const input of [{},...a.examples.map(e=>e.values)]) {
      const frames=trace(a.id,input)
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      for (const f of frames) {
        assert.ok(f.title&&f.text&&a.code[f.line],a.id)
        const svg=a.draw(f,'test')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg\b/,a.id)
        const keys=Array.from(svg.matchAll(/data-move="(.*?)"/g),m=>m[1])
        assert.equal(new Set(keys).size,keys.length,a.id)
      }
    }
  }
})

test('four matchers and anagram windows agree with direct scans, including overlaps',()=>{
  for(const text of ['A','AAAAA','ABABCABABABC','ABaBABA','ABCABCABABABABAA']) {
    for(const pattern of ['A','B','AA','AAA','ABC','ABAB','aB','AABA','ABABC']) {
      if(pattern.length>text.length) continue
      const exact=[],anagrams=[]
      const sort=s=>s.split('').sort().join('')
      for(let j=0;j<=text.length-pattern.length;j++){
        const s=text.slice(j,j+pattern.length)
        if(s===pattern) exact.push(j)
        if(sort(s)===sort(pattern)) anagrams.push(j)
      }
      for(const id of ['naive-string-search','kmp','z-algorithm','horspool']) assert.deepEqual(run(id,{text,pattern}).hits,exact,id+' '+text+' '+pattern)
      assert.deepEqual(run('anagram-window',{text,pattern}).hits,anagrams)
    }
  }
})

test('prefix fallback, longest windows, palindrome centers and run counts agree with exhaustive substrings',()=>{
  for(const text of ['Z','AAAAAA','ABABACA','AABBCCBBAA','BANANA','AbAbaCdEE','POLARBEAR']){
    const pi=[],all=[]
    for(let i=0;i<text.length;i++) {
      let border=0
      for(let k=1;k<=i;k++) if(text.slice(0,k)===text.slice(i+1-k,i+1)) border=k
      pi.push(border)
      for(let j=i+1;j<=text.length;j++) all.push(text.slice(i,j))
    }
    all.sort((a,b)=>b.length-a.length)
    assert.deepEqual(run('prefix-function',{text}).pi,pi)
    assert.equal(run('sliding-window',{text}).result,all.find(s=>new Set(s).size===s.length))
    assert.equal(run('palindrome-expansion',{text}).result,all.find(s=>s===Array.from(s).reverse().join('')))
    const runs=run('run-length-encoding',{text}).runs
    assert.equal(runs.map(s=>s[0].repeat(+s.slice(1))).join(''),text)
    assert.ok(runs.every((s,i)=>i===0||s[0]!==runs[i-1][0]))
  }
})

test('tries distinguish terminal words, internal prefixes and absent branches',()=>{
  for(const [query,result] of [['CART','Found'],['CAR','Found'],['CA','Prefix only'],['CATZ','Absent'],['dog','Absent']]) {
    const {nodes,result:actual}=run('trie-search',{query})
    assert.equal(actual,result)
    assert.equal(nodes.filter(n=>n.word==='CA').length,1)
  }
})

test('stack and circular queue reject overflow, underflow and preserve removal order',()=>{
  const input={operations:'- 1 2 3 4 - 5 - - - -',capacity:'3'}
  for(const id of ['stack','circular-queue']) {
    const last=trace(id,input).at(-1)
    assert.deepEqual(last.state.out,id==='stack'?[3,5,2,1]:[1,2,3,5])
    assert.equal(last.stats.Rejected,3)
    assert.equal(last.state.size,0)
    assert.ok(last.state.slots.every(v=>v===null))
  }
})

test('next greater element is strict and resolves the first larger value',()=>{
  for(const values of [[5],[3,3,4,8,-2,7,9],[7,6,5,4,3,2],[4,2,3,2,1]]) {
    assert.deepEqual(run('monotonic-stack',{values}).answers,values.map((v,i)=>values.slice(i+1).find(x=>x>v)??null))
  }
})

test('linked-list reversal preserves all nodes and Floyd locates every possible entry by identity',()=>{
  for(let n=1;n<=10;n++){
    const values=Array(n).fill(3)
    assert.deepEqual(run('reverse-linked-list',{values}).links,values.map((_,i)=>i?i-1:null))
    for(let back=-1;back<n;back++) assert.equal(run('floyd-cycle',{values,back}).entry,back<0?null:back)
  }
})

test('hash lookup follows negative-key collisions, full tables and duplicate suppression',()=>{
  const values=[-1,4,4,9,14,19,24],capacity=5
  for(const id of ['linear-probing','separate-chaining']) for(const target of [-1,4,9,14,19,24,29]) {
    const {buckets,found}=run(id,{values,capacity,target})
    const keys=buckets.flat()
    assert.equal(new Set(keys).size,keys.length)
    assert.equal(keys.length,id==='linear-probing'?5:6)
    assert.equal(found,keys.includes(target))
    if(id==='separate-chaining') assert.deepEqual(buckets[4],[-1,4,9,14,19,24])
  }
})

test('heap extraction gives ordered minima and preserves heap order after every operation',()=>{
  const values=[9,1,7,4,2,1,-9,4,1,8,2,0,5,3,-99]
  for(let extract=0;extract<=values.length;extract++) {
    const {heap,out}=run('binary-heap',{values,extract})
    assert.deepEqual(out,[...values].sort((a,b)=>a-b).slice(0,extract))
    assert.ok(heap.every(({value},i)=>!i||heap[Math.floor((i-1)/2)].value<=value))
  }
})

test('LRU promotes hits and evicts the least recently requested item',()=>{
  const {cache,hits,evicted}=run('lru-cache',{values:'1 2 3 1 4 2 4',capacity:3})
  assert.deepEqual(cache,[4,2,1])
  assert.deepEqual(evicted,[2,3])
  assert.equal(hits,2)
})

test('Fenwick updates and prefix queries cover exact blocks',()=>{
  const values=[3,-5,7,6,8,10,-3,2,6,9,0,8]
  for(let query=1;query<=values.length;query++) {
    const {tree,a,sum}=run('fenwick-tree',{values,update:[query,-4],query})
    assert.equal(sum,values.slice(0,query).reduce((s,v)=>s+v,0)-4)
    for(let i=1;i<=values.length;i++) assert.equal(tree[i],a.slice(i-(i&-i),i).reduce((s,v)=>s+v,0))
  }
})

test('invalid inputs never become rendered SVG',()=>{
  assert.throws(()=>run('kmp',{text:'<script>'}))
  assert.throws(()=>run('prefix-function',{text:'x'.repeat(17)}))
  assert.throws(()=>run('anagram-window',{text:'A',pattern:'BA'}))
  assert.throws(()=>run('trie-search',{words:'DOG DOG'}))
  assert.throws(()=>run('stack',{operations:'1 2 <svg>'}))
  assert.throws(()=>run('binary-heap',{extract:20}))
  assert.throws(()=>run('fenwick-tree',{update:'0 4'}))
})
