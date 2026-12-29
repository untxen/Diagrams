// Graphics and computational geometry use an integer lattice with y increasing upward.
import {step, check, esc, nums, integer, colors} from './algo-core.js?v=0.6.0'

const {ink, muted, line, purple, teal, blue, orange, red} = colors
const W = 18, H = 10, EPS = 1e-8
const range = n => Array.from({length:n}, (_, i) => i)
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t)
const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1])
const fmt = n => String(+n.toFixed(2))
const xy = p => '('+p.map(fmt).join(', ')+')'
const field = (key,label,value,hint) => ({key,label,value,hint})
const example = (name,values) => ({name,values})
const legend = (...items) => items.map(([name,color]) => [name,color])
const bounds = 'x from 0 to 18, y from 0 to 10'
const coords = (raw,min=1,max=min) => {
  const values = nums(raw,2*min,2*max,0,18)
  check(values.length % 2 === 0,'Every x needs a matching y coordinate.')
  const points = range(values.length/2).map(i => values.slice(2*i,2*i+2))
  check(points.every(([,y]) => y<=H), 'Use '+bounds+'.')
  if (max>2) check(new Set(points.map(String)).size===points.length,'Use distinct points. Leave the first point off the end.')
  return points
}
const chain = (points,color=blue,width=3,dash=false) => ({points,color,width,dash})
const shape = (points,color=blue,opacity=.12) => ({points,color,opacity,closed:true,width:2})
const dot = (p,color=blue,r=6,key) => ({p,color,r,key})
const dots = (ps,color,r) => ps.map(p=>dot(p,color,r))
const rect = (x,y,w,h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
const X = x => 48+x*31, Y = y => 350-y*31
const mark = (x,y,s,color=muted,size=14,anchor='middle',weight=500) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${esc(s)}</text>`
const lattice = `<rect x="32" y="24" width="590" height="342" rx="6" fill="white" stroke="${line}"/>
  <path stroke="#e3eaf3" d="${range(W).map(i=>`M${X(i)+15.5} 24v342`).join('')}${range(H).map(i=>`M32 ${Y(i)-15.5}h590`).join('')}"/>
  ${range(10).map(i=>mark(X(i*2),387,i*2)).join('')}${range(H+1).map(i=>mark(16,Y(i)+5,i)).join('')}
  <rect x="638" y="24" width="148" height="342" fill="white" stroke="${line}" rx="14"/>`
function draw({state:s}) {
  const {pixels=[], paths=[], points=[], hot=[], notes=[], ellipse} = s
  const gap = 316/Math.max(4,notes.length)
  return lattice + pixels.map(([x,y,a=1,c=teal]) =>
    `<rect x="${X(x)-14.5}" y="${Y(y)-14.5}" width="29" height="29" rx="4" fill="${c}" fill-opacity="${a}"/>`).join('')
    + (ellipse ? `<ellipse cx="${X(9)}" cy="${Y(5)}" rx="${ellipse[0]*31}" ry="${ellipse[1]*31}" stroke="${purple}" fill="none" stroke-dasharray="6 6" stroke-width="2.5"/>` : '')
    + paths.filter(p=>p.points.length>1).map(({points:ps,color,width,dash,closed,opacity}) =>
      `<${closed?'polygon':'polyline'} points="${ps.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="${closed?color:'none'}" fill-opacity="${opacity??1}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash?' stroke-dasharray="6 6"':''}/>`).join('')
    + hot.map(([x,y])=>`<rect x="${X(x)-14}" y="${Y(y)-14}" width="28" height="28" rx="5" stroke="${orange}" stroke-width="3" fill="none"/>`).join('')
    + points.map(({p:[x,y],color,r,key})=>`<g${key?' data-move="'+esc(key)+'"':''} transform="translate(${X(x)} ${Y(y)})"><circle r="${r}" fill="${color}" stroke="white" stroke-width="2"/></g>`).join('')
    + notes.map(([label,value,c=ink],i)=>{
      const y=38+i*gap
      return (i?`<path stroke="${line}" d="M653 ${y}h118"/>`:'')
        + mark(712,y+gap/2-7,label,muted,14)
        + mark(712,y+gap/2+17,value,c,Math.min(19,Math.max(13,Math.floor(206/String(value).length))),'middle',700)
    }).join('')
}

const lineFields = [field('start','Start (x, y)','1, 2',bounds),field('end','End (x, y)','17, 8',bounds)]
const endpoints = ({start,end}) => [coords(start)[0],coords(end)[0]]
const lineExamples = [example('Steep descent',{start:'11, 10',end:'8, 0'}), example('Right to left',{start:'16, 1',end:'0, 9'})]
const lineLesson = {
  fields:lineFields,examples:lineExamples,time:'O(max(|Δx|, |Δy|) + 1)',space:'O(1)',
  legend:legend(['Ideal line',purple],['Pixels',teal],['Current',orange]),
  tags:'rasterization rasterisation graphics line drawing pixels octants',draw
}
function lineState(a,b,pixels,hot,notes,point) {
  return {pixels,hot,notes,paths:[chain([a,b],purple,2,true)],
    points:[...dots([a,b],purple,5),...(point?[dot(point,orange,5,'cursor')]:[])]}
}
const bresenham = {
  ...lineLesson,id:'bresenham-line',name:'Bresenham’s line',level:'Beginner',
  summary:'Draw a straight line one pixel at a time using only integer decisions.',
  why:'A running error measures how far the pixels stray from the ideal line. Adjusting it with additions lets the same loop handle steep slopes, negative directions and vertical lines.',
  code:['dx = |x₁ − x|, dy = −|y₁ − y|','error = dx + dy','plot(x, y)','if at end: stop','twice = 2 × error','if twice ≥ dy: x += sx, error += dy','if twice ≤ dx: y += sy, error += dx','repeat from plot'],
  run(input) {
    const [a,b]=endpoints(input), frames=[], pixels=[]
    let [x,y]=a
    const dx=Math.abs(b[0]-x), dy=-Math.abs(b[1]-y), sx=Math.sign(b[0]-x), sy=Math.sign(b[1]-y)
    let err=dx+dy
    const show=(title,text,i,move='Plot')=>step(frames,title,text,i,{Pixels:pixels.length,Error:err},
      lineState(a,b,pixels,[[x,y]],[['Cursor',xy([x,y]),orange],['dx, dy',dx+', '+dy],['Error',err,purple],['Action',move,teal]]))
    show('Choose the signed steps',`Go from ${xy(a)} to ${xy(b)}. The horizontal step is ${sx}, the vertical step is ${sy}. Start with error ${dx} + (${dy}) = ${err}.`,1,'Start')
    for (;;) {
      pixels.push([x,y])
      show('Light pixel '+xy([x,y]),'The orange outline marks the selected pixel. Compare its center with the dashed line.',2)
      if (x===b[0] && y===b[1]) break
      const twice=2*err, goX=twice>=dy, goY=twice<=dx
      if (goX) { x+=sx; err+=dy }
      if (goY) { y+=sy; err+=dx }
      const move=goX&&goY?'x and y':goX?'x':'y'
      show('Advance '+move,`Twice the previous error was ${twice}. ${goX?'It meets':'It misses'} the x threshold (≥ ${dy}) and ${goY?'meets':'misses'} the y threshold (≤ ${dx}). The next pixel is ${xy([x,y])}.`,goY?6:5,move)
    }
    show('Endpoint reached',`The line uses ${pixels.length} pixel${pixels.length===1?'':'s'}, including both endpoints. Each move changes at least one coordinate.`,3,'Done')
    return frames
  }
}
const dda = {
  ...lineLesson,id:'dda-line',name:'DDA line drawing',level:'Beginner',
  summary:'Walk along the ideal line in fractional steps and round to the nearest pixel.',
  why:'The digital differential analyzer takes one step per pixel on the longer axis. It is straightforward to implement, though repeated floating-point addition can introduce rounding error.',
  code:['n = max(|Δx|, |Δy|)','step = (Δx, Δy) / n if n > 0 else (0, 0)','p = start','repeat n + 1 times:','  plot(round(p))','  p += step','return pixels'],
  run(input) {
    const [a,b]=endpoints(input), frames=[], pixels=[], p=[...a]
    const n=Math.max(...b.map((v,i)=>Math.abs(v-a[i]))), delta=b.map((v,i)=>(v-a[i])/(n||1))
    const show=(title,text,i,hot=[])=>step(frames,title,text,i,{Pixels:pixels.length,Steps:n},
      lineState(a,b,pixels,hot,[['Increment',xy(delta),purple],['Ideal point',xy(p),orange],['Pixel',hot.length?xy(hot[0]):'—',teal],['Samples',pixels.length]],p))
    show('Find the longer axis',`Divide the line into ${n} equal steps. The position changes by ${xy(delta)} per step.`,1)
    for (let i=0;i<=n;i++) {
      if(i) p.forEach((v,j)=>p[j]=v+delta[j])
      const pixel=p.map(v=>Math.round(v+EPS))
      pixels.push(pixel)
      show('Round the sample',`At step ${i}, the ideal position is ${xy(p)}. Round each coordinate to select ${xy(pixel)}, taking half units upward.`,4,[pixel])
    }
    show('Line complete',`The last rounded position is ${xy(b)}. Every major-axis coordinate received one pixel.`,6)
    return frames
  }
}
const wu = {
  ...lineLesson,id:'wu-line',name:'Xiaolin Wu’s line',level:'Intermediate',
  summary:'Smooth a line by sharing its brightness between neighboring pixels.',
  why:'The fractional position between two pixel centers determines their brightness. This reduces jagged edges and adds a second pixel write at most steps. Integer endpoints receive half the usual intensity.',
  code:['if start = end: plot one pixel and stop','swap axes if the line is steep','order endpoints along the major axis','for each major coordinate u:','  v = interpolated minor coordinate','  f = v − floor(v)','  w = ½ at endpoints, otherwise 1','  plot floor(v) and floor(v)+1 with w(1−f), wf','return pixels'],
  run(input) {
    const [a,b]=endpoints(input), frames=[], pixels=[]
    const steep=Math.abs(a[0]-b[0])<Math.abs(a[1]-b[1])
    const swap=([x,y])=>steep?[y,x]:[x,y]
    const [[l,lo],[r,hi]]=[swap(a),swap(b)].sort((p,q)=>p[0]-q[0])
    const show=(title,text,i,hot=[],weights=[],point)=>step(frames,title,text,i,{Pixels:pixels.length,Axis:steep?'y':'x'},
      lineState(a,b,pixels,hot,[['Major axis',steep?'y':'x'],['Sample',point?xy(point):'—',purple],['Lower pixel',weights.length?fmt(weights[0]*100)+'%':'—',teal],['Upper pixel',weights.length?fmt(weights[1]*100)+'%':'—',teal]],point))
    show('Pick the major axis',`Step in increasing ${steep?'y':'x'} order. Each sample can light two pixels along the other axis.`,steep?1:2)
    for(let u=l;u<=r;u++){
      const v=lo+(hi-lo)*(u-l)/(r-l||1), k=Math.floor(v), f=v-k, w=l===r?1:u===l||u===r?.5:1
      const weights=[w*(1-f),w*f], hot=[]
      weights.forEach((alpha,j)=>{
        if(alpha>EPS) {
          const pixel=swap([u,k+j])
          pixels.push([...pixel,alpha])
          hot.push(pixel)
        }
      })
      if(l===r) show('A single point','The endpoints coincide. Light this pixel at full intensity.',0,hot,weights,a)
      else show(w<1?'Soften the endpoint':'Share brightness',`The minor coordinate ${fmt(v)} lies ${fmt(f)} pixels above ${k}. ${w<1?'Halve both weights at this endpoint. ':''}Use ${fmt(weights[0]*100)}% and ${fmt(weights[1]*100)}% intensity.`,7,hot,weights,swap([u,v]))
    }
    show('Smoothed line complete',`The line touches ${pixels.length} pixels. Fainter neighbors ease the transition at the edge.`,8)
    return frames
  }
}
const lineAlgorithms = [bresenham,dda,wu]

const midpointLesson = {
  legend:legend(['Ideal curve',purple],['Pixels',teal],['Reflections',orange]),space:'O(1)',draw,
  tags:'rasterization rasterisation graphics symmetrical outline drawing pixels'
}
function traceConic(rx,ry,circle) {
  const frames=[], cells=new Map()
  let x=0,y=ry
  function reflect() {
    const set = new Map()
    for (const [u,v] of circle?[[x,y],[y,x]]:[[x,y]]) {
      for (const sx of [-1,1]) for(const sy of [-1,1]) {
        const p=[9+sx*u,5+sy*v]
        cells.set(String(p),p)
        set.set(String(p),p)
      }
    }
    return [...set.values()]
  }
  function show(title,text,i,d,hot=[],region='Octant') {
    step(frames,title,text,i,{Pixels:cells.size,Offset:xy([x,y])},{
      ellipse:[rx,ry],pixels:[...cells.values()],hot,
      points:[dot([9,5],purple,5)],
      notes:[['Region',region],['Offset',xy([x,y]),blue],['Decision',d==null?'—':fmt(d),purple],['Pixels',cells.size,teal]]
    })
  }
  show('Start at the top',`Use the center (9, 5) and offset ${xy([x,y])}. Reflect each decision across ${circle?'the axes and diagonals':'both axes'}.`,0,null,[],circle?'Octant':'Top')
  if (circle) {
    let d=1-ry
    while(x<=y) {
      const hot=reflect()
      show('Reflect the octant',`Plot ${hot.length} distinct pixels. The decision ${d} is ${d<0?'negative, so keep the same height':'nonnegative, so move one row down'} when stepping right.`,d<0?3:4,d,hot)
      if (d>=0) { y--; d-=2*y }
      x++
      d+=2*x+1
    }
  } else {
    const a=rx**2,b=ry**2, F=(u,v)=>b*u*u+a*v*v-a*b
    while(b*x<a*y) {
      const d=F(x+1,y-.5), hot=reflect()
      show('Follow the shallow arc',`The midpoint at ${xy([x+1,y-.5])} gives ${fmt(d)}. ${d<0?'Stay on this row':'Step down one row'} and move right.`,2,d,hot,'Shallow')
      if(d>=0) y--
      x++
    }
    while(y>=0) {
      const d=F(x+.5,y-1), hot=reflect()
      show('Follow the steep arc',`Now step by rows. The midpoint gives ${fmt(d)}. ${y===0?'The arc has reached the axis.':d>0?'Keep this column as you move down.':'Move one column right as you move down.'}`,4,d,hot,'Steep')
      if(y===0) break
      if(d<=0) x++
      y--
    }
    // A very flat ellipse can reach the horizontal axis before its extremity.
    while(x<rx) {
      x++
      show('Complete the tips','Continue to the exact horizontal radius along the axis. Mirror each pixel at the opposite end.',5,null,reflect(),'Tips')
    }
  }
  show('Outline complete',`The symmetric outline contains ${cells.size} distinct pixels. Shared axis points are counted only once.`,6,null,[],'Done')
  return frames
}
const circle = {
  ...midpointLesson,id:'midpoint-circle',name:'Midpoint circle',level:'Beginner',
  summary:'Trace an eighth of a circle and mirror the pixels into the other seven octants.',
  why:'A circle is symmetric across axes and diagonals. An integer decision approximates which side of the arc a midpoint falls on, eliminating square roots and trigonometry.',
  time:'O(r)',fields:[field('radius','Radius','5','1 to 5 pixels')],
  examples:[example('Small circle',{radius:'2'}),example('Medium circle',{radius:'4'})],
  code:['x = 0, y = radius, d = 1 − radius','while x ≤ y:','  reflect (x, y) into eight octants','  if d < 0: keep y','  else: y −= 1, d −= 2y','  x += 1, d += 2x + 1','return pixels'],
  run({radius}) {const r=integer(radius,1,5,'Radius');return traceConic(r,r,true)}
}
const ellipse = {
  ...midpointLesson,id:'midpoint-ellipse',name:'Midpoint ellipse',level:'Intermediate',
  summary:'Switch from stepping across columns to stepping down rows as the curve steepens.',
  why:'The implicit function F is negative inside the ellipse and positive outside. Switching the sampling axis at slope magnitude one keeps neighboring pixels close, even for narrow ellipses.',
  time:'O(rx + ry)',fields:[field('rx','Horizontal radius','8','1 to 9 pixels'),field('ry','Vertical radius','4','1 to 5 pixels')],
  examples:[example('Tall ellipse',{rx:'2',ry:'5'}),example('Wide ellipse',{rx:'9',ry:'1'})],
  code:['x = 0, y = ry, F(u,v) = ry²u² + rx²v² − rx²ry²','while ry²x < rx²y: reflect (x, y)','  if F(x+1, y−½) ≥ 0: y −= 1, then always x += 1','while y ≥ 0: reflect (x, y), stop at y = 0','  if F(x+½, y−1) ≤ 0: x += 1, then always y −= 1','fill any remaining tips to x = rx','return pixels'],
  run({rx,ry}) {return traceConic(integer(rx,1,9,'Horizontal radius'),integer(ry,1,5,'Vertical radius'),false)}
}
const flood = {
  id:'flood-fill',name:'Flood fill',level:'Beginner',draw,tags:'paint bucket BFS grid queue connected component flood bitmap seed',
  summary:'Recolor a connected region with a queue of neighboring pixels.',
  why:'Marking cells as soon as they join the queue prevents duplicate work. Four neighbors permit only horizontal and vertical moves. Eight neighbors also connect regions that meet at a corner.',
  time:'O(width × height)',space:'O(width × height)',
  fields:[{key:'map',label:'Map',value:'Doorway',options:['Doorway','Closed rooms','Diagonal gap']},
    field('seed','Seed (x, y)','3, 5','Use a free pixel inside the border.'),
    {key:'mode',label:'Neighbors',value:'4',options:['4','8']}],
  examples:[example('Sealed room',{map:'Closed rooms',seed:'14, 7'}),example('Cross diagonally',{map:'Diagonal gap',mode:'8'})],
  legend:legend(['Wall',muted],['Queue',purple],['Filled',teal],['Current',orange]),
  code:['mark the seed and enqueue it','while the queue is not empty:','  p = dequeue()','  paint p','  for each unmarked neighbor that matches:','    mark and enqueue the neighbor','return painted cells'],
  run({map,seed,mode}) {
    const frames=[], walls=[], queue=[coords(seed)[0]], pixels=[]
    check(['Doorway','Closed rooms','Diagonal gap'].includes(map),'Choose one of the maps.')
    check(['4','8'].includes(mode),'Choose 4 or 8 neighbors.')
    for(let j=1;j<=9;j++) for(let i=1;i<=17;i++) {
      if(j===1||j===9||i===1||i===17||
        (map==='Diagonal gap' ? i===9&&j<5||i===10&&j>=5 : i===9&&(map==='Closed rooms'||j!==4))||
        j===6&&i>=12&&i<=15 || i===5&&j<=4) walls.push([i,j,1,muted])
    }
    const seen=new Set(walls.map(([i,j])=>i+','+j))
    const [x,y]=queue[0]
    check(x>1&&x<17&&y>1&&y<9&&!seen.has(String(queue[0])),'Choose a free seed inside the border, for example 3, 5.')
    const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
    if(mode==='8') dirs.push([1,1],[-1,1],[-1,-1],[1,-1])
    seen.add(String(queue[0]))
    let head=0
    const show=(title,text,i,hot=[])=>step(frames,title,text,i,{Filled:pixels.length,Waiting:queue.length-head},{
      pixels:[...walls,...pixels,...queue.slice(head).map(p=>[...p,.8,purple])],hot,
      notes:[['Neighbors',mode],['Current',hot.length?xy(hot[0]):'—',orange],['In queue',queue.length-head,purple],['Filled',pixels.length,teal]]
    })
    show('Seed the queue',`Start at ${xy(queue[0])}. Stop at gray walls and only add cells that have never been queued.`,0)
    while(head<queue.length) {
      const p=queue[head++],before=queue.length
      pixels.push(p)
      for(const [dx,dy] of dirs) {
        const q=[p[0]+dx,p[1]+dy]
        if(!seen.has(String(q))) {seen.add(String(q));queue.push(q)}
      }
      show('Paint '+xy(p),`Take the oldest queued pixel. Of its ${mode} neighbors, ${queue.length-before} are new and reachable. Add those to the back of the queue.`,before===queue.length?3:5,[p])
    }
    show('Queue empty',`The seed reaches ${pixels.length} cells with ${mode}-way connectivity. Any white cells inside the walls are unreachable.`,6)
    return frames
  }
}
const polyField = field('vertices','Polygon vertices','1 1, 16 1, 16 9, 11 9, 10 4, 6 4, 5 8, 1 8','3 to 10 ordered x y pairs. Use '+bounds+'.')
const polyExamples = [example('Triangle',{vertices:'1 2, 15 1, 8 9'}),example('Self-crossing',{vertices:'2 1, 15 9, 3 8, 16 2'})]
// A half-open edge rule counts shared vertices once at ordinary crossings.
function crossing([x1,y1],[x2,y2],y) {
  if((y1>y)===(y2>y)) return null
  return x1+(x2-x1)*(y-y1)/(y2-y1)
}
const scanline = {
  id:'scanline-fill',name:'Scanline polygon fill',level:'Intermediate',draw,
  summary:'Pair boundary crossings on each horizontal row to fill a polygon.',
  why:'Each crossing toggles the even–odd fill rule. Including the lower endpoint and excluding the upper one avoids counting a shared vertex twice as a crossing. Recomputing intersections each row keeps this version easy to follow.',
  time:'O(H · n log n + pixels)',space:'O(n)',tags:'rasterization polygon scan conversion parity even odd winding',
  fields:[polyField],examples:polyExamples,legend:legend(['Boundary',blue],['Row',orange],['Crossings',purple],['Filled',teal]),
  code:['for each row y from minY to maxY − 1:','  collect x where minY(edge) ≤ y < maxY(edge)','  sort the intersections by x','  for each pair (left, right):','    paint centers with left ≤ x < right','return pixels'],
  run({vertices}) {
    const ps=coords(vertices,3,10), frames=[], pixels=[], ys=ps.map(p=>p[1])
    const show=(title,text,i,y,xs=[],hot=[])=>step(frames,title,text,i,{Pixels:pixels.length,Vertices:ps.length},{
      pixels,hot,paths:[shape(ps,blue,.05),...(y==null?[]:[chain([[0,y],[W,y]],orange,2,true)])],
      points:[...dots(ps,blue,5),...dots(xs.map(x=>[x,y]),purple,7)],
      notes:[['Row',y??'—',orange],['Crossings',xs.length,purple],['Spans',xs.length/2],['Pixels',pixels.length,teal]]
    })
    show('Close the boundary','Join the last point to the first. Begin at the lowest row and work upward, skipping horizontal edges when counting crossings.',0)
    for(let y=Math.min(...ys);y<Math.max(...ys);y++) {
      const xs=ps.map((p,i)=>crossing(p,ps[(i+1)%ps.length],y)).filter(x=>x!=null).sort((a,b)=>a-b)
      show('Crossings on row '+y,`From left to right, the intersections are ${xs.map(fmt).join(', ')}. Pair the first with the second, the third with the fourth, and so on.`,2,y,xs)
      const hot=[]
      for(let j=0;j<xs.length;j+=2) for(let x=Math.ceil(xs[j]);x<xs[j+1];x++) hot.push([x,y])
      pixels.push(...hot)
      show('Fill the spans',`Paint ${hot.length} pixel centers, including each left edge and excluding its right edge.`,4,y,xs,hot)
    }
    show('Polygon filled',`The even–odd rule selects ${pixels.length} pixel centers. The top boundary is excluded.`,5)
    return frames
  }
}
const barycentric = {
  id:'barycentric-triangle',name:'Barycentric triangle rasterization',level:'Advanced',draw,
  summary:'Test pixel centers against a triangle using three signed area weights.',
  why:'The weights express a point as a combination of the vertices and sum to one. Inside a triangle they can also interpolate colors, depths or texture coordinates. This example includes all edges, so neighboring triangles can share pixels.',
  time:'O(box width × height)',space:'O(1)',tags:'triangle edge functions graphics GPU rasterization interpolation barycentric coordinates',
  fields:[field('vertices','Vertices A, B and C','3 2, 15 3, 8 9','Three x y pairs. Use '+bounds+'.')],
  examples:[example('Clockwise',{vertices:'1 1, 1 7, 11 1'}),example('Sliver',{vertices:'2 1, 13 9, 7 6'})],
  legend:legend(['A',blue],['B',purple],['C',red],['Sample',orange],['Inside',teal]),
  code:['D = cross(B−A, C−A)','for each pixel P in the bounding box:','  a = cross(B−P, C−P) / D','  b = cross(C−P, A−P) / D','  c = 1 − a − b','  if min(a, b, c) ≥ 0: plot(P)','return pixels'],
  run({vertices}) {
    const ps=coords(vertices,3),[a,b,c]=ps,D=cross(a,b,c),frames=[],pixels=[]
    check(D!==0,'Use three vertices that do not lie on one line.')
    const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
    let tests=0
    const show=(title,text,i,p,weights=[])=>step(frames,title,text,i,{Tested:tests,Filled:pixels.length},{
      pixels,hot:p?[p]:[],paths:[chain([...rect(x0,y0,x1-x0,y1-y0),[x0,y0]],muted,1.5,true),shape(ps,blue,.05),
        ...(p?[shape([b,c,p],blue,.13),shape([c,a,p],purple,.13),shape([a,b,p],red,.13)]:[])],
      points:[dot(a,blue),dot(b,purple),dot(c,red),...(p?[dot(p,orange,5,'sample')]:[])],
      notes:[['Sample',p?xy(p):'—',orange],...['A','B','C'].map((k,j)=>[k+' weight',weights.length?fmt(weights[j]):'—',[blue,purple,red][j]])]
    })
    show('Bound the triangle',`The signed double area is ${D}. Test only centers in the dashed rectangle. Each weight uses the area opposite one vertex.`,0)
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const p=[x,y],weights=[cross(p,b,c)/D,cross(p,c,a)/D,cross(p,a,b)/D],ok=Math.min(...weights)>=0
      tests++
      if(ok) pixels.push(p)
      show(ok?'Paint '+xy(p):'Skip '+xy(p),ok?'All three weights are nonnegative. This point lies in the triangle or on an edge.':'A negative weight places this sample across an edge, outside the triangle.',5,p,weights)
    }
    show('Triangle complete',`Of ${tests} centers in the bounding box, ${pixels.length} satisfy all three edge tests.`,6)
    return frames
  }
}
const pixelAlgorithms = [circle,ellipse,flood,scanline,barycentric]

const controls = field('controls','Control points','1 1, 3 10, 15 0, 17 9','3 to 6 x y pairs. Use '+bounds+'.')
const curveExamples = [example('Quadratic',{controls:'2 1, 9 10, 16 1'}),example('Loop',{controls:'5 1, 18 10, 0 10, 13 1'})]
const curveTags='Bézier Bezier curve interpolation lerp vector path rendering'
const blend = (ps,t) => ps.slice(1).map((b,j)=>mix(ps[j],b,t))
const casteljau = {
  id:'de-casteljau',name:'De Casteljau’s algorithm',level:'Intermediate',draw,
  summary:'Construct a Bézier curve by repeatedly interpolating between adjacent points.',
  why:'Each interpolation removes one point until only the point on the curve remains. The construction works for any degree and is numerically stable. A fixed number of samples can miss tight bends.',
  time:'O(samples · n²)',space:'O(n)',tags:curveTags,
  fields:[controls,field('samples','Intervals','12','4 to 32 equal intervals')],examples:curveExamples,
  legend:legend(['Controls',blue],['Interpolated',purple],['Curve',teal],['Sample',orange]),
  code:['for t = 0, 1 / intervals, …, 1:','  row = control points','  while length(row) > 1:','    row = lerp each adjacent pair at t','  append the remaining point to the curve','return curve'],
  run({controls,samples}) {
    const ps=coords(controls,3,6),n=integer(samples,4,32,'Intervals'),frames=[],curve=[]
    function show(title,text,i,t=0,rows=[]) {
      const row=rows.at(-1), done=row?.length===1
      step(frames,title,text,i,{Degree:ps.length-1,Samples:curve.length},{
        curve,paths:[chain(ps,blue,2,true),...rows.map(r=>chain(r,r===row?purple:'#beb5ed',2)),chain(curve,teal,4)],
        points:[...dots(ps,blue),...rows.flatMap((r,k)=>r.map((p,j)=>dot(p,r===row?purple:'#a399de',5,'r'+k+'p'+j))),
          ...dots(curve,teal,4),...(done?[dot(row[0],orange,7,'sample')]:[])],
        notes:[['Parameter t',fmt(t),orange],['Blend round',rows.length,purple],['Points left',row?.length??ps.length],['Samples',curve.length,teal]]
      })
    }
    show('Follow the control polygon',`Start with ${ps.length} points. At each parameter t, move the same fraction along every segment.`,0)
    for(let i=0;i<=n;i++) {
      const t=i/n,rows=[]
      let row=ps
      while(row.length>1){
        row=blend(row,t)
        rows.push(row)
        if(row.length>1) show('Blend at t = '+fmt(t),`Move ${fmt(t*100)}% from each point to its neighbor. The next round has ${row.length} points.`,3,t,rows)
      }
      curve.push(row[0])
      show('Add a curve sample',`The last interpolation gives ${xy(row[0])}. This is the Bézier point for t = ${fmt(t)}.`,4,t,rows)
    }
    show('Curve sampled',`Connect the ${curve.length} samples in order. Change the interval count to see how closely the polyline follows the curve.`,5,1)
    return frames
  }
}
function chordDistance(p,a,b) {
  const d2=(a[0]-b[0])**2+(a[1]-b[1])**2
  if(!d2) return dist(p,a)
  const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/d2
  return dist(p,mix(a,b,Math.max(0,Math.min(1,t))))
}
const subdivision = {
  id:'bezier-subdivision',name:'Adaptive Bézier subdivision',level:'Advanced',draw,
  summary:'Split curved sections in half until each one fits a straight segment.',
  why:'A Bézier curve stays inside the convex hull of its control points. If every control point lies near the chord, the whole curve is close enough. A tighter tolerance spends more segments on detailed regions.',
  time:'O(segments · n²)',space:'O(n · depth)',tags:curveTags+' flatness tessellation recursion',
  fields:[controls,field('tolerance','Tolerance (hundredths)','20','5 to 60 hundredths of a grid unit')],examples:curveExamples,
  legend:legend(['Controls',blue],['Chord',orange],['Pending',muted],['Accepted',teal]),
  code:['push the control polygon','while the stack has subcurves:','  pop one and measure distance to its chord','  if maximum distance ≤ tolerance: accept chord','  else: split at t = ½ with de Casteljau','    push right then left','return accepted segments'],
  run({controls,tolerance}) {
    const ps=coords(controls,3,6),limit=integer(tolerance,5,60,'Tolerance')/100
    const frames=[],stack=[ps],curve=[ps[0]]
    function show(title,text,i,row=[],d) {
      step(frames,title,text,i,{Segments:curve.length-1,Pending:stack.length},{
        curve,paths:[...stack.map(s=>chain(s,muted,2,true)),chain(row,blue,2),chain(curve,teal,4),
          ...(row.length?[chain([row[0],row.at(-1)],orange,2,true)]:[])],
        points:[...dots(row,blue),...dots(curve,teal,4)],
        notes:[['Tolerance',fmt(limit)],['Max distance',d==null?'—':fmt(d),orange],['Pending',stack.length],['Segments',curve.length-1,teal]]
      })
    }
    show('Set the error budget',`A chord joins the first and last control points. Allow a maximum deviation of ${fmt(limit)} grid units.`,0)
    while(stack.length) {
      const row=stack.pop()
      const d=Math.max(...row.map(p=>chordDistance(p,row[0],row.at(-1))))
      if(d<=limit) {
        curve.push(row.at(-1))
        show('Accept this chord',`All controls are within the tolerance. Use one straight segment to approximate this section.`,3,row,d)
      } else {
        const left=[],right=[]
        for(let r=row;r.length;r=blend(r,.5)) {left.push(r[0]);right.unshift(r.at(-1))}
        stack.push(right,left)
        show('Split at the midpoint','The farthest control is outside the tolerance. Take midpoints repeatedly and collect the two boundary chains. Process the left part first.',4,row,d)
      }
    }
    show('All chords accepted',`The approximation uses ${curve.length-1} straight segments. Each section passed the same distance test.`,6)
    return frames
  }
}
const graphics = [...lineAlgorithms,...pixelAlgorithms,casteljau,subdivision]

// Clip against the closed window [4,14] × [2,8].
const windowBox=rect(4,2,10,6)
const clipBase={
  fields:[field('start','Start (x, y)','1, 0',bounds),field('end','End (x, y)','18, 9',bounds)],
  examples:[example('Miss the corner',{start:'0, 7',end:'6, 10'}),example('Vertical line',{start:'9, 10',end:'9, 0'})],
  legend:legend(['Window',blue],['Original',muted],['Candidate',orange],['Visible',teal]),
  time:'O(1)',space:'O(1)',tags:'line clipping graphics view window frustum segment rectangle',draw
}
const sides=['Left','Right','Bottom','Top']
const sideLine=i=>chain(i<2?[[i?14:4,0],[i?14:4,H]]:[[0,i===2?2:8],[W,i===2?2:8]],purple,2,true)
function clippedScene(original,segment,notes,done=false,side=-1) {
  const c=done?teal:orange
  return {segment,notes,
    paths:[shape(windowBox,blue,.06),chain(original,muted,3,true),...(side<0?[]:[sideLine(side)]),chain(segment,c,4)],
    points:[...dots(original,muted,5),...segment.map((p,i)=>dot(p,c,7,'end'+i))]}
}
const outcode=([x,y])=>(x<4?1:x>14?2:0)|(y<2?4:y>8?8:0)
const bitString=p=>outcode(p).toString(2).padStart(4,'0')
function atSide(a,b,i) {
  const coord=i<2?0:1, k=[4,14,2,8][i]
  const p=mix(a,b,(k-a[coord])/(b[coord]-a[coord]))
  p[coord]=k
  return p
}
const cohen = {
  ...clipBase,id:'cohen-sutherland',name:'Cohen–Sutherland clipping',level:'Intermediate',
  summary:'Encode the position of each endpoint in four bits and clip one side at a time.',
  why:'A shared outside bit puts both ends beyond the same side, so the whole segment misses the rectangle. Two zero codes accept the segment immediately. Otherwise, an outside endpoint can be advanced to a boundary.',
  code:['assign codes in top, bottom, right, left order','loop:','  if (codeA OR codeB) = 0: accept','  if (codeA AND codeB) ≠ 0: reject','  pick a nonzero endpoint code','  find its intersection with a flagged side','  replace that endpoint and recode'],
  run(input) {
    const original=endpoints(input),segment=[...original],frames=[]
    let cuts=0
    const show=(title,text,i,side=-1)=>step(frames,title,text,i,{Cuts:cuts,A:bitString(segment[0]),B:bitString(segment[1])},
      clippedScene(original,i===3?[]:segment,[['Code A',bitString(segment[0]),purple],['Code B',bitString(segment[1]),purple],
        ['Cuts',cuts],['Decision',i===2?'Accept':i===3?'Reject':side<0?'Classify':sides[side],i===2?teal:i===3?red:orange]],i===2,side))
    show('Classify both endpoints','Read each four-bit code from left to right as top, bottom, right, left. A 1 means the endpoint is outside that side.',0)
    for(;;){
      const [u,v]=segment.map(outcode)
      if(!(u|v)) {
        show('Accept the visible part',`Both codes are zero. The visible segment runs from ${xy(segment[0])} to ${xy(segment[1])}.`,2)
        break
      }
      if(u&v) {
        show('Reject the segment','The endpoints share an outside bit. No part of the remaining segment can enter the window.',3)
        break
      }
      const j=u?0:1, side=sides.findIndex((_,i)=>(u||v)&(1<<i))
      segment[j]=atSide(...segment,side)
      cuts++
      show('Clip the '+sides[side].toLowerCase()+' side',`Replace ${j?'B':'A'} with ${xy(segment[j])}, where the line meets this boundary. Check its new code.`,6,side)
    }
    return frames
  }
}
const liang = {
  ...clipBase,id:'liang-barsky',name:'Liang–Barsky clipping',level:'Advanced',
  summary:'Narrow a parameter interval to the visible part of a line segment.',
  why:'Every side imposes a linear inequality p · t ≤ q on the same parameter t. Updating two bounds postpones coordinate calculations until the end. Parallel lines need a special case to avoid division by zero.',
  code:['tEnter = 0, tLeave = 1','for each boundary p · t ≤ q:','  if p = 0 and q < 0: reject','  if p < 0: tEnter = max(tEnter, q/p)','  if p > 0: tLeave = min(tLeave, q/p)','  if tEnter > tLeave: reject','return points at tEnter and tLeave'],
  run(input) {
    const original=endpoints(input),[a,b]=original,frames=[]
    const [x,y]=a,dx=b[0]-x,dy=b[1]-y
    let lo=0,hi=1,checked=0
    const show=(title,text,i,side=-1)=>{
      const reject=i===2||i===5
      step(frames,title,text,i,{Sides:checked,Enter:fmt(lo),Leave:fmt(hi)},
        clippedScene(original,reject?[]:[mix(a,b,lo),mix(a,b,hi)],[['Boundary',sides[side]??'—',purple],
          ['Enter',fmt(lo)],['Leave',fmt(hi)],['Interval',reject?'Empty':i===6?'Visible':'Candidate',reject?red:i===6?teal:orange]],i===6,side))
    }
    show('Parameterize the line','Write each point as A + t(B − A). The entire segment corresponds to t between 0 and 1.',0)
    const constraints=[[-dx,x-4],[dx,14-x],[-dy,y-2],[dy,8-y]]
    for(const [side,[p,q]] of constraints.entries()) {
      checked++
      if(!p) {
        if(q<0) {show('Parallel and outside','The segment is parallel to this side and entirely outside the permitted half-plane.',2,side);return frames}
        show('Parallel and inside','The segment meets this constraint at all t. Keep both bounds.',1,side)
      } else {
        if(p<0) lo=Math.max(lo,q/p)
        else hi=Math.min(hi,q/p)
        if(lo>hi) {show('No common interval','The entering parameter exceeds the leaving parameter. No point satisfies all bounds.',5,side);return frames}
        show('Test the '+sides[side].toLowerCase()+' side',`The inequality ${p}t ≤ ${q} gives t ${p<0?'≥':'≤'} ${fmt(q/p)}. Intersect this condition with the current interval.`,p<0?3:4,side)
      }
    }
    show('Use the remaining interval',`Evaluate the line at both bounds. The visible endpoints are ${xy(mix(a,b,lo))} and ${xy(mix(a,b,hi))}.`,6)
    return frames
  }
}
const sutherland = {
  id:'sutherland-hodgman',name:'Sutherland–Hodgman clipping',level:'Advanced',draw,
  summary:'Trim a convex polygon by passing its edges through four window boundaries.',
  why:'Each pass keeps the portion inside a single half-plane. The output becomes the next input. Using convex polygons in this lesson keeps the result connected and representable by one ordered list of vertices.',
  time:'O(n) for a rectangle',space:'O(n)',tags:'polygon clipping viewport clip window Sutherland Hodgman',
  fields:[field('vertices','Convex polygon','0 4, 6 0, 16 1, 18 6, 12 10, 4 9','3 to 10 ordered x y pairs. Use '+bounds+'.')],
  examples:[example('Cover the window',{vertices:'0 0, 18 0, 18 10, 0 10'}),example('Outside',{vertices:'0 1, 3 5, 1 8'})],
  legend:legend(['Window',blue],['Boundary',purple],['Input',muted],['Edge',orange],['Output',teal]),
  code:['for each window boundary:','  clear output','  for each directed edge A → B of input:','    if A and B differ in membership: emit intersection','    if B is inside: emit B','  input = output','return clipped polygon'],
  run({vertices}) {
    let ps=coords(vertices,3,10)
    const turns=ps.flatMap((a,i)=>ps.map(p=>cross(a,ps[(i+1)%ps.length],p)))
    check(Math.min(...turns)===0&&Math.max(...turns)>0||Math.max(...turns)===0&&Math.min(...turns)<0,'Provide a convex polygon ordered clockwise or counterclockwise.')
    const frames=[]
    let out=[]
    const emit=p=>{if(!out.length||dist(out.at(-1),p)>EPS) out.push(p)}
    function show(title,text,i,side=-1,edge=[]) {
      step(frames,title,text,i,{Input:ps.length,Output:out.length},{
        polygon:out,paths:[shape(windowBox,blue,.06),shape(ps,muted,.08),...(side<0?[]:[sideLine(side)]),
          i>=5?shape(out,teal,.18):chain(out,teal,3),chain(edge,orange,4)],
        points:[...dots(ps,muted,4),...dots(out,teal),...dots(edge,orange,5)],
        notes:[['Boundary',sides[side]??'—',purple],['Input points',ps.length],['Output points',out.length,teal],['Edge end',edge.length?xy(edge[1]):'—',orange]]
      })
    }
    show('Start with a convex polygon','Each window side defines an inside half-plane. Pass the polygon through one half-plane at a time.',0)
    for(let side=0;side<4&&ps.length;side++) {
      out=[]
      const inside=p=>!(outcode(p)&(1<<side))
      for(const [j,b] of ps.entries()) {
        const a=ps.at(j-1), from=inside(a),to=inside(b)
        if(from!==to) emit(atSide(a,b,side))
        if(to) emit(b)
        show(from===to?to?'Stay inside':'Stay outside':to?'Enter the window':'Leave the window',
          `Check ${xy(a)} → ${xy(b)}. ${from!==to?'Emit the crossing. ':''}${to?'Keep the endpoint.':'Omit the outside endpoint.'}`,to?4:from?3:2,side,[a,b])
      }
      if(out.length>1&&dist(out[0],out.at(-1))<EPS) out.pop()
      show('Finish the '+sides[side].toLowerCase()+' pass',`The next pass starts with ${out.length} vertices. Removed sections cannot reappear.`,5,side)
      ps=out
    }
    show(out.length?'Clipping complete':'Outside the window',out.length?`The intersection has ${out.length} distinct vertices, all inside or on the blue boundary.`:'No part of the polygon reaches the window.',6)
    return frames
  }
}
const clipping = [cohen,liang,sutherland]

const setField=field('points','Points','1 4, 4 9, 6 6, 8 1, 10 5, 12 8, 14 2, 17 6, 5 3, 11 3','3 to 14 distinct x y pairs. Use '+bounds+'.')
const pointExamples=[example('On a line',{points:'3 2, 7 4, 11 6, 15 8'}),example('Symmetric box',{points:'3 2, 15 2, 15 8, 3 8, 9 2, 9 5'})]
const pointsBase={fields:[setField],examples:pointExamples,draw}
const lex=(a,b)=>a[0]-b[0]||a[1]-b[1]
const sorted=raw=>coords(raw,3,14).sort(lex)

function buildHull(ps,trace=()=>{}) {
  function half(list,base) {
    const stack=[]
    for(const p of list) {
      while(stack.length>=2&&cross(stack.at(-2),stack.at(-1),p)<=0){
        const q=stack.pop()
        trace(base,stack,p,q)
      }
      stack.push(p)
      trace(base,stack,p)
    }
    return stack
  }
  const lower=half(ps,[]),upper=half([...ps].reverse(),lower)
  return [...lower.slice(0,-1),...upper.slice(0,-1)]
}
const monotone = {
  ...pointsBase,id:'monotone-chain',name:'Monotone chain convex hull',level:'Intermediate',
  summary:'Build the lower and upper boundaries of a point set with two stack sweeps.',
  why:'Each half of a counterclockwise hull keeps making left turns. The signed cross product detects corners that bend inward. Each point can be popped only once per sweep, so sorting dominates the work.',
  time:'O(n log n)',space:'O(n)',tags:'Andrew convex hull stack cross product orientation computational geometry',
  legend:legend(['Points',muted],['First chain',blue],['Current chain',teal],['Candidate',orange],['Popped',red]),
  code:['sort by x, then y','for each order (forward, reverse):','  for each point p:','    while last turn is not left: pop','    push p','join halves, skipping shared endpoints'],
  run({points}) {
    const ps=sorted(points), frames=[]
    let pops=0
    function show(title,text,i,base=[],stack=[],p,q) {
      step(frames,title,text,i,{Points:ps.length,Pops:pops,Stack:stack.length},{
        hull:stack,paths:[chain(base,blue),i===5?shape(stack,teal,.1):chain(stack,teal),
          ...(q?[chain([stack.at(-1),q,p],red,2,true)]:[])],
        points:[...dots(ps,muted,5),...dots(base,blue),...dots(stack,teal),...(q?[dot(q,red,7)]:[]),...(p?[dot(p,orange,7,'next')]:[])],
        notes:[['Pass',i===5?'Done':base.length?'Upper':'Lower',blue],['Candidate',p?xy(p):'—',orange],['Stack size',stack.length,teal],['Popped',pops,red]]
      })
    }
    show('Sort the points','Sweep from left to right for the lower chain. Then reverse the order for the upper chain. Ties in x are broken by y.',0)
    const hull=buildHull(ps,(base,stack,p,q)=>{
      if(q) {
        pops++
        const area=cross(stack.at(-1),q,p)
        show('Pop '+xy(q),`The signed double area is ${area}. A ${area?'right turn':'straight step'} cannot form a strict left corner here. Test the previous point next.`,3,base,stack,p,q)
      } else show('Push '+xy(p),stack.length>2?'The last three points make a left turn. Keep the candidate on the stack.':'Start this chain with its first two points before testing turns.',4,base,stack,p)
    })
    show('Join both chains',`Remove the duplicated endpoints. The convex hull has ${hull.length} extreme points.`,5,[],hull)
    return frames
  }
}
const wrapping = {
  ...pointsBase,id:'gift-wrapping',name:'Gift wrapping (Jarvis march)',level:'Intermediate',
  summary:'Wrap the outermost points by selecting the next supporting edge at each corner.',
  why:'An edge of the counterclockwise hull leaves every point on its left or on the line. Testing candidates by orientation avoids angle calculations. This works especially well when few points lie on the hull.',
  time:'O(n · h)',space:'O(h)',tags:'convex hull Jarvis march gift wrap orientation extreme points',
  legend:legend(['Points',muted],['Hull',teal],['Candidate',purple],['Test',orange]),
  code:['start at lexicographically smallest point','repeat: add current corner to the hull','  choose another point as candidate','  for each remaining point p:','    replace if p is to the right','    on a tie, keep the farther point','  advance to the candidate','until back at the start'],
  run({points}) {
    const ps=coords(points,3,14),start=ps.reduce((a,b)=>lex(a,b)<0?a:b),frames=[],hull=[]
    let a=start,tests=0
    function show(title,text,i,b,p) {
      step(frames,title,text,i,{Corners:hull.length,Tests:tests},{
        hull,paths:[i===7?shape(hull,teal,.12):chain([...hull,a],teal),...(b?[chain([a,b],purple)]:[]),...(p?[chain([a,p],orange,2,true)]:[])],
        points:[...dots(ps,muted,5),...dots(hull,teal),dot(a,teal,7,'corner'),...(b?[dot(b,purple,7,'candidate')]:[]),...(p?[dot(p,orange,5,'test')]:[])],
        notes:[['Corner',xy(a),teal],['Candidate',b?xy(b):'—',purple],['Testing',p?xy(p):'—',orange],['Corners',hull.length]]
      })
    }
    show('Find a starting corner',`The leftmost point ${xy(a)} belongs to the hull. Break a tie by selecting the lowest point.`,0)
    do{
      hull.push(a)
      const [initial,...others]=ps.filter(p=>p!==a)
      let b=initial
      show('Choose a first direction',`Begin with the edge to ${xy(b)}. Any point to its right can replace this candidate.`,2,b)
      for(const p of others) {
        tests++
        const d=cross(a,b,p),replace=d<0||d===0&&dist(a,p)>dist(a,b)
        show(replace?'Replace the candidate':'Keep the candidate',
          d===0?'The points are collinear. Keep the one farther from the current corner.':`The signed double area is ${d}. The tested point is ${d<0?'right of the edge, so it becomes the candidate':'left of the edge, so the candidate stays'}.`,d===0?5:4,b,p)
        if(replace) b=p
      }
      a=b
      show('Advance to '+xy(a),'No point lies to the right of this directed edge. Add the edge to the hull.',6)
    }while(a!==start)
    show('Back at the first corner',`The wrap closes after ${hull.length} edges and ${tests} orientation tests.`,7)
    return frames
  }
}
const ray = {
  id:'ray-casting',name:'Point in polygon by ray casting',level:'Intermediate',draw,
  summary:'Count how often a ray from a query point crosses the polygon boundary.',
  why:'Each proper crossing switches between inside and outside. Counting only edges whose endpoints straddle the ray height using a half-open interval handles vertices consistently. Boundary points are classified separately.',
  time:'O(n)',space:'O(1)',tags:'point in polygon computational geometry odd even parity hit test crossings',
  fields:[polyField,field('query','Query point','4, 6',bounds)],
  examples:[example('In the notch',{query:'9 6'}),example('On the boundary',{query:'6 4'})],
  legend:legend(['Polygon',blue],['Ray',orange],['Crossings',purple],['Current edge',teal]),
  code:['count = 0','for every edge A → B:','  if P is on the segment: return boundary','  if (Ay > Py) differs from (By > Py):','    find x at height Py','    if x > Px: count += 1','return inside for odd count, outside for even'],
  run({vertices,query}) {
    const ps=coords(vertices,3,10),p=coords(query)[0], [x,y]=p,frames=[],hits=[]
    let result='Checking'
    function show(title,text,i,edge=[]) {
      step(frames,title,text,i,{Crossings:hits.length,Parity:hits.length%2?'Odd':'Even'},{
        result,paths:[shape(ps,blue,.07),chain([p,[W,y]],orange,3,true),chain(edge,teal,4)],
        points:[...dots(ps,blue,5),...dots(hits,purple,7),dot(p,orange,7)],
        notes:[['Query',xy(p),orange],['Crossings',hits.length,purple],['Parity',hits.length%2?'Odd':'Even'],['Result',result,teal]]
      })
    }
    show('Cast a ray to the right',`Trace from ${xy(p)} toward increasing x. A point on an edge counts as boundary before any parity test.`,0)
    for(const [j,b] of ps.entries()) {
      const a=ps.at(j-1),edge=[a,b]
      if(cross(a,b,p)===0&&(a[0]-x)*(b[0]-x)<=0&&(a[1]-y)*(b[1]-y)<=0) {
        result='Boundary'
        show('Point on the boundary','The query is collinear with this edge and lies between its endpoints. Stop here.',2,edge)
        return frames
      }
      const u=crossing(a,b,y)
      if(u!=null&&u>x) {
        hits.push([u,y])
        show('Count the crossing',`The edge crosses at x = ${fmt(u)}, to the right of the query. Flip parity.`,5,edge)
      } else show('Skip the edge',u==null?'The edge does not straddle the query height under the half-open rule.':'The intersection lies to the left of the query.',u==null?3:5,edge)
    }
    result=hits.length%2?'Inside':'Outside'
    show('Result — '+result.toLowerCase(),`There are ${hits.length} crossings. ${hits.length%2?'Odd parity places this point inside.':'Even parity places this point outside.'}`,6)
    return frames
  }
}
const closest = {
  ...pointsBase,id:'closest-pair',name:'Closest pair of points',level:'Advanced',
  summary:'Divide a point set, find the best pair in each half, then inspect the narrow strip between them.',
  why:'Any pair that beats the better half must be close to the dividing line. In a strip sorted by height, a packing argument limits the search to the next seven points. This version sorts each strip separately for clarity.',
  time:'O(n log² n)',space:'O(n)',tags:'Euclidean distance minimum divide and conquer nearest neighbor plane strip',
  legend:legend(['Active',blue],['Split',purple],['Test',orange],['Best pair',teal]),
  code:['sort by x, then y','if n ≤ 3: check all local pairs','split at the middle x','solve each half recursively and keep the smaller distance d','sort points within d of the split by y','for each point: test up to seven successors within d vertically','return best pair'],
  run({points}) {
    const ps=sorted(points),frames=[]
    let tests=0
    function show(title,text,i,part,best=[],pair=[],mid,band) {
      const paths=[]
      if(mid!=null) {
        if(band!=null){
          const l=Math.max(0,mid-band),r=Math.min(W,mid+band)
          paths.push(shape(rect(l,0,r-l,H),purple,.07))
        }
        paths.push(chain([[mid,0],[mid,H]],purple,2,true))
      }
      step(frames,title,text,i,{Checks:tests,Distance:best.length?fmt(dist(...best)):'—'},{
        pair:best,paths:[...paths,chain(best,teal,5),chain(pair,orange,2.5,true)],
        points:[...dots(ps,muted,5),...dots(part,blue),...dots(best,teal,7),...dots(pair,orange,5)],
        notes:[['Active',part.length,blue],['Checks',tests],['Test distance',pair.length?fmt(dist(...pair)):'—',orange],['Local best',best.length?fmt(dist(...best)):'—',teal]]
      })
    }
    function solve(part) {
      let best=[]
      const distance=()=>best.length?dist(...best):Infinity
      function compare(pair,mid,band,active) {
        tests++
        const improved=dist(...pair)<distance()
        if(improved) best=pair
        show(improved?'Update the local best':'Keep the local best',`Distance from ${xy(pair[0])} to ${xy(pair[1])} is ${fmt(dist(...pair))}. ${improved?'This pair is the closest found here.':'This pair does not improve the distance.'}`,mid==null?1:5,active,best,pair,mid,band)
      }
      if(part.length<=3) {
        for(let i=0;i<part.length;i++) for(let j=i+1;j<part.length;j++) compare([part[i],part[j]],undefined,undefined,part)
      } else {
        const half=Math.floor(part.length/2),mid=(part[half-1][0]+part[half][0])/2
        show('Split at x = '+fmt(mid),`Solve the left ${half} points and the right ${part.length-half} points separately.`,2,part,[],[],mid)
        const left=solve(part.slice(0,half)),right=solve(part.slice(half))
        best=dist(...left)<=dist(...right)?left:right
        const band=distance(),strip=part.filter(p=>Math.abs(p[0]-mid)<band).sort((a,b)=>a[1]-b[1])
        show('Merge across the split',`The better half gives distance ${fmt(band)}. Sort the ${strip.length} points inside that distance of the split by height.`,4,strip,best,[],mid,band)
        for(let i=0;i<strip.length;i++){
          for(let j=i+1;j<Math.min(i+8,strip.length)&&strip[j][1]-strip[i][1]<distance();j++) {
            compare([strip[i],strip[j]],mid,band,strip)
          }
        }
      }
      return best
    }
    show('Sort the point set','Start with points sorted by x. Use exhaustive comparisons only for groups of at most three points.',0,ps)
    const best=solve(ps)
    show('Closest pair found',`The nearest points are ${xy(best[0])} and ${xy(best[1])}. Their distance is ${fmt(dist(...best))}.`,6,ps,best)
    return frames
  }
}
// Intersect a line through p in direction b−a with the chart boundary for display.
function supporting(a,b,p) {
  const d=[b[0]-a[0],b[1]-a[1]]
  let lo=-Infinity,hi=Infinity
  d.forEach((v,i)=>{
    if(!v) return
    const t=-p[i]/v,u=((i?H:W)-p[i])/v
    lo=Math.max(lo,Math.min(t,u))
    hi=Math.min(hi,Math.max(t,u))
  })
  return chain([lo,hi].map(t=>p.map((x,i)=>x+t*d[i])),purple,2,true)
}
const calipers = {
  ...pointsBase,id:'rotating-calipers',name:'Rotating calipers diameter',level:'Advanced',
  summary:'Find the farthest pair by rotating parallel supports around a convex hull.',
  why:'A farthest pair consists of extreme points. As a hull edge rotates, its opposite support advances in the same direction. Once the hull is known, the scan is linear. Ties on parallel edges require checking both opposite vertices.',
  time:'O(n log n) with hull',space:'O(n)',tags:'convex hull antipodal pair maximum distance diameter rotating calipers parallel lines',
  legend:legend(['Hull',blue],['Supports',purple],['Opposite',orange],['Best pair',teal]),
  code:['build the convex hull, set j = 1','for each directed hull edge A → B:','  while area(A, B, j+1) > area(A, B, j):','    advance j around the hull','  test distances from A and B to j','  on equal areas, also test j+1','return the longest pair'],
  run({points}) {
    const ps=sorted(points),hull=buildHull(ps),n=hull.length,frames=[]
    let pair=[hull[0],hull[1]],j=1,checks=0
    function show(title,text,i,a,b,p) {
      step(frames,title,text,i,{Corners:n,Tests:checks,Diameter:fmt(dist(...pair))},{
        pair,paths:[shape(hull,blue,.06),...(a?[supporting(a,b,a),supporting(a,b,p),chain([a,b],blue,5)]:[]),chain(pair,teal,4)],
        points:[...dots(ps,muted,4),...dots(hull,blue),...dots(pair,teal,7),...(p?[dot(p,orange,7,'support')]:[])],
        notes:[['Hull size',n,blue],['Opposite',p?xy(p):'—',orange],['Double area',p?cross(a,b,p):'—',purple],['Best distance',fmt(dist(...pair)),teal]]
      })
    }
    show('Discard interior points',`Build the convex hull. Only its ${n} corners can form the farthest pair.`,0)
    for(let i=0;n>2&&i<n;i++){
      const a=hull[i],b=hull[(i+1)%n],area=k=>cross(a,b,hull[k%n])
      while(area(j+1)>area(j)) {
        j=(j+1)%n
        show('Advance the opposite support',`For a fixed base, greater triangle area means greater perpendicular distance. Advance to ${xy(hull[j])}.`,3,a,b,hull[j])
      }
      const tie=area(j+1)===area(j)
      for(const k of tie?[j,(j+1)%n]:[j]) {
        const p=hull[k]
        for(const v of [a,b]) {
          checks++
          if(dist(v,p)>dist(...pair)) pair=[v,p]
        }
        show(k===j?'Test both edge endpoints':'Check the parallel edge',`Compare distances ${fmt(dist(a,p))} and ${fmt(dist(b,p))} with the best so far. ${tie?'Both opposite corners share the same height.':'The opposite support touches one corner.'}`,k===j?4:5,a,b,p)
      }
    }
    show('Diameter found',`The farthest pair is ${xy(pair[0])} and ${xy(pair[1])}, separated by ${fmt(dist(...pair))} units.`,6)
    return frames
  }
}
const geometry=[...clipping,monotone,wrapping,ray,closest,calipers]
export const algorithms = [
  ...graphics.map(a=>({...a,category:'Graphics'})),
  ...geometry.map(a=>({...a,category:'Geometry'}))
]
