import {check,empty,node,edge,layout,uid,validate} from './model.js?v=0.6.0'
import {icon,esc} from './draw.js?v=0.6.0'
import {saveBlob} from './transfer.js?v=0.6.0'

const units=42
const plans={R12:'R12 · Dual network',R28:'R28 · Inference',custom:'Custom · Empty start'}
const kinds={
  switch:['Network switch','#164e8f','gateway'],
  compute:['Compute server','#316150','service'],
  gpu:['GPU server','#5540ab','device'],
  storage:['Storage','#116775','store'],
  gateway:['Gateway','#7b488f','gateway'],
  device:['Other device','#4b5c77','device'],
  reserve:['Reserved space','#76562c',null]
}
const top=d=>d.u+d.size-1
const location=d=>'U'+d.u+(d.size>1?'–'+top(d):'')
const device=(id,name,kind,u,size,links=[])=>({id,name,kind,u,size,links})
const fitsRack=(u,size)=>Number.isInteger(u)&&Number.isInteger(size)&&size>=1&&u>=1&&u+size-1<=units

// U is the lowest occupied unit. Slots set aside for future expansion in
// the architecture examples start as available space in the planner.
export function rackPlan(rack='R12'){
  const devices=rack==='R12'?[
    device('tora','ToR switch A','switch',42,1),
    device('torb','ToR switch B','switch',41,1),
    device('mgmt','Management switch','switch',40,1,['compute']),
    device('compute','Compute server','compute',38,2,['tora','torb']),
    device('storage','Storage server','storage',36,2,['tora','torb']),
    device('shelf','Disk enclosure','storage',32,4,['storage'])
  ]:rack==='R28'?[
    device('tor','Front-end switch','switch',42,1,['api']),
    device('mgmt','Management','reserve',41,1),
    device('api','Inference gateway','gateway',39,2,['a','b']),
    device('a','GPU server A','gpu',31,8),
    device('b','GPU server B','gpu',23,8),
    device('cache','Model cache','storage',21,2,['a','b'])
  ]:[]
  return readPlan({format:'diagrams.rack/v1',rack,devices})
}

// Rebuild a canonical plan from known fields for both JSON and local storage.
export function readPlan(data){
  check(data?.format==='diagrams.rack/v1'&&Object.hasOwn(plans,data.rack)&&typeof data.rack==='string'&&
    Array.isArray(data.devices)&&data.devices.length<=units,'Choose a 42U rack plan exported by this planner.')
  const ids=new Map(),slots=new Map()
  const devices=data.devices.map(row=>{
    const {id,name,kind,u,size,links}=row||{}
    check(typeof id==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(id)&&!ids.has(id),'Invalid or duplicate device ID.')
    check(typeof name==='string'&&name.trim()&&name.length<=32&&!/[\x00-\x1f\ud800-\udfff\ufffe\uffff]/u.test(name),'Enter a name of up to 32 characters.')
    check(typeof kind==='string'&&Object.hasOwn(kinds,kind),'Choose an equipment type.')
    check(fitsRack(u,size),'Use whole units between U1 and U42.')
    check(Array.isArray(links)&&links.length<units&&new Set(links).size===links.length,'Invalid traffic links.')
    for(let i=u;i<u+size;i++){
      check(!slots.has(i),'U'+i+' overlaps '+slots.get(i)+'. Choose a free span.')
      slots.set(i,name)
    }
    ids.set(id,kind)
    return device(id,name.trim(),kind,u,size,[...links])
  })
  let count=0
  for(const d of devices){
    check(d.links.every(id=>id!==d.id&&ids.has(id)&&d.kind!=='reserve'&&ids.get(id)!=='reserve'),'Traffic links must join two different devices.')
    count+=d.links.length
  }
  check(count<=400,'The device map supports up to 400 traffic links.')
  devices.sort((a,b)=>b.u-a.u)
  return {format:data.format,rack:data.rack,devices}
}

export function rackStats({devices}){
  let used=0,held=0,next=units
  const gaps=[]
  for(const d of devices){
    if(d.kind==='reserve')held+=d.size
    else used+=d.size
    if(top(d)<next)gaps.push({u:top(d)+1,size:next-top(d)})
    next=d.u-1
  }
  if(next)gaps.push({u:1,size:next})
  return {used,held,free:units-used-held,largest:Math.max(0,...gaps.map(g=>g.size)),gaps}
}

// A null replacement removes a device. Reservations cannot be endpoints.
export function changeDevice(plan,id,replacement){
  const keep=plan.devices.filter(d=>d.id!==id)
  const unlink=!replacement||replacement.kind==='reserve'
  const devices=unlink?keep.map(d=>({...d,links:d.links.filter(k=>k!==id)})):keep
  if(replacement)devices.push(unlink?{...replacement,links:[]}:replacement)
  return readPlan({...plan,devices})
}

const rackName=rack=>rack==='custom'?'Custom rack':'Rack '+rack
export function deviceMap(plan){
  const {rack,devices}=readPlan(plan)
  const doc=empty(rackName(rack)+' · Equipment map')
  for(const d of devices){
    if(d.kind==='reserve')continue
    const [role,,type]=kinds[d.kind]
    doc.model.nodes.push({...node(type,d.name,d.id),technology:location(d)+' · '+d.size+'U',detail:role,
      notes:`${rackName(rack)} · ${role} at ${location(d)}. Arrows trace example traffic. Physical links can carry data in both directions. This map is an independent copy of the rack plan.`})
    for(const peer of d.links)doc.model.edges.push(edge(d.id,peer,'Sends traffic'))
  }
  check(doc.model.nodes.length,'Add a device to create an equipment map.')
  if(doc.model.edges.length)return layout(doc)
  const cols=Math.ceil(Math.sqrt(doc.model.nodes.length))
  doc.view.placements=doc.model.nodes.map(({id},i)=>({id,x:(i%cols)*240,y:Math.floor(i/cols)*210,pinned:false}))
  return validate(doc)
}

const pitch=20,offset=44
const yAt=u=>offset+(units-u)*pitch
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')

function faceplate(d,selected,interactive){
  const h=d.size*pitch,mid=h/2
  const [role,fill]=kinds[d.kind],held=d.kind==='reserve'
  const lamps=d.kind==='switch'?repeat(10,i=>`<rect x="${318+i*10}" y="7" width="7" height="6" rx="1" fill="${i%4?'#0c213e':'#8de4c8'}"/>`):
    d.kind==='gpu'?repeat(4,i=>`<circle cx="${327+i*25}" cy="${mid}" r="8" fill="#372580" stroke="#cbc5ff"/><circle cx="${327+i*25}" cy="${mid}" r="3" fill="#afa5ff"/>`):
    held?`<text x="322" y="${mid+4}" fill="#ffefc6" font-size="13" font-weight="600">RESERVED</text>`:
    repeat(d.kind==='storage'?8:4,i=>`<rect x="${412-i*12}" y="${mid-6}" width="8" height="12" rx="1.5" fill="#112a42"/><rect x="${414-i*12}" y="${mid-4}" width="4" height="2" fill="#9ae7da"/>`)
  const vents=d.size<3||held?'':repeat(2,j=>`<path stroke="#fff" opacity=".23" stroke-width="4" stroke-dasharray="2 4" d="M66 ${j?h-12:12}h389"/>`)
  return `<g transform="translate(0 ${yAt(top(d))})"${interactive?' data-device="'+d.id+'"':''}>
    <title>${esc(d.name)} · ${role} · ${location(d)}</title>
    <rect x="53" y="1" width="417" height="${h-2}" rx="3" fill="${fill}" stroke="${selected?'#eee6ff':'#172a46'}" stroke-width="${selected?3:1}"/>
    <rect x="56" y="3" width="6" height="${h-6}" fill="${selected?'#f8e077':'#ffffff65'}" rx="2"/>
    ${vents}${lamps}
    <text x="70" y="${mid+5}" font-size="15" font-weight="600"${d.name.length>20?' textLength="232" lengthAdjust="spacingAndGlyphs"':''}>${esc(d.name)}</text>
    <text x="459" y="${mid+5}" font-size="14" font-weight="600" text-anchor="end">${d.size}U</text>
  </g>`
}

export function rackSVG(plan,selected='',interactive=false){
  const {rack,devices}=readPlan(plan)
  const {free,held,used,gaps}=rackStats({devices})
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="922" viewBox="0 0 500 922" role="img" aria-label="${rackName(rack)} front elevation" font-family="Segoe UI,Arial,sans-serif" fill="#fff">
    <title>${rackName(rack)} · 42U front elevation</title>
    <rect width="500" height="922" rx="16" fill="#14223a"/>
    <text x="20" y="28" font-size="19" font-weight="700">${rackName(rack)}</text>
    <text x="480" y="28" text-anchor="end" font-size="15" fill="#c6d1e6">FRONT VIEW  /  42U</text>
    <rect x="50" y="42" width="423" height="844" rx="4" fill="#eaf0fa"/>
    ${repeat(units,i=>`<g transform="translate(0 ${yAt(units-i)})">
      <text x="31" y="15" text-anchor="end" font-size="14" fill="#d0dcf1">${units-i}</text>
      <rect x="38" y="7" width="6" height="6" rx="1" fill="#536483"/><rect x="480" y="7" width="6" height="6" rx="1" fill="#536483"/>
      <path d="M52 20H471" stroke="#b8c5dc"/>
      <rect x="52" width="419" height="20" fill="transparent"${interactive?' data-slot="'+(units-i)+'"':''}/>
    </g>`)}
    ${gaps.map(g=>`<text x="261" y="${yAt(top(g))+g.size*10+5}" fill="#526682" font-size="15" font-weight="600" text-anchor="middle" pointer-events="none">${location(g)} · ${g.size}U available</text>`).join('')}
    ${devices.map(d=>faceplate(d,selected===d.id,interactive)).join('')}
    ${interactive?'<rect data-ghost="" x="53" width="417" rx="3" stroke-width="3" display="none" pointer-events="none"/>':''}
    <text x="250" y="908" font-size="15" text-anchor="middle" fill="#d0dcf1">${used}U occupied · ${held}U reserved · ${free}U available</text>
  </svg>`
}

const choices=items=>Object.entries(items).map(([v,label])=>`<option value="${v}">${Array.isArray(label)?label[0]:label}</option>`).join('')
const storageKey=rack=>'rack.'+rack

export function rackLab({show,dialog,content,importDoc,open,storage},templateId){
  show('Rack planner',`
    <div class="rack-body">
      <div id="rackView"></div>
      <div class="rack-editor">
        <div class="bar">
          <select id="rackPreset" aria-label="Rack plan">${choices(plans)}</select>
          <button id="rackUndo" aria-label="Undo rack edit" title="Undo">${icon('undo')}</button>
          <button id="rackRedo" aria-label="Redo rack edit" title="Redo">${icon('redo')}</button>
          <button id="rackReset">Reset</button>
        </div>
        <div id="rackSummary"></div>
        <small>Drag devices to move them. Select an empty slot to add equipment. The bottom unit is U1.</small>
        <div class="bar">
          <select id="rackPick" aria-label="Select device"></select>
          <button id="rackAdd" class="border">${icon('plus',15)} Add</button>
        </div>
        <form id="rackForm">
          <div class="rack-pair">
            <label>Name<input id="rackName" maxlength="32" required placeholder="Device name"></label>
            <label>Type<select id="rackKind">${choices(kinds)}</select></label>
          </div>
          <div class="rack-size">
            <label>Bottom U<input id="rackBottom" required type="number" min="1" max="42"></label>
            <label>Height (U)<input id="rackHeight" required type="number" min="1" max="42"></label>
            <button type="button" class="border" id="rackFit" title="Find the highest available span for this height">Find space</button>
          </div>
          <details id="rackTraffic">
            <summary>Outgoing traffic <span id="rackCount"></span></summary>
            <small>Choose where example traffic goes on the device map.</small>
            <div id="rackLinks"></div>
          </details>
          <div class="bar">
            <button type="button" id="rackRemove">${icon('bin',15)} Remove</button>
            <div class="fill"></div>
            <button type="button" id="rackCancel">Cancel</button>
            <button id="rackApply" class="primary">Apply changes</button>
          </div>
        </form>
        <div id="rackStatus" role="status"></div>
        <div id="rackExports" class="bar">
          <button class="border" id="rackOpen" title="Open a rack plan from JSON">${icon('open',15)} Open</button>
          <input type="file" id="rackFile" accept=".json,application/json" hidden>
          <button class="border" id="rackJSON" title="Download the editable rack plan">${icon('export',15)} JSON</button>
          <button class="border" id="rackSVG" title="Download a standalone elevation">${icon('export',15)} SVG</button>
          <button class="border" id="rackMap" title="Create a separate canvas with this equipment and its traffic links">${icon('layout',15)} Device map</button>
        </div>
      </div>
    </div>`)
  dialog.classList.add('rack-lab-dialog')
  const $=id=>content.querySelector('#rack'+id)
  const view=$('View'),form=$('Form'),picker=$('Pick'),preset=$('Preset'),status=$('Status')
  const history=new Map()
  let plan,selected,dirty=false,drag=null,stale=false
  const get=id=>plan.devices.find(d=>d.id===id)
  const say=(s,bad=false)=>{status.textContent=s;status.classList.toggle('rack-warning',bad)}
  const attempt=fn=>{try{fn()}catch(err){say(err.message,true)}}
  const defaultMessage=()=>stale?say('Local save failed or another tab changed this plan. Download JSON to keep your work.',true):
    say(document.body.classList.contains('practice')?'Temporary plan. Download JSON to keep your work.':'Plans save in this browser. Device maps open as separate copies.')
  const currentHistory=()=>history.get(plan.rack)
  function controls(){
    $('Undo').disabled=dirty||!currentHistory().past.length
    $('Redo').disabled=dirty||!currentHistory().future.length
    $('Add').disabled=dirty||!rackStats(plan).free
    $('Map').disabled=dirty||!plan.devices.some(d=>d.kind!=='reserve')
    for(const el of [picker,preset,$('Reset'),$('Open'),$('JSON'),$('SVG')])el.disabled=dirty
    $('Remove').disabled=dirty
    $('Cancel').hidden=!dirty&&(!!selected||!plan.devices.length)
    $('Apply').disabled=!dirty
    const peers=$('Links').querySelectorAll('input')
    $('Traffic').hidden=!peers.length||$('Kind').value==='reserve'
    $('Count').textContent='('+[...peers].filter(el=>el.checked).length+')'
  }
  function select(id,bottom){
    const d=get(id)
    selected=d?.id
    dirty=false
    const {used,held,free,largest,gaps}=rackStats(plan)
    const pct=Math.round(used/units*100)
    $('Summary').innerHTML=`<div><div><b>${pct}%</b>occupied</div><div><b>${free}U</b>available</div><div><b>${largest}U</b>largest gap</div></div>
      <div class="rack-meter"><i style="width:${used/units*100}%"></i><i style="width:${held/units*100}%"></i></div>`
    view.innerHTML=rackSVG(plan,selected,true)
    preset.value=plan.rack
    picker.innerHTML=(!d?'<option value="">New device</option>':'')+plan.devices.map(p=>`<option value="${p.id}">${location(p)} · ${esc(p.name)}</option>`).join('')
    picker.value=selected||''
    $('Name').value=d?.name||''
    $('Kind').value=d?.kind||'compute'
    $('Bottom').value=d?.u??bottom??(gaps.length?top(gaps[0]):1)
    $('Height').value=d?.size||1
    $('Apply').textContent=d?'Apply changes':'Add device'
    $('Remove').hidden=!d
    $('Links').innerHTML=plan.devices.filter(p=>p.id!==selected&&p.kind!=='reserve').map(p=>
      `<label><input type="checkbox" name="links" value="${p.id}" ${d?.links.includes(p.id)?'checked':''}>${location(p)} · ${esc(p.name)}</label>`).join('')
    $('Traffic').open=false
    defaultMessage()
    controls()
  }
  function load(rack){
    if(!history.has(rack)){
      let draft
      const raw=storage.read(storageKey(rack))
      try{
        const saved=readPlan(JSON.parse(raw))
        if(saved.rack===rack)draft=saved
      }catch{}
      history.set(rack,{plan:draft||rackPlan(rack),past:[],future:[],stale:false,raw})
    }
    const state=history.get(rack)
    plan=state.plan;stale=state.stale
    select(plan.devices[0]?.id)
  }
  function replace(next,id){
    const state=currentHistory()
    plan=state.plan=next
    const key=storageKey(plan.rack),raw=JSON.stringify(plan)
    stale=state.stale=storage.read(key)!==state.raw||!storage.set(key,raw)
    if(!stale)state.raw=raw
    select(id||plan.devices[0]?.id)
  }
  function commit(next,id){
    const {past,future}=currentHistory()
    past.push(plan)
    if(past.length>60)past.shift()
    future.length=0
    replace(next,id)
  }
  preset.onchange=()=>load(preset.value)
  picker.onchange=()=>select(picker.value)
  $('Undo').onclick=()=>{const {past,future}=currentHistory();future.push(plan);replace(past.pop())}
  $('Redo').onclick=()=>{const {past,future}=currentHistory();past.push(plan);replace(future.pop())}
  $('Reset').onclick=()=>commit(rackPlan(plan.rack))
  $('Cancel').onclick=()=>select(selected||plan.devices[0]?.id)
  $('Add').onclick=()=>{select();$('Name').focus()}
  $('Remove').onclick=()=>commit(changeDevice(plan,selected,null))
  function mark(d,valid){
    const ghost=view.querySelector('[data-ghost]')
    ghost.setAttribute('display',d?'block':'none')
    if(!d)return
    ghost.setAttribute('y',yAt(top(d))+1)
    ghost.setAttribute('height',pitch*d.size-2)
    ghost.setAttribute('stroke',valid?'#13b790':'#e55252')
    ghost.setAttribute('fill',valid?'#17a28255':'#ef595955')
  }
  form.oninput=()=>{
    dirty=true;controls()
    const pos={u:$('Bottom').valueAsNumber,size:$('Height').valueAsNumber}
    if(!fitsRack(pos.u,pos.size)){mark();return say('Use whole units between U1 and U42.',true)}
    const blocked=plan.devices.find(d=>d.id!==selected&&pos.u<=top(d)&&d.u<=top(pos))
    mark(pos,!blocked)
    if(blocked)return say(location(pos)+' overlaps '+blocked.name+'. Try Find space.',true)
    if($('Kind').value==='reserve')say('Reserved space holds units and removes any links to this device.')
    else say('Apply your changes or cancel before switching devices.')
  }
  $('Fit').onclick=()=>attempt(()=>{
    const size=$('Height').valueAsNumber
    check(Number.isInteger(size)&&size>0&&size<=units,'Enter a height from 1 to 42U.')
    const span=rackStats(changeDevice(plan,selected,null)).gaps.find(g=>g.size>=size)
    check(span,'No continuous span can fit '+size+'U.')
    $('Bottom').value=top(span)-size+1
    form.oninput()
  })
  form.onsubmit=e=>{
    e.preventDefault()
    attempt(()=>{
      const d=device(selected||uid('r'),$('Name').value,$('Kind').value,$('Bottom').valueAsNumber,
        $('Height').valueAsNumber,new FormData(form).getAll('links'))
      commit(changeDevice(plan,selected,d),d.id)
    })
  }

  // Use SVG coordinates so dragging works under scaling and page zoom.
  view.onpointerdown=e=>{
    if(e.button!==0||drag||!e.isPrimary)return
    if(dirty)return say('Apply or cancel the current edit first.',true)
    const el=e.target.closest('[data-device],[data-slot]')
    if(!el)return
    const scale=view.querySelector('svg').getScreenCTM().d
    const slot=Number(el.dataset.slot)
    const d=get(el.dataset.device)||plan.devices.find(item=>slot>=item.u&&slot<=top(item))
    drag={pointer:e.pointerId,start:e.clientY,dy:pitch*scale,slot,d}
    view.setPointerCapture(e.pointerId)
  }
  function preview(e){
    const {d,start,dy}=drag
    if(!d)return
    const u=d.u-Math.round((e.clientY-start)/dy)
    if(u===d.u){mark();defaultMessage();return}
    const moved={...d,u}
    try{
      const changed=changeDevice(plan,d.id,moved)
      mark(moved,true)
      say('Move '+d.name+' to '+location(moved)+'.')
      return changed
    }catch(error){
      mark(moved,false)
      say(error.message,true)
      return false
    }
  }
  view.onpointermove=e=>{if(drag?.pointer===e.pointerId)preview(e)}
  view.onpointerup=e=>{
    if(drag?.pointer!==e.pointerId)return
    const {d,slot}=drag,changed=preview(e)
    drag=null
    mark()
    if(changed)commit(changed,d.id)
    else if(changed!==false)select(d?.id,slot)
  }
  view.onlostpointercapture=()=>{
    if(!drag)return
    drag=null
    mark()
    defaultMessage()
  }

  $('SVG').onclick=()=>saveBlob(new Blob([rackSVG(plan)],{type:'image/svg+xml'}),rackName(plan.rack),'svg')
  $('JSON').onclick=()=>saveBlob(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}),rackName(plan.rack),'rack.json')
  $('Open').onclick=()=>$('File').click()
  $('File').onchange=async e=>{
    const f=e.target.files[0]
    if(!f)return
    e.target.value=''
    try{
      check(f.size<=128*1024,'Choose a rack JSON file under 128 KiB.')
      const next=readPlan(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
      if(!view.isConnected||dirty)return
      load(next.rack)
      commit(next)
      if(!stale)say('Plan opened. Undo restores the previous '+rackName(next.rack)+' layout.')
    }catch(err){say(err instanceof SyntaxError?'The file does not contain valid JSON.':err.message,true)}
  }
  $('Map').onclick=()=>attempt(()=>{
    const showMap=importDoc||open
    showMap(deviceMap(plan))
    if(dialog.open)dialog.close()
  })
  const shortcut=e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return
    const key=e.key.toLowerCase()
    if(key==='s'){
      e.preventDefault()
      if(dirty)say('Apply your changes to download the plan.',true)
      else $('JSON').click()
    }else if(!dirty&&(key==='z'||key==='y')){
      e.preventDefault()
      $(key==='z'&&!e.shiftKey?'Undo':'Redo').click()
    }
  }
  const cancel=e=>{if(dirty&&!confirm('Discard unapplied rack edits?'))e.preventDefault()}
  dialog.addEventListener('cancel',cancel)
  dialog.addEventListener('keydown',shortcut)
  dialog.addEventListener('close',()=>{
    dialog.removeEventListener('cancel',cancel)
    dialog.removeEventListener('keydown',shortcut)
  },{once:true})
  load(templateId==='inference-rack'?'R28':'R12')
}
