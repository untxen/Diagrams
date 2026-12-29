import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-optimization.js'
import {runTrace} from '../docs/src/algo-player.js'

const get=id=>algorithms.find(a=>a.id===id)
const finish=(id,input)=>runTrace(get(id),input).frames.at(-1).state
const answer=(id,input)=>finish(id,input).result
const sum=items=>items.reduce((x,y)=>x+y,0)
const subsets=items=>items.reduce((all,item)=>[...all,...all.map(prev=>[...prev,item])],[[]])
const index=id=>id.charCodeAt(0)-65

test('every optimization preset draws bounded, addressable snapshots and produces a result',()=>{
  assert.equal(algorithms.length,19)
  for(const a of algorithms){
    for(const input of [{},...a.examples.map(e=>e.values)]){
      const {frames}=runTrace(a,input)
      assert.ok(frames.length>=2&&frames.length<=1500,a.id)
      assert.ok(Object.hasOwn(frames.at(-1).state,'result'),a.id)
      for(const f of frames){
        assert.ok(f.line>=0&&f.line<a.code.length&&f.title&&f.text,a.id)
        const svg=a.draw(f,'test')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|\b(?:height|width)="-/)
        const keys=Array.from(svg.matchAll(/data-move="([^"]+)"/g),m=>m[1])
        assert.equal(new Set(keys).size,keys.length,a.id)
      }
    }
  }
})

test('0/1 packing and exact subset traceback agree with all subsets, including capacity zero',()=>{
  const weights=[2,2,3,5,8],values=[1,3,6,9,13]
  const all=subsets(weights.map((w,i)=>({w,v:values[i]})))
  for(let capacity=0;capacity<=12;capacity++){
    const bag=finish('knapsack',{weights,values,capacity})
    const fits=all.filter(items=>sum(items.map(t=>t.w))<=capacity)
    assert.equal(bag.result,Math.max(...fits.map(items=>sum(items.map(t=>t.v)))))
    assert.ok(sum(bag.solution.map(c=>weights[index(c)]))<=capacity)
    assert.equal(sum(bag.solution.map(c=>values[index(c)])),bag.result)
    const exact=finish('subset-sum',{values:weights,capacity})
    assert.equal(exact.result,fits.some(items=>sum(items.map(t=>t.w))===capacity))
    if(exact.result)assert.equal(sum(exact.solution.map(c=>weights[index(c)])),capacity)
  }
  assert.equal(answer('fractional-knapsack',{weights:'10, 20',values:'60, 90',capacity:20}),105)
  assert.equal(answer('fractional-knapsack',{capacity:0}),0)
})

test('string programs reconstruct matches, edits and contiguous palindromes',()=>{
  const edits=finish('edit-distance')
  assert.equal(edits.result,3)
  assert.equal(edits.solution.filter(x=>!x.startsWith('Keep')).length,3)
  for(const [source,target,d] of [['','',0],['CAT','',3],['a','A',1],['AB','BA',2],['AB','ABC',1]]){
    assert.equal(answer('edit-distance',{source,target}),d)
  }
  const common=finish('lcs')
  assert.equal(common.result,4)
  for(const str of ['ABCBDAB','BDCABA'])assert.ok(subsets([...str]).some(seq=>seq.join('')===common.solution))
  assert.equal(answer('lcs',{source:'',target:'AB'}),0)
  assert.equal(finish('longest-palindrome').solution,'ANANA')
  assert.equal(finish('longest-palindrome',{text:'CABBAZ'}).solution,'ABBA')
  assert.equal(finish('longest-palindrome',{text:'BABAD'}).solution,'BAB')
})

test('one-dimensional solutions respect strict increase, adjacency and exact unbounded sums',()=>{
  for(const values of [[8,1,1,4,2,6,7],[0,0],[1],[6,10,6],[1,9,2,8,3,7]]){
    const all=subsets(values.map((_,i)=>i))
    const inc=all.filter(seq=>seq.every((i,j)=>!j||values[i]>values[seq[j-1]]))
    const spaced=all.filter(seq=>seq.every((i,j)=>!j||i>seq[j-1]+1))
    assert.equal(answer('lis',{values}),Math.max(...inc.map(seq=>seq.length)))
    assert.equal(answer('house-robber',{values}),Math.max(...spaced.map(seq=>sum(seq.map(i=>values[i])))))
  }
  assert.equal(answer('rod-cutting'),22)
  assert.equal(answer('rod-cutting',{length:7,prices:'3, 4, 5'}),21)
  assert.equal(answer('coin-change'),2)
  assert.equal(answer('greedy-change'),3)
  for(const coins of ['1,3,4','4,6','3,4','7']){
    for(let amount=0;amount<=15;amount++){
      const opt=finish('coin-change',{coins,amount}),greedy=finish('greedy-change',{coins,amount})
      assert.equal(opt.result,greedy.exact)
      if(opt.result!==null)assert.equal(sum(opt.solution),amount)
      if(greedy.result!==null)assert.ok(opt.result!==null&&greedy.result>=opt.result)
    }
  }
})

test('grid obstacles and matrix products retain boundary cases and correct path costs',()=>{
  assert.equal(answer('grid-paths',{rows:7,columns:9,blocked:''}),3003)
  for(const blocked of ['A1','B1, A2','C3'])assert.equal(answer('grid-paths',{rows:3,columns:3,blocked}),0)
  const grid=finish('grid-paths',{rows:3,columns:3,blocked:'B2'})
  assert.equal(grid.result,2)
  assert.equal(grid.route.length,5)
  assert.ok(grid.route.every(([i,j])=>grid.dp[i][j]>0))
  assert.equal(answer('matrix-chain',{dimensions:'3,4,5'}),60)
  assert.equal(answer('matrix-chain',{dimensions:'10,1,20,2'}),60)
  assert.equal(answer('matrix-chain',{dimensions:'30,30,30,30,30,30,30'}),135000)
})

test('weighted and unweighted interval choices match brute force, rooms meet peak overlap',()=>{
  const intervals='1-4, 3-5, 0-6, 5-7, 3-9, 8-11',profits='5, 6, 14, 4, 16, 5'
  const weighted=finish('weighted-intervals',{intervals,profits})
  const valid=subsets(weighted.tasks).filter(seq=>seq.every((job,i)=>!i||job.start>=seq[i-1].end))
  assert.equal(weighted.result,Math.max(...valid.map(seq=>sum(seq.map(job=>job.profit)))))
  assert.equal(answer('interval-scheduling',{intervals}),Math.max(...valid.map(seq=>seq.length)))
  const rooms=finish('interval-partitioning',{intervals})
  const peak=Math.max(...rooms.tasks.map(({start})=>rooms.tasks.filter(x=>x.start<=start&&x.end>start).length))
  assert.equal(rooms.result,peak)
  const release=new Map()
  for(const task of rooms.tasks){
    const room=rooms.solution[task.id]
    assert.ok((release.get(room)??0)<=task.start)
    release.set(room,task.end)
  }
  assert.equal(answer('job-sequencing'),127)
  assert.equal(answer('job-sequencing',{deadlines:'1,1,2',profits:'10,20,40'}),60)
})

test('Huffman leaves form a prefix-free code with the expected weighted lengths',()=>{
  for(const [text,expected] of [['AAAA',4],['BANANABANDANA',23],['ABCDEFG',20],['AAAAAAAABBBBCCD',25]]){
    const {result,solution}=finish('huffman-coding',{text})
    assert.equal(result,expected)
    assert.equal(result,sum([...text].map(c=>solution[c].length)))
    const words=Object.values(solution)
    assert.ok(words.every((x,i)=>/^[01]+$/.test(x)&&words.every((y,j)=>i===j||!y.startsWith(x))))
  }
})

test('jump frontiers match a shortest-distance recurrence and recover valid paths',()=>{
  for(let code=0;code<243;code++){
    const values=code.toString(3).padStart(5,'0').split('').map(Number)
    const dp=[0,Infinity,Infinity,Infinity,Infinity]
    for(let i=0;i<values.length;i++)for(let j=i+1;j<=Math.min(4,i+values[i]);j++)dp[j]=Math.min(dp[j],dp[i]+1)
    const {result,solution}=finish('minimum-jumps',{values})
    assert.equal(result,Number.isFinite(dp[4])?dp[4]:null)
    if(result!==null){
      assert.equal(solution.length,result+1)
      assert.equal(solution.at(-1),4)
      assert.ok(solution.every((i,k)=>!k||i>solution[k-1]&&i-solution[k-1]<=values[solution[k-1]]))
    }
  }
})

test('inconsistent sizes, invalid cells, malformed text and unsafe bounds fail before rendering',()=>{
  for(const [id,input] of [
    ['knapsack',{weights:'1,2',values:'9'}],['knapsack',{capacity:'13'}],['edit-distance',{source:'<x>'}],
    ['grid-paths',{blocked:'Z7'}],['grid-paths',{blocked:'A0'}],['matrix-chain',{dimensions:'3, 4'}],
    ['coin-change',{coins:'1,1'}],['weighted-intervals',{profits:'1'}],['interval-scheduling',{intervals:'7-3'}],
    ['huffman-coding',{text:'ABCDEFGH'}],['huffman-coding',{text:''}],['job-sequencing',{deadlines:'0'}]
  ])assert.throws(()=>answer(id,input))
})
