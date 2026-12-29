import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-graphics.js'
import {defaults} from '../docs/src/algo-core.js'

const lesson=id=>algorithms.find(a=>a.id===id)
const run=(id,values={})=>lesson(id).run({...defaults(lesson(id)),...values}).at(-1).state
const key=ps=>ps.map(String).sort()
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} should be near ${b}`)
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

test('every graphical lesson and preset draws finite, bounded, explained steps',()=>{
  assert.equal(algorithms.length,18)
  for(const a of algorithms) {
    for(const input of [{},...a.examples.map(e=>e.values)]) {
      const frames=a.run({...defaults(a),...input})
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      for (const f of frames) {
        assert.ok(f.title&&f.text&&a.code[f.line],a.id)
        const svg=a.draw(f,'test')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg\b/,a.id)
        const {points=[],paths=[],pixels=[],hot=[]}=f.state
        const coords=[...points.map(p=>p.p),...paths.flatMap(p=>p.points),...pixels,...hot]
        assert.ok(coords.every(([x,y])=>x>=-1e-8&&x<=18+1e-8&&y>=-1e-8&&y<=10+1e-8),a.id)
      }
    }
  }
})

test('all octants, axis-aligned lines and coincident endpoints preserve raster invariants',()=>{
  const start=[9,5]
  for (const sx of [-1,1]) for (const sy of [-1,1]) for(const [w,h] of [[7,3],[2,5],[0,5],[7,0],[4,4],[0,0]]) {
    const end=[9+sx*w,5+sy*h],n=Math.max(w,h)
    for(const id of ['dda-line','bresenham-line']) {
      const {pixels}=run(id,{start,end})
      assert.equal(pixels.length,n+1)
      assert.deepEqual(pixels[0],start)
      assert.deepEqual(pixels.at(-1),end)
      pixels.forEach(([x,y],i)=>{
        assert.ok(Math.abs(x-start[0]-sx*i*w/(n||1))<=.500001)
        assert.ok(Math.abs(y-start[1]-sy*i*h/(n||1))<=.500001)
      })
    }
    const {pixels}=run('wu-line',{start,end})
    assert.ok(pixels.every(([, ,alpha])=>alpha>0&&alpha<=1))
    close(pixels.reduce((sum,p)=>sum+p[2],0),n||1)
  }
})

test('all supported conics preserve symmetry and extrema',()=>{
  for(let rx=1;rx<=9;rx++) for(let ry=1;ry<=5;ry++) {
    for (const id of rx===ry?['midpoint-circle','midpoint-ellipse']:['midpoint-ellipse']) {
      const {pixels}=run(id,{radius:rx,rx,ry})
      const set=new Set(key(pixels))
      assert.equal(set.size,pixels.length)
      assert.ok(set.has((9+rx)+',5')&&set.has('9,'+(5+ry)))
      for(const [x,y] of pixels) {
        assert.ok(set.has((18-x)+','+y)&&set.has(x+','+(10-y)))
        if(id==='midpoint-circle') assert.ok(set.has((9+y-5)+','+(5+x-9)))
      }
    }
  }
})

test('flood fill distinguishes diagonal connectivity, blocked seeds and sealed regions',()=>{
  const count=(map,mode)=>run('flood-fill',{map,mode}).pixels.filter(p=>p.length===2).length
  assert.ok(count('Diagonal gap','4')<count('Diagonal gap','8'))
  assert.equal(count('Closed rooms','4'),count('Closed rooms','8'))
  assert.ok(count('Doorway','4')>count('Closed rooms','4'))
  assert.throws(()=>run('flood-fill',{seed:'9 5'}),/seed/i)
})

test('polygon row filling uses half-open bounds and triangle includes boundary in either order',()=>{
  const vertices='2 1, 5 1, 5 3, 2 3'
  assert.deepEqual(key(run('scanline-fill',{vertices}).pixels),['2,1','2,2','3,1','3,2','4,1','4,2'])
  const normal=run('barycentric-triangle',{vertices:'0 0, 3 0, 0 3'}).pixels
  const flipped=run('barycentric-triangle',{vertices:'0 0, 0 3, 3 0'}).pixels
  assert.equal(normal.length,10)
  assert.deepEqual(normal,flipped)
  assert.throws(()=>run('barycentric-triangle',{vertices:'1 1, 3 3, 5 5'}),/line/)
})

test('Bézier interpolation and subdivision keep endpoints and honor the tolerance',()=>{
  const controls='0 0, 8 10, 16 0'
  const {curve}=run('de-casteljau',{controls,samples:10})
  assert.deepEqual(curve[5],[8,5])
  const fine=run('bezier-subdivision',{controls,tolerance:5}).curve
  const coarse=run('bezier-subdivision',{controls,tolerance:60}).curve
  assert.ok(fine.length>coarse.length)
  for (const pts of [fine,coarse,curve]) {
    assert.deepEqual(pts[0],[0,0])
    assert.deepEqual(pts.at(-1),[16,0])
    for(const [x,y] of pts) close(y,20*(x/16)*(1-x/16))
  }
  assert.equal(run('bezier-subdivision',{controls:'1 1, 8 8, 9 9'}).curve.length,2)
})

test('line clippers agree on horizontal, parallel, point and corner intersections',()=>{
  for(const [start,end,expected] of [
    ['0 5','18 5',[[4,5],[14,5]]],['17 5','17 5',[]],['5 5','5 5',[[5,5],[5,5]]],
    ['2 0','12 10',[[4,2],[10,8]]],['0 0','10 0',[]],['0 4','8 0',[[4,2],[4,2]]],
    ['9 10','9 0',[[9,8],[9,2]]]
  ]) for(const id of ['cohen-sutherland','liang-barsky']) {
    const {segment}=run(id,{start,end})
    assert.equal(segment.length,expected.length)
    segment.flat().forEach((v,i)=>close(v,expected.flat()[i]))
  }
})

test('polygon clipping and ray casting handle both boundaries and empty results',()=>{
  assert.deepEqual(key(run('sutherland-hodgman',{vertices:'0 0, 18 0, 18 10, 0 10'}).polygon),['14,2','14,8','4,2','4,8'])
  assert.deepEqual(run('sutherland-hodgman',{vertices:'1 1, 1 4, 3 2'}).polygon,[])
  assert.throws(()=>run('sutherland-hodgman',{vertices:'0 0, 5 0, 2 1, 5 5, 0 5'}),/convex/)
  for(const [query,result] of [['1 1','Boundary'],['1 4','Boundary'],['9 6','Outside'],['4 6','Inside']]) {
    assert.equal(run('ray-casting',{query}).result,result)
  }
})

test('both hulls agree and pair distances match exhaustive search on varied point sets',()=>{
  let seed=5
  const rand=limit=>Math.floor((seed=seed*16807%2147483647)/2147483647*limit)
  const sets=['1 1, 2 2, 4 4','3 1, 3 3, 3 6, 3 2','2 2, 6 2, 6 6, 2 6, 4 4']
  for(let n=3;n<=14;n++) {
    const input=new Set()
    while(input.size<n) input.add(rand(19)+' '+rand(11))
    sets.push([...input].join(', '))
  }
  for(const points of sets) {
    const ps=points.split(', ').map(s=>s.split(' ').map(Number))
    const distances=ps.flatMap((p,i)=>ps.slice(i+1).map(q=>length(p,q)))
    assert.deepEqual(key(run('gift-wrapping',{points}).hull),key(run('monotone-chain',{points}).hull))
    close(length(...run('closest-pair',{points}).pair),Math.min(...distances))
    close(length(...run('rotating-calipers',{points}).pair),Math.max(...distances))
  }
})

test('malformed, duplicate and out-of-grid points fail before rendering',()=>{
  assert.throws(()=>run('bresenham-line',{start:'<svg>'}))
  assert.throws(()=>run('ray-casting',{query:'3 11'}))
  assert.throws(()=>run('closest-pair',{points:'3 1, 4 5, 3 1'}),/distinct/)
  assert.throws(()=>run('scanline-fill',{vertices:'3 1, 4 5, 3 3, 1'}))
})
