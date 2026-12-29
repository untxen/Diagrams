import {icon,esc} from './draw.js?v=0.6.0'
import {types,links} from './model.js?v=0.6.0'

// The first finger keeps the editor's normal drag semantics. A second touch
// cancels the tentative move and anchors zoom at the centre of both fingers.
export function gestures(stage,{cancel,zoom,pan,read,active}){
  const fingers=new Map()
  let prior
  function state(){
    const [a,b]=[...fingers.values()]
    const r=stage.getBoundingClientRect()
    return {x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,length:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size<2)return
    e.stopImmediatePropagation()
    cancel()
    for(const id of fingers.keys())stage.setPointerCapture(id)
    prior=state()
  },true)
  stage.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size<2||!prior)return
    e.stopImmediatePropagation()
    const next=state()
    zoom(next.length/prior.length,prior.x,prior.y)
    pan(next.x-prior.x,next.y-prior.y)
    prior=next
  },true)
  function release(e){
    if(fingers.delete(e.pointerId))prior=fingers.size<2?null:state()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,release,true)
  const tip=document.createElement('div')
  tip.id='peek';tip.hidden=true;tip.className='floating';tip.setAttribute('role','tooltip')
  stage.parentElement.append(tip)
  let timer,target
  function hide(){
    clearTimeout(timer);target=null;tip.hidden=true
  }
  function preview(element,x,y){
    if(!element||!element.isConnected||!active())return hide()
    const d=read(),id=element.dataset.id
    const node=d.model.nodes.find(n=>n.id===id),wire=d.model.edges.find(e=>e.id===id)
    const name=key=>d.model.nodes.find(n=>n.id===key)?.label
    if(!node&&!wire)return hide()
    const label=node?.label||name(wire.source)+' → '+name(wire.target)
    const category=node?[types[node.type],node.technology].filter(Boolean):[links[wire.type],wire.protocol]
    const note=(node?.notes||node?.detail||wire?.label||'').trim()
    const description=note.length>280?note.slice(0,279).trimEnd()+'…':note
    const incoming=d.model.edges.filter(e=>e.target===id).length,outgoing=d.model.edges.filter(e=>e.source===id).length
    const counts=node&&node.type!=='boundary'&&node.type!=='note'?incoming+' in · '+outgoing+' out':''
    tip.innerHTML=`<div>${icon(node?.type||'arrow',17)}${esc([...new Set(category)].filter(Boolean).join(' · '))}</div><b>${esc(label)}</b>`+
      (description?`<p>${esc(description)}</p>`:'')+`<small>${counts?counts+' · ':''}Select to explore</small>`
    const r=stage.getBoundingClientRect()
    tip.hidden=false
    const dx=x-r.left,dy=y-r.top
    tip.style.left=Math.max(9,dx+tip.offsetWidth+28<r.width?dx+21:dx-tip.offsetWidth-21)+'px'
    tip.style.top=Math.max(9,Math.min(r.height-tip.offsetHeight-9,dy-24))+'px'
  }
  stage.addEventListener('pointermove',e=>{
    if(e.buttons||e.pointerType!=='mouse'||!active())return hide()
    const found=e.target.closest('[data-id]')
    if(target===found)return
    hide()
    if(!found)return
    target=found
    timer=setTimeout(()=>preview(found,e.clientX,e.clientY),480)
  })
  for(const event of ['pointerleave','pointerdown','wheel','focusout'])stage.addEventListener(event,hide)
  stage.addEventListener('focusin',e=>{
    const found=e.target.closest('[data-id]')
    if(!found||!found.matches(':focus-visible'))return
    const r=found.getBoundingClientRect()
    timer=setTimeout(()=>preview(found,r.right,(r.top+r.bottom)/2),300)
  })
  window.addEventListener('blur',hide)
  return hide
}
