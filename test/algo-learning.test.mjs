import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms} from '../docs/src/algo-learning.js'
import {defaults} from '../docs/src/algo-core.js'

const lesson=id=>algorithms.find(a=>a.id===id)
const trace=(id,changes={})=>lesson(id).run({...defaults(lesson(id)),...changes})
const run=(id,changes={})=>trace(id,changes).at(-1).state
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} should be near ${b}`)
const sets=a=>[{},...a.examples.map(e=>e.values)]

test('all numerical and ML examples are finite, bounded and narrated',()=>{
  assert.equal(algorithms.length,15)
  for(const a of algorithms) {
    for(const input of sets(a)) {
      const frames=trace(a.id,input)
      assert.ok(frames.length>1&&frames.length<=1500,a.id)
      for (const f of frames) {
        assert.ok(f.title&&f.text&&a.code[f.line],a.id)
        const svg=a.draw(f,'test')
        assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<svg\b/,a.id)
        const {dots=[],areas=[],lines=[],bounds=[0,16,0,10]}=f.state
        const [l,r,b,t]=bounds
        assert.ok(l<r&&b<t)
        const ps=[...dots.map(d=>d.p),...lines.flatMap(d=>d.points),...areas.flatMap(d=>d.points)]
        assert.ok(ps.every(([x,y])=>x>=l-1e-8&&x<=r+1e-8&&y>=b-1e-8&&y<=t+1e-8),a.id)
      }
    }
  }
})

test('bisection keeps the zero bracketed while Newton and secant reach the same roots',()=>{
  for(const [fn,root] of [['x² − 2',Math.SQRT2],['x³ − 2',Math.cbrt(2)],['cos(x) − x',.7390851332151607]]){
    const changes={fn,iterations:20}
    const bisect=trace('bisection',changes)
    for(const {state:{l,r,x}} of bisect) {
      assert.ok(l<=root&&root<=r)
      close(x,(l+r)/2)
    }
    close(bisect.at(-1).state.x,root,1e-6)
    for(const id of ['newton-method','secant-method']) close(run(id,changes).x,root)
  }
})

test('Simpson integrates x² exactly and trapezoid error shrinks quadratically',()=>{
  const area=(id,n)=>run(id,{fn:'x²',intervals:n}).total
  close(area('simpson-rule',2),9)
  close(area('simpson-rule',18),9)
  const error=n=>area('trapezoidal-rule',n)-9
  close(error(4),4*error(8))
  close(run('simpson-rule',{fn:'sin(x)',intervals:18}).total,1-Math.cos(3),1e-5)
  assert.throws(()=>area('simpson-rule',5),/even/)
})

test('Gaussian partial pivoting handles a zero first coefficient and Jacobi uses simultaneous updates',()=>{
  const solution=[1,2,3]
  for(const input of [{},{a:'0 2 1 7',b:'3 -1 1 4',c:'1 2 -1 2'}]){
    run('gaussian-elimination',input).vector.forEach((v,i)=>close(v,solution[i]))
  }
  assert.deepEqual(run('jacobi-iteration',{iterations:1}).vector,[2,1.5,2.8])
  run('jacobi-iteration',{iterations:20}).vector.forEach((v,i)=>close(v,solution[i],1e-5))
  assert.throws(()=>run('gaussian-elimination',{a:'1 1 1 1',b:'2 2 2 2'}),/singular/)
  assert.throws(()=>run('jacobi-iteration',{a:'1 1 1 1'}),/dominant/)
})

test('Lagrange reconstruction reproduces the quadratic on and between sample nodes',()=>{
  for(let x=-2;x<=3;x++) close(run('lagrange-interpolation',{points:'-2 4, 0 0, 3 9',query:x}).value,x*x)
  assert.throws(()=>run('lagrange-interpolation',{points:'2 1, 2 5'}),/distinct/)
})

test('Lloyd steps do not increase within-cluster error and final centers are means',()=>{
  const points='0 1, 2 2, 4 5, 6 6, 8 7, 9 2, 13 3, 14 4'
  const ps=points.split(', ').map(s=>s.split(' ').map(Number))
  for(let k=2;k<=4;k++) {
    const frames=trace('k-means',{points,k})
    let error=Infinity
    for(const {state} of frames) if(state.group.every(i=>i>=0)){
      assert.ok(state.error<=error+1e-9)
      error=state.error
    }
    const {centers,group}=frames.at(-1).state
    centers.forEach((center,i)=>{
      const members=ps.filter((_,j)=>group[j]===i)
      for(let d=0;d<2;d++) close(center[d],members.reduce((s,p)=>s+p[d],0)/members.length)
    })
    ps.forEach(([x,y],i)=>{
      const distances=centers.map(([u,v])=>Math.hypot(u-x,v-y))
      close(distances[group[i]],Math.min(...distances))
    })
  }
})

test('nearest neighbors vote by distance and deterministic input order on ties',()=>{
  const {selected,votes}=run('knn',{a:'1 0, 0 1',b:'3 0, 0 3',query:'0 0',k:3})
  assert.deepEqual(selected,[0,1,2])
  assert.deepEqual(votes,[2,1])
  assert.throws(()=>run('knn',{k:2}),/odd/)
})

test('regression recovers a known line and detects vertical inputs',()=>{
  const {slope,intercept,error}=run('linear-regression',{points:'0 1, 2 2, 6 4, 12 7, 16 9'})
  close(slope,.5)
  close(intercept,1)
  close(error,0)
  assert.throws(()=>run('linear-regression',{points:'4 1, 4 6'}),/slope/)
})

test('gradient descent converges, oscillates or diverges according to rate',()=>{
  close(run('gradient-descent',{rate:'0.5'}).loss,1)
  close(run('gradient-descent',{rate:'1'}).loss,37)
  assert.ok(run('gradient-descent',{rate:'1.1'}).loss>37)
  assert.ok(run('gradient-descent',{rate:'0.2'}).loss<1.02)
})

test('perceptron and decision stump distinguish separable and XOR samples',()=>{
  const xor={a:'3 2, 13 8',b:'3 8, 13 2'}
  assert.equal(run('perceptron').wrong,0)
  assert.ok(run('perceptron',xor).wrong>0)
  const {best}=run('decision-stump')
  assert.equal(best.axis,0)
  close(best.cut,8)
  close(best.score,0)
  close(run('decision-stump',xor).best.score,.5)
})

test('PCA preserves collinear samples and reports equal variance for an isotropic square',()=>{
  const {explained,projections,u}=run('pca',{points:'0 1, 2 2, 6 4, 12 7, 16 9'})
  close(explained,1)
  close(Math.hypot(...u),1)
  projections.forEach(([x,y])=>close(y,1+.5*x))
  close(run('pca',{points:'2 2, 2 6, 6 6, 6 2'}).explained,.5)
})

test('numerical lessons accept only vetted functions, counts and point sets',()=>{
  assert.throws(()=>run('bisection',{fn:'new Function("...")'}))
  assert.throws(()=>run('secant-method',{iterations:5000}))
  assert.throws(()=>run('knn',{query:'17 2'}))
  assert.throws(()=>run('k-means',{k:3,points:'0 1, 1 0'}))
  assert.throws(()=>run('perceptron',{a:'2 1',b:'2 1'}))
})
