import {check,empty,node,edge,layout} from './model.js?v=0.5.0'
import {icon,esc} from './draw.js?v=0.5.0'
import {saveBlob} from './transfer.js?v=0.5.0'

// Same records, partitions and starting query as the vector-db and ivf templates.
const points=[[0,0],[1,2],[3,3],[5,1],[6,5],[8,3]].map(([x,y],i)=>({id:'ABCDEF'[i],x,y,list:i<3?'left':'right'}))
const centers={left:[4/3,5/3],right:[19/3,3]}
const metrics={squared:'Squared L2',euclidean:'Euclidean',cosine:'Cosine similarity',dot:'Dot product'}
const scopes={all:'All six vectors',ivf:'IVF · nearest list',left:'A–C only',right:'D–F only'}
const explanation={
  squared:'Add the squared differences along X and Y. Smaller scores rank first. Taking the square root gives ordinary Euclidean distance.',
  euclidean:'Measure straight-line distance from Q. Smaller distances rank first. Squaring every distance preserves the ranking.',
  cosine:'Divide the dot product by both vector lengths. Higher scores mean a closer direction. A has zero length, so its cosine is undefined.',
  dot:'Multiply matching coordinates and add them. Higher scores rank first. Long vectors can beat nearby points when they line up with Q.'
}
const fmt=n=>n===null?'—':String(+n.toFixed(3))
const ids=rows=>rows.map(r=>r.id).join(', ')
const scoreText=r=>r.value===null?'no cosine score':fmt(r.value)
const coords=({x,y})=>`(${x}, ${y})`

export function vectorSearch({x=4,y=3,k=2,metric='squared',scope='all'}={}){
  check(Number.isFinite(x)&&x>=0&&x<=8&&Number.isFinite(y)&&y>=0&&y<=6,'Use X from 0 to 8 and Y from 0 to 6.')
  check(Number.isInteger(k)&&k>=1&&k<=6&&typeof metric==='string'&&typeof scope==='string'&&
    Object.hasOwn(metrics,metric)&&Object.hasOwn(scopes,scope),'Check the search settings.')
  const dist2=(a,b)=>(a-x)**2+(b-y)**2
  // IVF-Flat here always probes by L2, then ranks the stored vectors using the selected metric.
  const list=scope==='ivf'?(dist2(...centers.left)<=dist2(...centers.right)?'left':'right'):scope
  const nearest=metric==='squared'||metric==='euclidean'
  const records=points.map(p=>{
    const distance=Math.hypot(x-p.x,y-p.y),dot=x*p.x+y*p.y,denom=Math.hypot(x,y)*Math.hypot(p.x,p.y)
    const value={squared:dist2(p.x,p.y),euclidean:distance,dot,cosine:denom?Math.min(1,Math.max(-1,dot/denom)):null}[metric]
    return {...p,distance,value,eligible:list==='all'||p.list===list}
  })
  // Keep the original precision while sorting. Break ties in the original A–F order.
  const sorted=records.filter(r=>r.value!==null).sort((a,b)=>{
    const diff=(a.value-b.value)*(nearest?1:-1)
    return Math.abs(diff)<1e-12?0:diff
  })
  const exact=sorted.slice(0,k),ranked=sorted.filter(r=>r.eligible),hits=ranked.slice(0,k)
  const missed=exact.filter(r=>!hits.includes(r))
  return {x,y,k,metric,scope,list,records,ranked,hits,missed,exact}
}

function report(s){
  if(!s.hits.length)return 'Q has zero length. Move Q away from the origin or select another metric.'
  const shortage=s.hits.length<s.k?` Only ${s.hits.length} vectors scored.`:''
  if(s.scope!=='ivf')return `Top ${s.hits.length} by ${metrics[s.metric].toLowerCase()} · ${ids(s.hits)}.`+shortage
  const found=s.exact.length-s.missed.length
  return `IVF chose the ${s.list} list by L2. ${s.missed.length?'Missed '+ids(s.missed)+'. ':''}Recall@${s.k} = ${found}/${s.exact.length}.`+shortage
}

export function vectorSnapshot(s){
  check(s.hits.length,'A zero query has no cosine similarity.')
  const metric=metrics[s.metric],d=empty(`Vector search · ${metric} · Q ${coords(s)}`)
  const add=(id,type,label,technology,detail,notes)=>d.model.nodes.push({...node(type,label,id),technology,detail,notes})
  const wire=(a,b,label)=>d.model.edges.push(edge(a,b,label))
  add('query','client','Query vector','2 dimensions','Q = '+coords(s),
    'This example uses six hand-picked vectors. Real queries and records must come from compatible embedding models. These coordinates are a snapshot of the lab.')
  add('scope','gateway',s.scope==='ivf'?'Choose IVF list':'Candidate filter',scopes[s.scope],`Request k = ${s.k}`,
    s.scope==='ivf'?'Select one of two lists by Euclidean distance to its centroid. The left mean is (4/3, 5/3) and the right mean is (19/3, 3). '+report(s):
      'Apply the chosen scope before ranking. A filter may exclude records that would otherwise be among the closest.')
  wire('query','scope','Search')
  for(const key of ['left','right']){
    const rows=s.records.filter(r=>r.list===key&&r.eligible)
    if(!rows.length)continue
    add(key,'store',key==='left'?'Left list':'Right list','Vector records',ids(rows),
      rows.map(r=>`${r.id} ${coords(r)} · ${metric} = ${scoreText(r)} · Euclidean distance = ${fmt(r.distance)}`).join('\n'))
    wire('scope',key,'Scan')
    wire(key,'rank',ids(rows))
  }
  add('rank','component','Rank candidates',metric,`Return ${s.hits.length} of ${s.ranked.length}`,
    [explanation[s.metric],report(s),'Scores are displayed to three decimal places. Ties use record ID.'].join('\n'))
  for(const [index,r] of s.hits.entries()){
    const id='match-'+r.id.toLowerCase()
    add(id,'class',`${index+1} · Vector ${r.id}`,coords(r),`${metric} = ${fmt(r.value)}`,
      `For query ${coords(s)} and record ${r.id} ${coords(r)}, the ${metric.toLowerCase()} is ${r.value}. Euclidean distance is ${r.distance}.`)
    wire('rank',id,'Rank '+(index+1))
  }
  return layout(d)
}

// One coordinate unit spans 50 px on both axes. Shade the score cutoff, even
// when the metric is angular (a sector) or based on projection (a half-plane).
const X=x=>54+50*x,Y=y=>341-50*y
function cutoff({x,y,metric,hits}){
  const last=hits.at(-1)
  if(!last)return ''
  if(metric==='squared'||metric==='euclidean')return `<circle cx="${x}" cy="${y}" r="${last.distance}"/>`
  const angle=Math.atan2(y,x)*180/Math.PI
  if(metric==='dot'){
    const length=Math.hypot(x,y)
    return `<rect transform="rotate(${angle})" x="${length?last.value/length:-16}" y="-16" width="32" height="32"/>`
  }
  const delta=Math.acos(last.value),a=16*Math.cos(delta),b=16*Math.sin(delta)
  return `<path transform="rotate(${angle})" d="M0 0 L${a} ${-b} A16 16 0 0 1 ${a} ${b}Z"/>`
}
const purple='#604be3',teal='#007c70',ink='#21304f'
function plot(s){
  const qx=X(s.x),qy=Y(s.y)
  const [dx,dy]=[[25,-14],[-25,-14],[25,24],[-25,24]].find(([a,b])=>
    s.records.every(r=>Math.hypot(qx+a-X(r.x),qy+b-5-Y(r.y))>23))
  const marks=Array.from({length:9},(_,i)=>`<path d="M${X(i)} 41V341" stroke="#dbe1ef"/><text x="${X(i)}" y="376">${i}</text>`+
    (i>6?'':`<path d="M54 ${Y(i)}H454" stroke="#dbe1ef"/><text x="20" y="${Y(i)+5}">${i}</text>`)).join('')
  const dots=s.records.map(r=>{
    const hit=s.hits.includes(r),skipped=!r.eligible||r.value===null
    const color=hit?purple:skipped?'#647087':'#425471'
    return `<g transform="translate(${X(r.x)} ${Y(r.y)})">
      <title>${r.id} ${coords(r)} · ${!r.eligible?'Excluded':scoreText(r)}</title>
      <circle r="13" fill="${hit?purple:'white'}" stroke="${color}" stroke-width="2"${skipped?' stroke-dasharray="3 3"':''}/>
      <text y="5" font-weight="700" fill="${hit?'white':color}">${r.id}</text></g>`
  }).join('')
  const probe=s.scope==='ivf'?Object.entries(centers).map(([name,[x,y]])=>
    `<rect x="${X(x)-5}" y="${Y(y)-5}" width="10" height="10" fill="${name===s.list?ink:'white'}" stroke="${ink}" stroke-width="2"><title>${name} centroid (${fmt(x)}, ${fmt(y)})</title></rect>`).join(''):''
  const lines=s.hits.map(r=>{
    const start=['cosine','dot'].includes(s.metric)?'54 341':qx+' '+qy
    return `<path d="M${start} L${X(r.x)} ${Y(r.y)}" stroke="${purple}" stroke-dasharray="4 4" stroke-width="1.8"/>`
  }).join('')
  return `<g font-family="Arial, sans-serif" font-size="15" text-anchor="middle" fill="#465575">
    <rect width="508" height="394" rx="12" fill="#fafbff"/>
    <defs><clipPath id="vectorGrid"><rect x="30" y="17" width="448" height="348" rx="9"/></clipPath></defs>
    ${marks}<text x="489" y="346">X</text><text x="54" y="18">Y</text>
    <g clip-path="url(#vectorGrid)"><g transform="translate(54 341) scale(50 -50)" fill="${purple}" fill-opacity=".09" stroke="${purple}" stroke-width=".025">${cutoff(s)}</g></g>
    ${lines}
    <path d="M54 341L${qx} ${qy}" stroke="${teal}" stroke-width="2.5"/>
    ${probe}${dots}
    <circle cx="${qx}" cy="${qy}" r="19" fill="none" stroke="${teal}" stroke-width="3"/>
    <text x="${qx+dx}" y="${qy+dy}" font-size="17" font-weight="700" fill="${teal}" stroke="white" stroke-width="3" paint-order="stroke">Q</text>
  </g>`
}

export function vectorSVG(s){
  const rows=s.ranked.map((r,i)=>{
    const hit=i<s.k
    return `<g transform="translate(535 ${142+36*i})" fill="${hit?purple:ink}" font-weight="${hit?700:400}">
      <text>${i+1} · ${r.id} ${coords(r)}</text><text x="173" text-anchor="end">${scoreText(r)}</text><text x="258" text-anchor="end">${fmt(r.distance)}</text></g>`
  }).join('')
  const title=`Vector search · ${metrics[s.metric]} · Q ${coords(s)}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="514" viewBox="0 0 840 514" font-family="Arial, sans-serif" font-size="15" fill="${ink}">
    <title>${esc(title)}</title><rect width="840" height="514" fill="white"/>
    <text x="24" y="38" font-weight="700" font-size="21">${esc(title)}</text>
    <g transform="translate(10 60)">${plot(s)}</g>
    <text x="535" y="78" font-weight="700">${esc(scopes[s.scope])} · k = ${s.k}</text>
    <g fill="#586685"><text x="535" y="111">Record</text><text x="708" y="111" text-anchor="end">Score</text><text x="793" y="111" text-anchor="end">L2</text></g>
    ${rows}
    <text x="535" y="385" fill="${teal}">Green ring · query vector</text>
    <text x="535" y="411" fill="${purple}">Purple · retrieved vectors</text>
    ${s.scope==='ivf'?'<text x="535" y="437">Squares · list centroids</text>':''}
    <text x="24" y="485">${esc(report(s))}</text>
  </svg>`
}

const choices=options=>Object.entries(options).map(([v,name])=>`<option value="${v}">${name}</option>`).join('')
export function vectorLab({show,dialog,content,importDoc,open,toast}){
  show('Vector search lab',`<div class="vl-shell">
    <p>Move Q across the grid or edit its coordinates. These six vectors are hand-picked for a 2D example. Real embeddings often have hundreds of dimensions.</p>
    <div class="vl-controls">
      <label>Query X<input id="vlX" type="number" step="0.1" min="0" max="8" value="4" required></label>
      <label>Query Y<input id="vlY" type="number" step="0.1" min="0" max="6" value="3" required></label>
      <label>Metric<select id="vlMetric">${choices(metrics)}</select></label>
      <label>Search scope<select id="vlScope">${choices(scopes)}</select></label>
      <label>Top k<select id="vlK">${[1,2,3,4,5,6].map(n=>`<option${n===2?' selected':''}>${n}</option>`).join('')}</select></label>
      <button id="vlReset" class="border">Reset</button>
    </div>
    <div class="vl-main">
      <div class="vl-map">
        <svg id="vlPlot" viewBox="0 0 508 394" role="img" aria-label="Vector search coordinates"></svg>
        <div class="vl-key"><span>Query</span><span>Top k</span><span id="vlCenter" hidden>Centroids</span></div>
      </div>
      <div class="vl-ranks">
        <strong id="vlReport" role="status"></strong>
        <table aria-label="Vector search results"><thead><tr><th>Rank</th><th>Vector</th><th id="vlValue">Score</th><th id="vlDist">Distance</th></tr></thead><tbody id="vlRows"></tbody></table>
        <div class="vl-note" id="vlNotes"></div>
        <div class="vl-hint" id="vlHint"></div>
      </div>
    </div>
    <div class="vl-footer">
      <small>Shading shows scores at least as good as the last match. Ties use ID order.</small>
      <button id="vlSave" class="border">${icon('export',16)} Save SVG</button>
      <button id="vlOpen" class="primary">${icon('layout',16)} Open on canvas</button>
    </div>
  </div>`)
  dialog.classList.add('vector-lab-dialog')
  const $=name=>content.querySelector('#vl'+name)
  const svg=$('Plot'),x=$('X'),y=$('Y'),metric=$('Metric'),scope=$('Scope'),k=$('K')
  let state
  function refresh(){
    if(!x.validity.valid||!y.validity.valid){
      $('Report').textContent='Use X from 0 to 8 and Y from 0 to 6, with up to one decimal place.'
      $('Save').disabled=$('Open').disabled=true
      return
    }
    const s=state=vectorSearch({x:x.valueAsNumber,y:y.valueAsNumber,k:Number(k.value),metric:metric.value,scope:scope.value})
    const euclidean=s.metric==='euclidean'
    svg.innerHTML=plot(s)
    svg.setAttribute('aria-label',`Query ${coords(s)}. ${report(s)}`)
    $('Report').textContent=report(s)
    $('Center').hidden=s.scope!=='ivf'
    $('Value').textContent=euclidean?'Distance':'Score'
    $('Dist').hidden=euclidean
    $('Rows').innerHTML=s.ranked.map((r,i)=>`<tr class="${i<s.k?'vl-hit':''}">
      <td>${i+1}</td><th scope="row">${r.id} <span>${coords(r)}</span></th><td title="${r.value}">${scoreText(r)}</td>
      ${euclidean?'':`<td title="${r.distance}">${fmt(r.distance)}</td>`}
    </tr>`).join('')
    $('Notes').textContent=explanation[s.metric]
    $('Hint').textContent=s.scope==='ivf'?`One probe scans ${s.list==='left'?'A–C':'D–F'}. Full search returns ${ids(s.exact)||'no results'}. Dashed circles mark unranked records.`:
      'IVF groups vectors around centroids. Try searching the nearest list to see which neighbors it misses.'
    $('Save').disabled=$('Open').disabled=!s.hits.length
  }
  for(const field of [x,y,metric,scope,k])field.oninput=refresh
  function place(e){
    const ctm=svg.getScreenCTM()
    if(!ctm)return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(ctm.inverse())
    x.value=Math.max(0,Math.min(8,Math.round((p.x-X(0))/5)/10))
    y.value=Math.max(0,Math.min(6,Math.round((Y(0)-p.y)/5)/10))
    refresh()
  }
  svg.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    svg.setPointerCapture(e.pointerId)
    place(e)
  }
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))place(e)}
  $('Reset').onclick=()=>{
    x.value=4;y.value=3;k.value=2;scope.value='all';metric.value='squared'
    refresh()
  }
  $('Save').onclick=()=>saveBlob(new Blob([vectorSVG(state)],{type:'image/svg+xml'}),'Vector search','svg')
  $('Open').onclick=()=>{
    try{
      const load=importDoc||open
      load(vectorSnapshot(state))
      dialog.close()
      toast?.('Opened an editable search snapshot.')
    }catch(error){$('Report').textContent=error.message}
  }
  refresh()
}
