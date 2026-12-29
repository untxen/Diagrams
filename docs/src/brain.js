import {icon,esc} from './draw.js?v=0.6.0'
import {check,validate} from './model.js?v=0.6.0'
import {templates,createTemplate} from './templates.js?v=0.6.0'
import {saveBlob} from './transfer.js?v=0.6.0'
import {openStore,session} from './brain-store.js?v=0.6.0'
import {key,dayKey,makeNote,rename,sourceId,validSource,indexVault,related,findNotes,makeGraph,graphDiagram,
  maxBody,diagramNotes,linkNotes,toggleTask,markdown,backup,importedVault,importMarkdown,mergeVault,reconcileVault,outlines,sampleVault,titleFor,validateVault} from './brain-model.js?v=0.6.0'
import {mountGraph} from './brain-graph.js?v=0.6.0'
import {br,tool,options,pretty,shortText,excerpt,refRow,linkRow,cardGrid,markdownView,taskList,sourceIcon,sourceLabel,welcomeArt} from './brain-view.js?v=0.6.0'

const lessonModules=()=>Promise.all([import('./algo-catalog.js?v=0.6.0'),import('./algo-player.js?v=0.6.0')])
const count=(n,label)=>n+' '+label+(n===1?'':'s')
const blankState=(name,body,action='')=>`<div class="br-empty"><strong>${esc(name)}</strong><p>${esc(body)}</p>${action}</div>`
const heading=(name,actions='')=>`<div class="br-row br-heading"><h1>${esc(name)}</h1><span class="fill"></span>${actions}</div>`
const subhead=(name,actions='')=>`<div class="br-row br-sub"><h2>${esc(name)}</h2><span class="fill"></span>${actions}</div>`
function attached(doc,n){
  return n?{kind:'diagram',id:doc.id,node:n.id,title:n.label+' · '+doc.model.title}:{kind:'diagram',id:doc.id,title:doc.model.title}
}

export function createBrain(host,api){
  const $=id=>host.querySelector('#br-'+id)
  const {practice}=api
  let store,db,index,indexed,currentGraph,graphView,miniView,sessionPage=''
  let route={view:'home',value:''},history=[],limit=60,editing=false,includeSources=true,taskFilter='open'
  let timer,updateTimer,quick='',search='',graphFilter='',modalAction=null,suggestions=[],hintIndex=0,closing=false,opening=false
  const data=()=>db.data
  const note=()=>route.view==='note'?index.id.get(route.value):null
  const currentSources=()=>{
    const {current,selected}=api.context()
    return selected.length?selected.map(n=>attached(current,n)):[attached(current)]
  }
  const currentLinked=()=>{
    const {current,selected}=api.context()
    return index.active.filter(n=>n.sources.some(s=>s.kind==='diagram'&&s.id===current.id&&
      (!selected.length||selected.some(v=>v.id===s.node))))
  }

  host.innerHTML=`<div class="br-head br-row">
    ${tool('menu','Notebook navigation','menu','','br-mobile')}
    <button class="br-logo" data-br="exit" title="Return to Diagrams" aria-label="Return to Diagrams"><img src="icon.svg" width="31" height="31" alt=""><b>Diagrams</b></button>
    <i class="sep"></i><button class="br-name" data-br="home">${icon('brain',21)}Second Brain</button>
    <span class="fill"></span>
    <label class="br-search">${icon('search',17)}<input type="search" autocomplete="off" id="br-query" placeholder="Search notes, #tags or in:projects" aria-label="Search Second Brain"><kbd>Ctrl K</kbd></label>
    ${tool('search','Search notes','search','','br-mobile')}
    <span class="fill"></span>
    ${br('today','Today','clock','','br-today','Open today’s note')}
    ${tool('files','Import, backup and export','export')}
    ${br('new','New note','plus','','primary br-new','New note')}
    ${tool('exit','Close Second Brain','close','','br-exit')}
  </div>
  <div class="br-layout">
    <nav id="br-nav" aria-label="Second Brain navigation"></nav>
    <div id="br-main" role="region" aria-label="Workspace"></div>
    <div id="br-right" role="complementary" aria-label="Connections"></div>
  </div>
  <div class="br-foot br-row"><button type="button" id="br-status" data-br="status" aria-live="polite"></button><span class="fill"></span><small id="br-counts"></small>
    ${br('files','Back up','export','','br-small')}${tool('help','Second Brain guide','info')}</div>
  <div class="br-toast" hidden role="status" id="br-toast"></div>
  <dialog id="br-prompt" aria-labelledby="br-modalTitle">
    <div class="br-row"><h2 id="br-modalTitle"></h2><span class="fill"></span>${tool('dismiss','Close panel','close')}</div>
    <div id="br-form"></div><p role="alert" id="br-error" hidden></p>
  </dialog>`
  function notify(s){
    clearTimeout(timer)
    $('toast').textContent=s;$('toast').hidden=false
    timer=setTimeout(()=>$('toast').hidden=true,3500)
  }
  function warn(err){
    const text=err?.message||'That action could not be completed.'
    if($('prompt').open){$('error').textContent=text;$('error').hidden=false}
    else notify(text)
  }
  function status(mode,error){
    const b=$('status')
    b.className=mode
    b.textContent=mode==='error'?(error?.conflict?'Merge changes from another tab':'Could not save · review'):
      mode==='pending'?'Saving…':practice?'Practice · temporary':'Saved in this browser'
    b.title=error?.message||'Storage and backups'
    if(mode==='error')notify(error.message)
  }
  function reindex(){
    if(indexed===data())return
    indexed=data()
    index=indexVault(data())
    $('counts').textContent=count(index.active.length,'note')+' · '+count(index.tasks.filter(t=>!t.done).length,'open task')
  }
  function modified(n){
    indexed=null
    if(n)n.updated=Date.now()
    db.dirty()
    reindex()
  }
  function prompt(title,html,handler=null){
    modalAction=handler
    $('modalTitle').textContent=title
    $('error').hidden=true
    $('form').innerHTML=html
    if(!$('prompt').open)$('prompt').showModal()
    $('prompt').scrollTop=0
    $('form').querySelector('[autofocus],input:not([type=file]),textarea')?.focus()
  }
  function dismiss(){
    $('prompt').close()
    modalAction=null
  }
  function form(title,content,submit,handler) {
    prompt(title,`<form id="br-dialogForm">${content}
      <div class="br-row br-buttons">${br('dismiss','Cancel')}<span class="fill"></span><button type="submit" class="primary">${esc(submit)}</button></div></form>`)
    const form=$('dialogForm')
    form.onsubmit=async e=>{
      e.preventDefault()
      const b=form.querySelector('button[type=submit]')
      b.disabled=true
      try{await handler(Object.fromEntries(new FormData(form)))}
      catch(err){warn(err)}
      finally{b.disabled=false}
    }
  }
  function nav(){
    const {active,tasks,tags}=index
    const row=(id,label,art,n,value='')=>`<button data-br="${id}" data-value="${esc(value)}" class="br-navitem"
      ${route.view===id&&value===route.value?'aria-current="page"':''}>${icon(art,17)}<span>${esc(label)}</span><small>${n??''}</small></button>`
    const books=data().books.map(s=>row('book',s,s==='Daily'?'clock':'open',active.filter(n=>n.book===s).length,s)).join('')
    const tagged=[...tags].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]))
    const y=$('nav').scrollTop
    $('nav').innerHTML=`<div class="br-row br-mobile-label">Library<span class="fill"></span>${tool('menu','Hide navigation','close')}</div>
      ${row('home','Home','system')}${row('all','All notes','file',active.length)}
      ${row('starred','Starred','star',active.filter(n=>n.star).length)}
      ${row('tasks','Tasks','checkview',tasks.filter(t=>!t.done).length)}
      ${row('graph','Knowledge graph','broker')}
      ${index.missing.size||route.view==='missing'?row('missing','Unwritten links','pencil',index.missing.size):''}
      ${row('here',api.context().selected.length?'For selection':'For this diagram','component',currentLinked().length)}
      <div class="br-kicker br-row">Notebooks<span class="fill"></span>${tool('book-new','New notebook','plus')}</div>${books}
      ${tagged.length?`<div class="br-kicker">Tags</div><div class="br-tags">${tagged.slice(0,40).map(([t,list])=>br('tag','#'+t+' · '+list.length,'',t,route.view==='tag'&&route.value===t?'active':'')).join('')}</div>`:''}
      <div class="br-bottom">${row('trash','Trash','bin',data().notes.length-active.length)}</div>`
    $('nav').scrollTop=y
  }
  function right(){
    miniView?.close()
    miniView=null
    if(route.view==='graph'){$('right').replaceChildren();return}
    const n=note(), list=index.active
    const connected=n&&!n.deleted
    const graph=makeGraph(index,list,{center:connected?n.id:'',limit:5})
    let html=subhead(connected?'Connections':'Knowledge graph',tool('graph','Expand knowledge graph','fit',connected?n.id:''))
    if(graph.nodes.length)html+='<div id="br-mini"></div>'+(graph.truncated?br('graph','See full graph','arrow',connected?n.id:'','br-link'):'')
    else html+='<p>Use <code>[[Note title]]</code> to connect two ideas. Select an unwritten link to start its note.</p>'
    if(connected){
      const links=index.details.get(n.id).links,back=index.backlinks.get(n.id)||[],matches=related(index,n)
      html+=subhead('Backlinks · '+back.length)+
        (back.map(v=>linkRow(v,excerpt(v))).join('')||'<p>Notes that mention this page will appear here.</p>')
      html+=subhead('Outgoing · '+links.size,tool('link','Link another note','plus'))+
        ([...links].map(([k,name])=>index.name.has(k)?linkRow(index.name.get(k)):br('create-link',name,'plus',name,'br-dashed')).join('')||'<p>Type [[ in your note to add a link.</p>')
      if(matches.length)html+=subhead('Related ideas')+matches.map(m=>linkRow(m.note,m.reason,tool('link-now','Link '+m.note.title,'plus',m.note.id))).join('')
    }else{
      const ctx=api.context(),refs=currentLinked()
      html+=subhead(ctx.selected.length?'Current selection':'Current diagram')+
        `<div class="br-current"><b>${esc(ctx.selected.length?ctx.selected.map(item=>item.label).join(', '):ctx.current.model.title)}</b>
         ${br('capture','Remember this','brain','','border')}</div>`
      if(refs.length)html+=refs.slice(0,4).map(n=>linkRow(n)).join('')
      const due=index.tasks.filter(t=>!t.done)
      html+=subhead('Open tasks',br('tasks','All tasks','','','br-link'))+(due.length?taskList(due.slice(0,4),index):'<p>Start a line with <code>- [ ]</code> to add a task.</p>')
    }
    const y=$('right').scrollTop
    $('right').innerHTML=html
    if($('mini'))miniView=mountGraph($('mini'),graph,{center:n?.id||'',open:openVertex,mini:true})
    $('right').scrollTop=y
  }
  function home(){
    const pinned=index.active.filter(n=>n.star)
    return `<div class="br-day">${esc(new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}))}</div>`+
      heading('Second Brain',br('today','Daily note','clock','','border'))+
      `<div class="br-capture">
        <textarea id="br-quick" maxlength="${maxBody}" rows="3" aria-label="Quick capture" placeholder="Capture an idea, link [[another note]] or add a #tag…">${esc(quick)}</textarea>
        <div class="br-row">${icon('open',16)} Inbox <span class="fill"></span><kbd>Ctrl Enter</kbd>${br('quick-save','Save note','plus','','primary')}</div>
      </div>
      <div class="br-row br-fast">
        ${br('capture',api.context().selected.length?'Remember selection':'Remember diagram','brain','','border')}
        ${br('diagram-notes','Notes from nodes','layout','','border')}
        ${br('new-template','Use a template','file','','border')}
        ${br('graph','Explore graph','broker','','border')}
      </div>`+
      (pinned.length?subhead('Starred',br('starred','View all','','','br-link'))+cardGrid(pinned.slice(0,3),index):'')+
      (index.active.length?subhead('Recently updated',br('all','All notes','','','br-link'))+cardGrid(index.active.slice(0,9),index):
      `<div class="br-welcome">${welcomeArt()}<div>
        <h2>Connect what you’re learning</h2><p>Write a note, keep a diagram node beside it or save a step from an algorithm. Explore how it all fits together.</p>
        <div class="br-row">${br('sample','Add 5 example notes','spark','','border')}${br('files','Import notes','import','','br-link')}</div>
      </div></div>`)
  }
  function listing(){
    const {view,value}=route
    const titles={book:value,tag:'#'+value,all:'All notes',starred:'Starred',here:'Linked to '+(api.context().selected.length?'this selection':'this diagram'),search:'Search results',trash:'Trash'}
    const pool=({starred:()=>index.active.filter(n=>n.star),book:()=>index.active.filter(n=>n.book===value),
      tag:()=>index.tags.get(value)||[],here:currentLinked,search:()=>findNotes(index,search),
      trash:()=>data().notes.filter(n=>n.deleted).sort((a,b)=>b.deleted-a.deleted)})[view]?.()||index.active
    const action=view==='trash'?'':view==='here'?br('capture','Remember this','brain','','primary'):br('new','New note','plus','','border')
    return heading(titles[view]||'Notes',action)+`<p class="br-tally">${count(pool.length,'note')}${view==='search'?' · '+esc(search):''}</p>`+
      (pool.length?cardGrid(pool,index,limit):blankState(view==='search'?'No results':'No notes here yet',
        view==='trash'?'Deleted notes can be restored here.':view==='search'?'Try a title, #tag, is:task, is:starred or in:projects.':'Create a note or move one here.'))
  }
  function unwritten(){
    const items=[...index.missing.values()].sort((a,b)=>b.mentions.length-a.mentions.length||a.title.localeCompare(b.title))
    return heading('Unwritten links')+(items.length?
      '<p class="br-tally">These titles are linked from your notes. Select a title to start writing or restore a note from Trash.</p>'+
      items.slice(0,limit).map(({title,mentions})=>`<article class="br-unwritten">
        ${br('create-link',title,'pencil',title,'br-dashed')}
        <small>Linked from ${count(mentions.length,'note')}</small>
        <div class="br-row">${mentions.slice(0,4).map(n=>br('open',shortText(n.title,38),'file',n.id,'br-link')).join('')}</div>
      </article>`).join('')+(items.length>limit?br('more','Show more titles','down','','border br-more'):''):
      blankState('Every link has a page','When you link to an idea that has no note, its title will appear here.'))
  }
  function tasks(){
    const list=index.tasks.filter(t=>taskFilter==='all'||(t.done?taskFilter==='done':taskFilter==='open'))
    return heading('Tasks',br('new-task','Add task','plus','','primary'))+
      `<div class="br-row br-filters">${[['open','Open'],['done','Completed'],['all','All']].map(([id,title])=>br('task-filter',title,'',id,taskFilter===id?'active':'')).join('')}</div>`+
      (list.length?taskList(list.slice(0,limit),index)+(list.length>limit?br('more','Show more tasks','down','','border br-more'):''):
        blankState('No matching tasks','Add a task here or type - [ ] at the start of a line in any note.'))
  }
  function noteView(n){
    const countWords=n.body.match(/\S+/g)?.length||0
    const head=`<div class="br-row br-actions">
      ${tool('back','Back to previous view','back')}
      ${n.deleted?'<span>Trash</span>':`<select id="br-move" aria-label="Move to notebook">${options(data().books,n.book)}</select>`}
      <span class="fill"></span>
      ${n.deleted?br('restore','Restore','undo',n.id,'primary')+tool('purge','Delete permanently','bin',n.id):
        tool('star',n.star?'Unstar note':'Star note','star',n.id,n.star?'br-gold':'')+tool('download','Download Markdown','export')+
        tool('trash-note','Move to Trash','bin')+br('mode',editing?'Read':'Edit',editing?'check':'text','','border')}
      </div>`
    const body=editing&&!n.deleted?`<div class="br-writing">
      <div class="br-row br-format">
        ${tool('format','Heading','text','heading')}${br('format','B','','bold','br-bold','Bold')}
        ${tool('format','Checklist','checkview','task')}${tool('format','Code','code','code')}
        ${br('link','Link note','file')}${br('attach','Attach','plus')}
        <span class="fill"></span>${br('syntax','Markdown','info','','br-small')}
      </div>
      <div class="br-suggest" id="br-suggest" hidden></div>
      <textarea id="br-body" aria-label="Note body" spellcheck="true" maxlength="${maxBody}" placeholder="Write here. Type [[ to link a note, # for tags or - [ ] for a task.">${esc(n.body)}</textarea>
      </div>`:`<div class="br-prose">${markdownView(n,index)}</div>`
    return head+`<div class="br-row br-title"><h1>${esc(n.title)}</h1>${n.deleted?'':tool('rename','Rename note','pencil')}</div>
      <div class="br-meta" id="br-meta">${pretty(n.updated)} · ${count(countWords,'word')}</div>`+
      body+(n.deleted?'':subhead('References · '+n.sources.length,br('attach','Attach','plus','','br-link'))+
      (n.sources.length?`<div class="br-refs">${n.sources.map((s,i)=>refRow(s,i)).join('')}</div>`:
      '<p class="br-muted">Attach a diagram, a specific node, a template or an algorithm.</p>'))
  }
  function graphPage(){
    currentGraph=makeGraph(index,graphFilter?findNotes(index,graphFilter):index.active,{center:route.value,includeSources})
    const {nodes,edges,truncated}=currentGraph
    const buttons=nodes.some(n=>n.kind==='note')?br('connect','Link notes','plus','','border')+br('to-diagram','Create diagram','layout','','border'):''
    return heading('Knowledge graph',buttons)+
      `<div class="br-row br-map-tools">${route.value?br('graph','Show all','back','','border'):`<input id="br-filter" type="search" aria-label="Filter graph" placeholder="Filter by text or #tag" value="${esc(graphFilter)}">`}
        <label><input id="br-sources" type="checkbox" ${includeSources?'checked':''}>References</label>
        <span class="fill"></span>${tool('out','Zoom out','minus')}${tool('in','Zoom in','plus')}${tool('fit','Fit graph','fit')}
      </div>
      ${nodes.length?'<div id="br-map"></div>':blankState('No connections to show',graphFilter?'Try a different search.':'Create a note to start your knowledge graph.',graphFilter?'':br('sample','Add 5 example notes','spark','','border'))}
      <div class="br-map-info">${count(nodes.length,'item')} · ${count(edges.length,'link')} · ${truncated?'Showing part of this network. Filter to narrow the view.':'Select a node to open it. Drag nodes to rearrange them.'}</div>`
  }
  function render(){
    clearTimeout(updateTimer)
    graphView?.close();graphView=null
    reindex()
    if(route.view==='note'&&!note()){route={view:'home',value:''};editing=false}
    const {view,value}=route
    host.dataset.view=view
    if(view!=='search')$('query').value=''
    nav()
    $('main').innerHTML=view==='home'?home():view==='note'?noteView(note()):view==='graph'?graphPage():view==='tasks'?tasks():view==='missing'?unwritten():listing()
    if(view==='graph'&&$('map'))graphView=mountGraph($('map'),currentGraph,{center:value,open:openVertex})
    right()
  }
  function go(view,value='',edit=false,remember=true){
    if(remember&&(view!==route.view||value!==route.value)&&route.view!=='search'){
      history.push({...route,editing})
      if(history.length>60)history.shift()
    }
    route={view,value}
    limit=60;editing=edit
    host.classList.remove('br-nav-open')
    if(view!=='search'){search='';host.classList.remove('br-searching')}
    if(view==='graph')graphFilter=''
    render()
    $('main').scrollTop=0;$('right').scrollTop=0
    host.querySelector('.br-layout').scrollTop=0
    if(edit&&$('body')){
      const body=$('body')
      body.focus();body.setSelectionRange(body.value.length,body.value.length)
    }
  }

  function create(props,edit=true){
    const n=makeNote(data(),props)
    check(props.title?.trim(),'Give your note a title.')
    check(data().notes.length<5000,'There is no more space in this collection.')
    validateVault({...data(),notes:[...data().notes,n]})
    data().notes.unshift(n)
    modified()
    if($('prompt').open)dismiss()
    go('note',n.id,edit)
    return n
  }
  function newNote({title='',body='',sources=[],template=0,sourceHint=''}={}){
    const initial=route.view==='book'?route.value:outlines[template][1]
    form(sources.length?'Remember in Second Brain':'New note',`
      ${sourceHint?`<p>${esc(sourceHint)}</p>`:''}
      <label>Title<input name="title" value="${esc(title)}" placeholder="Give this note a name" maxlength="120" required autofocus></label>
      <label>Notebook<select name="book">${options(data().books,initial)}</select></label>
      ${!body?`<label>Template<select name="template">${options(outlines.map(row=>row[0]),outlines[template][0])}</select></label>`:''}
      <label>Starting text<textarea name="body" maxlength="${maxBody}" rows="5">${esc(body||outlines[template][2])}</textarea></label>
      ${sources.length?`<div class="br-picked">${sources.map(s=>`<div>${icon(sourceIcon(s),16)} ${esc(s.title)}</div>`).join('')}</div>`:''}`,
      'Create note',values=>{
        check(!data().notes.some(n=>key(n.title)===key(titleFor(values.title))),'This title already exists. Choose a different title or restore the original from Trash.')
        create({...values,sources})
      })
    const f=$('dialogForm').elements
    if(title){
      f.title.value=makeNote(data(),{title}).title
      f.title.select()
    }
    const picker=f.namedItem('template')
    if(picker){
      let last=f.body.value
      picker.onchange=()=>{
        const [,,next]=outlines[picker.selectedIndex]
        if(f.body.value===last||!f.body.value){f.body.value=next;last=next}
        if(route.view!=='book')f.book.value=outlines[picker.selectedIndex][1]
        if(picker.value==='Daily note'&&!f.title.value)f.title.value=dayKey()
      }
    }
  }
  function openOrCreate(title){
    const n=data().notes.find(v=>key(v.title)===key(title))
    if(n){go('note',n.id);return}
    create({title,book:note()?.book||'Inbox'})
  }
  function daily(){
    const title=dayKey(),previous=data().notes.find(n=>key(n.title)===title)
    if(previous)go('note',previous.id,!previous.deleted)
    else create({title,book:'Daily',body:outlines[5][2]})
  }
  function quickSave(){
    const raw=quick.trim()
    check(raw,'Write something first.')
    const line=raw.split('\n')[0]
    const title=titleFor(line.replace(/^[-*]\s+\[.\]\s*|^#+\s*/,'').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,name,alias)=>alias||name))
    const n=create({title:shortText(title,85),body:raw},false)
    quick=''
    notify('Saved to '+n.book)
  }
  function capture(){
    const sources=currentSources(),{current,selected}=api.context()
    check(sources.length<=100,'Select up to 100 nodes at a time.')
    const title=selected.length===1?selected[0].label:current.model.title
    const text=selected.slice(0,20).map(n=>['## '+n.label,n.technology,n.detail,n.notes].filter(Boolean).join('\n')).join('\n\n')
    newNote({title,body:text||'## What matters\n\n## Questions\n',sources,
      sourceHint:selected.length?'The selected nodes are linked below. The starting text is an editable snapshot.':'The note will link back to this saved diagram.'})
  }
  async function rememberLesson(run){
    const id=new URLSearchParams(run.split('#')[0]).get('algorithm')
    check(validSource({kind:'algorithm',title:'Algorithm',id,run}),'Invalid algorithm reference.')
    const [{byId},{readLink,frameAt}]=await lessonModules()
    const {trace,second,index:position}=readLink(new URL('algorithms.html'+run,location.href),byId)
    const runs=[trace,second].filter(Boolean)
    const title=runs.map(r=>r.lesson.name).join(' and ')+' · Step '+(position+1)
    const body=runs.map(r=>{
      const frame=frameAt(r,position)
      return '## '+r.lesson.name+'\n**'+frame.title+'**\n'+frame.text+'\n\n\x60'+r.lesson.code[frame.line]+'\x60'
    }).join('\n\n')+'\n\n## My takeaway\n\n#algorithms'
    newNote({title,body,sources:[{kind:'algorithm',id,title,run}],sourceHint:'This reference includes your example inputs and current step. It stays in this browser unless you export it.'})
  }
  async function close(){
    if(closing)return false
    closing=true
    try{
      await db.flush()
      if(db.unsaved)return false
      miniView?.close();graphView?.close()
      clearTimeout(updateTimer)
      if($('prompt').open)dismiss()
      host.close()
      return true
    }catch(error){warn(error);return false}
    finally{closing=false}
  }
  function documentFor(id){
    const {current}=api.context()
    if(current.id===id)return current
    const raw=api.storage.read('doc.'+id)
    check(raw,'This diagram is no longer saved in this browser.')
    const d=validate(JSON.parse(raw))
    check(d.id===id,'This diagram no longer matches the reference.')
    return d
  }
  async function resource(r){
    check(validSource(r),'This reference is unavailable.')
    if(r.kind==='algorithm'){
      const run=r.run||'?algorithm='+r.id
      const [{byId},{readLink}]=await lessonModules()
      readLink(new URL('algorithms.html'+run,location.href),byId)
      sessionPage=note()?.id||''
      if(await close())api.play(run)
      return
    }
    const doc=r.kind==='template'?createTemplate(r.id):documentFor(r.id)
    if(r.node)check(doc.model.nodes.some(n=>n.id===r.node),'This node has been removed. The rest of your note is still available.')
    await db.flush()
    if(api.openDiagram(doc,r.node)!==false){
      sessionPage=note()?.id||''
      await close()
    }
  }
  async function openVertex(v){
    try{
      if(v.kind==='note')go('note',v.id)
      else if(v.kind==='missing')openOrCreate(v.title)
      else await resource(v.source)
    }catch(error){warn(error)}
  }

  function insert(value,from,to,caret=value.length){
    if(!$('body')){editing=true;render()}
    const box=$('body')
    const start=from??box.selectionStart
    const end=to??box.selectionEnd
    check(box.value.length+value.length-(end-start)<=maxBody,'The note is too long for this addition.')
    box.setRangeText(value,start,end,'end')
    box.focus()
    box.setSelectionRange(start+caret,start+caret)
    box.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function addWiki(title){
    if($('body')){
      const el=$('body')
      const s=el.value.slice(el.selectionStart,el.selectionEnd)
      const label=s&&s.length<=160&&!/[\]\n]/.test(s)?'|'+s:''
      insert('[['+title+label+']]')
    }else{
      const n=note()
      const target=index.name.get(key(title))
      if(target){linkNotes(index,n.id,target.id);modified();render();return}
      const text=n.body.trimEnd()+'\n\n[['+title+']]'
      check(text.length<=maxBody,'The note is too long to add this link.')
      n.body=text;modified(n);render()
    }
  }
  function formatText(kind){
    const box=$('body')
    const selected=box.value.slice(box.selectionStart,box.selectionEnd)
    if(kind==='heading'||kind==='task'){
      const line=box.value.lastIndexOf('\n',box.selectionStart-1)+1
      insert(kind==='heading'?'## ':'- [ ] ',line,line)
    }else{
      const sym=kind==='bold'?'**':'\x60'
      insert(sym+selected+sym,undefined,undefined,sym.length+selected.length)
    }
  }
  function suggest(){
    const el=$('body'),box=$('suggest')
    if(!el||!box)return
    const m=/\[\[([^\[\]\n|]{0,100})$/.exec(el.value.slice(0,el.selectionStart))
    if(!m||el.selectionStart!==el.selectionEnd){box.hidden=true;suggestions=[];return}
    const term=key(m[1])
    const matches=index.active.filter(n=>n.id!==note().id&&key(n.title).includes(term)).slice(0,6)
    suggestions=matches.map(n=>({title:n.title,from:m.index,to:el.selectionStart}))
    if(term&&!index.name.has(term))suggestions.push({title:m[1].trim(),from:m.index,to:el.selectionStart,new:true})
    if(!suggestions.length){box.hidden=true;return}
    box.hidden=false
    hintIndex=0
    box.innerHTML=suggestions.map((v,i)=>br('complete',v.new?'Link to “'+v.title+'”':v.title,v.new?'plus':'file',i,i===0?'active':'')).join('')
  }
  function complete(i){
    const {title,from,to}=suggestions[i]
    const end=$('body').value.slice(to,to+2)===']]'?to+2:to
    insert('[['+title+']]',from,end)
  }
  function editBody(){
    const n=note()
    indexed=null
    n.body=$('body').value
    n.updated=Date.now()
    db.dirty()
    $('meta').textContent=pretty(n.updated)+' · '+count(n.body.match(/\S+/g)?.length||0,'word')
    suggest()
    clearTimeout(updateTimer)
    updateTimer=setTimeout(()=>{if(!host.open)return;reindex();nav();right()},240)
  }
  async function picker(type){
    const n=note()
    const link=type==='notes'
    let rows=[]
    if(link)rows=index.active.filter(v=>v!==n).map(v=>({id:v.id,title:v.title,hint:v.book,art:'file'}))
    else{
      const {current}=api.context()
      if(type==='diagrams'){
        rows=[...currentSources(),attached(current),...api.readLibrary().map(v=>({kind:'diagram',id:v.id,title:v.title}))]
        rows=[...new Map(rows.map(s=>[sourceId(s),s])).values()]
      }
      if(type==='nodes')rows=current.model.nodes.map(v=>attached(current,v))
      if(type==='templates')rows=templates.map(t=>({kind:'template',title:t.title,id:t.id,hint:t.category}))
      if(type==='algorithms'){
        const [{lessons}]=await lessonModules()
        if(note()!==n||!host.open)return
        rows=lessons.map(a=>({kind:'algorithm',title:a.name,id:a.id,hint:a.category}))
      }
    }
    let choices=[]
    const tabs=[['notes','Notes'],['diagrams','Diagrams'],['nodes','Current nodes'],['templates','Templates'],['algorithms','Algorithms']]
    prompt(link?'Link a note':'Attach a reference',`<div class="br-row br-tabs">${tabs.map(([v,label])=>br('pick-tab',label,'',v,type===v?'active':'')).join('')}</div>
      <input type="search" id="br-pickQuery" placeholder="Search ${esc(type)}" aria-label="Search references" autofocus>
      <div id="br-results"></div>`,async(action,value)=>{
      if(action==='pick-tab')return picker(value)
      if(action==='pick-title'){
        const title=titleFor($('pickQuery').value)
        dismiss()
        addWiki(title)
        return
      }
      if(action!=='pick')return
      const row=choices[Number(value)]
      check(row,'Choose a reference.')
      if(link){
        dismiss()
        addWiki(row.title)
      }else{
        const {hint,...r}=row
        check(n.sources.length<100,'A note can have 100 references.')
        check(validSource(r),'Invalid reference.')
        check(!n.sources.some(s=>sourceId(s)===sourceId(r)),'Already attached to this note.')
        n.sources.push(r);modified(n);dismiss();render()
      }
    })
    function show(){
      const term=key($('pickQuery').value)
      choices=rows.filter(v=>key(v.title+' '+(v.hint||'')).includes(term))
      $('results').innerHTML=choices.map((r,i)=>`<button data-br="pick" data-value="${i}">${icon(r.art||sourceIcon(r))}<span>${esc(r.title)}<small>${esc(r.hint||sourceLabel(r))}</small></span></button>`).join('')+
        (link&&term&&!index.name.has(term)?br('pick-title','Link to “'+shortText(term,70)+'”','plus'):'')+
        (!choices.length&&(!link||!term)?'<p>No matching references. Try another category or search.</p>':'')
    }
    $('pickQuery').oninput=show;show()
  }

  function files(){
    prompt('Back up or import notes',`<p>Notes live in this browser. Back them up separately from diagram files. References point to saved diagrams and do not include the diagrams themselves.</p>
      <div class="br-backups">
        ${br('zip','Markdown files and full backup (.zip)','export','','border')}
        ${br('json','Full backup (.json)','file','','border')}
      </div>
      <p>Backups include Trash, custom algorithm inputs and attached references. Only active notes get Markdown files.</p>
      <label class="br-upload">Import Markdown, plain text or a Second Brain backup
        <input id="br-import" type="file" multiple accept=".md,.markdown,.txt,.zip,.json">
      </label><p>Review the import before adding anything. Existing notes are kept.</p>`,
      async action=>{
        if(action==='json')saveBlob(new Blob([JSON.stringify(data(),null,2)],{type:'application/json'}),'Second Brain '+dayKey(),'json')
        if(action==='zip')saveBlob(backup(data()),'Second Brain '+dayKey(),'zip')
      })
    $('import').onchange=async e=>{
      try{
        const list=Array.from(e.target.files)
        if(!list.length)return
        const archive=/\.(zip|json)$/i.test(list[0].name)
        check(list.length<=500,'Import at most 500 Markdown files at once.')
        if(!archive||/\.zip$/i.test(list[0].name))check(list.reduce((n,f)=>n+f.size,0)<=32*1024*1024,'Choose files totaling 32 MB or less. Larger collections can use a JSON backup.')
        if(archive)check(list.length===1,'Select one backup at a time.')
        else check(list.every(f=>/\.(md|markdown|txt)$/i.test(f.name)),'Choose Markdown or text files, or one Second Brain backup.')
        const v=archive?importedVault(await list[0].arrayBuffer(),/\.zip$/i.test(list[0].name)):
          importMarkdown(await Promise.all(list.map(async f=>({name:f.name,text:await f.text()}))),route.view==='book'?route.value:'Inbox')
        if(e.target!==$('import')||!$('prompt').open)return
        previewMerge(data(),v)
      }catch(err){warn(err)}
    }
  }
  function previewMerge(base,imported,conflict=false){
    const result=conflict?reconcileVault(db.base,base,imported):mergeVault(base,imported)
    form(conflict?'Merge browser copies':'Review import',
      `<p>${count(result.added,'note')} will be added. ${result.updated?result.updated+' updated. ':''}${result.skipped} unchanged. Conflicting titles get a numeric suffix and imported links follow the renamed copies.</p>
      <div class="br-sample">${result.vault.notes.slice(base.notes.length-(result.updated||0)).slice(0,8).map(n=>`<div>${icon('file',15)} ${esc(n.title)} · ${esc(n.book)}</div>`).join('')}</div>
      ${conflict?'<p>Edits to different notes are combined. If both tabs edited the same note, both versions are kept. Permanent deletions will not be applied to the other copy.</p>':''}`,
      conflict?'Merge copies':'Add notes',async()=>{
        if(!conflict){
          await db.flush()
          result.vault.version=data().version
        }
        db.replace(result.vault);dismiss()
        go('all')
        await db.flush()
        notify(count(result.added,'note')+' added.')
      })
  }
  function fromNodes(){
    const {current,selected}=api.context()
    const ids=selected.map(n=>n.id)
    const total=ids.length||current.model.nodes.length
    check(total,'Add nodes to the diagram first.')
    form('Notes from nodes',`<p>Turn ${count(total,'node')} from <strong>${esc(current.model.title)}</strong> into linked notes. Each will include its details, outgoing connections and a reference to the original node.</p>
      <label>Notebook<select name="book">${options(data().books,'Resources')}</select></label>
      <p>You can review the new titles before adding them. Existing notes will stay as they are.</p>`,
      'Review notes',({book})=>previewMerge(data(),diagramNotes(current,ids,book)))
  }
  function connectNotes(){
    const shown=currentGraph.nodes.filter(n=>n.kind==='note')
    check(index.active.length>1,'Create a second note to connect these ideas.')
    const list=[...index.active].sort((a,b)=>a.title.localeCompare(b.title))
    const first=shown[0].id,second=shown[1]?.id||list.find(n=>n.id!==first).id
    const menu=id=>list.map(n=>`<option value="${n.id}" ${n.id===id?'selected':''}>${esc(n.title)}</option>`).join('')
    form('Link notes',`<p>Add a link at the end of the first note. A backlink will appear on the second.</p>
      <label>From<select name="from">${menu(first)}</select></label>
      <label>To<select name="to">${menu(second)}</select></label>`,'Add link',({from,to})=>{
      linkNotes(index,from,to)
      modified();dismiss()
      if(graphFilter||route.value)go('graph',from)
      else render()
      notify('Notes linked.')
    })
  }
  function sample(){
    const example=sampleVault(),{vault}=mergeVault(data(),example)
    db.replace(vault)
    go('graph')
    notify('Five linked examples added. Select a node to explore.')
  }
  function help(){
    prompt('Second Brain guide',`<div class="br-guide">
      <h3>Capture an idea</h3><p>Use Quick capture on Home. Press Ctrl or ⌘ and Enter to save. Choose Today to start a daily page. Search with Ctrl or ⌘ and K.</p>
      <h3>Connect ideas</h3><p>Type <code>[[Note title]]</code> or <code>[[Note title|short label]]</code>. Click an unwritten link to create it. Rename a note by selecting the pencil beside its title. Links follow the new title.</p>
      <h3>Organize your notes</h3><p>Choose a notebook above the title. Add <code>#tags</code> in the text. Search for <code>in:projects</code>, <code>is:task</code>, <code>is:starred</code>, <code>is:missing</code> or <code>is:unlinked</code>.</p>
      <h3>Write in Markdown</h3><p>Use <code>## Heading</code>, <code>**bold**</code>, <code>*italic*</code>, <code>- [ ] task</code>, <code>&gt; quote</code>, backticks for code and <code>[label](https://example.com)</code> for a source. Select Read to follow links and check tasks.</p>
      <h3>Turn a diagram into notes</h3><p>On Home, choose Notes from nodes. Each note includes the node details, a link to the original and links to the nodes it connects to. Select a few nodes first to limit the import.</p>
      <h3>Explore your graph</h3><p>Select a note to open it. Link notes adds a link to the first note. Create diagram copies the visible labels and arrows into an independent diagram.</p>
      <h3>Keep a reference</h3><p>Use the brain icon on a selected diagram node, or Second Brain in a lesson. Attach adds more references to an existing note.</p>
      <h3>Keep your own copy</h3><p>Notes stay in this browser, separate from diagram data and Copilot. Download a Second Brain backup before clearing site data or moving to a different device.</p></div>`)
  }
  async function action(a,v){
    if(a==='dismiss')return dismiss()
    if($('prompt').open)return modalAction?.(a,v)
    const n=note()
    if(a==='exit')return close()
    if(a==='menu'){host.classList.remove('br-searching');host.classList.toggle('br-nav-open');return}
    if(a==='search'){
      if(host.classList.contains('br-searching')){
        if(route.view==='search')await action('back')
        host.classList.remove('br-searching')
      }else{host.classList.add('br-searching');$('query').focus()}
      return
    }
    if(['home','all','tasks','starred','graph','book','here','tag','trash','missing'].includes(a))return go(a,v)
    if(a==='open')return go('note',v)
    if(a==='back'){
      const prev=history.pop()||{view:'home',value:''}
      return go(prev.view,prev.value,prev.editing||false,false)
    }
    if(a==='status'){
      if(db.error?.conflict)return previewMerge(await store.read(),data(),true)
      if(db.unsaved)return db.flush()
      return files()
    }
    if(a==='files')return files()
    if(a==='help'||a==='syntax')return help()
    if(a==='sample')return sample()
    if(a==='quick-save')return quickSave()
    if(a==='capture')return capture()
    if(a==='diagram-notes')return fromNodes()
    if(a==='connect')return connectNotes()
    if(a==='new')return newNote()
    if(a==='new-template')return newNote({template:1})
    if(a==='new-task')return newNote({title:'Tasks · '+dayKey(),body:'- [ ] '})
    if(a==='today')return daily()
    if(a==='create-link')return openOrCreate(v)
    if(a==='task-filter'){taskFilter=v;limit=60;return render()}
    if(a==='more'){limit+=60;return render()}
    if(a==='book-new')return form('New notebook','<label>Notebook name<input name="book" required maxlength="48" autofocus></label>','Create notebook',({book})=>{
      const name=book.trim()
      check(!data().books.some(s=>key(s)===key(name)),'That notebook already exists.')
      db.replace({...data(),books:[...data().books,name]})
      dismiss();go('book',name)
    })
    if(a==='star'){
      const target=index.id.get(v)
      target.star=!target.star;modified();return render()
    }
    if(a==='restore'){
      const target=index.id.get(v)
      target.deleted=0;modified(target);go('note',target.id)
      return
    }
    if(a==='purge')return form('Delete permanently?',`<p>Delete “${esc(n.title)}” from this browser? Existing links to it will become unwritten links. Only a separate backup can recover it.</p>`,'Delete permanently',()=>{
      check(n.deleted,'Move the note to Trash first.')
      data().notes=data().notes.filter(item=>item!==n)
      modified();dismiss();go('trash')
    })
    if(a==='trash-note'){
      n.deleted=Date.now();modified(n);go('trash');notify('Note moved to Trash. You can restore it here.')
      return
    }
    if(a==='rename')return form('Rename note',`<label>Note title<input name="title" maxlength="120" value="${esc(n.title)}" required autofocus></label><p>Incoming links will follow the new title.</p>`,'Rename',({title})=>{
      rename(data(),n.id,title)
      modified(n);dismiss();render()
    })
    if(a==='mode'){
      editing=!editing;render()
      if(editing)$('body').focus()
      return
    }
    if(a==='format')return formatText(v)
    if(a==='link-now'){linkNotes(index,n.id,v);modified();return render()}
    if(a==='link')return picker('notes')
    if(a==='attach')return picker('diagrams')
    if(a==='complete')return complete(Number(v))
    if(a==='detach'){n.sources.splice(Number(v),1);modified(n);return render()}
    if(a==='resource')return resource(n.sources[Number(v)])
    if(a==='download')return saveBlob(new Blob([markdown(n)],{type:'text/markdown;charset=utf-8'}),n.title,'md')
    if(a==='fit')return graphView?.fit()
    if(a==='in'||a==='out')return graphView?.zoom(a==='in'?1.25:.8)
    if(a==='to-diagram'){
      check(currentGraph.nodes.length,'Create a note first.')
      return form('Create an editable diagram',`<p>Copy ${count(currentGraph.nodes.length,'visible item')} and ${count(currentGraph.edges.length,'link')} to a new canvas. Only labels and connections are copied. The diagram is independent of your notes.</p>
        <label>Diagram title<input name="title" required maxlength="100" value="Knowledge map" autofocus></label>`,'Create diagram',async({title})=>{
        check(title.trim(),'Name this diagram.')
        const d=graphDiagram(currentGraph,graphView.positions)
        d.model.title=title.trim()
        await db.flush()
        if(api.openDiagram(d)!==false)await close()
      })
    }
  }
  host.onclick=e=>{
    const button=e.target.closest('button[data-br]')
    if(button)action(button.dataset.br,button.dataset.value||'').catch(warn)
    else if(host.classList.contains('br-nav-open')&&!e.target.closest('#br-nav'))host.classList.remove('br-nav-open')
  }
  host.onchange=e=>{
    const el=e.target
    try{
      if(el.id==='br-move'){const n=note();n.book=el.value;modified(n);render()}
      if(el.id==='br-sources'){includeSources=el.checked;render()}
      if(el.dataset.task){
        const n=index.id.get(el.dataset.task)
        if(n.deleted){el.checked=!el.checked;notify('Restore this note to change it.');return}
        toggleTask(n,Number(el.dataset.row))
        modified(n);render()
      }
    }catch(error){warn(error)}
  }
  host.oninput=e=>{
    const el=e.target
    if(el.id==='br-body')editBody()
    if(el.id==='br-quick')quick=el.value
    if(el.id==='br-query'){
      search=el.value
      if(search.trim())go('search','',false,route.view!=='search')
      else if(route.view==='search')action('back').catch(warn)
      if($('query').value!==search)$('query').value=search
    }
    if(el.id==='br-filter'){
      graphFilter=el.value
      const end=el.selectionStart
      render()
      $('filter')?.focus();$('filter')?.setSelectionRange(end,end)
    }
  }
  host.onkeydown=e=>{
    e.stopPropagation()
    if($('prompt').open)return
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();host.classList.add('br-searching');$('query').focus();$('query').select();return
    }
    if(e.target.id==='br-query'){
      if(e.key==='Escape'){
        e.preventDefault()
        if(route.view==='search')action('back').catch(warn)
        host.classList.remove('br-searching');$('query').blur()
      }
      if(e.key==='Enter'&&route.view==='search'){
        e.preventDefault()
        const result=findNotes(index,search)[0]
        if(result)go('note',result.id)
        host.classList.remove('br-searching')
      }
    }
    if(e.target.id==='br-body'&&!$('suggest').hidden){
      if(e.key==='Escape'){e.preventDefault();$('suggest').hidden=true;return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        hintIndex=(hintIndex+(e.key==='ArrowUp'?-1:1)+suggestions.length)%suggestions.length
        Array.from($('suggest').children).forEach((el,i)=>el.classList.toggle('active',i===hintIndex))
        $('suggest').children[hintIndex].scrollIntoView({block:'nearest'})
        return
      }
      if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();action('complete',hintIndex).catch(warn);return}
    }
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&e.target.id==='br-quick'){e.preventDefault();action('quick-save').catch(warn)}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
      e.preventDefault();db.flush().then(()=>notify(practice?'Temporary session updated.':'Saved in this browser.')).catch(warn)
    }
  }
  host.ondragover=host.ondrop=e=>{e.preventDefault();e.stopPropagation()}
  host.oncancel=e=>{e.preventDefault();close().catch(warn)}
  host.addEventListener('focusout',e=>{
    if(e.target.id==='br-query'&&!e.target.value&&e.relatedTarget?.dataset.br!=='search')host.classList.remove('br-searching')
  })
  window.addEventListener('beforeunload',e=>{
    if(!practice&&(db?.unsaved||quick.trim())){e.preventDefault();e.returnValue=true}
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&db?.unsaved)db.flush().catch(warn)
  })
  async function open(mode='home',run=''){
    if(opening||host.open)return
    opening=true
    try{
      store??=await openStore(practice)
      db=session(store,await store.read(),status)
      reindex();status('saved')
      host.classList.remove('br-nav-open','br-searching')
      host.showModal()
      const prev=index.id.get(sessionPage)
      history=[]
      if(prev&&!prev.deleted&&mode==='home')go('note',prev.id,false,false)
      else go('home','',false,false)
      sessionPage=''
      if(mode==='capture')capture()
      if(mode==='lesson')await rememberLesson(run)
    }catch(error){
      if(host.open)warn(error)
      else throw error
    }finally{opening=false}
  }
  return {open}
}
