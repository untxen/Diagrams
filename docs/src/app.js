import {empty,types,kinds,links,node,edge,free,chain,extend,propose,changes,example,validate,check,uid,W,H} from './model.js?v=0.3.0'
import {icon,esc,vector,scene,bounds,geometry} from './draw.js?v=0.3.0'
import {bridge} from './bridge.js?v=0.3.0'
import {libraryUI} from './library.js?v=0.3.0'
import {createExplorer} from './explore.js?v=0.3.0'
import {addReferenceNotes} from './platforms.js?v=0.3.0'
import {lookup,createTemplate,searchTemplates,orient,arrange} from './templates.js?v=0.3.0'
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
const storage={
  read(k){try{return localStorage.getItem(settings+k)}catch{return null}},
  set(k,v){try{localStorage.setItem(settings+k,v);return true}catch{return false}}
}
function toast(text){
  clearTimeout(flash);$('toast').textContent=text;$('toast').hidden=false
  flash=setTimeout(()=>{if($('toast'))$('toast').hidden=true},4100)
}
function guard(fn){
  return (...args)=>{try{return fn(...args)}catch(e){toast(e.message)}}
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
  $('saved').textContent=ok?'Saved':'Unsaved'
  $('saved').className=ok?'ok':'err'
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
function openDocument(d,series){
  validate(d);halt()
  if(review)decide(false)
  if($('share').checked){$('share').checked=false;link.share(false)}
  seriesId=series||readLibrary().find(s=>s.id===d.id)?.seriesId||d.id
  current=d;previous=[];following=[];selection=[];copied=null
  const url=new URL(location.href)
  if(d.templateId&&lookup(d.templateId))url.searchParams.set('template',d.templateId)
  else url.searchParams.delete('template')
  history.replaceState(null,'',url)
  input.value='';$('history').replaceChildren();$('intro').hidden=false
  persist();setTool('pointer');render();fit()
}
function commit(d,select=selection){
  check(!review,'Apply or discard the proposal first')
  validate(d);previous.push(current)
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
  dialog.classList.toggle('library',title==='Template library')
  $('content').onclick=null;$('caption').textContent=title;$('content').innerHTML=html
  if(!dialog.open)dialog.showModal()
}
on('close',()=>dialog.close())
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()})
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
function documents(){
  library=readLibrary()
  show('Documents',btn('rename','Rename','text')+btn('open','Open JSON file','open')+btn('import','Paste JSON from agent','copy')+
    '<h3>On this browser</h3>'+library.map(o=>btn('load:'+o.id,o.title)).join(''))
  one('#content').onclick=guard(e=>{
    const action=e.target.closest('button')?.dataset.go
    if(!action)return
    dialog.close()
    if(action==='rename')form('Rename',field('Name','title',current.model.title,100),b=>modify(d=>d.model.title=b.title.trim()))
    if(action==='open')importFile()
    if(action==='import')form('Paste a diagram or proposal','<label>JSON<textarea rows="9" name="json" required></textarea></label>',b=>importJSON(b.json),'Review')
    if(action.startsWith('load:'))openDocument(restore(action.slice(5)))
  })
}
function importJSON(s){
  check(new Blob([s]).size<=2097152,'Maximum file size is 2 MiB')
  const d=JSON.parse(s)
  if(d?.schemaVersion){validate(d);openDocument({...d,id:uid('d')})}
  else offer(propose(current,d,selection))
}
function importFile(){
  const f=document.createElement('input');f.type='file';f.accept='.json'
  f.onchange=async()=>{
    try{if(f.files.length){check(f.files[0].size<=2097152,'Maximum file size is 2 MiB');importJSON(await f.files[0].text())}}
    catch(e){toast(e.message)}
  }
  f.click()
}
function exportBlob(data,suffix){
  const a=document.createElement('a');a.href=URL.createObjectURL(data)
  a.download=current.model.title.replace(/[^\p{L}\p{N} _-]/gu,'')+'.'+suffix
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function download(kind){
  if(kind==='json')return exportBlob(new Blob([JSON.stringify(current,null,2)],{type:'application/json'}),'diagram.json')
  const svg=new Blob([vector(current)],{type:'image/svg+xml;charset=utf-8'})
  if(kind==='svg')return exportBlob(svg,'svg')
  const img=new Image(),url=URL.createObjectURL(svg)
  try{
    img.src=url;await img.decode()
    check(img.width*img.height<=8000000&&Math.max(img.width,img.height)<8100,'Image too large. Try exporting an SVG.')
    const canvas=document.createElement('canvas')
    canvas.width=img.width*2;canvas.height=img.height*2
    const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height)
    const png=await new Promise(r=>canvas.toBlob(r));check(png,'Could not export the image');exportBlob(png,'png')
  }finally{URL.revokeObjectURL(url)}
}
on('files',documents);on('doc',documents)
on('export',()=>{
  show('Export diagram',btn('json','Editable diagram · JSON')+btn('svg','Vector graphic · SVG','twin')+btn('png','Image · PNG 2×','scada'))
  $('content').onclick=e=>{
    const go=e.target.closest('button')?.dataset.go
    if(go){dialog.close();download(go).catch(e=>toast(e.message))}
  }
})
on('new',()=>form('New diagram',field('Name','title','Untitled',100)+`<label>Type<select name="kind">${options(kinds,'architecture')}</select></label>`,b=>openDocument(empty(b.title.trim(),b.kind)),'Create'))
const gallery=libraryUI({dialog,content:$('content'),show,openDocument,restore,readLibrary})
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
},id=>gallery.open(id,seriesId),edit)
if($('explore'))one('[data-tab="explore"]').hidden=false
on('gallery',gallery.browse)
on('undo',()=>historyMove(previous,following));on('redo',()=>historyMove(following,previous))
for(const [id,direction] of [['horizontal','LR'],['vertical','TB']]){
  on(id,guard(()=>{
    if(current.view.direction!==direction)modify(d=>orient(d,direction))
    fit()
  }))
}
on('layout',guard(()=>{modify(arrange);fit()}))
function transform(){
  $('world').setAttribute('transform',`translate(${view.x},${view.y}) scale(${view.k})`)
  $('percent').textContent=Math.round(100*view.k)+'%'
}
function fit(){
  const b=bounds(geometry(actual()).values(),8),w=stage.clientWidth,h=stage.clientHeight
  const touch=innerWidth<600, dx=touch?0:56, dy=touch?(actual().templateId?-12:-65):0
  const k=Math.max(.05,Math.min(1.48,(w-dx-(touch?22:54))/b.w,(h-(touch?260:180))/b.h))
  view={x:(w+dx)/2-(b.x+b.w/2)*k,y:(h+dy)/2-(b.y+b.h/2)*k,k}
  transform()
}
function zoom(f,x=stage.clientWidth/2,y=stage.clientHeight/2){
  const k=Math.max(.05,Math.min(4,view.k*f))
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
  const d=actual(),m=d.model,locked=!!review
  gallery.origin(d,locked,seriesId)
  if(!locked)showIdeas()
  $('name').textContent=m.title;document.title=m.title+' · Diagrams'
  $('counts').textContent=`${kinds[m.kind]}  ·  ${m.nodes.filter(n=>n.type!=='boundary').length} nodes  ·  ${m.edges.length} connections`
  $('horizontal').setAttribute('aria-pressed',String(d.view.direction==='LR'))
  $('vertical').setAttribute('aria-pressed',String(d.view.direction==='TB'))
  $('world').innerHTML=scene(d,locked?review.marked:selection,true)
  explorer.update(d,selection,locked)
  $('welcome').hidden=!!m.nodes.length||locked
  $('undo').disabled=!previous.length||locked;$('redo').disabled=!following.length||locked
  for(const el of qa('#toptools button,#palette button,#files,#doc,#new,#export,#submit,#share'))el.disabled=locked
  $('selection').hidden=!selection.length||locked
  const first=picked(selection[0])
  $('scope').textContent=first&&!locked?'Selection · '+selection.map(id=>picked(id)?.label||'Connection').join(', '):''
  if(first&&!locked){
    $('selection').innerHTML=(selection.length===1?`<button data-do="edit">${icon('text')}Edit</button>`:'')+
      (selection.length===1&&$('explore')?`<button data-do="explore">${icon('info')}Explore</button>`:'')+
      (first.source?'':`<button data-do="duplicate" title="Duplicate">${icon('copy')}</button>`)+
      `<button data-do="delete" title="Delete">${icon('bin')}</button><button data-do="clear" title="Clear selection">${icon('close')}</button>`
  }
  transform()
}
function edit(id){
  if(review)return
  const obj=picked(id);if(!obj)return
  const n=!obj.source, pinned=current.view.placements.find(p=>p.id===id)?.pinned
  const list=Object.fromEntries(current.model.nodes.filter(m=>!['note','boundary'].includes(m.type)).map(m=>[m.id,m.label]))
  const groups=current.model.nodes.filter(m=>m.type==='boundary'&&m.id!==id)
  const parent=groups.length?`<label>Boundary<select name="parent">${options({'':'None',...Object.fromEntries(groups.map(g=>[g.id,g.label]))},obj.parent)}</select></label>`:''
  const fields=n?field('Technology or category','technology',obj.technology,140)+field('Canvas caption','detail',obj.detail,140)+
    `<label>Implementation notes<textarea name="notes" placeholder="Explain this module, its data, interfaces and design decisions…" rows="5" maxlength="4000">${esc(obj.notes||'')}</textarea></label><small>Visible in Explore and editable JSON. Included when sharing with Copilot or MCP.</small>`+
    parent+`<label class="inline"><input name="pin" type="checkbox" ${pinned?'checked':''}> Keep position when arranging</label>`:
    field('Protocol','protocol',obj.protocol,140)+`<label>Source<select name="source">${options(list,obj.source)}</select></label><label>Target<select name="target">${options(list,obj.target)}</select></label>`
  form(n?'Edit node':'Edit connection',field('Label','label',obj.label,n?80:140)+`<label>Type<select name="type">${options(n?types:links,obj.type)}</select></label>`+fields,b=>{
    modify(d=>{
      const item=(n?d.model.nodes:d.model.edges).find(o=>o.id===id)
      if(n)d.view.placements.find(p=>p.id===id).pinned=!!b.pin
      delete b.pin;Object.assign(item,b)
    })
  })
}
function insert(type){
  const n=node(type,types[type]),x=(stage.clientWidth/2-view.x)/view.k-W/2,y=(stage.clientHeight/2-view.y)/view.k-H/2
  modify(d=>{
    d.model.nodes.push(n);d.view.placements.push({id:n.id,...free(d.view.placements,x,y),pinned:false})
  },[n.id])
  fit();edit(n.id)
}
function elements(){
  show('Add node','<div class="items">'+Object.entries(types).map(([k,v])=>btn(k,v,k)).join('')+'</div>')
  $('content').onclick=guard(e=>{
    const type=e.target.closest('button')?.dataset.go
    if(type){dialog.close();insert(type)}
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
function duplicate(ids=selection){
  const nodes=current.model.nodes.filter(n=>ids.includes(n.id));if(!nodes.length)return
  const keys=new Map(nodes.map(n=>[n.id,uid()]))
  modify(d=>{
    for(const n of nodes){
      const p=d.view.placements.find(p=>p.id===n.id)
      d.model.nodes.push({...n,id:keys.get(n.id),parent:keys.get(n.parent)||n.parent})
      d.view.placements.push({id:keys.get(n.id),...free(d.view.placements,p.x+28,p.y+128),pinned:false})
    }
    for(const e of current.model.edges)if(keys.has(e.source)&&keys.has(e.target))d.model.edges.push({...e,id:uid('e'),source:keys.get(e.source),target:keys.get(e.target)})
  },[...keys.values()]);fit()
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
  if(a==='delete')remove()
  if(a==='edit')edit(selection[0])
  if(a==='duplicate')duplicate()
}))
function connect(id){
  if(!picked(id)||picked(id).source||['note','boundary'].includes(picked(id).type))return
  if(!startId){startId=id;selection=[id];$('hint').textContent='Now choose the target';render();return}
  const link=edge(startId,id,'',current.model.kind==='flow'?'flow':'data')
  setTool('pointer');modify(d=>d.model.edges.push(link),[link.id])
}
stage.addEventListener('wheel',e=>{
  e.preventDefault();const r=stage.getBoundingClientRect()
  zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)
},{passive:false})
let lastTap={}
stage.onpointerdown=guard(e=>{
  if(e.button===2||drag)return
  const id=e.target.closest('[data-id]')?.dataset.id,port=e.target.closest('[data-port]')
  if(!review&&tool==='pointer'&&e.target.closest('[data-info]')){
    selection=[id];render();panel(true,'explore');return
  }
  if(!review&&port){setTool('edge');connect(id);return}
  if(!review&&tool==='edge'){connect(id);return}
  const hand=tool==='hand'||e.button===1||space||review
  if(!hand&&id&&e.shiftKey){selection=selection.includes(id)?selection.filter(k=>k!==id):[...selection,id];render();return}
  if(!hand&&id&&!selection.includes(id))selection=[id]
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
  if(drag.pan){view={...view,x:drag.view.x+x,y:drag.view.y+y};transform();return}
  if(Math.abs(x)+Math.abs(y)<3)return
  lastTap={}
  const draft=structuredClone(drag.start)
  for(const p of draft.view.placements){
    if(selection.includes(p.id)||selection.includes(picked(p.id).parent)){p.x+=Math.round(x/view.k);p.y+=Math.round(y/view.k)}
  }
  drag.draft=draft;$('world').innerHTML=scene(draft,selection,true)
}
function drop(cancel=false){
  if(!drag)return
  const last=drag;drag=null;stage.classList.remove('moving')
  if(last.draft&&!cancel&&current===last.start&&!review)guard(()=>commit(last.draft))()
  else render()
}
stage.onpointerup=()=>drop()
stage.onpointercancel=()=>drop(true)

document.addEventListener('keydown',guard(e=>{
  if(dialog.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||drag)return
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
  if(k==='escape'){
    if(review)decide(false)
    else{selection=[];setTool('pointer');render()}
    return
  }
  if(review)return
  if(ctrl){
    if(!['z','y','c','v','s','d','a'].includes(k))return
    if(!selection.length&&['c','d'].includes(k))return
    e.preventDefault()
    if(k==='z'&& !e.shiftKey)$('undo').click()
    if(k==='y'||k==='z'&&e.shiftKey)$('redo').click()
    if(k==='c')copied=[...selection]
    if(k==='v'&&copied)duplicate(copied)
    if(k==='d')duplicate()
    if(k==='a'){selection=current.model.nodes.map(n=>n.id);render()}
    if(k==='s')download('json')
    return
  }
  if(k===' ')space=true
  if(k==='f')fit()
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
  if(result.question){say(result.question);return}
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
    if($('explore'))$('explore').hidden=tab!=='explore'
    for(const t of qa('.tabs button[data-tab]'))t.classList.toggle('active',t.dataset.tab===tab)
  }
  explorer.update(actual(),selection,!!review)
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
  $('guide').textContent=(ref?ref+'. ':'')+(local?'Use arrows for a new diagram or + to extend this one. Connect Codex or Claude Code for plain English edits.':'Describe a change in plain English. You can review it on the canvas before applying it.')
  $('ideas').replaceChildren()
  if(t&&$('explore'))suggestion(t.levels?'Explore levels and modules':'Explore modules and connections','layout',()=>panel(true,'explore'))
  if(local){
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
$('ask').onsubmit=async e=>{
  e.preventDefault()
  if(activeJob){halt();say('Request canceled.');return}
  const text=input.value.trim()
  if(!text||review){input.focus();return}
  try{
    const request=text.match(/^(?:use|open|start with|load) (?:the )?(.+?)(?: template)?[.!]?$/i)
    if(request){
      const name=request[1].toLowerCase().replace(/^transformers$/,'transformer')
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
      if(text.startsWith('+')){
        offer(extend(current,text.slice(1).trim(),selection))
        input.value='';return
      }
      const d=chain(text,text.replace(/[\n;]+/g,' · ').slice(0,65))
      if(current.model.nodes.length){
        // A chain opens as a separate document. Existing work is retained.
        openDocument(d)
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
  const requested=new URL(location.href).searchParams.get('template')
  if(lookup(requested)&&(performance.getEntriesByType('navigation')[0]?.type!=='reload'||current.templateId!==requested))current=createTemplate(requested)
  seriesId=readLibrary().find(s=>s.id===current.id)?.seriesId||current.id
  updateInput()
  persist();setTool('pointer');render();panel(!small(),'chat')
  window.addEventListener('pageshow',()=>link.resume())
}
