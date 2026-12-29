import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-trees.js'
import {defaults,colors} from '../docs/src/algo-core.js'

const lessons=new Map(algorithms.map(a=>[a.id,a]))
function run(id,fields={}){
  const lesson=lessons.get(id)
  return lesson.run({...defaults(lesson),...fields})
}
const last=(id,fields)=>run(id,fields).at(-1).state
const ordered=node=>node?[...ordered(node.left),node.key,...ordered(node.right)]:[]
const sort=keys=>[...keys].sort((a,b)=>a-b)

function verify(node,kind,min=-Infinity,max=Infinity){
  if(!node)return {height:0,size:0,black:1}
  assert.ok(min<node.key&&node.key<max,'BST key interval')
  const a=verify(node.left,kind,min,node.key),b=verify(node.right,kind,node.key,max)
  const size=1+a.size+b.size,height=1+Math.max(a.height,b.height)
  assert.equal(node.size,size)
  assert.equal(node.height,height)
  assert.equal(node.balance,a.height-b.height)
  if(kind==='avl')assert.ok(Math.abs(a.height-b.height)<=1)
  if(kind==='rb'){
    assert.ok(['red','black'].includes(node.color))
    if(node.color==='red'){
      assert.notEqual(node.left?.color,'red')
      assert.notEqual(node.right?.color,'red')
    }
    assert.equal(a.black,b.black,'equal black count under both children')
  }
  return {size,height,black:a.black+Number(node.color==='black')}
}

test('every tree preset renders bounded, stable SVG marks and valid steps',()=>{
  assert.equal(lessons.size,algorithms.length)
  for(const a of algorithms){
    for(const preset of [{values:{}},...a.examples]){
      const frames=run(a.id,preset.values)
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      for(const f of frames){
        assert.ok(f.title&&f.text&&a.code[f.line],a.id)
        assert.ok([2,3,4].includes(Object.keys(f.stats).length))
        const svg=a.draw(f,'trees')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg/)
        const marks=[...svg.matchAll(/data-move="([^"]+)" transform="translate\((\d+) (\d+)\)"/g)]
        assert.equal(new Set(marks.map(m=>m[1])).size,marks.length)
        assert.equal(marks.filter(m=>m[1].startsWith('node-')).length,f.state.root?.size??0)
        for(const [,key,x,y] of marks){
          assert.ok(+x>=20&&+x<=780&&+y>=20&&+y<=380,key)
        }
      }
    }
  }
})

test('lookup, insert and delete follow real links, including zero and a successor with a child',()=>{
  const keys='0 -20 20 -30 -5 10 50 12'
  assert.deepEqual(last('bst-search',{keys,target:'12'}).path,[0,20,10,12])
  assert.equal(last('bst-search',{keys,target:'-4'}).result,undefined)
  const steps=run('bst-insert',{keys,target:'-4'})
  assert.equal(steps[0].state.root.left.right.right,null)
  assert.equal(steps.at(-1).state.root.left.right.right.key,-4)
  assert.equal(last('bst-insert',{keys,target:'0'}).root.size,8)
  const replaced=last('bst-delete',{keys,target:'0'}).root
  assert.equal(replaced.key,10)
  assert.equal(replaced.right.left.key,12)
  for(const target of [-30,-20,-5,0,10,12,20,50,93]){
    const root=last('bst-delete',{keys,target:String(target)}).root
    verify(root)
    assert.deepEqual(ordered(root),sort(keys.split(' ').map(Number)).filter(key=>key!==target))
  }
  assert.equal(last('bst-delete',{keys:'0',target:'0'}).root,null)
})

test('neighbors are strict, ranks are one-based, and common ancestors include the targets',()=>{
  const values=[0,-3,9,-7,-1,7,10],keys=values.join(','),sorted=sort(values)
  for(let n=-9;n<=12;n++){
    const target=String(n)
    assert.equal(last('bst-successor',{keys,target}).result,sorted.find(k=>n<k))
    assert.equal(last('bst-predecessor',{keys,target}).result,sorted.findLast(k=>k<n))
  }
  sorted.forEach((value,i)=>assert.equal(last('bst-select',{keys,rank:String(i+1)}).result,value))
  assert.equal(last('bst-lca',{keys,a:'-7',b:'-1'}).result,-3)
  assert.equal(last('bst-lca',{keys,a:'7',b:'9'}).result,9)
  assert.equal(last('bst-lca',{keys,a:'-1',b:'10'}).result,0)
})

test('all four traversals expose the correct visit order and drain their worklist',()=>{
  const keys='4 2 6 1 3 5 7'
  for(const [order,expected] of [
    ['preorder',[4,2,1,3,6,5,7]],['inorder',[1,2,3,4,5,6,7]],
    ['postorder',[1,3,2,5,7,6,4]],['level-order',[4,2,6,1,3,5,7]]
  ]){
    const steps=run('tree-'+order,{keys})
    assert.deepEqual(steps.at(-1).state.rows[0].keys,[])
    for(const {state,stats} of steps)assert.deepEqual(state.rows[1].keys,expected.slice(0,stats.Visited))
    assert.deepEqual(steps.at(-1).state.rows[1].keys,expected)
  }
})

function* permutations(keys){
  if(!keys.length)yield []
  for(const key of keys){
    for(const rest of permutations(keys.filter(n=>n!==key)))yield [key,...rest]
  }
}

test('every insertion restores AVL height or red-black invariants for every order of five keys and deeper trees',()=>{
  for(const keys of [...permutations([-3,-2,0,1,5]),[41,38,31,12,19,8,7,6,5,4,3,2],[4,2,5,7,10,12,15,20,18,16,14,9]]){
    for(const [id,kind] of [['avl-insert','avl'],['red-black-insert','rb']]){
      const steps=run(id,{keys:'',insert:keys.join(' ')})
      const completed=steps.filter(s=>s.state.result!==undefined)
      assert.equal(completed.length,keys.length)
      completed.forEach(({state:{root,result},stats},index)=>{
        assert.equal(keys[index],result)
        assert.deepEqual(ordered(root),sort(keys.slice(0,index+1)))
        if(kind==='rb')assert.equal(root.color,'black')
        const {height,black}=verify(root,kind)
        if(kind==='rb')assert.equal(stats['Black count'],black)
        else assert.equal(stats.Height,height)
      })
    }
  }
})

test('red-black repairs actually rotate and recolor, with matching search tree and distinct fills',()=>{
  const frames=run('red-black-insert')
  for(const line of [3,4,5])assert.ok(frames.some(f=>f.line===line))
  const final=frames.at(-1)
  const svg=lessons.get('red-black-insert').draw(final)
  for(const color of [colors.ink,colors.red])assert.ok(svg.includes(`fill="${color}"`))
  const keys='41 38 31 12 19 8'
  for(const target of ['8','15']){
    const search=last('red-black-search',{keys,target})
    assert.deepEqual(search.root,final.state.root)
    assert.equal(search.result,target==='8'?8:undefined)
  }
})

test('splay brings a hit or the last node of a miss to the root and preserves all keys',()=>{
  const keys='50 25 75 12 38 62 87 31 44 56 68'
  for(const target of [50,25,75,12,38,62,87,31,44,56,68,35]){
    const steps=run('splay-search',{keys,target:String(target)})
    const {state,stats}=steps.at(-1)
    assert.equal(state.root.key,target===35?31:target)
    assert.equal(stats.Rotations,state.rows[0].keys.length-1)
    for(const {state:{root}} of steps)assert.deepEqual(ordered(root),sort(keys.split(' ').map(Number)))
  }
})

test('mirror reflects a whole hierarchy and diameter can avoid the root',()=>{
  const mirror=run('tree-mirror')
  assert.deepEqual(ordered(mirror.at(-1).state.root),ordered(mirror[0].state.root).reverse())
  assert.deepEqual(last('tree-diameter').path,[8,10,15,30,45,50,55])
  assert.deepEqual(last('tree-diameter',{keys:'0'}).path,[0])
  assert.equal(run('tree-diameter',{keys:'1 2 3 4 5'}).at(-1).stats.Diameter,4)
})

test('tree inputs reject ambiguity, out-of-range values and invalid targets before playback',()=>{
  for(const keys of ['','1 2 2','<script>','1.5','100','1 2 3 4 5 6 7 8 9 10 11 12 13']){
    assert.throws(()=>run('bst-search',{keys}))
  }
  assert.throws(()=>run('bst-select',{keys:'0 1',rank:'3'}),/Rank/)
  assert.throws(()=>run('bst-lca',{keys:'0 1',a:'1',b:'2'}),/present/)
  assert.throws(()=>run('red-black-insert',{keys:'2',insert:'3 2'}),/once/)
  assert.throws(()=>run('avl-insert',{keys:'-3',insert:''}))
})
