import test from 'node:test'
import assert from 'node:assert/strict'
import {algorithms,forward} from '../docs/src/algo-kinematics.js'
import {runTrace} from '../docs/src/algo-player.js'

const find=id=>algorithms.find(a=>a.id===id)
const frames=(id,change)=>runTrace(find(id),change).frames
const result=(id,change)=>frames(id,change).at(-1).state
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} is not within ${eps} of ${b}`)
const close=(a,b,eps)=>near(distance(a,b),0,eps)
const radians=d=>d*Math.PI/180
const zero=[0,0]

test('relative joint angles compose. A parent rotates all children without stretching',()=>{
  const p=forward([3,2],[Math.PI/2,-Math.PI/2])
  close(p[1],[0,3])
  close(p[2],[2,3])
  close(result('forward-kinematics',{a:90,b:90,d:90}).p[3],[-2,1])
  close(result('forward-kinematics',{a:0,b:0,d:0}).p[3],[5,0])
  for(const a of algorithms) {
    for(const ex of [{},...a.examples]){
      const {frames}=runTrace(a,ex.values)
      for(const [i,f] of frames.entries()) {
        for(const s of [f.state,...(i?[a.interpolate(frames[i-1],f,.35).state]:[])]) {
          if(s.links) {
            for(let j=0;j<s.links.length;j++)near(distance(s.p[j],s.p[j+1]),s.links[j])
            const rebuilt=forward(s.links,s.q,s.p[0])
            s.p.forEach((v,j)=>close(v,rebuilt[j]))
          }
        }
      }
    }
  }
})

test('analytic IK reproduces all feasible grid targets and projects both singular reach boundaries',()=>{
  for(const bend of ['Positive','Negative']) {
    for(let x=-6;x<=6;x+=.5)for(let y=-5;y<=5;y+=.5) {
      const s=result('inverse-kinematics',{x,y,bend})
      const radius=Math.hypot(x,y)
      near(s.error,Math.max(0,1-radius,radius-5))
      near(distance(s.p.at(-1),zero),Math.max(1,Math.min(radius,5)))
      if(radius>=1 && radius<=5)close(s.p.at(-1),[x,y])
      assert.ok(bend==='Positive'?s.q[1]>=0:s.q[1]<=0)
    }
  }
  assert.deepEqual(find('inverse-kinematics').targetAt(261,200),{x:'0',y:'0'})
  assert.deepEqual(find('inverse-kinematics').targetAt(3000,-2000),{x:'6',y:'5.5'})
})

test('wrist pose fixes tool bearing and tests feasibility at the wrist, not just at the tip',()=>{
  for(const phi of [-180,-35,0,45,90,135,180]) {
    const s=result('wrist-pose',{x:2,y:1,phi})
    const t=radians(phi),wrist=[2-Math.cos(t),1-Math.sin(t)]
    near(s.error,Math.max(0,1-Math.hypot(...wrist),Math.hypot(...wrist)-4))
    const [a,b]=s.p.slice(-2)
    close([b[0]-a[0],b[1]-a[1]],[Math.cos(t),Math.sin(t)])
  }
  near(result('wrist-pose',{x:1,y:0,phi:0}).error,1)
})

test('CCD, FABRIK and both Jacobian methods converge on the demonstration goal and report misses',()=>{
  for(const id of ['ccd','fabrik','jacobian-transpose','damped-least-squares']) {
    assert.ok(result(id).error<=.015,id)
    for(const input of [{x:0,y:0},{x:6,y:5},{x:-3,y:2},{x:0,y:-4}]) {
      const trace=frames(id,input),s=trace.at(-1).state
      assert.ok(Number.isFinite(s.error)&&trace.length<=110)
      close(s.p[0],zero)
      near(distance(s.p.at(-1),[input.x,input.y]),s.error)
      if(input.x===6) assert.ok(s.error>=Math.hypot(6,5)-5-1e-9)
    }
  }
  for(const f of frames('joint-limits',{bound:75,x:-4,y:-1})) {
    assert.ok(f.state.q.every(q=>Math.abs(q)<=radians(75)+1e-8))
  }
})

test('Cartesian sampling follows a straight line until reach constraints interfere',()=>{
  for(const f of frames('cartesian-path'))near(f.state.error,0)
  assert.ok(frames('cartesian-path',{x:-3,y:-1}).some(f=>f.state.error>.99))
  const quintic=frames('minimum-jerk')
  const linear=frames('joint-interpolation')
  close(quintic[10].state.q,linear[10].state.q)
  assert.ok(quintic[1].state.q[0]<linear[1].state.q[0])
})

test('spatial FK and inverse solutions preserve link lengths, yaw singularity and 3D reach',()=>{
  close(result('forward-kinematics-3d',{yaw:90,a:0,b:0}).p[2],[0,5,0])
  close(result('forward-kinematics-3d',{yaw:-90,a:90,b:0}).p[2],[0,0,5])
  for(const x of [-4,-2,0,1,3])for(const y of [-3,0,4])for(const z of [-4,-1,0,2]){
    const s=result('inverse-kinematics-3d',{x,y,z})
    const r=Math.hypot(x,y,z)
    near(distance(s.p[2],[x,y,z]),Math.max(0,r-5,1-r))
    near(distance(s.p[0],s.p[1]),3)
    near(distance(s.p[1],s.p[2]),2)
    if(x===0&&y===0)near(s.q[0],0)
  }
})

test('kinematic examples match exact constant-acceleration, circle, free-flight and wheel solutions',()=>{
  const end=result('constant-acceleration')
  near(end.p[0],5);near(end.v[0],-4)
  const flight=frames('ball-trajectory')
  near(flight[12].state.v[1],0)
  near(flight.at(-1).state.p[1],0)
  for(const f of frames('circular-motion',{r:5,omega:2})){
    const {v,a,p}=f.state
    near(Math.hypot(...p),5);near(Math.hypot(...v),10);near(Math.hypot(...a),20)
    near(v[0]*a[0]+v[1]*a[1],0)
  }
  close(result('differential-drive',{left:1,right:1}).p,[4,0])
  close(result('differential-drive',{left:-1,right:1}).p,zero)
})

test('edits must be finite values in the supported ranges',()=>{
  for(const x of ['','Infinity','NaN','text','1.25','6.1'])assert.throws(()=>result('ccd',{x}))
  assert.throws(()=>result('inverse-kinematics',{bend:'unknown'}))
  assert.throws(()=>result('damped-least-squares',{lambda:0}))
})
