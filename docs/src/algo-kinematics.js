import {check, step, esc, colors as c} from './algo-core.js?v=0.5.0'

// Right-handed coordinates, +y up. Angles inside the solvers are radians.
const pi=Math.PI, rad=pi/180, origin=[0,0], base=[261,200], unit=31
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v))
const add=([x,y],[a,b])=>[x+a,y+b]
const sub=([x,y],[a,b])=>[x-a,y-b]
const mul=([x,y],s)=>[x*s,y*s]
const dot=([x,y],[a,b])=>x*a+y*b
const length=v=>Math.hypot(...v)
const dir=a=>[Math.cos(a),Math.sin(a)]
const bearing=([x,y])=>Math.atan2(y,x)
const dist=(a,b)=>length(sub(a,b))
const reach=links=>links.reduce((a,b)=>a+b,0)
const round=(v,k=2)=>Number(v.toFixed(k))
const show=v=>round(v,2).toString()
const deg=a=>round(a/rad,1)+'°'
const point=([x,y])=>`(${show(x)}, ${show(y)})`
const screen=([x,y])=>[base[0]+x*unit,base[1]-y*unit]
const limit=0.015
const linkColors=[c.purple,c.blue,c.teal,'#934bba']
const segment=([x,y],[a,b],stroke=c.line,w=2,extra='')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`
const circle=([x,y],r,fill,stroke='none',w=1,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`
const text=(x,y,s,size=16,ink=c.ink,anchor='start',weight=550)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${ink}" font-size="${size}" font-weight="${weight}">${esc(s)}</text>`
const path=(points,color,w=2,extra='')=>points.length<2?'':`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`
const dashed='stroke-dasharray="5 6"'
const example=(name,values)=>({name,values:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,String(v)]))})
function slider(key,label,value,min,max,increment=1,suffix='') {
  return {key,label,value:String(value),hint:`${min} to ${max}${suffix}`,range:{min,max,step:increment,suffix}}
}
const joint=(key,label,value)=>slider(key,label,value,-180,180,1,'°')
const coordinates=(x=3,y=2.5)=>[slider('x','Target x',x,-6,6,.1),slider('y','Target y',y,-5.5,5.5,.1)]
const branch={key:'bend',label:'Elbow angle',value:'Positive',options:['Positive','Negative']}
const direction=({bend})=>bend==='Negative'?-1:1
const read=(fields,input)=>Object.fromEntries(fields.map(({key,label,options,range})=>{
  const s=String(input[key]).trim()
  if (options) {
    check(options.includes(s),'Choose '+label+'.')
    return [key,s]
  }
  const n=Number(s)
  check(/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s) && Number.isFinite(n) && n>=range.min && n<=range.max
    && Math.abs(n/range.step-Math.round(n/range.step))<1e-6,
    `${label} must be between ${range.min} and ${range.max} in steps of ${range.step}.`)
  return [key,n]
}))

// A revolute joint specifies a rotation relative to its parent link.
export function forward(links,q,start=origin) {
  const p=[start]
  let heading=0
  for (let i=0;i<links.length;i++) {
    heading+=q[i]
    p.push(add(p.at(-1),mul(dir(heading),links[i])))
  }
  return p
}
function localAngles(p) {
  let prev=0
  return p.slice(1).map((v,i)=>{
    const a=bearing(sub(v,p[i])), q=angle(a-prev)
    prev=a
    return q
  })
}
function stats(q,extra={}) {
  return {...Object.fromEntries(q.map((v,i)=>['Joint '+(i+1),deg(v)])),...extra}
}
function dial(x,y,r,v) {
  const arc=Array.from({length:31},(_,i)=>add([x,y],mul(dir(-v*i/30),r)))
  return circle([x,y],r,'white',c.line,1.3)+path(arc,c.purple,3)
    +segment([x,y],arc.at(-1),c.purple,2.4)+circle([x,y],2.7,c.purple)
}
function metrics(rows) {
  const n=rows.length,h=334/n
  return `<rect x="521" y="23" width="252" height="354" rx="18" stroke="${c.line}" fill="#fff"/>`+
    rows.map(([label,value,color=c.ink,angleValue],i)=>{
      const y=33+h*i
      const size=Math.max(14,Math.min(20,325/Math.max(1,String(value).length)))
      return (i?segment([539,y],[754,y],'#e9edf7',1):'')
        +text(544,y+h/2-6,label,14,c.muted)
        +text(544,y+h/2+17,value,size,color,'start',650)
        +(angleValue!=null?dial(730,y+h/2,17,angleValue):'')
    }).join('')
}
function graphGrid() {
  let html=`<rect x="24" y="14" width="467" height="372" fill="white" rx="14" stroke="${c.line}"/>`
  for(let i=-6;i<=6;i++){
    const ink=i?'#edf1f8':'#c5d0e6'
    html+=segment(screen([i,-5.5]),screen([i,5.5]),ink,1)
    if(Math.abs(i)<6)html+=segment(screen([-6.6,i]),screen([6.6,i]),ink,1)
    if(i && !(i%2))html+=text(screen([i,0])[0],378,i,13,c.muted,'middle',450)
    if(i && !(i%2) && Math.abs(i)<6)html+=text(46,screen([0,i])[1]+5,i,13,c.muted,'middle',450)
  }
  return html+text(474,194,'x',15,c.muted,'middle')+text(249,36,'y',15,c.muted,'middle')
}
const grid=graphGrid()
function crosshair(t) {
  const [x,y]=screen(t)
  return `<g data-target="true">`+circle([x,y],12,'#fff4e8',c.orange,2.5)
    +segment([x-17,y],[x+17,y],c.orange,2)+segment([x,y-17],[x,y+17],c.orange,2)
    +circle([x,y],4,'white',c.orange,2)+'</g>'
}
function armDrawing(p,active,ghost=false) {
  const pts=p.map(screen)
  return pts.slice(1).map((v,i)=>ghost?segment(pts[i],v,'#bfc9df',5,dashed):
    segment(pts[i],v,'#e4e9f8',19)+segment(pts[i],v,linkColors[i],active===i?15:11)
    +segment(pts[i],v,'#ffffff60',2)).join('')
    +pts.map((v,i)=>ghost?circle(v,4,'#c6cfe1'):circle(v,i===0?14:11,'#fff',i===active?c.orange:c.ink,3)
      +circle(v,i===0?6:4.7,i===pts.length-1?c.teal:i===active?c.orange:c.ink)).join('')
}

function drawArm({state:s}) {
  const {p,q,target,links,rows,ghost,trail,active,aux,inner,ring,projected}=s
  const center=screen(s.reachCenter||origin)
  const area=ring===false?'':circle(center,unit*(s.reachRadius||reach(links)),'#ece9ff71','#baaff7',1.8,dashed)
    +(inner?circle(center,unit*inner,'#fff','#baaff7',1.5,dashed):'')
  const labels=rows||[...q.map((v,i)=>['Joint '+(i+1),deg(v),linkColors[i],v]),
    ['Tip position',point(p.at(-1)),c.teal]]
  return grid+area+(ghost?armDrawing(ghost,null,true):'')
    +(trail?.length?path(trail.map(screen),c.teal,2.5,dashed):'')
    +(aux?path(aux.map(screen),c.blue,2,dashed):'')
    +(target?segment(screen(p.at(-1)),screen(target),c.orange,2,dashed):'')
    +armDrawing(p,active)
    +(projected?circle(screen(projected),7,'none',c.purple,2):'')
    +(target?crosshair(target):'')+metrics(labels)
}

// Intermediate poses follow the shortest local angular arcs. Reconstruct each
// segment from its length so that the arm cannot stretch during a transition.
function interpolate(a,b,t) {
  const prev=a.state, next=b.state
  if(prev.p.length!==next.p.length || prev.links.length!==next.links.length)return b
  const q=prev.q.map((v,i)=>v+angle(next.q[i]-v)*t)
  const start=add(prev.p[0],mul(sub(next.p[0],prev.p[0]),t))
  return {state:{...next,p:forward(next.links,q,start),q}}
}
function targetAt(x,y) {
  return {x:String(round(clamp((x-base[0])/unit,-6,6),1)),y:String(round(clamp((base[1]-y)/unit,-5.5,5.5),1))}
}

const common={category:'Kinematics',level:'Intermediate',draw:drawArm,interpolate,time:'O(n) per pose',space:'O(n)',
  legend:[['First link',c.purple],['Second link',c.blue],['Tip',c.teal]]}
const inverse={...common,category:'Inverse kinematics',targetAt,
  legend:[...common.legend,['Target',c.orange],['Reach','#baaff7']]}
function lesson(base,spec) {
  return {...base,...spec,run(input){return spec.solve(read(spec.fields,input))}}
}

const fk=lesson(common,{
  id:'forward-kinematics',name:'Forward kinematics',level:'Beginner',
  tags:'FK planar planar arm robot skeleton revolute parent local coordinates motion angles',
  summary:'Set three joint angles and follow the links from the base to the fingertip.',
  why:'Each joint turns relative to the link before it. Add rotations along the chain, then move one link length in the new direction. This is how an animated skeleton places a hand after its shoulder and elbow rotate.',
  fields:[joint('a','Shoulder',48),joint('b','Elbow',-80),joint('d','Wrist',64)],
  examples:[example('Folded arm',{a:65,b:145,d:-130}),example('Straight reach',{a:30,b:0,d:0}),example('Parent turn',{a:138})],
  code:['p ← (0, 0), heading ← 0','for each link i:', '  heading ← heading + angle[i]', '  delta ← length[i] × (cos heading, sin heading)', '  p ← p + delta','return p'],
  solve({a,b,d}){
    const links=[2,2,1],q=[a*rad,b*rad,d*rad],p=forward(links,q),frames=[]
    const angles=[0,0,0]
    const emit=(i,line,title,message,head,delta)=>step(frames,title,message,line,
      {Link:Math.min(i+1,3),Heading:deg(head),'Tip x':show(p[i][0]),'Tip y':show(p[i][1])},
      {links,q:angles,p:forward(links,angles),active:i,aux:delta?[p[i],[p[i][0]+delta[0],p[i][1]],add(p[i],delta)]:null,
        rows:[['Local turn',deg(q[i]??0),c.purple,q[i]??0],['World heading',deg(head),c.blue,head],['Displacement',delta?point(delta):'—'],['Computed point',point(p[i]),c.teal]]})
    let head=0
    emit(0,0,'Start at the fixed base','All segments start along +x. The link lengths are 2, 2 and 1. Positive turns are counterclockwise.',0)
    for(let i=0;i<3;i++){
      emit(i,1,`Visit link ${i+1}`,`Start at ${point(p[i])}. The next segment is ${links[i]} units long and inherits a heading of ${deg(head)}.`,head)
      const prev=head
      head+=q[i];angles[i]=q[i]
      emit(i,2,`Rotate joint ${i+1} by ${deg(q[i])}`,`The world heading becomes ${deg(prev)} + (${deg(q[i])}) = ${deg(head)}. The remaining links turn with their parent.`,head)
      const delta=sub(p[i+1],p[i])
      emit(i,3,'Resolve the displacement',`Multiply the cosine and sine of ${deg(head)} by ${links[i]}. The horizontal and vertical increments are ${point(delta)}.`,head,delta)
      emit(i+1,4,`Place the endpoint at ${point(p[i+1])}`,`Add ${point(delta)} to ${point(p[i])}. This endpoint becomes the next local origin.`,head)
    }
    step(frames,`Tip at ${point(p.at(-1))}`,`The final orientation is ${deg(head)}. Try changing just the shoulder. The entire chain rotates without changing any link length.`,5,stats(q),{links,q,p})
    return frames
  }
})

function posePath(smooth) {
  return lesson(common,{
    id:smooth?'minimum-jerk':'joint-interpolation',name:smooth?'Minimum-jerk motion':'Joint interpolation',level:smooth?'Intermediate':'Beginner',
    tags:'joint space kinematics animation trajectory robot easing velocity acceleration quintic smoothstep',
    summary:smooth?'Ease into and out of a target pose with a quintic time curve.':'Move two joints at constant angular rates and trace the tip in space.',
    why:smooth?'For a fixed duration and endpoint poses with zero velocity and acceleration, this quintic minimizes integrated squared jerk in joint space. It gives animated joints smooth starts and stops. It does not impose torque limits.':'Moving each joint in equal increments is simple. The hand can still sweep a curved path and change speed because it rides on both rotating links. A straight tip path requires a different construction.',
    fields:[joint('a','Shoulder',110),joint('b','Elbow',-85)],
    examples:[example('Fold back',{a:45,b:172}),example('Opposite turns',{a:-110,b:125})],
    code:['start at q₀ = (0°, 0°)','for t from 0 to 1:',smooth?'  s ← 10t³ − 15t⁴ + 6t⁵':'  s ← t','  q ← q₀ + s × (goal − q₀)','  tip ← forward(q)','return tip path'],
    solve({a,b}){
      const links=[3,2],goal=[a*rad,b*rad],ghost=forward(links,goal),frames=[],trail=[]
      for(let j=0;j<=20;j++){
        const t=j/20, s=smooth?t**3*(10+t*(-15+6*t)):t, rate=smooth?30*t**2*(1-t)**2:1
        const q=mul(goal,s), p=forward(links,q)
        trail.push(p.at(-1))
        const rows=[['Elapsed time',show(t*100)+'%'],['Travel',show(s*100)+'%',c.purple],['Rate ds/dt',show(rate),c.blue],['Tip position',point(p.at(-1)),c.teal]]
        step(frames,j===0?'Set the destination':j===20?'Arrive at the target pose':`${show(s*100)}% of the joint motion`,
          j===0?`Aim for ${deg(goal[0])} and ${deg(goal[1])}. The dashed arm marks the goal. The green trace records the path of the tip.`:
          j===20?`Both joints reached their targets. The final normalized rate is ${show(rate)}. Compare the spacing of the tip positions along the curve.`:
          `At t = ${show(t)}, multiply each goal angle by ${round(s,3)}. The tip is at ${point(p.at(-1))} and the motion rate is ${show(rate)} times the average.`,
          j===0?0:j===20?5:(j%3)+2,stats(q,{'Time':show(t)}),{links,q,p,ghost,trail,rows})
      }
      return frames
    }
  })
}

// Resolve the two mirror solutions and project impossible goals to the nearest
// circle of the annulus. At a zero radius the chosen bearing is arbitrary.
function twoLink(xy,links,sign) {
  const [a,b]=links, d=length(xy), radius=clamp(d,Math.abs(a-b),a+b)
  const phi=d<1e-10?0:bearing(xy)
  const cos=clamp((radius*radius-a*a-b*b)/(2*a*b),-1,1)
  const elbow=sign*Math.acos(cos)
  const offset=Math.atan2(b*Math.sin(elbow),a+b*cos)
  const shoulder=angle(phi-offset)
  return {d,radius,phi,cos,elbow,offset,shoulder,xy:mul(dir(phi),radius)}
}
function closedForm(wrist) {
  const links=wrist?[2.5,1.5,1]:[3,2]
  return lesson(inverse,{
    id:wrist?'wrist-pose':'inverse-kinematics',name:wrist?'Wrist pose IK':'Two-link inverse kinematics',
    tags:'analytic robot trigonometry law cosines IK reachability elbow up elbow down hand pose end effector orientation',
    summary:wrist?'Place a tool at a target while keeping its final orientation fixed.':'Drag a goal and solve the shoulder and elbow angles using the law of cosines.',
    why:wrist?'With a known tool direction, step back by the tool length to get the wrist joint. Two links can reach that joint in either of two configurations. A reachable point may become impossible when you also require a particular orientation.':'The shoulder, elbow and target form a triangle. Its side lengths determine the bend, with two mirror solutions except at the reach limits. A target closer than the link length difference or farther than their sum is impossible.',
    time:'O(1)',space:'O(1)',
    fields:[...coordinates(),...(wrist?[joint('phi','Tool angle',-35)]:[]),branch],
    examples:[example('Other elbow',{bend:'Negative'}),example('Beyond reach',{x:5.8,y:4}),example('Too close',{x:wrist?1:0,y:0,...(wrist?{phi:0}:{})})],
    code:['read the target and elbow sign',wrist?'wrist ← goal − tool × direction(φ)':'wrist ← goal','r ← clamp(|wrist|, |a − b|, a + b)',
      'c ← (r² − a² − b²) / (2ab)','q₂ ← sign × acos(clamp(c, −1, 1))','β ← atan2(b sin q₂, a + b cos q₂)','q₁ ← atan2(y, x) − β',
      ...(wrist?['q₃ ← φ − q₁ − q₂']:[]),'check forward(q) against the goal'],
    solve(input){
      const target=[input.x,input.y],phi=(input.phi??0)*rad
      const center=wrist?sub(target,dir(phi)):target
      const sign=direction(input),sol=twoLink(center,links,sign)
      const {d,radius,cos,elbow,offset,shoulder}=sol
      const outside=Math.abs(d-radius)>1e-8, maxReach=links[0]+links[1], inner=links[0]-links[1]
      const frames=[],q=links.map(()=>0)
      function record(line,title,note,active,extra) {
        const p=forward(links,q),error=dist(p.at(-1),target)
        const rows=[['Target',point(target),c.orange],['Solved radius',show(radius)],...(extra||q.map((v,i)=>['Joint '+(i+1),deg(v),linkColors[i],v]))]
        step(frames,title,note,line,stats(q,{'Tip error':show(error)}),
          {links,q,p,inner,reachRadius:maxReach,reachCenter:wrist?dir(phi):origin,active,target,projected:line>=2?sol.xy:null,aux:wrist?[sol.xy,target]:null,rows,error})
      }
      record(0,`Reach ${point(target)}`,`Start with straight links of length ${links.join(', ')}. The elbow angle will be ${sign===1?'positive':'negative'}. Try the other bend for a mirror solution.`)
      if(wrist)record(1,'Back out the tool length',`Subtract a unit vector at ${deg(phi)} from the target. The wrist should be at ${point(center)}.`,2)
      record(2,outside?'The requested radius is impossible':'Check the reachable interval',
        `The first two links can reach radii ${inner} through ${maxReach}. The requested radius is ${show(d)}. ${outside?'Use the nearest boundary at '+show(radius)+' and keep the requested direction.':'Keep the requested radius.'}`)
      record(3,'Solve the triangle',`The cosine of the relative elbow angle is (${show(radius)}² − ${links[0]}² − ${links[1]}²) / (2 × ${links[0]} × ${links[1]}) = ${round(cos,4)}.`,
        1,[['Cosine',round(cos,4),c.blue],['Bend',input.bend,c.purple]])
      q[1]=elbow
      record(4,`Bend the elbow to ${deg(elbow)}`,'The bend sets the distance to the wrist. The shoulder still needs to aim the pair of links in the right direction.',1)
      record(5,'Measure the internal offset',`With a horizontal first link, the wrist vector points at ${deg(offset)}. Subtract this offset from the requested bearing.`,0,
        [['Bearing',deg(sol.phi),c.blue,sol.phi],['Offset',deg(offset),c.purple,offset]])
      q[0]=shoulder
      record(6,`Set the shoulder to ${deg(shoulder)}`,`Rotate both links by the difference between ${deg(sol.phi)} and ${deg(offset)}. The wrist reaches ${point(sol.xy)}.`,0)
      if(wrist) {
        q[2]=angle(phi-q[0]-q[1])
        record(7,'Restore the tool orientation',`The wrist turns by ${deg(q[2])} relative to the second link. This leaves the tool pointing at ${deg(phi)} in world space.`,2)
      }
      const tip=forward(links,q).at(-1)
      record(wrist?8:7,outside?'Closest feasible pose':'Target reached',
        `Forward kinematics places the tip at ${point(tip)}. ${outside?'The remaining gap is '+show(dist(tip,target))+' units. Try dragging the target closer to the reachable region.':'The two coordinates match the target. Change the elbow sign to compare both configurations.'}`)
      return frames
    }
  })
}

const chain=[2,1.75,1.25]
const initial=[55*rad,-75*rad,-25*rad]
const iterativeFields=coordinates(1.7,3.8)
const cases=[example('Across the base',{x:-2.3,y:2.6}),example('Outside reach',{x:5.6,y:3.3}),example('Fold inward',{x:.4,y:-.2})]

function solver({x,y}) {
  const frames=[],target=[x,y],trail=[],links=chain
  const tooFar=length(target)>reach(links)+1e-9
  const ghost=forward(links,initial)
  function emit(p,pass,line,title,note,active,extra=[]) {
    const q=localAngles(p), tip=p.at(-1),error=dist(tip,target)
    trail.push(tip)
    const rows=[['Target',point(target),c.orange],['Tip',point(tip),c.teal],['Gap',round(error,4)+' units',error<=limit?c.teal:c.ink],...extra]
    step(frames,title,note,line,{Pass:pass,Error:round(error,4),'Goal ≤':limit},{links,q,p,ghost,target,active,trail,error,rows})
  }
  function finish(p,pass,line,blocked=false) {
    const gap=dist(p.at(-1),target)
    const hit=gap<=limit && !tooFar
    emit(p,pass,line,hit?'Target reached':tooFar?'Target outside reach':blocked?'Joint limits block this pose':'Stopped before convergence',
      hit?`The gap is ${round(gap,4)}, within the tolerance of ${limit}. The dashed green trace follows the tip through the solve.`:
      tooFar?`The arm spans ${reach(links)} units and the target is ${show(length(target))} units away. No combination of angles can reach it.`:
      `The remaining gap is ${round(gap,4)}. This local method stopped at a constraint, a stationary point or the iteration limit. Another initial pose could give a different result.`)
    return frames
  }
  return {frames,target,links,tooFar,emit,finish}
}

function ccd(limited) {
  return lesson(inverse,{
    id:limited?'joint-limits':'ccd', name:limited?'CCD with joint limits':'Cyclic coordinate descent',
    level:limited?'Advanced':'Intermediate',tags:'CCD inverse kinematics IK iterative bone animation constraints hinge rotation joint limits robotics',
    summary:limited?'Clamp each rotation to a hinge range and inspect the remaining error.':'Rotate one joint at a time, starting with the joint nearest the fingertip.',
    why:limited?'Mechanical hinges and animated knees have restricted motion. Clamping inside each sweep keeps the pose valid throughout. This local strategy can settle with a residual gap even for a feasible target.':'One rotation aligns the vector to the tip with the vector to the goal. Working back to the root repeatedly reduces the distance. The exact final bend depends on the initial pose and joint order.',
    fields:limited?[...coordinates(-2,3),slider('bound','Angle limit',80,75,170)]:iterativeFields,examples:limited?[example('More freedom',{bound:155}),example('Target behind',{x:-3,y:-2}),...cases.slice(1)]:cases,
    time:'O(kn²) with full FK per joint',space:'O(n)',
    code:['initialize the joint angles','repeat a sweep from wrist to base:', '  u ← tip − joint, v ← goal − joint','  turn ← atan2(cross(u,v), dot(u,v))',
      limited?'  q[i] ← clamp(wrap(q[i]+turn), −L, L)':'  q[i] ← wrap(q[i] + turn)','  update all downstream links','stop at tolerance or sweep limit'],
    solve(input){
      const {target,links,emit,finish}=solver(input)
      const q=initial.slice(), bound=(input.bound||180)*rad
      let p=forward(links,q),pass=0
      emit(p,pass,0,'Start with a bent arm',`The target is ${point(target)}. ${limited?'Each joint must stay within ±'+input.bound+'°.':'The shoulder stays fixed in place while each joint can rotate freely.'}`)
      for(;pass<20 && dist(p.at(-1),target)>limit;){
        pass++
        const start=dist(p.at(-1),target)
        for(let i=links.length-1;i>=0;i--){
          const u=sub(p.at(-1),p[i]),v=sub(target,p[i])
          const turn=length(u)*length(v)<1e-10?0:Math.atan2(u[0]*v[1]-u[1]*v[0],dot(u,v))
          if(pass===1)emit(p,pass,3,`Inspect joint ${i+1}`,`From this pivot the tip lies at ${deg(bearing(u))} and the target at ${deg(bearing(v))}. The shortest aligning turn is ${deg(turn)}.`,i,[['Requested turn',deg(turn),c.purple,turn]])
          const desired=angle(q[i]+turn)
          q[i]=clamp(desired,-bound,bound)
          const clipped=q[i]!==desired
          p=forward(links,q)
          emit(p,pass,clipped?4:5,clipped?`Joint ${i+1} hits its limit`:`Rotate joint ${i+1}`,
            clipped?`The desired angle ${deg(desired)} exceeds the allowed range. Keep ${deg(q[i])} and let the next joint help.`:
            `Turn by ${deg(turn)}. The new local angle is ${deg(q[i])}. Only links downstream of this pivot move.`,i,
            [['Joint '+(i+1),deg(q[i]),linkColors[i],q[i]]])
          if(dist(p.at(-1),target)<=limit)break
        }
        if(Math.abs(start-dist(p.at(-1),target))<1e-7)break
      }
      return finish(p,pass,6,limited)
    }
  })
}

const fabrik=lesson(inverse,{
  id:'fabrik',name:'FABRIK',tags:'forward backward reaching inverse kinematics IK skeleton pose position joint constraints game animation',
  summary:'Pull the chain from the tip, then anchor the base and rebuild each link.',
  why:'FABRIK alternates between two distance constraints. The backward pass pins the tip and lets the base move. The forward pass pins the base and preserves all link lengths. It works directly with positions instead of solving a system of angles.',
  time:'O(kn) for k passes',space:'O(n)',fields:iterativeFields,examples:cases,
  code:['save the fixed base and link lengths','if out of reach, extend toward the target','repeat until close enough:', '  pin the tip to the target','  pull each predecessor one length away','  pin the root to the base','  push each successor one length away','return the anchored chain'],
  solve(input){
    const {target,links,emit,finish,tooFar}=solver(input)
    let p=forward(links,initial),pass=0
    const place=(a,b,len,fallback)=>add(a,mul(dir(length(sub(b,a))>1e-12?bearing(sub(b,a)):fallback),len))
    emit(p,0,0,'Record the link lengths',`The links measure ${links.join(', ')}. Preserve these lengths during both passes.`)
    if(tooFar){
      p=forward(links,[bearing(target),0,0])
      emit(p,0,1,'Stretch toward the target','Every link points in the same direction. This minimizes the remaining distance to a target beyond the arm’s reach.')
    }else while(pass<35 && dist(p.at(-1),target)>limit){
      pass++
      p[p.length-1]=target
      for(let i=links.length-1;i>=0;i--)p[i]=place(p[i+1],p[i],links[i],pi)
      emit(p,pass,4,'Pull backward from the goal',`Place the tip exactly at ${point(target)}. Reposition each parent one link length away. The base temporarily moves to ${point(p[0])}.`,2)
      p[0]=origin
      for(let i=0;i<links.length;i++)p[i+1]=place(p[i],p[i+1],links[i],0)
      emit(p,pass,6,'Push forward from the base',`Restore the base to (0, 0), then rebuild the chain outward. The tip is now ${round(dist(p.at(-1),target),4)} units from the goal.`,0)
    }
    return finish(p,pass,7)
  }
})

function jacobianIK(damped) {
  return lesson(inverse,{
    id:damped?'damped-least-squares':'jacobian-transpose',
    name:damped?'Damped least squares IK':'Jacobian transpose IK',
    tags:'Jacobian transpose robotics inverse kinematics singularity damping pseudoinverse numerical solver gradient DLS IK',
    level:'Advanced',time:'O(kn) in the plane',space:'O(n)',
    summary:damped?'Use a small regularizer to keep joint updates bounded near a singularity.':'Project the tip error onto each joint’s instantaneous direction of motion.',
    why:damped?'Near a straight configuration, tiny Cartesian corrections can demand very large joint rotations. Damping adds a positive value to both diagonal entries of the 2 × 2 system. A larger value favors smaller joint motion at the cost of more iterations.':'A column of the Jacobian tells how the end of the chain moves for one small joint turn. Dotting the error with each column gives a downhill direction for squared distance. It can be slow near a fully extended arm.',
    fields:[...iterativeFields,...(damped?[slider('lambda','Damping',0.4,0.1,2,.1)]:[])],
    examples:[example('Nearly straight',{x:4.9,y:.2}),example('Left side',{x:-1.6,y:3}),cases[1]],
    code:['start from a bent chain','repeat until close enough:', '  e ← goal − tip','  Jᵢ ← (−dyᵢ, dxᵢ) from joint to tip',
      damped?'  v ← solve(J Jᵀ + λ²I, e)':'  v ← e / sum of squared column lengths','  Δq ← Jᵀ v','  cap turns and recompute forward(q + Δq)','return pose and residual'],
    solve(input){
      const {target,links,emit,finish}=solver(input)
      const q=initial.slice(),lambda=input.lambda||0
      let p=forward(links,q),pass=0
      emit(p,pass,0,'Read the starting pose',`Measure the displacement from ${point(p.at(-1))} to the requested point ${point(target)}. Joint updates are measured in radians.`)
      while(pass<(damped?36:100)&&dist(p.at(-1),target)>limit) {
        pass++
        const tip=p.at(-1),err=sub(target,tip)
        const cols=q.map((_,i)=>[p[i][1]-tip[1],tip[0]-p[i][0]])
        if(pass===1)emit(p,pass,3,'Build one column per joint',`The first column is ${point(cols[0])}. This vector is perpendicular to the line from joint 1 to the tip. Repeat for joints 2 and 3.`,0)
        let xx=lambda**2,xy=0,yy=lambda**2
        for(const [x,y] of cols){xx+=x*x;xy+=x*y;yy+=y*y}
        const det=xx*yy-xy*xy
        const v=damped?[(yy*err[0]-xy*err[1])/det,(xx*err[1]-xy*err[0])/det]:mul(err,1/(xx+yy))
        const change=cols.map(j=>dot(j,v))
        const scale=Math.min(1,.32/Math.max(1e-8,...change.map(Math.abs)))
        if(pass===1)emit(p,pass,4,damped?'Solve a damped 2 × 2 system':'Scale the displacement',
          damped?`Add λ² = ${round(lambda**2,3)} to each diagonal. Solving this small system gives v = ${point(v)}.`:
          `Divide the error by the sum of squared column lengths, ${show(xx+yy)}. This sets the step size for the local gradient.`)
        for(let i=0;i<q.length;i++)q[i]=angle(q[i]+change[i]*scale)
        p=forward(links,q)
        emit(p,pass,6,`Update all three angles · ${pass}`,`Jᵀv gives turns of ${change.map(a=>deg(a*scale)).join(', ')} after capping the largest at 0.32 radians. Recompute the tip before the next linear approximation.`,null,
          [[damped?'Damping λ':'Step factor',damped?lambda:round(scale/(xx+yy),4),c.purple]])
        if(Math.max(...change.map(Math.abs))<1e-7)break
      }
      return finish(p,pass,7)
    }
  })
}

const cartesian=lesson(inverse,{
  id:'cartesian-path',name:'Straight-line tool path',tags:'Cartesian interpolation IK line path tracking manipulator robot trajectory animation',
  summary:'Sample a straight line in space, then solve the arm angles at every sample.',
  why:'A straight tool path usually requires nonlinear changes in the joints. Sampling in task space gives a predictable trajectory while the elbow follows its own curve. A line through the inner unreachable circle cannot be followed exactly.',
  time:'O(k) for k samples',space:'O(1) per sample',fields:[...coordinates(-2,3),branch],
  examples:[example('Cross the center',{x:-3,y:-1}),example('Fully extended',{x:4,y:3}),example('Beyond reach',{x:6,y:2})],
  code:['begin with the tip at (3, 1)','for each sample t from 0 to 1:', '  desired ← start + t × (goal − start)','  project radius into [1, 5]','  solve shoulder and elbow for desired','  append the actual tip to the trace'],
  solve(input){
    const target=[input.x,input.y],start=[3,1],links=[3,2],frames=[],trail=[]
    let deviation=0
    for(let i=0;i<=24;i++) {
      const t=i/24, desired=add(start,mul(sub(target,start),t)),sol=twoLink(desired,links,direction(input))
      const q=[sol.shoulder,sol.elbow],p=forward(links,q),err=dist(desired,p.at(-1))
      trail.push(p.at(-1));deviation=Math.max(deviation,err)
      step(frames,i===0?'Set the path endpoints':i===24?'Inspect the full trace':err>.0001?'Project an unreachable sample':`Solve sample ${i} of 24`,
        i===0?`Keep one elbow orientation while moving from (3, 1) to ${point(target)}. The blue segment is the desired tool path.`:
        i===24?`The largest sampled deviation was ${round(deviation,3)} units. Compare the tip path with joint interpolation.`:
        `The requested point is ${point(desired)}. ${err>.0001?'The nearest reachable point is '+point(sol.xy)+'.':'The arm reaches it with angles '+q.map(deg).join(' and ')+'.'}`,
        i===0?0:i===24?5:err>.0001?3:4,stats(q,{'Max gap':round(deviation,3)}),
        {links,q,p,inner:1,aux:[start,target],target,trail,projected:desired,error:err})
    }
    return frames
  }
})

export const algorithms=[fk,posePath(false),posePath(true),closedForm(false),closedForm(true),ccd(false),fabrik,jacobianIK(false),jacobianIK(true),ccd(true),cartesian]

// Orthographic projection of a spatial yaw / shoulder pitch / elbow chain.
// A vertical plane through the base axis reduces this IK problem to two links.
const spatialPose=([yaw,a,b])=>forward([3,2],[a,b]).map(([r,z])=>[r*Math.cos(yaw),r*Math.sin(yaw),z])
const xyz=p=>'('+p.map(show).join(', ')+')'
const projection=([x,y,z])=>[261+29*(x*Math.cos(pi/6)-y*.5),200+29*(x*.25+y*Math.cos(pi/6)/2-z*Math.cos(pi/6))]
function scene3D({state:s}) {
  const {q,p,goal,active}=s
  const proj=projection
  let floor=''
  for(let i=-5;i<=5;i++){
    floor+=segment(proj([i,-5,0]),proj([i,5,0]),'#dfe6f3',1.2)
    floor+=segment(proj([-5,i,0]),proj([5,i,0]),'#dfe6f3',1.2)
  }
  const axes=['x','y','z'].map((name,i)=>{
    const end=proj([0,1,2].map(j=>i===j?5.8:0))
    return segment(base,end,c.muted,1.6)+text(end[0]+(i===0?10:-12),end[1],name,15,c.muted,'middle')
  }).join('')
  const pts=p.map(proj), shadow=p.map(([x,y])=>proj([x,y,0]))
  const arm=pts.slice(1).map((v,i)=>segment(pts[i],v,'#dee5f5',18)+segment(pts[i],v,linkColors[i],12)+segment(pts[i],v,'#ffffff70',2)).join('')
    +pts.map((v,i)=>circle(v,i===0?14:11,'white',i===active?c.orange:c.ink,3)+circle(v,5,i===2?c.teal:c.ink)).join('')
  const target=goal?segment(proj([goal[0],goal[1],0]),proj(goal),c.orange,1.8,dashed)+segment(pts[2],proj(goal),c.orange,2,dashed)
    +circle(proj(goal),13,'none',c.orange,2.5)+circle(proj(goal),4,c.orange):''
  return floor+axes+path(shadow,'#afbbd3',5,dashed)+segment(pts[2],shadow[2],c.teal,1.5,dashed)
    +arm+target+metrics([['Base yaw',deg(q[0]),c.ink,q[0]],['Shoulder pitch',deg(q[1]),c.purple,q[1]],
      ['Elbow pitch',deg(q[2]),c.blue,q[2]],['Tip (x, y, z)',xyz(p[2]),c.teal],...(goal?[['Target',xyz(goal),c.orange]]:[])])
}
function spatial(ik) {
  return lesson(common,{
    id:ik?'inverse-kinematics-3d':'forward-kinematics-3d',category:ik?'Inverse kinematics':'Kinematics',
    name:ik?'3D arm inverse kinematics':'3D arm forward kinematics',level:ik?'Advanced':'Intermediate',
    tags:'3D robot arm manipulator spatial kinematics IK FK yaw shoulder pitch elbow joints orthographic',
    summary:ik?'Turn the base toward a 3D target and solve the resulting vertical triangle.':'Rotate a planar arm about its vertical axis and convert its tip into world coordinates.',
    why:ik?'A yaw joint selects a vertical plane. The shoulder and elbow then control radius and height. This particular three-axis arm solves position only. If the target is on the vertical axis, any base yaw works.':'A revolute base turns a two-link mechanism into a spatial arm. A side view gives the signed horizontal extension and height. The base yaw splits that extension into x and y. The dashed projection shows the extension on the floor.',
    time:'O(1)',space:'O(1)',draw:scene3D,legend:[['Shoulder link',c.purple],['Forearm',c.blue],['Floor projection','#afbbd3'],...(ik?[['Goal',c.orange]]:[])],
    interpolate(a,b,t){
      const q=a.state.q.map((v,i)=>v+angle(b.state.q[i]-v)*t)
      return {state:{...b.state,q,p:spatialPose(q)}}
    },
    fields:ik?[...['x','y','z'].map((k,i)=>slider(k,'Target '+k,[3,1,2.5][i],-4,4,.1)),branch]:[joint('yaw','Base yaw',-35),joint('a','Shoulder',62),joint('b','Elbow',-85)],
    examples:ik?[example('Vertical axis',{x:0,y:0,z:3}),example('Beyond reach',{x:4,y:4,z:4}),example('Other elbow',{bend:'Negative'})]:
      [example('Side view',{yaw:90,a:30,b:45}),example('Below the plane',{yaw:145,a:-25,b:-60})],
    code:ik?['start at the origin','yaw ← atan2(y, x)','r ← hypot(x, y)','solve planar IK on (r, z)','set shoulder angle','set elbow angle','measure 3D distance to target']:
      ['start along the positive x axis','rotate base around z','apply shoulder pitch','add relative elbow pitch','r ← 3 cos a + 2 cos(a + b)','z ← 3 sin a + 2 sin(a + b)','return (r cos yaw, r sin yaw, z)'],
    solve(input){
      const goal=ik?[input.x,input.y,input.z]:null
      const yaw=ik?bearing(goal):input.yaw*rad
      const r=ik?Math.hypot(input.x,input.y):0, sol=ik?twoLink([r,input.z],[3,2],direction(input)):null
      const a=ik?sol.shoulder:input.a*rad, b=ik?sol.elbow:input.b*rad
      const frames=[],q=[0,0,0]
      function record(line,title,note,active) {
        const p=spatialPose(q),error=goal?Math.hypot(...goal.map((v,i)=>v-p[2][i])):0
        step(frames,title,note,line,{Yaw:deg(q[0]),Shoulder:deg(q[1]),Elbow:deg(q[2]),...(ik?{Gap:round(error,3)}:{Height:show(p[2][2])})},{p,q,goal,active,error})
      }
      record(0,ik?'Read a point in space':'Start with two horizontal links',ik?`Move the tool to ${xyz(goal)}. The orange line projects the target onto the horizontal plane.`:'Start with links of lengths 3 and 2. Positive z points up. Yaw turns around z and pitch lifts a link above the floor.')
      q[0]=yaw
      record(1,`Rotate the base by ${deg(yaw)}`,ik&&r===0?'The target sits directly on the vertical axis. Use zero yaw because every vertical plane contains the target.':`The links now move in a vertical plane with a horizontal direction of ${point(dir(yaw))}.`,0)
      if(ik){
        record(2,'Collapse x and y to a radius',`The distance to the vertical axis is ${show(r)}. Solve the planar target ${point([r,input.z])} in the selected plane.`)
        record(3,'Solve the two-link triangle',`The bend cosine is ${round(sol.cos,3)}. The requested distance ${show(sol.d)} becomes ${show(sol.radius)} after applying the reach limits 1 and 5.`)
      }
      q[1]=a
      record(ik?4:2,`Pitch the shoulder by ${deg(a)}`,`The first link lifts the elbow to height ${show(3*Math.sin(a))}. The forearm inherits this pitch.`,1)
      q[2]=b
      record(ik?5:3,`Bend the elbow by ${deg(b)}`,`The two pitch angles add. The last link has an absolute pitch of ${deg(a+b)}.`,2)
      const tip=spatialPose(q)[2]
      if(!ik){
        record(4,'Calculate the horizontal reach',`The first and second links contribute ${show(3*Math.cos(a))} and ${show(2*Math.cos(a+b))} to the signed radius.`)
        record(5,'Calculate height',`Add the two vertical contributions to get z = ${show(tip[2])}. Yaw has no effect on this value.`)
      }
      const error=goal?Math.hypot(...goal.map((v,i)=>v-tip[i])):0
      record(6,ik?(error<1e-8?'Target reached':'Closest feasible pose'):'Recover the world position',
        `The tool is at ${xyz(tip)}. ${ik?'Its 3D distance from the goal is '+show(error)+' units.':'Change yaw to rotate the entire pose while keeping the height fixed.'}`)
      return frames
    }
  })
}
algorithms.push(spatial(false),spatial(true))

// Point motion in SI units. Position uses metric coordinates. Arrow lengths
// for velocity and acceleration are scaled independently and labeled.
const motionBase={...common,time:'O(k) for k samples',space:'O(1) per sample',
  legend:[['Position',c.purple],['Velocity',c.teal],['Acceleration',c.orange],['Path','#919fbc']],
  draw({state:s}) {
    const {p,v,a,bounds,trail,preview,rows}=s
    const [left,right,bottom,top]=bounds
    const scale=Math.min(372/Math.max(1,right-left),250/Math.max(1,top-bottom))
    const project=([x,y])=>[258+scale*(x-(left+right)/2),201-scale*(y-(bottom+top)/2)]
    const arrow=(vec,color,size)=>{
      if(length(vec)<1e-7)return ''
      const r=mul([vec[0],-vec[1]],size/length(vec)),tip=add(project(p),r),ang=bearing(r)
      return segment(project(p),tip,color,3)+[-.5,.5].map(d=>segment(tip,sub(tip,mul(dir(ang+d),8)),color,3)).join('')
    }
    const zero=project(origin)
    let axes=segment([33,zero[1]],[486,zero[1]],'#ccd6e5',1.8)+segment([zero[0],36],[zero[0],360],'#ccd6e5',1.8)
    for(let i=0;i<preview.length;i+=4)axes+=circle(project(preview[i]),3,'#b9c3d7')
    return axes+path(preview.map(project),'#919fbc',1.8,dashed)+path(trail.map(project),c.purple,3)
      +arrow(a,c.orange,35)+arrow(v,c.teal,51)+circle(project(p),10,c.purple,'white',2)
      +text(255,386,'Positions in metres · arrows show direction',14,c.muted,'middle')+metrics(rows)
  },
  interpolate(first,last,t) {
    const blend=k=>add(first.state[k],mul(sub(last.state[k],first.state[k]),t))
    return {state:{...last.state,p:blend('p'),v:blend('v'),a:blend('a')}}
  }
}
function samples(time,compute,note) {
  const frames=[],trail=[]
  const values=Array.from({length:25},(_,i)=>compute(i*time/24))
  const preview=values.map(s=>s.p)
  const xx=preview.map(p=>p[0]),yy=preview.map(p=>p[1])
  const bounds=[Math.min(0,...xx),Math.max(0,...xx),Math.min(0,...yy),Math.max(0,...yy)]
  for(const [i,s] of values.entries()) {
    const t=i*time/24,{p,v,a}=s
    trail.push(p)
    const [title,detail,line]=note(s,t,i)
    const rows=[['Time',show(t)+' s'],['Position (m)',point(p),c.purple],['Velocity (m/s)',point(v),c.teal],['Acceleration (m/s²)',point(a),c.orange]]
    step(frames,title,detail,line,{Time:show(t)+' s',Speed:show(length(v))+' m/s',Acceleration:show(length(a))+' m/s²'},
      {...s,rows,bounds,preview,trail,t})
  }
  return frames
}
const acceleration=lesson(motionBase,{
  id:'constant-acceleration',name:'Constant acceleration',level:'Beginner',
  summary:'Follow a point along a line and distinguish position, velocity and acceleration.',
  why:'Equal time intervals add the same velocity increment when acceleration is constant. The area under the velocity curve gives displacement. The point can stop and reverse, so the distance traveled may exceed the magnitude of the final displacement.',
  tags:'physics motion kinematics velocity acceleration distance displacement speed braking MRUA',
  fields:[slider('v','Initial speed',6,0,10,.5),slider('a','Acceleration',-2,-4,4,.5),slider('s','Duration',5,1,8,.5)],
  examples:[example('Steady velocity',{a:0}),example('From rest',{v:0,a:2}),example('Stop at 3 s',{s:3})],
  code:['begin at x = 0','for each time t:', '  v ← v₀ + at', '  x ← v₀t + ½at²','report x and v'],
  solve({v,a,s}){
    return samples(s,t=>({p:[v*t+a*t*t/2,0],v:[v+a*t,0],a:[a,0]}),({p,v:w},t,i)=>[
      i===0?'Begin at the origin':Math.abs(w[0])<1e-7?'The point is at rest':w[0]<0?'Moving left':'Moving right',
      `At ${show(t)} s, v = ${v} + (${a}) × ${show(t)} = ${show(w[0])} m/s. The signed displacement is ${show(p[0])} m. ${a===0?'The speed stays constant.':'Acceleration changes the velocity even when it passes through zero.'}`,
      i===0?0:i===24?4:2+i%2])
  }
})
const arc=lesson(motionBase,{
  id:'ball-trajectory',name:'A ball in free flight',level:'Beginner',tags:'projectile motion parabola gravity kinematics free fall sports animation physics',
  summary:'Separate the horizontal and vertical motion of a ball thrown across a court.',
  why:'In this idealized animation, gravity acts downward at 9.81 m/s² and air resistance is ignored. The ball moves horizontally at constant speed. Its vertical velocity passes through zero at the top even though acceleration remains downward.',
  fields:[slider('speed','Initial speed',9,1,14,.5),slider('angle','Launch angle',55,5,85,1,'°')],
  examples:[example('Shallow throw',{angle:25}),example('High lob',{angle:75})],
  code:['split speed into horizontal and vertical parts','duration ← 2vᵧ / g','for each time t until landing:', '  p ← (vₓt, vᵧt − ½gt²)','  velocity ← (vₓ, vᵧ − gt)','stop at ground level'],
  solve({speed,angle:theta}){
    const g=9.81,[x,y]=mul(dir(theta*rad),speed)
    return samples(2*y/g,t=>({p:[x*t,y*t-g*t*t/2],v:[x,y-g*t],a:[0,-g]}),({p,v},t,i)=>[
      i===0?'Resolve the starting velocity':i===12?'At the highest point':i===24?'Return to the ground':i<12?'Rising against gravity':'Moving downward',
      `The horizontal speed stays at ${show(x)} m/s. At ${show(t)} s the vertical speed is ${show(v[1])} m/s and the height is ${show(p[1])} m.`,
      i===0?0:i===24?5:3+i%2])
  }
})
const circular=lesson(motionBase,{
  id:'circular-motion',name:'Uniform circular motion',level:'Beginner',tags:'rotation kinematics centripetal acceleration angular velocity tangent radius orbit physics',
  summary:'Watch the velocity remain tangent to a circle as acceleration points inward.',
  why:'Speed can stay constant while the velocity vector changes direction. The inward acceleration grows with the radius and the square of the angular speed. Doubling angular speed makes the acceleration four times as large.',
  fields:[slider('r','Radius',3,1,6,.5),slider('omega','Angular speed',1,0.5,4,.5)],
  examples:[example('Twice as fast',{omega:2}),example('Larger radius',{r:5})],
  code:['set radius r and angular speed ω','for each time t in one period:', '  θ ← ωt','  p ← r(cos θ, sin θ)','  v ← ω(−y, x)','  a ← −ω²p'],
  solve({r,omega}){
    return samples(2*pi/omega,t=>{
      const p=mul(dir(omega*t),r)
      return {p,v:mul([-p[1],p[0]],omega),a:mul(p,-(omega**2))}
    },({v,a},t,i)=>[i===24?'One complete turn':`Angle ${deg(omega*t)}`,
      `The tangent speed is ${show(length(v))} m/s. The orange arrow points toward the center. The inward acceleration is ${show(length(a))} m/s².`,
      i===0?0:2+i%4])
  }
})
const drive=lesson(motionBase,{
  id:'differential-drive',name:'Differential-drive robot',tags:'mobile robotics odometry vehicle differential drive trajectory kinematics wheelbase unicycle',
  summary:'Change the two wheel speeds to drive straight, turn in an arc or spin in place.',
  why:'Assume two rolling wheels one metre apart, with no sideways slip. Their average linear speed moves the axle center. Their difference divided by the track width turns it. Constant wheel speeds give a circular path or its straight-line limit.',
  fields:[slider('left','Left wheel',1,-2,2,.25),slider('right','Right wheel',1.75,-2,2,.25)],
  examples:[example('Go straight',{left:1,right:1}),example('Spin in place',{left:-1,right:1}),example('Reverse',{left:-1,right:-1.5})],
  code:['v ← (left + right) / 2','ω ← (right − left) / track width','for each t from 0 to 4 s:', '  θ ← ωt','  if ω = 0: p ← (vt, 0)','  else p ← (v/ω) × (sin θ, 1 − cos θ)'],
  solve({left,right}){
    const speed=(left+right)/2,w=right-left
    return samples(4,t=>{
      const theta=w*t
      return {theta,p:w?mul([Math.sin(theta),1-Math.cos(theta)],speed/w):[t*speed,0],v:mul(dir(theta),speed),a:mul(dir(theta+pi/2),speed*w)}
    },({theta,p},t,i)=>[i===0?'Combine both wheel speeds':`Heading ${deg(theta)}`,
      `The axle moves at ${show(speed)} m/s and turns at ${show(w)} rad/s. After ${show(t)} s the center is at ${point(p)}. ${!w?'Both wheels move together.':!speed?'Opposite wheel speeds keep the center still.':'Unequal speeds bend the path.'}`,i<2?i:w?5:4])
  },
  draw(f){
    const {theta}=f.state
    const a=dir(-theta),d=[457,58]
    return motionBase.draw(f)+circle(d,27,'white',c.line)+segment(d,add(d,mul(a,19)),c.purple,3)+circle(add(d,mul(a,19)),4,c.purple)
  }
})
algorithms.push(acceleration,arc,circular,drive)
