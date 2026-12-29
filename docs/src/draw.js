import {elbow} from './routing.js?v=0.6.0'
export {height} from './model.js?v=0.6.0'
import {W,types,height,wrap,details} from './model.js?v=0.6.0'
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;")
const paths={
  pencil:'M4 16 16.8 3.2a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L8 20l-5 1zM14 6l4 4',
  brain:'M12 5a4 4 0 0 0-7.9 1A4.3 4.3 0 0 0 3 13.8 4.4 4.4 0 0 0 5 19a4 4 0 0 0 7 0V5a4 4 0 0 1 7.9 1A4.3 4.3 0 0 1 21 13.8 4.4 4.4 0 0 1 19 19a4 4 0 0 1-7 0M5 6q0 3 3 3M5 18q-1-3 2-4m12-8q0 3-3 3m3 9q1-3-2-4M8 11l4 2 4-2',
  compass:'M12 2a10 10 0 1 1-10 10A10 10 0 0 1 12 2zm4.8 5.2-3 6.6-6.6 3 3-6.6z',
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
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  hexagon:'M2 12 7 3h10l5 9-5 9H7z',ellipse:'M2 12a10 7 0 1 1 20 0 10 7 0 1 1-20 0',
  style:'M12 3a9 9 0 0 0 0 18h2q3 0 1-3t2-4h1q5 0 3-5-2-6-9-6M7 12h.2M10 8h.2M15 8h.2',
  play:'M5 4l15 8-15 8z',import:'M12 18V4m-5 5 5-5 5 5M4 16v5h16v-5',
  clock:'M4 12a8 8 0 1 1 2 5M4 7v5h5m3-5v5l3 2',
  star:'m12 2 3 6.6 7 .9-5.2 5 1.4 7-6.2-3.4-6.2 3.4 1.4-7-5.2-5 7-.9z',
  checkview:'M3 4h18v16H3zM7 10l2 2 4-5M7 16h10',
  more:'M5 12h.1M12 12h.1M19 12h.1',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  pin:'m10 4 10 10M13 7l-5 4-4 1 8 8 1-4 4-5M8 16l-5 5',
  bucket:'M12 2l8 4.5v9L12 20l-8-4.5v-9zM4 6.5l8 4.5 8-4.5M12 11v9M2 19l10 4 10-4',
  horizontal:'M2 7h5v10H2zM17 7h5v10h-5zM9 12h6m-3-3 3 3-3 3',
  vertical:'M7 2h10v5H7zM7 17h10v5H7zM12 9v6m-3-3 3 3 3-3',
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
const color={controller:'#2962d9',gateway:'#008875',broker:'#7651d5',scada:'#2175b9',twin:'#c35a1d',store:'#b24f7e',bucket:'#9a5908',note:'#a56504',person:'#127a74',decision:'#ca7123',end:'#087e61',queue:'#9063cc'}
Object.assign(color,{class:'#395fb7',component:'#0c7a86',interface:'#9349af',external:'#606c7c',system:'#4e45bd',device:'#41789b',client:'#2566ad',service:'#514dbe',step:'#55677e',start:'#078069'})
export const ink=(t,mono)=>mono?'#2c3542':color[t]||'#4654bc'
const fitText=(s,size,width)=>{
  const estimate=[...s].reduce((w,ch)=>w+(/[il.,'!| ]/.test(ch)?.31:/[mwMW@]/.test(ch)?.94:/[A-Z0-9]/.test(ch)?.71:/[a-z]/.test(ch)?.58:1),0)*size
  return estimate>width?`textLength="${width}" lengthAdjust="spacingAndGlyphs"`:''
}
export function shapeOutline(shape,w,h,attrs,vertical=false){
  if(shape==='hexagon'){
    const path=vertical?`M0 ${h/2} L${w/4} 0 L${3*w/4} 0 L${w} ${h/2} L${3*w/4} ${h} L${w/4} ${h}Z`:
      `M${w/2} 0 L${w} ${h/4} L${w} ${3*h/4} L${w/2} ${h} L0 ${3*h/4} L0 ${h/4}Z`
    return `<path d="${path}" ${attrs} stroke-linejoin="round"/>`
  }
  if(shape==='ellipse')return `<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2}" ry="${h/2}" ${attrs}/>`
  return `<rect width="${w}" height="${h}" rx="${shape==='pill'?Math.min(w,h)/2:shape==='rectangle'?3:14}" ${attrs}/>`
}

export function geometry(d){
  const pos=new Map(d.view.placements.map(p=>[p.id,p]))
  const boxes=new Map(d.model.nodes.map(n=>[n.id,{...pos.get(n.id),w:W,h:height(n),type:n.type}]))
  for(const n of d.model.nodes.filter(n=>n.type==='boundary')){
    const children=d.model.nodes.filter(m=>m.parent===n.id)
    if(children.length){
      const b=bounds(children.map(c=>boxes.get(c.id)),27)
      const shape=pos.get(n.id).shape,vertical=d.view.direction==='TB'
      const box={...b,y:b.y-23,h:b.h+23,id:n.id,type:n.type,shape}
      if(shape==='hexagon'||shape==='ellipse'||shape==='pill'){
        // Keep the domain and ports in the broad middle of the enclosing shape.
        const hex=shape==='hexagon',w=Math.ceil(b.w*(hex?(vertical?1.86:1.04):1.47))
        const h=Math.ceil(Math.max(b.h*(hex?(vertical?1.03:1.86):1.54),hex&&!vertical?w*.94:0))
        const headerW=Math.min(w*.42,Math.max(108,n.label.length*9+16))
        const headerY=hex&&!vertical?Math.max(36,h*(headerW/w+.05)/4+17):28
        const x=b.x-Math.round((w-b.w)/2),y=b.y-Math.round((h-b.h)/2)-14
        boxes.set(n.id,{...box,x,y,w,h,headerX:(w-headerW)/2,headerW,headerY,vertical})
        continue
      }
      // Leave space for connectors entering the top of a group.
      const blocked=[]
      for(const e of d.model.edges){
        const a=boxes.get(e.source),z=boxes.get(e.target)
        const [upper,lower]=a.y<z.y?[a,z]:[z,a]
        if(upper.y+upper.h>box.y+30||lower.y<box.y+30)continue
        if(d.view.direction==='LR'&&Math.abs(z.x-a.x)>W+5)continue
        const x=lower.x+W/2-box.x
        if(x>0&&x<box.w)blocked.push(x)
      }
      const stops=[0,...blocked.sort((a,b)=>a-b),box.w]
      const slots=stops.slice(1).map((right,i)=>({x:stops[i]+15,w:right-stops[i]-30}))
      const slot=slots.find(s=>s.w>=n.label.length*8.6)||slots.sort((a,b)=>b.w-a.w)[0]
      boxes.set(n.id,{...box,headerX:slot.x,headerW:Math.max(1,slot.w)})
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
export function silhouette(type,h,c,outline,sw=1.6){
  const stroke=`stroke="${outline}" stroke-width="${sw}" stroke-linejoin="round"`
  const tint=(opacity=.09)=>`fill="${c}" fill-opacity="${opacity}"`
  const rect=(x,y,w,height,r=0,paint='fill="white"')=>`<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="${r}" ${paint} ${stroke}/>`
  const path=(d,paint='fill="white"')=>`<path d="${d}" ${paint} ${stroke}/>`
  const line=d=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>`
  const bg=(d,o)=>path(d)+`<path d="${d}" ${tint(o)}/>`
  switch(type){
    case 'person':
      return `<circle cx="92" cy="17" r="16" fill="${c}" ${stroke}/>`+
        path('M55 60Q55 36 80 36Q92 43 104 36Q129 36 129 60Q92 67 55 60Z',`fill="${c}"`)+
        `<path d="M75 41Q92 51 109 41" fill="none" stroke="white" stroke-opacity=".55" stroke-width="2"/>`
    case 'store':
      return bg(`M1 14C1 -4 183 -4 183 14V${h-14}C183 ${h+4} 1 ${h+4} 1 ${h-14}Z`,.05)+
        `<ellipse cx="92" cy="14" rx="91" ry="13" fill="white" ${stroke}/><ellipse cx="92" cy="14" rx="91" ry="13" ${tint(.15)}/>`
    case 'gateway':
      return bg(`M24 0H160L184 ${h/2}L160 ${h}H24L0 ${h/2}Z`,.075)
    case 'decision':
      return bg(`M92 0L184 ${h/2}L92 ${h}L0 ${h/2}Z`,.11)
    case 'bucket':{
      const base=h-10
      const cubes=[69,92,115].map(x=>`<g transform="translate(${x} 3)">
        ${path('M0 0L10 5V17L0 22L-10 17V5Z')}
        <path d="M-10 5L0 10V22L-10 17Z" ${tint(.16)}/><path d="M10 5L0 10V22L10 17Z" ${tint(.45)}/>
        ${line('M-10 5L0 10L10 5M0 10V22')}</g>`).join('')
      return bg(`M0 24L12 13H172L184 24V${base}L172 ${h}H12L0 ${base}Z`,.045)+
        `<path d="M0 ${base}H184L172 ${h}H12Z" ${tint(.22)}/>`+line(`M0 ${base}H184`)+cubes
    }
    case 'start': case 'end':
      return rect(0,0,W,h,Math.min(47,h/2))+`<rect width="184" height="${h}" rx="47" ${tint(.09)}/>`
    case 'note':
      return path(`M0 0H157L184 27V${h}H0Z`,'fill="#fff8d5"')+path('M157 0V27H184Z','fill="#f7dc86"')
    case 'queue':
      return rect(16,0,168,h-14,10)+rect(8,7,168,h-14,10)+rect(0,14,168,h-14,10)+
        `<path d="M2 23L84 54L166 23" ${tint(.12)} stroke="${c}" stroke-opacity=".35" stroke-width="1.5"/>`
    case 'broker':
      return bg(`M16 0H168L184 16V${h-16}L168 ${h}H16L0 ${h-16}V16Z`,.065)
    case 'client':
      return rect(0,0,W,h,9)+`<path d="M0 20V9Q0 0 9 0H175Q184 0 184 9V20Z" ${tint(.13)}/>`+
        line('M0 20H184')+[12,22,32].map(x=>`<circle cx="${x}" cy="10" r="2.6" fill="${c}" opacity=".72"/>`).join('')
    case 'controller':
      return rect(0,0,W,h,6)+`<rect width="184" height="24" rx="5" fill="${c}"/><rect y="17" width="184" height="7" fill="${c}"/>`+
        [13,23,33].map(x=>`<circle cx="${x}" cy="12" r="2.8" fill="#e1fff6"/>`).join('')+
        `<path d="M140 8v8m7-8v8m7-8v8m7-8v8m7-8v8" stroke="white" opacity=".8" stroke-width="3"/>`+
        line(`M12 30V${h-8}M172 30V${h-8}`)
    case 'scada':
      return path(`M74 ${h-16}H110L116 ${h-3}H68Z`, `fill="${c}"`)+
        rect(0,0,W,h-15,9)+line(`M58 ${h-2}H126`)+
        `<path d="M65 19h12l6-8 9 16 6-12 5 4h16" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>`
    case 'twin':
      return bg(`M0 18L92 0L184 18V${h-17}L92 ${h}L0 ${h-17}Z`,.08)+
        `<path d="M0 18L92 0L184 18L92 34Z" ${tint(.17)}/>`+line(`M0 18L92 34L184 18M92 ${h-9}V${h}`)
    case 'component':
      return rect(10,0,W-10,h,7)+rect(0,18,21,14,2,'fill="#e1f4f3"')+rect(0,42,21,14,2,'fill="#e1f4f3"')
    case 'class': case 'interface': case 'enum':
      return rect(0,0,W,h,3)+`<rect width="184" height="27" ${tint(.12)}/>`+
        line(`M0 27H184M0 ${h-30}H184`)
    case 'external':
      return `<rect width="184" height="${h}" rx="17" fill="#f3f5f8" stroke="${outline}" stroke-width="${sw}" stroke-dasharray="6 4"/>`
    case 'system':
      return rect(0,0,W,h,15,`fill="${c}"`)
    case 'device':
      return rect(10,0,W-20,h,18)+rect(0,h/2-12,10,24,2)+rect(174,h/2-12,10,24,2)+
        line('M73 11H111')
    default:
      return rect(0,0,W,h,13)
  }
}
const technical={paper:'#ffffff',boundary:'#eef2fc',frame:'#a1b0cc',heading:'#435579',wire:'#8b9bb3',chip:'#ffffff',outline:'#d7deea',caption:'#475570',accent:'#6555e8',font:'Arial,sans-serif'}
export const palettes={
  technical,
  mono:{...technical,paper:'#ffffff',boundary:'#f4f4f4',frame:'#676767',heading:'#333333',wire:'#525252',caption:'#1a1a1a',outline:'#888888'},
  blueprint:{...technical,paper:'#102646',boundary:'#16365a',frame:'#4d8cb4',heading:'#d0edff',wire:'#78b5e0',chip:'#102646',outline:'#4d81a9',caption:'#dcf5ff',accent:'#ffcf69',font:'Consolas,monospace'},
  pastel:{...technical,paper:'#fffcf8',boundary:'#ece7f6',frame:'#b6a5d6',heading:'#524776',wire:'#7f7a94',chip:'#fffcf8',outline:'#e3dbed',caption:'#53495f'},
  sketch:{...technical,paper:'#fffdf4',boundary:'#f3ede0',frame:'#a69679',heading:'#685333',wire:'#746751',chip:'#fffdf4',outline:'#cdc3ad',caption:'#433c33',font:'Segoe Print,Comic Sans MS,cursive'}
}
const softFill=t=>({store:'#ffe6ec',bucket:'#ffeac4',person:'#d7f4ed',gateway:'#d7f4ed',queue:'#edddfb',decision:'#ffe7cb',client:'#deefff',start:'#ddf5df',end:'#ddf5df',component:'#def1ed'})[t]||'#e9e6ff'
function drawNode(n,p,selected,theme,edit){
  const palette=palettes[theme],blue=theme==='blueprint',mono=theme==='mono',sketch=theme==='sketch'
  const c=blue?({person:'#79e2d9',store:'#ffb8d5',bucket:'#ffcf93',queue:'#d5b9ff',system:'#28507a',decision:'#ffcf93'})[n.type]||'#8cd5ff':mono?'#313131':sketch?'#494033':ink(n.type)
  const outline=selected?palette.accent:blue&&n.type==='system'?'#9edcff':c
  const start=`<g transform="translate(${p.x} ${p.y})" ${edit?`data-id="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}"`:''}><title>${esc([n.label,n.detail,n.technology].filter(Boolean).join(' · '))}</title>`
  if(n.type==='boundary'){
    const special=p.shape==='hexagon',color=selected?outline:special?(blue?'#86dbff':mono||sketch?c:'#7666d3'):palette.frame
    const attrs=`fill="${palette.boundary}" fill-opacity=".92" stroke="${color}" stroke-width="${special?3:selected?2:1.3}" ${special?'':'stroke-dasharray="6 4"'}`
    const w=p.headerW??p.w-30,x=p.headerX??15,y=p.headerY??26
    return start+shapeOutline(p.shape,p.w,p.h,attrs,p.vertical)+`<text x="${p.headerY?x+w/2:x}" y="${y}" text-anchor="${p.headerY?'middle':'start'}" font-size="15" font-weight="600" fill="${palette.heading}" ${fitText(n.label,15,w)}>${esc(n.label)}</text></g>`
  }
  const lines=wrap(n.label,18),caption=n.technology||types[n.type]
  const subtitle=caption.length>21?caption.slice(0,20)+'…':caption
  const override=p.shape&&p.shape!=='auto'
  const dark=n.type==='system'&&!override, name=dark?'white':blue?'#f4fcff':mono?'#111111':sketch?'#362d29':'#17263d',sub=dark?'#ffffff':c,muted=blue||dark?'#e2eef7':mono?'#383838':'#495d76'
  const text=(s,x,y,size,color,width,weight=500,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${fitText(s,size,width)}>${esc(s)}</text>`
  const glyph=(x,y,color=c)=>`<g transform="translate(${x} ${y}) scale(.88)" color="${color}">${lineIcon(n.type)}</g>`
  const kind=n.type, h=p.h, extra=details(n)
  let paint=silhouette(kind,h,c,outline,selected?3.5:1.55)
  if(override)paint=shapeOutline(p.shape,p.w,p.h,`fill="white" stroke="${outline}" stroke-width="${selected?3:1.8}"`,true)
  if(theme!=='technical'){
    const fill=blue?'#173558':theme==='pastel'?softFill(kind):palette.paper
    paint=paint.replace(/fill="(?:white|#e1f4f3|#f3f5f8)"/g,`fill="${fill}"`)
    if(blue||mono)paint=paint.replace(/fill="#(?:fff8d5|f7dc86)"/g,`fill="${fill}"`)
    if(sketch){
      const offset=n.id.charCodeAt(0)%2?1.5:-1.5
      paint=`<g transform="translate(${offset} 1.8)" opacity=".42">${paint}</g>`+paint
    }
  }
  let baseline=64,center=92,width=154,anchor='middle',detailY
  const captionAt=(x,y,w=146)=>text(subtitle,x,y,13,sub,w,600)
  if(override){
    width=125
    const top=(h-((lines.length-1)*19+extra.length*16))/2
    baseline=top+13
    paint+=captionAt(92,top-11,105)
  }else switch(kind){
    case 'person':
      baseline=84
      if(n.technology&&n.technology!=='Person'){
        paint+=captionAt(92,baseline+18+(lines.length-1)*19)
        detailY=baseline+36+(lines.length-1)*19
      }
      break
    case 'store':case 'bucket':
      if(kind==='bucket')width=152
      baseline=54;paint+=captionAt(92,75+(lines.length-1)*19,143)
      detailY=94+(lines.length-1)*19
      break
    case 'class': case 'interface': case 'enum':
      paint+=text(kind==='interface'?'«'+subtitle+'»':subtitle,92,18,12.5,c,165,600)
      baseline=51
      detailY=84+(lines.length-1)*19
      if(!extra.length)paint+=text('—',92,84+(lines.length-1)*19,13,muted,150)
      break
    case 'decision':
      width=130;baseline=n.technology?64:57
      if(n.technology)paint+=captionAt(92,43,91)
      break
    case 'queue':
      center=84;width=145;baseline=67
      paint+=text(subtitle,84,38,12,c,109,600)
      break
    case 'controller':case 'client':
      paint+=captionAt(92,46,137);baseline=73;width=137
      break
    case 'scada':
      paint+=captionAt(92,44);baseline=66
      break
    case 'twin':
      paint+=captionAt(92,53);baseline=75
      break
    case 'gateway':case 'broker':case 'start':case 'end':case 'device':
      paint+=glyph(34,16)+captionAt(111,32,89)
      baseline=64;width=kind==='gateway'?135:144
      break
    case 'component':
      center=100;width=140
      paint+=captionAt(100,30,135);baseline=62
      break
    default:
      center=15;anchor='start';baseline=74
      paint+=`<rect x="14" y="12" width="34" height="34" rx="10" fill="${sub}" fill-opacity=".12"/>`+glyph(20,18,sub)+text(subtitle,57,34,13,sub,kind==='note'?94:113,600,'start')
  }
  paint+=lines.map((l,i)=>text(l,center,baseline+i*19,l.length>15?15:17,name,width,700,anchor)).join('')
  detailY??=baseline+19*lines.length
  paint+=extra.map((l,i)=>text(l,center,detailY+i*16,12.5,muted,kind==='decision'?108:width,400,anchor)).join('')
  if(p.pinned)paint+='<circle cx="166" cy="10" r="4" fill="#52627d" stroke="white"/>'
  if(edit&&n.notes)paint+=`<g data-info="${n.id}" transform="translate(181 4)" role="button" aria-label="Explore ${esc(n.label)}" tabindex="0"><title>Explore ${esc(n.label)}</title><circle r="11" fill="${blue?palette.paper:'#fff'}" stroke="${outline}" stroke-width="1.5"/><path d="M0 -1V5M0 -5v.1" stroke="${outline}" stroke-width="2.5" stroke-linecap="round"/></g>`
  if(edit&&selected){
    paint+=`<rect x="-5" y="-5" width="${p.w+10}" height="${p.h+10}" rx="12" fill="none" stroke="${palette.accent}" stroke-width="1.5" stroke-dasharray="4 4" pointer-events="none"/>`
    if(n.type!=='note')paint+=`<circle data-port="${n.id}" cx="${p.w}" cy="${p.h/2}" r="7" stroke="white" stroke-width="2" fill="${palette.accent}"/>`
  }
  return start+paint+'</g>'
}
function side(box,right){
  if(box.shape&&box.shape!=='auto')return box.x+(right?box.w:0)
  if(box.type==='person')return box.x+(right?127:57)
  if(box.type==='component'&&!right)return box.x+10
  if(box.type==='queue'&&right)return box.x+168
  return box.x+(right?box.w:0)
}
function wire(e,a,b,selected,edit,tb,offset,routing,palette,marker,boxes,used){
  const dx=b.x-a.x,dy=b.y-a.y
  let path,x,y,ends
  if((!tb&&Math.abs(dx)>a.w+5)||Math.abs(dy)<a.h+5){
    const x1=side(a,dx>0),x2=side(b,dx<=0),y1=a.y+(a.type==='person'?50:a.h/2),y2=b.y+(b.type==='person'?50:b.h/2)
    x=(a.x+b.x+a.w)/2;y=(y1+y2)/2+offset
    const control=(8*x-x1-x2)/6
    path=`M${x1} ${y1} C${control} ${y1+offset*1.333},${control} ${y2+offset*1.333},${x2} ${y2}`
    if(routing==='orthogonal')ends=[[x1,y1],[x2,y2],true]
    if(routing==='straight')path=`M${x1} ${y1} L${x} ${y} L${x2} ${y2}`
  }else{
    const x1=a.x+a.w/2,x2=b.x+b.w/2,y1=dy>0?a.y+a.h:a.y,y2=dy>0?b.y:b.y+b.h
    x=(x1+x2)/2+offset;y=(y1+y2)/2
    path=`M${x1} ${y1} C${x1+offset*1.333} ${y},${x2+offset*1.333} ${y},${x2} ${y2}`
    if(routing==='orthogonal')ends=[[x1,y1],[x2,y2],false]
    if(routing==='straight')path=`M${x1} ${y1} L${x} ${y} L${x2} ${y2}`
  }
  const label=[e.label,e.protocol.toLowerCase()===e.label.toLowerCase()?'':e.protocol].filter(Boolean).join(' · ')
  const gap=Math.abs(dx)-a.w
  const w=Math.min(gap>55?Math.max(52,gap-24):154,154,label.length*7.5+16)
  const chunks=wrap(label,Math.max(6,Math.floor((w-10)/6.7)))
  const rows=chunks.length>2?[chunks[0],chunks[1].slice(0,-1)+'…']:chunks,h=rows.length*15+9
  if(ends){
    const avoid=boxes.filter(p=>p.id!==e.source&&p.id!==e.target)
    const result=elbow(...ends,offset,avoid,used,label?w:0,label?h:0)
    path=result.path;x=result.x;y=result.y
    if(label)used.push({x:x-w/2,y:y-h/2,w,h})
  }
  return `<g ${edit?`data-id="${e.id}" tabindex="0" role="button" aria-label="${esc(label||'Connection')}"`:''}>
    <title>${esc(label)}</title><path d="${path}" fill="none" stroke="${selected?palette.accent:palette.wire}" stroke-width="${selected?3:2}" marker-end="url(#${marker})" ${e.type==='event'?'stroke-dasharray="6 4"':''}/>
    ${edit?`<path d="${path}" stroke="transparent" stroke-width="16" fill="none"/>`:''}
    ${label?`<rect data-caption="" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="7" fill="${palette.chip}" stroke="${selected?palette.accent:palette.outline}"/>
    ${rows.map((row,i)=>`<text x="${x}" y="${y-h/2+16.5+15*i}" font-size="12.5" font-weight="600" fill="${palette.caption}" text-anchor="middle" ${fitText(row,12.5,w-10)}>${esc(row)}</text>`).join('')}`:''}</g>`
}
export function scene(d,selection=[],edit=false,marker='tip'){
  const palette=palettes[d.view.theme]
  const {nodes,edges}=d.model, boxes=geometry(d)
  const draw=n=>drawNode(n,boxes.get(n.id),selection.includes(n.id),d.view.theme,edit)
  const defs=`<defs><marker id="${marker}" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0 L6 3 0 6Z" fill="${palette.wire}"/></marker></defs>`
  const obstacles=[...boxes.values()].map(b=>b.type==='boundary'?{x:b.x+(b.headerX||15),y:b.y+(b.headerY||26)-17,w:b.headerW||100,h:22,id:b.id}:b)
  const used=obstacles.slice()
  const wires=edges.map(e=>{
    const others=edges.filter(f=>f.source===e.source&&f.target===e.target||f.source===e.target&&f.target===e.source)
    return wire(e,boxes.get(e.source),boxes.get(e.target),selection.includes(e.id),edit,d.view.direction==='TB',(others.indexOf(e)-(others.length-1)/2)*48,d.view.routing,palette,marker,obstacles,used)
  })
  return defs+'<g font-family="'+palette.font+'">'+nodes.filter(n=>n.type==='boundary').map(draw).join('')+wires.join('')+nodes.filter(n=>n.type!=='boundary').map(draw).join('')+'</g>'
}
export function vector(d,{box,transparent=false,marker='tip'}={}){
  const parallel=new Map()
  for(const e of d.model.edges){
    const pair=[e.source,e.target].sort().join(':')
    parallel.set(pair,(parallel.get(pair)||0)+1)
  }
  const pad=Math.max(d.view.routing==='orthogonal'?110:48,Math.max(1,...parallel.values())*24+18)
  const {x,y,w,h}=box||bounds(geometry(d).values(),pad)
  const paper=palettes[d.view.theme].paper
  const bg=transparent?'':`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${paper}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="${x} ${y} ${w} ${h}" font-family="Arial,sans-serif"><title>${esc(d.model.title)}</title>${bg}${scene(d,[],false,marker)}</svg>`
}
