import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-graphs.js'
import {defaults} from '../docs/src/algo-core.js'

const lessons=new Map(algorithms.map(a=>[a.id,a]))
function run(id,fields={}){
  const lesson=lessons.get(id)
  return lesson.run({...defaults(lesson),...fields})
}
const last=(id,fields)=>run(id,fields).at(-1).state

test('graph and grid frames render bounded SVG with stable IDs and separated weight labels',()=>{
  for(const a of algorithms)for(const e of [{values:{}},...a.examples]){
    const steps=run(a.id,e.values)
    assert.ok(steps.length>=2&&steps.length<=1500,a.id)
    for(const f of steps){
      assert.ok(f.title&&f.text&&a.code[f.line],a.id)
      assert.ok([2,3,4].includes(Object.keys(f.stats).length))
      const svg=a.draw(f,'graph')
      assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg/)
      const marks=[...svg.matchAll(/data-move="([^"]+)"/g)].map(m=>m[1])
      assert.equal(new Set(marks).size,marks.length)
    }
    const {graph,flows}=steps[0].state
    if(!graph?.weighted)continue
    for(const e of graph.edges)for(const f of graph.edges){
      if(e===f)continue
      assert.ok(Math.abs(e.label[0]-f.label[0])>=(flows?54:32)||Math.abs(e.label[1]-f.label[1])>=22,a.id)
    }
  }
})

test('BFS and DFS visit only reachable vertices in input edge order',()=>{
  const edges='AB AC BD BE CE CF EF G'
  const bfs=last('graph-bfs',{edges}),dfs=last('graph-dfs',{edges})
  assert.equal(bfs.order.join(''),'ABCDEF')
  assert.equal(dfs.order.join(''),'ABDECF')
  assert.equal(bfs.table.F[0],2)
  assert.equal(dfs.table.F[0],4)
  assert.equal(bfs.table.G[0],undefined)
})

test('cycle detection, dependency ordering and mutual reachability agree',()=>{
  const edges='AB AC BD CD CE DF EF'
  assert.deepEqual(last('directed-cycle',{edges}).cycle,[])
  const dag=last('topological-sort',{edges})
  assert.equal(dag.valid,true)
  for(const [a,b] of edges.split(' '))assert.ok(dag.order.indexOf(a)<dag.order.indexOf(b))
  const cyclic='AB BC CD DB DE'
  assert.deepEqual(last('directed-cycle',{edges:cyclic}).cycle,['B','C','D','B'])
  assert.equal(last('topological-sort',{edges:cyclic}).valid,false)
  const scc=last('strong-components',{edges:'AB BC CA CD DE ED EF FG GF H'})
  assert.deepEqual(scc.members.map(group=>group.sort().join('')).sort(),['ABC','DE','FG','H'])
})

test('color every component and recognize the odd cycle outside the first',()=>{
  const {bipartite,groups}=last('bipartite-check',{edges:'AB CD DE EF FC G'})
  assert.equal(bipartite,true)
  for(const [a,b] of ['AB','CD','DE','EF','FC'])assert.notEqual(groups[a],groups[b])
  assert.equal(last('bipartite-check',{edges:'AB CD DE EC'}).bipartite,false)
})

test('bridge and articulation rules match a removal oracle on every four-vertex graph',()=>{
  const all=['AB','AC','AD','BC','BD','CD'],vertices=[...'ABCD']
  function components(edges,removed){
    const waiting=new Set(vertices.filter(v=>v!==removed))
    let count=0
    while(waiting.size){
      count++
      const reachable=new Set([waiting.values().next().value])
      for(const v of reachable){
        waiting.delete(v)
        for(const [a,b] of edges){
          if(a===v&&waiting.has(b))reachable.add(b)
          if(b===v&&waiting.has(a))reachable.add(a)
        }
      }
    }
    return count
  }
  for(let mask=0;mask<64;mask++){
    const list=all.filter((_,i)=>mask&(1<<i)),edges=[...vertices,...list].join(' ')
    const n=components(list)
    assert.deepEqual(last('graph-bridges',{edges}).found.sort(),list.filter(x=>components(list.filter(e=>x!==e))>n))
    assert.deepEqual(last('articulation-points',{edges}).found.sort(),vertices.filter(v=>components(list,v)>n))
  }
})

test('set compression and spanning algorithms preserve all components',()=>{
  const steps=run('union-find')
  assert.ok(steps.some(f=>f.line===2))
  assert.equal(new Set(Object.values(steps.at(-1).state.parent)).size,1)
  for(const [edges,weight,count] of [['AB:3 BC:5 AC:2 DE:1 F',6,3],['AB:4 AC:2 BC:1 BD:5 CD:8 CE:10 DE:2 DF:6 EF:3',13,1],['A B',0,2]]){
    for(const id of ['prim','kruskal']){
      const s=last(id,{edges})
      assert.equal(s.total,weight)
      assert.equal(s.count,count)
      assert.equal(s.accepted.length,s.graph.nodes.length-count)
    }
  }
})

test('shortest paths reconstruct correctly and isolate reachable negative cycles',()=>{
  const d=last('dijkstra')
  assert.equal(d.cost.F,13)
  assert.deepEqual(d.path,['A','C','B','D','E','F'])
  assert.deepEqual(last('dijkstra',{edges:'AB:3 F'}).path,[])
  const b=last('bellman-ford',{edges:'AB:1 BC:-3 CB:1 CD:2 AE:7 F'})
  assert.deepEqual(b.cost,{A:0,B:-Infinity,C:-Infinity,D:-Infinity,E:7,F:Infinity})
  assert.deepEqual(last('bellman-ford',{edges:'AB:2 BC:4 DE:-3 ED:1'}).bad,[])
  for(const edges of ['AB:3 AC:9 BC:2 BD:7 CD:1 DE:4 EA:6 EC:2','AB:0 BA:0 AC:3 BD:1 DC:1 F']){
    const {matrix}=last('floyd-warshall',{edges})
    for(const start of Object.keys(matrix))assert.deepEqual(matrix[start],last('bellman-ford',{edges,start}).cost)
  }
})

test('maximum flow respects capacities, conservation and a minimum cut after undoing an earlier choice',()=>{
  const steps=run('edmonds-karp',{edges:'AB:1 AC:1 BD:1 BE:1 CD:1 DF:1 EF:1'})
  assert.ok(steps.some(f=>f.state.backward?.includes('BD')))
  for(const {state:s} of steps){
    for(const {id,w} of s.graph.edges)assert.ok(s.flows[id]>=0&&s.flows[id]<=w)
    for(const v of 'BCDE')assert.equal(s.table[v][0],s.table[v][1])
  }
  const last=steps.at(-1).state
  assert.equal(last.value,2)
  assert.equal(last.capacity,last.value)
  assert.equal(last.flows.BD,0)
})

test('A* and grid BFS agree while greedy can take a longer legal route',()=>{
  const grid='S..#...#/#..#..../...#..../..#...#./....##.G'
  for(const id of ['grid-bfs','a-star','greedy-best-first']){
    const {map,path}=last(id,{grid})
    assert.equal(path.length-1,id==='greedy-best-first'?17:15)
    assert.equal(path[0],map.start)
    assert.equal(path.at(-1),map.goal)
    path.forEach((v,i)=>{
      assert.notEqual(map.cells[v],'#')
      if(i){
        const u=path[i-1]
        assert.equal(Math.abs(v%map.w-u%map.w)+Math.abs(Math.floor(v/map.w)-Math.floor(u/map.w)),1)
      }
    })
    assert.deepEqual(last(id,{grid:'S#./.#./.#G'}).path,[])
  }
})

test('reject invalid graph and grid inputs without evaluating labels or ambiguous links',()=>{
  for(const edges of ['AA','AB BA','A','AB CD E F G H I','<script>','AB:2'])assert.throws(()=>run('graph-bfs',{edges}))
  assert.throws(()=>run('dijkstra',{edges:'AB:-1 BF:2'}),/weights/)
  assert.throws(()=>run('prim',{start:'9'}),/vertex/)
  assert.throws(()=>run('edmonds-karp',{edges:'AB:2 BA:3 BF:4'}),/only once/)
  assert.throws(()=>run('edmonds-karp',{goal:'A'}),/different/)
  assert.throws(()=>run('a-star',{grid:'S../.G./G..'}),/one S/)
})
