import {check,validate,links} from './model.js?v=0.5.0'
import {pathsFor} from './explore.js?v=0.5.0'
import {shortestPath,isModule} from './analysis.js?v=0.5.0'
import {esc,icon,bounds,geometry,scene} from './draw.js?v=0.5.0'

export function saveWalk(d,index,name,edges){
  const next=structuredClone(d)
  const walks=next.view.walks??=[]
  const label=name.trim()
  const key=s=>s.trim().toLowerCase()
  check(label.length&&label.length<=80,'Give your path a name of up to 80 characters.')
  check(!pathsFor(d).some(p=>p.custom!==index&&key(p.label)===key(label)),'Choose a different path name.')
  check(Number.isInteger(index)&&(index===-1||walks[index]),'Choose a saved path or start a new one.')
  walks[index===-1?walks.length:index]={label,edges:[...edges]}
  return validate(next)
}

export function walkDesigner({current:d,selection,show,content,dialog,commit,toast},present,initial){
  const {nodes,edges}=d.model
  check(edges.length,'Connect two nodes first. Then choose Design a path in Explore.')
  const names=new Map(nodes.map(n=>[n.id,esc(n.label)]))
  const arrows=new Map(edges.map(e=>[e.id,e]))
  const walks=pathsFor(d)
  const options=items=>items.map(n=>`<option value="${n.id}">${names.get(n.id)}</option>`).join('')
  const possible=nodes.filter(n=>edges.some(e=>e.source===n.id))
  const first=possible.find(n=>selection.includes(n.id))||possible[0]
  const modules=nodes.filter(isModule)
  const message=e=>esc([e.label||links[e.type],e.protocol!==e.label&&e.protocol].filter(Boolean).join(' · '))
  const box=bounds(geometry(d).values(),d.view.routing==='orthogonal'?110:58)
  show('Design a path',`<div class="wd-settings">
    <label>Start with<select id="wdPreset"><option value="">New path</option>${walks.map((w,i)=>`<option value="${i}">${w.custom===undefined?'Copy · ':'Edit · '}${esc(w.label)}</option>`).join('')}</select></label>
    <label>Path name<input id="wdName" placeholder="e.g. Fetch matching results" maxlength="80"></label>
  </div>
  <div class="wd-grid">
    <div>
      <label>First module<select id="wdStart">${options(possible)}</select></label>
      <div id="wdTrail"></div>
      <div class="bar"><b id="wdCount"></b><span class="fill"></span><button id="wdBack">${icon('undo',15)}Undo step</button></div>
    </div>
    <div>
      <div id="wdPreview" class="player-stage" data-theme="${d.view.theme}"><svg role="img" aria-label="Path preview" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">${scene(d,[],true,'walk-preview')}</svg></div>
      <div class="wd-route bar"><label>Route to<select id="wdEnd">${options(modules)}</select></label><button id="wdRoute" class="border">Add shortest path</button></div>
      <strong>Or pick the next arrow</strong>
      <div id="wdEdges"></div>
    </div>
  </div>
  <p role="alert" hidden id="wdWarning"></p>
  <div class="bar wd-footer"><button id="wdRemove">Delete path</button><span class="fill"></span><button id="wdSave" class="border">Save path</button><button id="wdPlay" class="primary">${icon('play')}Save &amp; play</button></div>`)
  dialog.classList.add('walk-dialog')
  const $=key=>content.querySelector('#wd'+key)
  const start=$('Start'),end=$('End'),trail=$('Trail'),name=$('Name'),preset=$('Preset'),preview=$('Preview')
  let keys=[],index=-1,dirty=false
  const head=()=>arrows.get(keys.at(-1))?.target||start.value
  const warn=message=>{$('Warning').textContent=message;$('Warning').hidden=!message}
  const discard=()=>!dirty||confirm('Discard the changes to this path?')
  const cancel=e=>{if(!discard())e.preventDefault()}
  dialog.addEventListener('cancel',cancel)
  dialog.addEventListener('close',()=>dialog.removeEventListener('cancel',cancel),{once:true})
  const marks=[...preview.querySelectorAll('[data-id]')]
  for(const g of marks){g.removeAttribute('tabindex');g.removeAttribute('role')}
  for(const g of preview.querySelectorAll('[data-info],[data-port]'))g.remove()
  function draw(){
    const at=head(),out=edges.filter(e=>e.source===at)
    const marked=new Set([start.value,...keys,...keys.map(id=>arrows.get(id).target)])
    for(const g of marks){
      const id=g.dataset.id
      g.classList.toggle('subdued',!marked.has(id)&&!out.some(e=>e.id===id||e.target===id))
      g.classList.toggle('playing-edge',keys.includes(id))
      g.classList.toggle('wd-next',out.some(e=>e.id===id||e.target===id))
    }
    start.disabled=!!keys.length
    $('Remove').hidden=index<0
    $('Back').disabled=!keys.length
    $('Count').textContent=keys.length+(keys.length===1?' arrow':' arrows')
    trail.innerHTML=keys.map((id,i)=>{
      const e=arrows.get(id)
      return `<button data-trim="${i}" title="Keep steps up to here"><b>${i+1}</b><span><small>${message(e)}</small>${names.get(e.target)}</span></button>`
    }).join('')||'<p>Add one or more arrows. Pick a step in the list to trim the path there.</p>'
    trail.scrollTop=trail.scrollHeight
    const next=out[0]?.target
    if(end.value===at||!keys.length)end.value=next||modules.find(n=>n.id!==at).id
    $('Edges').innerHTML=out.map(e=>`<button data-append="${e.id}" class="border">${icon('plus',14)}<span>${names.get(e.target)}<small>${message(e)}</small></span></button>`).join('')||'<small>This module has no outgoing arrows. Save the path or undo a step.</small>'
    $('Route').disabled=!out.length
    $('Save').disabled=$('Play').disabled=!keys.length
    warn('')
  }
  function load(value){
    preset.value=value
    const walk=value===''?null:walks[value]
    index=walk?.custom??-1
    name.value=walk?(index<0?'Copy of ':'')+walk.label:''
    start.value=walk?walk.steps[0].id:first.id
    keys=walk?walk.edges.map(e=>e.id):[]
    draw();dirty=false
  }
  let previous=initial?String(walks.findIndex(w=>w.label===initial.label)):''
  if(previous==='-1')previous=''
  load(previous)
  preset.onchange=()=>{
    if(!discard()){preset.value=previous;return}
    previous=preset.value;load(previous)
  }
  start.onchange=draw
  name.oninput=()=>{dirty=true;warn('')}
  function add(ids){
    if(ids.length+keys.length>100)return warn('A path can have up to 100 arrows.')
    keys.push(...ids);dirty=true;draw()
  }
  $('Route').onclick=()=>{
    if(end.value===head())return warn('Choose another destination.')
    const path=shortestPath(d,head(),end.value)
    if(!path)return warn('No arrows lead there from the current step. Choose a different destination.')
    add(path.edges)
  }
  $('Edges').onclick=e=>{
    const id=e.target.closest('[data-append]')?.dataset.append
    if(id)add([id])
  }
  preview.onclick=e=>{
    const id=e.target.closest('[data-id]')?.dataset.id
    if(!id)return
    const next=edges.filter(edge=>edge.source===head()&&(edge.id===id||edge.target===id))
    if(next.length===1)add([next[0].id])
    else if(next.length>1)warn('Choose which message to send from the list of arrows.')
    else if(!keys.length&&possible.some(n=>n.id===id)){start.value=id;draw()}
  }
  trail.onclick=e=>{
    const step=e.target.closest('[data-trim]')
    if(step){keys.length=Number(step.dataset.trim)+1;dirty=true;draw()}
  }
  $('Back').onclick=()=>{keys.pop();dirty=true;draw()}
  $('Remove').onclick=()=>{
    if(index<0)return
    const next=structuredClone(d)
    next.view.walks.splice(index,1)
    if(!next.view.walks.length)delete next.view.walks
    commit(next,[])
    dialog.close()
    toast('Path deleted. Use Undo to restore it.')
  }
  function save(play){
    try{
      const next=saveWalk(d,index,name.value,keys)
      const path=pathsFor(next).find(p=>p.label===name.value.trim())
      commit(next,[])
      if(play)dialog.addEventListener('close',()=>present([],path.label,path),{once:true})
      else toast('Path saved. Find it in Explore and Play.')
      dialog.close()
    }catch(error){warn(error.message)}
  }
  $('Save').onclick=()=>save(false)
  $('Play').onclick=()=>save(true)
}
