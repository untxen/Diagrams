import {W,H,types} from './model.js'
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;")
const paths={
  pointer:'M4 3l16 9-7 1-3 7z',hand:'M7 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v9q0 6-7 6-4 0-7-6l-2-4q0-3 4 0',
  undo:'M9 5 4 10l5 5M4 10h10q6 0 6 6v2',redo:'m15 5 5 5-5 5m5-5H10q-6 0-6 6v2',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',down:'m6 9 6 6 6-6',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',open:'M3 19V5h7l3 3h7v3M3 19l3-8h16l-3 8z',
  fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  layout:'M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3m-3 6v6h3',
  send:'M12 20V4m-7 7 7-7 7 7',stop:'M6 6h12v12H6z',
  spark:'m10 3 2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4zM19 2v5m-2.5-2.5h5M20 17v4m-2-2h4',
  plug:'M8 3v5m8-5v5M5 8h14v2a7 7 0 0 1-14 0zM12 17v4',
  arrow:'M4 19 20 4H9m11 0v11',text:'M4 7V4h16v3m-8-3v16m-4 0h8',step:'M4 5h16v14H4z',
  note:'M4 3h16v11l-7 7H4zM13 21v-7h7',copy:'M8 8h13v13H8zM15 5V3H3v12h2',
  bin:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
  check:'m4 12 5 5L20 6',menu:'M4 6h16M4 12h16M4 18h16',back:'M20 12H4l6-6m-6 6 6 6',
  store:'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  controller:'M3 4h18v16H3zM10 4v16m6-16v16M6 8h1m6 0h.1m5.4 0h.1M6 16h1m6 0h.1m5.4 0h.1',
  gateway:'M3 7h17l-5-5m5 5-5 5M21 17H4l5 5m-5-5 5-5',
  broker:'M9 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M1 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0m16 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 7v5l-6 4m6-4 6 4',
  scada:'M2 4h20v13H2zM8 21h8m-4-4v4M5 11h3l2-4 3 7 2-4h4',
  twin:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  service:'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1m-1 11h1',
  person:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21q0-7 8-7t8 7',
  client:'M3 4h18v16H3zM3 9h18M6 6.5h.2m3 0h.2',
  decision:'M12 2 22 12 12 22 2 12z',start:'M6 3v18l15-9z',end:'M4 4h16v16H4z',
  device:'M5 5h14v14H5zM9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4m14-6h4m-4 6h4',
  queue:'M3 8h4v8H3zm7 0h4v8h-4zm7 0h4v8h-4z',
  system:'M3 3h8v8H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  external:'M12 5H4v15h15v-8M12 12l9-9m-7 0h7v7',
  file:'M5 2h10l4 4v16H5zM14 2v6h5M9 12h6M9 16h5'
}
Object.assign(paths,{
  component:'M7 3h14v18H7v-4m0-4v-2m0-4V3M3 7h8v4H3zm0 6h8v4H3z',
  class:'M3 3h18v18H3zM3 9h18M3 15h18',
  interface:'M3 4v16m0-8h8m10 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  enum:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5'
})
export function lineIcon(name){
  return `<path d="${paths[name]||paths.step}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
}
export const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${lineIcon(name)}</svg>`
const color={controller:'#2962d9',gateway:'#008875',broker:'#7651d5',scada:'#2175b9',twin:'#c35a1d',store:'#b24f7e',note:'#a56504',person:'#127a74',decision:'#ca7123',end:'#087e61',queue:'#9063cc'}
Object.assign(color,{class:'#395fb7',component:'#0c7a86',interface:'#9349af',external:'#606c7c',system:'#4e45bd',device:'#41789b',client:'#2566ad',service:'#514dbe',step:'#55677e',start:'#078069'})
export const ink=(t,mono)=>mono?'#2c3542':color[t]||'#4654bc'
function wrap(s,max){
  const out=[]
  let t=s.trim()
  while(t.length>max){
    const space=t.lastIndexOf(' ',max), i=space>max/2?space:max
    out.push(t.slice(0,i)); t=t.slice(i).trim()
  }
  return [...out,t]
}
const details=n=>n.detail?wrap(n.detail,23):[]
const fitText=(s,size,width)=>{
  const estimate=[...s].reduce((w,ch)=>w+(/[il.,'!| ]/.test(ch)?.31:/[mwMW@]/.test(ch)?.94:/[A-Z0-9]/.test(ch)?.71:/[a-z]/.test(ch)?.58:1),0)*size
  return estimate>width?`textLength="${width}" lengthAdjust="spacingAndGlyphs"`:''
}
export const height=n=>H+Math.max(0,wrap(n.label,18).length-1)*19+details(n).length*16
export function geometry(d){
  const pos=new Map(d.view.placements.map(p=>[p.id,p]))
  const boxes=new Map(d.model.nodes.map(n=>[n.id,{...pos.get(n.id),w:W,h:height(n)}]))
  for(const n of d.model.nodes.filter(n=>n.type==='boundary')){
    const children=d.model.nodes.filter(m=>m.parent===n.id)
    if(children.length){
      const b=bounds(children.map(c=>boxes.get(c.id)),27)
      boxes.set(n.id,{...b,y:b.y-23,h:b.h+23})
    }
  }
  return boxes
}
export function bounds(boxes,pad=30){
  const b=[...boxes]
  if(!b.length)return {x:0,y:0,w:1,h:1}
  const x=Math.min(...b.map(n=>n.x))-pad,y=Math.min(...b.map(n=>n.y))-pad
  return {x,y,w:Math.max(...b.map(n=>n.x+n.w))+pad-x,h:Math.max(...b.map(n=>n.y+n.h))+pad-y}
}
function drawNode(n,p,selected,mono,edit){
  const c=ink(n.type,mono), outline=selected?'#6555e8':mono?'#8994a1':'#cbd5e1'
  const start=`<g transform="translate(${p.x} ${p.y})" ${edit?`data-id="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}"`:''}><title>${esc([n.label,n.detail,n.technology].filter(Boolean).join(' · '))}</title>`
  if(n.type==='boundary')return start+`<rect width="${p.w}" height="${p.h}" fill="#eef2fc" fill-opacity=".8" rx="14" stroke="${selected?outline:'#a1b0cc'}" stroke-dasharray="6 4"/><text x="15" y="26" font-size="15" font-weight="600" fill="#435579" ${fitText(n.label,15,p.w-30)}>${esc(n.label)}</text></g>`
  const lines=wrap(n.label,18), caption=n.technology||types[n.type]
  const subtitle=caption.length>21?caption.slice(0,20)+'…':caption
  return start+`
  <rect x="0" y="3" width="${p.w}" height="${p.h}" fill="#1e375c" opacity=".055" rx="14"/>
  <rect width="${p.w}" height="${p.h}" rx="14" fill="${n.type==='note'?'#fffae2':'white'}" stroke="${outline}" stroke-width="${selected?2.8:1.5}"/>
  <rect x="14" y="12" width="34" height="34" rx="10" fill="${c}" fill-opacity=".1"/>
  <g transform="translate(20 18) scale(.91)" color="${c}">${lineIcon(n.type)}</g>
  <text x="57" y="34" font-size="13" fill="${c}" font-weight="600" ${fitText(subtitle,13,113)}>${esc(subtitle)}</text>
  ${lines.map((l,i)=>`<text x="15" y="${74+19*i}" font-size="${l.length>15?15:17}" font-weight="bold" fill="#182339" ${fitText(l,17,154)}>${esc(l)}</text>`).join('')}
  ${details(n).map((l,i)=>`<text x="15" y="${93+(lines.length-1)*19+i*16}" font-size="12.5" fill="#4a5973" ${fitText(l,12.5,154)}>${esc(l)}</text>`).join('')}
  ${p.pinned?'<path d="M167 10v10" stroke="#667386" stroke-width="3"/>':''}
  ${edit&&selected&&n.type!=='note'?`<circle data-port="${n.id}" cx="${p.w}" cy="${p.h/2}" r="7" stroke="white" stroke-width="2" fill="#6555e8"/>`:''}</g>`
}
function wire(e,a,b,selected,edit,tb,offset){
  const dx=b.x-a.x,dy=b.y-a.y
  let path,x,y
  if((!tb&&Math.abs(dx)>a.w+5)||Math.abs(dy)<a.h+5){
    const x1=dx>0?a.x+a.w:a.x,x2=dx>0?b.x:b.x+b.w,y1=a.y+a.h/2,y2=b.y+b.h/2
    x=(x1+x2)/2;y=(y1+y2)/2+offset
    path=`M${x1} ${y1} C${x} ${y1+offset*1.333},${x} ${y2+offset*1.333},${x2} ${y2}`
  }else{
    const x1=a.x+a.w/2,x2=b.x+b.w/2,y1=dy>0?a.y+a.h:a.y,y2=dy>0?b.y:b.y+b.h
    x=(x1+x2)/2+offset;y=(y1+y2)/2
    path=`M${x1} ${y1} C${x1+offset*1.333} ${y},${x2+offset*1.333} ${y},${x2} ${y2}`
  }
  const label=[e.label,e.protocol.toLowerCase()===e.label.toLowerCase()?'':e.protocol].filter(Boolean).join(' · ')
  const gap=Math.abs(dx)-a.w
  const w=Math.min(gap>55?Math.max(52,gap-24):154,154,label.length*7.5+16)
  const chunks=wrap(label,Math.max(6,Math.floor((w-10)/6.7)))
  const rows=chunks.length>2?[chunks[0],chunks[1].slice(0,-1)+'…']:chunks,h=rows.length*15+9
  return `<g ${edit?`data-id="${e.id}" tabindex="0" role="button" aria-label="${esc(label||'Connection')}"`:''}>
    <title>${esc(label)}</title><path d="${path}" fill="none" stroke="${selected?'#6452df':'#8b9bb3'}" stroke-width="${selected?3:2}" marker-end="url(#tip)" ${e.type==='event'?'stroke-dasharray="6 4"':''}/>
    ${edit?`<path d="${path}" stroke="transparent" stroke-width="16" fill="none"/>`:''}
    ${label?`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="7" fill="white" stroke="${selected?'#6452df':'#d7deea'}"/>
    ${rows.map((row,i)=>`<text x="${x}" y="${y-h/2+16.5+15*i}" font-size="12.5" font-weight="600" fill="#475570" text-anchor="middle" ${fitText(row,12.5,w-10)}>${esc(row)}</text>`).join('')}`:''}</g>`
}
export function scene(d,selection=[],edit=false){
  const {nodes,edges}=d.model, boxes=geometry(d)
  const draw=n=>drawNode(n,boxes.get(n.id),selection.includes(n.id),d.view.theme==='mono',edit)
  const defs='<defs><marker id="tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0 L6 3 0 6Z" fill="#8396b1"/></marker></defs>'
  const wires=edges.map(e=>{
    const others=edges.filter(f=>f.source===e.source&&f.target===e.target)
    return wire(e,boxes.get(e.source),boxes.get(e.target),selection.includes(e.id),edit,d.view.direction==='TB',(others.indexOf(e)-(others.length-1)/2)*32)
  })
  return defs+nodes.filter(n=>n.type==='boundary').map(draw).join('')+wires.join('')+nodes.filter(n=>n.type!=='boundary').map(draw).join('')
}
export function vector(d){
  const {x,y,w,h}=bounds(geometry(d).values(),48)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="Arial,sans-serif"><title>${esc(d.model.title)}</title>${scene(d)}</svg>`
}
