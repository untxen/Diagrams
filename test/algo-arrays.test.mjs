import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-arrays.js'
import {runTrace,pairedTrace} from '../docs/src/algo-player.js'

const sorts=algorithms.filter(a=>a.category==='Sorting')
const searches=algorithms.filter(a=>a.category==='Searching')
const get=id=>algorithms.find(a=>a.id===id)
const execute=(lesson,values,target)=>runTrace(lesson,{values:values.join(','),target}).frames
const order=(x,y)=>x-y
const descending=Array.from({length:16},(_,i)=>15-i)
const mixed=[-99,-4,8,-4,7,3,3,8,2,7,1,0,99,-99,1,-1]
const cases=[[0],[-99],[-4,-3,-9,-5],[-99,99],[2,1],[9,9,9,9,9],[7,2,4,2,7,2,2,4,2],
  [0,0,0,1,0],[4,3,1,2,5],[1,1,3,4,7,9,10],descending,mixed]

test('all sorting traces preserve item identity, settle correct keys and count work monotonically',()=>{
  assert.equal(sorts.length,19)
  for(const lesson of sorts){
    for(const input of cases){
      const expected=[...input].sort(order)
      const frames=execute(lesson,input)
      assert.ok(frames.length>1&&frames.length<=1500,lesson.id)
      assert.deepEqual(frames[0].state.a.map(x=>x.v),input)
      let comparisons=0,writes=0
      for(const {state:s,stats,line} of frames){
        const all=s.a.filter(Boolean)
        if(s.held)all.push(s.held)
        assert.deepEqual(all.map(x=>x.id).sort(order),input.map((_,i)=>i),lesson.id)
        assert.ok(all.every(x=>input[x.id]===x.v),lesson.id)
        assert.ok(s.fixed.every(i=>s.a[i].v===expected[i]),lesson.id)
        assert.ok(line>=0&&line<lesson.code.length,lesson.id)
        assert.ok(stats.Comparisons>=comparisons&&stats.Writes>=writes,lesson.id)
        comparisons=stats.Comparisons
        writes=stats.Writes
      }
      const result=frames.at(-1).state.a
      assert.deepEqual(result.map(x=>x.v),expected,lesson.id)
      if(lesson.stable)assert.ok(result.every((x,i)=>!i||x.v!==result[i-1].v||x.id>result[i-1].id),lesson.id)
    }
  }
})

test('cross-compare operates on identical input and reports main-array writes only',()=>{
  const left=runTrace(get('bubble-sort'),{values:'3,2,1'})
  const right=pairedTrace(left,get('insertion-sort'))
  assert.deepEqual(left.frames[0].state.a,right.frames[0].state.a)
  assert.deepEqual(left.frames.at(-1).stats,{Comparisons:3,Writes:6})
  assert.deepEqual(right.frames.at(-1).stats,{Comparisons:3,Writes:5})
  assert.equal(execute(get('bubble-sort'),[0,1,2,3,4]).at(-1).stats.Comparisons,4)
  assert.equal(execute(get('selection-sort'),[0,1,2,3,4]).at(-1).stats.Writes,0)
  assert.equal(execute(get('cycle-sort'),[4,2,3,1]).at(-1).stats.Writes,2)
  assert.equal(execute(get('counting-sort'),mixed).at(-1).stats.Writes,mixed.length)
  assert.equal(execute(get('three-way-quick-sort'),[3,3,3,3]).at(-1).stats.Comparisons,3)
})

test('searches and insertion points handle ties, boundaries, absent keys and signed inputs',()=>{
  assert.equal(searches.length,10)
  for(const lesson of searches){
    for(const input of cases){
      const a=lesson.unsorted?input:[...input].sort(order)
      if(lesson.pair&&a.length<2)continue
      for(const target of [-99,-9,-4,0,1,2,3,4,8,10,12,99]){
        const frames=execute(lesson,a,target)
        const {result}=frames.at(-1).state
        assert.ok(frames.every(({state:s})=>s.trail.length<=a.length),lesson.id)
        if(lesson.bound){
          const expected=a.filter(x=>lesson.bound==='lower'?x<target:x<=target).length
          assert.equal(result,expected,lesson.id)
        }else if(lesson.pair){
          if(result===-1)assert.ok(a.every((x,i)=>!a.slice(i+1).includes(target-x)))
          else{
            const [i,j]=result
            assert.ok(i<j&&a[i]+a[j]===target)
          }
        }else if(lesson.unsorted||!a.includes(target))assert.equal(result,a.indexOf(target),lesson.id)
        else assert.equal(a[result],target,lesson.id)
      }
    }
  }
})

test('rotated binary search works for every pivot, including hidden pivots in duplicate runs',()=>{
  const search=get('rotated-search')
  for(const input of [[1,1,1,1,1,1,2,3,4],[1,1,2,2,2,2,2],descending.toReversed()]){
    for(let i=0;i<input.length;i++){
      const a=input.slice(i).concat(input.slice(0,i))
      for(const target of [0,1,2,3,4,8,15,16]){
        const {result}=execute(search,a,target).at(-1).state
        if(a.includes(target))assert.equal(a[result],target)
        else assert.equal(result,-1)
      }
    }
  }
})

test('specialized traces expose the intermediate structures and animated item keys stay unique',()=>{
  const details={
    'merge-sort':s=>!!s.tray?.values.length,
    'counting-sort':s=>s.tray?.name==='Nonzero counts',
    'radix-sort':s=>s.note==='Hundreds digit',
    'bucket-sort':s=>s.tray?.name==='Keys per bucket',
    'quick-sort':s=>s.split!=null,
    'three-way-quick-sort':s=>!!s.band,
    'heap-sort':s=>s.heap===16,
    'insertion-sort':s=>!!s.held,
    'cycle-sort':s=>!!s.held
  }
  for(const [id,predicate] of Object.entries(details)){
    const lesson=get(id)
    const frames=execute(lesson,mixed)
    assert.ok(frames.some(f=>predicate(f.state)),id)
    for(const frame of frames){
      const svg=lesson.draw(frame,'example')
      assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|\b(?:height|width)="-/)
      const marks=[...svg.matchAll(/data-move="([^"]+)"/g)].map(m=>m[1])
      assert.equal(new Set(marks).size,marks.length,id)
      assert.equal(marks.filter(key=>key.startsWith('key')).length,mixed.length,id)
    }
  }
})

test('the editor rejects invalid integers, unsorted inputs and inconsistent search settings',()=>{
  for(const raw of ['','1, 2,','1.5','100','-100','<img>','1,,2','3 '.repeat(17)]){
    assert.throws(()=>runTrace(get('merge-sort'),{values:raw}))
  }
  assert.throws(()=>runTrace(get('binary-search'),{values:'1, 4, 3'}),/ascending/)
  assert.throws(()=>runTrace(get('binary-search'),{target:'-100'}),/Target/)
  assert.throws(()=>runTrace(get('rotated-search'),{values:'1, 3, 2, 4'}),/rotated/)
  assert.throws(()=>runTrace(get('two-sum'),{values:'1'}),/2 to 16/)
  assert.throws(()=>runTrace(get('two-sum'),{target:'199'}),/Target sum/)
})
