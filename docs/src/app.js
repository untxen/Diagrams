import {localQuestion} from './local.js?v=0.6.0'
import {discover} from './discover.js?v=0.6.0'
import {gestures} from './gestures.js?v=0.6.0'
import {navigatorMap} from './navigator.js?v=0.6.0'
import {createReview} from './review.js?v=0.6.0'
import {playDiagram} from './playback.js?v=0.6.0'
import {charts as chartStarters} from './charts.js?v=0.6.0'
import {chartStudio,chartFor} from './mermaid-studio.js?v=0.6.0'
import {workspace,versions,styles,alignment} from './workspace.js?v=0.6.0'
import {importStudio,exportStudio} from './studio.js?v=0.6.0'
import {viewsFor,saveBlob} from './transfer.js?v=0.6.0'
import {fragment,paste,selectedBounds,insertOnEdge} from './editing.js?v=0.6.0'
import {keepConnectedWalks,empty,types,kinds,links,shapes,node,edge,free,chain,extend,propose,changes,example,validate,check,uid,W,H} from './model.js?v=0.6.0'
import {icon,esc,scene,geometry} from './draw.js?v=0.6.0'
import {bridge} from './bridge.js?v=0.6.0'
import {libraryUI} from './library.js?v=0.6.0'
import {walkDesigner} from './walks.js?v=0.6.0'
import {createExplorer,pathsFor} from './explore.js?v=0.6.0'
import {addReferenceNotes} from './platforms.js?v=0.6.0'
import {lookup,createTemplate,searchTemplates,orient,arrange} from './templates.js?v=0.6.0'
const $=id=>document.getElementById(id)
const qa=s=>[...document.querySelectorAll(s)]
const one=s=>document.querySelector(s)
const on=(el,fn)=>$(el).onclick=fn
const small=()=>innerWidth<=900
for(const el of qa('[data-icon]')){
  el.innerHTML=icon(el.dataset.icon,el.classList.contains('star')?24:18)
  if(el.title)el.setAttribute('aria-label',el.title)
}
let current=example(),selection=[],previous=[],following=[],tool='pointer',startId,drag,space=false
let view={x:0,y:0,k:1},review=null,flash,timer,activeJob=null,library=[],copied
const stage=$('stage'), input=one('#ask textarea'),dialog=$('dialog')
let seriesId=current.id
const settings='diagrams.web.v1.'
const practice=new URL(location.href).searchParams.has('practice')
const cache=practice?new Map():null
const storage={
  remove(k){if(cache)return cache.delete(k);try{localStorage.removeItem(settings+k)}catch{}},
  read(k){if(cache)return cache.get(k)||null;try{return localStorage.getItem(settings+k)}catch{return null}},
  set(k,v){if(cache){cache.set(k,v);return true}try{localStorage.setItem(settings+k,v);return true}catch{return false}}
}
function toast(text){
  clearTimeout(flash);$('toast').textContent=text;$('toast').hidden=false
  flash=setTimeout(()=>{if($('toast'))$('toast').hidden=true},4100)
}
function guard(fn){
  return (...args)=>{try{return fn(...args)}catch(e){toast(e.message)}}
}
let unsaved=false
function warnOnExit(event){
  event.preventDefault()
  event.returnValue=true
}
function mayLeave(){
  return !unsaved||confirm('This diagram could not be saved in the browser. Leave and lose unsaved work? Choose Cancel to export a JSON copy first.')
}
function persist(){
  const raw=JSON.stringify(current), old=storage.read('doc.'+current.id)
  if(old&&raw!==old){
    const was=known.get(current.id)
    if(was!==undefined&&was!==old){
      const k=uid('d');current={...current,id:k}
      toast('Another tab saved first. Your changes are in a separate copy.')
      return persist()
    }
  }
  let ok=storage.set('doc.'+current.id,raw)
  if(ok){
    known.set(current.id,raw)
    library=[{id:current.id,title:current.model.title,templateId:current.templateId,seriesId},...readLibrary().filter(o=>o.id!==current.id)]
    ok=storage.set('index',JSON.stringify(library))&&storage.set('last',current.id)
  }
  $('saved').textContent=practice?'Practice · temporary':ok?'Saved':'Unsaved'
  $('saved').className=practice?'err':ok?'ok':'err'
  if(practice)document.body.classList.add('practice')
  if(practice)$('saved').title='Practice session. Export a file to keep your changes.'
  unsaved=!practice&&!ok
  if(unsaved)window.addEventListener('beforeunload',warnOnExit)
  else window.removeEventListener('beforeunload',warnOnExit)
  if(!ok)toast('Could not save in this browser. Export a JSON copy.')
}
const known=new Map()
function readLibrary(){
  try{return JSON.parse(storage.read('index')||'[]').filter(o=>/^[a-z][a-z0-9_-]{0,47}$/.test(o.id)&&typeof o.title==='string')}catch{return []}
}
function restore(id){
  const raw=storage.read('doc.'+id)
  const d=validate(JSON.parse(raw));known.set(id,raw)
  addReferenceNotes(d)
  return d
}
function picked(id){return actual().model.nodes.find(x=>x.id===id)||actual().model.edges.find(x=>x.id===id)}
function actual(){return review?.next||current}
function halt(){
  if(activeJob){activeJob.abort();link.stop();activeJob=null;resetSubmit()}
}
function openDocument(d,series,confirmed=false){
  if(!confirmed&&!mayLeave())return false
  validate(d);halt()
  if(review)decide(false)
  if($('share').checked){$('share').checked=false;link.share(false)}
  seriesId=series||readLibrary().find(s=>s.id===d.id)?.seriesId||d.id
  current=d;previous=[];following=[];selection=[];inspector.reset()
  const url=new URL(location.href)
  for(const key of ['view','chart','flow','library'])url.searchParams.delete(key)
  if(d.templateId&&lookup(d.templateId))url.searchParams.set('template',d.templateId)
  else url.searchParams.delete('template')
  history.replaceState(null,'',url)
  input.value='';$('history').replaceChildren();$('intro').hidden=false
  persist();setTool('pointer');render();fit()
}
function commit(d,select=selection){
  check(!review,'Apply or discard the proposal first')
  validate(keepConnectedWalks(d));previous.push(current)
  if(previous.length>100)previous.shift()
  following=[];current={...d,revision:current.revision+1}
  selection=select.filter(id=>picked(id))
  persist();render()
}
function modify(fn,sel=selection){
  const d=structuredClone(current)
  fn(d);commit(d,sel)
}
function historyMove(from,to){
  if(review||!from.length)return
  to.push(current);current={...from.pop(),revision:current.revision+1}
  selection=[];persist();render()
}
function show(title,html){
  hidePeek()
  dialog.className=title==='Template library'?'library':''
  $('content').onclick=null;$('caption').textContent=title;$('content').innerHTML=html
  if(!dialog.open)dialog.showModal()
}
const closeDialog=()=>dialog.requestClose?dialog.requestClose():dialog.close()
on('close',closeDialog)
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)closeDialog()})
const btn=(a,t,i='file')=>`<button class="option" data-go="${a}">${icon(i)}${esc(t)}</button>`
const options=(all,key)=>Object.entries(all).map(([v,s])=>`<option value="${esc(v)}" ${v===key?'selected':''}>${esc(s)}</option>`).join('')
const field=(label,key,value,max=80)=>`<label>${esc(label)}<input name="${key}" maxlength="${max}" value="${esc(value)}"></label>`
function form(title,html,done,label='Save'){
  show(title,`<form>${html}<p role="alert" hidden></p><button class="primary wide">${label}</button></form>`)
  const f=one('#content form')
  f.onsubmit=e=>{
    e.preventDefault()
    try{done(Object.fromEntries(new FormData(f)));dialog.close()}
    catch(err){f.querySelector('p').textContent=err.message;f.querySelector('p').hidden=false}
  }
  f.querySelector('input')?.select()
}

function openImported(d,documents){
  if(!documents)return openDocument(d)
  if(!mayLeave())return false
  const existing=readLibrary(),added=[],priorIndex=storage.read('index')
  try{
    for(const doc of documents){
      check(!storage.read('doc.'+doc.id),'This ID is already in use. Try the import again.')
      check(storage.set('doc.'+doc.id,JSON.stringify(doc)),'Not enough browser storage for these levels.')
      added.push({id:doc.id,title:doc.model.title,templateId:doc.templateId,seriesId:d.id})
    }
    check(storage.set('index',JSON.stringify([...added,...existing])),'Could not save this set of levels.')
  }catch(e){
    for(const item of added)storage.remove('doc.'+item.id)
    if(priorIndex)storage.set('index',priorIndex)
    throw e
  }
  openDocument(d,d.id,true)
}
function studioAPI(){
  return {
    show,dialog,content:$('content'),current,selection,storage,seriesId,readLibrary,restore,offer,commit,fit,toast,
    importer,charts,open:openImported,versions:()=>versions(studioAPI()),
    rename:()=>form('Rename',field('Name','title',current.model.title,100),b=>modify(d=>d.model.title=b.title.trim())),
    saveTemplate:()=>gallery.saveTemplate(),
    views:all=>viewsFor(current,seriesId,readLibrary(),restore,all),
    viewport:()=>({x:-view.x/view.k,y:-view.y/view.k,w:stage.clientWidth/view.k,h:stage.clientHeight/view.k})
  }
}
function labFor(t){
  if(t?.category==='Infrastructure')return {id:'rack',label:'Plan a 42U rack',icon:'device'}
  if(t?.category==='Retrieval'||t?.id==='rag')return {id:'vectors',label:'Try live vector search',icon:'search'}
}
async function lab(id){
  const source=current
  try{
    const api={...studioAPI(),importDoc:d=>{
      validate(d)
      if(dialog.open)dialog.close()
      openImported(d)
      panel(!small(),'explore')
    }}
    const module=id==='rack'?await import('./rack-lab.js?v=0.6.0'):await import('./vector-lab.js?v=0.6.0')
    if(current!==source||review||dialog.open)return
    if(id==='rack')module.rackLab(api,source.templateId)
    else module.vectorLab(api)
  }catch(error){toast(error.message)}
}
function documents(){workspace(studioAPI())}
function charts(opts={}){chartStudio(studioAPI(),opts)}
function importer(id='mermaid',raw='',files){importStudio(studioAPI(),id,raw,files)}
function exporter(id='png'){exportStudio(studioAPI(),id)}
function present(ids=selection,title,path){playDiagram(studioAPI(),current,ids,title,path)}
function designPath(path){walkDesigner(studioAPI(),guard(present),path)}
function openSelectionTools(mode){
  alignment(studioAPI())
  if(mode)one('#content [data-action="'+mode+'"]')?.click()
}
on('files',documents);on('doc',documents)
on('export',guard(()=>exporter()))
on('import',guard(()=>importer()))
on('mermaid',guard(()=>charts()))
on('style',guard(()=>styles(studioAPI())))
on('play',guard(()=>present()))
on('quick',guard(()=>quick()))
document.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault()
  $('dropzone').hidden=!!review||dialog.open
})
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('dropzone').hidden=true})
document.addEventListener('drop',guard(e=>{
  $('dropzone').hidden=true
  if(!e.dataTransfer.files.length)return
  e.preventDefault()
  if(!review&&!dialog.open)importer('mermaid','',e.dataTransfer.files)
}))
// Keep the canvas, selection, undo stack and temporary practice document intact.
let brainWorkspace
async function secondBrain(mode='home',run=''){
  const host=$('brainSpace')
  if(!host){toast('Reload Diagrams to open Second Brain.');return}
  if(review||host.open)return
  try{
    if(!brainWorkspace){
      const {createBrain}=await import('./brain.js?v=0.6.0')
      brainWorkspace=createBrain(host,{
        practice,readLibrary,storage,
        context:()=>({current,selected:current.model.nodes.filter(n=>selection.includes(n.id))}),
        openDiagram(d,nodeId){
          if(d.id!==current.id&&openDocument(d)===false)return false
          if(nodeId){
            selection=[nodeId];render();fit(selection)
            if(!small())panel(true,'explore')
          }
          return true
        },
        play:run=>algorithms(run)
      })
    }
    await brainWorkspace.open(mode,run)
  }catch(error){toast(error.message)}
}
if($('brain'))on('brain',()=>secondBrain())
function algorithms(run=''){
  const shell=$('algorithmLab')
  if(!shell){toast('Reload Diagrams to open Algorithms.');return}
  if(shell.open||review)return
  const frame=document.createElement('iframe')
  frame.title='Visual algorithms'
  const url=new URL('algorithms.html'+(typeof run==='string'?run:''),location.href)
  if(practice)url.searchParams.set('practice','')
  frame.src=url.href
  shell.replaceChildren(frame)
  shell.onclose=()=>shell.replaceChildren()
  shell.showModal()
  frame.focus()
}
window.addEventListener('message',e=>{
  const lab=$('algorithmLab')
  if(e.origin!==location.origin||!lab?.open||e.source!==lab.firstElementChild?.contentWindow)return
  if(e.data==='diagrams:close-algorithms')lab.close()
  if(e.data?.type==='diagrams:remember-lesson'&&typeof e.data.run==='string'&&e.data.run.length<=20000){
    lab.close()
    secondBrain('lesson',e.data.run)
  }
})
if($('algorithms'))on('algorithms',algorithms)
function tour(){
  const example=id=>{
    if(!mayLeave())return false
    return openDocument(createTemplate(id),null,true)!==false
  }
  discover(studioAPI(),{
    gallery,lab,algorithms,brain:()=>secondBrain(),
    explore:id=>{if(example(id))panel(true,'explore')},
    walk:(id,i=0)=>{
      if(!example(id))return
      panel(!small(),'explore')
      const path=pathsFor(current)[i]
      present([],path.label,path)
    },
    report:()=>{if(example('c4-context'))exportStudio(studioAPI(),'pdf',true)}
  })
}
function quick(term=''){
  const actions=[
    ['Discover diagrams, labs and tutorials','','compass',tour],
    ['Second Brain · linked notes and knowledge graph','','brain',()=>secondBrain(),'notebooks wiki backlinks tasks journal'],
    ['Remember this diagram or selection','','note',()=>secondBrain('capture'),'second brain create linked note'],
    ['Algorithms · learn step by step','','broker',algorithms,'binary search red black tree sorting graph play graphics Bresenham'],
    ['Browse templates','/','system',gallery.browse],
    ['Find documents and Mermaid drafts','','open',documents],
    ['New diagram','','plus',()=>$('new').click()],
    ['Mermaid studio · 40 examples','','code',()=>charts()],
    ['Vector search lab · similarity, ranking and filters','','search',()=>lab('vectors')],
    ['Rack planner · 42U server elevation','','device',()=>lab('rack')],
    ['Import diagram, code or specification','Ctrl I','import',()=>importer()],
    ['Edit as a Markdown specification','','code',()=>importer('edit')],
    ['Export diagram or report','Ctrl E','export',()=>exporter()],
    ['Play data flow','P','play',()=>present()],
    ['Design a path for playback','','layout',()=>designPath()],
    ['Review dependencies, paths and design checks','','checkview',()=>panel(true,'review')],
    ['Explore modules and levels','','layout',()=>panel(true,'explore')],
    ['Styles, connectors and grid','','style',()=>styles(studioAPI())],
    ['Save or compare a version','','clock',()=>versions(studioAPI())],
    ['Save as a reusable template','','star',()=>gallery.saveTemplate()],
    ['Rename diagram','','text',()=>studioAPI().rename()],
    ['Insert a hexagon','','hexagon',()=>insert('service','hexagon')],
    ['Start hexagonal architecture','','hexagon',()=>gallery.open('hexagonal')],
    ['Arrange nodes','','layout',()=>$('layout').click()],
    ['Left to right','','horizontal',()=>$('horizontal').click()],
    ['Top to bottom','','vertical',()=>$('vertical').click()],
    ['Toggle minimap','M','map',()=>$('toggleMap').click()],
    ['Zoom to fit','F','fit',()=>fit()],
    ['Selection tools and alignment','','layout',()=>openSelectionTools()],
    ['Connect an MCP agent','','plug',()=>panel(true,'mcp')],
    ['Keyboard shortcuts','?','info',shortcuts],
    ...current.model.nodes.map(n=>[n.label,n.technology||types[n.type],n.type,()=>{
      selection=[n.id];render();fit(selection)
    },n.detail+' '+(n.notes||'')])
  ]
  show('Find nodes and commands',`<label class="find">${icon('search')}<input type="search" id="query" placeholder="Search actions, nodes, technologies or notes" aria-label="Find nodes and commands"></label><div id="commandList" class="local-list"></div>`)
  dialog.classList.add('workspace-dialog')
  const list=$('commandList'),input=$('query')
  let index=0,items=[]
  const select=i=>{
    if(!items.length)return
    index=(i+items.length)%items.length
    Array.from(list.children).forEach((b,j)=>b.classList.toggle('active',j===index))
    list.children[index]?.scrollIntoView({block:'nearest'})
  }
  function refresh(){
    const terms=input.value.toLowerCase().trim().split(/\s+/)
    items=actions.filter(([title,detail,,run,search])=>terms.every(t=>(title+' '+detail+' '+(search||'')).toLowerCase().includes(t)))
    list.innerHTML=items.map(([name,detail,art],i)=>`<button data-index="${i}">${icon(art,17)}<span>${esc(name)}</span><small>${esc(detail)}</small></button>`).join('')||'<p>No matching nodes or commands</p>'
    select(0)
  }
  function run(i){
    const action=items[i]?.[3]
    if(action){dialog.addEventListener('close',guard(()=>action()),{once:true});dialog.close()}
  }
  input.value=term;input.oninput=refresh
  input.onkeydown=e=>{
    if(['ArrowUp','ArrowDown','Enter'].includes(e.key))e.preventDefault()
    if(e.key==='ArrowDown')select(index+1)
    if(e.key==='ArrowUp')select(index-1)
    if(e.key==='Enter')run(index)
  }
  list.onclick=e=>run(e.target.closest('button')?.dataset.index)
  refresh();input.focus()
}
function shortcuts(){
  const keys=[['Ctrl K','Find commands and nodes'],['/','Template library'],['P','Play data flow'],['M','Minimap'],['Ctrl I / E','Import / export'],['Ctrl S','Save JSON file'],['V / H','Select / pan'],['Shift + drag','Select a region'],['Shift + click','Add to selection'],['Ctrl G','Group in a boundary'],['Ctrl Shift G','Ungroup'],['Ctrl C / V','Copy / paste across diagrams'],['Ctrl D','Duplicate selection'],['Ctrl Z / Y','Undo / redo'],['F / Shift F','Fit diagram / selection'],['A / C','Add node / connect'],['R / D / N','Process / decision / note'],['F2','Edit selected item'],['Arrow keys','Move selection · Shift for larger steps']]
  show('Keyboard shortcuts','<div class="key-list">'+keys.map(([k,a])=>`<div><kbd>${k}</kbd>${a}</div>`).join('')+'</div><small>Use Command in place of Ctrl on a Mac.</small>')
}
on('new',()=>form('New diagram',field('Name','title','Untitled',100)+`<label>Type<select name="kind">${options(kinds,'architecture')}</select></label>`,b=>openDocument(empty(b.title.trim(),b.kind)),'Create'))
const gallery=libraryUI({dialog,content:$('content'),show,openDocument,restore,readLibrary,storage,getCurrent:()=>current,charts,toast})
const explorer=createExplorer($('explore'),$('world'),id=>{
  if(review)return
  selection=id?[id]:[];setTool('pointer');render()
  if(!id)fit()
  else{
    const box=geometry(current).get(id)
    if(box){
      const {x,y,k}=view
      if(x+box.x*k<75||x+(box.x+box.w)*k>stage.clientWidth-10||y+box.y*k<110||y+(box.y+box.h)*k>stage.clientHeight-85)fit()
    }
  }
},id=>gallery.open(id,seriesId),edit,guard(present),labFor,lab,guard(designPath),guard(notes=>{
  if(!notes.size)return
  modify(d=>{for(const n of d.model.nodes)if(notes.has(n.id))n.notes=notes.get(n.id)})
  toast('Starter notes added. Use Undo to restore this version.')
}))
function markReview(ids,focus){
  const keep=new Set(ids)
  for(const g of $('world').querySelectorAll('[data-id]')){
    const edge=!!g.querySelector('path[marker-end]')
    g.classList.toggle('dim',keep.size>0&&!keep.has(g.dataset.id))
    g.classList.toggle('lit',edge&&keep.has(g.dataset.id))
  }
  if(focus&&ids.length){
    if(small()){$('panel').hidden=true;$('assistant').setAttribute('aria-expanded','false')}
    fit(ids)
  }
}
const inspector=createReview($('review'),{
  highlight:markReview,edit,inspect:id=>{selection=[id];render();panel(true,'explore')},
  present:guard(present)
})
if($('explore'))one('[data-tab="explore"]').hidden=false
on('gallery',gallery.browse)
on('discover',guard(tour))
on('undo',()=>historyMove(previous,following));on('redo',()=>historyMove(following,previous))
for(const [id,direction] of [['horizontal','LR'],['vertical','TB']]){
  on(id,guard(()=>{
    if(current.view.direction!==direction)modify(d=>orient(d,direction))
    fit()
  }))
}
on('layout',guard(()=>{modify(arrange);fit()}))
const minimap=navigatorMap($('mapGraph'),$('toggleMap'),storage,(x,y)=>{
  view.x=stage.clientWidth/2-x*view.k;view.y=stage.clientHeight/2-y*view.k
  transform()
})
on('toggleMap',()=>{minimap.toggle();transform()})
function transform(){
  $('world').setAttribute('transform',`translate(${view.x},${view.y}) scale(${view.k})`)
  $('percent').textContent=(view.k<.01?(100*view.k).toFixed(1):Math.round(100*view.k))+'%'
  minimap.update(actual(),view,stage.clientWidth,stage.clientHeight)
}
function fit(ids=[]){
  const focus=Array.isArray(ids)?ids:[]
  const b=selectedBounds(actual(),focus,8),w=stage.clientWidth,h=stage.clientHeight
  const touch=innerWidth<=600, dx=touch?0:56, dy=touch?(actual().templateId?-12:-65):0
  const pad=actual().view.routing==='orthogonal'?72:0
  const k=Math.max(.001,Math.min(1.48,(w-dx-(touch?22:54))/(b.w+pad),(h-(touch?260:180))/(b.h+pad)))
  view={x:(w+dx)/2-(b.x+b.w/2)*k,y:(h+dy)/2-(b.y+b.h/2)*k,k}
  transform()
}
function zoom(f,x=stage.clientWidth/2,y=stage.clientHeight/2){
  const k=Math.max(.001,Math.min(4,view.k*f))
  view={x:x-(x-view.x)*k/view.k,y:y-(y-view.y)*k/view.k,k};transform()
}
on('in',()=>zoom(1.2));on('out',()=>zoom(1/1.2));on('percent',()=>zoom(1/view.k));on('fit',fit)
function setTool(t){
  tool=t;startId=null
  for(const b of qa('[data-tool]'))b.classList.toggle('active',b.dataset.tool===t)
  $('hint').hidden=t!=='edge'
  $('hint').textContent='Choose a source and a target'
  stage.classList.toggle('drawing',t==='edge')
}
function render(){
  hidePeek()
  const d=actual(),m=d.model,locked=!!review
  $('board').dataset.theme=d.view.theme
  gallery.origin(d,locked,seriesId)
  if(!locked)showIdeas()
  $('name').textContent=m.title;document.title=m.title+' · Diagrams'
  $('counts').textContent=`${kinds[m.kind]}  ·  ${m.nodes.filter(n=>n.type!=='boundary').length} nodes  ·  ${m.edges.length} connections`
  $('horizontal').setAttribute('aria-pressed',String(d.view.direction==='LR'))
  $('vertical').setAttribute('aria-pressed',String(d.view.direction==='TB'))
  $('world').innerHTML=scene(d,locked?review.marked:selection,true,'canvas-tip')
  explorer.update(d,selection,locked)
  inspector.update(d,selection,locked)
  $('welcome').hidden=!!m.nodes.length||locked
  $('undo').disabled=!previous.length||locked;$('redo').disabled=!following.length||locked
  for(const el of qa('#toptools button,#palette button,#files,#doc,#new,#quick,#brain,#algorithms,#discover,#play,#import,#export,#submit,#share'))el.disabled=locked
  $('selection').hidden=!selection.length||locked
  const first=picked(selection[0])
  $('scope').textContent=first&&!locked?'Selection · '+selection.map(id=>picked(id)?.label||'Connection').join(', '):''
  if(first&&!locked){
    $('selection').innerHTML=(selection.length===1?`<button data-do="edit">${icon('text')}Edit</button>`:'')+
      (selection.length===1&&$('explore')?`<button data-do="explore">${icon('info')}Explore</button>`:'')+
      (!first?.source?`<button data-do="remember" title="Remember selection in Second Brain" aria-label="Remember selection in Second Brain">${icon('brain')}</button>`:'')+
      (first?.source&&selection.length===1?
          `<button data-do="insert" title="Insert a module on this connection">${icon('plus')}Insert</button>`:
          `<button data-do="more" title="Shape, grouping and alignment">${icon('more')}Tools</button>`)+
      `<button data-do="duplicate" title="Duplicate">${icon('copy')}</button>`+
      `<button data-do="delete" title="Delete">${icon('bin')}</button><button data-do="clear" title="Clear selection">${icon('close')}</button>`
  }
  transform()
}
function edit(id){
  if(review)return
  const obj=picked(id);if(!obj)return
  const n=!obj.source, placement=current.view.placements.find(p=>p.id===id),pinned=placement?.pinned
  const list=Object.fromEntries(current.model.nodes.filter(m=>!['note','boundary'].includes(m.type)).map(m=>[m.id,m.label]))
  const groups=current.model.nodes.filter(m=>m.type==='boundary'&&m.id!==id)
  const parent=groups.length?`<label>Boundary<select name="parent">${options({'':'None',...Object.fromEntries(groups.map(g=>[g.id,g.label]))},obj.parent)}</select></label>`:''
  const fields=n?field('Technology or category','technology',obj.technology,140)+field('Canvas caption','detail',obj.detail,140)+
    `<label>Implementation notes<textarea name="notes" placeholder="Explain this module, its data, interfaces and design decisions…" rows="5" maxlength="4000">${esc(obj.notes||'')}</textarea></label><small>Visible in Explore and editable JSON. Included when sharing with Copilot or MCP.</small>`+
    parent+`<label>Shape<select name="shape">${options(shapes,placement?.shape||'auto')}</select></label><label class="inline"><input name="pin" type="checkbox" ${pinned?'checked':''}> Keep position when arranging</label>`:
    field('Protocol','protocol',obj.protocol,140)+`<label>Source<select name="source">${options(list,obj.source)}</select></label><label>Target<select name="target">${options(list,obj.target)}</select></label>`
  form(n?'Edit node':'Edit connection',field('Label','label',obj.label,n?80:140)+`<label>Type<select name="type">${options(n?types:links,obj.type)}</select></label>`+fields,b=>{
    modify(d=>{
      const item=(n?d.model.nodes:d.model.edges).find(o=>o.id===id)
      if(n){
        const p=d.view.placements.find(p=>p.id===id)
        p.pinned=!!b.pin
        if(b.shape==='auto')delete p.shape
        else p.shape=b.shape
        delete b.shape
      }
      delete b.pin;Object.assign(item,b)
    })
  })
}
function insert(type,shape){
  const n=node(type,shape?shapes[shape]:types[type]),x=(stage.clientWidth/2-view.x)/view.k-W/2,y=(stage.clientHeight/2-view.y)/view.k-H/2
  modify(d=>{
    d.model.nodes.push(n);d.view.placements.push({id:n.id,...free(d.view.placements,x,y),pinned:false,...(shape?{shape}:{})})
  },[n.id])
  fit();edit(n.id)
}
function elements(){
  show('Add node','<div class="items">'+Object.entries(types).map(([k,v])=>btn(k,v,k)).join('')+btn('hexagon','Hexagon','hexagon')+btn('ellipse','Ellipse','ellipse')+'</div>')
  $('content').onclick=guard(e=>{
    const type=e.target.closest('button')?.dataset.go
    if(type){dialog.close();if(Object.hasOwn(shapes,type))insert('service',type);else insert(type)}
  })
}
function remove(){
  if(!selection.length||review)return
  const remove=new Set(selection)
  const related=current.model.edges.filter(e=>remove.has(e.source)||remove.has(e.target))
  if(related.length&&!confirm('This will also delete '+related.length+' connections. Continue?'))return
  modify(d=>{
    d.model.nodes=d.model.nodes.filter(n=>!remove.has(n.id))
    for(const n of d.model.nodes)if(remove.has(n.parent))n.parent=''
    d.model.edges=d.model.edges.filter(e=>![e.source,e.target,e.id].some(id=>remove.has(id)))
    d.view.placements=d.view.placements.filter(p=>!remove.has(p.id))
  },[])
}
function duplicate(clip=fragment(current,selection)){
  const pasted=paste(current,clip)
  commit(pasted.document,pasted.selection);fit()
}
on('first',elements)
on('palette',guard(e=>{
  const t=e.target.closest('button')?.dataset.tool
  if(!t||review)return
  if(t==='add')return elements()
  if(t==='bin')return remove()
  if(['step','note','decision'].includes(t))return insert(t)
  setTool(t)
}))
on('selection',guard(e=>{
  const a=e.target.closest('button')?.dataset.do
  if(a==='clear'){selection=[];render()}
  if(a==='explore')panel(true,'explore')
  if(a==='remember')secondBrain('capture')
  if(a==='delete')remove()
  if(a==='edit')edit(selection[0])
  if(a==='duplicate')duplicate()
  if(a==='insert'){
    const id=selection[0],wire=picked(id)
    const choices=Object.fromEntries(Object.entries(types).filter(([k])=>!['boundary','note'].includes(k)))
    const def=current.model.kind==='flow'?'step':'service'
    form('Insert a module','<small>'+esc(picked(wire.source).label+' → '+picked(wire.target).label)+'</small>'+
      field('Name','label','')+'<label>Type<select name="type">'+options(choices,def)+'</select></label>'+
      field('New outgoing message','message','',140)+'<small>The original connection label and protocol stay on the incoming arrow.</small>',values=>{
      const result=insertOnEdge(current,id,values)
      commit(result.document,result.selection);fit()
    },'Insert module')
  }
  if(a==='more')openSelectionTools()
}))
function connect(id){
  if(!picked(id)||picked(id).source||['note','boundary'].includes(picked(id).type))return
  if(id===startId){toast('Choose a different target module.');return}
  if(!startId){startId=id;selection=[id];$('hint').textContent='Now choose the target';render();return}
  const link=edge(startId,id,'',current.model.kind==='flow'?'flow':'data')
  setTool('pointer');modify(d=>d.model.edges.push(link),[link.id])
}
stage.addEventListener('wheel',e=>{
  e.preventDefault();const r=stage.getBoundingClientRect()
  zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)
},{passive:false})
const hidePeek=gestures(stage,{
  cancel:()=>drop(true),
  zoom,pan:(x,y)=>{view.x+=x;view.y+=y;transform()},
  read:actual,active:()=>!drag&&!dialog.open&&tool==='pointer'&&!review&&view.k<.9
})
let lastTap={}
stage.onpointerdown=guard(e=>{
  if(e.button===2||drag)return
  const id=e.target.closest('[data-id]')?.dataset.id,port=e.target.closest('[data-port]')
  if(!review&&tool==='pointer'&&e.target.closest('[data-info]')){
    selection=[id];render();panel(true,'explore');return
  }
  if(!review&&e.button===0&&!space&&(port||tool==='edge')&&!startId&&id){
    if(tool!=='edge')setTool('edge')
    connect(id)
    if(startId){
      drag={wire:true,pointer:e.pointerId,x:e.clientX,y:e.clientY,start:current,id}
      stage.setPointerCapture(e.pointerId)
    }
    return
  }
  if(!review&&tool==='edge'){connect(id);return}
  const hand=tool==='hand'||e.button===1||space||review
  if(!hand&&id&&e.shiftKey){selection=selection.includes(id)?selection.filter(k=>k!==id):[...selection,id];render();return}
  if(!hand&&id&&!selection.includes(id))selection=[id]
  if(!hand&&!id&&e.shiftKey){
    drag={box:true,x:e.clientX,y:e.clientY,pointer:e.pointerId}
    stage.setPointerCapture(e.pointerId)
    return
  }
  if(!hand&&!id)selection=[]
  const pan=!id||hand
  if(id&&!hand){
    if(lastTap.id===id&&performance.now()-lastTap.time<380){lastTap={};edit(id);return}
    lastTap={id,time:performance.now()}
    if(picked(id).source){render();return}
  }
  drag={id,pan,x:e.clientX,y:e.clientY,view:{...view},start:current,pointer:e.pointerId}
  stage.setPointerCapture(e.pointerId);stage.classList.add('moving')
  render()
})
stage.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.pointer)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(drag.wire){
    if(Math.hypot(x,y)<5&&!drag.path)return
    if(!drag.path){
      const path=drag.path=document.createElementNS('http://www.w3.org/2000/svg','path')
      path.setAttribute('class','link-preview')
      path.setAttribute('marker-end','url(#canvas-tip)')
      stage.append(path)
    }
    const r=stage.getBoundingClientRect()
    const sx=drag.x-r.left,sy=drag.y-r.top,tx=e.clientX-r.left,ty=e.clientY-r.top
    drag.path.setAttribute('d',`M ${sx} ${sy} L ${tx} ${ty}`)
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-id]')
    const obj=target&&picked(target.dataset.id)
    const valid=obj&&!obj.source&&!['boundary','note'].includes(obj.type)&&obj.id!==startId
    drag.target?.classList.remove('link-target')
    drag.target=valid?target:null
    drag.target?.classList.add('link-target')
    $('hint').textContent=valid?'Connect to '+obj.label:'Drag to a target, or release and click it'
    return
  }
  if(drag.box){
    const r=stage.getBoundingClientRect(),a=Math.min(drag.x,e.clientX)-r.left,b=Math.min(drag.y,e.clientY)-r.top
    const width=Math.abs(x),height=Math.abs(y)
    const box=$('marquee')
    box.hidden=false
    Object.assign(box.style,{left:a+'px',top:b+'px',width:width+'px',height:height+'px'})
    drag.ids=[...geometry(current).values()].filter(n=>{
      const left=n.x*view.k+view.x,top=n.y*view.k+view.y
      return n.type!=='boundary'&&left<a+width&&left+n.w*view.k>a&&top<b+height&&top+n.h*view.k>b
    }).map(n=>n.id)
    return
  }
  if(drag.pan){view={...view,x:drag.view.x+x,y:drag.view.y+y};transform();return}
  if(Math.abs(x)+Math.abs(y)<3)return
  lastTap={}
  const draft=structuredClone(drag.start)
  const origin=draft.view.placements.find(p=>p.id===drag.id)
  const snap=storage.read('snap')==='true'&&!e.altKey
  const dx=snap?Math.round((origin.x+x/view.k)/20)*20-origin.x:Math.round(x/view.k)
  const dy=snap?Math.round((origin.y+y/view.k)/20)*20-origin.y:Math.round(y/view.k)
  for(const p of draft.view.placements){
    if(selection.includes(p.id)||selection.includes(picked(p.id).parent)){p.x+=dx;p.y+=dy}
  }
  drag.draft=draft;$('world').innerHTML=scene(draft,selection,true,'canvas-tip')
}
function drop(cancel=false){
  if(!drag)return
  const last=drag;drag=null;stage.classList.remove('moving')
  $('marquee').hidden=true
  if(last.wire){
    last.path?.remove()
    last.target?.classList.remove('link-target')
    if(cancel||last.start!==current||review)setTool('pointer')
    else if(last.target)guard(connect)(last.target.dataset.id)
    else $('hint').textContent='Now choose the target'
    return
  }
  if(last.box&&!cancel&&last.ids)selection=[...new Set([...selection,...last.ids])]
  if(last.draft&&!cancel&&current===last.start&&!review)guard(()=>commit(last.draft))()
  else render()
}
stage.onpointerup=()=>drop()
stage.onpointercancel=()=>drop(true)

document.addEventListener('keydown',guard(e=>{
  if(e.key==='Escape'&&drag){drop(true);return}
  if(dialog.open||$('algorithmLab')?.open||$('brainSpace')?.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||drag)return
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
  if(k==='escape'){
    hidePeek()
    if(review)decide(false)
    else{selection=[];setTool('pointer');render()}
    return
  }
  if(review)return
  if(ctrl){
    if(!['z','y','c','v','s','d','a','g','k','i','e'].includes(k))return
    if(!selection.length&&['c','d'].includes(k))return
    e.preventDefault()
    if(k==='z'&& !e.shiftKey)$('undo').click()
    if(k==='y'||k==='z'&&e.shiftKey)$('redo').click()
    if(k==='k')quick()
    if(k==='i')importer()
    if(k==='e')exporter()
    if(k==='g'&&selection.length)openSelectionTools(e.shiftKey?'ungroup':'group')
    if(k==='c'){copied=fragment(current,selection);toast('Selection copied. Paste into any diagram in this tab.')}
    if(k==='v'&&copied)duplicate(copied)
    if(k==='d')duplicate()
    if(k==='a'){selection=current.model.nodes.map(n=>n.id);render()}
    if(k==='s')saveBlob(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}),current.model.title,'diagram.json')
    return
  }
  if(k===' ')space=true
  if(k==='f')fit(e.shiftKey?selection:[])
  if(k==='p')present()
  if(k==='m')$('toggleMap').click()
  if(k==='?')shortcuts()
  if(k==='/'){e.preventDefault();gallery.browse()}
  if(k==='delete'||k==='backspace')remove()
  if(k==='f2')edit(selection[0])
  if(k==='enter'&&e.target.closest('[data-info]')){
    e.preventDefault();selection=[e.target.closest('[data-info]').dataset.info];render();panel(true,'explore');return
  }
  if(k==='enter'&&e.target.closest('[data-id]')){
    const id=e.target.closest('[data-id]').dataset.id
    if(tool==='edge')connect(id);else{selection=[id];render();edit(id)}
  }
  if(k.startsWith('arrow')&&selection.length){
    e.preventDefault();const amount=e.shiftKey?20:4
    modify(d=>{for(const p of d.view.placements)if(selection.includes(p.id)||selection.includes(picked(p.id).parent)){
      p.x+=amount*((k==='arrowright')-(k==='arrowleft'));p.y+=amount*((k==='arrowdown')-(k==='arrowup'))
    }})
  }
  const t=({v:'pointer',h:'hand',a:'add',r:'step',d:'decision',n:'note',c:'edge'})[k]
  if(t)one(`[data-tool="${t}"]`).click()
}))
window.onkeyup=e=>{if(e.key===' ')space=false}
window.onblur=()=>{space=false;drop(true)}
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(fit,130)})

// Proposals are previews until explicitly applied. Never auto-apply a remote change.
function offer(result,ticket=null,base=current){
  check(current===base&&!review&&!drag&&!dialog.open,'This diagram changed or is busy. Request the edit again.')
  if(result.question){say(result.question);panel(true,'chat');return}
  validate(result.next)
  const {added,removed,modified}=changes(base,result.next)
  const names=removed.map(o=>o.label||'connection').join(', ')
  $('summary').textContent=`${ticket?'MCP · ':''}+${added.length} added · ${modified.length} changed · ${removed.length} removed`
  $('extra').textContent=[names?'Removing '+names:'',...(result.assumptions||[])].filter(Boolean).join(' · ')
  const notes=[...added,...modified].filter(n=>n.type&&n.notes!==undefined&&n.notes!==base.model.nodes.find(o=>o.id===n.id)?.notes)
  if(notes.length){
    const details=document.createElement('details')
    details.innerHTML='<summary>Review changed notes ('+notes.length+')</summary>'+notes.map(n=>'<b>'+esc(n.label)+'</b><p class="notes">'+esc(n.notes||'Notes cleared')+'</p>').join('')
    $('extra').append(details)
  }
  review={...result,base,ticket,removed:removed.length,marked:[...added,...modified].map(o=>o.id)}
  $('preview').hidden=false
  if(small())panel(false)
  render();fit()
}
function decide(accept){
  if(!review)return
  const {next,ticket,removed,base}=review
  if(accept&&removed>Math.min(5,(base.model.nodes.length+base.model.edges.length)*.25)&&!confirm('Delete '+removed+' nodes or connections?'))return
  review=null;$('preview').hidden=true
  if(accept&&current===base){
    if(next.id!==base.id)openDocument(next)
    else commit(next,[])
    link.finish(ticket,'accepted')
    toast('Changes applied')
  }else{
    link.finish(ticket,'rejected');render()
  }
  fit()
}
on('reject',()=>decide(false));on('accept',()=>decide(true))
function panel(open,tab){
  $('panel').hidden=!open;$('assistant').setAttribute('aria-expanded',String(open))
  if(tab){
    $('mcp').hidden=tab!=='mcp';$('chat').hidden=tab!=='chat'
    $('explore').hidden=tab!=='explore';$('review').hidden=tab!=='review'
    for(const t of qa('.tabs button[data-tab]'))t.classList.toggle('active',t.dataset.tab===tab)
  }
  explorer.update(actual(),selection,!!review)
  inspector.update(actual(),selection,!!review)
  fit()
}
on('assistant',()=>panel($('panel').hidden))
for(const b of qa('[data-tab]'))b.onclick=()=>panel(true,b.dataset.tab)
one('[data-action="close-panel"]').onclick=()=>panel(false)
function say(s,me=false){
  const el=document.createElement('p');el.textContent=s
  if(me)el.className='me'
  $('history').append(el)
  if($('history').childElementCount>3)$('intro').hidden=true
  $('chatroll').scrollTop=$('chatroll').scrollHeight
}
const provider=$('provider')
function describeProviders(c){
  if(!c.copilot)return 'Copilot is off for this session. You can still share this diagram with your agent.'
  const states={ready:'Signed in',login:'Sign in with the CLI',missing:'CLI not found',unknown:'Sign-in status unknown'}
  return ['codex','claude'].map(id=>{
    const state=c.states?.[id]||(c.providers.includes(id)?'unknown':'missing')
    return (id==='codex'?'Codex':'Claude Code')+' · '+states[state]
  }).join('\n')
}
const link=bridge({
  snapshot:()=>({document:current,selection}),
  onChange(c){
    $('pairing').hidden=!!c;$('connected').hidden=!c
    one('.connect').classList.toggle('online',!!c)
    $('status').textContent=c?'MCP connected':'Connect to this computer'
    $('notice').textContent=''
    if(c){
      $('online').textContent=describeProviders(c)
      if(c.providers.length&&!c.providers.includes(provider.value)){
        provider.value=c.providers[0];updateInput()
      }
    }else{
      $('share').checked=false
      if(review?.ticket)decide(false)
    }
  },
  onOffer(o){
    check(current.id===o.documentId&&current.revision===o.baseRevision&&$('share').checked&&!activeJob,'This MCP proposal is out of date.')
    offer(propose(current,o.proposal,selection),o.ticket)
  },
  onError(msg){$('notice').textContent=msg;toast(msg)}
})
function command(){
  const codex=$('client').value==='codex'
  const start=codex?'codex mcp add diagrams --':'claude mcp add --transport stdio --scope user diagrams --'
  const ai=$('allowAI').checked?' --copilot':''
  const launch=/Windows/i.test(navigator.userAgent)?'cmd /c npx':'npx'
  $('command').textContent=start+' '+launch+' --yes github:untxen/Diagrams#main --port='+$('port').value+ai
}
$('client').onchange=()=>{
  $('port').value=$('client').value==='codex'?'4178':'4179';command()
}
$('allowAI').onchange=$('port').onchange=command
on('copycmd',async()=>{
  try{await navigator.clipboard.writeText($('command').textContent);toast('Command copied')}
  catch{toast('Select the command and copy it manually.')}
})
$('pair').onsubmit=async e=>{
  e.preventDefault();const button=one('#pair button');button.disabled=true
  $('notice').textContent='Connecting…'
  try{
    await link.pair($('port').value,$('pin').value,$('remember').checked)
    $('pin').value='';toast('Tab paired')
  }catch(err){$('notice').textContent=err.message}
  finally{button.disabled=false}
}
$('share').onchange=()=>link.share($('share').checked)
on('refresh',async()=>{
  $('refresh').disabled=true
  try{await link.refresh()}catch{$('notice').textContent='Unable to refresh. Check your agent session.'}
  finally{$('refresh').disabled=false}
})
on('disconnect',()=>{halt();link.disconnect()})
window.addEventListener('pagehide',()=>{halt();link.leave()})
function resetSubmit(){
  $('submit').innerHTML=icon('send');$('submit').title='Send (Enter)';$('submit').setAttribute('aria-label','Send (Enter)')
  provider.disabled=false;input.disabled=false
}
function updateInput(){
  input.placeholder=provider.value==='local'?'Web → API → Database':'Describe a diagram or an edit…'
  storage.set('provider',provider.value)
  showIdeas(true)
}
provider.onchange=updateInput
function suggestion(text,i,action){
  const b=document.createElement('button')
  b.innerHTML=icon(i)+esc(text)+icon('arrow',15)
  b.onclick=action||(()=>{input.value=text;input.focus()})
  $('ideas').append(b)
}
let renderedIdeas=''
function showIdeas(force=false){
  const key=current.id+'-'+current.revision+'-'+provider.value
  if(!force&&renderedIdeas===key)return
  renderedIdeas=key
  const t=lookup(current.templateId),local=provider.value==='local'
  const start=current.model.nodes.find(n=>['broker','service','component','gateway','system','class','step'].includes(n.type))||current.model.nodes.find(n=>n.type!=='boundary'&&n.type!=='note')
  $('intro').querySelector('h2').textContent=t?'Customize this template':'What would you like to draw?'
  const ref=t?.category==='C4'?t.title:t?t.author+' · '+t.title:''
  $('guide').textContent=(ref?ref+'. ':'')+(local?'Use arrows to draw, + to extend, or type “help” for local commands. Connect Codex or Claude Code for free-form edits.':'Describe a change in plain English. You can review it on the canvas before applying it.')
  $('ideas').replaceChildren()
  const tool=labFor(t)
  if(tool)suggestion(tool.label,tool.icon,()=>lab(tool.id))
  else if(local)suggestion('Discover examples and labs','compass',tour)
  if(t&&$('explore'))suggestion(t.levels?'Explore levels and modules':'Explore modules and connections','layout',()=>panel(true,'explore'))
  if(local){
    if(start)suggestion('Explain '+start.label,'info',()=>{input.value='Explain '+start.label;$('ask').requestSubmit()})
    if(start)suggestion('+ '+start.label+' → '+(current.model.kind==='ot'?'Historian':'Metrics'),'plus')
    suggestion('Web → API → PostgreSQL','service')
  }else if(start){
    suggestion('Add monitoring to '+start.label+' without moving existing nodes.','scada')
    suggestion('Add a failure path and label the new connections.','decision')
  }else{
    suggestion('Draw a video streaming service with an edge cache.','service')
    suggestion('Model a checkout API and a payment worker.','layout')
  }
  suggestion('Browse templates','system',gallery.browse)
}
input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('ask').requestSubmit()}
}
function answerLocal(text){
  const search=text.match(/^(?:find|browse|search)(?: templates)? (.+)$/i)
  if(search&&!/→|->/.test(text)){gallery.collection('All',search[1]);input.value='';return true}
  const answer=localQuestion(current,text,selection)
  if(!answer)return false
  input.value=''
  say(text,true)
  say(answer.answer)
  const {id,revision}=current
  const next=(label,action)=>{
    const button=document.createElement('button')
    button.className='border'
    button.textContent=label
    button.onclick=guard(()=>{
      check(current.id===id&&revision===current.revision&&!review,'The diagram has changed. Run this command again.')
      action()
    })
    $('history').append(button)
    $('chatroll').scrollTop=$('chatroll').scrollHeight
  }
  const play=()=>present(answer.ids,answer.title,answer.path)
  if(answer.play)play()
  else if(answer.route)next('Play this path',play)
  if(answer.review)next('Show checks',()=>panel(true,'review'))
  if(answer.module)next('Explore module',()=>{selection=answer.ids;render();panel(true,'explore');fit(selection)})
  return true
}
$('ask').onsubmit=async e=>{
  e.preventDefault()
  if(activeJob){halt();say('Request canceled.');return}
  const text=input.value.trim()
  if(!text||review){input.focus();return}
  try{
    if(provider.value==='local'&&answerLocal(text))return
    const codeType=text.split(/\s+/)[0].toLowerCase().replace(/-beta$|-v2$/,'')
    if(provider.value==='local'&&(text.includes('\n')||/^(?:graph|flowchart)$/i.test(codeType))&&
      (codeType==='graph'||chartStarters.some(c=>c.source.split(/\s+/)[0].toLowerCase().replace(/-beta$|-v2$/,'')===codeType))){
      charts({source:text,chart:chartFor(text).id});return
    }
    const request=text.match(/^(?:use|open|start with|load) (?:the )?(.+?)(?: template)?[.!]?$/i)
    if(request){
      const name=request[1].toLowerCase().replace(/^transformers$/,'transformer')
      const chart=chartStarters.find(c=>[c.id,c.name.toLowerCase()].includes(name.replace(/^mermaid /,'')))
      if(chart&&(name.startsWith('mermaid ')||!lookup(name))){charts({chart:chart.id});input.value='';return}
      const matches=searchTemplates(name)
      const direct=lookup(name)||lookup(name.replaceAll(' ','-'))
      if(direct){gallery.open(direct.id);if(small())panel(false);return}
      const exact=matches.find(t=>t.id===name||t.title.toLowerCase()===name||t.author.toLowerCase()===name)
      if(exact||matches.length===1){
        gallery.open((exact||matches[0]).id)
        if(small())panel(false)
        return
      }
    }
    if(provider.value==='local'){
      if(request&&!/→|->/.test(text)){
        gallery.collection('All',request[1])
        input.value='';return
      }
      if(text.startsWith('+')){
        offer(extend(current,text.slice(1).trim(),selection))
        input.value='';return
      }
      const d=chain(text,text.replace(/[\n;]+/g,' · ').slice(0,65))
      if(current.model.nodes.length){
        // A chain opens as a separate document. Existing work is retained.
        if(openDocument(d)===false)return
      }else commit({...d,id:current.id},[])
      fit();input.value='';say('Diagram created locally. Open Documents to return to earlier diagrams.')
      if(small())panel(false)
      return
    }
    const p=provider.value
    if(!link.capabilities?.providers.includes(p)){
      $('client').value=p;$('client').onchange()
      panel(true,'mcp');$('notice').textContent=link.capabilities?'Check the provider status above.':'Pair your agent and enable the selected provider.'
      return
    }
    const name=p==='codex'?'Codex':'Claude Code'
    const proceed=await new Promise(resolve=>{
      show('Send to '+name+'?', '<p>Your prompt, diagram including implementation notes, and selection will go to '+name+'. This may use your account quota.</p><div class="bar"><button id="cancelSend" class="border">Cancel</button><button id="confirmSend" class="primary">Send to '+name+'</button></div>')
      dialog.addEventListener('close',()=>resolve(dialog.returnValue==='send'),{once:true})
      dialog.returnValue=''
      on('cancelSend',()=>dialog.close())
      on('confirmSend',()=>dialog.close('send'))
    })
    if(!proceed||review||activeJob)return
    const base=current, scope=[...selection], task=activeJob=new AbortController()
    $('submit').innerHTML=icon('stop');$('submit').title='Stop';$('submit').setAttribute('aria-label','Stop')
    provider.disabled=true;input.disabled=true;say(text,true)
    try{
      const answer=await link.ask(p,text,task.signal)
      if(activeJob!==task)return
      offer(propose(base,answer,scope),null,base);input.value=''
    }catch(err){if(!task.signal.aborted)say(err.message)}
    finally{if(activeJob===task){resetSubmit();activeJob=null}}
  }catch(err){say(err.message)}
}
if(window.top!==window.self){
  document.body.textContent='Open Diagrams in a separate tab.'
}else{
  const saved=storage.read('provider')
  if(['codex','claude','local'].includes(saved))provider.value=saved
  command()
  const last=storage.read('last')
  if(last){try{current=restore(last)}catch{toast('Could not restore the last diagram.')}}
  const params=new URL(location.href).searchParams
  const requested=params.get('template')
  if(lookup(requested)&&(performance.getEntriesByType('navigation')[0]?.type!=='reload'||current.templateId!==requested))current=createTemplate(requested)
  seriesId=readLibrary().find(s=>s.id===current.id)?.seriesId||current.id
  updateInput()
  const tab=params.get('view')
  const sidebar=['explore','review','mcp'].includes(tab)
  persist();setTool('pointer');render();panel(sidebar||!small(),sidebar?tab:'chat')
  const starter=chartStarters.find(c=>c.id===params.get('chart'))
  if(starter)charts({chart:starter.id})
  else if(tab==='discover')tour()
  else if(tab==='algorithms')algorithms()
  else if(tab==='brain'){
    const hash=new URLSearchParams(location.hash.slice(1))
    const run=hash.get('lesson')
    if(run)history.replaceState(null,'',location.pathname+location.search)
    secondBrain(run?'lesson':'home',run)
  }
  else if(params.has('library'))gallery.collection(params.get('library'))
  else if(['vectors','rack'].includes(tab))lab(tab)
  else if(tab==='play'&&current.model.edges.length){
    const paths=pathsFor(current)
    const preferred=paths[Number(params.get('flow'))-1]
    guard(()=>present([],preferred?.label,preferred))()
  }
  window.addEventListener('pageshow',()=>link.resume())
}
