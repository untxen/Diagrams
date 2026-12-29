// Small, bounded numerical experiments. Inputs choose a built-in function or
// supply numeric observations. No formulas are evaluated from strings.
import {check,colors,esc,integer,nums,step} from './algo-core.js?v=0.6.0'

const {ink,muted,blue,purple,teal,orange,red,line}=colors
const range=n=>Array.from({length:n},(_,i)=>i)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const distance2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2
const fmt=(x,k=4)=>Math.abs(x)<1e-12?'0':Math.abs(x)<10**-k||Math.abs(x)>1e5?x.toExponential(2):String(+x.toFixed(k))
const point=p=>'('+p.map(x=>fmt(x,2)).join(', ')+')'
const field=(key,label,value,hint)=>({key,label,value,hint})
const example=(name,values)=>({name,values})
const pick=(key,label,value,options)=>({key,label,value,options})
const label=(x,y,v,c=ink,size=16,align='middle',weight=500)=>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" font-weight="${weight}" fill="${c}">${esc(v)}</text>`
const path=(d,c=line,w=2,dash=false)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dash?' stroke-dasharray="6 6"':''}/>`
const box=(x,y,w,h,fill='white',stroke=line,r=10)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const curve=(points,color=blue,width=3,dash=false)=>({points,color,width,dash})
const patch=(points,color,opacity=.12)=>({points,color,opacity})
const marker=(p,color=blue,r=6,key,shape='circle')=>({p,color,r,key,shape})
const marks=(ps,c,r)=>ps.map(p=>marker(p,c,r))
const rect=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]]
const sample=(f,l,r,n=96)=>range(n+1).map(i=>{
  const x=l+(r-l)*i/n
  return [x,f(x)]
})
const base=[0,16,0,10]
function extend(ps) {
  const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1])
  const l=Math.min(0,...xs),r=Math.max(16,...xs),b=Math.min(0,...ys),t=Math.max(10,...ys)
  const scale=Math.max((r-l)/16,(t-b)/10)
  return [l,l+16*scale,b,b+10*scale]
}
// Notes sit outside the plot so moving points never cover the explanation.
function notesPanel(notes) {
  const gap=316/Math.max(4,notes.length)
  return box(586,22,198,350,'white',line,14)+notes.map(([name,value,c=ink],i)=>{
    const y=39+i*gap
    return (i?path(`M603 ${y}h164`,line,1):'')+label(685,y+gap/2-7,name,muted,15)
      +label(685,y+gap/2+19,value,c,Math.min(20,Math.max(13,Math.floor(260/String(value).length))),'middle',700)
  }).join('')
}
function drawPlot({state:s}) {
  const {bounds=base,areas=[],lines=[],dots=[],notes=[]}=s
  const [l,r,b,t]=bounds, X=x=>54+512*(x-l)/(r-l),Y=y=>347-320*(y-b)/(t-b)
  const poly=ps=>ps.map(([x,y])=>X(x)+','+Y(y)).join(' ')
  let result=box(42,14,536,346,'white',line,11)
  const xDigits=r-l<.1?6:r-l<1?4:2
  for(let i=0;i<=4;i++) {
    const x=l+(r-l)*i/4
    result+=path(`M${X(x)} 27V347`,'#e1e9f4',1.2)+label(X(x),382,fmt(x,xDigits),muted,14)
  }
  for(let i=0;i<=5;i++) {
    const y=b+(t-b)*i/5,value=fmt(y,2)
    result+=path(`M54 ${Y(y)}H566`,'#e1e9f4',1.2)+label(45,Y(y)+5,value,muted,Math.min(14,Math.max(10,Math.floor(66/value.length))),'end')
  }
  if(l<=0&&r>=0) result+=path(`M${X(0)} 27V347`,'#a4b2c7',1.7)
  if(b<=0&&t>=0) result+=path(`M54 ${Y(0)}H566`,'#a4b2c7',1.7)
  result+=areas.map(({points,color,opacity})=>`<polygon points="${poly(points)}" fill="${color}" fill-opacity="${opacity}"/>`).join('')
  result+=lines.filter(g=>g.points.length>1).map(({points,color,width,dash})=>path('M'+poly(points),color,width,dash)).join('')
  result+=dots.map(({p,color,r,key,shape})=>{
    const d=shape==='diamond'?`<path d="M0 -${r}L${r} 0 0 ${r} -${r} 0Z"/>`:`<circle r="${r}"/>`
    return `<g${key==null?'':' data-move="'+esc(key)+'"'} transform="translate(${X(p[0])} ${Y(p[1])})" fill="${shape==='ring'?'none':color}" stroke="${shape==='ring'?color:'white'}" stroke-width="${shape==='ring'?3:1.8}">${d}</g>`
  }).join('')
  return result+notesPanel(notes)
}
const span=(l,r,ys)=>{
  const lo=Math.min(0,...ys),hi=Math.max(0,...ys),pad=(hi-lo)*.09||1
  return [l,r,lo-pad,hi+pad]
}

const functions=[
  {name:'x² − 2',f:x=>x*x-2,df:x=>2*x,lo:1,hi:2},
  {name:'x³ − 2',f:x=>x**3-2,df:x=>3*x*x,lo:1,hi:2},
  {name:'cos(x) − x',f:x=>Math.cos(x)-x,df:x=>-Math.sin(x)-1,lo:0,hi:1}
]
const maximum=field('iterations','Iteration limit','8','1 to 20 iterations')
const rootBase={
  draw:drawPlot,fields:[pick('fn','Function','x² − 2',functions.map(f=>f.name)),maximum],
  examples:[example('Cube root',{fn:'x³ − 2',iterations:'12'}),example('Cosine fixed point',{fn:'cos(x) − x',iterations:'15'})],
  tags:'numerical analysis equation root finding nonlinear scalar calculus convergence zero',
  time:'O(iterations)',space:'O(1)'
}
function rootSetup(input) {
  const fn=functions.find(d=>d.name===input.fn)
  check(fn,'Choose one of the continuous functions.')
  return {...fn,n:integer(input.iterations,1,20,'Iteration limit')}
}
const bisection={
  ...rootBase,id:'bisection',name:'Bisection method',level:'Beginner',
  summary:'Bracket a zero of a continuous function, then halve the possible interval.',
  why:'A sign change guarantees a root somewhere between the endpoints for a continuous function. Keeping the half with opposite signs halves the width each time. This method does not require derivatives.',
  legend:[['Function',blue],['Bracket',purple],['Midpoint',orange],['Estimate',teal]],
  code:['choose a bracket with f(left) × f(right) < 0','repeat until the iteration limit:','  middle = (left + right) / 2','  if f(middle) = 0: return middle','  if f(middle) × f(left) > 0: left = middle','  else: right = middle','return the midpoint of the final bracket'],
  run(input) {
    const {name,f,lo,hi,n}=rootSetup(input),frames=[]
    let l=lo,r=hi,k=0
    function show(title,text,i) {
      const x=(l+r)/2,w=Math.max(r-l,.00001),start=l-.18*w,end=r+.18*w
      const bounds=span(start,end,[f(start),f(end)]),c=i===6?teal:orange
      step(frames,title,text,i,{Halvings:k,Width:fmt(r-l,6),Estimate:fmt(x,7)},{
        x,l,r,bounds,areas:[patch(rect(l,r,bounds[2],bounds[3]),purple,.08)],
        lines:[curve(sample(f,start,end)),curve([[l,f(l)],[l,0],[r,0],[r,f(r)]],purple,2,true),curve([[x,0],[x,f(x)]],c,2)],
        dots:[...marks([[l,f(l)],[r,f(r)]],purple),marker([x,f(x)],c,7,'middle')],
        notes:[['Function',name,blue],['Left',fmt(l,7),purple],['Right',fmt(r,7),purple],['Midpoint',fmt(x,7),c],['f(midpoint)',fmt(f(x),6)]]
      })
    }
    show('Bracket a zero',`At ${lo} the function is ${fmt(f(lo))}. At ${hi} it is ${fmt(f(hi))}. The signs differ. Each step zooms into the surviving bracket.`,0)
    while(k<n) {
      const mid=(l+r)/2,v=f(mid)
      k++
      if(v===0) {l=r=mid;break}
      const moveLeft=f(l)*v>0
      if(moveLeft) l=mid
      else r=mid
      show(moveLeft?'Keep the right half':'Keep the left half',
        `At ${fmt(mid,7)}, f is ${fmt(v,7)}. Move the same-sign ${moveLeft?'left':'right'} endpoint to that test point. The orange point is the next midpoint.`,moveLeft?4:5)
    }
    show('Return the midpoint',`The root is within ${fmt((r-l)/2,8)} of ${fmt((l+r)/2,8)}. More halvings tighten that bound.`,6)
    return frames
  }
}
function slopeLesson(newton) {
  return {
    ...rootBase,id:newton?'newton-method':'secant-method',name:newton?'Newton’s method':'Secant method',level:'Intermediate',
    summary:newton?'Use the x-intercept of a tangent as the next estimate of a root.':'Replace a derivative with a slope through two recent samples.',
    why:newton?'Near a simple root the tangent often gives a much better estimate. A poor starting point or a nearly horizontal tangent can cause failure. The built-in functions start on a well-behaved interval.':
      'Secants use only function values, making them useful when derivatives are inconvenient. The two latest estimates need not bracket the root. Nearly equal function values can make the slope unreliable.',
    tags:rootBase.tags+(newton?' Newton Raphson tangent derivative':' secant finite difference chord'),
    legend:[['Function',blue],[newton?'Tangent':'Secant',purple],['Sample',orange],['Next estimate',teal]],
    code:[newton?'start at the upper endpoint':'start with previous and current estimates','repeat until tolerance or limit:',newton?'  slope = derivative(x)':'  slope = (f(x) − f(previous)) / (x − previous)','  if slope is too small: stop','  next = x − f(x) / slope','  previous = x, x = next','return x'],
    run(input) {
      const {name,f,df,lo,hi,n}=rootSetup(input),frames=[]
      let previous=lo,x=hi,k=0
      const tol=1e-10
      function show(title,text,i,slope,next) {
        const a=newton?x:previous,points=[[a,f(a)],[x,f(x)]]
        const bounds=span(lo-.25,hi+.25,[f(lo-.25),f(hi+.25)])
        const lines=[curve(sample(f,bounds[0],bounds[1]))],dots=[marker([x,f(x)],i===6?teal:orange,7,'current')]
        if(!newton) dots.unshift(marker(points[0],orange,6,'previous'))
        if(next!=null) {
          const ps=[...points,[next,0]].sort((u,v)=>u[0]-v[0])
          lines.push(curve(ps,purple,3),curve([[next,0],[next,f(next)]],teal,2,true))
          dots.push(marker([next,0],teal,7,'estimate'))
        }
        step(frames,title,text,i,{Iteration:k,Residual:fmt(Math.abs(f(x)),7)},{
          x,bounds,lines,dots,notes:[['Function',name,blue],['Current x',fmt(x,8),orange],['f(x)',fmt(f(x),7)],
            ['Slope',slope==null?'—':fmt(slope),purple],['Next',next==null?'—':fmt(next,8),teal]]
        })
      }
      show('Choose the starting '+(newton?'point':'points'),newton?`Start from x = ${x}. Use the derivative to find the slope here.`:`Use ${previous} and ${x} as the initial estimates. Join their function values with a straight line.`,0)
      while(k<n&&Math.abs(f(x))>tol) {
        const slope=newton?df(x):(f(x)-f(previous))/(x-previous)
        if(Math.abs(slope)<1e-12) {show('Slope too small','Avoid dividing by a value too close to zero.',3,slope);return frames}
        const next=x-f(x)/slope
        k++
        show('Intersect the x-axis',`The ${newton?'tangent':'secant'} has slope ${fmt(slope,6)}. Subtract f(x) divided by this slope to move to ${fmt(next,8)}.`,4,slope,next)
        previous=x
        x=next
      }
      show(Math.abs(f(x))<=tol?'Residual tolerance met':'Iteration limit reached',`The final estimate is ${fmt(x,8)}. The absolute function value there is ${fmt(Math.abs(f(x)),8)}.`,6)
      return frames
    }
  }
}

const integrands=[
  {name:'sin(x)',f:Math.sin,area:1-Math.cos(3)},
  {name:'x²',f:x=>x*x,area:9},
  {name:'1 / (1 + x²)',f:x=>1/(1+x*x),area:Math.atan(3)}
]
function quadrature(simpson) {
  return {
    id:simpson?'simpson-rule':'trapezoidal-rule',name:simpson?'Simpson’s rule':'Trapezoidal rule',level:simpson?'Intermediate':'Beginner',draw:drawPlot,
    summary:simpson?'Approximate an integral by fitting a parabola through each group of three samples.':'Estimate the area below a curve by joining adjacent samples with straight edges.',
    why:simpson?'Simpson’s weights 1, 4 and 1 integrate the fitted parabola exactly. Equal spacing and an even interval count are required. The result is exact for polynomials of degree at most three.':
      'Each trapezoid has area equal to its width times the mean of its endpoint heights. Straight lines are integrated exactly. Curvature can lead to overestimates or underestimates.',
    time:'O(n)',space:'O(1)',tags:'quadrature calculus definite integral numerical integration approximation area',
    fields:[pick('fn','Function','sin(x)',integrands.map(f=>f.name)),field('intervals','Intervals','6',simpson?'An even count from 2 to 18':'2 to 18 equal intervals')],
    examples:[example('Quadratic',{fn:'x²',intervals:'4'}),example('Finer partition',{fn:'1 / (1 + x²)',intervals:'14'})],
    legend:[['Function',blue],['Current panel',purple],['Previous panels',teal],['Samples',orange]],
    code:['h = 3 / n, total = 0',simpson?'for i = 0, 2, …, n − 2:':'for i = 0, 1, …, n − 1:',
      simpson?'  fit a parabola through samples i, i+1, i+2':'  join samples i and i+1',
      simpson?'  area = h (fᵢ + 4fᵢ₊₁ + fᵢ₊₂) / 3':'  area = h (fᵢ + fᵢ₊₁) / 2','  total += area','return total'],
    run(input) {
      const item=integrands.find(d=>d.name===input.fn)
      check(item,'Choose one of the sample functions.')
      const {name,f,area}=item,n=integer(input.intervals,2,18,'Intervals'),frames=[]
      check(!simpson||n%2===0,'Simpson’s rule needs an even interval count.')
      const h=3/n,groups=[],samples=sample(f,0,3,n),actual=sample(f,0,3)
      const bounds=span(0,3,actual.map(p=>p[1]))
      let total=0
      function show(title,text,i,ps=[],part=0) {
        const areas=groups.map((g,j)=>patch(g,i===4&&j===groups.length-1?purple:teal,.18))
        step(frames,title,text,i,{Panels:groups.length,Area:fmt(total,6)},{
          total,bounds,areas,lines:[...areas.map(g=>curve(g.points,g.color,2)),curve(actual,blue,2.4,true)],
          dots:[...marks(samples,blue,4),...marks(ps,orange,7)],
          notes:[['Function',name,blue],['Width h',fmt(h)],['Panel area',fmt(part,6),purple],['Running total',fmt(total,6),teal],['Exact integral',fmt(area,6)]]
        })
      }
      show('Partition [0, 3]',`Use ${n} equal intervals of width ${fmt(h)}. ${simpson?'Pair the intervals to fit one parabola per panel.':'Each interval forms one trapezoid.'}`,0)
      for(let i=0;i<n;i+=simpson?2:1) {
        const ps=samples.slice(i,i+(simpson?3:2)),l=ps[0][0],r=ps.at(-1)[0],[a,b,c]=ps.map(p=>p[1])
        const part=simpson?h*(a+4*b+c)/3:h*(a+b)/2
        const top=simpson?sample(x=>{
          const u=(x-l)/h
          return a*(u-1)*(u-2)/2-b*u*(u-2)+c*u*(u-1)/2
        },l,r,30):ps
        groups.push([[l,0],...top,[r,0]])
        total+=part
        show('Add panel '+groups.length,`From ${fmt(l)} to ${fmt(r)}, ${simpson?'weight the middle sample four times':'average the endpoint heights'}. This contributes ${fmt(part,6)} to the integral.`,4,ps,part)
      }
      show('Compare with the exact integral',`The estimate is ${fmt(total,7)}. Its absolute error is ${fmt(Math.abs(total-area),7)}. Try changing the interval count.`,5)
      return frames
    }
  }
}
const calculus=[bisection,slopeLesson(true),slopeLesson(false),quadrature(false),quadrature(true)]

const systemFields=[
  field('a','Row 1','5 1 1 10','Three coefficients and the right side, all integers from −20 to 20'),
  field('b','Row 2','1 4 -1 6','a b c d represents ax + by + cz = d'),
  field('c','Row 3','1 -1 5 14','Use the same variable order as the other rows.')
]
const matrixInput=({a,b,c})=>[a,b,c].map(s=>nums(s,4,4,-20,20))
const symbols=['x','y','z']
const residual=(matrix,v)=>Math.max(...matrix.map(r=>Math.abs(sum(v.map((a,j)=>a*r[j]))-r[3])))
function drawSystem({state:{matrix,vector,active,pivot,column,notes,pending}}) {
  let svg=box(18,22,553,350)+notesPanel(notes)
  const cell=i=>91+132*i
  for(let i=0;i<4;i++) svg+=label(cell(i),55,[...symbols,'Right side'][i],muted,17)
  svg+=path('M409 65V230',line,2)
  matrix.forEach((r,i)=>{
    const y=92+56*i
    r.forEach((value,j)=>{
      const c=i===active?orange:i===pivot&&j===column?purple:i===pivot?blue:null
      svg+=box(cell(j)-54,y-23,108,46,c||'#f5f7fc',c||line,8)+label(cell(j),y+6,fmt(value),c?'white':ink,18,'middle',600)
    })
  })
  svg+=path('M41 241H547',line,1)+label(45,270,pending?'Next estimates · old values below':'Solution vector',muted,16,'start')
  vector.forEach((v,i)=>{
    const val=pending?pending[i]:v,x=110+181*i
    svg+=label(x,310,symbols[i]+' = '+(val==null?'?':fmt(val,5)),val==null?muted:teal,18,'middle',700)
    if(pending) svg+=label(x,345,fmt(v,5),muted,16)
  })
  return svg
}
const systemBase={
  draw:drawSystem,tags:'linear algebra matrix simultaneous linear equations solve systems augmented matrix',
  fields:systemFields,legend:[['Active row',orange],['Pivot row',blue],['Pivot',purple],['Solution',teal]]
}
const gaussian={
  ...systemBase,id:'gaussian-elimination',name:'Gaussian elimination',level:'Intermediate',
  summary:'Use partial pivoting to form a triangular system and solve it from the bottom up.',
  why:'Row swaps and subtracting multiples of one equation from another preserve the solution. A large available pivot reduces amplification of rounding error. This example requires a unique solution.',
  time:'O(n³)',space:'O(n²) including matrix',
  examples:[example('Swap at the start',{a:'0 2 1 7',b:'3 -1 1 4',c:'1 2 -1 2'}),example('Negative solution',{a:'2 1 0 0',b:'1 4 1 4',c:'0 1 3 -7'})],
  code:['form the augmented matrix','for each pivot column k:','  swap in the largest absolute pivot at or below k','  for each lower row i:','    row[i] −= (a[i,k] / a[k,k]) × row[k]','for i from last to first:','  subtract known terms, then divide by the diagonal','return the solution vector'],
  run(input) {
    const original=matrixInput(input),matrix=original.map(r=>[...r]),vector=[null,null,null],frames=[]
    function show(title,text,i,pivot=-1,active=-1,factor) {
      step(frames,title,text,i,{Known:vector.filter(v=>v!=null).length,Row:active<0?'—':active+1},{
        matrix,vector,active,pivot,column:pivot,notes:[['Pivot row',pivot<0?'—':pivot+1,purple],['Active row',active<0?'—':active+1,orange],
          ['Factor',factor==null?'—':fmt(factor)],['Max residual',vector.includes(null)?'—':fmt(residual(original,vector)),teal]]
      })
    }
    show('Write the augmented matrix','The first three columns are the coefficients of x, y and z. The last column holds the right sides.',0)
    for(let k=0;k<3;k++){
      let row=k
      for(let j=k+1;j<3;j++) if(Math.abs(matrix[j][k])>Math.abs(matrix[row][k])) row=j
      check(Math.abs(matrix[row][k])>1e-10,'The matrix is singular. Use three independent equations with a unique solution.')
      if(row!==k) [matrix[k],matrix[row]]=[matrix[row],matrix[k]]
      show('Choose the '+symbols[k]+' pivot',`${row===k?'Keep row '+(k+1):'Swap rows '+(row+1)+' and '+(k+1)}. The largest available absolute pivot in this column is ${fmt(Math.abs(matrix[k][k]))}.`,2,k)
      for(let i=k+1;i<3;i++){
        const factor=matrix[i][k]/matrix[k][k]
        matrix[i]=matrix[i].map((v,j)=>v-factor*matrix[k][j])
        matrix[i][k]=0
        show('Eliminate '+symbols[k]+' from row '+(i+1),`Subtract ${fmt(factor)} times the pivot row. Apply the operation to every coefficient and the right side.`,4,k,i,factor)
      }
    }
    for(let i=2;i>=0;i--){
      const r=matrix[i],known=sum(vector.map((v,j)=>j>i?v*r[j]:0))
      vector[i]=(r[3]-known)/r[i]
      show('Solve for '+symbols[i],`Subtract the known contribution ${fmt(known)} from ${fmt(r[3])}, then divide by ${fmt(r[i])}. This gives ${symbols[i]} = ${fmt(vector[i])}.`,6,-1,i)
    }
    show('Check the original equations',`The solution is (${vector.map(v=>fmt(v)).join(', ')}). The largest absolute residual in the original system is ${fmt(residual(original,vector))}.`,7)
    return frames
  }
}
const jacobi={
  ...systemBase,id:'jacobi-iteration',name:'Jacobi iteration',level:'Advanced',
  summary:'Refine a solution by updating every variable from the previous vector.',
  why:'Each row can be evaluated independently because all updates read the same old vector. Strict diagonal dominance guarantees convergence here. A small residual indicates that the estimates nearly satisfy the original equations.',
  time:'O(iterations · n²)',space:'O(n) beyond matrix',
  fields:[...systemFields,maximum],legend:[['Updating',orange],['Computed',teal]],
  examples:[example('Faster convergence',{a:'9 1 0 11',b:'1 9 1 13',c:'0 1 8 18',iterations:'12'}),example('Slower convergence',{a:'3 1 1 6',b:'1 3 1 4',c:'1 1 3 5',iterations:'15'})],
  code:['start from the zero vector','repeat until tolerance or limit:','  for each row i:','    next[i] = (b[i] − sum of off-diagonal terms) / a[i,i]','  replace the entire old vector with next','  measure the maximum absolute residual','return the estimate'],
  run(input) {
    const matrix=matrixInput(input),n=integer(input.iterations,1,20,'Iteration limit'),frames=[]
    check(matrix.every((r,i)=>Math.abs(r[i])>sum(r.slice(0,3).map((v,j)=>j===i?0:Math.abs(v)))),
      'Use strictly dominant diagonals. In each row the absolute diagonal coefficient must exceed the sum of the other two absolute coefficients.')
    let vector=[0,0,0],iteration=0
    function show(title,text,line,active=-1,pending) {
      const error=residual(matrix,vector)
      step(frames,title,text,line,{Iteration:iteration,Residual:fmt(error,6)},{
        matrix,vector,pending,active,notes:[['Iteration',iteration],['Updating',symbols[active]??'—',orange],
          ['Max residual',fmt(error,6),teal],['Stop below','0.000001']]
      })
    }
    show('Start from zero','Use the old vector for every row in the same round. Replace all three values together.',0)
    while(iteration<n&&residual(matrix,vector)>=1e-6){
      iteration++
      const next=[null,null,null]
      matrix.forEach((r,i)=>{
        const terms=sum(vector.map((v,j)=>j===i?0:v*r[j]))
        next[i]=(r[3]-terms)/r[i]
        show('Update '+symbols[i],`Use the previous vector. Subtract ${fmt(terms)} from ${r[3]} and divide by ${r[i]} to obtain ${fmt(next[i])}.`,3,i,next)
      })
      vector=next
      show('Commit the full vector',`The largest absolute equation error is now ${fmt(residual(matrix,vector),6)}.`,5)
    }
    show(residual(matrix,vector)<1e-6?'Residual tolerance met':'Iteration limit reached','The current estimate is ('+vector.map(v=>fmt(v,5)).join(', ')+').',6)
    return frames
  }
}
function pairs(raw,min,max,low=0,high=16) {
  const values=nums(raw,2*min,2*max,low,high)
  check(values.length%2===0,'Pair every x with its y coordinate.')
  return range(values.length/2).map(i=>values.slice(i*2,i*2+2))
}
const lagrange={
  id:'lagrange-interpolation',name:'Lagrange interpolation',level:'Intermediate',draw:drawPlot,
  summary:'Build a polynomial that passes through every data point with a weighted sum of basis functions.',
  why:'Each basis polynomial equals one at its own x coordinate and zero at all others. Multiplying it by the corresponding y preserves that observation. High-degree interpolants can oscillate between observations.',
  time:'O(n²) per evaluation',space:'O(n)',tags:'polynomial interpolation Lagrange basis fitting numerical analysis',
  fields:[field('points','Observations','0 2, 2 5, 5 1, 8 4','2 to 5 x y pairs from −9 to 9, with distinct x values'),field('query','Evaluate at x','4','A whole number between the smallest and largest x')],
  examples:[example('Recover x²',{points:'-2 4, 0 0, 3 9',query:'1'}),example('Exact observation',{query:'5'})],
  legend:[['Data',blue],['New term',purple],['Sum',teal],['Estimate',orange]],
  code:['start with P(x) = 0','for each point (xᵢ, yᵢ):','  Lᵢ(x) = product of (x−xⱼ)/(xᵢ−xⱼ) over j ≠ i','  P(x) += yᵢ Lᵢ(x)','return P(query)'],
  run(input) {
    const ps=pairs(input.points,2,5,-9,9),xs=ps.map(p=>p[0]),l=Math.min(...xs),r=Math.max(...xs),frames=[]
    check(new Set(xs).size===ps.length,'Each observation needs a distinct x coordinate.')
    const q=integer(input.query,l,r,'Query')
    const basis=(i,x)=>xs.reduce((product,t,j)=>j===i?product:product*(x-t)/(xs[i]-t),1)
    const estimate=(k,x)=>sum(ps.slice(0,k).map((p,j)=>p[1]*basis(j,x)))
    function show(title,text,line,k,j=-1) {
      const value=estimate(k,q),partial=sample(x=>estimate(k,x),l,r)
      const term=j<0?[]:sample(x=>ps[j][1]*basis(j,x),l,r)
      const bounds=span(l,r,[...ps,...partial,...term,[q,value]].map(p=>p[1]))
      step(frames,title,text,line,{Terms:k,Estimate:fmt(value)},{
        value,bounds,lines:[curve(term,purple,2,true),curve(partial,teal),curve([[q,0],[q,value]],orange,2,true)],
        dots:[...marks(ps,blue,7),...(j<0?[]:[marker(ps[j],purple,10,null,'ring')]),marker([q,value],orange,6,'query')],
        notes:[['Query x',q],['Basis value',j<0?'—':fmt(basis(j,q)),purple],['Contribution',j<0?'—':fmt(ps[j][1]*basis(j,q)),purple],['P(x)',fmt(value),teal]]
      })
    }
    show('Start with zero','Each observation contributes one term. The vertical scale adjusts to show both the new term and the running polynomial.',0,0)
    ps.forEach(([x,y],j)=>show('Add the term for x = '+x,`At x = ${q} this basis equals ${fmt(basis(j,q))}. Multiply by ${y} and add ${fmt(y*basis(j,q))} to the running value.`,3,j+1,j))
    show('All observations interpolated',`The polynomial has degree at most ${ps.length-1}. At x = ${q}, its value is ${fmt(estimate(ps.length,q),6)}.`,4,ps.length)
    return frames
  }
}
const numerical=[...calculus,gaussian,jacobi,lagrange]

const pointHint='x from 0 to 16, y from 0 to 10'
const pointField=field('points','Observations','1 2, 2 4, 4 3, 5 5, 7 4, 9 7, 11 6, 12 9, 15 8','2 to 14 distinct x y pairs. Use '+pointHint+'.')
function cloud(raw,min=2,max=14) {
  const ps=pairs(raw,min,max)
  check(ps.every(p=>p[1]<=10),'Use '+pointHint+'.')
  check(new Set(ps.map(String)).size===ps.length,'Use distinct coordinate pairs.')
  return ps
}
const centroid=ps=>[0,1].map(j=>mean(ps.map(p=>p[j])))
const palette=[blue,purple,teal,red]
function nearest(p,centers) {
  return centers.reduce((best,c,j)=>distance2(p,c)<distance2(p,centers[best])?j:best,0)
}
const kmeans={
  id:'k-means',name:'K-means clustering',level:'Intermediate',draw:drawPlot,
  summary:'Group points by alternating nearest-center assignments and centroid updates.',
  why:'For fixed centers, nearest assignments minimize squared distances. For fixed assignments, each group’s mean minimizes that same objective. The process can settle at different local solutions depending on the starting centers.',
  time:'O(n · k · rounds)',space:'O(n + k)',tags:'kmeans Lloyd unsupervised machine learning clustering centroid euclidean distance',
  fields:[{...pointField,value:'1 2, 3 4, 2 3, 6 6, 8 8, 7 9, 9 7, 12 2, 13 4, 15 3, 4 2'},field('k','Clusters','3','2 to 4, no more than the number of observations')],
  examples:[example('Two clusters',{k:'2'}),example('Four corners',{points:'1 1, 2 3, 2 9, 3 8, 13 8, 15 9, 15 1, 12 2',k:'4'})],
  legend:[['Cluster 1',blue],['Cluster 2',purple],['Cluster 3',teal],['Cluster 4',red],['Assigning',orange]],
  code:['seed first center at the first observation','until k centers: add the most distant point from its nearest center','repeat up to 20 rounds:','  assign each point to the nearest center','  if no assignments changed: stop','  replace each center with its group mean, retaining empty centers','return groups and centers'],
  run(input) {
    const ps=cloud(input.points),n=ps.length,k=integer(input.k,2,Math.min(n,4),'Cluster count')
    const frames=[],group=Array(n).fill(-1)
    let centers=[ps[0]],round=0,moves=0
    function show(title,text,line,index=-1) {
      const error=sum(ps.map((p,j)=>group[j]<0?0:distance2(p,centers[group[j]])))
      const assigned=group.filter(g=>g>=0).length
      step(frames,title,text,line,{Round:round,Assigned:assigned,Changes:moves},{
        centers,group,error,
        lines:ps.map((p,j)=>group[j]<0?curve([]):curve([p,centers[group[j]]],palette[group[j]],1.8,true)),
        dots:[...ps.map((p,j)=>marker(p,palette[group[j]]??muted,6)),
          ...centers.map((c,j)=>marker(c,palette[j],10,'center'+j,'diamond')),
          ...(index<0?[]:[marker(ps[index],orange,12,'active','ring')])],
        notes:[['Centers ◆',centers.length],['Assigned',assigned+' / '+n],['Round',round,purple],
          ['Memberships',centers.map((_,j)=>group.filter(g=>g===j).length).join(' · ')],['Squared error',assigned===n?fmt(error,3):'—',teal]]
      })
    }
    show('Seed the first cluster',`Choose ${point(ps[0])}, the first observation. Diamonds mark centers. Squared error sums each point’s squared distance to its assigned center.`,0)
    while(centers.length<k){
      const distances=ps.map(p=>distance2(p,centers[nearest(p,centers)]))
      const j=distances.indexOf(Math.max(...distances))
      centers.push(ps[j])
      show('Seed center '+centers.length,`${point(ps[j])} has the largest distance to its nearest existing center. Use it as the next seed.`,1,j)
    }
    while(round<20){
      round++
      moves=0
      ps.forEach((p,j)=>{
        const id=nearest(p,centers)
        if(id===group[j]) return
        group[j]=id
        moves++
        show('Assign point '+(j+1),`The nearest center to ${point(p)} is cluster ${id+1}, at distance ${fmt(Math.sqrt(distance2(p,centers[id])),3)}. Break ties by the lower cluster number.`,3,j)
      })
      if(!moves) break
      const totals=centers.map(()=>[0,0,0])
      ps.forEach(([x,y],j)=>{
        const t=totals[group[j]]
        t[0]+=x;t[1]+=y;t[2]++
      })
      centers=totals.map(([x,y,count],j)=>count?[x/count,y/count]:centers[j])
      show('Move the centers','Average x and y separately for each group. Retain the previous center of any empty group. Now reassess membership.',5)
    }
    show(moves?'Round limit reached':'Assignments stabilized',moves?'The run stopped at 20 rounds. Try a different order of the input points.':'No point changed groups. Each nonempty cluster is centered at its mean and no point has a closer alternative.',moves?6:4)
    return frames
  }
}

const labeledFields=[
  field('a','Class A','1 2, 3 5, 5 3, 6 7, 7 4','1 to 7 distinct x y pairs. Use '+pointHint+'.'),
  field('b','Class B','9 5, 10 2, 11 7, 13 6, 14 9','1 to 7 distinct x y pairs. Use '+pointHint+'.')
]
const labeledLegend=[['Class A',blue],['Class B',purple],['Active',orange],['Boundary',teal]]
function labeled({a,b}) {
  const A=cloud(a,1,7),B=cloud(b,1,7),ps=[...A,...B]
  check(new Set(ps.map(String)).size===ps.length,'Do not put the same point in both classes.')
  return {ps,labels:ps.map((_,i)=>i<A.length?0:1)}
}
const classified=(ps,labels)=>ps.map((p,i)=>marker(p,palette[labels[i]],7))
const xor={a:'3 2, 13 8',b:'3 8, 13 2'}
const adjacent={a:'2 3, 5 4, 8 1, 11 3',b:'3 7, 8 9, 15 6'}
const knn={
  id:'knn',name:'K-nearest neighbors',level:'Beginner',draw:drawPlot,
  summary:'Classify a new point by collecting votes from the k nearest labeled examples.',
  why:'This classifier stores observations and defers work until a query arrives. A small k can be sensitive to noise. Larger neighborhoods smooth local differences. Both coordinates use the same distance scale here.',
  time:'O(n log n) per query',space:'O(n)',tags:'KNN k nearest neighbor supervised learning Euclidean distance classification majority vote',
  fields:[...labeledFields,field('query','Query point','8 5',pointHint),field('k','Neighbors','3','An odd count from 1 to 9, at most the sample count')],
  examples:[example('One neighbor',{query:'6 5',k:'1'}),example('Wider vote',{query:'10 6',k:'7'})],
  legend:[['Class A',blue],['Class B',purple],['Query',orange],['Voting',teal]],
  code:['measure squared distance to each example','sort by distance, keeping input order on ties','visit the first k neighbors:','  add one vote for each neighbor’s class','return the majority class'],
  run(input) {
    const {ps,labels}=labeled(input),q=cloud(input.query,1,1)[0],k=integer(input.k,1,Math.min(9,ps.length),'Neighbor count')
    check(k%2===1,'Use an odd neighbor count for a unique majority.')
    const order=ps.map((p,i)=>({i,d:distance2(p,q)})).sort((a,b)=>a.d-b.d)
    const frames=[],votes=[0,0],selected=[]
    const show=(title,text,line,j=-1)=>step(frames,title,text,line,{Neighbors:selected.length,A:votes[0],B:votes[1]},{
      selected,votes,lines:selected.map(i=>curve([q,ps[i]],teal,2.4,true)),
      dots:[...classified(ps,labels),...selected.map(i=>marker(ps[i],teal,10,null,'ring')),marker(q,orange,8,'q','diamond')],
      notes:[['Query',point(q),orange],['Last distance',j<0?'—':fmt(Math.sqrt(distance2(ps[j],q)),3)],['Class A',votes[0],blue],['Class B',votes[1],purple]]
    })
    show('Measure distances',`The orange diamond is the query. Sort all samples by squared Euclidean distance to ${point(q)}. Keep input order for equal distances.`,0)
    for(const {i,d} of order.slice(0,k)){
      selected.push(i)
      votes[labels[i]]++
      show('Neighbor '+selected.length,`${point(ps[i])} is ${fmt(Math.sqrt(d),3)} units away and votes for class ${labels[i]?'B':'A'}.`,3,i)
    }
    show('Predict class '+(votes[0]>votes[1]?'A':'B'),`The nearest ${k} examples give ${votes[0]} votes to A and ${votes[1]} to B. The larger vote count wins.`,4)
    return frames
  }
}

// Intersections of ax + by + c = 0 with the visible rectangle.
function boundary(a,b,c,bounds=base){
  const [l,r,d,t]=bounds,ps=[]
  function add(x,y) {
    if(x>=l-1e-8&&x<=r+1e-8&&y>=d-1e-8&&y<=t+1e-8&&!ps.some(p=>distance2(p,[x,y])<1e-12)) ps.push([x,y])
  }
  if(Math.abs(b)>1e-10) for(const x of [l,r]) add(x,-(a*x+c)/b)
  if(Math.abs(a)>1e-10) for(const y of [d,t]) add(-(b*y+c)/a,y)
  return ps
}
const fitExamples=[example('Perfect line',{points:'0 1, 2 2, 6 4, 12 7, 16 9'}),example('Negative slope',{points:'1 9, 4 6, 6 7, 9 4, 13 3, 15 1'})]
const regression={
  id:'linear-regression',name:'Least squares linear regression',level:'Intermediate',draw:drawPlot,
  summary:'Fit a line that minimizes the sum of squared vertical errors.',
  why:'Centering the data turns the slope into a ratio of two sums. The intercept forces the line through the mean point. Large errors count quadratically, so an outlier can noticeably tilt the result.',
  time:'O(n)',space:'O(1) beyond input',tags:'ordinary least squares linear regression slope intercept residual supervised fitting',
  fields:[pointField],examples:fitExamples,
  legend:[['Observation',blue],['Mean point',purple],['Residual',orange],['Fit',teal]],
  code:['compute mean x and mean y','for each observation (x, y):','  Sxx += (x − mean x)²','  Sxy += (x − mean x)(y − mean y)','slope = Sxy / Sxx','intercept = mean y − slope × mean x','return fitted line and errors'],
  run({points}) {
    const ps=cloud(points),[mx,my]=centroid(ps),frames=[]
    check(ps.some(([x])=>x!==ps[0][0]),'At least two different x values are needed to determine a slope.')
    let xx=0,xy=0,slope=null,intercept=null,error=0
    function show(title,text,line,j=-1) {
      const fit=x=>x*slope+intercept
      const bounds=slope==null?base:extend(ps.map(([x])=>[x,fit(x)]))
      const lines=[curve([[mx,bounds[2]],[mx,bounds[3]]],purple,1.5,true),curve([[0,my],[bounds[1],my]],purple,1.5,true)]
      if(slope!=null) lines.push(curve(boundary(slope,-1,intercept,bounds),teal,3),
        ...ps.map(([x,y])=>curve([[x,y],[x,fit(x)]],orange,2.2)))
      step(frames,title,text,line,{Sxx:fmt(xx,2),Sxy:fmt(xy,2)},{
        slope,intercept,error,bounds,lines,
        dots:[...marks(ps,blue,6),marker([mx,my],purple,9,'mean','diamond'),...(j<0?[]:[marker(ps[j],orange,10,'current','ring')])],
        notes:[['Mean point',point([mx,my]),purple],['Slope',slope==null?'—':fmt(slope),teal],['Intercept',intercept==null?'—':fmt(intercept),teal],['Squared error',slope==null?'—':fmt(error),orange]]
      })
    }
    show('Center the observations',`The fitted line will pass through the mean point ${point([mx,my])}. Compute horizontal variation and joint variation around it.`,0)
    ps.forEach(([x,y],j)=>{
      const dx=x-mx,dy=y-my
      xx+=dx*dx;xy+=dx*dy
      show('Accumulate point '+(j+1),`For ${point([x,y])}, add ${fmt(dx*dx)} to Sxx and ${fmt(dx*dy)} to Sxy. Their ratio will determine the slope.`,3,j)
    })
    slope=xy/xx
    intercept=my-slope*mx
    error=sum(ps.map(([x,y])=>(y-(slope*x+intercept))**2))
    show('Draw the fitted line',`Divide Sxy by Sxx for slope ${fmt(slope)}. The intercept is ${fmt(intercept)}. Orange segments measure vertical errors.`,5)
    show('Measure the fit',`The sum of squared residuals is ${fmt(error)}. Moving or rotating the line cannot reduce this value.`,6)
    return frames
  }
}
const gradient={
  id:'gradient-descent',name:'Gradient descent',level:'Beginner',draw:drawPlot,
  summary:'Minimize a quadratic loss by stepping in the direction opposite its derivative.',
  why:'A steeper slope produces a larger update. A small learning rate converges slowly. An excessive rate can overshoot repeatedly or increase the loss, even on a simple convex curve.',
  time:'O(iterations)',space:'O(1)',tags:'optimizer machine learning training loss gradient descent learning rate convergence derivative',
  fields:[field('start','Starting x','-4','An integer from −5 to 5'),field('center','Minimum at','2','An integer from −3 to 3'),pick('rate','Learning rate','0.2',['0.1','0.2','0.5','0.75','1','1.1']),maximum],
  examples:[example('Oscillating descent',{rate:'0.75'}),example('Divergence',{rate:'1.1',iterations:'6'})],
  legend:[['Loss',blue],['Updates',purple],['Current',orange],['Minimum',teal]],
  code:['loss(x) = (x − center)² + 1','repeat until tolerance or limit:','  gradient = 2(x − center)','  x = x − rate × gradient','return x and loss(x)'],
  run(input) {
    const rate=Number(input.rate),c=integer(input.center,-3,3,'Minimum'),n=integer(input.iterations,1,20,'Iteration limit')
    check([.1,.2,.5,.75,1,1.1].includes(rate),'Choose a learning rate from the list.')
    const frames=[],loss=x=>(x-c)**2+1
    let x=integer(input.start,-5,5,'Starting point'),k=0
    const history=[[x,loss(x)]]
    function show(title,text,i) {
      const d=Math.max(1,...history.map(p=>Math.abs(p[0]-c)))*1.12
      const l=c-d,r=c+d
      step(frames,title,text,i,{Step:k,Loss:fmt(loss(x),6)},{
        x,loss:loss(x),bounds:[l,r,0,loss(r)*1.08],lines:[curve(sample(loss,l,r)),curve(history,purple,2,true)],
        dots:[...marks(history,purple,4),marker([c,1],teal,10,null,'ring'),marker([x,loss(x)],orange,7,'cursor')],
        notes:[['Rate',rate],['Current x',fmt(x,6),orange],['Derivative',fmt(2*(x-c),6),purple],['Loss',fmt(loss(x),6),blue]]
      })
    }
    show('Choose the step size',`The loss is (x − (${c}))² + 1, with minimum 1 at x = ${c}. The slope changes sign there.`,0)
    while(k<n&&Math.abs(x-c)>1e-7){
      const grad=2*(x-c),before=loss(x)
      x-=rate*grad
      k++
      history.push([x,loss(x)])
      show(loss(x)<before?'Loss decreases':loss(x)>before?'Loss increases':'Loss stays constant',`Subtract ${rate} × ${fmt(grad,6)} from x. The new estimate is ${fmt(x,6)}, with loss ${fmt(loss(x),6)}.`,3)
    }
    show(Math.abs(x-c)<=1e-7?'Minimum reached':'Iteration limit reached',`The final distance from the minimum is ${fmt(Math.abs(x-c),6)}. ${rate>=1?'Try a rate below 1 to make the distance shrink.':'Each update scales the distance by '+fmt(Math.abs(1-2*rate))+'.'}`,4)
    return frames
  }
}
const fitting=[kmeans,knn,regression,gradient]

const perceptron={
  id:'perceptron',name:'Perceptron learning',level:'Intermediate',draw:drawPlot,
  summary:'Train a linear classifier by adjusting the weights after each wrong or tied prediction.',
  why:'A signed update makes the current example score more favorably for its true class. Separable training data eventually admit a correct line. Nonseparable examples can keep forcing updates, so the run has an epoch limit.',
  time:'O(n · epochs)',space:'O(1) beyond input',tags:'perceptron linear classifier machine learning weights bias binary supervised learning neural network',
  fields:[...labeledFields,field('epochs','Epoch limit','8','1 to 12 complete passes')],
  examples:[example('Horizontal split',adjacent),example('XOR is not separable',{...xor,epochs:'4'})],
  legend:labeledLegend,
  code:['w = (0, 0), bias = 0','for each epoch: reset mistakes','  for each point p with label y = −1 or +1:','    u = p − (8, 5)','    if y × (w · u + bias) ≤ 0:','      w += y × u, bias += y','  if no updates: stop','return w and bias'],
  run(input) {
    const {ps,labels}=labeled(input),n=integer(input.epochs,1,12,'Epoch limit'),frames=[]
    const w=[0,0]
    let bias=0,epoch=0,changes=0,updates=0
    const score=([x,y])=>w[0]*(x-8)+w[1]*(y-5)+bias
    function show(title,text,i,j=-1) {
      const wrong=ps.filter((p,k)=>(labels[k]?1:-1)*score(p)<=0).length
      step(frames,title,text,i,{Epoch:epoch,Updates:updates,Unresolved:wrong},{
        w,bias,wrong,lines:[curve(boundary(...w,bias-8*w[0]-5*w[1]),teal,3)],
        dots:[...classified(ps,labels),...(j<0?[]:[marker(ps[j],orange,11,'current','ring')])],
        notes:[['Weight x',w[0]],['Weight y',w[1]],['Bias',bias,teal],['Unresolved',wrong,orange]]
      })
    }
    show('Start with zero weights','Center coordinates at (8, 5). Class A needs a negative score and B a positive score. Ties count as errors. Each epoch is a full pass over the points.',0)
    while(epoch<n){
      epoch++;changes=0
      ps.forEach((p,j)=>{
        const sign=labels[j]?1:-1,s=score(p)
        if(sign*s<=0){
          w[0]+=sign*(p[0]-8);w[1]+=sign*(p[1]-5);bias+=sign
          changes++;updates++
          show('Correct class '+(sign>0?'B':'A'),`At ${point(p)} the score was ${s}. ${sign>0?'Add':'Subtract'} the centered coordinates and change the bias by ${sign}. The new score there is ${score(p)}.`,5,j)
        } else if(epoch===1) show('Keep the weights',`At ${point(p)} the score ${s} already has the desired sign. No correction is needed.`,4,j)
      })
      show('Finish epoch '+epoch,`This pass made ${changes} updates. ${changes?'Test the new classifier on the next pass if available.':'Every point is strictly on its assigned side.'}`,6)
      if(!changes) break
    }
    const solved=ps.every((p,j)=>score(p)*(labels[j]?1:-1)>0)
    show(solved?'A separating line':'Epoch limit reached',solved?'All training points have the desired sign. The green line marks score zero.':'Some examples remain wrong or tied. More passes can help only if one line can separate the classes.',7)
    return frames
  }
}
const pca={
  id:'pca',name:'Principal component analysis',level:'Advanced',draw:drawPlot,
  summary:'Find the direction of greatest spread and project each point onto that axis.',
  why:'The leading eigenvector of the centered covariance matrix captures the most variance among all lines. Perpendicular projection discards the remaining direction. Scaling a coordinate differently can change the result.',
  time:'O(n) in two dimensions',space:'O(1) plus projections',tags:'PCA principal component dimensionality reduction unsupervised covariance variance projection eigenvector',
  fields:[pointField],examples:[...fitExamples],
  legend:[['Observation',blue],['Mean',purple],['Axis',teal],['Projection',orange]],
  code:['compute mean μ and center observations','compute population covariance [[a,b],[b,d]]','θ = ½ atan2(2b, a−d)','u = (cos θ, sin θ)','for each p: score = (p−μ) · u','  project to μ + score × u','return scores and explained variance'],
  run({points}) {
    const ps=cloud(points),[x,y]=centroid(ps),frames=[]
    const a=mean(ps.map(p=>(p[0]-x)**2)),b=mean(ps.map(p=>(p[0]-x)*(p[1]-y))),d=mean(ps.map(p=>(p[1]-y)**2))
    const gap=Math.hypot(a-d,2*b),angle=gap<1e-12?0:Math.atan2(2*b,a-d)/2,u=[Math.cos(angle),Math.sin(angle)]
    const explained=((a+d+gap)/2)/(a+d)
    const scores=ps.map(p=>(p[0]-x)*u[0]+(p[1]-y)*u[1]),projections=scores.map(s=>[x+u[0]*s,y+u[1]*s])
    const bounds=extend(projections)
    function show(title,text,i,k=0) {
      const shown=projections.slice(0,k),axis=boundary(u[1],-u[0],y*u[0]-x*u[1],bounds)
      step(frames,title,text,i,{Projected:k,Retained:i<2?'—':fmt(100*explained,2)+'%'},{
        u,bounds,scores,projections:shown,explained,
        lines:[...(i<2?[]:[curve(axis,teal,3)]),...shown.map((q,j)=>curve([ps[j],q],orange,2,true))],
        dots:[...marks(ps,blue,7),...marks(shown,orange,5),marker([x,y],purple,8,'mean','diamond')],
        notes:[['Mean',point([x,y]),purple],['Variance x',i<1?'—':fmt(a)],['Covariance',i<1?'—':fmt(b)],['Variance y',i<1?'—':fmt(d)],['Axis angle',i<2?'—':fmt(angle*180/Math.PI,2)+'°',teal]]
      })
    }
    show('Center the observations',`The mean is ${point([x,y])}. Subtract it before measuring variance so the fitted axis passes through the center.`,0)
    show('Compute covariance',`The x and y variances are ${fmt(a)} and ${fmt(d)}. Their covariance is ${fmt(b)}. Divide the sums by the number of samples.`,1)
    show('Choose the main axis',gap<1e-12?'Spread is equal in every direction. Use the horizontal axis as a deterministic tie break.':
      `In two dimensions the leading direction has angle ½ atan2(2b, a−d). The unit vector is approximately ${point(u)}.`,3)
    ps.forEach((p,j)=>show('Project point '+(j+1),`The centered point has signed distance ${fmt(scores[j])} along the axis. Reconstruct it at ${point(projections[j])}.`,5,j+1))
    show('One coordinate per point',`The projected values retain ${fmt(100*explained,2)}% of the total variance. Orange segments show the discarded perpendicular offsets.`,6,ps.length)
    return frames
  }
}
const impurity=counts=>2*counts[0]*counts[1]/sum(counts)**2
const vote=counts=>counts[1]>counts[0]?1:0
const stump={
  id:'decision-stump',name:'Decision tree split',level:'Intermediate',draw:drawPlot,
  summary:'Choose a single axis-aligned split by comparing the class impurity of both sides.',
  why:'A pure side contains one class and has zero Gini impurity. Weighting by group size keeps tiny groups from dominating the score. A one-split tree is interpretable but cannot represent every boundary.',
  time:'O(n log n)',space:'O(n)',tags:'decision stump supervised classifier binary tree CART Gini split threshold feature',
  fields:labeledFields,examples:[example('Horizontal split',adjacent),example('XOR',xor)],
  legend:[['Class A',blue],['Class B',purple],['Testing',orange],['Best split',teal]],
  code:['best = none','for each feature x and y:','  sort samples by that feature','  move tied coordinates together from right to left','  test a threshold before the next distinct value','  score = weighted mean of 1 − pA² − pB²','  keep the lowest score and both majority classes','return the best split'],
  run(input) {
    const {ps,labels}=labeled(input),frames=[],n=ps.length
    const totals=[n-sum(labels),sum(labels)]
    let best=null,tests=0
    const describe=s=>s?(s.axis?'y':'x')+' ≤ '+fmt(s.cut):'—'
    const splitLine=(s,c)=>curve(s.axis?[[0,s.cut],[16,s.cut]]:[[s.cut,0],[s.cut,10]],c,3)
    function show(title,text,i,split) {
      const areas=[]
      if(split) {
        const {axis,cut,left,right}=split
        areas.push(patch(axis?rect(0,16,0,cut):rect(0,cut,0,10),palette[vote(left)],.11),
          patch(axis?rect(0,16,cut,10):rect(cut,16,0,10),palette[vote(right)],.11))
      }
      step(frames,title,text,i,{Tests:tests,Best:best?fmt(best.score):'—'},{
        best,areas,dots:classified(ps,labels),lines:split?[splitLine(split,i===7?teal:orange)]:[],
        notes:[['Split',describe(split),i===7?teal:orange],['≤ side (A, B)',split?split.left.join(', '):'—'],['> side (A, B)',split?split.right.join(', '):'—'],
          ['Weighted Gini',fmt(split?.score??impurity(totals))],['Best split',describe(best),teal]]
      })
    }
    show('Measure the unsplit set',`The starting Gini impurity is ${fmt(impurity(totals))}. Lower scores mean the child groups are closer to a single class. Colored regions show majority votes, with ties given to A.`,0)
    for(const axis of [0,1]) {
      const order=range(n).sort((a,b)=>ps[a][axis]-ps[b][axis]),left=[0,0],right=[...totals]
      for(let j=0;j<n-1;j++){
        const id=order[j],v=ps[id][axis],next=ps[order[j+1]][axis]
        left[labels[id]]++
        right[labels[id]]--
        if(v===next) continue
        tests++
        const score=(sum(left)*impurity(left)+sum(right)*impurity(right))/n
        const split={axis,cut:(v+next)/2,left:[...left],right:[...right],score}
        const better=!best||score<best.score-1e-12
        if(better) best=split
        show(better?'Save a better split':'Keep the earlier split',`Test ${describe(split)} between adjacent distinct coordinates. The weighted Gini score is ${fmt(score)}. ${better?'This is the best so far.':'It does not improve the best score.'}`,better?6:5,split)
      }
    }
    show('Choose '+describe(best),`Predict class ${vote(best.left)?'B':'A'} on the ≤ side and ${vote(best.right)?'B':'A'} otherwise. The impurity reduction is ${fmt(impurity(totals)-best.score)}.`,7,best)
    return frames
  }
}
const learning=[...fitting,perceptron,pca,stump]
export const algorithms=[
  ...numerical.map(a=>({...a,category:'Numerical methods'})),
  ...learning.map(a=>({...a,category:'Machine learning'}))
]
