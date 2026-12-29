import {bounds,geometry,ink} from './draw.js?v=0.4.0'

// The viewport is independent of the graph. Panning only moves one rectangle.
export function navigatorMap(root,button,storage,center){
  let enabled=storage.read('map')==='true',doc,viewport,drag
  function redraw(d){
    if(d===doc)return
    doc=d
    const boxes=geometry(d)
    const b=bounds(boxes.values(),96)
    root.setAttribute('viewBox',`${b.x} ${b.y} ${b.w} ${b.h}`)
    const regions=[],nodes=[],wires=[]
    for(const n of boxes.values()){
      const rect=`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="14"`
      if(n.type==='boundary')regions.push(rect+' fill="#e1e5f7"/>')
      else nodes.push(rect+` fill="${ink(n.type)}" opacity=".8"/>`)
    }
    for(const e of d.model.edges){
      const a=boxes.get(e.source),z=boxes.get(e.target)
      wires.push(`<path d="M${a.x+a.w/2} ${a.y+a.h/2} L${z.x+z.w/2} ${z.y+z.h/2}" stroke="#9ca9bf" stroke-width="1" vector-effect="non-scaling-stroke"/>`)
    }
    root.innerHTML=regions.join('')+wires.join('')+nodes.join('')+'<rect fill="#7758fa" fill-opacity=".09" stroke="#5844d5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>'
    viewport=root.lastElementChild
  }
  function update(d,view,w,h){
    root.parentElement.hidden=!enabled||!d.model.nodes.length
    button.setAttribute('aria-pressed',String(enabled))
    if(root.parentElement.hidden)return
    redraw(d)
    for(const [key,value] of Object.entries({x:-view.x,y:-view.y,width:w,height:h}))viewport.setAttribute(key,value/view.k)
  }
  function move(e){
    if(drag!==e.pointerId)return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
    center(p.x,p.y)
  }
  root.onpointerdown=e=>{drag=e.pointerId;root.setPointerCapture(drag);move(e)}
  root.onpointermove=move
  root.onlostpointercapture=()=>{drag=undefined}
  function toggle(){enabled=!enabled;storage.set('map',String(enabled))}
  return {toggle,update}
}
