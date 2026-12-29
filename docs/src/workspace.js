import {icon,esc,vector} from './draw.js?v=0.5.0'
import {changes,check,validate,themes,routes,shapes,example} from './model.js?v=0.5.0'
import {copyDocument,saveBlob} from './transfer.js?v=0.5.0'
import {lookup,createTemplate} from './templates.js?v=0.5.0'
import {readDrafts} from './mermaid-studio.js?v=0.5.0'
import {align,group,ungroup,selectedNodes,setPins} from './editing.js?v=0.5.0'

const option=(id,label,art='file')=>`<button data-action="${id}" class="option">${icon(art)}${esc(label)}</button>`
const select=(options,v)=>Object.entries(options).map(([k,s])=>`<option value="${k}" ${v===k?'selected':''}>${esc(s)}</option>`).join('')

const $=id=>document.getElementById(id)
export function workspace(api){
  const {show,dialog,current,storage,readLibrary,restore,open,charts,importer,versions,rename,saveTemplate}=api
  const library=readLibrary(),drafts=readDrafts(storage)
  show('Documents',`<div class="items">
    ${option('rename','Rename','text')}${option('copy','Make a copy','copy')}
    ${option('history','Versions','clock')}${option('template','Save as template','star')}
    ${option('import','Import file or text','open')}${option('proposal','Paste agent JSON','code')}
    </div>
    ${current.model.nodes.length?option('spec','Edit as a Markdown specification','code'):''}
    <div class="bar"><strong>Saved in this browser</strong><div class="fill"></div><button id="restoreZip" title="Add documents from a Diagrams backup">Restore ZIP</button><button id="backup" title="Download the workspace, including named versions and templates">${icon('export',15)} Back up</button></div>
    <input id="zipFile" type="file" accept=".zip,application/zip" hidden>
    <label class="find">${icon('search')}<input id="findDocument" type="search" placeholder="Find a diagram or draft" aria-label="Find a diagram or draft"></label>
    <div class="local-list"></div><small role="alert" id="workspaceWarning"></small>`)
  dialog.classList.add('workspace-dialog')
  const list=dialog.querySelector('.local-list')
  function refresh(){
    const match=s=>s.toLowerCase().includes($('findDocument').value.trim().toLowerCase())
    list.innerHTML=library.map((item,i)=>match(item.title)?`<button data-doc="${i}" class="${item.id===current.id?'active':''}">${icon('file')}<span>${esc(item.title)}</span><small>${item.id===current.id?'Current':esc(lookup(item.templateId)?.author||'Canvas')}</small></button>`:'').join('')+
      drafts.map((draft,i)=>match(draft.name)?`<button data-mmd="${i}">${icon('code')}<span>${esc(draft.name)}</span><small>Mermaid</small></button>`:'').join('')||'<small>No matching documents.</small>'
  }
  $('findDocument').oninput=refresh
  refresh()
  const warning=$('workspaceWarning')
  $('zipFile').onchange=async e=>{
    const f=e.target.files[0]
    e.target.value=''
    if(!f)return
    try{
      check(f.size<=32*1024*1024,'Choose a Diagrams backup of up to 32 MiB.')
      const {previewBackup}=await import('./backup.js?v=0.5.0')
      const backup=previewBackup(await f.arrayBuffer())
      if(!warning.isConnected||!dialog.open)return
      if(!confirm('Add copies to this browser? Existing documents and rack plans stay in place.\n\n'+backup.summary))return
      const skipped=backup.apply(storage)
      workspace(api)
      $('workspaceWarning').textContent=skipped?'Restored. Kept '+skipped+' existing rack plan(s).':'Restored as new copies.'
    }catch(error){warning.textContent=error.message}
  }
  $('content').onclick=async e=>{
    const b=e.target.closest('button')
    if(!b)return
    const a=b.dataset
    try{
      if(b.id==='restoreZip')return $('zipFile').click()
      if(b.id==='backup'){
        const {makeBackup}=await import('./backup.js?v=0.5.0')
        if(!warning.isConnected||!dialog.open)return
        const archive=makeBackup(api)
        if(confirm('Download a workspace ZIP with implementation notes and favorites?\n\n'+archive.summary))saveBlob(archive.blob,'Diagrams backup','zip')
        return
      }
      if('doc' in a){
        const id=library[a.doc].id
        if(id!==current.id)open(restore(id))
        dialog.close()
      }
      if('mmd' in a)charts({draft:drafts[a.mmd]})
      if(a.action==='rename')rename()
      if(a.action==='history')versions()
      if(a.action==='spec')importer('edit')
      if(a.action==='import')importer()
      if(a.action==='proposal')importer('json')
      if(a.action==='template')saveTemplate()
      if(a.action==='copy'){
        const next=copyDocument(current)
        next.model.title=(current.model.title.slice(0,92)+' copy').trim()
        open(next);dialog.close()
      }
    }catch(err){warning.textContent=err.message}
  }
}

export function comparison(before,after){
  const {added,removed,modified}=changes(before,after)
  const prior=new Map(before.view.placements.map(p=>[p.id,p]))
  const moved=after.view.placements.filter(p=>{
    const old=prior.get(p.id)
    return old&&(old.x!==p.x||old.y!==p.y||old.pinned!==p.pinned||old.shape!==p.shape)
  })
  const settings=['theme','direction','routing'].filter(k=>before.view[k]!==after.view[k])
  if(before.model.title!==after.model.title)settings.push('title')
  if(JSON.stringify(before.view.walks)!==JSON.stringify(after.view.walks))settings.push('guided paths')
  return {added,removed,modified,moved,settings}
}
export function versions({current,show,storage,dialog,open,commit,fit}){
  const key='history.'+current.id
  let prior=storage.read(key),saved=[]
  try{saved=JSON.parse(prior||'[]').filter(item=>validate(item.document)&&item.document.id===current.id)}catch{throw Error('Could not read the named versions for this document.')}
  const template=lookup(current.templateId)
  const base=template?[{name:'Original template',document:createTemplate(template.id)}]:[]
  const all=()=>[...saved,...base]
  show('Versions',`<div class="bar version-add"><input id="snapshotName" placeholder="Name this version" aria-label="Version name" maxlength="80"><button id="snapshotSave" class="primary">Save version</button></div>
    <small>Named versions include your notes and stay in this browser. Restore a version to the canvas or open it as a new document.</small>
    <section id="diff"></section><div role="status" id="versionMsg"></div>`)
  dialog.classList.add('versions-dialog')
  const body=$('diff'),msg=$('versionMsg')
  function refresh(idx=0){
    const choices=all()
    if(!choices.length){body.innerHTML='<p>Save a version to compare it with later edits.</p>';return}
    const savedDoc=choices[idx].document
    const diff=comparison(savedDoc,current)
    const plural={added:'Added',removed:'Removed',modified:'Edited',moved:'Layout changes',settings:'Settings'}
    const labels=Object.entries(diff).filter(([,v])=>v.length).map(([k,v])=>`<p><b>${plural[k]} · ${v.length}</b> ${esc(v.map(item=>typeof item==='string'?item:(item.label||current.model.nodes.find(n=>n.id===item.id)?.label||item.id)).join(', '))}</p>`).join('')
    body.innerHTML=`<div class="pairrow">
      <label>Compare from<select id="snapshotList">${choices.map((item,i)=>`<option value="${i}" ${idx===i?'selected':''}>${esc(item.name)}${item.date?' · '+esc(new Date(item.date).toLocaleString()):''}</option>`).join('')}</select></label>
      <label>To<input readonly value="Current · Revision ${current.revision}"></label>
      <div class="paper">${vector(savedDoc,{marker:'saved-tip'})}</div>
      <div class="paper">${vector(current,{marker:'current-tip'})}</div></div>
      <div class="diff-rows">${labels||'<p>No changes since this version.</p>'}</div>
      <div class="bar"><button id="versionRemove" ${idx>=saved.length?'hidden':''}>Remove version</button><div class="fill"></div>
        <button id="versionCopy" class="border">Open copy</button><button id="versionRestore" class="primary" ${!labels?'disabled':''}>Restore</button></div>`
    $('snapshotList').onchange=e=>refresh(Number(e.target.value))
    $('versionCopy').onclick=()=>{open(copyDocument(savedDoc));dialog.close()}
    $('versionRestore').onclick=()=>{commit({...structuredClone(savedDoc),id:current.id},[]);dialog.close();fit()}
    $('versionRemove').onclick=()=>{
      if(!confirm('Remove this named version from this browser?'))return
      write(saved.filter((_,i)=>i!==idx))
    }
  }
  function write(items){
    if(storage.read(key)!==prior){msg.textContent='Another tab changed the versions. Close and reopen Versions before saving.';return false}
    const raw=JSON.stringify(items)
    if(!storage.set(key,raw)){msg.textContent='Storage is full. Download your current diagram as JSON.';return}
    prior=raw;saved=items;msg.textContent='Versions updated';refresh();return true
  }
  $('snapshotSave').onclick=()=>{
    const input=$('snapshotName')
    if(!write([{name:input.value.trim()||'Revision '+current.revision,document:current,date:Date.now()},...saved]))return
    input.value=''
  }
  refresh()
}

export function styles({show,dialog,current,commit,storage,fit}){
  const draft=structuredClone(current)
  const preview=example('architecture')
  show('Canvas style',`<div class="theme-grid">${Object.entries(themes).map(([id,name])=>{
    preview.view.theme=id
    return `<button data-theme-choice="${id}" aria-pressed="${current.view.theme===id}">${vector(preview,{marker:'preview-'+id})}<b>${name}</b></button>`
  }).join('')}</div>
    <label>Connectors<select id="edgeStyle">${select(routes,draft.view.routing||'curve')}</select></label>
    <div id="stylePreview" class="paper"></div>
    <div class="bar"><label class="inline"><input id="snap" type="checkbox" ${storage.read('snap')==='true'?'checked':''}>Snap to 20 px grid</label><div class="fill"></div>
    <button class="primary" id="applyStyle">Apply style</button></div>`)
  dialog.classList.add('style-dialog')
  function refresh(){
    $('stylePreview').innerHTML=vector(draft.model.nodes.length?draft:{...preview,view:{...preview.view,theme:draft.view.theme,routing:draft.view.routing}},{marker:'style-tip'})
    for(const b of dialog.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===draft.view.theme))
  }
  for(const b of dialog.querySelectorAll('[data-theme-choice]'))b.onclick=()=>{draft.view.theme=b.dataset.themeChoice;refresh()}
  $('edgeStyle').onchange=e=>{draft.view.routing=e.target.value;refresh()}
  $('applyStyle').onclick=()=>{
    storage.set('snap',String($('snap').checked))
    if(draft.view.theme!==current.view.theme||draft.view.routing!==current.view.routing)commit(draft)
    dialog.close()
  }
  refresh()
}

export function alignment({show,dialog,current,selection,commit,fit}){
  const nodes=selectedNodes(current,selection),pinned=current.view.placements.some(p=>p.pinned&&nodes.some(n=>n.id===p.id))
  const all={left:'Left',center:'Center',right:'Right',top:'Top',middle:'Middle',bottom:'Bottom','space-x':'Space horizontally','space-y':'Space vertically'}
  show('Selection tools',`<div class="items">${Object.entries(all).map(([k,v])=>option(k,v,'layout')).join('')}</div>
    <div class="items">${option('group','Group','system')}${option('ungroup','Ungroup','layout')}
      ${option('pins',pinned?'Unpin':'Pin','pin')}${option('focus','Fit selection','fit')}</div>
    <div class="bar"><select id="groupShape" aria-label="Shape for selected items">${select(shapes,'auto')}</select><button class="border" data-action="shape">Apply shape</button></div>
    <small id="selectionProblem" role="status">Shift-click items or Shift-drag a box to select more.</small>`)
  $('content').onclick=e=>{
    const mode=e.target.closest('button')?.dataset.action
    if(!mode)return
    try{
      const d=structuredClone(current)
      let sel=selection
      if(mode==='focus'){dialog.close();fit(selection);return}
      if(mode==='group'){
        show('Group in a boundary',`<label>Name<input id="groupName" maxlength="80" value="Application core"></label>
          <label>Boundary shape<select id="newShape">${select(shapes,'hexagon')}</select></label>
          <small id="groupError" role="alert"></small><button id="makeGroup" class="primary">Create boundary</button>`)
        $('makeGroup').onclick=()=>{
          try{
            const next=structuredClone(current),ids=group(next,selection,$('groupName').value)
            next.view.placements.find(p=>p.id===ids[0]).shape=$('newShape').value
            commit(next,ids);dialog.close();fit()
          }catch(err){$('groupError').textContent=err.message}
        }
        $('groupName').select();return
      }
      if(mode==='ungroup')sel=ungroup(d,selection)
      if(mode==='pins')setPins(d,selection,!pinned)
      if(mode==='shape'){
        check(nodes.length,'Select a node or boundary.')
        for(const p of d.view.placements)if(selection.includes(p.id))p.shape=$('groupShape').value
      }
      if(Object.hasOwn(all,mode))align(d,selection,mode)
      commit(d,sel);dialog.close();fit()
    }catch(err){$('selectionProblem').textContent=err.message}
  }
}
