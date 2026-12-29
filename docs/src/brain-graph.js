import {esc,icon} from './draw.js?v=0.6.0'

const colors={note:'#6551d9',missing:'#8493af',diagram:'#1774ce',algorithm:'#0a8a78',template:'#c26a28'}
const inks={Projects:'#6848ce',Areas:'#b5568f',Resources:'#178577',Daily:'#b76726',Archive:'#777e95',Inbox:'#575bc6'}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))

// A deterministic spring layout with a separate collision pass for labels.
// Large graphs are filtered before this runs. Coordinates also feed the canvas.
export function layout(graph,center='') {
  const count=graph.nodes.length,degree=new Map(graph.nodes.map(n=>[n.id,0]))
  for(const e of graph.edges)for(const id of [e.from,e.to])degree.set(id,degree.get(id)+1)
  const sorted=[...graph.nodes].sort((a,b)=>Number(b.id===center)-Number(a.id===center)||degree.get(b.id)-degree.get(a.id))
  const points=sorted.map(({id},i)=>{
    const a=2.39996323*i,r=Math.sqrt(i)*162
    return {id,x:r*Math.cos(a),y:r*Math.sin(a)*.74,dx:0,dy:0}
  })
  const pos=new Map(points.map(n=>[n.id,n]))
  const pairs=graph.edges.map(e=>[pos.get(e.from),pos.get(e.to)])
  function force(a,b,v){
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
    const x=dx/d*v,y=dy/d*v
    a.dx+=x;a.dy+=y;b.dx-=x;b.dy-=y
  }
  for(let turn=0;turn<90;turn++){
    const scale=1-turn/105
    for(const p of points){p.dx=-p.x*.027;p.dy=-p.y*.053}
    for(const [a,b] of pairs)force(a,b,(Math.hypot(a.x-b.x,a.y-b.y)-172)*.12)
    for(let i=0;i<count;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],r2=(a.x-b.x)**2+(a.y-b.y)**2
      force(a,b,-Math.min(42,210000/(r2+20)))
    }
    for(const [i,p] of points.entries())if(i||!center){
      p.x+=clamp(p.dx,-20,20)*scale
      p.y+=clamp(p.dy,-20,20)*scale
    }
  }
  for(let pass=0;pass<40;pass++){
    let changed=false
    for(let i=0;i<count;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y
      const x=188-Math.abs(dx),y=100-Math.abs(dy)
      if(x<=0||y<=0)continue
      const axis=x<y?'x':'y',delta=Math.sign((x<y?dx:dy)||1)*(Math.min(x,y)+2)/2
      a[axis]-=delta;b[axis]+=delta;changed=true
    }
    if(!changed)break
  }
  return pos
}

export function mountGraph(host,graph,{center='',mini=false,open}) {
  if(!host||!graph.nodes.length)return
  const positions=layout(graph,center)
  const nodes=graph.nodes,lines=graph.edges
  const uid=mini?'brainMiniArrow':'brainMapArrow'
  host.innerHTML=`<svg role="group" aria-label="Linked notes and references" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="${uid}" markerWidth="7" markerHeight="7" refX="5.2" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0L6 3L0 6Z" fill="#9caed0"/></marker></defs>
    <g class="br-world"><g>${lines.map(()=>`<path stroke="#b3bfda" fill="none" stroke-width="1.8" marker-end="url(#${uid})"/>`).join('')}</g>
    ${nodes.map((n,i)=>{
      const tone=colors[n.kind]||colors.note,active=center===n.id
      const color=n.kind==='note'?(Object.hasOwn(inks,n.book)?inks[n.book]:tone):tone
      const r=mini?(active?18:14):(active?28:22)
      const max=mini?14:26
      const title=n.title.length>max?n.title.slice(0,max-1)+'…':n.title
      const size=mini?11:Math.max(11,Math.min(15,254/title.length)),glyphSize=mini?15:20
      const glyph={note:n.star?'star':'file',diagram:'system',missing:'plus',algorithm:'broker',template:'layout'}[n.kind]
      return `<g data-vertex="${i}" role="button" aria-label="${esc(n.title)}" tabindex="0">
        <title>${esc(n.title)}</title>
        <circle r="${r+6}" fill="${color}" opacity="${active?'.19':'.08'}"/>
        <circle r="${r}" fill="${n.kind==='missing'?'white':color}" stroke="${color}" stroke-width="2" ${n.kind==='missing'?'stroke-dasharray="4 3"':''}/>
        <g transform="translate(${-glyphSize/2} ${-glyphSize/2})" color="${n.kind==='missing'?color:'white'}">${icon(glyph,glyphSize)}</g>
        <text y="${r+(mini?15:24)}" font-size="${size}" text-anchor="middle" fill="#25324d" font-weight="${active?700:580}" stroke="#f8faff" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(title)}</text></g>`
    }).join('')}</g></svg>`
  const svg=host.querySelector('svg'),world=host.querySelector('.br-world')
  const marks=Array.from(world.querySelectorAll('[data-vertex]'))
  const routes=Array.from(world.firstElementChild.children)
  let x=0,y=0,k=1,drag=null
  function redraw(){
    marks.forEach((g,i)=>{
      const p=positions.get(nodes[i].id)
      g.setAttribute('transform',`translate(${p.x} ${p.y})`)
    })
    routes.forEach((el,i)=>{
      const {from,to}=lines[i],a=positions.get(from),b=positions.get(to)
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
      const gap=mini?(to===center?21:17):(to===center?33:27),bend=Math.min(38,d*.105)
      const u=(a.x+b.x)/2+dy/d*bend,v=(a.y+b.y)/2-dx/d*bend
      const r=Math.hypot(b.x-u,b.y-v)||1
      el.setAttribute('d',`M${a.x} ${a.y}Q${u} ${v} ${b.x-(b.x-u)*gap/r} ${b.y-(b.y-v)*gap/r}`)
    })
    world.setAttribute('transform',`translate(${x} ${y}) scale(${k})`)
  }
  function fit(){
    if(mini&&nodes.length<=5){
      // Keep labels at reading size and put the most connected note in the middle.
      const w=host.clientWidth,h=host.clientHeight
      const cx=w/2,cy=h/2-7,dx=Math.min(106,cx-51),dy=Math.min(91,cy-24)
      const corners=[[-dx,-dy],[dx,dy],[dx,-dy],[-dx,dy]]
      const slots=nodes.length===2?[[-dx,0],[dx,0]]:[[0,0],...corners]
      Array.from(positions.values()).forEach((p,i)=>{
        const [u,v]=slots[i]
        p.x=cx+u;p.y=cy+v
      })
      redraw()
      return
    }
    const a=[...positions.values()],xs=a.map(p=>p.x),ys=a.map(p=>p.y)
    const l=Math.min(...xs)-102,r=Math.max(...xs)+102,t=Math.min(...ys)-54,b=Math.max(...ys)+79
    k=Math.min(1.55,host.clientWidth/(r-l),host.clientHeight/(b-t))
    x=(host.clientWidth-k*(l+r))/2;y=(host.clientHeight-k*(t+b))/2
    redraw()
  }
  function zoom(m,cx=host.clientWidth/2,cy=host.clientHeight/2) {
    const next=clamp(k*m,.045,4)
    x=cx+(x-cx)*next/k;y=cy+(y-cy)*next/k;k=next;redraw()
  }
  const who=e=>e.target.closest('[data-vertex]')?.dataset.vertex
  svg.onkeydown=e=>{
    if((e.key==='Enter'||e.key===' ')&&who(e)!=null){e.preventDefault();open(nodes[who(e)])}
  }
  svg.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    const i=who(e)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,i,px:x,py:y,moved:false,p:i==null?null:{...positions.get(nodes[i].id)}}
    svg.setPointerCapture(e.pointerId)
  }
  svg.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||mini)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)<4&&!drag.moved)return
    drag.moved=true
    if(drag.p)Object.assign(positions.get(drag.p.id),{x:clamp(drag.p.x+dx/k,-30000,30000),y:clamp(drag.p.y+dy/k,-30000,30000)})
    else{x=drag.px+dx;y=drag.py+dy}
    redraw()
  }
  svg.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const {moved,i}=drag
    drag=null
    if(!moved&&i!=null)open(nodes[i])
  }
  svg.onpointercancel=svg.onlostpointercapture=()=>drag=null
  if(!mini)svg.onwheel=e=>{
    e.preventDefault()
    const r=svg.getBoundingClientRect()
    zoom(Math.exp(clamp(-e.deltaY*.002,-.5,.5)),e.clientX-r.left,e.clientY-r.top)
  }
  function highlight(i) {
    const active=new Set()
    if(i!=null)active.add(nodes[i].id)
    routes.forEach((el,j)=>{
      const e=lines[j],hit=i!=null&&[e.from,e.to].includes(nodes[i].id)
      if(hit){active.add(e.from);active.add(e.to)}
      el.style.opacity=i==null||hit?'1':'.2'
      el.style.stroke=hit?'#715ade':''
    })
    marks.forEach((el,j)=>el.style.opacity=!active.size||active.has(nodes[j].id)?'1':'.36')
  }
  svg.onpointerover=e=>{if(!drag)highlight(who(e))}
  svg.onpointerleave=()=>highlight()
  const observer=new ResizeObserver(()=>{if(host.clientWidth&&host.clientHeight)fit()})
  observer.observe(host)
  fit()
  return {fit,zoom,positions,close(){observer.disconnect()}}
}
