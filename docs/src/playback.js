import {icon,esc,vector,scene,geometry,bounds} from './draw.js?v=0.5.0'
import {check,links} from './model.js?v=0.5.0'
import {pathsFor} from './explore.js?v=0.5.0'
import {saveBlob} from './transfer.js?v=0.5.0'

const colors={flow:'#8c55db',uses:'#3161df',data:'#127b95',command:'#cf643a',event:'#008967'}
const message=e=>[e.label,e.protocol&&e.protocol.toLowerCase()!==e.label.toLowerCase()?e.protocol:''].filter(Boolean).join(' · ')||links[e.type]
export function routesFor(d,ids=[],title='Selected path'){
  const {nodes,edges}=d.model
  const routes=[{label:'All connections',edges,parallel:true}]
  if(ids.length>1){
    const hops=ids.slice(1).map((id,i)=>edges.find(e=>e.source===ids[i]&&e.target===id))
    if(hops.every(Boolean))routes.unshift({label:title,edges:hops})
  }
  routes.push(...pathsFor(d))
  const selected=edges.filter(e=>ids.includes(e.id)||ids.includes(e.source)&&ids.includes(e.target))
  if(selected.length&&!routes.some(r=>r.edges.length===selected.length&&r.edges.every(e=>selected.includes(e))))routes.push({label:'Selected connections',edges:selected,parallel:true})
  const incoming=new Set(edges.map(e=>e.target))
  const first=nodes.find(n=>!incoming.has(n.id)&&edges.some(e=>e.source===n.id))||nodes.find(n=>edges.some(e=>e.source===n.id))
  const seen=new Set(),walk=[]
  let at=first?.id
  // Prefer one real outgoing connection at each step. Stop at a sink or cycle.
  while(at&&!seen.has(at)){
    seen.add(at)
    const next=edges.find(e=>e.source===at&&!seen.has(e.target))
    if(!next)break
    walk.push(next);at=next.target
  }
  if(walk.length>1&&!routes.some(r=>!r.parallel&&r.edges.map(e=>e.id).join()===walk.map(e=>e.id).join()))
    routes.push({label:'Follow '+first.label,edges:walk})
  return routes.filter(r=>r.edges.length)
}
export function sequenceSource(d,route){
  const keep=new Set(route.edges.flatMap(e=>[e.source,e.target]))
  const participants=[...keep].map(id=>d.model.nodes.find(n=>n.id===id))
  const safe=s=>s.replace(/[^\p{L}\p{N} ()+_.,:/-]/gu,' ').replace(/\s+/g,' ').trim()||'Step'
  const id=k=>'p'+participants.findIndex(n=>n.id===k)
  return ['sequenceDiagram','  autonumber',
    ...participants.map(n=>'  '+(n.type==='person'?'actor ':'participant ')+id(n.id)+' as '+safe(n.label)),
    ...route.edges.map(e=>'  '+id(e.source)+(e.type==='event'?'-->>':'->>')+id(e.target)+': '+safe(message(e)))
  ].join('\n')
}
export function animatedSVG(d,route,seconds=2){
  check(Number.isFinite(seconds)&&seconds>=.5&&seconds<=12,'Choose a valid playback speed.')
  const base=vector(d)
  const paths=[...base.matchAll(/<path d="([^"]+)"[^>]*marker-end=/g)].map(m=>m[1])
  const total=route.parallel?1:route.edges.length
  const motion=route.edges.map((e,i)=>{
    const index=d.model.edges.findIndex(m=>m.id===e.id),path=paths[index]
    check(path,'Missing route geometry.')
    const delay=route.parallel?-(i%7)*seconds/7:i*seconds
    const color=colors[e.type]
    const normal=`<animateMotion path="${path}" begin="${delay}s" dur="${seconds}s" repeatCount="indefinite"/>`
    const times=`0;${1/total};1`
    const sequenced=`<animateMotion path="${path}" begin="${delay}s" dur="${seconds*total}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="${times}"/><animate attributeName="opacity" values="1;0;0" calcMode="discrete" begin="${delay}s" dur="${seconds*total}s" keyTimes="${times}" repeatCount="indefinite"/>`
    return `<circle r="6.5" stroke="white" stroke-width="2.5" fill="${color}" opacity="${total===1?1:0}">${total===1?normal:sequenced}</circle>`
  }).join('')
  return base.replace('</svg>',()=>motion+'</svg>')
}

export function playDiagram({show,dialog,content,charts},d,ids=[],title,preferred){
  const routes=routesFor(d,ids,title)
  check(routes.length,'Connect two nodes to animate data flow.')
  const {nodes}=d.model,byId=new Map(nodes.map(n=>[n.id,n]))
  const b=bounds(geometry(d).values(),d.view.routing==='orthogonal'?110:58)
  show('Flow player',`<div class="play-title">${esc(d.model.title)}</div>
  <div class="bar play-actions">
    <select id="walkList" aria-label="Flow to play">${routes.map((r,i)=>`<option value="${i}">${esc(r.label)}</option>`).join('')}</select>
    <div class="fill"></div>
    <button id="walkFollow" class="border" aria-pressed="false" title="Zoom to the active connection">Follow</button>
    <button id="walkExplain" class="border" aria-pressed="false" title="Show the receiving module’s notes">Notes</button>
    <button id="sequence" class="border" title="Turn this flow into an editable Mermaid sequence">${icon('code')} Sequence</button>
    <button id="saveAnimation" class="border">${icon('export')} Animated SVG</button>
  </div>
  <div class="player-stage" data-theme="${d.view.theme}">
    <svg id="walkMap" role="img" aria-label="Animated diagram" viewBox="${b.x} ${b.y} ${b.w} ${b.h}">${scene(d,[],true,'player-tip')}<g id="particles"></g></svg>
  </div>
  <div class="play-steps"><strong id="walkWhat"></strong><small id="walkWhy"></small></div>
  <div id="walkNotes" hidden><strong></strong><p></p></div>
  <div class="bar play-controls">
    <button id="walkPrev" title="Previous step">${icon('back')}</button>
    <button id="walkPause" class="primary" aria-label="Pause">Pause</button>
    <button id="walkNext" title="Next step">${icon('back')}</button>
    <input id="walkSeek" type="range" min="0" max="1000" value="0" aria-label="Position">
    <select id="walkSpeed" aria-label="Playback speed">${[.5,1,1.5,2,3].map(n=>`<option value="${n}" ${n===1?'selected':''}>${n}×</option>`).join('')}</select>
  </div>`)
  dialog.classList.add('player-dialog')
  const $=id=>content.querySelector('#'+id)
  if(preferred){
    const index=routes.findIndex(r=>r.label===preferred.label&&r.edges.every((e,i)=>e.id===preferred.edges[i]?.id))
    if(index>=0)$('walkList').value=String(index)
  }
  const svg=$('walkMap'),layer=$('particles'),seek=$('walkSeek'),pause=$('walkPause')
  const groups=[...svg.querySelectorAll('[data-id]')]
  for(const el of svg.querySelectorAll('[data-info],[data-port]'))el.remove()
  for(const el of groups){el.removeAttribute('tabindex');el.removeAttribute('role')}
  const wires=new Map(groups.map(g=>[g.dataset.id,g.querySelector('path[marker-end]')]).filter(([,p])=>p))
  let route,clock=0,previous=0,step=-1,running=true,frame,parts=[]
  const boxes=geometry(d)
  const enabled=key=>$(key).getAttribute('aria-pressed')==='true'
  function frameStep(edge){
    for(const key of ['walkFollow','walkExplain'])$(key).disabled=!!route.parallel
    const base=route.parallel||!enabled('walkFollow')
    const box=base?b:bounds([boxes.get(edge.source),boxes.get(edge.target)],92)
    svg.setAttribute('viewBox',[box.x,box.y,box.w,box.h].join(' '))
    const notes=$('walkNotes'),target=byId.get(edge.target)
    notes.hidden=route.parallel||!enabled('walkExplain')
    notes.querySelector('strong').textContent=target.label
    notes.querySelector('p').textContent=target.notes||target.detail||'Add implementation notes for this module in Explore.'
    notes.scrollTop=0
  }
  for(const key of ['walkFollow','walkExplain'])$(key).onclick=()=>{
    $(key).setAttribute('aria-pressed',String(!enabled(key)))
    if(key==='walkExplain'&&enabled(key))setPause(true)
    frameStep(route.edges[step])
  }
  function setPause(stop){
    running=!stop
    pause.textContent=running?'Pause':'Play'
    pause.setAttribute('aria-label',pause.textContent)
    previous=0
    cancelAnimationFrame(frame)
    if(running)frame=requestAnimationFrame(tick)
  }
  function load(){
    route=routes[Number($('walkList').value)]
    clock=0;step=-1
    layer.replaceChildren()
    parts=route.edges.map(e=>{
      const dot=document.createElementNS('http://www.w3.org/2000/svg','g')
      dot.innerHTML=`<circle r="12" fill="${colors[e.type]}" opacity=".18"/><circle r="6.5" fill="${colors[e.type]}" stroke="white" stroke-width="2.5"/>`
      layer.append(dot)
      const path=wires.get(e.id)
      return {dot,path,length:path.getTotalLength()}
    })
    $('walkPrev').disabled=$('walkNext').disabled=route.parallel
    draw()
  }
  function draw(){
    const total=route.parallel?1:parts.length
    clock=(clock+total)%total
    const active=Math.floor(clock)
    if(active!==step){
      step=active
      const edge=route.edges[step],target=byId.get(edge.target)
      frameStep(edge)
      const lit=new Set(route.edges.flatMap(e=>[e.id,e.source,e.target]))
      for(const g of groups){
        const id=g.dataset.id
        g.classList.toggle('subdued',!lit.has(id)&&byId.get(id)?.type!=='boundary')
        g.classList.toggle('playing-edge',!route.parallel&&id===edge.id)
      }
      $('walkWhat').textContent=route.parallel?parts.length+' connections in parallel':(step+1)+' / '+total+'   ·   '+byId.get(edge.source).label+' → '+target.label
      $('walkWhy').textContent=route.parallel?'Dots follow the direction of each arrow. Pick a path to step through individual messages.':[message(edge),target.technology,target.detail].filter(Boolean).join('  ·  ')
    }
    for(const [i,p] of parts.entries()){
      const visible=route.parallel||step===i
      p.dot.setAttribute('visibility',visible?'visible':'hidden')
      if(!visible)continue
      const point=p.path.getPointAtLength(p.length*((clock+(route.parallel?(i%7)/7:0))%1))
      p.dot.setAttribute('transform',`translate(${point.x} ${point.y})`)
    }
    seek.value=String(Math.round(clock/total*1000))
  }
  function tick(time){
    if(!running||!svg.isConnected||!dialog.open)return
    if(previous)clock+=Math.min(80,time-previous)*Number($('walkSpeed').value)/2200
    previous=time;draw()
    frame=requestAnimationFrame(tick)
  }
  $('walkList').onchange=load
  pause.onclick=()=>setPause(running)
  const advance=amount=>{if(!route.parallel){clock=step+amount+.45;draw()}}
  $('walkPrev').onclick=()=>advance(-1)
  $('walkNext').onclick=()=>advance(1)
  seek.oninput=()=>{clock=(route.parallel?1:parts.length)*Math.min(.99999,Number(seek.value)/1000);draw()}
  $('saveAnimation').onclick=()=>{
    saveBlob(new Blob([animatedSVG(d,route,2.2/Number($('walkSpeed').value))],{type:'image/svg+xml'}),d.model.title,'animated.svg')
  }
  $('sequence').onclick=()=>{
    const source=sequenceSource(d,route)
    dialog.addEventListener('close',()=>charts({chart:'sequence',source,title:d.model.title}),{once:true})
    dialog.close()

  }
  const key=e=>{
    if(e.target.matches('input,select'))return
    if(['ArrowRight','ArrowLeft',' '].includes(e.key))e.preventDefault()
    if(e.key===' ')setPause(running)
    if(e.key==='ArrowRight')advance(1)
    if(e.key==='ArrowLeft')advance(-1)
  }
  dialog.addEventListener('keydown',key)
  dialog.addEventListener('close',()=>{running=false;cancelAnimationFrame(frame);dialog.removeEventListener('keydown',key)},{once:true})
  load()
  setPause(matchMedia('(prefers-reduced-motion: reduce)').matches)
}
