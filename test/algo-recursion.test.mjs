import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-recursion.js'
import {defaults} from '../docs/src/algo-core.js'

const lessons=new Map(algorithms.map(a=>[a.id,a]))
function run(id,fields={}){
  const lesson=lessons.get(id)
  return lesson.run({...defaults(lesson),...fields})
}
const last=(id,fields)=>run(id,fields).at(-1).state

test('each recursion preset has meaningful frames and safe, finite SVG',()=>{
  for(const a of algorithms)for(const e of [{values:{}},...a.examples]){
    const steps=run(a.id,e.values)
    assert.ok(steps.length>=2&&steps.length<=1500,a.id)
    for(const f of steps){
      assert.ok(f.title&&f.text&&a.code[f.line],a.id)
      assert.ok([2,3,4].includes(Object.keys(f.stats).length))
      const svg=a.draw(f,'recursion')
      assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg/)
      const marks=[...svg.matchAll(/data-move="([^"]+)"/g)].map(m=>m[1])
      assert.equal(new Set(marks).size,marks.length)
    }
  }
})

test('queen placements respect both diagonals, including undone branches and impossible sizes',()=>{
  for(let n=1;n<=8;n++){
    const steps=run('n-queens',{n:String(n)})
    for(const {state:{path}} of steps){
      const cols=path.map(i=>i%n),rows=path.map(i=>Math.floor(i/n))
      for(const rule of [cols,rows,cols.map((c,r)=>r+c),cols.map((c,r)=>r-c)]){
        assert.equal(new Set(rule).size,path.length)
      }
    }
    assert.equal(steps.at(-1).state.path.length,n===2||n===3?0:n)
  }
  assert.ok(run('n-queens').some(f=>f.line===3))
})

test('Sudoku preserves clues, restores failed branches and verifies every unit',()=>{
  const solved=run('mini-sudoku',{grid:'..../..3./..../.32.'})
  assert.ok(solved.some(f=>f.line===3))
  const {given,cells}=solved.at(-1).state
  cells.forEach((v,i)=>{if(given[i]!=='.')assert.equal(v,Number(given[i]))})
  const check=values=>assert.equal([...values].sort().join(''),'1234')
  for(let k=0;k<4;k++){
    check(cells.slice(4*k,4*k+4))
    check(cells.filter((v,i)=>i%4===k))
    const offset=Math.floor(k/2)*8+(k%2)*2
    check([0,1,4,5].map(i=>cells[offset+i]))
  }
  const rejected=run('mini-sudoku',{grid:'.2../..12/4.../..2.'})
  assert.equal(rejected.at(-1).line,5)
  assert.deepEqual(rejected[0].state.cells,rejected.at(-1).state.cells)
})

test('all supported knight starts either construct a legal tour or fail by board parity',()=>{
  for(const n of [5,6])for(let i=0;i<n*n;i++){
    const start='ABCDEF'[i%n]+(1+Math.floor(i/n))
    const {path}=last('knights-tour',{n:String(n),start})
    if(n===5&&i%2){
      assert.equal(path.length,0)
      continue
    }
    assert.equal(path[0],i)
    assert.equal(path.length,n*n)
    assert.equal(new Set(path).size,n*n)
    path.slice(1).forEach((v,k)=>{
      const u=path[k]
      assert.deepEqual([Math.abs(v%n-u%n),Math.abs(Math.floor(v/n)-Math.floor(u/n))].sort(),[1,2])
    })
  }
})

test('maze and word path use legal adjacent squares without repeats',()=>{
  for(const id of ['maze-backtracking','word-search']){
    const {cells,path,w}=last(id)
    assert.equal(new Set(path).size,path.length)
    path.slice(1).forEach((v,i)=>{
      const u=path[i]
      assert.equal(Math.abs(v%w-u%w)+Math.abs(Math.floor(v/w)-Math.floor(u/w)),1)
      assert.notEqual(cells[v],'#')
    })
    if(id==='word-search')assert.equal(path.map(i=>cells[i]).join(''),'ABCCED')
    else{
      assert.equal(cells[path[0]],'S')
      assert.equal(cells[path.at(-1)],'G')
    }
  }
  assert.deepEqual(last('word-search',{word:'ABCB'}).path,[])
  const dense=run('word-search',{grid:'AAAA/AAAA/AAAA/AAAA',word:'AAAAAAAB'})
  assert.ok(dense.at(-1).state.omitted>0)
  assert.deepEqual(dense.at(-1).state.path,[])
  assert.deepEqual(last('maze-backtracking',{grid:'S#./.#./.#G'}).path,[])
})

test('enumeration obeys its constraints and returns complete sets with no duplicates',()=>{
  const permutations=last('permutations',{letters:'ABCD'}).solutions
  assert.equal(new Set(permutations).size,24)
  for(const p of permutations)assert.equal([...p].sort().join(''),'ABCD')
  for(let k=1;k<=6;k++){
    const combinations=last('combinations',{letters:'ABCDEF',k:String(k)}).solutions
    assert.equal(new Set(combinations).size,[0,6,15,20,15,6,1][k])
    for(const item of combinations){
      assert.equal(item.length,k)
      assert.equal([...item].sort().join(''),item)
      assert.equal(new Set(item).size,k)
    }
  }
  for(let n=1;n<=4;n++){
    const strings=last('balanced-parentheses',{n:String(n)}).solutions
    assert.equal(new Set(strings).size,[0,1,2,5,14][n])
    for(const word of strings){
      let depth=0
      for(const ch of word){
        depth+=ch==='('?1:-1
        assert.ok(depth>=0)
      }
      assert.equal(depth,0)
      assert.equal(word.length,2*n)
    }
  }
})

test('Hanoi moves exactly one disk at a time and reaches the target in the minimum number of moves',()=>{
  for(let n=1;n<=6;n++){
    const steps=run('hanoi',{n:String(n)})
    const full=steps[0].state.pegs[0]
    for(const {state:{pegs,air}} of steps){
      const all=pegs.flat()
      if(air)all.push(air.disk)
      assert.deepEqual(all.sort((a,b)=>b-a),full)
      for(const pile of pegs)for(let k=1;k<pile.length;k++)assert.ok(pile[k-1]>pile[k])
    }
    assert.deepEqual(steps.at(-1).state.pegs,[[],[],full])
    assert.equal(steps.at(-1).stats.Moves,2**n-1)
  }
})

test('recursive reductions show base cases and correct root results',()=>{
  for(let n=0;n<=6;n++)assert.equal(last('fibonacci-recursion',{n:String(n)}).result,[0,1,1,2,3,5,8][n])
  for(const values of [[-5,-2,-9],[2,2],[8,3,1,2,5,9,10,2,8,7]]){
    const steps=run('recursive-maximum',{values:values.join(' ')})
    assert.equal(steps.at(-1).state.result,Math.max(...values))
    assert.equal(steps.filter(s=>s.line===3).length,values.length-1)
  }
})

test('fractal subdivisions retain exact counts and Koch length ratios',()=>{
  const depth='4',segments=last('koch-curve',{depth}).vertices
  assert.equal(segments.length,4**4+1)
  const base=segments.at(-1)[0]-segments[0][0]
  segments.slice(1).forEach(([x,y],i)=>{
    const [a,b]=segments[i]
    assert.ok(Math.abs(Math.hypot(x-a,y-b)-base/3**4)<1e-8)
  })
  assert.equal(last('sierpinski-triangle',{depth}).holes.length,(3**4-1)/2)
  for(const angle of ['12','28','55']){
    const {limbs,scale,center}=last('fractal-tree',{depth:'7',angle})
    assert.equal(limbs.length,255)
    for(const {b:[x,y]} of limbs){
      assert.ok(Math.abs(x*scale)<=245)
      assert.ok(Math.abs((y-center)*scale)<=169)
    }
  }
})

test('bounded input validators reject illegal clues, duplicate letters and unsafe sizes',()=>{
  for(const [id,fields] of [['mini-sudoku',{grid:'11../..../..../....'}],['knights-tour',{start:'F4'}],
    ['permutations',{letters:'AAB'}],['combinations',{letters:'ABC',k:'4'}],['n-queens',{n:'9'}],
    ['word-search',{grid:'<svg>'}],['fractal-tree',{depth:'8'}],['koch-curve',{depth:'0'}],
    ['hanoi',{n:'7'}],['maze-backtracking',{grid:'SSS/.../.G.'}]]){
    assert.throws(()=>run(id,fields))
  }
})
